const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const db = require('../../config/database');
const env = require('../../config/env');
const { AppError } = require('../../middleware/errorHandler.middleware');
const { v4: uuidv4 } = require('uuid');
const { sendOtpEmail, generateOtp, hashOtp, verifyOtpHash } = require('./otp.util');

const googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);
const OTP_EXPIRY_MS = 5 * 60 * 1000;

const generateTokens = (userId) => {
  const accessToken = jwt.sign({ userId }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRE });
  const refreshToken = jwt.sign({ userId }, env.JWT_REFRESH_SECRET, { expiresIn: env.JWT_REFRESH_EXPIRE });
  return { accessToken, refreshToken };
};

const createRoleProfile = async (userId, role) => {
  const profileTable = { athlete: 'athlete_profiles', coach: 'coach_profiles', sponsor: 'sponsor_profiles' };
  if (profileTable[role]) {
    await db.query(`INSERT INTO ${profileTable[role]} (id, user_id) VALUES ($1, $2)`, [uuidv4(), userId]);
  }
};

const saveRefreshToken = (userId, token) =>
  db.query('INSERT INTO refresh_tokens (id, user_id, token, expires_at) VALUES ($1, $2, $3, $4)',
    [uuidv4(), userId, token, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)]);

const normalizeEmail = (email = '') => email.trim().toLowerCase();

const setOtpForUser = async (userId, email, subject = 'Email Verification') => {
  const otp = generateOtp();
  const otpHash = await hashOtp(otp);
  const otpExpires = new Date(Date.now() + OTP_EXPIRY_MS);
  await db.query('UPDATE users SET otp_code=$1, otp_expires_at=$2 WHERE id=$3', [otpHash, otpExpires, userId]);
  await sendOtpEmail(email, otp, subject);
  return otpExpires;
};

const assertOtpValid = async (user, otp) => {
  const matchesHashed = await verifyOtpHash(otp, user.otp_code);
  const matchesLegacy = user.otp_code === otp; // fallback for pre-hash rows
  if (!matchesHashed && !matchesLegacy) throw new AppError('Invalid OTP', 400);
  if (!user.otp_expires_at || new Date() > new Date(user.otp_expires_at)) throw new AppError('OTP expired', 400);
};

// -- Register ----------------------------------------------------------------
const register = async ({ email, password, username, full_name, role, phone, date_of_birth, sport_category }) => {
  const normalizedEmail = normalizeEmail(email);
  const normalizedUsername = username.trim().toLowerCase();

  const existing = await db.query(
    'SELECT id, is_email_verified FROM users WHERE LOWER(email)=LOWER($1) OR LOWER(username)=LOWER($2)',
    [normalizedEmail, normalizedUsername]
  );

  if (existing.rows.length > 0) {
    const old = existing.rows[0];
    // If the existing account was never verified, allow re-registration by cleaning up the old record
    if (!old.is_email_verified) {
      await db.query('DELETE FROM refresh_tokens WHERE user_id=$1', [old.id]);
      await db.query('DELETE FROM athlete_profiles WHERE user_id=$1', [old.id]);
      await db.query('DELETE FROM coach_profiles WHERE user_id=$1', [old.id]);
      await db.query('DELETE FROM sponsor_profiles WHERE user_id=$1', [old.id]);
      await db.query('DELETE FROM users WHERE id=$1', [old.id]);
    } else {
      throw new AppError('Account already exists for this email or username', 400);
    }
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const userId = uuidv4();
  const otp = generateOtp();
  const otpHash = await hashOtp(otp);
  const otpExpires = new Date(Date.now() + OTP_EXPIRY_MS);

  await db.query(
    `INSERT INTO users (id, email, password_hash, username, full_name, role, phone, date_of_birth, is_email_verified, otp_code, otp_expires_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,false,$9,$10)`,
    [userId, normalizedEmail, passwordHash, normalizedUsername, full_name, role, phone || null, date_of_birth || null, otpHash, otpExpires]
  );

  await createRoleProfile(userId, role);
  if (sport_category && role === 'athlete') {
    await db.query('UPDATE athlete_profiles SET sport_category=$1 WHERE user_id=$2', [sport_category, userId]);
  }

  await sendOtpEmail(normalizedEmail, otp, 'Email Verification');
  return { message: 'Registration successful. Enter the 6-digit code sent to your email to activate your account.', userId };
};

// -- Login -------------------------------------------------------------------
const login = async ({ email, password }) => {
  const normalizedEmail = normalizeEmail(email);
  const { rows } = await db.query(
    'SELECT id,email,username,full_name,role,password_hash,is_verified,is_email_verified,is_onboarded,avatar_url FROM users WHERE LOWER(email)=LOWER($1)',
    [normalizedEmail]
  );
  if (rows.length === 0) throw new AppError('Invalid email or password', 401);
  const user = rows[0];
  if (!user.password_hash) throw new AppError('This account uses Google sign-in', 401);
  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) throw new AppError('Invalid email or password', 401);

  if (!user.is_email_verified) {
    await setOtpForUser(user.id, user.email, 'Email Verification');
    throw new AppError('Email not verified. Verification code resent to your inbox.', 403);
  }

  const tokens = generateTokens(user.id);
  await saveRefreshToken(user.id, tokens.refreshToken);
  delete user.password_hash;
  return { user, ...tokens, redirect: '/' };
};

// -- Verify OTP --------------------------------------------------------------
const verifyOtp = async ({ email, otp }) => {
  const normalizedEmail = normalizeEmail(email);
  const { rows } = await db.query(
    'SELECT id,email,username,full_name,role,is_verified,is_email_verified,is_onboarded,avatar_url,otp_code,otp_expires_at FROM users WHERE LOWER(email)=LOWER($1)',
    [normalizedEmail]
  );
  if (rows.length === 0) throw new AppError('User not found', 404);
  const user = rows[0];
  await assertOtpValid(user, otp);

  await db.query('UPDATE users SET is_email_verified=true, otp_code=NULL, otp_expires_at=NULL WHERE id=$1', [user.id]);
  const tokens = generateTokens(user.id);
  await saveRefreshToken(user.id, tokens.refreshToken);

  delete user.otp_code;
  delete user.otp_expires_at;
  delete user.password_hash;
  return { user: { ...user, is_email_verified: true }, ...tokens, message: 'Email verified successfully' };
};

// -- Resend OTP --------------------------------------------------------------
const resendOtp = async (email) => {
  const normalizedEmail = normalizeEmail(email);
  const { rows } = await db.query('SELECT id,email,is_email_verified FROM users WHERE LOWER(email)=LOWER($1)', [normalizedEmail]);
  if (rows.length === 0) throw new AppError('User not found', 404);
  const user = rows[0];
  if (user.is_email_verified) return { message: 'Email already verified' };
  await setOtpForUser(user.id, user.email, 'Email Verification');
  return { message: 'OTP resent successfully' };
};

// -- Forgot Password ---------------------------------------------------------
const forgotPassword = async (email) => {
  const normalizedEmail = normalizeEmail(email);
  const { rows } = await db.query('SELECT id,email FROM users WHERE LOWER(email)=LOWER($1)', [normalizedEmail]);
  if (rows.length === 0) throw new AppError('No account found with that email', 404);
  const user = rows[0];
  await setOtpForUser(user.id, user.email, 'Password Reset');
  return { message: 'Password reset OTP sent to your email' };
};

// -- Reset Password ---------------------------------------------------------
const resetPassword = async ({ email, otp, newPassword }) => {
  const normalizedEmail = normalizeEmail(email);
  const { rows } = await db.query('SELECT id,otp_code,otp_expires_at FROM users WHERE LOWER(email)=LOWER($1)', [normalizedEmail]);
  if (rows.length === 0) throw new AppError('User not found', 404);
  const user = rows[0];
  await assertOtpValid(user, otp);
  const passwordHash = await bcrypt.hash(newPassword, 12);
  await db.query('UPDATE users SET password_hash=$1, otp_code=NULL, otp_expires_at=NULL WHERE id=$2', [passwordHash, user.id]);
  await db.query('DELETE FROM refresh_tokens WHERE user_id=$1', [user.id]);
  return { message: 'Password reset successfully. Please log in with your new password.' };
};

// -- Change Password (authenticated) -----------------------------------------
const changePassword = async (userId, { currentPassword, newPassword }) => {
  const { rows } = await db.query('SELECT password_hash FROM users WHERE id=$1', [userId]);
  if (!rows[0].password_hash) throw new AppError('This account uses Google sign-in', 400);
  const isMatch = await bcrypt.compare(currentPassword, rows[0].password_hash);
  if (!isMatch) throw new AppError('Current password is incorrect', 401);
  const passwordHash = await bcrypt.hash(newPassword, 12);
  await db.query('UPDATE users SET password_hash=$1 WHERE id=$2', [passwordHash, userId]);
  await db.query('DELETE FROM refresh_tokens WHERE user_id=$1', [userId]);
  return { message: 'Password changed successfully. Please log in again.' };
};

// -- Google OAuth ------------------------------------------------------------
const googleAuth = async ({ token, role }) => {
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: token, audience: env.GOOGLE_CLIENT_ID });
    payload = ticket.getPayload();
  } catch { throw new AppError('Invalid Google token', 401); }

  const { sub: googleId, email, name, picture } = payload;
  let user;
  const existing = await db.query('SELECT * FROM users WHERE google_id=$1 OR email=$2', [googleId, email]);

  if (existing.rows.length > 0) {
    user = existing.rows[0];
    if (!user.google_id) await db.query('UPDATE users SET google_id=$1 WHERE id=$2', [googleId, user.id]);
  } else {
    const username = email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '') + Math.floor(Math.random() * 900 + 100);
    const userId = uuidv4();
    await db.query(
      `INSERT INTO users (id,email,username,full_name,role,google_id,avatar_url,is_email_verified)
       VALUES ($1,$2,$3,$4,$5,$6,$7,true)`,
      [userId, email, username, name, role, googleId, picture]
    );
    const { rows } = await db.query(
      `SELECT id,email,username,full_name,role,is_verified,is_email_verified,is_onboarded,avatar_url FROM users WHERE id=$1`,
      [userId]
    );
    user = rows[0];
    await createRoleProfile(user.id, role);
  }

  const tokens = generateTokens(user.id);
  await saveRefreshToken(user.id, tokens.refreshToken);
  return { user, ...tokens };
};

// -- Refresh -----------------------------------------------------------------
const refresh = async ({ refreshToken }) => {
  let decoded;
  try { decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET); }
  catch { throw new AppError('Invalid refresh token', 401); }

  const { rows } = await db.query(
    'SELECT * FROM refresh_tokens WHERE token=$1 AND user_id=$2 AND expires_at>CURRENT_TIMESTAMP',
    [refreshToken, decoded.userId]
  );
  if (rows.length === 0) throw new AppError('Refresh token expired or revoked', 401);
  await db.query('DELETE FROM refresh_tokens WHERE token=$1', [refreshToken]);

  const tokens = generateTokens(decoded.userId);
  await saveRefreshToken(decoded.userId, tokens.refreshToken);
  return tokens;
};

// -- Logout -----------------------------------------------------------------
const logout = async (userId, refreshToken) => {
  if (refreshToken) await db.query('DELETE FROM refresh_tokens WHERE token=$1 AND user_id=$2', [refreshToken, userId]);
  else await db.query('DELETE FROM refresh_tokens WHERE user_id=$1', [userId]);
  return { message: 'Logged out successfully' };
};

module.exports = { register, login, verifyOtp, resendOtp, forgotPassword, resetPassword, changePassword, googleAuth, refresh, logout };
