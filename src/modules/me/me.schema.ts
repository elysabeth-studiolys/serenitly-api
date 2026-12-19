import { z } from 'zod'
import { rolesSchema } from '../../lib/roles.js'

const nickname = z.string().trim().min(2).max(32).meta({ example: 'Léa' })

// Le compte de l'utilisateur connecté. Jamais le hash du mot de passe.
export const meSchema = z
  .object({
    id: z.uuid(),
    email: z.email().meta({ example: 'lea@exemple.fr' }),
    nickname: nickname.nullable(),
    roles: rolesSchema.meta({ example: ['ROLE_USER'] }),
    healthConsentAt: z.iso.datetime().nullable().meta({ description: 'Date du consentement au traitement des données de santé' }),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .meta({ description: 'Mon compte' })

// Seul le pseudo se modifie ici : les autres champs envoyés sont ignorés
export const updateMeSchema = z.object({ nickname }).meta({ description: 'Modification de mon compte (le pseudo seulement)' })

export type UpdateMeInput = z.infer<typeof updateMeSchema>
