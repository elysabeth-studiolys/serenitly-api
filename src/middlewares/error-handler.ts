import type { Request, Response, NextFunction } from "express";
import { Prisma } from "../generated/prisma/client.js";
import { sendError } from "../lib/http.js";
import { AppError } from '../lib/errors.js';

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
        sendError(res, err.status, err.code, err.message, err.details)
        return
    }

    if (isClientHttpError(err)) {
        if (err.type === 'entity.parse.failed') {
            sendError(res, 400, 'INVALID_JSON', 'Le JSON envoyé est invalide')
        } else if (err.status === 413) {
            sendError(res, 413, 'PAYLOAD_TOO_LARGE', 'Le body dépasse la taille autorisée (100 ko)')
        } else {
            sendError(res, err.status, 'BAD_REQUEST', 'Requête invalide')
        }
        return
    }

    // Filet de sécurité : une contrainte d'unicité que le service n'a pas traduite
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        sendError(res, 409, 'CONFLICT', 'Cette ressource existe déjà')
        return
    }

    if (err instanceof Prisma.PrismaClientValidationError) {
        sendError(res, 400, 'BAD_REQUEST', 'Données invalides')
        return
    }

    // Le détail reste dans les logs du serveur, jamais dans la réponse
    console.error(err)
    sendError(res, 500, 'INTERNAL_ERROR', 'Erreur interne du serveur')
}

// Aucune route n'a répondu : 404 en JSON plutôt que la page HTML d'Express
export function notFoundHandler(req: Request, res: Response): void {
    sendError(res, 404, 'NOT_FOUND', `Route ${req.method} ${req.originalUrl} introuvable`)
}
