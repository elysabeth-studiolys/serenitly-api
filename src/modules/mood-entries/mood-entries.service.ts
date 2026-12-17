import { today, toDay } from '../../lib/dates.js'
import { badRequest, notFound } from '../../lib/errors.js'
import { prisma } from '../../lib/prisma.js'
import { paginate, skipTake, toDate } from '../../lib/validation.js'
import type { CreateMoodEntryInput, ListMoodEntriesQuery, UpdateMoodEntryInput } from './mood-entries.schema.js'

// Couche service : Prisma et règles métier, sans req ni res.
// Check-in quotidien : un seul par jour (doublon -> 409 via errorHandler)
const select = { id: true, date: true, mood: true, motivation: true, sleep: true, updatedAt: true } as const

type MoodEntry = { id: string; date: Date; mood: number; motivation: number; sleep: number; updatedAt: Date }
const format = (entry: MoodEntry) => ({ ...entry, date: toDay(entry.date) })

export async function listMoodEntries(userId: string, query: ListMoodEntriesQuery) {
  const where = {
    userId,
    deletedAt: null,
    ...((query.from || query.to) && {
      date: {
        ...(query.from && { gte: toDate(query.from) }),
        ...(query.to && { lte: toDate(query.to) }),
      },
    }),
  }
  // Une seule transaction : la page et le total sont lus sur le même état de la base
  const [entries, total] = await prisma.$transaction([
    prisma.moodEntry.findMany({ where, select, orderBy: { date: 'desc' }, ...skipTake(query) }),
    prisma.moodEntry.count({ where }),
  ])
  return paginate(entries.map(format), total, query)
}

export async function getMoodEntry(userId: string, id: string) {
  const entry = await prisma.moodEntry.findFirst({ where: { id, userId, deletedAt: null }, select })
  if (!entry) throw notFound('Check-in')
  return format(entry)
}

export async function createMoodEntry(userId: string, data: CreateMoodEntryInput) {
  // Règle de gestion : pas de check-in pour un jour qui n'est pas encore arrivé
  if (data.date > today()) throw badRequest('Impossible de créer un check-in dans le futur')

  const entry = await prisma.moodEntry.create({
    data: {
      id: data.id ?? crypto.randomUUID(),
      userId,
      date: toDate(data.date),
      mood: data.mood,
      motivation: data.motivation,
      sleep: data.sleep,
    },
    select,
  })
  return format(entry)
}

export async function updateMoodEntry(userId: string, id: string, data: UpdateMoodEntryInput) {
  const where = { id, userId, deletedAt: null }
  // updateMany filtre aussi sur userId : impossible de modifier le check-in de quelqu'un d'autre
  const { count } = await prisma.moodEntry.updateMany({ where, data: { ...data, updatedAt: new Date() } })
  if (count === 0) throw notFound('Check-in')
  return getMoodEntry(userId, id)
}
