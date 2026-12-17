import type { Request, Response } from 'express'
import { idParams, parse } from '../../lib/validation.js'
import * as service from './quotes.service.js'

// Couche contrôleur : lit et valide la requête, appelle le service, choisit le statut HTTP.
// Express 5 transmet tout seul au gestionnaire d'erreurs une promesse rejetée.

export async function list(_req: Request, res: Response) {
  res.json(await service.listQuotes())
}

export async function getOne(req: Request, res: Response) {
  const { id } = parse(idParams, req.params)
  res.json(await service.getQuote(id))
}
