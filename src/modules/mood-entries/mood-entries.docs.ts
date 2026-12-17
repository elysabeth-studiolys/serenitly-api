import { body, err, idParam, ok, ref, toSchema } from '../../docs/helpers.js'
import { createMoodEntrySchema, moodEntrySchema, updateMoodEntrySchema } from './mood-entries.schema.js'

export const moodEntriesSchemas = {
  MoodEntry: toSchema(moodEntrySchema, 'output'),
  CreateMoodEntry: toSchema(createMoodEntrySchema, 'input'),
  UpdateMoodEntry: toSchema(updateMoodEntrySchema, 'input'),
}

const notFound = err('Check-in introuvable')
const badId = err('Identifiant qui n’est pas un UUID')

// Paramètres de GET /api/mood-entries (voir listMoodEntriesQuery)
const query = (name: string, description: string, schema: object) => ({ name, in: 'query', required: false, description, schema })
const listParameters = [
  query('from', 'Premier jour inclus (AAAA-MM-JJ)', { type: 'string', format: 'date', example: '2026-12-01' }),
  query('to', 'Dernier jour inclus (AAAA-MM-JJ)', { type: 'string', format: 'date', example: '2026-12-31' }),
  query('page', 'Numéro de page, à partir de 1', { type: 'integer', minimum: 1, default: 1 }),
  query('limit', 'Éléments par page, de 1 à 100', { type: 'integer', minimum: 1, maximum: 100, default: 20 }),
]

const paginatedMoodEntries = {
  type: 'object',
  properties: {
    data: { type: 'array', items: ref('MoodEntry') },
    meta: {
      type: 'object',
      properties: {
        page: { type: 'integer', example: 1 },
        limit: { type: 'integer', example: 20 },
        total: { type: 'integer', example: 42 },
        totalPages: { type: 'integer', example: 3 },
      },
      required: ['page', 'limit', 'total', 'totalPages'],
    },
  },
  required: ['data', 'meta'],
}

export const moodEntriesPaths = {
  '/api/mood-entries': {
    get: {
      tags: ['Check-in'],
      summary: 'Lister mes check-ins',
      description: 'Check-ins non supprimés, du plus récent au plus ancien, filtrés par période et paginés.',
      parameters: listParameters,
      responses: {
        200: ok('Une page de check-ins', paginatedMoodEntries),
        400: err('Paramètres invalides (date mal formée, from après to, limit hors de 1 à 100…)'),
      },
    },
    post: {
      tags: ['Check-in'],
      summary: 'Créer le check-in d’un jour',
      description: 'Un seul check-in par jour. Une date dans le futur est refusée.',
      requestBody: body('CreateMoodEntry'),
      responses: {
        201: ok('Check-in créé (en-tête Location)', ref('MoodEntry')),
        400: err('Données invalides, ou date dans le futur'),
        409: err('Un check-in existe déjà pour ce jour, ou cet id est déjà utilisé'),
      },
    },
  },
  '/api/mood-entries/{id}': {
    parameters: [idParam('du check-in')],
    get: { tags: ['Check-in'], summary: 'Lire un check-in', responses: { 200: ok('Le check-in', ref('MoodEntry')), 400: badId, 404: notFound } },
    patch: {
      tags: ['Check-in'],
      summary: 'Modifier les notes d’un check-in',
      description: 'La date ne se modifie pas.',
      requestBody: body('UpdateMoodEntry'),
      responses: { 200: ok('Check-in modifié', ref('MoodEntry')), 400: err('Données invalides, ou identifiant qui n’est pas un UUID'), 404: notFound },
    },
  },
}
