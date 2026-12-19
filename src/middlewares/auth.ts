import type { NextFunction, Request, Response } from 'express'
import { errors } from 'jose'
import { unauthorized } from '../lib/errors.js'
import { verifyAccessToken } from '../lib/jwt.js'

// req.user existe sur toutes les requêtes Express, rempli par requireAuth
declare global {
  namespace Express {
    interface Request {
      user?: { id: string }
    }
  }
}

// Lit "Authorization: Bearer <jeton>", vérifie le jeton et place { id } dans req.user.
// Express 5 transmet les erreurs levées ici au gestionnaire d'erreurs (réponse 401 en JSON).
export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const [scheme, token] = req.headers.authorization?.split(' ') ?? []
  if (scheme !== 'Bearer' || !token) throw unauthorized()

  try {
    req.user = await verifyAccessToken(token)
  } catch (error) {
    // Code à part pour un jeton expiré : l'app sait qu'elle doit appeler /api/auth/refresh
    if (error instanceof errors.JWTExpired) throw unauthorized('TOKEN_EXPIRED')
    throw unauthorized('TOKEN_INVALID')
  }
  next()
}

// L'utilisateur placé dans req par requireAuth : l'id vient toujours du jeton, jamais du body ni de l'URL.
// Toutes les requêtes Prisma sur des données personnelles sont filtrées avec cet id.
export function currentUserId(req: Pick<Request, 'user'>): string {
  if (!req.user) throw unauthorized()
  return req.user.id
}
