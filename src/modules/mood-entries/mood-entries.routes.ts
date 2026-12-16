import type { Response, Request } from "express";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { sendError } from "../../lib/http.js";
import { DEMO_USER_ID } from "../../lib/demo-user.js";

// Check-in quotidien : un seul par jour (doublon -> 409 via errorHandler)
const select = { id: true, date: true, mood: true, motivation: true, sleep: true, updatedAt: true } as const

const isScore = (value: unknown) => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 10

const router = Router()

router.get('/', async (_req: Request, res: Response) => {
    const entries = await prisma.moodEntry.findMany({
        where: { userId: DEMO_USER_ID, deletedAt: null },
        select,
        orderBy: { date: 'desc' },
    })
    res.json(entries)
});

router.post('/', async (req: Request, res: Response) => {
    const { id, date, mood, motivation, sleep } = req.body ?? {}
    if (!date || !isScore(mood) || !isScore(motivation) || !isScore(sleep)) {
        sendError(res, 400, 'BAD_REQUEST', 'date, et mood / motivation / sleep de 0 à 10, sont requis')
        return
    }

    const entry = await prisma.moodEntry.create({
        data: { id: id ?? crypto.randomUUID(), userId: DEMO_USER_ID, date: new Date(date), mood, motivation, sleep },
        select,
    })
    res.status(201).location(`/api/mood-entries/${entry.id}`).json(entry)
});

router.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const entry = await prisma.moodEntry.findFirst({
        where: { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null },
        select,
    })
    if (!entry) {
        sendError(res, 404, 'NOT_FOUND', 'Check-in introuvable')
        return
    }
    res.json(entry)
});

router.patch('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const { mood, motivation, sleep } = req.body ?? {}
    if ([mood, motivation, sleep].some((value) => value !== undefined && !isScore(value))) {
        sendError(res, 400, 'BAD_REQUEST', 'Les notes vont de 0 à 10')
        return
    }

    // Les champs undefined sont ignorés par Prisma
    const where = { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null }
    const { count } = await prisma.moodEntry.updateMany({
        where,
        data: { mood, motivation, sleep, updatedAt: new Date() },
    })
    if (count === 0) {
        sendError(res, 404, 'NOT_FOUND', 'Check-in introuvable')
        return
    }
    res.json(await prisma.moodEntry.findFirst({ where, select }))
});

router.delete('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const now = new Date()
    const { count } = await prisma.moodEntry.updateMany({
        where: { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null },
        data: { deletedAt: now, updatedAt: now },
    })
    if (count === 0) {
        sendError(res, 404, 'NOT_FOUND', 'Check-in introuvable')
        return
    }
    res.status(204).end()
});

export default router
