import type { Response, Request } from "express";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { sendError, validate } from "../../lib/http.js";
import { DEMO_USER_ID } from "../../lib/demo-user.js";
import { toDateOrNull, toDayOrNull } from "../../lib/dates.js";
import { createTaskSchema, tasksQuery, updateTaskSchema } from "./tasks.schema.js";

// Tâches simples (projectId null) et tâches de projet, dans la même table
const select = { id: true, projectId: true, title: true, dueDate: true, isDone: true, updatedAt: true } as const

// L'échéance est renvoyée au format YYYY-MM-DD, comme dans la doc
type Task = { id: string; projectId: string | null; title: string; dueDate: Date | null; isDone: boolean; updatedAt: Date }
const format = (task: Task) => ({ ...task, dueDate: toDayOrNull(task.dueDate) })

// Un projectId doit désigner un projet de l'utilisatrice (undefined et null : pas de projet à vérifier)
async function projectExists(projectId: string | null | undefined): Promise<boolean> {
    if (projectId === undefined || projectId === null) return true
    const project = await prisma.project.findFirst({ where: { id: projectId, userId: DEMO_USER_ID, deletedAt: null } })
    return project !== null
}

const router = Router()

router.get('/', async (req: Request, res: Response) => {
    const query = validate(tasksQuery, req.query, res)
    if (!query) return

    // none -> projectId null ; uuid -> ce projet ; absent -> pas de filtre
    const projectId = query.projectId === 'none' ? null : query.projectId
    const tasks = await prisma.task.findMany({
        where: { userId: DEMO_USER_ID, deletedAt: null, projectId },
        select,
        orderBy: { createdAt: 'desc' },
    })
    res.json(tasks.map(format))
});

router.post('/', async (req: Request, res: Response) => {
    const data = validate(createTaskSchema, req.body, res)
    if (!data) return

    if (!(await projectExists(data.projectId))) {
        sendError(res, 400, 'BAD_REQUEST', 'Projet introuvable')
        return
    }

    const { id, projectId, dueDate, ...rest } = data
    const task = await prisma.task.create({
        data: {
            ...rest,
            id: id ?? crypto.randomUUID(),
            userId: DEMO_USER_ID,
            projectId: projectId ?? null,
            dueDate: toDateOrNull(dueDate),
        },
        select,
    })
    res.status(201).location(`/api/tasks/${task.id}`).json(format(task))
});

router.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const task = await prisma.task.findFirst({
        where: { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null },
        select,
    })
    if (!task) {
        sendError(res, 404, 'NOT_FOUND', 'Tâche introuvable')
        return
    }
    res.json(format(task))
});

router.patch('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const data = validate(updateTaskSchema, req.body, res)
    if (!data) return

    // projectId à null détache la tâche de son projet
    if (!(await projectExists(data.projectId))) {
        sendError(res, 400, 'BAD_REQUEST', 'Projet introuvable')
        return
    }

    const { dueDate, ...rest } = data
    const where = { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null }
    const { count } = await prisma.task.updateMany({
        where,
        data: { ...rest, dueDate: toDateOrNull(dueDate), updatedAt: new Date() },
    })
    if (count === 0) {
        sendError(res, 404, 'NOT_FOUND', 'Tâche introuvable')
        return
    }
    const task = await prisma.task.findFirst({ where, select })
    res.json(task && format(task))
});

router.delete('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const now = new Date()
    const { count } = await prisma.task.updateMany({
        where: { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null },
        data: { deletedAt: now, updatedAt: now },
    })
    if (count === 0) {
        sendError(res, 404, 'NOT_FOUND', 'Tâche introuvable')
        return
    }
    res.status(204).end()
});

export default router
