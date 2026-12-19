import type { Response } from "express";
import { z } from "zod";
import { ERRORS, toErrorBody, type ErrorCode } from "./errors.js";

// Statut HTTP déduit du code (catalogue ERRORS) ; message par défaut du catalogue si aucun n'est donné
export function sendError(res: Response, code: ErrorCode, message?: string, details?: unknown): void {
    res.status(ERRORS[code].status).json(toErrorBody(code, message, details))
}

export function validate<T extends z.ZodType>(schema: T, data: unknown, res: Response): z.output<T> | null {
  const result = schema.safeParse(data)
  if (!result.success) {
    sendError(res, 'BAD_REQUEST', 'Données invalides', z.flattenError(result.error))
    return null
  }
  return result.data
}
