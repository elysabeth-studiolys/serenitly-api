import { body, err, idParam, ok, ref, toSchema } from '../../docs/helpers.js'
import { createMetricNoteSchema, metricNoteSchema, updateMetricNoteSchema } from './metric-notes.schema.js'

export const metricNotesSchemas = {
  MetricNote: toSchema(metricNoteSchema, 'output'),
  CreateMetricNote: toSchema(createMetricNoteSchema, 'input'),
  UpdateMetricNote: toSchema(updateMetricNoteSchema, 'input'),
}

const notFound = err('Note introuvable')

export const metricNotesPaths = {
  '/api/metric-notes': {
    get: {
      tags: ['Notes de la semaine'],
      summary: 'Lister mes notes de la semaine',
      description: 'Notes non supprimées, de la semaine la plus récente à la plus ancienne.',
      responses: { 200: ok('Notes', { type: 'array', items: ref('MetricNote') }) },
    },
    post: {
      tags: ['Notes de la semaine'],
      summary: 'Écrire une note sur une métrique pour une semaine',
      requestBody: body('CreateMetricNote'),
      responses: {
        201: ok('Note créée (en-tête Location)', ref('MetricNote')),
        400: err('Données invalides'),
        409: err('Une note avec cet id existe déjà'),
      },
    },
  },
  '/api/metric-notes/{id}': {
    parameters: [idParam('de la note')],
    get: { tags: ['Notes de la semaine'], summary: 'Lire une note', responses: { 200: ok('La note', ref('MetricNote')), 404: notFound } },
    patch: {
      tags: ['Notes de la semaine'],
      summary: 'Modifier le texte d’une note',
      description: 'La métrique et la semaine ne se modifient pas.',
      requestBody: body('UpdateMetricNote'),
      responses: { 200: ok('Note modifiée', ref('MetricNote')), 400: err('Données invalides'), 404: notFound },
    },
    delete: {
      tags: ['Notes de la semaine'],
      summary: 'Supprimer une note (suppression logique)',
      responses: { 204: { description: 'Note supprimée' }, 404: notFound },
    },
  },
}
