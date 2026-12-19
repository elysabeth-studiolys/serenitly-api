import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { httpError } from "../../lib/errors.js";
import { requireAuth } from "../../middlewares/auth.js";
import * as controller from "./auth.controller.js";

// Fabrique plutôt qu'un routeur partagé : chaque createApp() a ses propres compteurs de rate limit
// (les tests créent une app neuve quand ils ont besoin de compteurs à zéro).
export function createAuthRouter() {
    const router = Router()

    // Contre le bruteforce : 20 requêtes par quart d'heure et par IP, puis 429
    const authLimiter = rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 20,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
        handler: (_req, _res, next) => next(httpError('TOO_MANY_REQUESTS')),
    })

    router.post('/register', authLimiter, controller.register)
    router.post('/login', authLimiter, controller.login)
    router.post('/refresh', authLimiter, controller.refresh)
    // Pas de limite sur logout : il ne fait que révoquer une session
    router.post('/logout', controller.logout)
    router.post('/logout-all', requireAuth, controller.logoutAll)

    return router
}
