import { z } from 'zod'
import { errorBodySchemaFor, type ErrorCode } from '../lib/errors.js'
import { RESULTS, type ResultCode } from '../lib/results.js'

export function toSchema(schema: z.ZodType, io: 'input' | 'output') {
  const { $schema: _ignored, ...jsonSchema } = z.toJSONSchema(schema, { io, unrepresentable: 'any' })
  return jsonSchema
}

export const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` })

export const json = (schema: object) => ({ content: { 'application/json': { schema } } })

export const ok = (description: string, schema: object) => ({ description, ...json(schema) })

// Réponse d'erreur. Sans code : schéma générique Error. Avec codes : schéma limité à ces codes (enum dans la doc).
// ex. err('Jeton manquant ou invalide', 'UNAUTHORIZED', 'TOKEN_EXPIRED', 'TOKEN_INVALID')
// Réponse réussie depuis le catalogue RESULTS : description par défaut du code, schéma facultatif (aucun pour 204)
// ex. responses: { 201: result('CREATED', ref('Habit')), 204: result('NO_CONTENT') }
export const result = (code: ResultCode, schema?: object, description: string = RESULTS[code].description) =>
  schema ? ok(description, schema) : { description }

export const err = (description: string, ...codes: ErrorCode[]) => ({
  description,
  ...json(codes.length ? toSchema(errorBodySchemaFor(codes as [ErrorCode, ...ErrorCode[]]), 'output') : ref('Error')),
})

// 401 commun à toutes les routes qui demandent un jeton
export const noToken = err('Jeton absent, invalide ou expiré, ou compte supprimé', 'UNAUTHORIZED', 'TOKEN_INVALID', 'TOKEN_EXPIRED')

const isOperation = (value: unknown): value is { responses: object } => typeof value === 'object' && value !== null && 'responses' in value

// Ajoute la réponse 401 à chaque opération d'un module protégé, pour ne pas la répéter route par route
export const withAuth = (paths: Record<string, Record<string, unknown>>) =>
  Object.fromEntries(
    Object.entries(paths).map(([url, item]) => [
      url,
      Object.fromEntries(
        Object.entries(item).map(([key, value]) => [key, isOperation(value) ? { ...value, responses: { ...value.responses, 401: noToken } } : value]),
      ),
    ]),
  )

export const body = (name: string) => ({ required: true, ...json(ref(name)) })

export const idParam = (what: string) => ({
  name: 'id',
  in: 'path',
  required: true,
  description: `Identifiant ${what}`,
  schema: { type: 'string', format: 'uuid' },
})
