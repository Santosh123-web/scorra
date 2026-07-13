const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const hpp = require('hpp');
const path = require('path');
const env = require('./config/env');
const { globalLimiter } = require('./middleware/rateLimiter.middleware');
const { errorHandler, notFound } = require('./middleware/errorHandler.middleware');
const { sanitize } = require('./middleware/sanitize.middleware');

// Route imports
const authRoutes = require('./modules/auth/auth.routes');
const usersRoutes = require('./modules/users/users.routes');
const postsRoutes = require('./modules/posts/posts.routes');
const messagesRoutes = require('./modules/messages/messages.routes');
const notificationsRoutes = require('./modules/notifications/notifications.routes');

const app = express();
const server = http.createServer(app);

// ── Socket.io ─────────────────────────────────────────────────
const io = new Server(server, {
  cors: { origin: env.CLIENT_URL, methods: ['GET', 'POST'], credentials: true },
});

// Attach io to app so routes can use it
app.set('io', io);

// ── Core Middleware ───────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin: env.CLIENT_URL.split(',').map(o => o.trim()),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
}));
app.use(compression());
app.use(hpp());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(sanitize);
if (env.isDev()) app.use(morgan('dev'));

// ── Rate Limiting ─────────────────────────────────────────────
app.use('/api', globalLimiter);

// ── Static Uploads (dev only) ─────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, '..', env.UPLOAD_DIR)));

// ── Routes ────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/posts', postsRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/notifications', notificationsRoutes);

// ── Health Check ──────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', env: env.NODE_ENV, timestamp: new Date().toISOString() });
});

// ── Achievements CRUD (stored as JSON in athlete_profiles) ────
const db = require('./config/database');
const { authenticate } = require('./middleware/auth.middleware');

app.get('/api/achievements/:userId', async (req, res, next) => {
  try {
    const { rows } = await db.query('SELECT achievements FROM athlete_profiles WHERE user_id=$1', [req.params.userId]);
    const list = rows.length > 0 && rows[0].achievements ? JSON.parse(rows[0].achievements) : [];
    res.json(list);
  } catch(e) { next(e); }
});

app.post('/api/achievements', authenticate, async (req, res, next) => {
  try {
    const { title, place, organization, date, description } = req.body;
    const { rows } = await db.query('SELECT achievements FROM athlete_profiles WHERE user_id=$1', [req.user.id]);
    const list = rows.length > 0 && rows[0].achievements ? JSON.parse(rows[0].achievements) : [];
    const item = { id: Date.now().toString(), title, place, organization, date, description };
    list.push(item);
    await db.query('UPDATE athlete_profiles SET achievements=$1 WHERE user_id=$2', [JSON.stringify(list), req.user.id]);
    res.status(201).json(list);
  } catch(e) { next(e); }
});

app.put('/api/achievements/:id', authenticate, async (req, res, next) => {
  try {
    const { title, place, organization, date, description } = req.body;
    const { rows } = await db.query('SELECT achievements FROM athlete_profiles WHERE user_id=$1', [req.user.id]);
    let list = rows.length > 0 && rows[0].achievements ? JSON.parse(rows[0].achievements) : [];
    list = list.map(a => a.id === req.params.id ? { ...a, title, place, organization, date, description } : a);
    await db.query('UPDATE athlete_profiles SET achievements=$1 WHERE user_id=$2', [JSON.stringify(list), req.user.id]);
    res.json(list);
  } catch(e) { next(e); }
});

app.delete('/api/achievements/:id', authenticate, async (req, res, next) => {
  try {
    const { rows } = await db.query('SELECT achievements FROM athlete_profiles WHERE user_id=$1', [req.user.id]);
    let list = rows.length > 0 && rows[0].achievements ? JSON.parse(rows[0].achievements) : [];
    list = list.filter(a => a.id !== req.params.id);
    await db.query('UPDATE athlete_profiles SET achievements=$1 WHERE user_id=$2', [JSON.stringify(list), req.user.id]);
    res.json(list);
  } catch(e) { next(e); }
});

// ── Legal / App Store URLs ────────────────────────────────────
app.get('/privacy', (req, res) => res.json({ url: 'https://scorra.app/privacy-policy' }));
app.get('/support', (req, res) => res.json({ url: 'https://scorra.app/support' }));

// ── Socket.io Events ─────────────────────────────────────────
const onlineUsers = new Map(); // userId -> socketId

io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  socket.on('user:online', (userId) => {
    onlineUsers.set(userId, socket.id);
    io.emit('user:status', { userId, online: true });
  });

  socket.on('join:conversation', (conversationId) => {
    socket.join(`conv:${conversationId}`);
  });

  socket.on('message:send', (data) => {
    io.to(`conv:${data.conversationId}`).emit('message:receive', data);
  });

  socket.on('typing:start', (data) => {
    socket.to(`conv:${data.conversationId}`).emit('typing:start', data);
  });
  socket.on('typing:stop', (data) => {
    socket.to(`conv:${data.conversationId}`).emit('typing:stop', data);
  });

  socket.on('disconnect', () => {
    for (const [userId, sid] of onlineUsers.entries()) {
      if (sid === socket.id) {
        onlineUsers.delete(userId);
        io.emit('user:status', { userId, online: false });
        break;
      }
    }
  });
});

// ── Error Handling ────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ── Start Server ──────────────────────────────────────────────
const initializeDb = require('../scripts/initialize-db');

const PORT = env.PORT || 5000;
initializeDb().then(() => {
  server.listen(PORT, () => {
    console.log(`\n🚀 Scorra server running on port ${PORT} [${env.NODE_ENV}]`);
    console.log(`   Client URL: ${env.CLIENT_URL}`);
    console.log(`   Health: http://localhost:${PORT}/api/health\n`);
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});

module.exports = { app, server, io };
