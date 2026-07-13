const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const env = require('../../config/env');

// Detect placeholder / unconfigured SMTP credentials
const isPlaceholder = (val) =>
  !val || val.includes('your-') || val === 'changeme' || val.includes('@example');

// Mail transporter — only created if real credentials are provided
const transporter = (!isPlaceholder(env.SMTP_USER) && !isPlaceholder(env.SMTP_PASS))
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: false,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    })
  : null;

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
  // Always log OTP to console in development for easy testing
  if (env.isDev()) {
    console.log(`\n========================================`);
    console.log(`  📧 OTP for ${email}: ${otp}`);
    console.log(`========================================\n`);
  }

  if (!transporter) {
    if (!env.isDev()) {
      console.warn(`[SMTP] Not configured — email not sent to ${email}.`);
      console.warn(`[SMTP] Set valid SMTP_USER and SMTP_PASS in .env to enable email delivery.`);
    }
    return;
  }

  try {
    await transporter.sendMail({
      from: `"Scorra" <${env.SMTP_USER}>`,
      to: email,
      subject: `Scorra - ${subject}`,
      html: emailTemplate(subject, `
        <p style="color:#94a3b8;margin-bottom:24px">Your verification code is valid for 5 minutes.</p>
        <div style="background:#1e293b;border:1px solid #334155;border-radius:12px;padding:24px;text-align:center;letter-spacing:12px;font-size:36px;font-weight:700;color:#3b82f6">${otp}</div>
        <p style="color:#64748b;font-size:12px;margin-top:16px">If you didn't request this, please ignore this email.</p>
      `),
    });
    console.log(`[SMTP] Email sent successfully to ${email}`);
  } catch (err) {
    console.error(`[SMTP] Failed to send email to ${email}:`, err.message);
    // Don't throw — allow registration/login to continue even if email fails
  }
};

// In development mode, use a fixed OTP (123456) for easy testing without real SMTP
// In production, generate a cryptographically random 6-digit code
const generateOtp = () => {
  if (env.isDev()) {
    return '123456';
  }
  return crypto.randomInt(100000, 999999).toString();
};
const hashOtp = (otp) => bcrypt.hash(otp, 10);
const verifyOtpHash = (otp, hash) => bcrypt.compare(otp, hash || '');

module.exports = { sendOtpEmail, generateOtp, hashOtp, verifyOtpHash };
