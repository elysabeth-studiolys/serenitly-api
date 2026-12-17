import { z } from 'zod'
import { badRequest } from './errors.js'

export function parse<T extends z.ZodType>(schema: T, data: unknown): z.output<T> {
  const result = schema.safeParse(data)
  if (!result.success) {
    throw badRequest('Données invalides', z.flattenError(result.error))
  }
  return result.data
}

export const idParams = z.object({ id: z.uuid() })

export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})
export type Pagination = z.output<typeof paginationQuery>

export const skipTake = ({ page, limit }: Pagination) => ({ skip: (page - 1) * limit, take: limit })

export function paginate<T>(data: T[], total: number, { page, limit }: Pagination) {
  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } }
}

export const toDate = (day: string) => new Date(`${day}T00:00:00.000Z`)
export const toDay = (date: Date) => date.toISOString().slice(0, 10)
