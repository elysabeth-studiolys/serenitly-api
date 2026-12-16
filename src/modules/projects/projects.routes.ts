import type { Response, Request } from "express";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { sendError } from "../../lib/http.js";
import { DEMO_USER_ID } from "../../lib/demo-user.js";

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

// null efface la date, undefined ne la touche pas
const toDate = (value: unknown) => (value === undefined || value === null ? value : new Date(value as string))

const router = Router()

router.get('/', async (_req: Request, res: Response) => {
    const projects = await prisma.project.findMany({
        where: { userId: DEMO_USER_ID, deletedAt: null },
        select,
        orderBy: { createdAt: 'desc' },
    })
    res.json(projects)
});

router.post('/', async (req: Request, res: Response) => {
    const { id, title, category, description, dueDate, isDone, priority } = req.body ?? {}
    if (typeof title !== 'string' || title.trim() === '') {
        sendError(res, 400, 'BAD_REQUEST', 'title est requis')
        return
    }

    const project = await prisma.project.create({
        data: {
            id: id ?? crypto.randomUUID(),
            userId: DEMO_USER_ID,
            title: title.trim(),
            category,
            description,
            dueDate: toDate(dueDate),
            isDone,
            priority,
        },
        select,
    })
    res.status(201).location(`/api/projects/${project.id}`).json(project)
});

// Le projet avec ses tâches
router.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const project = await prisma.project.findFirst({
        where: { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null },
        select: {
            ...select,
            tasks: {
                where: { deletedAt: null },
                select: { id: true, title: true, dueDate: true, isDone: true, updatedAt: true },
            },
        },
    })
    if (!project) {
        sendError(res, 404, 'NOT_FOUND', 'Projet introuvable')
        return
    }
    res.json(project)
});

router.patch('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const { title, category, description, dueDate, isDone, priority } = req.body ?? {}

    const where = { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null }
    const { count } = await prisma.project.updateMany({
        where,
        data: { title, category, description, dueDate: toDate(dueDate), isDone, priority, updatedAt: new Date() },
    })
    if (count === 0) {
        sendError(res, 404, 'NOT_FOUND', 'Projet introuvable')
        return
    }
    res.json(await prisma.project.findFirst({ where, select }))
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
