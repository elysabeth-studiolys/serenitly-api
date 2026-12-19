import type { Request, Response } from 'express'
import { idParams, parse } from '../../lib/validation.js'
import { createMoodEntrySchema, listMoodEntriesQuery, updateMoodEntrySchema } from './mood-entries.schema.js'
import { currentUserId } from '../../middlewares/auth.js'
import * as service from './mood-entries.service.js'
import { created, ok } from '../../lib/results.js'

// Couche contrôleur : lit et valide la requête, appelle le service, choisit le statut HTTP.

export async function list(req: Request, res: Response) {
  ok(res, await service.listMoodEntries(currentUserId(req), parse(listMoodEntriesQuery, req.query)))
}

export async function getOne(req: Request, res: Response) {
  const { id } = parse(idParams, req.params)
  ok(res, await service.getMoodEntry(currentUserId(req), id))
}

export async function create(req: Request, res: Response) {
  const entry = await service.createMoodEntry(currentUserId(req), parse(createMoodEntrySchema, req.body))
  created(res, entry, `/api/mood-entries/${entry.id}`)
}

export async function update(req: Request, res: Response) {
  const { id } = parse(idParams, req.params)
  ok(res, await service.updateMoodEntry(currentUserId(req), id, parse(updateMoodEntrySchema, req.body)))
}
