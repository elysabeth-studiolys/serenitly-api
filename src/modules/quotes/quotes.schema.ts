import { z } from 'zod'

// Un schéma Zod sert deux fois : valider les données reçues, et générer la documentation OpenAPI.

export const quoteSchema = z
  .object({
    id: z.uuid(),
    quoteText: z.string().meta({ example: "Sauf la naissance, tout le reste peut s'acquérir par le talent, le savoir, l'intelligence, le génie." }),
    author: z.string().nullable().meta({ example: 'Fiodor Dostoïevski' }),
    isFavorite: z.boolean().meta({ example: true }),
    updatedAt: z.iso.datetime(),
  })
  .meta({ description: 'Citation mise en favori' })

export const createQuoteSchema = z
  .object({
    id: z.uuid().optional().meta({ description: 'UUID généré par l’app (hors ligne). Généré par le serveur s’il est absent.' }),
    quoteText: z.string().trim().min(1).max(500).meta({ example: "Sauf la naissance, tout le reste peut s'acquérir par le talent, le savoir, l'intelligence, le génie." }),
    author: z.string().trim().max(100).nullable().optional().meta({ example: 'Fiodor Dostoïevski' }),
    isFavorite: z.boolean().optional().meta({ example: true }),
  })
  .meta({ description: 'Citation à ajouter' })


export const updateQuoteSchema = createQuoteSchema.omit({ id: true }).partial()

export type CreateQuoteInput = z.infer<typeof createQuoteSchema>
export type UpdateQuoteInput = z.infer<typeof updateQuoteSchema>
