import { quotesPaths, quotesSchemas } from '../modules/quotes/quotes.docs.js'
import { ok } from './helpers.js'

export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'Serenitly API',
    version: '0.3.0',
    description: 'API de sauvegarde et de synchronisation de Serenitly, application mobile de bien-être.',
  },
  servers: [{ url: '/', description: 'Serveur courant' }],
  tags: [
    { name: 'Santé', description: 'État du serveur' },
    { name: 'Citations', description: 'Citations mises en favori' },
  ],
  components: {
    schemas: {
      ...quotesSchemas,
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: { code: { type: 'string', example: 'NOT_FOUND' }, message: { type: 'string' }, details: {} },
            required: ['code', 'message'],
          },
        },
        required: ['error'],
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Santé'],
        summary: 'Vérifier que l’API répond',
        responses: { 200: ok('Le serveur fonctionne', { type: 'object', properties: { status: { type: 'string', example: 'ok' } } }) },
      },
    },
    ...quotesPaths,
  },
}