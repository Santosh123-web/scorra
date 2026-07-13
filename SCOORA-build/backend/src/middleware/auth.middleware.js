const jwt = require('jsonwebtoken');
const env = require('../config/env');
const db = require('../config/database');
const { AppError } = require('./errorHandler.middleware');

const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return next(new AppError('Access denied. No token provided.', 401));
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, env.JWT_SECRET);

        const { rows } = await db.query(
            'SELECT id, email, username, full_name, role, is_verified, is_email_verified, is_onboarded, avatar_url FROM users WHERE id = $1',
            [decoded.userId]
        );

        if (rows.length === 0) {
            return next(new AppError('User not found.', 401));
        }

        req.user = rows[0];
        next();
    } catch (err) {
        if (err.name === 'TokenExpiredError') {
            return next(new AppError('Token expired.', 401));
        }
        if (err.name === 'JsonWebTokenError') {
            return next(new AppError('Invalid token.', 401));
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
