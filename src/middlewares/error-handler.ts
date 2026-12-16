import type { Request, Response, NextFunction } from "express";
import { Prisma } from "../generated/prisma/client.js";
import { sendError } from "../lib/http.js";

// 4 paramètres : c'est ce qui fait reconnaître ce middleware comme gestionnaire d'erreurs par Express.
// _next n'est pas utilisé, mais il doit rester déclaré.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
    if (
        typeof err === 'object' &&
        err !== null &&
        'type' in err &&
        err.type === 'entity.parse.failed'
    ) {
        sendError(res, 400, 'INVALID_JSON', 'Le JSON envoyé est invalide')
        return
    }

    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        sendError(res, 409, 'CONFLICT', 'Cette ressource existe déjà')
        return
    }

    if (err instanceof Prisma.PrismaClientValidationError) {
        sendError(res, 400, 'BAD_REQUEST', 'Données invalides')
        return
    }

    console.error(err)
    sendError(res, 500, 'INTERNAL_ERROR', 'Erreur interne du serveur')
}
