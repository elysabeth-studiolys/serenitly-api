import { z } from 'zod'

// Rôles possibles d'un utilisateur.
// En base, User.roles est une colonne Json : c'est ici que la liste des valeurs valides est définie.
export const ROLES = ['ROLE_USER', 'ROLE_ADMIN'] as const

export type Role = (typeof ROLES)[number]

// Rôles donnés à un nouvel utilisateur
export const DEFAULT_ROLES: Role[] = ['ROLE_USER']

export const roleSchema = z.enum(ROLES)
export const rolesSchema = z.array(roleSchema)
