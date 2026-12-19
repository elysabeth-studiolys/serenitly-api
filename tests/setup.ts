import { afterAll } from 'vitest'
import { prisma } from '../src/lib/prisma.js'

// Sans ça, la connexion à MariaDB resterait ouverte à la fin de chaque fichier de test
afterAll(async () => {
  await prisma.$disconnect()
})
