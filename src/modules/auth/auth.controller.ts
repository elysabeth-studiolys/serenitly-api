import type { Request, Response } from "express";
import { loginSchema, refreshSchema, registerSchema } from "./auth.schemas.js";
import { parse } from "../../lib/validation.js";
import * as service from "./auth.service.js";
import { currentUserId } from "../../middlewares/auth.js";
import { created, noContent, ok } from "../../lib/results.js";

// Couche contrôleur : lit et valide la requête, appelle le service, choisit le statut HTTP

export async function register(req: Request, res: Response) {
    created(res, await service.register(parse(registerSchema, req.body)));
}

export async function login(req: Request, res: Response) {
    ok(res, await service.login(parse(loginSchema, req.body)));
}

export async function refresh(req: Request, res: Response) {
    const { refreshToken } = parse(refreshSchema, req.body);
    ok(res, await service.refresh(refreshToken));
}

export async function logout(req: Request, res: Response) {
    const { refreshToken } = parse(refreshSchema, req.body);
    await service.logout(refreshToken);
    noContent(res);
}

// Déconnecte tous les appareils (téléphone perdu, mot de passe compromis)
export async function logoutAll(req: Request, res: Response) {
    await service.revokeAllSessions(currentUserId(req));
    noContent(res);
}
