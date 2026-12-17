import type { Request, Response } from 'express'
import { DEMO_USER_ID } from '../../lib/demo-user.js'
import { idParams, parse } from '../../lib/validation.js'
import { createMoodEntrySchema, listMoodEntriesQuery, updateMoodEntrySchema } from './mood-entries.schema.js'
import * as service from './mood-entries.service.js'

// Couche contrôleur : lit et valide la requête, appelle le service, choisit le statut HTTP.
// DEMO_USER_ID sera remplacé par req.user.id quand requireAuth sera en place (S5).

export async function list(req: Request, res: Response) {
  res.json(await service.listMoodEntries(DEMO_USER_ID, parse(listMoodEntriesQuery, req.query)))
}

export async function getOne(req: Request, res: Response) {
  const { id } = parse(idParams, req.params)
  res.json(await service.getMoodEntry(DEMO_USER_ID, id))
}

export async function create(req: Request, res: Response) {
  const entry = await service.createMoodEntry(DEMO_USER_ID, parse(createMoodEntrySchema, req.body))
  res.status(201).location(`/api/mood-entries/${entry.id}`).json(entry)
}

export async function update(req: Request, res: Response) {
  const { id } = parse(idParams, req.params)
  res.json(await service.updateMoodEntry(DEMO_USER_ID, id, parse(updateMoodEntrySchema, req.body)))
}
