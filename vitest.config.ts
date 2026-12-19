import { config } from 'dotenv'
import { defineConfig } from 'vitest/config'

// .env.test est lu ici et injecté dans process.env avant chaque fichier de test :
// comme dotenv n'écrase pas une variable déjà définie, ces valeurs passent avant celles de .env.
const testEnv = config({ path: '.env.test', quiet: true }).parsed ?? {}

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    env: testEnv,
    // Recrée la base serenitly_test une fois, avant tous les fichiers
    globalSetup: ['tests/global-setup.ts'],
    // Ferme la connexion Prisma à la fin de chaque fichier
    setupFiles: ['tests/setup.ts'],
    // Tous les fichiers partagent la même base : un fichier à la fois
    fileParallelism: false,
    // bcrypt (coût 12) est lent exprès : 5 s ne suffisent pas toujours sur une machine chargée
    testTimeout: 30_000,
    // Les migrations au démarrage peuvent prendre quelques secondes
    hookTimeout: 60_000,
  },
})
