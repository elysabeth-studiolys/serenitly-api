import type { Response, Request } from "express";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { sendError, validate } from "../../lib/http.js";
import { DEMO_USER_ID } from "../../lib/demo-user.js";
import { createJournalEntrySchema, updateJournalEntrySchema } from "./journal-entries.schema.js";

const select = { id: true, content: true, tags: true, createdAt: true, updatedAt: true } as const

const router = Router()

router.get('/', async (_req: Request, res: Response) => {
    const entries = await prisma.journalEntry.findMany({
        where: { userId: DEMO_USER_ID, deletedAt: null },
        select,
        orderBy: { createdAt: 'desc' },
    })
    res.json(entries)
});

router.post('/', async (req: Request, res: Response) => {
    const data = validate(createJournalEntrySchema, req.body, res)
    if (!data) return

    const entry = await prisma.journalEntry.create({
        data: { id: data.id ?? crypto.randomUUID(), userId: DEMO_USER_ID, content: data.content, tags: data.tags ?? [] },
        select,
    })
    res.status(201).location(`/api/journal-entries/${entry.id}`).json(entry)
});

router.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const entry = await prisma.journalEntry.findFirst({
        where: { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null },
        select,
    })
    if (!entry) {
        sendError(res, 404, 'NOT_FOUND', 'Entrée de journal introuvable')
        return
    }
    res.json(entry)
});

router.patch('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const data = validate(updateJournalEntrySchema, req.body, res)
    if (!data) return

    const where = { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null }
    const { count } = await prisma.journalEntry.updateMany({
        where,
        data: { ...data, updatedAt: new Date() },
    })
    if (count === 0) {
        sendError(res, 404, 'NOT_FOUND', 'Entrée de journal introuvable')
        return
    }
    res.json(await prisma.journalEntry.findFirst({ where, select }))
});

router.delete('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const now = new Date()
    const { count } = await prisma.journalEntry.updateMany({
        where: { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null },
        data: { deletedAt: now, updatedAt: now },
    })
    if (count === 0) {
        sendError(res, 404, 'NOT_FOUND', 'Entrée de journal introuvable')
        return
    }
    res.status(204).end()
});

export default router
