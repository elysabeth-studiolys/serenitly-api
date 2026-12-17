import { z } from 'zod'

// 10 tags au maximum, de 1 à 30 caractères ; les doublons sont retirés
const tags = z
  .array(z.string().trim().min(1).max(30))
  .max(10)
  .transform((list) => [...new Set(list)])
  .meta({ example: ['gratitude', 'travail'], description: '10 tags au maximum, de 1 à 30 caractères. Les doublons sont retirés.' })

export const journalEntrySchema = z
  .object({
    id: z.uuid(),
    content: z.string().meta({ example: 'Bonne journée : j’ai enfin terminé mon dossier.' }),
    tags: z.array(z.string()).meta({ example: ['gratitude', 'travail'] }),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .meta({ description: 'Entrée du journal' })

export const createJournalEntrySchema = z
  .object({
    id: z.uuid().optional().meta({ description: 'UUID généré par l’app (hors ligne). Généré par le serveur s’il est absent.' }),
    content: z.string().trim().min(1).meta({ example: 'Bonne journée : j’ai enfin terminé mon dossier.' }),
    // Pas de .default([]) ici : dans le PATCH, il effacerait les tags à chaque modification du texte
    tags: tags.optional(),
  })
  .meta({ description: 'Entrée de journal à ajouter' })

export const updateJournalEntrySchema = createJournalEntrySchema.omit({ id: true }).partial()

export type CreateJournalEntryInput = z.infer<typeof createJournalEntrySchema>
export type UpdateJournalEntryInput = z.infer<typeof updateJournalEntrySchema>
