import { z } from 'zod'

// ---------- Catalogue des erreurs ----------
// Source unique : chaque code a son statut HTTP et un message par défaut.
// Ajouter une erreur = ajouter une ligne ici ; le type ErrorCode, le schéma Zod et la doc OpenAPI suivent.
export const ERRORS = {
  // 400
  BAD_REQUEST: { status: 400, message: 'Requête invalide' },
  INVALID_JSON: { status: 400, message: 'Le JSON envoyé est invalide' },
  // 401
  UNAUTHORIZED: { status: 401, message: 'Authentification requise' },
  INVALID_CREDENTIALS: { status: 401, message: 'Identifiants invalides' },
  TOKEN_EXPIRED: { status: 401, message: 'Jeton expiré' },
  TOKEN_INVALID: { status: 401, message: 'Jeton invalide' },
  REFRESH_INVALID: { status: 401, message: 'Refresh token invalide' },
  REFRESH_EXPIRED: { status: 401, message: 'Refresh token expiré' },
  REFRESH_REUSED: { status: 401, message: 'Refresh token déjà utilisé, sessions révoquées' },
  // 403
  FORBIDDEN: { status: 403, message: 'Accès refusé' },
  // 404
  NOT_FOUND: { status: 404, message: 'Ressource introuvable' },
  // 409
  CONFLICT: { status: 409, message: 'Cette ressource existe déjà' },
  // 413
  PAYLOAD_TOO_LARGE: { status: 413, message: 'Le body dépasse la taille autorisée (100 ko)' },
  // 429
  TOO_MANY_REQUESTS: { status: 429, message: 'Trop de tentatives, réessayez dans 15 minutes' },
  // 500
  INTERNAL_ERROR: { status: 500, message: 'Erreur interne du serveur' },
} as const satisfies Record<string, { status: number; message: string }>

export type ErrorCode = keyof typeof ERRORS

// Codes d'un statut donné, ex. CodeWithStatus<401> = 'UNAUTHORIZED' | 'TOKEN_EXPIRED' | …
export type CodeWithStatus<S extends number> = { [C in ErrorCode]: (typeof ERRORS)[C]['status'] extends S ? C : never }[ErrorCode]

// ---------- Schémas Zod (réponse d'erreur) ----------

export const errorCodeSchema = z.enum(Object.keys(ERRORS) as [ErrorCode, ...ErrorCode[]])

// Corps d'erreur, limité à certains codes : sert à la doc d'une route précise
export const errorBodySchemaFor = (codes: readonly [ErrorCode, ...ErrorCode[]]) =>
  z
    .object({
      error: z.object({
        code: z.enum(codes).meta({ example: codes[0] }),
        message: z.string().meta({ example: ERRORS[codes[0]].message }),
        details: z.unknown().optional().meta({ description: 'Détail éventuel, par exemple les erreurs de validation par champ' }),
      }),
    })
    .meta({ description: 'Réponse d’erreur' })

// Corps d'erreur générique, tous codes confondus
export const errorBodySchema = errorBodySchemaFor(errorCodeSchema.options as [ErrorCode, ...ErrorCode[]])
export type ErrorBody = z.infer<typeof errorBodySchema>

// ---------- Erreur applicative ----------

export class AppError extends Error {
  readonly status: number
  readonly code: ErrorCode
  readonly details?: unknown

  // Statut déduit du code ; message par défaut du catalogue si aucun n'est donné
  constructor(code: ErrorCode, message?: string, details?: unknown) {
    super(message ?? ERRORS[code].message)
    this.code = code
    this.status = ERRORS[code].status
    this.details = details
  }

  toBody(): ErrorBody {
    return toErrorBody(this.code, this.message, this.details)
  }
}

export const httpError = (code: ErrorCode, message?: string, details?: unknown) => new AppError(code, message, details)

export function toErrorBody(code: ErrorCode, message?: string, details?: unknown): ErrorBody {
  return { error: { code, message: message ?? ERRORS[code].message, ...(details === undefined ? {} : { details }) } }
}

// Raccourcis lisibles pour les cas courants
export const badRequest = (message?: string, details?: unknown) => httpError('BAD_REQUEST', message, details)
export const unauthorized = (code: CodeWithStatus<401> = 'UNAUTHORIZED', message?: string) => httpError(code, message)
export const forbidden = (message?: string) => httpError('FORBIDDEN', message)
export const notFound = (resource: string) => httpError('NOT_FOUND', `${resource} introuvable`)
export const conflict = (message?: string) => httpError('CONFLICT', message)

// Code d'erreur Prisma quand une contrainte d'unicité est violée
export function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002'
}
