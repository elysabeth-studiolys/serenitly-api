import { favoriteQuotesPaths, favoriteQuotesSchemas } from '../modules/favorite-quotes/favorite-quotes.docs.js'
import { habitsPaths, habitsSchemas } from '../modules/habits/habits.docs.js'
import { journalEntriesPaths, journalEntriesSchemas } from '../modules/journal-entries/journal-entries.docs.js'
import { metricNotesPaths, metricNotesSchemas } from '../modules/metric-notes/metric-notes.docs.js'
import { moodEntriesPaths, moodEntriesSchemas } from '../modules/mood-entries/mood-entries.docs.js'
import { projectsPaths, projectsSchemas } from '../modules/projects/projects.docs.js'
import { quotesPaths, quotesSchemas } from '../modules/quotes/quotes.docs.js'
import { tasksPaths, tasksSchemas } from '../modules/tasks/tasks.docs.js'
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
    { name: 'Check-in', description: 'Humeur, motivation et sommeil du jour' },
    { name: 'Notes de la semaine', description: 'Note sur une métrique (humeur, motivation, sommeil) pour une semaine' },
    { name: 'Journal', description: 'Entrées du journal' },
    { name: 'Habitudes', description: 'Habitudes et leur suivi jour par jour' },
    { name: 'Projets', description: 'Projets et leurs tâches' },
    { name: 'Tâches', description: 'Tâches simples et tâches de projet' },
    { name: 'Citations', description: 'Catalogue commun de citations, en lecture seule' },
    { name: 'Citations favorites', description: 'Citations du catalogue mises en favori par l’utilisatrice' },
  ],
  components: {
    schemas: {
      ...moodEntriesSchemas,
      ...metricNotesSchemas,
      ...journalEntriesSchemas,
      ...habitsSchemas,
      ...projectsSchemas,
      ...tasksSchemas,
      ...quotesSchemas,
      ...favoriteQuotesSchemas,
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
    ...moodEntriesPaths,
    ...metricNotesPaths,
    ...journalEntriesPaths,
    ...habitsPaths,
    ...projectsPaths,
    ...tasksPaths,
    ...quotesPaths,
    ...favoriteQuotesPaths,
  },
}