import 'dotenv/config'
import { defineConfig, env } from 'prisma/config'

// Les migrations utilisent le compte propriétaire (root en local).
// L'application, elle, se connecte avec DATABASE_URL (compte serenitly_api).
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: env('DATABASE_URL_OWNER'),
  },
})
