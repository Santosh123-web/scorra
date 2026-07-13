const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { OAuth2Client } = require('google-auth-library');
const nodemailer = require('nodemailer');
const db = require('../../config/database');
const env = require('../../config/env');
const { AppError } = require('../../middleware/errorHandler.middleware');
const { v4: uuidv4 } = require('uuid');

const googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);

// ── Email Transporter ─────────────────────────────────────────
let transporter;
if (env.SMTP_USER && env.SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST, port: env.SMTP_PORT, secure: false,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  });
}

const emailTemplate = (title, body) => `
<div style="font-family:'Segoe UI',sans-serif;max-width:520px;margin:0 auto;background:#0f172a;color:#f8fafc;border-radius:16px;overflow:hidden">
  <div style="background:linear-gradient(135deg,#3b82f6,#6366f1);padding:32px;text-align:center">
    <h1 style="margin:0;font-size:28px;letter-spacing:-1px">SCORRA</h1>
    <p style="margin:6px 0 0;opacity:0.8;font-size:13px">Pro Social for Athletes</p>
  </div>
  <div style="padding:32px">
    <h2 style="color:#f8fafc;margin:0 0 16px">${title}</h2>
    ${body}
  </div>
  <div style="padding:16px 32px;border-top:1px solid #334155;font-size:12px;color:#64748b;text-align:center">
    Privacy Policy · Support · scorra.app
  </div>
</div>`;

const sendOtpEmail = async (email, otp, subject = 'Email Verification') => {
  if (!transporter) { console.log(`[DEV] OTP for ${email}: ${otp}`); return; }
  await transporter.sendMail({
    from: `"Scorra" <${env.SMTP_USER}>`, to: email, subject: `Scorra - ${subject}`,
    html: emailTemplate(subject, `
      <p style="color:#94a3b8;margin-bottom:24px">Your verification code is valid for 10 minutes.</p>
      <div style="background:#1e293b;border:1px solid #334155;border-radius:12px;padding:24px;text-align:center;letter-spacing:12px;font-size:36px;font-weight:700;color:#3b82f6">${otp}</div>
      <p style="color:#64748b;font-size:12px;margin-top:16px">If you didn't request this, please ignore this email.</p>
    `),
  });
};

const generateTokens = (userId) => {
  const accessToken = jwt.sign({ userId }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRE });
  const refreshToken = jwt.sign({ userId }, env.JWT_REFRESH_SECRET, { expiresIn: env.JWT_REFRESH_EXPIRE });
  return { accessToken, refreshToken };
};

const generateOtp = () => crypto.randomInt(100000, 999999).toString();

const createRoleProfile = async (userId, role) => {
  const profileTable = { athlete: 'athlete_profiles', coach: 'coach_profiles', sponsor: 'sponsor_profiles' };
  if (profileTable[role]) {
    await db.query(`INSERT INTO ${profileTable[role]} (id, user_id) VALUES ($1, $2)`, [uuidv4(), userId]);
  }
};

const saveRefreshToken = (userId, token) =>
  db.query('INSERT INTO refresh_tokens (id, user_id, token, expires_at) VALUES ($1, $2, $3, $4)',
    [uuidv4(), userId, token, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)]);

// ── Register ──────────────────────────────────────────────────
const register = async ({ email, password, username, full_name, role, phone, date_of_birth, sport_category }) => {
  console.log('Registering user:', email);
  const existing = await db.query('SELECT id FROM users WHERE email=$1 OR username=$2', [email, username]);
  if (existing.rows.length > 0) throw new AppError('Email or username already exists', 400);

  const passwordHash = await bcrypt.hash(password, 12);
  const otp = generateOtp();
  const otpExpires = new Date(Date.now() + 10 * 60 * 1000);
  const userId = uuidv4();

  console.log('Inserting into users, id:', userId);
  await db.query(
    `INSERT INTO users (id, email, password_hash, username, full_name, role, phone, date_of_birth, otp_code, otp_expires_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [userId, email, passwordHash, username, full_name, role, phone || null, date_of_birth || null, otp, otpExpires]
  );

  const { rows } = await db.query(
    `SELECT id, email, username, full_name, role, is_verified, is_email_verified, is_onboarded, avatar_url, created_at 
     FROM users WHERE id = $1`,
    [userId]
  );

  const user = rows[0];
  console.log('Creating role profile for:', user.id);
  await createRoleProfile(user.id, role);
  if (sport_category && role === 'athlete') {
    await db.query('UPDATE athlete_profiles SET sport_category=$1 WHERE user_id=$2', [sport_category, user.id]);
  }
  await sendOtpEmail(email, otp, 'Email Verification');

  const tokens = generateTokens(user.id);
  await saveRefreshToken(user.id, tokens.refreshToken);
  return { user, ...tokens };
};

// ── Login ─────────────────────────────────────────────────────
const login = async ({ email, password }) => {
  const { rows } = await db.query(
    'SELECT id,email,username,full_name,role,password_hash,is_verified,is_email_verified,is_onboarded,avatar_url FROM users WHERE email=$1',
    [email]
  );
  if (rows.length === 0) throw new AppError('Invalid email or password', 401);
  const user = rows[0];
  if (!user.password_hash) throw new AppError('This account uses Google sign-in', 401);
  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) throw new AppError('Invalid email or password', 401);

  const tokens = generateTokens(user.id);
  await saveRefreshToken(user.id, tokens.refreshToken);
  delete user.password_hash;
  return { user, ...tokens };
};

// ── Verify OTP ────────────────────────────────────────────────
const verifyOtp = async ({ email, otp }) => {
  const { rows } = await db.query('SELECT id,otp_code,otp_expires_at FROM users WHERE email=$1', [email]);
  if (rows.length === 0) throw new AppError('User not found', 404);
  const user = rows[0];
  if (user.otp_code !== otp) throw new AppError('Invalid OTP', 400);
  if (new Date() > new Date(user.otp_expires_at)) throw new AppError('OTP expired', 400);
  await db.query('UPDATE users SET is_email_verified=true, otp_code=NULL, otp_expires_at=NULL WHERE id=$1', [user.id]);
  return { message: 'Email verified successfully' };
};

// ── Resend OTP ────────────────────────────────────────────────
const resendOtp = async (email) => {
  const otp = generateOtp();
  const otpExpires = new Date(Date.now() + 10 * 60 * 1000);
  const { rowCount } = await db.query('UPDATE users SET otp_code=$1, otp_expires_at=$2 WHERE email=$3', [otp, otpExpires, email]);
  if (rowCount === 0) throw new AppError('User not found', 404);
  await sendOtpEmail(email, otp, 'Email Verification');
  return { message: 'OTP resent successfully' };
};

// ── Forgot Password ───────────────────────────────────────────
const forgotPassword = async (email) => {
  const { rows } = await db.query('SELECT id,email FROM users WHERE email=$1', [email]);
  if (rows.length === 0) throw new AppError('No account found with that email', 404);
  const otp = generateOtp();
  const otpExpires = new Date(Date.now() + 15 * 60 * 1000);
  await db.query('UPDATE users SET otp_code=$1, otp_expires_at=$2 WHERE email=$3', [otp, otpExpires, email]);
  await sendOtpEmail(email, otp, 'Password Reset');
  return { message: 'Password reset OTP sent to your email' };
};

// ── Reset Password ────────────────────────────────────────────
const resetPassword = async ({ email, otp, newPassword }) => {
  const { rows } = await db.query('SELECT id,otp_code,otp_expires_at FROM users WHERE email=$1', [email]);
  if (rows.length === 0) throw new AppError('User not found', 404);
  const user = rows[0];
  if (user.otp_code !== otp) throw new AppError('Invalid OTP', 400);
  if (new Date() > new Date(user.otp_expires_at)) throw new AppError('OTP expired', 400);
  const passwordHash = await bcrypt.hash(newPassword, 12);
  await db.query('UPDATE users SET password_hash=$1, otp_code=NULL, otp_expires_at=NULL WHERE id=$2', [passwordHash, user.id]);
  await db.query('DELETE FROM refresh_tokens WHERE user_id=$1', [user.id]);
  return { message: 'Password reset successfully. Please log in with your new password.' };
};

// ── Change Password (authenticated) ──────────────────────────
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

// ── Google OAuth ──────────────────────────────────────────────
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
    const username = email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '') + crypto.randomInt(100, 999);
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

// ── Refresh ───────────────────────────────────────────────────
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

// ── Logout ────────────────────────────────────────────────────
const logout = async (userId, refreshToken) => {
  if (refreshToken) await db.query('DELETE FROM refresh_tokens WHERE token=$1 AND user_id=$2', [refreshToken, userId]);
  else await db.query('DELETE FROM refresh_tokens WHERE user_id=$1', [userId]);
  return { message: 'Logged out successfully' };
};

module.exports = { register, login, verifyOtp, resendOtp, forgotPassword, resetPassword, changePassword, googleAuth, refresh, logout };
