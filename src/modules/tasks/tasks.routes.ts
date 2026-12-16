import type { Response, Request } from "express";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { sendError } from "../../lib/http.js";
import { DEMO_USER_ID } from "../../lib/demo-user.js";

// Tâches simples (projectId null) et tâches de projet, dans la même table
const select = { id: true, projectId: true, title: true, dueDate: true, isDone: true, updatedAt: true } as const

// null efface la date, undefined ne la touche pas
const toDate = (value: unknown) => (value === undefined || value === null ? value : new Date(value as string))

// Un projectId doit désigner un projet de l'utilisatrice
async function projectExists(projectId: unknown): Promise<boolean> {
    if (projectId === undefined || projectId === null) return true
    if (typeof projectId !== 'string') return false
    const project = await prisma.project.findFirst({ where: { id: projectId, userId: DEMO_USER_ID, deletedAt: null } })
    return project !== null
}

const router = Router()

// GET /api/tasks?projectId=... pour les tâches d'un projet
router.get('/', async (req: Request, res: Response) => {
    const projectId = typeof req.query.projectId === 'string' ? req.query.projectId : undefined
    const tasks = await prisma.task.findMany({
        where: { userId: DEMO_USER_ID, deletedAt: null, projectId },
        select,
        orderBy: { createdAt: 'desc' },
    })
    res.json(tasks)
});

router.post('/', async (req: Request, res: Response) => {
    const { id, projectId, title, dueDate, isDone } = req.body ?? {}
    if (typeof title !== 'string' || title.trim() === '') {
        sendError(res, 400, 'BAD_REQUEST', 'title est requis')
        return
    }
    if (!(await projectExists(projectId))) {
        sendError(res, 400, 'BAD_REQUEST', 'Projet introuvable')
        return
    }

    const task = await prisma.task.create({
        data: {
            id: id ?? crypto.randomUUID(),
            userId: DEMO_USER_ID,
            projectId: projectId ?? null,
            title: title.trim(),
            dueDate: toDate(dueDate),
            isDone,
        },
        select,
    })
    res.status(201).location(`/api/tasks/${task.id}`).json(task)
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
    res.json(task)
});

router.patch('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const { projectId, title, dueDate, isDone } = req.body ?? {}
    if (!(await projectExists(projectId))) {
        sendError(res, 400, 'BAD_REQUEST', 'Projet introuvable')
        return
    }

    const where = { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null }
    const { count } = await prisma.task.updateMany({
        where,
        data: { projectId, title, dueDate: toDate(dueDate), isDone, updatedAt: new Date() },
    })
    if (count === 0) {
        sendError(res, 404, 'NOT_FOUND', 'Tâche introuvable')
        return
    }
    res.json(await prisma.task.findFirst({ where, select }))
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
