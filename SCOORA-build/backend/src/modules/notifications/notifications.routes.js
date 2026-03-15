const router = require('express').Router();
const svc = require('./notifications.service');
const { authenticate } = require('../../middleware/auth.middleware');

router.get('/', authenticate, async (req, res, next) => {
  try { res.json(await svc.getNotifications(req.user.id, +req.query.page||1)); } catch(e){next(e);}
});
router.get('/unread-count', authenticate, async (req, res, next) => {
  try { res.json(await svc.getUnreadCount(req.user.id)); } catch(e){next(e);}
});
router.put('/read', authenticate, async (req, res, next) => {
  try { res.json(await svc.markRead(req.user.id, req.body.id)); } catch(e){next(e);}
});

module.exports = router;
