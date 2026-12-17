import express from 'express'
import quotesRouter from './modules/quotes/quotes.routes.js'
import favoriteQuotesRouter from './modules/favorite-quotes/favorite-quotes.routes.js'
import moodEntriesRouter from './modules/mood-entries/mood-entries.routes.js'
import journalEntriesRouter from './modules/journal-entries/journal-entries.routes.js'
import metricNotesRouter from './modules/metric-notes/metric-notes.routes.js'
import habitsRouter from './modules/habits/habits.routes.js'
import projectsRouter from './modules/projects/projects.routes.js'
import tasksRouter from './modules/tasks/tasks.routes.js'
import { logger } from './middlewares/logger.js'
import { errorHandler } from './middlewares/error-handler.js'
import { docsRouter } from './docs/docs.routes.js'

export function createApp() {
  const app = express()

  app.use(logger)
  
  app.use('/api', docsRouter)

  app.use(express.json({ limit: '100kb'}))

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' })
  })

  app.use('/api/quotes', quotesRouter)
  app.use('/api/favorite-quotes', favoriteQuotesRouter)
  app.use('/api/mood-entries', moodEntriesRouter)
  app.use('/api/journal-entries', journalEntriesRouter)
  app.use('/api/metric-notes', metricNotesRouter)
  app.use('/api/habits', habitsRouter)
  app.use('/api/projects', projectsRouter)
  app.use('/api/tasks', tasksRouter)
  
  app.use(errorHandler)

  return app
}
