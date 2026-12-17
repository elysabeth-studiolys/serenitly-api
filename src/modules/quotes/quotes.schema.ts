import { z } from 'zod'

// Citation du catalogue commun : en lecture seule dans l'API pour l'instant (remplie par le seed)
export const quoteSchema = z
  .object({
    id: z.uuid(),
    quoteText: z.string().meta({ example: "Sauf la naissance, tout le reste peut s'acquérir par le talent, le savoir, l'intelligence, le génie." }),
    author: z.string().nullable().meta({ example: 'Fiodor Dostoïevski' }),
    updatedAt: z.iso.datetime(),
  })
  .meta({ description: 'Citation du catalogue commun de l’app' })
