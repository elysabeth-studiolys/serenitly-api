import type { Response, Request } from "express";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { sendError } from "../../lib/http.js";
import { DEMO_USER_ID } from "../../lib/demo-user.js";

// Note de la semaine sur une métrique (mood, motivation ou sleep)
const select = { id: true, metricType: true, weekStart: true, content: true, updatedAt: true } as const

const router = Router()

router.get('/', async (_req: Request, res: Response) => {
    const notes = await prisma.metricNote.findMany({
        where: { userId: DEMO_USER_ID, deletedAt: null },
        select,
        orderBy: { weekStart: 'desc' },
    })
    res.json(notes)
});

router.post('/', async (req: Request, res: Response) => {
    const { id, metricType, weekStart, content } = req.body ?? {}
    if (!metricType || !weekStart || typeof content !== 'string' || content.trim() === '') {
        sendError(res, 400, 'BAD_REQUEST', 'metricType, weekStart et content sont requis')
        return
    }

    const note = await prisma.metricNote.create({
        data: {
            id: id ?? crypto.randomUUID(),
            userId: DEMO_USER_ID,
            metricType,
            weekStart: new Date(weekStart),
            content: content.trim(),
        },
        select,
    })
    res.status(201).location(`/api/metric-notes/${note.id}`).json(note)
});

router.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const note = await prisma.metricNote.findFirst({
        where: { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null },
        select,
    })
    if (!note) {
        sendError(res, 404, 'NOT_FOUND', 'Note introuvable')
        return
    }
    res.json(note)
});

router.patch('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const { content } = req.body ?? {}

    const where = { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null }
    const { count } = await prisma.metricNote.updateMany({
        where,
        data: { content, updatedAt: new Date() },
    })
    if (count === 0) {
        sendError(res, 404, 'NOT_FOUND', 'Note introuvable')
        return
    }
    res.json(await prisma.metricNote.findFirst({ where, select }))
});

router.delete('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const now = new Date()
    const { count } = await prisma.metricNote.updateMany({
        where: { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null },
        data: { deletedAt: now, updatedAt: now },
    })
    if (count === 0) {
        sendError(res, 404, 'NOT_FOUND', 'Note introuvable')
        return
    }
    res.status(204).end()
});

export default router
