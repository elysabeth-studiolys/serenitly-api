import type { Response, Request } from "express";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { sendError, validate } from "../../lib/http.js";
import { currentUserId, requireAuth } from "../../middlewares/auth.js";
import { toDateOrNull, toDayOrNull } from "../../lib/dates.js";
import { createTaskSchema, tasksQuery, updateTaskSchema } from "./tasks.schema.js";
import { created, noContent, ok } from "../../lib/results.js";

// Tâches simples (projectId null) et tâches de projet, dans la même table
const select = { id: true, projectId: true, title: true, dueDate: true, isDone: true, updatedAt: true } as const

// L'échéance est renvoyée au format YYYY-MM-DD, comme dans la doc
type Task = { id: string; projectId: string | null; title: string; dueDate: Date | null; isDone: boolean; updatedAt: Date }
const format = (task: Task) => ({ ...task, dueDate: toDayOrNull(task.dueDate) })

// Un projectId doit désigner un projet de l'utilisatrice (undefined et null : pas de projet à vérifier)
async function projectExists(userId: string, projectId: string | null | undefined): Promise<boolean> {
    if (projectId === undefined || projectId === null) return true
    const project = await prisma.project.findFirst({ where: { id: projectId, userId, deletedAt: null } })
    return project !== null
}

const router = Router()

// Données personnelles : jeton obligatoire, et chaque requête est filtrée sur l'utilisateur du jeton
router.use(requireAuth)

router.get('/', async (req: Request, res: Response) => {
    const query = validate(tasksQuery, req.query, res)
    if (!query) return

    // none -> projectId null ; uuid -> ce projet ; absent -> pas de filtre
    const projectId = query.projectId === 'none' ? null : query.projectId
    const tasks = await prisma.task.findMany({
        where: { userId: currentUserId(req), deletedAt: null, projectId },
        select,
        orderBy: { createdAt: 'desc' },
    })
    ok(res, tasks.map(format))
});

router.post('/', async (req: Request, res: Response) => {
    const data = validate(createTaskSchema, req.body, res)
    if (!data) return

    if (!(await projectExists(currentUserId(req), data.projectId))) {
        sendError(res, 'BAD_REQUEST', 'Projet introuvable')
        return
    }

    const { id, projectId, dueDate, ...rest } = data
    const task = await prisma.task.create({
        data: {
            ...rest,
            id: id ?? crypto.randomUUID(),
            userId: currentUserId(req),
            projectId: projectId ?? null,
            dueDate: toDateOrNull(dueDate),
        },
        select,
    })
    created(res, format(task), `/api/tasks/${task.id}`)
});

router.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const task = await prisma.task.findFirst({
        where: { id: req.params.id, userId: currentUserId(req), deletedAt: null },
        select,
    })
    if (!task) {
        sendError(res, 'NOT_FOUND', 'Tâche introuvable')
        return
    }
    ok(res, format(task))
});

router.patch('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const data = validate(updateTaskSchema, req.body, res)
    if (!data) return

    // projectId à null détache la tâche de son projet
    if (!(await projectExists(currentUserId(req), data.projectId))) {
        sendError(res, 'BAD_REQUEST', 'Projet introuvable')
        return
    }

    const { dueDate, ...rest } = data
    const where = { id: req.params.id, userId: currentUserId(req), deletedAt: null }
    const { count } = await prisma.task.updateMany({
        where,
        data: { ...rest, dueDate: toDateOrNull(dueDate), updatedAt: new Date() },
    })
    if (count === 0) {
        sendError(res, 'NOT_FOUND', 'Tâche introuvable')
        return
    }
    const task = await prisma.task.findFirst({ where, select })
    ok(res, task && format(task))
});

router.delete('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const now = new Date()
    const { count } = await prisma.task.updateMany({
        where: { id: req.params.id, userId: currentUserId(req), deletedAt: null },
        data: { deletedAt: now, updatedAt: now },
    })
    if (count === 0) {
        sendError(res, 'NOT_FOUND', 'Tâche introuvable')
        return
    }
    noContent(res)
});

export default router
