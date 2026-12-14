import express from 'express'

import clerkAuth from '../middleware/clerkAuth.js'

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
router.get('/bookmarks', clerkAuth, getMyBookmarks)
router.post('/:id/report', clerkAuth, reportPost)
router.patch('/:id/reaction', clerkAuth, toggleReaction)
router.patch('/:id/bookmark', clerkAuth, toggleBookmark)
router.put('/:id', clerkAuth, updatePost)
router.delete('/:id', clerkAuth, deletePost)
router.post('/:id/poll/vote', clerkAuth, votePoll)
router.post('/:id/comments/:commentId/replies', clerkAuth, addCommentReply)
router.put('/:id/comments/:commentId', clerkAuth, editComment)
router.delete('/:id/comments/:commentId', clerkAuth, deleteComment)
router.patch('/:id/comments/:commentId/like', clerkAuth, toggleCommentLike)

// Create a post (login required)
router.post('/', clerkAuth, createPost)

// Like or unlike a post (login required)
router.patch('/:id/like', clerkAuth, toggleLike)

// Add a comment (login required)
router.post('/:id/comments', clerkAuth, addComment)

export default router
