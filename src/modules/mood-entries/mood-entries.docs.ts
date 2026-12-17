import { body, err, idParam, ok, ref, toSchema } from '../../docs/helpers.js'
import { createMoodEntrySchema, moodEntrySchema, updateMoodEntrySchema } from './mood-entries.schema.js'

export const moodEntriesSchemas = {
  MoodEntry: toSchema(moodEntrySchema, 'output'),
  CreateMoodEntry: toSchema(createMoodEntrySchema, 'input'),
  UpdateMoodEntry: toSchema(updateMoodEntrySchema, 'input'),
}

const notFound = err('Check-in introuvable')

export const moodEntriesPaths = {
  '/api/mood-entries': {
    get: {
      tags: ['Check-in'],
      summary: 'Lister mes check-ins',
      description: 'Check-ins non supprimés, du plus récent au plus ancien.',
      responses: { 200: ok('Check-ins', { type: 'array', items: ref('MoodEntry') }) },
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
    get: { tags: ['Check-in'], summary: 'Lire un check-in', responses: { 200: ok('Le check-in', ref('MoodEntry')), 404: notFound } },
    patch: {
      tags: ['Check-in'],
      summary: 'Modifier les notes d’un check-in',
      description: 'La date ne se modifie pas.',
      requestBody: body('UpdateMoodEntry'),
      responses: { 200: ok('Check-in modifié', ref('MoodEntry')), 400: err('Données invalides'), 404: notFound },
    },
  },
}
