import 'dotenv/config'
import { z } from 'zod'

// La configuration est validée au démarrage : une variable manquante arrête l'API tout de suite,
// plutôt que de provoquer une erreur obscure plus tard.
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().regex(/^(mysql|mariadb):\/\//, 'DATABASE_URL doit commencer par mysql:// ou mariadb://'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET doit contenir au moins 32 caractères'),
  JWT_ACCESS_TTL: z.string().default('15m'),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
  CORS_ORIGINS: z
    .string()
    .default('')
    .transform((value) => value.split(',').map((origin) => origin.trim()).filter(Boolean)),
})

const parsed = envSchema.safeParse(process.env)
if (!parsed.success) {
  console.error(`Configuration invalide :\n${z.prettifyError(parsed.error)}`)
  process.exit(1)
}

export const env = parsed.data
