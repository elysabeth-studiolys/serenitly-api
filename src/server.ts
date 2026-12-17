// env.ts est importé en premier : une configuration invalide arrête l'API avant tout le reste
import { env } from './config/env.js'
import { createApp } from './app.js'

createApp().listen(env.PORT, () => {
  console.log(`Serenitly API : http://localhost:${env.PORT}/api/health`)
})
