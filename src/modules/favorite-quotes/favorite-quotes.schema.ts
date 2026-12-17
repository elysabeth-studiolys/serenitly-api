import { z } from 'zod'
import { quoteSchema } from '../quotes/quotes.schema.js'

// Une citation du catalogue mise en favori par l'utilisatrice, avec la citation elle-même
export const favoriteQuoteSchema = z
  .object({
    id: z.uuid(),
    quoteId: z.uuid(),
    quote: quoteSchema,
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .meta({ description: 'Citation du catalogue mise en favori' })

export const createFavoriteQuoteSchema = z
  .object({
    id: z.uuid().optional().meta({ description: 'UUID généré par l’app (hors ligne). Généré par le serveur s’il est absent.' }),
    quoteId: z.uuid().meta({ description: 'Citation du catalogue à mettre en favori' }),
  })
  .meta({ description: 'Favori à ajouter' })

export type CreateFavoriteQuoteInput = z.infer<typeof createFavoriteQuoteSchema>
