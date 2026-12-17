import { createHash, randomBytes } from 'node:crypto'
import { errors, jwtVerify, SignJWT } from 'jose'
import { env } from '../config/env.js'

const secret = new TextEncoder().encode(env.JWT_SECRET)

export function signAccessToken(user: { id: string }): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuer('serenitly-api')
    .setIssuedAt()
    .setExpirationTime(env.JWT_ACCESS_TTL)
    .sign(secret)
}

export async function verifyAccessToken(token: string): Promise<{ id: string}> {
    const { payload } = await jwtVerify(token, secret, {
        algorithms: ['HS256'],
        issuer: 'serenitly-api',
    })
    if (!payload.sub) throw new errors.JWTClaimValidationFailed('Missing subject claim', payload)
    return { id: payload.sub }
}

export function generateRefreshToken(): string {
    return randomBytes(48).toString('base64url')
}

export function hashRefreshToken(token: string): string {
    return createHash('sha256').update(token).digest('hex')
}
