import express from 'express'
import authMiddleware from '../middleware/authMiddleware.js'
import { listEvents, createEvent, registerEvent } from '../controllers/eventController.js'
const router = express.Router()
router.get('/', listEvents)
router.post('/', authMiddleware, createEvent)
router.patch('/:id/register', authMiddleware, registerEvent)
export default router
