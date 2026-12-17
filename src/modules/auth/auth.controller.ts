import type { Request, Response } from "express";
import { registerSchema } from "./auth.schemas.js";
import { parse } from "../../lib/validation.js";
import * as service from "./auth.service.js";

export async function register(req: Request, res: Response) {
    res.status(201).json(await service.register(parse(registerSchema, req.body)));
}