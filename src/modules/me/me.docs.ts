import { body, err, ok, ref, toSchema } from '../../docs/helpers.js'
import { meSchema, updateMeSchema } from './me.schema.js'

export const meSchemas = {
  Me: toSchema(meSchema, 'output'),
  UpdateMe: toSchema(updateMeSchema, 'input'),
}

export const mePaths = {
  '/api/me': {
    get: {
      tags: ['Mon compte'],
      summary: 'Lire mon compte',
      responses: { 200: ok('Mon compte', ref('Me')) },
    },
    patch: {
      tags: ['Mon compte'],
      summary: 'Modifier mon pseudo',
      description: 'Seul le pseudo se modifie : les autres champs envoyés sont ignorés.',
      requestBody: body('UpdateMe'),
      responses: { 200: ok('Compte modifié', ref('Me')), 400: err('Données invalides') },
    },
    delete: {
      tags: ['Mon compte'],
      summary: 'Supprimer mon compte et toutes mes données',
      description: 'Droit à l’oubli (RGPD) : suppression définitive, sans retour possible.',
      responses: { 204: { description: 'Compte et données supprimés' } },
    },
  },
}
