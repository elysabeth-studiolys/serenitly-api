import { Router } from 'express'
import { requireAuth } from '../../middlewares/auth.js'
import * as controller from './mood-entries.controller.js'

// Couche routes : l'URL et la méthode, rien d'autre
const router = Router()

// Données personnelles : jeton obligatoire, et chaque requête est filtrée sur l'utilisateur du jeton
router.use(requireAuth)

router.get('/', controller.list)
router.post('/', controller.create)
router.get('/:id', controller.getOne)
router.patch('/:id', controller.update)

// Pas de DELETE : dans l'app, un check-in se modifie mais ne se supprime pas.
// Un check-in supprimé bloquerait son jour à cause de @@unique([userId, date]).

export default router
