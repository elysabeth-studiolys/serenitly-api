import { execSync } from 'node:child_process'
import { config } from 'dotenv'
import { PrismaMariaDb } from '@prisma/adapter-mariadb'
import { PrismaClient } from '../src/generated/prisma/client.js'

const TEST_DB = /\/serenitly_test(\?|$)/

// Exécuté une seule fois avant tous les tests, dans un processus à part (d'où le chargement de .env.test ici).
export default async function setup() {
  const env = { ...process.env, ...config({ path: '.env.test', quiet: true }).parsed }

  // Garde-fou : les tables sont vidées juste après, on refuse tout ce qui n'est pas la base de test
  for (const name of ['DATABASE_URL', 'DATABASE_URL_OWNER'] as const) {
    if (!TEST_DB.test(env[name] ?? '')) throw new Error(`${name} doit viser la base serenitly_test, pas : ${env[name]}`)
  }

  // 1. Crée la base si besoin et applique les migrations manquantes (compte root, via prisma.config.ts).
  //    deploy ne supprime jamais rien : contrairement à migrate reset, il ne détruit pas de données.
  execSync('pnpm exec prisma migrate deploy', { env, stdio: 'pipe' })

  // 2. Mêmes droits que sur la base de dev : le compte de l'API lit et écrit, sans toucher au schéma
  execSync('pnpm exec prisma db execute --stdin', {
    env,
    stdio: 'pipe',
    input: "GRANT SELECT, INSERT, UPDATE, DELETE ON serenitly_test.* TO 'serenitly_api'@'%';",
  })

  // 3. Tables vidées : chaque fichier de test crée ses propres comptes
  const prisma = new PrismaClient({ adapter: new PrismaMariaDb(env.DATABASE_URL!) })
  try {
    // Tâches d'abord : la clé étrangère tasks -> projects est en RESTRICT. Le reste part en cascade avec users.
    await prisma.task.deleteMany()
    await prisma.user.deleteMany()
    await prisma.quote.deleteMany()
  } finally {
    await prisma.$disconnect()
  }
}
