export class AppError extends Error {
  readonly status: number
  readonly code: string
  readonly details?: unknown

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

export const badRequest = (message: string, details?: unknown) => new AppError(400, 'BAD_REQUEST', message, details)
export const unauthorized = (message = 'Authentification requise', code = 'UNAUTHORIZED') => new AppError(401, code, message)
export const forbidden = (message: string, code = 'FORBIDDEN') => new AppError(403, code, message)
export const notFound = (resource: string) => new AppError(404, 'NOT_FOUND', `${resource} introuvable`)
export const conflict = (message: string) => new AppError(409, 'CONFLICT', message)

// Code d'erreur Prisma quand une contrainte d'unicité est violée
export function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002'
}
