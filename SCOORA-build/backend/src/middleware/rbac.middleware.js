const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Authentication required.' });
        }
        if (roles.length && !roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Insufficient permissions for this action.' });
        }
        next();
    };
};

const requireVerified = (req, res, next) => {
    if (!req.user.is_email_verified) {
        return res.status(403).json({ error: 'Email verification required.' });
    }
    next();
};

const requireOnboarded = (req, res, next) => {
    if (!req.user.is_onboarded) {
        return res.status(403).json({ error: 'Profile onboarding required.', code: 'ONBOARDING_REQUIRED' });
    }
    next();
};

module.exports = { authorize, requireVerified, requireOnboarded };
