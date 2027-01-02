import express from 'express'
import authMiddleware from '../middleware/authMiddleware.js'
import { listConversations, startConversation, getConversation, sendMessage } from '../controllers/messageController.js'

const router = express.Router()
router.use(authMiddleware)
router.get('/', listConversations)
router.post('/conversations', startConversation)
router.get('/:userId', getConversation)
router.post('/:userId', sendMessage)
export default router
