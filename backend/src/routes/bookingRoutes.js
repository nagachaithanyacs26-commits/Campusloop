import express from 'express'
import authMiddleware from '../middleware/authMiddleware.js'
import { listBookings, createBooking, cancelBooking } from '../controllers/campusServiceController.js'
const router = express.Router()
router.use(authMiddleware)
router.get('/', listBookings)
router.post('/', createBooking)
router.patch('/:id/cancel', cancelBooking)
export default router
