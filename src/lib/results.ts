import type { Response } from 'express'
import { z } from 'zod'
import { ERRORS, type ErrorCode } from './errors.js'

// ---------- Catalogue des résultats (2xx, 3xx) ----------
// Pendant d'ERRORS pour les réponses réussies : chaque code a son statut HTTP et une description (reprise dans la doc).
// Le corps reste la donnée elle-même (pas d'enveloppe) : le contrat de l'API ne change pas.
export const RESULTS = {
  // 2xx
  OK: { status: 200, description: 'Succès' },
  CREATED: { status: 201, description: 'Ressource créée' },
  ACCEPTED: { status: 202, description: 'Requête acceptée, traitement en cours' },
  NO_CONTENT: { status: 204, description: 'Succès, sans contenu' },
  // 3xx
  MOVED_PERMANENTLY: { status: 301, description: 'Ressource déplacée définitivement' },
  FOUND: { status: 302, description: 'Ressource disponible à une autre adresse' },
  NOT_MODIFIED: { status: 304, description: 'Ressource inchangée depuis la dernière lecture' },
  TEMPORARY_REDIRECT: { status: 307, description: 'Redirection temporaire' },
  PERMANENT_REDIRECT: { status: 308, description: 'Redirection définitive' },
} as const satisfies Record<string, { status: number; description: string }>

export type ResultCode = keyof typeof RESULTS
export type RedirectCode = { [C in ResultCode]: (typeof RESULTS)[C]['status'] extends 301 | 302 | 307 | 308 ? C : never }[ResultCode]

// Tous les codes de l'API, succès et erreurs
export type HttpCode = ResultCode | ErrorCode

export const resultCodeSchema = z.enum(Object.keys(RESULTS) as [ResultCode, ...ResultCode[]])
export const httpCodeSchema = z.enum([...resultCodeSchema.options, ...(Object.keys(ERRORS) as ErrorCode[])] as [HttpCode, ...HttpCode[]])

// Statut HTTP d'un code, quel que soit son catalogue
export function statusOf(code: HttpCode): number {
  return code in RESULTS ? RESULTS[code as ResultCode].status : ERRORS[code as ErrorCode].status
}

// ---------- Envoi ----------

type ResultOptions = { location?: string }

// Envoie une réponse réussie : statut déduit du code ; pas de corps pour 204 et 304
export function sendResult(res: Response, code: ResultCode, data?: unknown, { location }: ResultOptions = {}): void {
  const { status } = RESULTS[code]
  res.status(status)
  if (location) res.location(location)
  if (status === 204 || status === 304 || data === undefined) {
    res.end()
    return
  }
  res.json(data)
}

// Raccourcis lisibles
export const ok = (res: Response, data: unknown) => sendResult(res, 'OK', data)
export const created = (res: Response, data: unknown, location?: string) => sendResult(res, 'CREATED', data, { location })
export const noContent = (res: Response) => sendResult(res, 'NO_CONTENT')
export const redirect = (res: Response, code: RedirectCode, url: string) => res.redirect(RESULTS[code].status, url)
