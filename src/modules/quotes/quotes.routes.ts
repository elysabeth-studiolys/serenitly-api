import type { Response, Request } from "express";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { sendError } from "../../lib/http.js";

// Catalogue commun : lecture seule. L'écriture sera réservée à ROLE_ADMIN.
const quoteSelect = { id: true, quoteText: true, author: true, updatedAt: true } as const

const router = Router()

router.get('/', async (_req: Request, res: Response) => {
    const quotes = await prisma.quote.findMany({
        select: quoteSelect,
        orderBy: { createdAt: 'asc' },
    })
    res.json(quotes)
});

router.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const quote = await prisma.quote.findUnique({ where: { id: req.params.id }, select: quoteSelect })
    if (!quote) {
        sendError(res, 404, 'NOT_FOUND', 'Citation introuvable')
        return
    }
    res.json(quote)
});

export default router
