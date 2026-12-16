import type { Response, Request } from "express";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { sendError } from "../../lib/http.js";
import { DEMO_USER_ID } from "../../lib/demo-user.js";

const select = { id: true, name: true, updatedAt: true } as const
const completionSelect = { id: true, date: true, isCompleted: true, updatedAt: true } as const

// L'habitude existe et appartient à l'utilisatrice
const findHabit = (id: string) =>
    prisma.habit.findFirst({ where: { id, userId: DEMO_USER_ID, deletedAt: null }, select })

const router = Router()

router.get('/', async (_req: Request, res: Response) => {
    const habits = await prisma.habit.findMany({
        where: { userId: DEMO_USER_ID, deletedAt: null },
        select,
        orderBy: { createdAt: 'asc' },
    })
    res.json(habits)
});

router.post('/', async (req: Request, res: Response) => {
    const { id, name } = req.body ?? {}
    if (typeof name !== 'string' || name.trim() === '') {
        sendError(res, 400, 'BAD_REQUEST', 'name est requis')
        return
    }

    const habit = await prisma.habit.create({
        data: { id: id ?? crypto.randomUUID(), userId: DEMO_USER_ID, name: name.trim() },
        select,
    })
    res.status(201).location(`/api/habits/${habit.id}`).json(habit)
});

router.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const habit = await findHabit(req.params.id)
    if (!habit) {
        sendError(res, 404, 'NOT_FOUND', 'Habitude introuvable')
        return
    }
    res.json(habit)
});

router.patch('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const { name } = req.body ?? {}

    const { count } = await prisma.habit.updateMany({
        where: { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null },
        data: { name, updatedAt: new Date() },
    })
    if (count === 0) {
        sendError(res, 404, 'NOT_FOUND', 'Habitude introuvable')
        return
    }
    res.json(await findHabit(req.params.id))
});

router.delete('/:id', async (req: Request<{ id: string }>, res: Response) => {
    const now = new Date()
    const { count } = await prisma.habit.updateMany({
        where: { id: req.params.id, userId: DEMO_USER_ID, deletedAt: null },
        data: { deletedAt: now, updatedAt: now },
    })
    if (count === 0) {
        sendError(res, 404, 'NOT_FOUND', 'Habitude introuvable')
        return
    }
    res.status(204).end()
});

// ---------- Suivis d'une habitude (HabitCompletion) ----------

router.get('/:id/completions', async (req: Request<{ id: string }>, res: Response) => {
    if (!(await findHabit(req.params.id))) {
        sendError(res, 404, 'NOT_FOUND', 'Habitude introuvable')
        return
    }

    const completions = await prisma.habitCompletion.findMany({
        where: { habitId: req.params.id, deletedAt: null },
        select: completionSelect,
        orderBy: { date: 'desc' },
    })
    res.json(completions)
});

// PUT idempotent : crée le suivi du jour ou le met à jour
router.put('/:id/completions/:date', async (req: Request<{ id: string; date: string }>, res: Response) => {
    const { isCompleted } = req.body ?? {}
    if (typeof isCompleted !== 'boolean') {
        sendError(res, 400, 'BAD_REQUEST', 'isCompleted doit être un booléen')
        return
    }
    if (!(await findHabit(req.params.id))) {
        sendError(res, 404, 'NOT_FOUND', 'Habitude introuvable')
        return
    }

    const date = new Date(req.params.date)
    const completion = await prisma.habitCompletion.upsert({
        where: { habitId_date: { habitId: req.params.id, date } },
        create: { id: crypto.randomUUID(), habitId: req.params.id, date, isCompleted },
        update: { isCompleted, updatedAt: new Date(), deletedAt: null },
        select: completionSelect,
    })
    res.json(completion)
});

export default router
