import type { Response, Request } from "express";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { sendError, validate } from "../../lib/http.js";
import { currentUserId, requireAuth } from "../../middlewares/auth.js";
import { toDay } from "../../lib/dates.js";
import { createMetricNoteSchema, updateMetricNoteSchema } from "./metric-notes.schema.js";
import { created, noContent, ok } from "../../lib/results.js";

// Note de la semaine sur une métrique (mood, motivation ou sleep)
const select = { id: true, metricType: true, weekStart: true, content: true, updatedAt: true } as const

type MetricNote = { id: string; metricType: string; weekStart: Date; content: string; updatedAt: Date }
const format = (note: MetricNote) => ({ ...note, weekStart: toDay(note.weekStart) })

const router = Router()

// Données personnelles : jeton obligatoire, et chaque requête est filtrée sur l'utilisateur du jeton
router.use(requireAuth)

router.get('/', async (req: Request, res: Response) => {
    const notes = await prisma.metricNote.findMany({
        where: { userId: currentUserId(req), deletedAt: null },
        select,
        orderBy: { weekStart: 'desc' },
    })
    ok(res, notes.map(format))
});

router.post('/', async (req: Request, res: Response) => {
    const data = validate(createMetricNoteSchema, req.body, res)
    if (!data) return

    const note = await prisma.metricNote.create({
        data: {
            id: data.id ?? crypto.randomUUID(),
            userId: currentUserId(req),
            metricType: data.metricType,
            weekStart: new Date(data.weekStart),
            content: data.content,
        },
        select,
    })
    created(res, format(note), `/api/metric-notes/${note.id}`)
});

router.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const note = await prisma.metricNote.findFirst({
        where: { id: req.params.id, userId: currentUserId(req), deletedAt: null },
        select,
    })
    if (!note) {
        sendError(res, 'NOT_FOUND', 'Note introuvable')
        return
    }
    ok(res, format(note))
});

router.patch('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const data = validate(updateMetricNoteSchema, req.body, res)
    if (!data) return

    const where = { id: req.params.id, userId: currentUserId(req), deletedAt: null }
    const { count } = await prisma.metricNote.updateMany({
        where,
        data: { ...data, updatedAt: new Date() },
    })
    if (count === 0) {
        sendError(res, 'NOT_FOUND', 'Note introuvable')
        return
    }
    const note = await prisma.metricNote.findFirst({ where, select })
    ok(res, note && format(note))
});

router.delete('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const now = new Date()
    const { count } = await prisma.metricNote.updateMany({
        where: { id: req.params.id, userId: currentUserId(req), deletedAt: null },
        data: { deletedAt: now, updatedAt: now },
    })
    if (count === 0) {
        sendError(res, 'NOT_FOUND', 'Note introuvable')
        return
    }
    noContent(res)
});

export default router
