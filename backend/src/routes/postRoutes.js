import express from 'express'

import authMiddleware from '../middleware/authMiddleware.js'

import {
  getPosts,
  createPost,
  toggleLike,
  addComment,
} from '../controllers/postController.js'
import {
  addCommentReply, deleteComment, deletePost, editComment, getMyBookmarks,
  reportPost, toggleBookmark, toggleCommentLike, toggleReaction, updatePost,
  votePoll,
} from '../controllers/postFeatureController.js'

const router = express.Router()

// Get all posts (public)
router.get('/', getPosts)
router.get('/bookmarks', authMiddleware, getMyBookmarks)
router.post('/:id/report', authMiddleware, reportPost)
router.patch('/:id/reaction', authMiddleware, toggleReaction)
router.patch('/:id/bookmark', authMiddleware, toggleBookmark)
router.put('/:id', authMiddleware, updatePost)
router.delete('/:id', authMiddleware, deletePost)
router.post('/:id/poll/vote', authMiddleware, votePoll)
router.post('/:id/comments/:commentId/replies', authMiddleware, addCommentReply)
router.put('/:id/comments/:commentId', authMiddleware, editComment)
router.delete('/:id/comments/:commentId', authMiddleware, deleteComment)
router.patch('/:id/comments/:commentId/like', authMiddleware, toggleCommentLike)

// Create a post (login required)
router.post('/', authMiddleware, createPost)

// Like or unlike a post (login required)
router.patch('/:id/like', authMiddleware, toggleLike)

// Add a comment (login required)
router.post('/:id/comments', authMiddleware, addComment)

export default router
