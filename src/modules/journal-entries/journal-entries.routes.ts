import type { Response, Request } from "express";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { sendError } from "../../lib/http.js";
import { DEMO_USER_ID } from "../../lib/demo-user.js";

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
    const { id, content, tags } = req.body ?? {}
    if (typeof content !== 'string' || content.trim() === '') {
        sendError(res, 400, 'BAD_REQUEST', 'content est requis')
        return
    }

    const entry = await prisma.journalEntry.create({
        data: { id: id ?? crypto.randomUUID(), userId: DEMO_USER_ID, content: content.trim(), tags: tags ?? [] },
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
    const { content, tags } = req.body ?? {}

    const where = { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null }
    const { count } = await prisma.journalEntry.updateMany({
        where,
        data: { content, tags, updatedAt: new Date() },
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
