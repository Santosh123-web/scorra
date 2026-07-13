const router = require('express').Router();
const ctrl = require('./users.controller');
const { authenticate, optionalAuth } = require('../../middleware/auth.middleware');
const { uploadSingle } = require('../../middleware/upload.middleware');
const { validate } = require('../../middleware/validate.middleware');
const Joi = require('joi');

const settingsSchema = Joi.object({
  notification_email: Joi.boolean().optional(),
  notification_push: Joi.boolean().optional(),
  notification_sms: Joi.boolean().optional(),
  privacy_profile: Joi.string().valid('public', 'connections', 'private').optional(),
  privacy_messages: Joi.string().valid('everyone', 'connections', 'none').optional(),
}).min(1);

const changeEmailSchema = Joi.object({ newEmail: Joi.string().trim().lowercase().email().required() });

router.get('/settings', authenticate, ctrl.getSettings);
router.put('/settings', authenticate, validate(settingsSchema), ctrl.updateSettings);
router.put('/settings/email', authenticate, validate(changeEmailSchema), ctrl.changeEmail);

router.get('/search', authenticate, ctrl.searchUsers);
router.get('/suggestions', authenticate, ctrl.getSuggestions);
router.post('/onboarding', authenticate, ctrl.completeOnboarding);
router.delete('/account', authenticate, ctrl.deleteAccount);
router.put('/profile', authenticate, uploadSingle('avatar', 'avatars'), ctrl.updateProfile);
router.get('/:username', optionalAuth, ctrl.getProfile);
router.post('/:id/follow', authenticate, ctrl.followUser);
router.delete('/:id/follow', authenticate, ctrl.unfollowUser);
router.get('/:id/followers', ctrl.getFollowers);
router.get('/:id/following', ctrl.getFollowing);

module.exports = router;
