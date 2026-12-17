import { toSchema, ref, json, ok, err } from '../../docs/helpers.js'
import { quoteSchema, createQuoteSchema, updateQuoteSchema } from './quotes.schema.js'

export const quotesSchemas = {
  Quote: toSchema(quoteSchema, 'output'),
  CreateQuote: toSchema(createQuoteSchema, 'input'),
  UpdateQuote: toSchema(updateQuoteSchema, 'input'),
}

export const quotesPaths = {
  '/api/quotes': {
    get: {
      tags: ['Citations'],
      summary: 'Lister les citations favorites',
      responses: { 200: ok('Citations non supprimées', { type: 'array', items: ref('Quote') }) },
    },
    post: {
      tags: ['Citations'],
      summary: 'Ajouter une citation en favori',
      requestBody: { required: true, ...json(ref('CreateQuote')) },
      responses: {
        201: ok('Citation créée (en-tête Location)', ref('Quote')),
        400: err('Données invalides'),
        409: err('Citation déjà en favori'),
      },
    },
  },
  '/api/quotes/{id}': {
    parameters: [
      { name: 'id', in: 'path', required: true, description: 'Identifiant de la citation', schema: { type: 'string', format: 'uuid' } },
    ],
    get: {
      tags: ['Citations'],
      summary: 'Lire une citation',
      responses: { 200: ok('La citation', ref('Quote')), 404: err('Citation introuvable') },
    },
    patch: {
      tags: ['Citations'],
      summary: 'Modifier une citation',
      requestBody: { required: true, ...json(ref('UpdateQuote')) },
      responses: {
        200: ok('Citation modifiée', ref('Quote')),
        400: err('Données invalides'),
        404: err('Citation introuvable'),
      },
    },
    delete: {
      tags: ['Citations'],
      summary: 'Supprimer une citation (suppression logique)',
      responses: { 204: { description: 'Citation supprimée' }, 404: err('Citation introuvable') },
    },
  },
}
