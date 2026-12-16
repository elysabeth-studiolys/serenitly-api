// Seed de développement : un compte de démo avec quelques données dans chaque table.
// Relançable : le compte de démo et ses données sont supprimés puis recréés.

import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import { PrismaMariaDb } from '@prisma/adapter-mariadb'
import { PrismaClient } from '../src/generated/prisma/client.js'

const EMAIL = 'demo@serenitly.test'
// Id fixe : le même que DEMO_USER_ID dans src/lib/demo-user.ts
const USER_ID = '00000000-0000-4000-8000-000000000001'

const prisma = new PrismaClient({ adapter: new PrismaMariaDb(process.env.DATABASE_URL!) })

// Jour J - n à minuit UTC (colonnes DATE)
function daysAgo(n: number): Date {
  const d = new Date()
  d.setUTCHours(0, 0, 0, 0)
  d.setUTCDate(d.getUTCDate() - n)
  return d
}

async function main() {
  // Tâches d'abord : la clé étrangère tasks -> projects est en RESTRICT
  await prisma.task.deleteMany({ where: { user: { email: EMAIL } } })
  await prisma.user.deleteMany({ where: { email: EMAIL } })

  const userId = USER_ID
  await prisma.user.create({
    data: {
      id: userId,
      email: EMAIL,
      // Pas encore d'authentification : valeur factice, à remplacer par un vrai hash avec le login
      passwordHash: 'seed-no-login',
      nickname: 'Démo',
      roles: ['ROLE_USER'],
      healthConsentAt: new Date(),
    },
  })

  // 14 derniers jours de check-in
  await prisma.moodEntry.createMany({
    data: Array.from({ length: 14 }, (_, i) => ({
      id: randomUUID(),
      userId,
      date: daysAgo(i),
      mood: 4 + (i % 5),
      motivation: 5 + (i % 4),
      sleep: 6 + (i % 3),
    })),
  })

  const habits = ['Lessive', 'Ménage', 'Méditation'].map((name) => ({ id: randomUUID(), userId, name }))
  await prisma.habit.createMany({ data: habits })
  await prisma.habitCompletion.createMany({
    data: habits.flatMap((habit, h) =>
      Array.from({ length: 7 }, (_, i) => ({
        id: randomUUID(),
        habitId: habit.id,
        date: daysAgo(i),
        isCompleted: (i + h) % 2 === 0,
      })),
    ),
  })

  const projectId = randomUUID()
  await prisma.project.create({
    data: {
      id: projectId,
      userId,
      title: 'Soutenance CDA',
      category: 'Professionnel',
      description: 'Préparer le dossier et la démo',
      dueDate: daysAgo(-30),
      priority: 'high',
    },
  })

  await prisma.task.createMany({
    data: [
      { title: 'Ranger la cuisine', dueDate: daysAgo(0), isDone: true },
      { title: 'Faire les papiers', dueDate: daysAgo(-2) },
      { title: 'Appeler le médecin', dueDate: daysAgo(-1) },
      { title: 'Rédiger le dossier projet', projectId, isDone: true },
      { title: 'Préparer les slides', projectId },
      { title: 'Répéter la démo', projectId },
    ].map((task) => ({ id: randomUUID(), userId, ...task })),
  })

  await prisma.journalEntry.createMany({
    data: [
      { content: 'Bonne journée, beaucoup avancé sur l’API.', tags: ['travail'] },
      { content: 'Fatiguée, couchée tôt.', tags: [] },
    ].map((entry) => ({ id: randomUUID(), userId, ...entry })),
  })

  await prisma.metricNote.create({
    data: {
      id: randomUUID(),
      userId,
      metricType: 'mood',
      weekStart: daysAgo(7),
      content: 'Baisse d’humeur en début de semaine',
    },
  })

  await prisma.quote.createMany({
    data: [
      { quoteText: 'On ne voit bien qu’avec le cœur', author: 'Antoine de Saint-Exupéry', isFavorite: true},
      { quoteText: 'Sois doux avec toi-même', author: null, isFavorite: false},
    ].map((quote) => ({ id: randomUUID(), userId, ...quote })),
  })

  console.log(`Seed OK : ${EMAIL}`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
