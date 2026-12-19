import { authPaths, authSchemas } from '../modules/auth/auth.docs.js'
import { mePaths, meSchemas } from '../modules/me/me.docs.js'
import { favoriteQuotesPaths, favoriteQuotesSchemas } from '../modules/favorite-quotes/favorite-quotes.docs.js'
import { habitsPaths, habitsSchemas } from '../modules/habits/habits.docs.js'
import { journalEntriesPaths, journalEntriesSchemas } from '../modules/journal-entries/journal-entries.docs.js'
import { metricNotesPaths, metricNotesSchemas } from '../modules/metric-notes/metric-notes.docs.js'
import { moodEntriesPaths, moodEntriesSchemas } from '../modules/mood-entries/mood-entries.docs.js'
import { projectsPaths, projectsSchemas } from '../modules/projects/projects.docs.js'
import { quotesPaths, quotesSchemas } from '../modules/quotes/quotes.docs.js'
import { tasksPaths, tasksSchemas } from '../modules/tasks/tasks.docs.js'
import { errorBodySchema } from '../lib/errors.js'
import { ok, toSchema, withAuth } from './helpers.js'

export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'Serenitly API',
    version: '0.3.0',
    description: 'API de sauvegarde et de synchronisation de Serenitly, application mobile de bien-être.',
  },
  servers: [{ url: '/', description: 'Serveur courant' }],
  // Par défaut, toutes les routes demandent un jeton. Santé et authentification le désactivent (security: []).
  security: [{ bearerAuth: [] }],
  tags: [
    { name: 'Santé', description: 'État du serveur' },
    { name: 'Authentification', description: 'Inscription, connexion et jetons' },
    { name: 'Mon compte', description: 'Compte de l’utilisateur connecté (jeton obligatoire)' },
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
    // Bouton « Authorize » de Scalar : coller l'accessToken reçu au login
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      ...authSchemas,
      ...meSchemas,
      ...moodEntriesSchemas,
      ...metricNotesSchemas,
      ...journalEntriesSchemas,
      ...habitsSchemas,
      ...projectsSchemas,
      ...tasksSchemas,
      ...quotesSchemas,
      ...favoriteQuotesSchemas,
      // Généré depuis le catalogue ERRORS (src/lib/errors.ts) : la liste des codes reste à jour toute seule
      Error: toSchema(errorBodySchema, 'output'),
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Santé'],
        summary: 'Vérifier que l’API répond',
        security: [],
        responses: { 200: ok('Le serveur fonctionne', { type: 'object', properties: { status: { type: 'string', example: 'ok' } } }) },
      },
    },
    ...authPaths,
    ...withAuth(mePaths),
    ...withAuth(moodEntriesPaths),
    ...withAuth(metricNotesPaths),
    ...withAuth(journalEntriesPaths),
    ...withAuth(habitsPaths),
    ...withAuth(projectsPaths),
    ...withAuth(tasksPaths),
    ...withAuth(quotesPaths),
    ...withAuth(favoriteQuotesPaths),
  },
}