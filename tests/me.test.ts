import { SignJWT } from 'jose'
import { describe, expect, it } from 'vitest'
import { prisma } from '../src/lib/prisma.js'
import { api, auth, createQuote, errorBody, registerUser } from './helpers.js'

// Signe un jeton à la main, pour fabriquer des jetons expirés ou avec un autre secret
function signToken(sub: string, { secret = process.env.JWT_SECRET!, expiresAt }: { secret?: string; expiresAt?: number } = {}) {
  const now = Math.floor(Date.now() / 1000)
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(sub)
    .setIssuer('serenitly-api')
    .setIssuedAt(now - 120)
    .setExpirationTime(expiresAt ?? now + 900)
    .sign(new TextEncoder().encode(secret))
}

describe('GET /api/me', () => {
  it('renvoie le compte de l’utilisateur du jeton, sans le hash du mot de passe', async () => {
    const { email, accessToken } = await registerUser({ nickname: 'Léa' })

    const res = await api().get('/api/me').set(auth(accessToken)).expect(200)
    expect(res.body).toEqual({
      id: expect.any(String),
      email,
      nickname: 'Léa',
      roles: ['ROLE_USER'],
      healthConsentAt: expect.any(String),
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    })
    expect(JSON.stringify(res.body)).not.toContain('$2')
  })

  it('chacun ne voit que son compte', async () => {
    const lea = await registerUser({ nickname: 'Léa' })
    const tom = await registerUser({ nickname: 'Tom' })

    const asLea = await api().get('/api/me').set(auth(lea.accessToken)).expect(200)
    const asTom = await api().get('/api/me').set(auth(tom.accessToken)).expect(200)
    expect(asLea.body.email).toBe(lea.email)
    expect(asTom.body.email).toBe(tom.email)
  })

  it('refuse sans jeton (401 UNAUTHORIZED)', async () => {
    const res = await api().get('/api/me').expect(401)
    expect(res.body).toMatchObject(errorBody('UNAUTHORIZED'))
  })

  it('refuse un en-tête Authorization qui n’est pas « Bearer <jeton> » (401)', async () => {
    const { accessToken } = await registerUser()
    await api().get('/api/me').set('Authorization', accessToken).expect(401)
    await api().get('/api/me').set('Authorization', `Basic ${accessToken}`).expect(401)
    await api().get('/api/me').set('Authorization', 'Bearer ').expect(401)
  })

  it('refuse un jeton modifié (401 TOKEN_INVALID)', async () => {
    const { accessToken } = await registerUser()
    const [header, , signature] = accessToken.split('.')
    // Comme sur jwt.io : on change le sub, la signature ne correspond plus
    const forgedPayload = Buffer.from(JSON.stringify({ sub: 'quelqu-un-d-autre', iss: 'serenitly-api' })).toString('base64url')

    const res = await api().get('/api/me').set(auth(`${header}.${forgedPayload}.${signature}`)).expect(401)
    expect(res.body).toMatchObject(errorBody('TOKEN_INVALID'))
  })

  it('refuse un jeton signé avec un autre secret (401 TOKEN_INVALID)', async () => {
    const token = await signToken(crypto.randomUUID(), { secret: 'un-autre-secret-de-plus-de-32-caracteres!!' })
    const res = await api().get('/api/me').set(auth(token)).expect(401)
    expect(res.body).toMatchObject(errorBody('TOKEN_INVALID'))
  })

  it('refuse un jeton non signé (alg: none)', async () => {
    const encode = (part: object) => Buffer.from(JSON.stringify(part)).toString('base64url')
    const token = `${encode({ alg: 'none', typ: 'JWT' })}.${encode({ sub: crypto.randomUUID(), iss: 'serenitly-api' })}.`
    await api().get('/api/me').set(auth(token)).expect(401)
  })

  it('signale un jeton expiré avec le code TOKEN_EXPIRED (401)', async () => {
    const { email } = await registerUser()
    const user = await prisma.user.findUniqueOrThrow({ where: { email } })
    const token = await signToken(user.id, { expiresAt: Math.floor(Date.now() / 1000) - 60 })

    const res = await api().get('/api/me').set(auth(token)).expect(401)
    expect(res.body).toMatchObject(errorBody('TOKEN_EXPIRED'))
  })

  it('refuse le jeton d’un compte supprimé (401)', async () => {
    const { email, accessToken } = await registerUser()
    await prisma.user.update({ where: { email }, data: { deletedAt: new Date() } })
    await api().get('/api/me').set(auth(accessToken)).expect(401)
  })
})

describe('PATCH /api/me', () => {
  it('modifie le pseudo', async () => {
    const { accessToken } = await registerUser({ nickname: 'Léa' })
    const res = await api().patch('/api/me').set(auth(accessToken)).send({ nickname: '  Léonie ' }).expect(200)
    expect(res.body.nickname).toBe('Léonie')
  })

  it('ignore les autres champs (e-mail, rôles)', async () => {
    const { email, accessToken } = await registerUser()
    const res = await api()
      .patch('/api/me')
      .set(auth(accessToken))
      .send({ nickname: 'Tom', email: 'pirate@exemple.fr', roles: ['ROLE_ADMIN'] })
      .expect(200)
    expect(res.body).toMatchObject({ nickname: 'Tom', email, roles: ['ROLE_USER'] })
  })

  it('refuse un pseudo trop court ou absent (400)', async () => {
    const { accessToken } = await registerUser()
    await api().patch('/api/me').set(auth(accessToken)).send({ nickname: 'L' }).expect(400)
    await api().patch('/api/me').set(auth(accessToken)).send({}).expect(400)
  })

  it('refuse sans jeton (401)', async () => {
    await api().patch('/api/me').send({ nickname: 'Tom' }).expect(401)
  })
})

describe('DELETE /api/me (droit à l’oubli)', () => {
  // Remplit toutes les tables personnelles pour ce compte
  async function fill(accessToken: string) {
    const post = async (url: string, body: object) => (await api().post(url).set(auth(accessToken)).send(body).expect(201)).body as { id: string }
    const quote = await createQuote()
    const project = await post('/api/projects', { title: 'Projet' })
    await post('/api/tasks', { title: 'Dans le projet', projectId: project.id })
    await post('/api/tasks', { title: 'Simple' })
    await post('/api/mood-entries', { date: '2021-01-01', mood: 5, motivation: 5, sleep: 5 })
    await post('/api/journal-entries', { content: 'Privé' })
    await post('/api/metric-notes', { metricType: 'mood', weekStart: '2026-12-14', content: 'Privé' })
    await post('/api/favorite-quotes', { quoteId: quote.id })
    const habit = await post('/api/habits', { name: 'Sport' })
    await api().put(`/api/habits/${habit.id}/completions/2021-01-01`).set(auth(accessToken)).send({ isCompleted: true }).expect(201)
  }

  // Nombre de lignes du compte, table par table
  async function countRows(userId: string) {
    const where = { userId }
    return {
      users: await prisma.user.count({ where: { id: userId } }),
      refreshTokens: await prisma.refreshToken.count({ where }),
      moodEntries: await prisma.moodEntry.count({ where }),
      journalEntries: await prisma.journalEntry.count({ where }),
      metricNotes: await prisma.metricNote.count({ where }),
      favoriteQuotes: await prisma.favoriteQuote.count({ where }),
      habits: await prisma.habit.count({ where }),
      completions: await prisma.habitCompletion.count({ where: { habit: where } }),
      projects: await prisma.project.count({ where }),
      tasks: await prisma.task.count({ where }),
    }
  }

  it('efface toutes les lignes du compte, sans toucher à celles des autres', async () => {
    const lea = await registerUser()
    const tom = await registerUser()
    await fill(lea.accessToken)
    await fill(tom.accessToken)
    const { id: leaId } = await prisma.user.findUniqueOrThrow({ where: { email: lea.email } })
    const { id: tomId } = await prisma.user.findUniqueOrThrow({ where: { email: tom.email } })
    const habit = await prisma.habit.findFirstOrThrow({ where: { userId: leaId } })

    await api().delete('/api/me').set(auth(lea.accessToken)).expect(204)

    expect(Object.values(await countRows(leaId)).every((count) => count === 0)).toBe(true)
    expect(await prisma.habitCompletion.count({ where: { habitId: habit.id } })).toBe(0)
    expect(Object.values(await countRows(tomId)).every((count) => count > 0)).toBe(true)

    // L'ancien jeton et l'ancienne session ne servent plus à rien
    await api().get('/api/me').set(auth(lea.accessToken)).expect(401)
    await api().post('/api/auth/refresh').send({ refreshToken: lea.refreshToken }).expect(401)
  })

  it('refuse sans jeton (401)', async () => {
    await api().delete('/api/me').expect(401)
  })
})
