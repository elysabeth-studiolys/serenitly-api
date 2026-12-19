import type { Request, Response, NextFunction } from "express";
import { Prisma } from "../generated/prisma/client.js";
import { sendError } from "../lib/http.js";
import { AppError, toErrorBody } from '../lib/errors.js';

// Erreurs 4xx levées par Express et body-parser (JSON invalide, body trop gros…) : elles portent un status numérique
function isClientHttpError(err: unknown): err is { status: number; type?: string } {
    return (
        typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        typeof err.status === 'number' &&
        err.status >= 400 &&
        err.status < 500
    )
}

// 4 paramètres : c'est ce qui fait reconnaître ce middleware comme gestionnaire d'erreurs par Express.
// _next n'est pas utilisé, mais il doit rester déclaré.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
    // Nos propres erreurs (badRequest, unauthorized, notFound, conflict…)
    if (err instanceof AppError) {
        res.status(err.status).json(err.toBody())
        return
    }

    if (isClientHttpError(err)) {
        if (err.type === 'entity.parse.failed') {
            sendError(res, 'INVALID_JSON')
        } else if (err.status === 413) {
            sendError(res, 'PAYLOAD_TOO_LARGE')
        } else {
            // Autre 4xx d'Express : on garde son statut, avec le corps d'erreur standard
            res.status(err.status).json(toErrorBody('BAD_REQUEST'))
        }
        return
    }

    // Filet de sécurité : une contrainte d'unicité que le service n'a pas traduite
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        sendError(res, 'CONFLICT')
        return
    }

    if (err instanceof Prisma.PrismaClientValidationError) {
        sendError(res, 'BAD_REQUEST', 'Données invalides')
        return
    }

    // Le détail reste dans les logs du serveur, jamais dans la réponse
    console.error(err)
    sendError(res, 'INTERNAL_ERROR')
}

// Aucune route n'a répondu : 404 en JSON plutôt que la page HTML d'Express
export function notFoundHandler(req: Request, res: Response): void {
    sendError(res, 'NOT_FOUND', `Route ${req.method} ${req.originalUrl} introuvable`)
}
