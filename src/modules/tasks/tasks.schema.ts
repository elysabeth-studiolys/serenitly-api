import { z } from 'zod'

export const taskSchema = z
  .object({
    id: z.uuid(),
    projectId: z.uuid().nullable().meta({ description: 'Projet de la tâche, null pour une tâche simple' }),
    title: z.string().meta({ example: 'Appeler le médecin' }),
    dueDate: z.iso.date().nullable().meta({ example: '2026-12-20' }),
    isDone: z.boolean().meta({ example: false }),
    updatedAt: z.iso.datetime(),
  })
  .meta({ description: 'Tâche simple ou tâche d’un projet' })

export const createTaskSchema = z
  .object({
    id: z.uuid().optional().meta({ description: 'UUID généré par l’app (hors ligne). Généré par le serveur s’il est absent.' }),
    projectId: z.uuid().nullable().optional().meta({ description: 'Projet de la tâche. Absent ou null : tâche simple.' }),
    title: z.string().trim().min(1).max(150).meta({ example: 'Appeler le médecin' }),
    dueDate: z.iso.date().nullable().optional().meta({ example: '2026-12-20', description: 'Échéance (YYYY-MM-DD). null l’efface.' }),
    isDone: z.boolean().optional().meta({ example: false }),
  })
  .meta({ description: 'Tâche à ajouter' })

export const updateTaskSchema = createTaskSchema.omit({ id: true }).partial()

// ?projectId=<uuid> : les tâches d'un projet ; ?projectId=none : les tâches sans projet ; absent : toutes
export const tasksQuery = z.object({
  projectId: z.union([z.uuid(), z.literal('none')]).optional(),
})

export type CreateTaskInput = z.infer<typeof createTaskSchema>
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>
