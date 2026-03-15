const jwt = require('jsonwebtoken');
const env = require('../config/env');
const db = require('../config/database');

const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'Access denied. No token provided.' });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, env.JWT_SECRET);

        const { rows } = await db.query(
            'SELECT id, email, username, full_name, role, is_verified, is_email_verified, is_onboarded, avatar_url FROM users WHERE id = $1',
            [decoded.userId]
        );

        if (rows.length === 0) {
            return res.status(401).json({ error: 'User not found.' });
        }

        req.user = rows[0];
        next();
    } catch (err) {
        if (err.name === 'TokenExpiredError') {
            return res.status(401).json({ error: 'Token expired.', code: 'TOKEN_EXPIRED' });
        }
        if (err.name === 'JsonWebTokenError') {
            return res.status(401).json({ error: 'Invalid token.' });
        }
        next(err);
    }
};

const optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return next();
        }
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, env.JWT_SECRET);
        const { rows } = await db.query(
            'SELECT id, email, username, full_name, role, is_verified, avatar_url FROM users WHERE id = $1',
            [decoded.userId]
        );
        if (rows.length > 0) req.user = rows[0];
        next();
    } catch {
        next();
    }
};

module.exports = { authenticate, optionalAuth };
