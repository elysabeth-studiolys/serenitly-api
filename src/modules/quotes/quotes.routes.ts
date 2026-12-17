import type { Response, Request } from "express";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { sendError, validate } from "../../lib/http.js";
import { DEMO_USER_ID } from "../../lib/demo-user.js";
import { createQuoteSchema, updateQuoteSchema } from "./quotes.schema.js";

// Champs renvoyés au client
const quoteSelect = { id: true, quoteText: true, author: true, isFavorite: true, updatedAt: true } as const

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const router = Router()

router.get('/', async (_req: Request, res: Response) => {
    const quotes = await prisma.quote.findMany({
        where: { userId: DEMO_USER_ID, deletedAt: null },
        select: quoteSelect,
        orderBy: { createdAt: 'desc' },
    })
    res.json(quotes)
});

router.post('/', async (req: Request, res: Response) => {

    const body: unknown = req.body
    const data = validate(createQuoteSchema, req.body, res)
    
    if (!data) return

    const quote = await prisma.quote.create({
        data: { 
            id: data.id ?? crypto.randomUUID(),
            userId: DEMO_USER_ID,
            quoteText: data.quoteText,
            author: data.author ?? null,
            isFavorite: data.isFavorite ?? false,
        },
    select: quoteSelect,
    })
    res.status(201).location(`/api/quotes/${quote.id}`).json(quote)
});

router.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const quote = await prisma.quote.findFirst({
        where: { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null },
        select: quoteSelect,
    })
    if (!quote) {
        sendError(res, 404, 'NOT_FOUND', 'Citation introuvable')
        return
    }
    res.json(quote)
});

router.patch('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const data = validate(updateQuoteSchema, req.body, res)
    if (!data) return

    const where = { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null }
    const { count } = await prisma.quote.updateMany({
        where,
        data: { ...data, updatedAt: new Date() },
    })
    if (count === 0) {
        sendError(res, 404, 'NOT_FOUND', 'Citation introuvable')
        return
    }
    
    const quote = await prisma.quote.findFirst({ where, select: quoteSelect })
    res.json(quote)
});

// Suppression logique : la ligne reste en base avec deletedAt rempli
router.delete('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const now = new Date()
    const { count } = await prisma.quote.updateMany({
        where: { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null },
        data: { deletedAt: now, updatedAt: now },
    })
    if (count === 0) {
        sendError(res, 404, 'NOT_FOUND', 'Citation introuvable')
        return
    }

    res.status(204).end()
});

export default router
