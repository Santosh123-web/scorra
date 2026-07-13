const router = require('express').Router();
const ctrl = require('./posts.controller');
const { authenticate, optionalAuth } = require('../../middleware/auth.middleware');
const { uploadMultiple } = require('../../middleware/upload.middleware');
const { validate } = require('../../middleware/validate.middleware');
const Joi = require('joi');

const createSchema = Joi.object({
  content: Joi.string().max(2000).allow('', null),
  post_type: Joi.string().valid('text', 'image', 'video').default('text'),
});

const commentSchema = Joi.object({
  content: Joi.string().min(1).max(1000).required(),
  parent_id: Joi.string().optional().allow(null),
});

router.get('/feed', authenticate, ctrl.getFeed);
router.get('/explore', authenticate, ctrl.getExplore);
router.post('/', authenticate, validate(createSchema), uploadMultiple('media', 10, 'posts'), ctrl.createPost);
router.get('/:id', optionalAuth, ctrl.getPost);
router.put('/:id', authenticate, ctrl.updatePost);
router.delete('/:id', authenticate, ctrl.deletePost);
router.post('/:id/like', authenticate, ctrl.toggleLike);
router.post('/:id/save', authenticate, ctrl.toggleSave);
router.get('/:id/comments', ctrl.getComments);
router.post('/:id/comments', authenticate, validate(commentSchema), ctrl.addComment);
router.get('/user/:userId', optionalAuth, ctrl.getUserPosts);

module.exports = router;
