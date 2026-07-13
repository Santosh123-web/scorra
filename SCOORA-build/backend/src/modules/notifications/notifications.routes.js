const router = require('express').Router();
const svc = require('./notifications.service');
const { authenticate } = require('../../middleware/auth.middleware');
const { validate } = require('../../middleware/validate.middleware');
const Joi = require('joi');

const markReadSchema = Joi.object({
  id: Joi.string().optional(),          // single id
  ids: Joi.array().items(Joi.string()).optional(), // bulk
}).or('id', 'ids');

router.get('/', authenticate, async (req, res, next) => {
  try { res.json(await svc.getNotifications(req.user.id, +req.query.page||1)); } catch(e){next(e);}
});
router.get('/unread-count', authenticate, async (req, res, next) => {
  try { res.json(await svc.getUnreadCount(req.user.id)); } catch(e){next(e);}
});
router.put('/read', authenticate, validate(markReadSchema), async (req, res, next) => {
  try { res.json(await svc.markRead(req.user.id, req.body.id, req.body.ids)); } catch(e){next(e);}
});

module.exports = router;
