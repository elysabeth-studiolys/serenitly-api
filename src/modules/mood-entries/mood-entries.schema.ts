import { z } from 'zod'
import { paginationQuery } from '../../lib/validation.js'

// Note de 0 à 10
const score = (example: number) => z.int().min(0).max(10).meta({ example })

export const moodEntrySchema = z
  .object({
    id: z.uuid(),
    date: z.iso.date().meta({ example: '2026-12-16' }),
    mood: score(7),
    motivation: score(6),
    sleep: score(8),
    updatedAt: z.iso.datetime(),
  })
  .meta({ description: 'Check-in du jour : humeur, motivation et sommeil, notés de 0 à 10' })

export const createMoodEntrySchema = z
  .object({
    id: z.uuid().optional().meta({ description: 'UUID généré par l’app (hors ligne). Généré par le serveur s’il est absent.' }),
    date: z.iso.date().meta({ example: '2026-12-16', description: 'Jour du check-in, aujourd’hui ou dans le passé. Un seul check-in par jour.' }),
    mood: score(7),
    motivation: score(6),
    sleep: score(8),
  })
  .meta({ description: 'Check-in à ajouter' })

// La date d'un check-in ne se modifie pas : on ne change que les notes
export const updateMoodEntrySchema = createMoodEntrySchema.omit({ id: true, date: true }).partial()

// Query de GET /api/mood-entries : période facultative (bornes incluses) et pagination
export const listMoodEntriesQuery = paginationQuery
  .extend({
    from: z.iso.date().optional().meta({ example: '2026-12-01', description: 'Premier jour inclus' }),
    to: z.iso.date().optional().meta({ example: '2026-12-31', description: 'Dernier jour inclus' }),
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, { message: 'from doit être avant to', path: ['from'] })

export type CreateMoodEntryInput = z.infer<typeof createMoodEntrySchema>
export type UpdateMoodEntryInput = z.infer<typeof updateMoodEntrySchema>
export type ListMoodEntriesQuery = z.output<typeof listMoodEntriesQuery>
