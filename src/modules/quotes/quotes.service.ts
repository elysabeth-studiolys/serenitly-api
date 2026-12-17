import { notFound } from '../../lib/errors.js'
import { prisma } from '../../lib/prisma.js'

// Couche service : Prisma et règles métier, sans req ni res.
// Catalogue commun : lecture seule. L'écriture sera réservée à ROLE_ADMIN.
const quoteSelect = { id: true, quoteText: true, author: true, updatedAt: true } as const

export function listQuotes() {
  return prisma.quote.findMany({ select: quoteSelect, orderBy: { createdAt: 'asc' } })
}

export async function getQuote(id: string) {
  const quote = await prisma.quote.findUnique({ where: { id }, select: quoteSelect })
  if (!quote) throw notFound('Citation')
  return quote
}
