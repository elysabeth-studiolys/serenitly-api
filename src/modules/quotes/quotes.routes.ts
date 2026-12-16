import type { Response, Request } from "express";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { sendError } from "../../lib/http.js";
import { DEMO_USER_ID } from "../../lib/demo-user.js";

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
    if (
        typeof body !== 'object' ||
        body === null ||
        !('quoteText' in body) ||
        typeof body.quoteText !== 'string' ||
        body.quoteText.trim() === ''
    ) {
        sendError(res, 400, 'BAD_REQUEST', 'quoteText is required')
        return
    }

    // id fourni par l'app (créé hors ligne), sinon généré ici
    if ('id' in body && (typeof body.id !== 'string' || !UUID_REGEX.test(body.id))) {
        sendError(res, 400, 'BAD_REQUEST', 'id doit être un UUID')
        return
    }
    const id = 'id' in body && typeof body.id === 'string' ? body.id : crypto.randomUUID()

    const author = 'author' in body && typeof body.author === 'string' ? body.author : null

    if ('isFavorite' in body && typeof body.isFavorite !== 'boolean') {
        sendError(res, 400, 'BAD_REQUEST', 'isFavorite doit être un booléen')
        return
    }
    const isFavorite = 'isFavorite' in body && body.isFavorite === true

    // Doublon : Prisma lève une P2002, transformée en 409 par errorHandler
    const quote = await prisma.quote.create({
        data: { id, userId: DEMO_USER_ID, quoteText: body.quoteText.trim(), author, isFavorite },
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

    const body: unknown = req.body
    if (typeof body !== 'object' || body === null) {
        sendError(res, 400, 'BAD_REQUEST', 'Le body doit être un objet JSON')
        return
    }

    if ('quoteText' in body && (typeof body.quoteText !== 'string' || body.quoteText.trim() === '')) {
        sendError(res, 400, 'BAD_REQUEST', 'quoteText doit être un texte non vide')
        return
    }
    if ('author' in body && body.author !== null && typeof body.author !== 'string') {
        sendError(res, 400, 'BAD_REQUEST', 'author doit être un texte ou null')
        return
    }
    if ('isFavorite' in body && typeof body.isFavorite !== 'boolean') {
        sendError(res, 400, 'BAD_REQUEST', 'isFavorite doit être un booléen')
        return
    }

    const data: { quoteText?: string; author?: string | null; isFavorite?: boolean; updatedAt: Date } = { updatedAt: new Date() }
    if ('quoteText' in body && typeof body.quoteText === 'string') {
        data.quoteText = body.quoteText.trim()
    }
    if ('author' in body && (typeof body.author === 'string' || body.author === null)) {
        data.author = body.author
    }
    if ('isFavorite' in body && typeof body.isFavorite === 'boolean') {
        data.isFavorite = body.isFavorite
    }

    const where = { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null }
    const { count } = await prisma.quote.updateMany({ where, data })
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
