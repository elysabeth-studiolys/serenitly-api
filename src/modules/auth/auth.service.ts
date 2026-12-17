import { env } from '../../config/env.js'
import { conflict, isUniqueViolation, unauthorized } from '../../lib/errors.js'
import { generateRefreshToken, hashRefreshToken, signAccessToken } from '../../lib/jwt.js'
import { hashPassword, verifyPassword } from '../../lib/password.js'
import { prisma } from '../../lib/prisma.js'
import type { LoginInput, RegisterInput } from './auth.schemas.js'

export async function register(input: RegisterInput) {
  try {
    const user = await prisma.user.create({
      data: {
        id: crypto.randomUUID(),
        email: input.email,
        passwordHash: await hashPassword(input.password),
        nickname: input.nickname ?? null,
        roles: ['ROLE_USER'],
        healthConsentAt: new Date(),
      },
      select: { id: true },
    })
    return issueTokens(user.id)
  } catch (error) {
    if (isUniqueViolation(error)) throw conflict('Un compte existe déjà avec cet e-mail')
    throw error
  }
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findFirst({ where: { email: input.email, deletedAt: null }, select: { id: true, passwordHash: true } })
  const valid = await verifyPassword(input.password, user?.passwordHash)
  // Même message si l'e-mail est inconnu ou si le mot de passe est faux
  if (!user || !valid) throw unauthorized('Identifiants invalides', 'INVALID_CREDENTIALS')
  return issueTokens(user.id)
}

// Rotation : chaque refresh token ne sert qu'une fois et est remplacé par un nouveau
export async function refresh(refreshToken: string) {
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: hashRefreshToken(refreshToken) } })
  if (!stored) throw unauthorized('Refresh token invalide', 'REFRESH_INVALID')

  if (stored.revokedAt) {
    // Un jeton déjà utilisé revient : il a sans doute été volé. On coupe toutes les sessions.
    await revokeAllSessions(stored.userId)
    throw unauthorized('Refresh token déjà utilisé, sessions révoquées', 'REFRESH_REUSED')
  }
  if (stored.expiresAt < new Date()) throw unauthorized('Refresh token expiré', 'REFRESH_EXPIRED')

  // Condition revokedAt: null : deux requêtes simultanées ne peuvent pas réussir toutes les deux
  const { count } = await prisma.refreshToken.updateMany({ where: { id: stored.id, revokedAt: null }, data: { revokedAt: new Date() } })
  if (count === 0) {
    await revokeAllSessions(stored.userId)
    throw unauthorized('Refresh token déjà utilisé, sessions révoquées', 'REFRESH_REUSED')
  }
  return issueTokens(stored.userId, stored.deviceName ?? undefined)
}

// Déconnecte cet appareil : son refresh token est révoqué
export async function logout(refreshToken: string) {
  await prisma.refreshToken.updateMany({ where: { tokenHash: hashRefreshToken(refreshToken), revokedAt: null }, data: { revokedAt: new Date() } })
}

export function revokeAllSessions(userId: string) {
  return prisma.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } })
}

async function issueTokens(userId: string, deviceName?: string) {
  const refreshToken = generateRefreshToken()
  await prisma.refreshToken.create({
    data: {
      id: crypto.randomUUID(),
      userId,
      tokenHash: hashRefreshToken(refreshToken),
      deviceName: deviceName ?? null,
      expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000),
    },
  })
  return { tokenType: 'Bearer' as const, accessToken: await signAccessToken({ id: userId }), refreshToken, expiresIn: env.JWT_ACCESS_TTL }
}
