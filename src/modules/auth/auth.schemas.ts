import z from "zod";

const email = z.email().trim().toLowerCase().max(255)

export const registerSchema = z.object({
    email,
    password: z.string().min(12, '12 caractères minimum').max(128),
    nickname: z.string().trim().min(2).max(32),
    healthConsent: z.literal(true, { error: 'Le consentement au traitement des données de santé est obligatoire' }).meta({ description: 'Doit valoir true : consentement explicite au traitement des données de santé (humeur, sommeil)',
    })
})

export const loginSchema = z.object({ email, password: z.string().min(12).max(128) })

export const refreshSchema = z.object({ refreshToken: z.string().min(1) })

export const tokensSchema = z.object({
    tokenType: z.literal('Bearer'),
    accessToken: z.string(),
    refreshToken: z.string(),
    expiresIn: z.string().meta({ example: '15m' }),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>