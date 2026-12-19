import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import { env } from './config/env.js'
import quotesRouter from './modules/quotes/quotes.routes.js'
import favoriteQuotesRouter from './modules/favorite-quotes/favorite-quotes.routes.js'
import moodEntriesRouter from './modules/mood-entries/mood-entries.routes.js'
import journalEntriesRouter from './modules/journal-entries/journal-entries.routes.js'
import metricNotesRouter from './modules/metric-notes/metric-notes.routes.js'
import habitsRouter from './modules/habits/habits.routes.js'
import projectsRouter from './modules/projects/projects.routes.js'
import tasksRouter from './modules/tasks/tasks.routes.js'
import { createAuthRouter } from './modules/auth/auth.routes.js'
import meRouter from './modules/me/me.routes.js'
import { logger } from './middlewares/logger.js'
import { errorHandler, notFoundHandler } from './middlewares/error-handler.js'
import { docsRouter } from './docs/docs.routes.js'

export function createApp() {
  const app = express()

  // L'ordre compte : chaque requête traverse ces middlewares de haut en bas
  // Pas de log de chaque requête pendant les tests : la sortie de Vitest resterait illisible
  if (env.NODE_ENV !== 'test') app.use(logger)

  // La doc passe avant Helmet : sa politique CSP bloquerait les scripts de Scalar (page blanche)
  app.use('/api', docsRouter)

  app.use(helmet())
  // CORS ne concerne que les navigateurs : l'app Flutter n'envoie pas d'en-tête Origin
  app.use(cors({ origin: env.CORS_ORIGINS }))
  app.use(express.json({ limit: '100kb' }))

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' })
  })

  app.use('/api/auth', createAuthRouter())
  app.use('/api/me', meRouter)
  app.use('/api/quotes', quotesRouter)
  app.use('/api/favorite-quotes', favoriteQuotesRouter)
  app.use('/api/mood-entries', moodEntriesRouter)
  app.use('/api/journal-entries', journalEntriesRouter)
  app.use('/api/metric-notes', metricNotesRouter)
  app.use('/api/habits', habitsRouter)
  app.use('/api/projects', projectsRouter)
  app.use('/api/tasks', tasksRouter)

  // En dernier : 404 pour les routes inconnues, puis le gestionnaire d'erreurs
  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
