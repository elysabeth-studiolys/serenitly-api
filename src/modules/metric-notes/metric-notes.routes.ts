import type { Response, Request } from "express";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { sendError, validate } from "../../lib/http.js";
import { DEMO_USER_ID } from "../../lib/demo-user.js";
import { toDay } from "../../lib/dates.js";
import { createMetricNoteSchema, updateMetricNoteSchema } from "./metric-notes.schema.js";

// Note de la semaine sur une métrique (mood, motivation ou sleep)
const select = { id: true, metricType: true, weekStart: true, content: true, updatedAt: true } as const

type MetricNote = { id: string; metricType: string; weekStart: Date; content: string; updatedAt: Date }
const format = (note: MetricNote) => ({ ...note, weekStart: toDay(note.weekStart) })

const router = Router()

router.get('/', async (_req: Request, res: Response) => {
    const notes = await prisma.metricNote.findMany({
        where: { userId: DEMO_USER_ID, deletedAt: null },
        select,
        orderBy: { weekStart: 'desc' },
    })
    res.json(notes.map(format))
});

router.post('/', async (req: Request, res: Response) => {
    const data = validate(createMetricNoteSchema, req.body, res)
    if (!data) return

    const note = await prisma.metricNote.create({
        data: {
            id: data.id ?? crypto.randomUUID(),
            userId: DEMO_USER_ID,
            metricType: data.metricType,
            weekStart: new Date(data.weekStart),
            content: data.content,
        },
        select,
    })
    res.status(201).location(`/api/metric-notes/${note.id}`).json(format(note))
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
    res.json(format(note))
});

router.patch('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const data = validate(updateMetricNoteSchema, req.body, res)
    if (!data) return

    const where = { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null }
    const { count } = await prisma.metricNote.updateMany({
        where,
        data: { ...data, updatedAt: new Date() },
    })
    if (count === 0) {
        sendError(res, 404, 'NOT_FOUND', 'Note introuvable')
        return
    }
    const note = await prisma.metricNote.findFirst({ where, select })
    res.json(note && format(note))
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
