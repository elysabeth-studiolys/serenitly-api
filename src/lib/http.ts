import type { Response } from "express";
import { z } from "zod";

export function sendError(res: Response, status: number, code: string, message: string, details?: unknown): void {
    res.status(status).json({ error: { code, message, details } })
}

export function validate<T extends z.ZodType>(schema: T, data: unknown, res: Response): z.output<T> | null {
  const result = schema.safeParse(data)
  if (!result.success) {
    sendError(res, 400, 'BAD_REQUEST', 'Données invalides', z.flattenError(result.error))
    return null
  }
  return result.data
}