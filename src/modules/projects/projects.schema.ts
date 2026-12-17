import { z } from 'zod'

const priority = z
  .enum(['low', 'medium', 'high', 'urgent'])
  .meta({ example: 'high', description: 'Priorité : low, medium (par défaut), high ou urgent' })

// Tâche telle qu'elle apparaît dans le détail d'un projet
export const projectTaskSchema = z.object({
  id: z.uuid(),
  title: z.string().meta({ example: 'Réserver la salle' }),
  dueDate: z.iso.date().nullable().meta({ example: '2026-12-20' }),
  isDone: z.boolean().meta({ example: false }),
  updatedAt: z.iso.datetime(),
})

export const projectSchema = z
  .object({
    id: z.uuid(),
    title: z.string().meta({ example: 'Organiser l’anniversaire de Léa' }),
    category: z.string().nullable().meta({ example: 'Personnel' }),
    description: z.string().nullable().meta({ example: 'Fête surprise le samedi soir' }),
    dueDate: z.iso.date().nullable().meta({ example: '2026-12-31' }),
    isDone: z.boolean().meta({ example: false }),
    priority,
    updatedAt: z.iso.datetime(),
  })
  .meta({ description: 'Projet' })

export const projectWithTasksSchema = projectSchema
  .extend({ tasks: z.array(projectTaskSchema) })
  .meta({ description: 'Projet avec ses tâches non supprimées' })

export const createProjectSchema = z
  .object({
    id: z.uuid().optional().meta({ description: 'UUID généré par l’app (hors ligne). Généré par le serveur s’il est absent.' }),
    title: z.string().trim().min(1).max(150).meta({ example: 'Organiser l’anniversaire de Léa' }),
    category: z.string().trim().max(50).nullable().optional().meta({ example: 'Personnel' }),
    description: z.string().trim().nullable().optional().meta({ example: 'Fête surprise le samedi soir' }),
    dueDate: z.iso.date().nullable().optional().meta({ example: '2026-12-31', description: 'Échéance (YYYY-MM-DD). null l’efface.' }),
    isDone: z.boolean().optional().meta({ example: false }),
    priority: priority.optional(),
  })
  .meta({ description: 'Projet à ajouter' })

export const updateProjectSchema = createProjectSchema.omit({ id: true }).partial()

export type CreateProjectInput = z.infer<typeof createProjectSchema>
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>
