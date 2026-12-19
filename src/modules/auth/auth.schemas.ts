import z from "zod";

const email = z.email().trim().toLowerCase().max(255).meta({ example: 'lea@exemple.fr' })
const password = z.string().min(12, '12 caractères minimum').max(128).meta({ example: 'un-mot-de-passe-solide' })
const deviceName = z.string().trim().min(1).max(100).optional().meta({ example: 'iPhone de Léa', description: 'Nom de l’appareil, pour reconnaître la session' })

export const registerSchema = z.object({
    email,
    password,
    nickname: z.string().trim().min(2).max(32).optional().meta({ example: 'Léa' }),
    healthConsent: z.literal(true, { error: 'Le consentement au traitement des données de santé est obligatoire' }).meta({ description: 'Doit valoir true : consentement explicite au traitement des données de santé (humeur, sommeil)',
    }),
    deviceName,
}).meta({ description: 'Création de compte' })

export const loginSchema = z.object({ email, password, deviceName }).meta({ description: 'Connexion' })

export const refreshSchema = z.object({ refreshToken: z.string().min(1) }).meta({ description: 'Refresh token reçu à la connexion ou au dernier rafraîchissement' })

export const tokensSchema = z.object({
    tokenType: z.literal('Bearer'),
    accessToken: z.string(),
    refreshToken: z.string(),
    expiresIn: z.string().meta({ example: '15m' }),
}).meta({ description: 'Paire de jetons : accessToken (courte durée) et refreshToken (à usage unique)' })

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
