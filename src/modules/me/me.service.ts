import { unauthorized } from '../../lib/errors.js'
import { prisma } from '../../lib/prisma.js'
import { rolesSchema } from '../../lib/roles.js'
import type { UpdateMeInput } from './me.schema.js'

// Couche service : Prisma et règles métier, sans req ni res.
// select explicite : le hash du mot de passe ne sort jamais de la base
const select = { id: true, email: true, nickname: true, roles: true, healthConsentAt: true, createdAt: true, updatedAt: true } as const

type User = { roles: unknown } & Record<string, unknown>
// roles est une colonne Json : on vérifie qu'elle contient bien des rôles connus
const format = <T extends User>(user: T) => ({ ...user, roles: rolesSchema.parse(user.roles) })

export async function getMe(userId: string) {
  const user = await prisma.user.findFirst({ where: { id: userId, deletedAt: null }, select })
  // Jeton encore valide mais compte supprimé : la session n'a plus lieu d'être
  if (!user) throw unauthorized('UNAUTHORIZED', 'Compte introuvable')
  return format(user)
}

export async function updateMe(userId: string, data: UpdateMeInput) {
  const { count } = await prisma.user.updateMany({
    where: { id: userId, deletedAt: null },
    data: { nickname: data.nickname, updatedAt: new Date() },
  })
  if (count === 0) throw unauthorized('UNAUTHORIZED', 'Compte introuvable')
  return getMe(userId)
}

// Droit à l'oubli (RGPD) : effacement réel, pas de suppression logique ici.
// Les tâches d'abord : la clé étrangère tasks -> projects est en RESTRICT.
// Le reste part en cascade avec l'utilisateur, refresh tokens compris.
export async function deleteMe(userId: string) {
  await getMe(userId)
  await prisma.$transaction([
    prisma.task.deleteMany({ where: { userId } }),
    prisma.user.deleteMany({ where: { id: userId } }),
  ])
}
