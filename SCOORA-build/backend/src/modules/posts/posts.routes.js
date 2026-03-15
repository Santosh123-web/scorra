const router = require('express').Router();
const ctrl = require('./posts.controller');
const { authenticate, optionalAuth } = require('../../middleware/auth.middleware');
const { uploadMultiple } = require('../../middleware/upload.middleware');

router.get('/feed', authenticate, ctrl.getFeed);
router.get('/explore', authenticate, ctrl.getExplore);
router.post('/', authenticate, uploadMultiple('media', 10, 'posts'), ctrl.createPost);
router.get('/:id', optionalAuth, ctrl.getPost);
router.delete('/:id', authenticate, ctrl.deletePost);
router.post('/:id/like', authenticate, ctrl.toggleLike);
router.post('/:id/save', authenticate, ctrl.toggleSave);
router.get('/:id/comments', ctrl.getComments);
router.post('/:id/comments', authenticate, ctrl.addComment);
router.get('/user/:userId', optionalAuth, ctrl.getUserPosts);

module.exports = router;
