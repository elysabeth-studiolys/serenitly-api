import express from 'express'

// L'application est créée dans une fonction : les tests du jour 5 l'utilisent sans ouvrir de port.
export function createApp() {
  const app = express()
  app.use(express.json())

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' })
  })

  return app
}
