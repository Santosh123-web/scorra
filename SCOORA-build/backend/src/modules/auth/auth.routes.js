const router = require('express').Router();
const ctrl = require('./auth.controller');
const { validate } = require('../../middleware/validate.middleware');
const { authenticate } = require('../../middleware/auth.middleware');
const { authLimiter } = require('../../middleware/rateLimiter.middleware');
const Joi = require('joi');

const passwordRules = Joi.string()
  .min(8)
  .max(128)
  .pattern(/^(?=.*[A-Za-z])(?=.*\d).{8,}$/)
  .message('Password must include at least one letter and one number');

const registerSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  password: passwordRules.required(),
  username: Joi.string().trim().alphanum().min(3).max(30).required(),
  full_name: Joi.string().trim().min(2).max(100).required(),
  role: Joi.string().valid('athlete', 'coach', 'sponsor', 'general').required(),
  phone: Joi.string().pattern(/^\+?[\d\s\-()]{7,15}$/).optional().allow('', null),
  date_of_birth: Joi.string().optional().allow('', null),
  sport_category: Joi.string().optional().allow('', null),
});

const loginSchema = Joi.object({ email: Joi.string().trim().lowercase().email().required(), password: Joi.string().required() });
const otpSchema = Joi.object({ email: Joi.string().trim().lowercase().email().required(), otp: Joi.string().length(6).required() });
const forgotSchema = Joi.object({ email: Joi.string().trim().lowercase().email().required() });
const resetSchema = Joi.object({ email: Joi.string().trim().lowercase().email().required(), otp: Joi.string().length(6).required(), newPassword: passwordRules.required() });
const changePasswordSchema = Joi.object({ currentPassword: Joi.string().required(), newPassword: passwordRules.required() });
const refreshSchema = Joi.object({ refreshToken: Joi.string().required() });
const googleSchema = Joi.object({ token: Joi.string().required(), role: Joi.string().valid('athlete','coach','sponsor','general').default('general') });
const resendSchema = Joi.object({ email: Joi.string().trim().lowercase().email().required() });

router.post('/register', authLimiter, validate(registerSchema), ctrl.register);
router.post('/login', authLimiter, validate(loginSchema), ctrl.login);
router.post('/verify-otp', authLimiter, validate(otpSchema), ctrl.verifyOtp);
router.post('/resend-otp', authLimiter, validate(resendSchema), ctrl.resendOtp);
router.post('/forgot-password', authLimiter, validate(forgotSchema), ctrl.forgotPassword);
router.post('/reset-password', authLimiter, validate(resetSchema), ctrl.resetPassword);
router.post('/change-password', authenticate, validate(changePasswordSchema), ctrl.changePassword);
router.post('/google', authLimiter, validate(googleSchema), ctrl.googleAuth);
router.post('/refresh', validate(refreshSchema), ctrl.refresh);
router.post('/logout', authenticate, ctrl.logout);
router.get('/me', authenticate, ctrl.me);

module.exports = router;
