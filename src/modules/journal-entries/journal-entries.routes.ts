import type { Response, Request } from "express";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { sendError, validate } from "../../lib/http.js";
import { currentUserId, requireAuth } from "../../middlewares/auth.js";
import { createJournalEntrySchema, updateJournalEntrySchema } from "./journal-entries.schema.js";
import { created, noContent, ok } from "../../lib/results.js";

const select = { id: true, content: true, tags: true, createdAt: true, updatedAt: true } as const

const router = Router()

// Données personnelles : jeton obligatoire, et chaque requête est filtrée sur l'utilisateur du jeton
router.use(requireAuth)

router.get('/', async (req: Request, res: Response) => {
    const entries = await prisma.journalEntry.findMany({
        where: { userId: currentUserId(req), deletedAt: null },
        select,
        orderBy: { createdAt: 'desc' },
    })
    ok(res, entries)
});

router.post('/', async (req: Request, res: Response) => {
    const data = validate(createJournalEntrySchema, req.body, res)
    if (!data) return

    const entry = await prisma.journalEntry.create({
        data: { id: data.id ?? crypto.randomUUID(), userId: currentUserId(req), content: data.content, tags: data.tags ?? [] },
        select,
    })
    created(res, entry, `/api/journal-entries/${entry.id}`)
});

router.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const entry = await prisma.journalEntry.findFirst({
        where: { id: req.params.id, userId: currentUserId(req), deletedAt: null },
        select,
    })
    if (!entry) {
        sendError(res, 'NOT_FOUND', 'Entrée de journal introuvable')
        return
    }
    ok(res, entry)
});

router.patch('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const data = validate(updateJournalEntrySchema, req.body, res)
    if (!data) return

    const where = { id: req.params.id, userId: currentUserId(req), deletedAt: null }
    const { count } = await prisma.journalEntry.updateMany({
        where,
        data: { ...data, updatedAt: new Date() },
    })
    if (count === 0) {
        sendError(res, 'NOT_FOUND', 'Entrée de journal introuvable')
        return
    }
    ok(res, await prisma.journalEntry.findFirst({ where, select }))
});

router.delete('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const now = new Date()
    const { count } = await prisma.journalEntry.updateMany({
        where: { id: req.params.id, userId: currentUserId(req), deletedAt: null },
        data: { deletedAt: now, updatedAt: now },
    })
    if (count === 0) {
        sendError(res, 'NOT_FOUND', 'Entrée de journal introuvable')
        return
    }
    noContent(res)
});

export default router
