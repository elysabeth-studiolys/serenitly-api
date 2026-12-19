import { Router } from 'express'
import { requireAuth } from '../../middlewares/auth.js'
import * as controller from './quotes.controller.js'

// Couche routes : l'URL et la méthode, rien d'autre
const router = Router()

// Catalogue commun : lu par tous les utilisateurs connectés
router.use(requireAuth)

router.get('/', controller.list)
router.get('/:id', controller.getOne)

export default router
