import type { Request, Response } from 'express'
import { parse } from '../../lib/validation.js'
import { updateMeSchema } from './me.schema.js'
import * as service from './me.service.js'
import { noContent, ok } from '../../lib/results.js'
import { currentUserId } from '../../middlewares/auth.js'

export async function getMe(req: Request, res: Response) {
  ok(res, await service.getMe(currentUserId(req)))
}

export async function updateMe(req: Request, res: Response) {
  ok(res, await service.updateMe(currentUserId(req), parse(updateMeSchema, req.body)))
}

export async function deleteMe(req: Request, res: Response) {
  await service.deleteMe(currentUserId(req))
  noContent(res)
}
