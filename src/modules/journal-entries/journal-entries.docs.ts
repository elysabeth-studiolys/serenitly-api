import { body, err, idParam, ok, ref, toSchema } from '../../docs/helpers.js'
import { createJournalEntrySchema, journalEntrySchema, updateJournalEntrySchema } from './journal-entries.schema.js'

export const journalEntriesSchemas = {
  JournalEntry: toSchema(journalEntrySchema, 'output'),
  CreateJournalEntry: toSchema(createJournalEntrySchema, 'input'),
  UpdateJournalEntry: toSchema(updateJournalEntrySchema, 'input'),
}

const notFound = err('Entrée de journal introuvable')

export const journalEntriesPaths = {
  '/api/journal-entries': {
    get: {
      tags: ['Journal'],
      summary: 'Lister mes entrées de journal',
      description: 'Entrées non supprimées, de la plus récente à la plus ancienne.',
      responses: { 200: ok('Entrées de journal', { type: 'array', items: ref('JournalEntry') }) },
    },
    post: {
      tags: ['Journal'],
      summary: 'Écrire une entrée de journal',
      requestBody: body('CreateJournalEntry'),
      responses: {
        201: ok('Entrée créée (en-tête Location)', ref('JournalEntry')),
        400: err('Données invalides'),
        409: err('Une entrée avec cet id existe déjà'),
      },
    },
  },
  '/api/journal-entries/{id}': {
    parameters: [idParam('de l’entrée')],
    get: { tags: ['Journal'], summary: 'Lire une entrée de journal', responses: { 200: ok('L’entrée', ref('JournalEntry')), 404: notFound } },
    patch: {
      tags: ['Journal'],
      summary: 'Modifier une entrée de journal',
      description: 'tags remplace la liste entière. Sans tags, la liste ne change pas.',
      requestBody: body('UpdateJournalEntry'),
      responses: { 200: ok('Entrée modifiée', ref('JournalEntry')), 400: err('Données invalides'), 404: notFound },
    },
    delete: {
      tags: ['Journal'],
      summary: 'Supprimer une entrée de journal (suppression logique)',
      responses: { 204: { description: 'Entrée supprimée' }, 404: notFound },
    },
  },
}
