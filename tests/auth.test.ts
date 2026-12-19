import { createHash } from 'node:crypto'
import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { auth, errorBody, PASSWORD, registerUser, uniqueEmail } from './helpers.js'

// App neuve avant chaque test : les compteurs du rate limit repartent de zéro
let app: ReturnType<typeof createApp>
beforeEach(() => {
  app = createApp()
})

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')
const register = (body: Record<string, unknown>) => request(app).post('/api/auth/register').send(body)
const login = (body: Record<string, unknown>) => request(app).post('/api/auth/login').send(body)
const refresh = (refreshToken: string) => request(app).post('/api/auth/refresh').send({ refreshToken })

describe('POST /api/auth/register', () => {
  it('crée le compte et renvoie une paire de jetons (201)', async () => {
    const email = uniqueEmail()
    const res = await register({ email, password: PASSWORD, nickname: 'Léa', healthConsent: true, deviceName: 'iPhone' }).expect(201)

    expect(res.body).toEqual({
      tokenType: 'Bearer',
      accessToken: expect.any(String),
      refreshToken: expect.any(String),
      expiresIn: '15m',
    })

    const user = await prisma.user.findUniqueOrThrow({ where: { email } })
    expect(user.roles).toEqual(['ROLE_USER'])
    expect(user.healthConsentAt).toBeInstanceOf(Date)
  })

  it('hache le mot de passe (bcrypt) et ne stocke que l’empreinte SHA-256 du refresh token', async () => {
    const { email, refreshToken } = await registerUser()

    const user = await prisma.user.findUniqueOrThrow({ where: { email }, include: { refreshTokens: true } })
    expect(user.passwordHash).toMatch(/^\$2/)
    expect(user.passwordHash).not.toContain(PASSWORD)
    expect(user.refreshTokens).toHaveLength(1)
    expect(user.refreshTokens[0]?.tokenHash).toBe(sha256(refreshToken))
  })

  it('refuse l’inscription sans healthConsent: true (400)', async () => {
    const base = { email: uniqueEmail(), password: PASSWORD }
    await register(base).expect(400)
    const res = await register({ ...base, healthConsent: false }).expect(400)
    expect(res.body.error.details.fieldErrors).toHaveProperty('healthConsent')
  })

  it('accepte une inscription sans pseudo', async () => {
    await register({ email: uniqueEmail(), password: PASSWORD, healthConsent: true }).expect(201)
  })

  it('refuse un mot de passe de moins de 12 caractères et un e-mail invalide (400)', async () => {
    await register({ email: uniqueEmail(), password: 'court', healthConsent: true }).expect(400)
    await register({ email: 'pas-un-email', password: PASSWORD, healthConsent: true }).expect(400)
  })

  it('refuse un e-mail déjà pris, même en majuscules (409)', async () => {
    const { email } = await registerUser()
    const res = await register({ email: email.toUpperCase(), password: PASSWORD, healthConsent: true }).expect(409)
    expect(res.body).toMatchObject(errorBody('CONFLICT'))
  })
})

describe('POST /api/auth/login', () => {
  it('connecte avec le bon mot de passe, e-mail en minuscules ou non (200)', async () => {
    const { email } = await registerUser()
    const res = await login({ email: email.toUpperCase(), password: PASSWORD }).expect(200)
    expect(res.body).toMatchObject({ tokenType: 'Bearer', accessToken: expect.any(String) })
  })

  it('donne exactement la même réponse pour un mauvais mot de passe et un e-mail inconnu (401)', async () => {
    const { email } = await registerUser()

    const wrongPassword = await login({ email, password: 'mauvais-mot-de-passe' }).expect(401)
    const unknownEmail = await login({ email: uniqueEmail(), password: PASSWORD }).expect(401)

    expect(wrongPassword.body).toMatchObject(errorBody('INVALID_CREDENTIALS'))
    expect(unknownEmail.body).toEqual(wrongPassword.body)
  })

  it('refuse un compte supprimé (401)', async () => {
    const { email } = await registerUser()
    await prisma.user.update({ where: { email }, data: { deletedAt: new Date() } })
    await login({ email, password: PASSWORD }).expect(401)
  })
})

describe('POST /api/auth/refresh', () => {
  it('fait tourner les jetons : nouvelle paire, l’ancien refresh token est révoqué', async () => {
    const first = await registerUser()

    const res = await refresh(first.refreshToken).expect(200)
    expect(res.body.refreshToken).not.toBe(first.refreshToken)

    const old = await prisma.refreshToken.findUniqueOrThrow({ where: { tokenHash: sha256(first.refreshToken) } })
    expect(old.revokedAt).toBeInstanceOf(Date)
  })

  it('un refresh token réutilisé donne 401 REFRESH_REUSED et révoque toutes les sessions', async () => {
    const { email, refreshToken } = await registerUser()
    const { body: rotated } = await refresh(refreshToken).expect(200)

    // L'ancien jeton revient : sans doute volé
    const res = await refresh(refreshToken).expect(401)
    expect(res.body).toMatchObject(errorBody('REFRESH_REUSED'))

    // Le jeton obtenu juste avant est révoqué lui aussi
    await refresh(rotated.refreshToken).expect(401)
    const active = await prisma.refreshToken.count({ where: { user: { email }, revokedAt: null } })
    expect(active).toBe(0)
  })

  it('refuse un refresh token inconnu (401 REFRESH_INVALID)', async () => {
    const res = await refresh('jeton-qui-nexiste-pas').expect(401)
    expect(res.body).toMatchObject(errorBody('REFRESH_INVALID'))
  })

  it('refuse un refresh token expiré (401 REFRESH_EXPIRED)', async () => {
    const { refreshToken } = await registerUser()
    await prisma.refreshToken.update({ where: { tokenHash: sha256(refreshToken) }, data: { expiresAt: new Date(Date.now() - 1000) } })

    const res = await refresh(refreshToken).expect(401)
    expect(res.body).toMatchObject(errorBody('REFRESH_EXPIRED'))
  })

  it('refuse un body sans refreshToken (400)', async () => {
    await request(app).post('/api/auth/refresh').send({}).expect(400)
  })
})

describe('POST /api/auth/logout', () => {
  it('révoque le refresh token (204), qui ne sert plus ensuite', async () => {
    const { refreshToken } = await registerUser()

    await request(app).post('/api/auth/logout').send({ refreshToken }).expect(204)
    await refresh(refreshToken).expect(401)
  })

  it('répond 204 même pour un refresh token inconnu', async () => {
    await request(app).post('/api/auth/logout').send({ refreshToken: 'inconnu' }).expect(204)
  })
})

describe('POST /api/auth/logout-all', () => {
  it('révoque toutes les sessions du compte (204), pas celles des autres', async () => {
    const phone = await registerUser()
    const { body: tablet } = await login({ email: phone.email, password: PASSWORD }).expect(200)
    const tom = await registerUser()

    await request(app).post('/api/auth/logout-all').set(auth(phone.accessToken)).expect(204)

    await refresh(phone.refreshToken).expect(401)
    await refresh(tablet.refreshToken).expect(401)
    await refresh(tom.refreshToken).expect(200)
  })

  it('refuse sans jeton (401)', async () => {
    await request(app).post('/api/auth/logout-all').expect(401)
  })
})

describe('Rate limit', () => {
  it('la 21e tentative de connexion en un quart d’heure donne 429', async () => {
    // Body vide : réponse 400 immédiate, mais la tentative compte quand même
    for (let i = 0; i < 20; i++) {
      await login({}).expect(400)
    }
    const res = await login({}).expect(429)
    expect(res.body).toMatchObject(errorBody('TOO_MANY_REQUESTS'))
    expect(res.headers).toHaveProperty('ratelimit')
  })

  it('ne limite pas les autres routes de l’API', async () => {
    for (let i = 0; i < 21; i++) {
      await login({})
    }
    await request(app).get('/api/health').expect(200)
  })
})
