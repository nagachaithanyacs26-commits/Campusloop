import express from 'express'
import clerkAuth from '../middleware/clerkAuth.js'
import { listLostFound, createLostFound, resolveLostFound, updateLostFound, deleteLostFound, createLostFoundClaim, getMyLostFoundClaims, getLostFoundItemClaims, updateLostFoundClaim, updateLostFoundRecovery, getSavedLostFound, toggleSavedLostFound, reportLostFound } from '../controllers/lostFoundController.js'
const router = express.Router()
router.get('/claims/mine', clerkAuth, getMyLostFoundClaims)
router.get('/saved', clerkAuth, getSavedLostFound)
router.get('/', clerkAuth, listLostFound)
router.post('/', clerkAuth, createLostFound)
router.patch('/:id/save', clerkAuth, toggleSavedLostFound)
router.post('/:id/report', clerkAuth, reportLostFound)
router.post('/:id/claims', clerkAuth, createLostFoundClaim)
router.get('/:id/claims', clerkAuth, getLostFoundItemClaims)
router.patch('/claims/:claimId/status', clerkAuth, updateLostFoundClaim)
router.patch('/:id/recovery', clerkAuth, updateLostFoundRecovery)
router.put('/:id', clerkAuth, updateLostFound)
router.delete('/:id', clerkAuth, deleteLostFound)
router.patch('/:id/resolve', clerkAuth, resolveLostFound)
export default router
