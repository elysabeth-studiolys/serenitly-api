import { z } from 'zod'

export const habitSchema = z
  .object({
    id: z.uuid(),
    name: z.string().trim().min(1).max(100).meta({ example: 'Faire du sport' }),
    updatedAt: z.iso.datetime(),
  })
  .meta({ description: 'Habitude' })

export const createHabitSchema = z
  .object({
    id: z.uuid().optional().meta({ description: 'UUID généré par l’app (hors ligne). Généré par le serveur s’il est absent.' }),
    name: z.string().trim().min(1).max(100).meta({ example: 'Faire du sport' }),
  })
  .meta({ description: 'Habitude à ajouter' })

export const completionSchema = z
  .object({
    id: z.uuid(),
    habitId: z.uuid(),
    date: z.iso.date().meta({ example: '2026-12-16' }),
    isCompleted: z.boolean().meta({ example: true }),
    updatedAt: z.iso.datetime(),
  })
  .meta({ description: 'Suivi d’une habitude pour un jour' })

export const setCompletionSchema = z
  .object({
    id: z.uuid().optional().meta({ description: 'UUID généré par l’app (hors ligne), utilisé seulement à la création. Généré par le serveur s’il est absent.' }),
    isCompleted: z.boolean().meta({ example: true }),
  })
  .meta({ description: 'Habitude cochée ou décochée pour ce jour' })

export const completionParams = z.object({ id: z.uuid(), date: z.iso.date() })

// from et to sont inclus ; from ne peut pas être après to
export const completionsQuery = z
  .object({ from: z.iso.date().optional(), to: z.iso.date().optional() })
  .refine((q) => !q.from || !q.to || q.from <= q.to, { message: 'from doit être avant ou égal à to', path: ['from'] })

export const updateHabitSchema = createHabitSchema.omit({ id: true }).partial()
export type CreateHabitInput = z.infer<typeof createHabitSchema>
export type UpdateHabitInput = z.infer<typeof updateHabitSchema>
export type SetCompletionInput = z.infer<typeof setCompletionSchema>
export type CompletionsQuery = z.infer<typeof completionsQuery>