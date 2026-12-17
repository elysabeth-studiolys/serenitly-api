import { err, idParam, ok, ref, toSchema } from '../../docs/helpers.js'
import { quoteSchema } from './quotes.schema.js'

export const quotesSchemas = {
  Quote: toSchema(quoteSchema, 'output'),
}

export const quotesPaths = {
  '/api/quotes': {
    get: {
      tags: ['Citations'],
      summary: 'Lister le catalogue de citations',
      description: 'Catalogue commun à toute l’app, en lecture seule. Pour les favoris, voir /api/favorite-quotes.',
      responses: { 200: ok('Citations du catalogue', { type: 'array', items: ref('Quote') }) },
    },
  },
  '/api/quotes/{id}': {
    parameters: [idParam('de la citation')],
    get: {
      tags: ['Citations'],
      summary: 'Lire une citation du catalogue',
      responses: { 200: ok('La citation', ref('Quote')), 400: err('Identifiant qui n’est pas un UUID'), 404: err('Citation introuvable') },
    },
  },
}
