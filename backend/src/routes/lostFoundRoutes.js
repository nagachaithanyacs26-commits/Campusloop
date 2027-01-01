import express from 'express'
import authMiddleware from '../middleware/authMiddleware.js'
import { listLostFound, createLostFound, resolveLostFound, updateLostFound, deleteLostFound, createLostFoundClaim, getMyLostFoundClaims, getLostFoundItemClaims, updateLostFoundClaim, updateLostFoundRecovery, getSavedLostFound, toggleSavedLostFound, reportLostFound } from '../controllers/lostFoundController.js'
const router = express.Router()
router.get('/claims/mine', authMiddleware, getMyLostFoundClaims)
router.get('/saved', authMiddleware, getSavedLostFound)
router.get('/', authMiddleware, listLostFound)
router.post('/', authMiddleware, createLostFound)
router.patch('/:id/save', authMiddleware, toggleSavedLostFound)
router.post('/:id/report', authMiddleware, reportLostFound)
router.post('/:id/claims', authMiddleware, createLostFoundClaim)
router.get('/:id/claims', authMiddleware, getLostFoundItemClaims)
router.patch('/claims/:claimId/status', authMiddleware, updateLostFoundClaim)
router.patch('/:id/recovery', authMiddleware, updateLostFoundRecovery)
router.put('/:id', authMiddleware, updateLostFound)
router.delete('/:id', authMiddleware, deleteLostFound)
router.patch('/:id/resolve', authMiddleware, resolveLostFound)
export default router
