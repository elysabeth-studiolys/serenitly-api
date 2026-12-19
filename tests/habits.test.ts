import { describe, expect, it } from 'vitest'
import { apiAsNewUser, unknownId } from './helpers.js'

const api = await apiAsNewUser()

const createHabit = async (name = 'Méditation') =>
  (await api().post('/api/habits').send({ name }).expect(201)).body as { id: string; name: string }

describe('Habits /api/habits', () => {
  it('crée une habitude (201 + Location)', async () => {
    const res = await api().post('/api/habits').send({ name: 'Faire du sport' }).expect(201)
    expect(res.headers.location).toBe(`/api/habits/${res.body.id}`)
    expect(res.body.name).toBe('Faire du sport')
  })

  it('refuse un nom vide ou trop long (400)', async () => {
    await api().post('/api/habits').send({ name: '' }).expect(400)
    await api().post('/api/habits').send({ name: 'x'.repeat(101) }).expect(400)
  })

  it('cycle complet : liste, lecture, modification, suppression', async () => {
    const habit = await createHabit()

    const list = await api().get('/api/habits').expect(200)
    expect(list.body.map((h: { id: string }) => h.id)).toContain(habit.id)

    await api().get(`/api/habits/${habit.id}`).expect(200)

    const updated = await api().patch(`/api/habits/${habit.id}`).send({ name: 'Yoga' }).expect(200)
    expect(updated.body.name).toBe('Yoga')

    await api().delete(`/api/habits/${habit.id}`).expect(204)
    await api().get(`/api/habits/${habit.id}`).expect(404)
    await api().delete(`/api/habits/${habit.id}`).expect(404)
  })

  describe('suivis /:id/completions', () => {
    it('PUT crée le suivi du jour (201) puis le met à jour (200, même id)', async () => {
      const habit = await createHabit()
      const url = `/api/habits/${habit.id}/completions/2020-03-01`

      const created = await api().put(url).send({ isCompleted: true }).expect(201)
      expect(created.body).toMatchObject({ habitId: habit.id, date: '2020-03-01', isCompleted: true })

      const updated = await api().put(url).send({ isCompleted: false }).expect(200)
      expect(updated.body).toMatchObject({ id: created.body.id, isCompleted: false })
    })

    it('refuse une date dans le futur (400)', async () => {
      const habit = await createHabit()
      await api().put(`/api/habits/${habit.id}/completions/2999-01-01`).send({ isCompleted: true }).expect(400)
    })

    it('refuse une date ou un body invalides (400)', async () => {
      const habit = await createHabit()
      await api().put(`/api/habits/${habit.id}/completions/pas-une-date`).send({ isCompleted: true }).expect(400)
      await api().put(`/api/habits/${habit.id}/completions/2020-03-01`).send({ isCompleted: 'oui' }).expect(400)
    })

    it('renvoie 404 pour une habitude inconnue', async () => {
      await api().put(`/api/habits/${unknownId()}/completions/2020-03-01`).send({ isCompleted: true }).expect(404)
      await api().get(`/api/habits/${unknownId()}/completions`).expect(404)
    })

    it('GET liste les suivis d’une période (bornes incluses, du plus récent au plus ancien)', async () => {
      const habit = await createHabit()
      for (const day of ['2020-04-01', '2020-04-02', '2020-04-03']) {
        await api().put(`/api/habits/${habit.id}/completions/${day}`).send({ isCompleted: true }).expect(201)
      }

      const res = await api()
        .get(`/api/habits/${habit.id}/completions`)
        .query({ from: '2020-04-02', to: '2020-04-03' })
        .expect(200)
      expect(res.body.map((c: { date: string }) => c.date)).toEqual(['2020-04-03', '2020-04-02'])

      await api().get(`/api/habits/${habit.id}/completions`).query({ from: '2020-05-01', to: '2020-04-01' }).expect(400)
    })
  })
})
