import type { Response, Request } from "express";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { sendError, validate } from "../../lib/http.js";
import { DEMO_USER_ID } from "../../lib/demo-user.js";
import { toDay, today } from "../../lib/dates.js";
import { createMoodEntrySchema, updateMoodEntrySchema } from "./mood-entries.schema.js";

// Check-in quotidien : un seul par jour (doublon -> 409 via errorHandler)
const select = { id: true, date: true, mood: true, motivation: true, sleep: true, updatedAt: true } as const

type MoodEntry = { id: string; date: Date; mood: number; motivation: number; sleep: number; updatedAt: Date }
const format = (entry: MoodEntry) => ({ ...entry, date: toDay(entry.date) })

const router = Router()

router.get('/', async (_req: Request, res: Response) => {
    const entries = await prisma.moodEntry.findMany({
        where: { userId: DEMO_USER_ID, deletedAt: null },
        select,
        orderBy: { date: 'desc' },
    })
    res.json(entries.map(format))
});

router.post('/', async (req: Request, res: Response) => {
    const data = validate(createMoodEntrySchema, req.body, res)
    if (!data) return

    // Règle de gestion : pas de check-in pour un jour qui n'est pas encore arrivé
    if (data.date > today()) {
        sendError(res, 400, 'BAD_REQUEST', 'Impossible de créer un check-in dans le futur')
        return
    }

    const entry = await prisma.moodEntry.create({
        data: {
            id: data.id ?? crypto.randomUUID(),
            userId: DEMO_USER_ID,
            date: new Date(data.date),
            mood: data.mood,
            motivation: data.motivation,
            sleep: data.sleep,
        },
        select,
    })
    res.status(201).location(`/api/mood-entries/${entry.id}`).json(format(entry))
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
    res.json(format(entry))
});

router.patch('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const data = validate(updateMoodEntrySchema, req.body, res)
    if (!data) return

    const where = { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null }
    const { count } = await prisma.moodEntry.updateMany({
        where,
        data: { ...data, updatedAt: new Date() },
    })
    if (count === 0) {
        sendError(res, 404, 'NOT_FOUND', 'Check-in introuvable')
        return
    }
    const entry = await prisma.moodEntry.findFirst({ where, select })
    res.json(entry && format(entry))
});

// Pas de DELETE : dans l'app, un check-in se modifie mais ne se supprime pas.
// Un check-in supprimé bloquerait son jour à cause de @@unique([userId, date]).

export default router
