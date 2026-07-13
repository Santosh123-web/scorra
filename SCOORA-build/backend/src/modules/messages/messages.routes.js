const router = require('express').Router();
const db = require('../../config/database');
const { authenticate } = require('../../middleware/auth.middleware');
const { validate } = require('../../middleware/validate.middleware');
const Joi = require('joi');

const createConversationSchema = Joi.object({
  otherId: Joi.string().required(),
});

const sendMessageSchema = Joi.object({
  content: Joi.string().min(1).max(2000).required(),
});

// Get or create conversation
router.post('/conversations', authenticate, validate(createConversationSchema), async (req, res, next) => {
  try {
    const { otherId } = req.body;
    const userId = req.user.id;
    const [a, b] = [userId, otherId].sort();
    const existing = await db.query(
      'SELECT * FROM conversations WHERE participant_one=$1 AND participant_two=$2', [a, b]
    );
    if (existing.rows.length > 0) return res.json(existing.rows[0]);
    const { rows } = await db.query(
      'INSERT INTO conversations (participant_one, participant_two) VALUES ($1,$2) RETURNING id, participant_one, participant_two, created_at', [a, b]
    );
    res.status(201).json(rows[0]);
  } catch(e){next(e);}
});

// List conversations
router.get('/conversations', authenticate, async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT c.*, 
         u1.username AS p1_username, u1.full_name AS p1_name, u1.avatar_url AS p1_avatar,
         u2.username AS p2_username, u2.full_name AS p2_name, u2.avatar_url AS p2_avatar,
         m.content AS last_message_content, m.created_at AS last_message_time
       FROM conversations c
       JOIN users u1 ON c.participant_one = u1.id
       JOIN users u2 ON c.participant_two = u2.id
       LEFT JOIN messages m ON m.id = c.last_message_id
       WHERE c.participant_one=$1 OR c.participant_two=$1
       ORDER BY c.last_message_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch(e){next(e);}
});

// Get messages in conversation
router.get('/conversations/:id/messages', authenticate, async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT m.*, u.username, u.avatar_url FROM messages m
       JOIN users u ON m.sender_id = u.id
       WHERE m.conversation_id=$1 ORDER BY m.created_at ASC LIMIT 100`,
      [req.params.id]
    );
    res.json(rows);
  } catch(e){next(e);}
});

// Send message
router.post('/conversations/:id/messages', authenticate, validate(sendMessageSchema), async (req, res, next) => {
  try {
    const { content } = req.body;
    const { rows } = await db.query(
      `INSERT INTO messages (conversation_id, sender_id, content) VALUES ($1,$2,$3)
       RETURNING id, conversation_id, sender_id, content, created_at, (SELECT username FROM users WHERE id=$2) AS username`,
      [req.params.id, req.user.id, content]
    );
    await db.query(
      'UPDATE conversations SET last_message_id=$1, last_message_at=CURRENT_TIMESTAMP WHERE id=$2',
      [rows[0].id, req.params.id]
    );
    const io = req.app.get('io');
    io?.to(`conv:${req.params.id}`).emit('message:receive', rows[0]);
    res.status(201).json(rows[0]);
  } catch(e){next(e);}
});

module.exports = router;
