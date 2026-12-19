import type { Response, Request } from "express";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { sendError, validate } from "../../lib/http.js";
import { currentUserId, requireAuth } from "../../middlewares/auth.js";
import { toDay, today } from "../../lib/dates.js";
import { completionParams, completionsQuery, createHabitSchema, setCompletionSchema, updateHabitSchema } from "./habits.schema.js";
import { created, noContent, ok } from "../../lib/results.js";

const select = { id: true, name: true, updatedAt: true } as const
const completionSelect = { id: true, habitId: true, date: true, isCompleted: true, updatedAt: true } as const

// L'habitude existe et appartient à l'utilisatrice
const findHabit = (userId: string, id: string) =>
    prisma.habit.findFirst({ where: { id, userId, deletedAt: null }, select })

// La date du suivi est renvoyée au format YYYY-MM-DD, comme dans la doc
type Completion = { id: string; habitId: string; date: Date; isCompleted: boolean; updatedAt: Date }
const formatCompletion = (completion: Completion) => ({ ...completion, date: toDay(completion.date) })

const router = Router()

// Données personnelles : jeton obligatoire, et chaque requête est filtrée sur l'utilisateur du jeton
router.use(requireAuth)

router.get('/', async (req: Request, res: Response) => {
    const habits = await prisma.habit.findMany({
        where: { userId: currentUserId(req), deletedAt: null },
        select,
        orderBy: { createdAt: 'asc' },
    })
    ok(res, habits)
});

router.post('/', async (req: Request, res: Response) => {
    const data = validate(createHabitSchema, req.body, res)
    if (!data) return

    // Doublon d'id : Prisma lève une P2002, transformée en 409 par errorHandler
    const habit = await prisma.habit.create({
        data: { id: data.id ?? crypto.randomUUID(), userId: currentUserId(req), name: data.name },
        select,
    })
    created(res, habit, `/api/habits/${habit.id}`)
});

router.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const habit = await findHabit(currentUserId(req), req.params.id)
    if (!habit) {
        sendError(res, 'NOT_FOUND', 'Habitude introuvable')
        return
    }
    ok(res, habit)
});

router.patch('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const data = validate(updateHabitSchema, req.body, res)
    if (!data) return

    const { count } = await prisma.habit.updateMany({
        where: { id: req.params.id, userId: currentUserId(req), deletedAt: null },
        data: { ...data, updatedAt: new Date() },
    })
    if (count === 0) {
        sendError(res, 'NOT_FOUND', 'Habitude introuvable')
        return
    }
    ok(res, await findHabit(currentUserId(req), req.params.id))
});

router.delete('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const now = new Date()
    const { count } = await prisma.habit.updateMany({
        where: { id: req.params.id, userId: currentUserId(req), deletedAt: null },
        data: { deletedAt: now, updatedAt: now },
    })
    if (count === 0) {
        sendError(res, 'NOT_FOUND', 'Habitude introuvable')
        return
    }
    noContent(res)
});

// ---------- Suivis d'une habitude (HabitCompletion) ----------

router.get('/:id/completions', async (req: Request<{ id: string }>, res: Response) => {
    const query = validate(completionsQuery, req.query, res)
    if (!query) return

    if (!(await findHabit(currentUserId(req), req.params.id))) {
        sendError(res, 'NOT_FOUND', 'Habitude introuvable')
        return
    }

    // from et to sont inclus
    const completions = await prisma.habitCompletion.findMany({
        where: {
            habitId: req.params.id,
            deletedAt: null,
            date: {
                ...(query.from && { gte: new Date(query.from) }),
                ...(query.to && { lte: new Date(query.to) }),
            },
        },
        select: completionSelect,
        orderBy: { date: 'desc' },
    })
    ok(res, completions.map(formatCompletion))
});

// PUT idempotent : crée le suivi du jour (201) ou le met à jour (200)
router.put('/:id/completions/:date', async (req: Request<{ id: string; date: string }>, res: Response) => {
    const params = validate(completionParams, req.params, res)
    if (!params) return
    const data = validate(setCompletionSchema, req.body, res)
    if (!data) return

    // Règle de gestion : on ne coche pas un jour qui n'est pas encore arrivé
    if (params.date > today()) {
        sendError(res, 'BAD_REQUEST', 'Impossible de cocher une date dans le futur')
        return
    }

    if (!(await findHabit(currentUserId(req), params.id))) {
        sendError(res, 'NOT_FOUND', 'Habitude introuvable')
        return
    }

    const date = new Date(params.date)
    const where = { habitId_date: { habitId: params.id, date } }
    const existing = await prisma.habitCompletion.findUnique({ where, select: { id: true } })

    if (existing) {
        // Un suivi supprimé est restauré : deletedAt repasse à null
        const completion = await prisma.habitCompletion.update({
            where,
            data: { isCompleted: data.isCompleted, updatedAt: new Date(), deletedAt: null },
            select: completionSelect,
        })
        ok(res, formatCompletion(completion))
        return
    }

    // id fourni par l'app (créé hors ligne), sinon généré ici
    const completion = await prisma.habitCompletion.create({
        data: { id: data.id ?? crypto.randomUUID(), habitId: params.id, date, isCompleted: data.isCompleted },
        select: completionSelect,
    })
    created(res, formatCompletion(completion))
});

export default router
