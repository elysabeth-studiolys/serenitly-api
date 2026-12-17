import { body, err, idParam, ok, ref, toSchema } from '../../docs/helpers.js'
import { completionSchema, createHabitSchema, habitSchema, setCompletionSchema, updateHabitSchema } from './habits.schema.js'

export const habitsSchemas = {
  Habit: toSchema(habitSchema, 'output'),
  CreateHabit: toSchema(createHabitSchema, 'input'),
  UpdateHabit: toSchema(updateHabitSchema, 'input'),
  HabitCompletion: toSchema(completionSchema, 'output'),
  SetCompletion: toSchema(setCompletionSchema, 'input'),
}

const notFound = err('Habitude introuvable')
const dateQuery = (name: string, description: string) => ({ name, in: 'query', description, schema: { type: 'string', format: 'date', example: '2026-12-16' } })

export const habitsPaths = {
  '/api/habits': {
    get: { tags: ['Habitudes'], summary: 'Lister mes habitudes', responses: { 200: ok('Habitudes', { type: 'array', items: ref('Habit') }) } },
    post: { tags: ['Habitudes'], summary: 'Créer une habitude', requestBody: body('CreateHabit'), responses: { 201: ok('Habitude créée (en-tête Location)', ref('Habit')), 400: err('Données invalides'), 409: err('Une habitude avec cet id existe déjà') } },
  },
  '/api/habits/{id}': {
    parameters: [idParam('de l’habitude')],
    get: { tags: ['Habitudes'], summary: 'Lire une habitude', responses: { 200: ok('L’habitude', ref('Habit')), 404: notFound } },
    patch: { tags: ['Habitudes'], summary: 'Renommer une habitude', requestBody: body('UpdateHabit'), responses: { 200: ok('Habitude modifiée', ref('Habit')), 400: err('Données invalides'), 404: notFound } },
    delete: { tags: ['Habitudes'], summary: 'Supprimer une habitude (suppression logique)', responses: { 204: { description: 'Habitude supprimée' }, 404: notFound } },
  },
  '/api/habits/{id}/completions': {
    parameters: [idParam('de l’habitude')],
    get: {
      tags: ['Habitudes'],
      summary: 'Lister les suivis d’une habitude',
      description: 'Suivis non supprimés, du plus récent au plus ancien. from et to sont inclus.',
      parameters: [dateQuery('from', 'Premier jour inclus (YYYY-MM-DD)'), dateQuery('to', 'Dernier jour inclus (YYYY-MM-DD)')],
      responses: { 200: ok('Suivis', { type: 'array', items: ref('HabitCompletion') }), 400: err('from ou to invalide, ou from après to'), 404: notFound },
    },
  },
  '/api/habits/{id}/completions/{date}': {
    parameters: [idParam('de l’habitude'), { name: 'date', in: 'path', required: true, description: 'Jour du suivi (YYYY-MM-DD), aujourd’hui ou dans le passé', schema: { type: 'string', format: 'date', example: '2026-12-16' } }],
    put: {
      tags: ['Habitudes'],
      summary: 'Cocher ou décocher une habitude pour un jour',
      description: 'Idempotent : un seul suivi par habitude et par jour. 201 s’il est créé, 200 s’il existait (un suivi supprimé est restauré). Une date dans le futur est refusée.',
      requestBody: body('SetCompletion'),
      responses: {
        200: ok('Suivi modifié', ref('HabitCompletion')),
        201: ok('Suivi créé', ref('HabitCompletion')),
        400: err('Données invalides, ou date dans le futur'),
        404: notFound,
        409: err('Un suivi avec cet id existe déjà'),
      },
    },
  },
}
