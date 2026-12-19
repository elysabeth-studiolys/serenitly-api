import { Router } from 'express'
import { requireAuth } from '../../middlewares/auth.js'
import * as controller from './me.controller.js'

const router = Router()

// Toutes les routes de /api/me demandent un jeton
router.use(requireAuth)

router.get('/', controller.getMe)
router.patch('/', controller.updateMe)
router.delete('/', controller.deleteMe)

export default router
