import { Router } from 'express'
import * as controller from './quotes.controller.js'

// Couche routes : l'URL et la méthode, rien d'autre
const router = Router()

router.get('/', controller.list)
router.get('/:id', controller.getOne)

export default router
