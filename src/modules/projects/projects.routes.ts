import type { Response, Request } from "express";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { sendError, validate } from "../../lib/http.js";
import { DEMO_USER_ID } from "../../lib/demo-user.js";
import { toDateOrNull, toDayOrNull } from "../../lib/dates.js";
import { createProjectSchema, updateProjectSchema } from "./projects.schema.js";

const select = {
    id: true,
    title: true,
    category: true,
    description: true,
    dueDate: true,
    isDone: true,
    priority: true,
    updatedAt: true,
} as const

const taskSelect = { id: true, title: true, dueDate: true, isDone: true, updatedAt: true } as const

// L'échéance est renvoyée au format YYYY-MM-DD, comme dans la doc
const format = <T extends { dueDate: Date | null }>(item: T) => ({ ...item, dueDate: toDayOrNull(item.dueDate) })

const router = Router()

router.get('/', async (_req: Request, res: Response) => {
    const projects = await prisma.project.findMany({
        where: { userId: DEMO_USER_ID, deletedAt: null },
        select,
        orderBy: { createdAt: 'desc' },
    })
    res.json(projects.map(format))
});

router.post('/', async (req: Request, res: Response) => {
    const data = validate(createProjectSchema, req.body, res)
    if (!data) return

    const { id, dueDate, ...rest } = data
    const project = await prisma.project.create({
        data: { ...rest, id: id ?? crypto.randomUUID(), userId: DEMO_USER_ID, dueDate: toDateOrNull(dueDate) },
        select,
    })
    res.status(201).location(`/api/projects/${project.id}`).json(format(project))
});

// Le projet avec ses tâches
router.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const project = await prisma.project.findFirst({
        where: { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null },
        select: { ...select, tasks: { where: { deletedAt: null }, select: taskSelect } },
    })
    if (!project) {
        sendError(res, 404, 'NOT_FOUND', 'Projet introuvable')
        return
    }
    res.json({ ...format(project), tasks: project.tasks.map(format) })
});

router.patch('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const data = validate(updateProjectSchema, req.body, res)
    if (!data) return

    // dueDate : undefined ne touche pas l'échéance, null l'efface
    const { dueDate, ...rest } = data
    const where = { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null }
    const { count } = await prisma.project.updateMany({
        where,
        data: { ...rest, dueDate: toDateOrNull(dueDate), updatedAt: new Date() },
    })
    if (count === 0) {
        sendError(res, 404, 'NOT_FOUND', 'Projet introuvable')
        return
    }
    const project = await prisma.project.findFirst({ where, select })
    res.json(project && format(project))
});

// Suppression logique du projet et de ses tâches
router.delete('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const now = new Date()
    const [{ count }] = await prisma.$transaction([
        prisma.project.updateMany({
            where: { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null },
            data: { deletedAt: now, updatedAt: now },
        }),
        prisma.task.updateMany({
            where: { projectId: req.params.id, userId: DEMO_USER_ID, deletedAt: null },
            data: { deletedAt: now, updatedAt: now },
        }),
    ])
    if (count === 0) {
        sendError(res, 404, 'NOT_FOUND', 'Projet introuvable')
        return
    }
    res.status(204).end()
});

export default router
