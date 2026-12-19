import type { Response, Request } from "express";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { sendError, validate } from "../../lib/http.js";
import { currentUserId, requireAuth } from "../../middlewares/auth.js";
import { createFavoriteQuoteSchema } from "./favorite-quotes.schema.js";
import { created, noContent, ok } from "../../lib/results.js";

// Le favori, avec le texte et l'auteur de la citation du catalogue
const select = {
    id: true,
    quoteId: true,
    quote: { select: { id: true, quoteText: true, author: true, updatedAt: true } },
    createdAt: true,
    updatedAt: true,
} as const

const router = Router()

// Données personnelles : jeton obligatoire, et chaque requête est filtrée sur l'utilisateur du jeton
router.use(requireAuth)

router.get('/', async (req: Request, res: Response) => {
    const favorites = await prisma.favoriteQuote.findMany({
        where: { userId: currentUserId(req), deletedAt: null },
        select,
        orderBy: { createdAt: 'desc' },
    })
    ok(res, favorites)
});

// Mettre en favori : 201 si créé, 200 si un favori retiré est restauré
router.post('/', async (req: Request, res: Response) => {
    const data = validate(createFavoriteQuoteSchema, req.body, res)
    if (!data) return

    const quote = await prisma.quote.findUnique({ where: { id: data.quoteId }, select: { id: true } })
    if (!quote) {
        sendError(res, 'NOT_FOUND', 'Citation introuvable')
        return
    }

    // Règle de gestion : une citation n'est mise en favori qu'une fois par utilisatrice
    const where = { userId_quoteId: { userId: currentUserId(req), quoteId: data.quoteId } }
    const existing = await prisma.favoriteQuote.findUnique({ where, select: { deletedAt: true } })

    if (existing && existing.deletedAt === null) {
        sendError(res, 'CONFLICT', 'Citation déjà en favori')
        return
    }

    if (existing) {
        // Favori retiré puis remis : on restaure la ligne (sinon @@unique bloquerait)
        const favorite = await prisma.favoriteQuote.update({
            where,
            data: { deletedAt: null, updatedAt: new Date() },
            select,
        })
        ok(res, favorite)
        return
    }

    // Doublon d'id : Prisma lève une P2002, transformée en 409 par errorHandler
    const favorite = await prisma.favoriteQuote.create({
        data: { id: data.id ?? crypto.randomUUID(), userId: currentUserId(req), quoteId: data.quoteId },
        select,
    })
    created(res, favorite, `/api/favorite-quotes/${favorite.id}`)
});

router.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const favorite = await prisma.favoriteQuote.findFirst({
        where: { id: req.params.id, userId: currentUserId(req), deletedAt: null },
        select,
    })
    if (!favorite) {
        sendError(res, 'NOT_FOUND', 'Favori introuvable')
        return
    }
    ok(res, favorite)
});

// Retirer des favoris : suppression logique, pour que la sync propage le retrait
router.delete('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const now = new Date()
    const { count } = await prisma.favoriteQuote.updateMany({
        where: { id: req.params.id, userId: currentUserId(req), deletedAt: null },
        data: { deletedAt: now, updatedAt: now },
    })
    if (count === 0) {
        sendError(res, 'NOT_FOUND', 'Favori introuvable')
        return
    }
    noContent(res)
});

export default router
