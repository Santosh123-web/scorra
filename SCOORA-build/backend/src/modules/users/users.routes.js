const router = require('express').Router();
const ctrl = require('./users.controller');
const { authenticate, optionalAuth } = require('../../middleware/auth.middleware');
const { uploadSingle } = require('../../middleware/upload.middleware');

router.get('/search', authenticate, ctrl.searchUsers);
router.get('/suggestions', authenticate, ctrl.getSuggestions);
router.post('/onboarding', authenticate, ctrl.completeOnboarding);
router.delete('/account', authenticate, ctrl.deleteAccount);
router.get('/:username', optionalAuth, ctrl.getProfile);
router.put('/profile', authenticate, uploadSingle('avatar', 'avatars'), ctrl.updateProfile);
router.post('/:id/follow', authenticate, ctrl.followUser);
router.delete('/:id/follow', authenticate, ctrl.unfollowUser);
router.get('/:id/followers', ctrl.getFollowers);
router.get('/:id/following', ctrl.getFollowing);

module.exports = router;
