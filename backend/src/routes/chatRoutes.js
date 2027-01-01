
import express from 'express'
import { chatWithAssistant } from '../controllers/chatController.js'
import authMiddleware from '../middleware/authMiddleware.js'

const router = express.Router()

router.post('/', authMiddleware, chatWithAssistant)

export default router
