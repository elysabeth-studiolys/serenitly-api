import { z } from 'zod'

const metricType = z
  .enum(['mood', 'motivation', 'sleep'])
  .meta({ example: 'sleep', description: 'Métrique concernée : humeur (mood), motivation ou sommeil (sleep)' })

export const metricNoteSchema = z
  .object({
    id: z.uuid(),
    metricType,
    weekStart: z.iso.date().meta({ example: '2026-12-14' }),
    content: z.string().meta({ example: 'Je me suis couchée plus tôt cette semaine.' }),
    updatedAt: z.iso.datetime(),
  })
  .meta({ description: 'Note de la semaine sur une métrique' })

export const createMetricNoteSchema = z
  .object({
    id: z.uuid().optional().meta({ description: 'UUID généré par l’app (hors ligne). Généré par le serveur s’il est absent.' }),
    metricType,
    weekStart: z.iso.date().meta({ example: '2026-12-14', description: 'Premier jour de la semaine concernée (YYYY-MM-DD)' }),
    content: z.string().trim().min(1).meta({ example: 'Je me suis couchée plus tôt cette semaine.' }),
  })
  .meta({ description: 'Note de la semaine à ajouter' })

// Seul le texte se modifie : la métrique et la semaine restent celles de la création
export const updateMetricNoteSchema = createMetricNoteSchema.pick({ content: true }).partial()

export type CreateMetricNoteInput = z.infer<typeof createMetricNoteSchema>
export type UpdateMetricNoteInput = z.infer<typeof updateMetricNoteSchema>
