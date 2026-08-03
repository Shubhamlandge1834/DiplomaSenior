import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns';

dns.setDefaultResultOrder('ipv4first');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load dotenv from both the current working directory and the script directory for absolute robustness
dotenv.config();
dotenv.config({ path: path.join(__dirname, '.env') });

import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { getDb, getSetting, setSetting } from './db.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import validator from 'validator';
import nodemailer from 'nodemailer';

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.SERVER_PORT || 4002;
const JWT_SECRET = process.env.JWT_SECRET || 'diploma_senior_secret_key_2026_fallback_secure';
const COOKIE_NAME = 'auth_token';
const NODE_ENV = process.env.NODE_ENV || 'development';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp-relay.brevo.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true', // true for 465, false for 587
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || ''
  },
  tls: {
    rejectUnauthorized: false
  }
});

// Helper to send real emails with elegant HTML templates
async function sendMail({ to, subject, html, text, replyTo }) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`\n======================================================`);
    console.log(`[MOCK SMTP FALLBACK] No SMTP credentials provided in .env`);
    console.log(`To:      ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Body:    ${text}`);
    if (replyTo) console.log(`Reply-To: ${replyTo}`);
    console.log(`======================================================\n`);
    return;
  }

  try {
    await transporter.sendMail({
      from: `"DiplomaSenior Support" <${process.env.SMTP_FROM || process.env.EMAIL_FROM || process.env.SMTP_USER}>`,
      to,
      subject,
      text,
      html,
      replyTo
    });
    console.log(`[SMTP SUCCESS] Sent email to ${to} | Subject: "${subject}"`);
  } catch (error) {
    console.error(`[SMTP ERROR] Failed to send email to ${to}:`, error.message);
    console.log(`[SMTP FALLBACK LOG] To: ${to} | Subject: ${subject} | Body: ${text}`);
  }
}

// Cloudflare Turnstile Verification Helper
async function verifyTurnstileToken(token, ip) {
  const secretKey = process.env.TURNSTILE_SECRET_KEY;
  if (!secretKey) {
    console.warn('[TURNSTILE WARNING] TURNSTILE_SECRET_KEY is missing. Bypassing Turnstile check.');
    return true;
  }

  if (!token) {
    console.warn('[TURNSTILE REJECTED] Turnstile token missing.');
    return false;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000); // 6s timeout for slow mobile networks

    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        secret: secretKey,
        response: token,
        remoteip: ip
      })
    });

    clearTimeout(timeoutId);
    const data = await response.json();
    if (data.success) {
      return true;
    }
    console.warn('[TURNSTILE REJECTED] Siteverify returned false:', data['error-codes']);
    return false;
  } catch (error) {
    console.error('[TURNSTILE REJECTED] Turnstile verification failed or timed out:', error.message);
    return false;
  }
}

app.get('/api/auth/turnstile-config', (req, res) => {
  res.json({ siteKey: process.env.TURNSTILE_SITE_KEY || '' });
});

// In-memory store for forgot password rate limiting
const forgotPasswordAttempts = new Map();

// Periodically clean up expired rate limiting entries to prevent memory leaks
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of forgotPasswordAttempts.entries()) {
    const activeAttempts = record.attempts.filter(t => now - t < 2 * 60 * 1000);
    if (record.lockoutUntil <= now && activeAttempts.length === 0) {
      forgotPasswordAttempts.delete(key);
    } else {
      record.attempts = activeAttempts;
    }
  }
}, 60 * 60 * 1000); // run every hour

function checkForgotPasswordRateLimit(email, ip) {
  const now = Date.now();
  const emailKey = `email:${email}`;
  const ipKey = `ip:${ip}`;

  const emailRecord = forgotPasswordAttempts.get(emailKey);
  const ipRecord = forgotPasswordAttempts.get(ipKey);

  if (emailRecord && emailRecord.lockoutUntil > now) {
    const minutesLeft = Math.ceil((emailRecord.lockoutUntil - now) / (60 * 1000));
    return { limited: true, reason: `Too many password reset requests for this email. Please try again after ${minutesLeft} minutes.` };
  }

  if (ipRecord && ipRecord.lockoutUntil > now) {
    const minutesLeft = Math.ceil((ipRecord.lockoutUntil - now) / (60 * 1000));
    return { limited: true, reason: `Too many requests from this device. Please try again after ${minutesLeft} minutes.` };
  }

  return { limited: false };
}

function recordForgotPasswordAttempt(email, ip) {
  const now = Date.now();
  const emailKey = `email:${email}`;
  const ipKey = `ip:${ip}`;

  const recordAttempt = (key) => {
    let record = forgotPasswordAttempts.get(key);
    if (!record || record.lockoutUntil <= now) {
      record = { attempts: [], lockoutUntil: 0 };
    }

    // Keep only attempts in the last 2 minutes
    record.attempts = record.attempts.filter(t => now - t < 2 * 60 * 1000);
    record.attempts.push(now);

    // If 3 or more attempts within 2 minutes, lock out for 30 minutes
    if (record.attempts.length >= 3) {
      record.lockoutUntil = now + 30 * 60 * 1000;
    }

    forgotPasswordAttempts.set(key, record);
  };

  recordAttempt(emailKey);
  recordAttempt(ipKey);
}

// Security: Validate required environment variables
if (NODE_ENV === 'production') {
  if (!process.env.JWT_SECRET) {
    console.warn('[SECURITY WARNING] JWT_SECRET is not explicitly defined in .env. Using generated secret.');
  }
}

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_1234567890',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'test_secret_1234567890'
});

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      scriptSrc: ["'self'", "https://checkout.razorpay.com"],
      connectSrc: ["'self'", "https://api.razorpay.com"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  crossOriginEmbedderPolicy: false
}));

// Trust reverse proxy (Nginx, AWS ALB, Cloudflare) to accurately capture real client IP
app.set('trust proxy', 1);

// Client IP extractor helper
const getClientIp = (req) => {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.ip || req.socket.remoteAddress || '127.0.0.1';
};

// General API rate limiting (1500 requests per 15 mins per IP)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1500,
  message: { error: 'Too many requests from your IP. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: getClientIp,
  validate: false
});

// Auth endpoints rate limiting (30 login/register attempts per 15 mins per IP)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { error: 'Too many authentication attempts. Please wait 15 minutes before trying again.' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: getClientIp,
  validate: false
});

// OTP / Forgot Password rate limiting (5 attempts per 15 mins per IP)
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { error: 'Too many verification requests. Please wait 15 minutes before requesting another code.' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: getClientIp,
  validate: false
});

app.use(limiter);

// CORS configuration
const allowedOrigins = NODE_ENV === 'production'
  ? [process.env.FRONTEND_URL, 'https://diplomasenior.com', 'https://www.diplomasenior.com']
  : ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:4173'];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, etc.)
    if (!origin) return callback(null, true);

    const lowerOrigin = origin.toLowerCase();
    const isAllowed = allowedOrigins.includes(origin) ||
      lowerOrigin.includes('localhost') ||
      lowerOrigin.includes('diplomasenior');

    if (isAllowed) {
      callback(null, true);
    } else {
      console.error('[CORS BLOCKED] Rejected Origin:', origin);
      callback(new Error(`Not allowed by CORS: ${origin}`));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Database module is imported from ./db.js

// Input validation functions
function validateEmail(email) {
  return validator.isEmail(email) && validator.isLength(email, { max: 255 });
}

function validatePassword(password) {
  return validator.isLength(password, { min: 8, max: 128 }) &&
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/.test(password);
}

function isDummyMobile(mobile) {
  const digits = mobile.replace(/\D/g, '');
  let localDigits = digits;
  if (digits.length === 12 && digits.startsWith('91')) {
    localDigits = digits.substring(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    localDigits = digits.substring(1);
  }

  if (localDigits.length !== 10) return true;
  if (!/^[6-9]/.test(localDigits)) return true;
  if (/^(.)\1+$/.test(localDigits)) return true;

  const sequentialPattern = "0123456789876543210";
  if (sequentialPattern.includes(localDigits)) return true;

  const commonDummies = ['1234567890', '0987654321', '9876543210', '1234512345', '9876598765'];
  if (commonDummies.includes(localDigits)) return true;

  return false;
}

function validateMobile(mobile) {
  if (!mobile || typeof mobile !== 'string') return false;
  const clean = mobile.replace(/\D/g, '');
  if (isDummyMobile(mobile)) return false;
  return validator.isMobilePhone(mobile, 'en-IN') && validator.isLength(clean, { min: 10, max: 15 });
}

function sanitizeInput(input) {
  if (typeof input !== 'string') return input;
  return input.trim();
}

function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: '7d',
    issuer: 'diploma-cutoff-api',
    audience: 'diploma-cutoff-frontend'
  });
}

async function authMiddleware(req, res, next) {
  const token = req.cookies[COOKIE_NAME] || (req.headers.authorization || '').replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET, {
      issuer: 'diploma-cutoff-api',
      audience: 'diploma-cutoff-frontend'
    });

    // Additional security checks
    if (!decoded.id || !decoded.email || !decoded.sessionId) {
      return res.status(401).json({ error: 'Invalid token payload' });
    }

    const db = await getDb();
    const userRow = await db.get('SELECT session_id FROM users WHERE id = ?', decoded.id);
    if (!userRow || userRow.session_id !== decoded.sessionId) {
      return res.status(401).json({ error: 'Multiple login detected', code: 'SESSION_EXPIRED' });
    }

    req.user = decoded;
    next();
  } catch (error) {
    console.error('JWT verification error:', error.message);
    return res.status(401).json({ error: 'Invalid token' });
  }
}

function adminMiddleware(req, res, next) {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ error: 'Admin access required' });
  }
}

// Coin management functions
async function addCoins(userId, amount, type, description, db) {
  // Get or create user coin record
  let coinRecord = await db.get('SELECT * FROM user_coins WHERE user_id = ?', userId);
  if (!coinRecord) {
    await db.run('INSERT INTO user_coins (user_id, coins) VALUES (?, ?)', [userId, 0]);
    coinRecord = { user_id: userId, coins: 0 };
  }

  const newBalance = coinRecord.coins + amount;
  await db.run('UPDATE user_coins SET coins = ?, updated_at = datetime("now") WHERE user_id = ?', [newBalance, userId]);

  // Record transaction
  await db.run('INSERT INTO coin_transactions (user_id, amount, type, description) VALUES (?, ?, ?, ?)',
    [userId, amount, type, description]);

  return newBalance;
}

async function deductCoins(userId, amount, type, description, db) {
  const coinRecord = await db.get('SELECT * FROM user_coins WHERE user_id = ?', userId);
  if (!coinRecord || coinRecord.coins < amount) {
    throw new Error('Insufficient coins');
  }

  const newBalance = coinRecord.coins - amount;
  await db.run('UPDATE user_coins SET coins = ?, updated_at = datetime("now") WHERE user_id = ?', [newBalance, userId]);

  // Record transaction (negative amount for deduction)
  await db.run('INSERT INTO coin_transactions (user_id, amount, type, description) VALUES (?, ?, ?, ?)',
    [userId, -amount, type, description]);

  return newBalance;
}


app.get('/api/health', (req, res) => res.json({ ok: true }));

app.get('/api/auth/turnstile-config', (req, res) => {
  res.json({ siteKey: process.env.TURNSTILE_SITE_KEY || '0x4AAAAAADs5cR1eMaxQwFsF' });
});

// Support Contact Form API
app.post('/api/contact', otpLimiter, async (req, res) => {
  try {
    const { name, email, subject, message, turnstileToken } = req.body;

    const isHuman = await verifyTurnstileToken(turnstileToken, req.ip);
    if (!isHuman) {
      return res.status(400).json({ error: 'Security verification failed. Please solve the captcha.' });
    }

    if (!name || !email || !subject || !message) {
      return res.status(400).json({ error: 'All fields are required.' });
    }

    const sanitizedName = sanitizeInput(name);
    const sanitizedEmail = sanitizeInput(email).toLowerCase();
    const sanitizedSubject = sanitizeInput(subject);
    const sanitizedMessage = sanitizeInput(message);

    if (!validateEmail(sanitizedEmail)) {
      return res.status(400).json({ error: 'Invalid email address format.' });
    }

    const emailSubject = `📩 [Support Contact Form] ${sanitizedSubject}`;
    const text = `Support Request Received from Contact Form:
Name: ${sanitizedName}
Email: ${sanitizedEmail}
Subject: ${sanitizedSubject}

Message:
${sanitizedMessage}`;

    const html = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
        <div style="background: linear-gradient(135deg, #2563eb, #7c3aed); padding: 20px; text-align: center; border-radius: 8px 8px 0 0; color: white;">
          <h1 style="margin: 0; font-size: 24px; font-weight: bold; letter-spacing: 0.5px;">DiplomaSenior Support</h1>
          <p style="margin: 5px 0 0; font-size: 14px; opacity: 0.9;">New Support Contact Request Received</p>
        </div>
        <div style="padding: 24px; background-color: #ffffff; color: #333333; line-height: 1.6;">
          <h3 style="margin-top: 0; color: #111827; border-bottom: 1px solid #eeeeee; padding-bottom: 8px;">Sender Information</h3>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px;">
            <tr>
              <td style="padding: 6px 0; font-weight: bold; color: #666666; width: 100px;">Name:</td>
              <td style="padding: 6px 0; color: #111827;">${sanitizedName}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; font-weight: bold; color: #666666;">Email:</td>
              <td style="padding: 6px 0; color: #111827;"><a href="mailto:${sanitizedEmail}" style="color: #2563eb; text-decoration: none;">${sanitizedEmail}</a></td>
            </tr>
            <tr>
              <td style="padding: 6px 0; font-weight: bold; color: #666666;">Subject:</td>
              <td style="padding: 6px 0; color: #111827;">${sanitizedSubject}</td>
            </tr>
          </table>

          <h3 style="color: #111827; border-bottom: 1px solid #eeeeee; padding-bottom: 8px;">Message Content</h3>
          <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; font-size: 14px; color: #374151; white-space: pre-wrap;">${sanitizedMessage}</div>
          
          <hr style="border: 0; border-top: 1px solid #eeeeee; margin: 24px 0;" />
          <p style="font-size: 11px; color: #888888; text-align: center; margin-bottom: 0;">This email was automatically generated by the DiplomaSenior Contact Form system.</p>
        </div>
      </div>
    `;

    await sendMail({
      to: 'info.diplomasenior@gmail.com',
      subject: emailSubject,
      text,
      html,
      replyTo: sanitizedEmail
    });

    res.json({ ok: true, message: 'Message sent successfully.' });
  } catch (error) {
    console.error('Contact form submission error:', error);
    res.status(500).json({ error: 'Failed to send message. Please try again later.' });
  }
});

// Endpoint to generate and send OTP via mail (Mocked to Console + returned in response for easy testing)
app.post('/api/auth/register-send-otp', authLimiter, async (req, res) => {
  try {
    const { email, turnstileToken } = req.body;

    const isHuman = await verifyTurnstileToken(turnstileToken, req.ip);
    if (!isHuman) {
      return res.status(400).json({ error: 'Security verification failed. Please solve the captcha.' });
    }

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }
    const sanitizedEmail = sanitizeInput(email).toLowerCase();
    if (!validateEmail(sanitizedEmail)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    const db = await getDb();
    const existingUser = await db.get('SELECT id FROM users WHERE email = ?', sanitizedEmail);
    if (existingUser) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Generate random 6-digit numeric OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes expiry

    await db.run(
      'INSERT OR REPLACE INTO email_otps (email, otp, expires_at) VALUES (?, ?, ?)',
      [sanitizedEmail, otp, expiresAt]
    );

    // Send real email using configured transporter
    const subject = '🔒 Your Registration OTP Code - DiplomaSenior';
    const text = `Your 6-digit verification code is: ${otp}. This code is valid for 10 minutes.`;
    const html = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; rounded-corners: 8px;">
        <div style="background: linear-gradient(135deg, #2563eb, #7c3aed); padding: 20px; text-align: center; border-radius: 8px 8px 0 0; color: white;">
          <h1 style="margin: 0; font-size: 24px; font-weight: bold; letter-spacing: 0.5px;">DiplomaSenior</h1>
          <p style="margin: 5px 0 0; font-size: 14px; opacity: 0.9;">Secure Identity Verification</p>
        </div>
        <div style="padding: 24px; background-color: #ffffff; color: #333333; line-height: 1.6;">
          <p style="font-size: 16px; margin-top: 0;">Welcome to DiplomaSenior!</p>
          <p style="font-size: 14px; color: #666666;">To complete your account registration, please enter the following single-use verification code:</p>
          <div style="margin: 24px 0; text-align: center;">
            <span style="display: inline-block; font-size: 32px; font-weight: bold; color: #2563eb; letter-spacing: 5px; padding: 12px 24px; background-color: #f0f4ff; border-radius: 8px; border: 1px dashed #2563eb; font-family: monospace;">${otp}</span>
          </div>
          <p style="font-size: 12px; color: #ef4444; font-weight: bold; margin-bottom: 24px;">⚠️ This code is valid for 10 minutes. Do not share this OTP with anyone.</p>
          <hr style="border: 0; border-top: 1px solid #eeeeee; margin: 20px 0;" />
          <p style="font-size: 11px; color: #888888; text-align: center; margin-bottom: 0;">If you did not request this code, please ignore this email.</p>
        </div>
      </div>
    `;

    try {
      await sendMail({ to: sanitizedEmail, subject, text, html });
      res.json({ ok: true, message: 'OTP sent successfully to your email' });
    } catch (emailError) {
      console.warn('[SANDBOX] SMTP failed, using local fallback:', emailError.message);
      if (NODE_ENV !== 'production') {
        return res.json({ ok: true, message: 'OTP generated (sandbox mode)', otp });
      }
      throw emailError;
    }
  } catch (error) {
    console.error('Send registration OTP error:', error);
    res.status(500).json({ error: 'Failed to send verification code. Please try again later.' });
  }
});

app.post('/api/auth/register', authLimiter, async (req, res) => {
  try {
    const { email, password, fullName, mobile, referralCode, otp } = req.body;

    // Input validation
    if (!email || !password || !fullName || !mobile || !otp) {
      return res.status(400).json({ error: 'All fields including OTP are required' });
    }

    // Sanitize inputs
    const sanitizedEmail = sanitizeInput(email).toLowerCase();
    const sanitizedFullName = sanitizeInput(fullName);
    const sanitizedMobile = sanitizeInput(mobile);
    const sanitizedReferralCode = referralCode ? sanitizeInput(referralCode).toUpperCase() : null;

    // Validate inputs
    if (!validateEmail(sanitizedEmail)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({
        error: 'Password must be 8-128 characters with uppercase, lowercase, number, and special character'
      });
    }

    if (!validateMobile(sanitizedMobile)) {
      return res.status(400).json({ error: 'Invalid mobile number' });
    }

    if (sanitizedFullName.length < 2 || sanitizedFullName.length > 100) {
      return res.status(400).json({ error: 'Full name must be 2-100 characters' });
    }

    const db = await getDb();

    // Check duplicate email or mobile in a single consolidated query to minimize DB hits
    const existingUser = await db.get('SELECT id, email, mobile FROM users WHERE email = ? OR mobile = ?', [sanitizedEmail, sanitizedMobile]);
    if (existingUser) {
      if (existingUser.email === sanitizedEmail) {
        return res.status(409).json({ error: 'Email already registered' });
      } else {
        return res.status(409).json({ error: 'Mobile number already registered' });
      }
    }

    // Validate OTP
    const otpRecord = await db.get(
      'SELECT otp, expires_at FROM email_otps WHERE email = ?',
      sanitizedEmail
    );

    if (!otpRecord) {
      return res.status(400).json({ error: 'Please request an OTP first' });
    }

    if (otpRecord.otp !== String(otp).trim() || Date.now() > otpRecord.expires_at) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    // Delete OTP record after successful consumption
    await db.run('DELETE FROM email_otps WHERE email = ?', sanitizedEmail);

    const passwordHash = await bcrypt.hash(password, 12);

    let referredById = null;
    if (sanitizedReferralCode) {
      const refRow = await db.get('SELECT id FROM users WHERE referral_code = ?', sanitizedReferralCode);
      if (refRow) referredById = refRow.id;
    }

    // Pre-generate unique referral code to save database write query
    const last6 = String(sanitizedMobile.replace(/\D/g, '')).slice(-6).toUpperCase();
    let generatedReferralCode = last6;
    const codeConflict = await db.get('SELECT id FROM users WHERE referral_code = ?', generatedReferralCode);
    if (codeConflict) {
      generatedReferralCode = `${last6}${Math.floor(1000 + Math.random() * 9000)}`;
    }

    const result = await db.run(
      'INSERT INTO users (email, password_hash, full_name, mobile, referral_code, referred_by) VALUES (?, ?, ?, ?, ?, ?)',
      [sanitizedEmail, passwordHash, sanitizedFullName, sanitizedMobile, generatedReferralCode, referredById]
    );

    // Award referral coins immediately upon successful registration
    if (referredById) {
      try {
        // Capped at 2 referrals max
        const referralCount = await db.get('SELECT COUNT(*) as count FROM referral_rewards WHERE referrer_id = ?', referredById);

        if (referralCount.count < 2) {
          // Record referral reward in DB (reward_points = 25 coins)
          await db.run('INSERT OR IGNORE INTO referral_rewards (referrer_id, referred_user_id, reward_points) VALUES (?, ?, ?)', [referredById, result.lastID, 25]);

          // Give 5 coins to the referred user (Welcome bonus)
          await addCoins(result.lastID, 5, 'referral_bonus', 'Welcome bonus for being referred', db);

          // Give 25 coins to the referrer
          await addCoins(referredById, 25, 'referral_reward', 'Reward for referring a new user', db);
        } else {
          // Still give coins to referred user even if referrer limit reached
          await addCoins(result.lastID, 5, 'referral_bonus', 'Welcome bonus for being referred', db);
        }
      } catch (error) {
        console.error('Referral coin error:', error);
      }
    }

    const sessionId = crypto.randomUUID();
    await db.run('UPDATE users SET session_id = ? WHERE id = ?', [sessionId, result.lastID]);

    const user = {
      id: result.lastID,
      email: sanitizedEmail,
      fullName: sanitizedFullName,
      mobile: sanitizedMobile,
      role: 'user',
      sessionId: sessionId
    };

    const token = signToken(user);

    // Secure cookie settings
    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/'
    });

    res.json({ user, token });
  } catch (error) {
    console.error('Registration error:', error);
    if (String(error.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/auth/login', authLimiter, async (req, res) => {
  try {
    const { email, password, turnstileToken } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Sanitize and validate email
    const sanitizedEmail = sanitizeInput(email).trim().toLowerCase();
    if (!validateEmail(sanitizedEmail)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    const db = await getDb();
    const row = await db.get(
      'SELECT id, email, password_hash, full_name, mobile, role FROM users WHERE email = ?',
      sanitizedEmail
    );

    if (!row) {
      console.warn(`[LOGIN ATTEMPT FAILED] User email not found: "${sanitizedEmail}"`);
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const valid = await bcrypt.compare(password, row.password_hash);
    if (!valid) {
      console.warn(`[LOGIN ATTEMPT FAILED] Incorrect password for email: "${sanitizedEmail}"`);
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Check if the user is admin -> Enforce OTP verification
    if (row.role === 'admin') {
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes expiry

      await db.run(
        'INSERT OR REPLACE INTO email_otps (email, otp, expires_at) VALUES (?, ?, ?)',
        [row.email, otp, expiresAt]
      );

      const subject = '🔒 Admin Login Verification Code - DiplomaSenior';
      const text = `Your Admin verification code is: ${otp}. This code is valid for 5 minutes.`;
      const html = `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
          <div style="background: linear-gradient(135deg, #ef4444, #b91c1c); padding: 20px; text-align: center; border-radius: 8px 8px 0 0; color: white;">
            <h1 style="margin: 0; font-size: 24px; font-weight: bold; letter-spacing: 0.5px;">DiplomaSenior Admin</h1>
            <p style="margin: 5px 0 0; font-size: 14px; opacity: 0.9;">Secure Administrator Login</p>
          </div>
          <div style="padding: 24px; background-color: #ffffff; color: #333333; line-height: 1.6;">
            <p style="font-size: 16px; margin-top: 0;">An administrator login attempt was initiated.</p>
            <p style="font-size: 14px; color: #666666;">Please use the following verification code to complete your login:</p>
            <div style="margin: 24px 0; text-align: center;">
              <span style="display: inline-block; font-size: 32px; font-weight: bold; color: #dc2626; letter-spacing: 5px; padding: 12px 24px; background-color: #fef2f2; border-radius: 8px; border: 1px dashed #dc2626; font-family: monospace;">${otp}</span>
            </div>
            <p style="font-size: 12px; color: #ef4444; font-weight: bold; margin-bottom: 24px;">⚠️ This code is valid for 5 minutes. If you did not initiate this login, please change your password immediately.</p>
            <hr style="border: 0; border-top: 1px solid #eeeeee; margin: 20px 0;" />
            <p style="font-size: 11px; color: #888888; text-align: center; margin-bottom: 0;">DiplomaSenior Security Team</p>
          </div>
        </div>
      `;

      let sandboxOtp = null;
      try {
        await sendMail({ to: 'info.diplomasenior@gmail.com', subject, text, html });
      } catch (emailError) {
        console.warn('[SMTP WARNING] failed to send admin OTP:', emailError.message);
        if (NODE_ENV !== 'production') {
          sandboxOtp = otp;
        } else {
          return res.status(500).json({ error: 'Failed to deliver admin verification email. Please try again later.' });
        }
      }

      const tempToken = jwt.sign(
        { id: row.id, email: row.email, purpose: 'admin_otp' },
        JWT_SECRET,
        { expiresIn: '5m', issuer: 'diploma-cutoff-api', audience: 'diploma-cutoff-frontend' }
      );

      return res.json({ requiresOtp: true, tempToken, email: row.email, otp: sandboxOtp });
    }

    const sessionId = crypto.randomUUID();
    await db.run('UPDATE users SET session_id = ? WHERE id = ?', [sessionId, row.id]);

    const user = {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      mobile: row.mobile,
      role: row.role || 'user',
      sessionId: sessionId
    };

    const token = signToken(user);

    // Secure cookie settings
    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/'
    });

    res.json({ user, token });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Forgot Password Endpoint
app.post('/api/auth/forgot-password', otpLimiter, async (req, res) => {
  try {
    const { email, turnstileToken } = req.body;

    const isHuman = await verifyTurnstileToken(turnstileToken, req.ip);
    if (!isHuman) {
      return res.status(400).json({ error: 'Security captcha verification failed. Please complete the captcha challenge.' });
    }

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const sanitizedEmail = sanitizeInput(email).trim().toLowerCase();
    if (!validateEmail(sanitizedEmail)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    const db = await getDb();
    const user = await db.get('SELECT id, email, full_name FROM users WHERE email = ?', sanitizedEmail);

    if (user) {
      const resetToken = crypto.randomBytes(32).toString('hex');
      const expiresAt = Date.now() + 60 * 60 * 1000; // 1 hour

      await db.run('DELETE FROM password_resets WHERE email = ?', sanitizedEmail);
      await db.run(
        'INSERT INTO password_resets (email, token, expires_at) VALUES (?, ?, ?)',
        [sanitizedEmail, resetToken, expiresAt]
      );

      const resetUrl = `https://diplomasenior.com/reset-password?token=${resetToken}`;
      const subject = '🔑 Password Reset Request - DiplomaSenior';
      const text = `Reset your password by opening this link: ${resetUrl}`;
      const html = `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
          <div style="background: linear-gradient(135deg, #2563eb, #4f46e5); padding: 20px; text-align: center; border-radius: 8px 8px 0 0; color: white;">
            <h1 style="margin: 0; font-size: 24px; font-weight: bold; letter-spacing: 0.5px;">DiplomaSenior</h1>
            <p style="margin: 5px 0 0; font-size: 14px; opacity: 0.9;">Password Reset Request</p>
          </div>
          <div style="padding: 24px; background-color: #ffffff; color: #333333; line-height: 1.6;">
            <p style="font-size: 16px; margin-top: 0;">Hello ${user.full_name || 'Student'},</p>
            <p style="font-size: 14px; color: #666666;">We received a request to reset your password. Click the button below to set a new password:</p>
            <div style="margin: 24px 0; text-align: center;">
              <a href="${resetUrl}" style="display: inline-block; font-size: 16px; font-weight: bold; color: #ffffff; background-color: #2563eb; padding: 12px 28px; border-radius: 8px; text-decoration: none;">Reset Password</a>
            </div>
            <p style="font-size: 12px; color: #666666;">Or copy and paste this link into your browser: <br/><a href="${resetUrl}" style="color: #2563eb;">${resetUrl}</a></p>
            <p style="font-size: 12px; color: #ef4444; font-weight: bold; margin-top: 20px;">⚠️ This link expires in 1 hour. If you did not request this, please ignore this email.</p>
          </div>
        </div>
      `;

      try {
        await sendMail({ to: sanitizedEmail, subject, text, html });
      } catch (err) {
        console.error('Failed to send password reset email:', err);
      }
    }

    res.json({ ok: true, message: 'If an account exists with this email, a reset link has been sent.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Failed to process request. Please try again later.' });
  }
});

// Reset Password Endpoint
app.post('/api/auth/reset-password', authLimiter, async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Token and new password are required' });
    }

    if (!validatePassword(newPassword)) {
      return res.status(400).json({
        error: 'Password must be 8-128 characters with uppercase, lowercase, number, and special character'
      });
    }

    const db = await getDb();
    const record = await db.get('SELECT email, expires_at FROM password_resets WHERE token = ?', token);

    if (!record) {
      return res.status(400).json({ error: 'Invalid or expired password reset token' });
    }

    if (Date.now() > record.expires_at) {
      await db.run('DELETE FROM password_resets WHERE token = ?', token);
      return res.status(400).json({ error: 'Reset link has expired. Please request a new one.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await db.run('UPDATE users SET password_hash = ? WHERE email = ?', [passwordHash, record.email]);
    await db.run('DELETE FROM password_resets WHERE token = ?', token);

    res.json({ ok: true, message: 'Password reset successfully! You can now log in.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Failed to reset password. Please try again later.' });
  }
});

app.post('/api/auth/verify-admin-otp', authLimiter, async (req, res) => {
  try {
    const { tempToken, otp } = req.body;
    if (!tempToken || !otp) {
      return res.status(400).json({ error: 'Verification token and OTP are required' });
    }

    // Verify temp token
    let decoded;
    try {
      decoded = jwt.verify(tempToken, JWT_SECRET, {
        issuer: 'diploma-cutoff-api',
        audience: 'diploma-cutoff-frontend'
      });
    } catch (err) {
      return res.status(401).json({ error: 'Verification code expired or invalid session' });
    }

    if (decoded.purpose !== 'admin_otp') {
      return res.status(400).json({ error: 'Invalid token purpose' });
    }

    const db = await getDb();

    // Check OTP in database
    const otpRecord = await db.get(
      'SELECT otp, expires_at FROM email_otps WHERE email = ?',
      decoded.email
    );

    if (!otpRecord) {
      return res.status(400).json({ error: 'Please request a verification code first' });
    }

    if (otpRecord.otp !== String(otp).trim() || Date.now() > otpRecord.expires_at) {
      return res.status(400).json({ error: 'Invalid or expired verification code' });
    }

    // Delete OTP record after successful consumption
    await db.run('DELETE FROM email_otps WHERE email = ?', decoded.email);

    // Load full user details
    const row = await db.get(
      'SELECT id, email, full_name, mobile, role FROM users WHERE id = ?',
      decoded.id
    );

    if (!row || row.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const sessionId = crypto.randomUUID();
    await db.run('UPDATE users SET session_id = ? WHERE id = ?', [sessionId, row.id]);

    const user = {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      mobile: row.mobile,
      role: row.role || 'user',
      sessionId: sessionId
    };

    const token = signToken(user);

    // Secure cookie settings
    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/',
      domain: NODE_ENV === 'production' ? process.env.COOKIE_DOMAIN : undefined
    });

    res.json({ user });
  } catch (error) {
    console.error('Verify admin OTP error:', error);
    res.status(500).json({ error: 'Server error during OTP verification' });
  }
});

app.post('/api/auth/logout', async (req, res) => {
  try {
    const token = req.cookies[COOKIE_NAME] || (req.headers.authorization || '').replace('Bearer ', '');
    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET, {
          issuer: 'diploma-cutoff-api',
          audience: 'diploma-cutoff-frontend'
        });
        if (decoded && decoded.id) {
          const db = await getDb();
          await db.run('UPDATE users SET session_id = ? WHERE id = ?', [crypto.randomUUID(), decoded.id]);
        }
      } catch (e) {
        // Token may already be expired
      }
    }
  } catch (err) {
    console.error('Logout session invalidation error:', err);
  }

  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'strict',
    secure: NODE_ENV === 'production',
    path: '/',
    domain: NODE_ENV === 'production' ? process.env.COOKIE_DOMAIN : undefined
  });
  res.json({ ok: true });
});

app.get('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const row = await db.get('SELECT id, email, full_name, mobile, role FROM users WHERE id = ?', req.user.id);
    if (!row) {
      return res.status(401).json({ error: 'User not found' });
    }

    // Enforce validity expiration check dynamically
    const validityDateStr = await getSetting('premium_validity_date', getDefaultValidityDate(), db);
    const currentDateStr = getLocalDateString();
    if (currentDateStr > validityDateStr && row.role === 'premium') {
      await db.run("UPDATE users SET role = ? WHERE id = ?", ['user', row.id]);
      row.role = 'user';
    }

    const profile = await db.get('SELECT user_id FROM profiles WHERE user_id = ?', req.user.id);

    const payments = await db.all("SELECT id, plan_name, status, created_at FROM payments WHERE user_id = ? ORDER BY id DESC, created_at DESC", req.user.id);
    let planName = null;
    if (payments && payments.length > 0) {
      const completed = payments.filter(p => p.status === 'completed' || p.status === 'Success' || p.status === undefined || p.status === null);
      if (completed.length > 0) {
        completed.sort((a, b) => (new Date(b.created_at || 0) - new Date(a.created_at || 0)) || ((b.id || 0) - (a.id || 0)));
        planName = completed[0].plan_name || null;
      }
    }

    let membershipType = 'free';
    if (row.role === 'admin') {
      membershipType = 'gold';
    } else if (row.role === 'premium') {
      const pNorm = (planName || '').trim().toLowerCase();
      if (['gold', 'pro counseling', 'gold premium'].includes(pNorm)) {
        membershipType = 'gold';
      } else {
        membershipType = 'silver';
      }
    }

    const user = {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      mobile: row.mobile,
      role: row.role || 'user',
      isPremium: row.role === 'premium' || row.role === 'admin',
      isAdmin: row.role === 'admin',
      hasProfile: !!profile,
      membershipType
    };
    res.json({ user });
  } catch (error) {
    console.error('Error fetching user info:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Profile endpoints
app.get('/api/profile', authMiddleware, async (req, res) => {
  const db = await getDb();
  const profile = await db.get('SELECT * FROM profiles WHERE user_id = ?', req.user.id);
  res.json({ profile: profile || null });
});


app.post('/api/profile', authMiddleware, async (req, res) => {
  const {
    diplomaCollege, diplomaStatus, passingYear, dob,
    totalMarks, obtainedMarks, percentage, category, gender
  } = req.body;

  // Basic validation - Date of Birth and passing year are mandatory for everyone
  if (!diplomaCollege || !diplomaStatus || !dob || !passingYear || !category || !gender) {
    return res.status(400).json({ error: 'All mandatory fields (including Date of Birth & year) are required' });
  }

  // If Completed, require diploma marks info
  if (diplomaStatus === 'Completed') {
    if (!totalMarks || !obtainedMarks || !percentage) {
      return res.status(400).json({ error: 'Diploma marks are required for Completed status' });
    }
    // Verify percentage calculation
    const computed = Math.round((Number(obtainedMarks) / Number(totalMarks)) * 10000) / 100;
    if (Math.abs(computed - Number(percentage)) > 0.5) {
      return res.status(400).json({ error: 'Percentage does not match marks' });
    }
  }

  const db = await getDb();
  const existingProfile = await db.get('SELECT user_id FROM profiles WHERE user_id = ?', req.user.id);
  if (existingProfile) {
    return res.status(403).json({ error: 'Profile modifications are not permitted after onboarding' });
  }

  await db.run(
    `INSERT INTO profiles (
      user_id, diploma_college, diploma_status, passing_year, dob,
      total_marks, obtained_marks, percentage, category, gender, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id) DO UPDATE SET 
      diploma_college=excluded.diploma_college,
      diploma_status=excluded.diploma_status,
      passing_year=excluded.passing_year,
      dob=excluded.dob,
      total_marks=excluded.total_marks, 
      obtained_marks=excluded.obtained_marks, 
      percentage=excluded.percentage, 
      category=excluded.category, 
      gender=excluded.gender, 
      updated_at=datetime('now')`,
    [
      req.user.id,
      diplomaCollege,
      diplomaStatus,
      passingYear || null,
      dob,
      Number(totalMarks) || 0,
      Number(obtainedMarks) || 0,
      Number(percentage) || 0,
      category,
      gender
    ]
  );
  res.json({ ok: true });
});

// Referral: get my referral link and stats
const getReferralStatsHandler = async (req, res) => {
  try {
    const db = await getDb();
    const me = await db.get('SELECT referral_code FROM users WHERE id = ?', req.user.id);
    const counts = await db.get('SELECT COUNT(*) as referredCount, COALESCE(SUM(reward_points),0) as rewardPoints FROM referral_rewards WHERE referrer_id = ?', req.user.id);
    const referred = await db.all('SELECT u.email, rr.created_at FROM referral_rewards rr JOIN users u ON u.id = rr.referred_user_id WHERE rr.referrer_id = ? ORDER BY rr.created_at DESC LIMIT 10', req.user.id);
    const base = 'https://diplomasenior.com';
    const link = me?.referral_code ? `${base}/register?ref=${me.referral_code}` : null;

    // Check referral limit
    const referralLimit = 2; // CAPPED at 2 successful referrals
    const canReferMore = (counts?.referredCount || 0) < referralLimit;
    const remainingReferrals = Math.max(0, referralLimit - (counts?.referredCount || 0));

    res.json({
      referralCode: me?.referral_code || null,
      link,
      referredCount: counts?.referredCount || 0,
      rewardPoints: counts?.rewardPoints || 0,
      recent: referred || [],
      referralLimit,
      canReferMore,
      remainingReferrals,
      totalEarnings: counts?.rewardPoints || 0 // 1 coin = ₹1 earning
    });
  } catch (error) {
    console.error('Error in /api/referrals/stats:', error);
    res.status(500).json({ error: 'Failed to load referral stats' });
  }
};

app.get('/api/referrals/stats', authMiddleware, getReferralStatsHandler);
app.get('/api/referral', authMiddleware, getReferralStatsHandler);


// Change password (authenticated)
app.post('/api/auth/change-password', authMiddleware, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Current and new password required' });
  const db = await getDb();
  const row = await db.get('SELECT id, password_hash FROM users WHERE id = ?', req.user.id);
  if (!row) return res.status(404).json({ error: 'User not found' });
  const valid = await bcrypt.compare(currentPassword, row.password_hash);
  if (!valid) return res.status(401).json({ error: 'Current password is incorrect' });
  const newHash = await bcrypt.hash(newPassword, 12);
  await db.run('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);
  await db.run('UPDATE users SET session_id = ? WHERE id = ?', [null, req.user.id]);
  res.json({ ok: true });
});

// Secure Direct Password Reset via Mail Reset Link (Forgot Password Flow)
app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { email, turnstileToken } = req.body;

    const isHuman = await verifyTurnstileToken(turnstileToken, req.ip);
    if (!isHuman) {
      return res.status(400).json({ error: 'Security verification failed. Please solve the captcha.' });
    }

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const sanitizedEmail = sanitizeInput(email).toLowerCase();

    // Check rate limiting (max 3 requests per 2 mins, lock for 30 mins)
    const rateCheck = checkForgotPasswordRateLimit(sanitizedEmail, req.ip);
    if (rateCheck.limited) {
      return res.status(429).json({ error: rateCheck.reason });
    }

    // Record the attempt
    recordForgotPasswordAttempt(sanitizedEmail, req.ip);

    const db = await getDb();

    // Verify user exists
    const userRow = await db.get('SELECT id FROM users WHERE email = ?', sanitizedEmail);
    if (!userRow) {
      return res.json({ ok: true, message: 'If the email exists, we will send a reset link.' });
    }

    // Generate unique crypto token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = Date.now() + 3600000; // 1 hour validity

    // Store in password_resets
    await db.run(
      'INSERT OR REPLACE INTO password_resets (user_id, token, expires_at) VALUES (?, ?, ?)',
      [userRow.id, token, expiresAt]
    );

    // Construct frontend reset link
    const base = 'https://diplomasenior.com';
    const resetLink = `${base}/reset-password?token=${token}`;

    // Send real email using configured transporter
    const subject = '🔐 Password Reset Request - DiplomaSenior';
    const text = `To reset your password, please click the following link: ${resetLink}. This link is valid for 1 hour.`;
    const html = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; rounded-corners: 8px;">
        <div style="background: linear-gradient(135deg, #2563eb, #7c3aed); padding: 20px; text-align: center; border-radius: 8px 8px 0 0; color: white;">
          <h1 style="margin: 0; font-size: 24px; font-weight: bold; letter-spacing: 0.5px;">DiplomaSenior</h1>
          <p style="margin: 5px 0 0; font-size: 14px; opacity: 0.9;">Secure Account Recovery</p>
        </div>
        <div style="padding: 24px; background-color: #ffffff; color: #333333; line-height: 1.6;">
          <p style="font-size: 16px; margin-top: 0;">Hello,</p>
          <p style="font-size: 14px; color: #666666;">We received a request to reset your password for your DiplomaSenior account. Please click the button below to complete the action:</p>
          <div style="margin: 28px 0; text-align: center;">
            <a href="${resetLink}" style="display: inline-block; padding: 14px 28px; background: linear-gradient(135deg, #2563eb, #7c3aed); color: #ffffff; text-decoration: none; font-size: 15px; font-weight: bold; border-radius: 8px; box-shadow: 0 4px 6px rgba(37, 99, 235, 0.2); transition: all 0.2s;">Reset Password Now</a>
          </div>
          <p style="font-size: 12px; color: #666666; word-break: break-all; text-align: center; margin: 15px 0 25px;">
            Or copy and paste this link in your browser:<br />
            <a href="${resetLink}" style="color: #2563eb; text-decoration: underline;">${resetLink}</a>
          </p>
          <p style="font-size: 12px; color: #ef4444; font-weight: bold; margin-bottom: 24px;">⚠️ This link will expire in 1 hour. If you did not request this, you can safely ignore this email.</p>
          <hr style="border: 0; border-top: 1px solid #eeeeee; margin: 20px 0;" />
          <p style="font-size: 11px; color: #888888; text-align: center; margin-bottom: 0;">DiplomaSenior Security Team</p>
        </div>
      </div>
    `;

    try {
      await sendMail({ to: sanitizedEmail, subject, text, html });
      res.json({ ok: true, message: 'If the email exists, we will send a reset link.' });
    } catch (emailError) {
      console.warn('[SANDBOX] SMTP forgot password failed, using local fallback:', emailError.message);
      if (NODE_ENV !== 'production') {
        return res.json({ ok: true, message: 'If the email exists, we will send a reset link. (sandbox mode)', resetLink });
      }
      throw emailError;
    }
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Failed to process password reset request. Please try again later.' });
  }
});

// Perform actual password reset
app.post('/api/auth/reset', async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({ error: 'Token and new password are required' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long' });
    }

    const db = await getDb();

    // Verify reset token
    const resetRecord = await db.get(
      'SELECT user_id, expires_at FROM password_resets WHERE token = ?',
      token
    );

    if (!resetRecord) {
      return res.status(400).json({ error: 'Invalid or expired password reset link' });
    }

    if (Date.now() > resetRecord.expires_at) {
      // Clean up expired token
      await db.run('DELETE FROM password_resets WHERE token = ?', token);
      return res.status(400).json({ error: 'This password reset link has expired' });
    }

    // Hash and update the password
    const passwordHash = await bcrypt.hash(password, 12);
    await db.run('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, resetRecord.user_id]);
    await db.run('UPDATE users SET session_id = ? WHERE id = ?', [null, resetRecord.user_id]);

    // Clean up used token
    await db.run('DELETE FROM password_resets WHERE token = ?', token);

    res.json({ ok: true });
  } catch (error) {
    console.error('Password reset action error:', error);
    res.status(500).json({ error: 'Server error updating password' });
  }
});

// Payment endpoints deleted (using coin-aware endpoints below)

app.get('/api/payments/history', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const payments = await db.all(`
      SELECT plan_name, amount, currency, status, created_at
      FROM payments 
      WHERE user_id = ? 
      ORDER BY created_at DESC
    `, [req.user.id]);

    res.json({ payments });
  } catch (error) {
    console.error('Error fetching payment history:', error);
    res.status(500).json({ error: 'Failed to fetch payment history' });
  }
});

// Coin management endpoints
app.get('/api/coins/balance', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const coinRecord = await db.get('SELECT coins FROM user_coins WHERE user_id = ?', req.user.id);
    res.json({ coins: coinRecord?.coins || 0 });
  } catch (error) {
    console.error('Error fetching coin balance:', error);
    res.status(500).json({ error: 'Failed to fetch coin balance' });
  }
});

app.get('/api/coins/transactions', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const transactions = await db.all(`
      SELECT amount, type, description, created_at
      FROM coin_transactions 
      WHERE user_id = ? 
      ORDER BY created_at DESC
      LIMIT 50
    `, [req.user.id]);

    res.json({ transactions });
  } catch (error) {
    console.error('Error fetching coin transactions:', error);
    res.status(500).json({ error: 'Failed to fetch coin transactions' });
  }
});

// --- Knowledge Base Proxy Endpoints ---

app.get('/api/admin/files', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const response = await fetch('http://localhost:8000/api/files', {
      headers: {
        'Authorization': `Bearer ${process.env.API_TOKEN || '12345678'}`
      }
    });
    if (!response.ok) throw new Error('Backend error');
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: 'Failed to fetch files' });
  }
});

app.post('/api/admin/add-text', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const response = await fetch('http://localhost:8000/api/add-text', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.API_TOKEN || '12345678'}`
      },
      body: JSON.stringify(req.body)
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: 'Failed to add text' });
  }
});

app.delete('/api/admin/files/:filename', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const response = await fetch(`http://localhost:8000/api/files/${req.params.filename}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${process.env.API_TOKEN || '12345678'}`
      }
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: 'Failed to delete file' });
  }
});

app.post('/api/admin/train', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const response = await fetch('http://localhost:8000/api/train', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.API_TOKEN || '12345678'}`
      }
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: 'Training failed' });
  }
});

// File upload proxy - streaming body
app.post('/api/admin/upload', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    // Note: This requires Node 18+ native fetch or similar that supports stream body
    // We pass the req stream directly to preserve multipart/form-data
    const response = await fetch('http://localhost:8000/api/upload', {
      method: 'POST',
      headers: {
        'Content-Type': req.headers['content-type'],
        'Content-Length': req.headers['content-length'],
        'Authorization': `Bearer ${process.env.API_TOKEN || '12345678'}`
      },
      body: req,
      duplex: 'half' // Required for Node.js fetch with streaming body
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error('Upload proxy error:', error);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// Announcements Management API Routes
app.get('/api/admin/announcements', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const announcements = await db.all('SELECT * FROM announcements ORDER BY created_at DESC');
    res.json({ success: true, announcements });
  } catch (error) {
    console.error('Error fetching admin announcements:', error);
    res.status(500).json({ error: 'Failed to fetch announcements' });
  }
});

app.post('/api/admin/announcements', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { title, message, linkUrl, linkLabel, badgeText, isActive } = req.body;
    if (!title || !message) {
      return res.status(400).json({ error: 'Title and message are required' });
    }
    const db = await getDb();
    const activeVal = (isActive !== false && isActive !== 0 && isActive !== '0') ? 1 : 0;
    const result = await db.run(
      'INSERT INTO announcements (title, message, link_url, link_label, badge_text, is_active) VALUES (?, ?, ?, ?, ?, ?)',
      [
        String(title).trim(),
        String(message).trim(),
        String(linkUrl || '').trim(),
        String(linkLabel || '').trim(),
        String(badgeText || 'IMPORTANT').trim(),
        activeVal
      ]
    );
    res.json({ success: true, ok: true, id: result.lastID, message: 'Announcement created and published successfully!' });
  } catch (error) {
    console.error('Error creating announcement:', error);
    res.status(500).json({ error: 'Failed to create announcement' });
  }
});

app.put('/api/admin/announcements/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, message, linkUrl, linkLabel, badgeText, isActive } = req.body;
    const db = await getDb();

    if (title !== undefined && message !== undefined) {
      const activeVal = (isActive !== false && isActive !== 0 && isActive !== '0') ? 1 : 0;
      await db.run(
        'UPDATE announcements SET title = ?, message = ?, link_url = ?, link_label = ?, badge_text = ?, is_active = ? WHERE id = ?',
        [
          String(title).trim(),
          String(message).trim(),
          String(linkUrl || '').trim(),
          String(linkLabel || '').trim(),
          String(badgeText || 'IMPORTANT').trim(),
          activeVal,
          id
        ]
      );
    } else if (isActive !== undefined) {
      const activeVal = (isActive === true || isActive === 1 || isActive === '1') ? 1 : 0;
      await db.run('UPDATE announcements SET is_active = ? WHERE id = ?', [activeVal, id]);
    }

    res.json({ success: true, ok: true, message: 'Announcement updated successfully' });
  } catch (error) {
    console.error('Error updating announcement:', error);
    res.status(500).json({ error: 'Failed to update announcement' });
  }
});

app.delete('/api/admin/announcements/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const db = await getDb();
    await db.run('DELETE FROM announcements WHERE id = ?', [id]);
    res.json({ success: true, ok: true, message: 'Announcement deleted successfully' });
  } catch (error) {
    console.error('Error deleting announcement:', error);
    res.status(500).json({ error: 'Failed to delete announcement' });
  }
});

app.get('/api/announcements', async (req, res) => {
  try {
    const db = await getDb();
    const announcements = await db.all('SELECT * FROM announcements WHERE is_active = 1 ORDER BY created_at DESC');
    res.json({ success: true, announcements });
  } catch (error) {
    console.error('Error fetching public announcements:', error);
    res.json({ success: true, announcements: [] });
  }
});

function getLocalDateString() {
  try {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  } catch (e) {
    return new Date().toISOString().split('T')[0];
  }
}

function getDefaultValidityDate() {
  const now = new Date();
  const currentYear = now.getFullYear();
  const sep30 = new Date(`${currentYear}-09-30T23:59:59`);
  if (now > sep30) {
    return `${currentYear + 1}-09-30`;
  }
  return `${currentYear}-09-30`;
}

async function downgradeAllPremiumUsers(db) {
  if (db.fs) {
    const snap = await db.fs.collection('users').where('role', '==', 'premium').get();
    const batch = db.fs.batch();
    snap.docs.forEach(doc => {
      batch.update(doc.ref, { role: 'user' });
    });
    await batch.commit();
  } else {
    await db.run("UPDATE users SET role = 'user' WHERE role = 'premium'");
  }
}

async function checkAndDowngradeAllPremiumUsers(db) {
  try {
    const validityDateStr = await getSetting('premium_validity_date', getDefaultValidityDate(), db);
    const currentDateStr = getLocalDateString();
    if (currentDateStr > validityDateStr) {
      await downgradeAllPremiumUsers(db);
      console.log(`[PREMIUM CLEANUP] All premium users downgraded to free because current date (${currentDateStr}) > validity date (${validityDateStr})`);
    }
  } catch (error) {
    console.error('Error in checkAndDowngradeAllPremiumUsers:', error);
  }
}

async function getUserMembershipType(userId, db) {
  const row = await db.get('SELECT role FROM users WHERE id = ?', userId);
  if (!row) return 'free';

  // Enforce validity expiration check dynamically
  const validityDateStr = await getSetting('premium_validity_date', getDefaultValidityDate(), db);
  const currentDateStr = getLocalDateString();
  if (currentDateStr > validityDateStr && row.role === 'premium') {
    await db.run("UPDATE users SET role = ? WHERE id = ?", ['user', userId]);
    return 'free';
  }

  if (row.role === 'admin') return 'gold';
  if (row.role === 'premium') {
    const payments = await db.all("SELECT id, plan_name, status, created_at FROM payments WHERE user_id = ? ORDER BY id DESC, created_at DESC", userId);
    if (payments && payments.length > 0) {
      const completed = payments.filter(p => p.status === 'completed' || p.status === 'Success' || p.status === undefined || p.status === null);
      if (completed.length > 0) {
        completed.sort((a, b) => (new Date(b.created_at || 0) - new Date(a.created_at || 0)) || ((b.id || 0) - (a.id || 0)));
        const planName = completed[0].plan_name || '';
        const pNorm = planName.trim().toLowerCase();
        if (['gold', 'pro counseling', 'gold premium'].includes(pNorm)) {
          return 'gold';
        }
      }
    }
    return 'silver';
  }
  return 'free';
}

app.get('/api/chat/status', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const membershipType = await getUserMembershipType(req.user.id, db);
    const today = getLocalDateString();
    const record = await db.get('SELECT count FROM daily_chat_counts WHERE user_id = ? AND date = ?', [req.user.id, today]);
    const chatsSent = record ? record.count : 0;

    let limit = 0;
    if (membershipType === 'gold') {
      limit = 100;
    } else if (membershipType === 'silver') {
      limit = 30;
    }

    res.json({
      membershipType,
      chatsSent,
      limit,
      chatsLeft: limit === 'unlimited' ? 'unlimited' : Math.max(0, limit - chatsSent)
    });
  } catch (error) {
    console.error('Error fetching chat status:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Option Form Limits & Tracking Endpoints (Silver Plan: Max 5 generations & 5 downloads per day, Gold: Unlimited)
app.get('/api/option-form/status', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const membershipType = await getUserMembershipType(req.user.id, db);
    const today = getLocalDateString();

    let record;
    try {
      record = await db.get('SELECT generation_count, download_count FROM option_form_counts WHERE user_id = ? AND date = ?', [req.user.id, today]);
    } catch (e) {
      record = await db.get('SELECT generation_count, download_count, updated_at FROM option_form_counts WHERE user_id = ?', [req.user.id]);
      if (record && record.updated_at) {
        const recordDate = String(record.updated_at).split('T')[0].split(' ')[0];
        if (recordDate !== today) {
          record = { generation_count: 0, download_count: 0 };
        }
      }
    }

    const generationCount = record ? (record.generation_count || 0) : 0;
    const downloadCount = record ? (record.download_count || 0) : 0;

    let generationLimit = 0;
    let downloadLimit = 0;

    if (membershipType === 'gold') {
      generationLimit = 'unlimited';
      downloadLimit = 'unlimited';
    } else if (membershipType === 'silver') {
      generationLimit = 5;
      downloadLimit = 5;
    }

    const generationsLeft = generationLimit === 'unlimited' ? 'unlimited' : Math.max(0, generationLimit - generationCount);
    const downloadsLeft = downloadLimit === 'unlimited' ? 'unlimited' : Math.max(0, downloadLimit - downloadCount);

    res.json({
      membershipType,
      generationCount,
      downloadCount,
      generationLimit,
      downloadLimit,
      generationsLeft,
      downloadsLeft
    });
  } catch (error) {
    console.error('Error fetching option form status:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/option-form/track-generate', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const membershipType = await getUserMembershipType(req.user.id, db);
    const today = getLocalDateString();

    if (membershipType === 'free') {
      return res.status(403).json({ error: 'Option form generation is a premium feature. Please upgrade your plan.' });
    }

    let record;
    try {
      record = await db.get('SELECT generation_count, download_count FROM option_form_counts WHERE user_id = ? AND date = ?', [req.user.id, today]);
    } catch (e) {
      record = await db.get('SELECT generation_count, download_count FROM option_form_counts WHERE user_id = ?', [req.user.id]);
    }

    const generationCount = record ? (record.generation_count || 0) : 0;
    const downloadCount = record ? (record.download_count || 0) : 0;

    if (membershipType === 'silver' && generationCount >= 5) {
      return res.status(403).json({
        error: 'Daily option form generation limit reached (5/5) for Silver plan. Resets tomorrow or upgrade to Gold for unlimited generations!',
        limitReached: true
      });
    }

    if (record) {
      try {
        await db.run('UPDATE option_form_counts SET generation_count = ?, updated_at = datetime("now") WHERE user_id = ? AND date = ?', [generationCount + 1, req.user.id, today]);
      } catch (e) {
        await db.run('UPDATE option_form_counts SET generation_count = ?, updated_at = datetime("now") WHERE user_id = ?', [generationCount + 1, req.user.id]);
      }
    } else {
      try {
        await db.run('INSERT INTO option_form_counts (user_id, date, generation_count, download_count) VALUES (?, ?, ?, ?)', [req.user.id, today, 1, downloadCount]);
      } catch (e) {
        await db.run('INSERT INTO option_form_counts (user_id, generation_count, download_count) VALUES (?, ?, ?)', [req.user.id, 1, 0]);
      }
    }

    const newCount = generationCount + 1;
    const remaining = membershipType === 'gold' ? 'unlimited' : Math.max(0, 5 - newCount);

    res.json({
      success: true,
      generationCount: newCount,
      generationsLeft: remaining
    });
  } catch (error) {
    console.error('Error tracking option form generation:', error);
    res.status(500).json({ error: 'Failed to update generation count' });
  }
});

app.post('/api/option-form/track-download', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const membershipType = await getUserMembershipType(req.user.id, db);
    const today = getLocalDateString();

    if (membershipType === 'free') {
      return res.status(403).json({ error: 'Option form PDF download is a premium feature. Please upgrade your plan.' });
    }

    let record;
    try {
      record = await db.get('SELECT generation_count, download_count FROM option_form_counts WHERE user_id = ? AND date = ?', [req.user.id, today]);
    } catch (e) {
      record = await db.get('SELECT generation_count, download_count FROM option_form_counts WHERE user_id = ?', [req.user.id]);
    }

    const downloadCount = record ? (record.download_count || 0) : 0;
    const generationCount = record ? (record.generation_count || 0) : 0;

    if (membershipType === 'silver' && downloadCount >= 5) {
      return res.status(403).json({
        error: 'Daily option form PDF download limit reached (5/5) for Silver plan. Resets tomorrow or upgrade to Gold for unlimited downloads!',
        limitReached: true
      });
    }

    if (record) {
      try {
        await db.run('UPDATE option_form_counts SET download_count = ?, updated_at = datetime("now") WHERE user_id = ? AND date = ?', [downloadCount + 1, req.user.id, today]);
      } catch (e) {
        await db.run('UPDATE option_form_counts SET download_count = ?, updated_at = datetime("now") WHERE user_id = ?', [downloadCount + 1, req.user.id]);
      }
    } else {
      try {
        await db.run('INSERT INTO option_form_counts (user_id, date, generation_count, download_count) VALUES (?, ?, ?, ?)', [req.user.id, today, generationCount, 1]);
      } catch (e) {
        await db.run('INSERT INTO option_form_counts (user_id, generation_count, download_count) VALUES (?, ?, ?)', [req.user.id, 0, 1]);
      }
    }

    const newCount = downloadCount + 1;
    const remaining = membershipType === 'gold' ? 'unlimited' : Math.max(0, 5 - newCount);

    res.json({
      success: true,
      downloadCount: newCount,
      downloadsLeft: remaining
    });
  } catch (error) {
    console.error('Error tracking option form download:', error);
    res.status(500).json({ error: 'Failed to update download count' });
  }
});

app.get('/api/chat/sessions', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const sessions = await db.all(
      'SELECT id, title, created_at, updated_at FROM chat_sessions WHERE user_id = ? ORDER BY id DESC',
      [req.user.id]
    );
    res.json({ sessions: sessions || [] });
  } catch (error) {
    console.error('Error fetching chat sessions:', error);
    res.status(500).json({ error: 'Failed to load chat history' });
  }
});

app.get('/api/chat/sessions/:sessionId/messages', authMiddleware, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const db = await getDb();
    const session = await db.get(
      'SELECT id, title FROM chat_sessions WHERE id = ? AND user_id = ?',
      [sessionId, req.user.id]
    );
    if (!session) {
      return res.status(404).json({ error: 'Chat session not found' });
    }
    const messages = await db.all(
      'SELECT id, role, content, created_at FROM chat_messages WHERE session_id = ? AND user_id = ? ORDER BY id ASC',
      [sessionId, req.user.id]
    );
    res.json({ session, messages: messages || [] });
  } catch (error) {
    console.error('Error fetching session messages:', error);
    res.status(500).json({ error: 'Failed to load messages' });
  }
});

app.delete('/api/chat/sessions/:sessionId', authMiddleware, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const db = await getDb();
    await db.run('DELETE FROM chat_messages WHERE session_id = ? AND user_id = ?', [sessionId, req.user.id]);
    await db.run('DELETE FROM chat_sessions WHERE id = ? AND user_id = ?', [sessionId, req.user.id]);
    res.json({ ok: true, message: 'Chat session permanently deleted' });
  } catch (error) {
    console.error('Error deleting chat session:', error);
    res.status(500).json({ error: 'Failed to delete chat session' });
  }
});

app.delete('/api/chat/sessions', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    await db.run('DELETE FROM chat_messages WHERE user_id = ?', [req.user.id]);
    await db.run('DELETE FROM chat_sessions WHERE user_id = ?', [req.user.id]);
    res.json({ ok: true, message: 'All chat history permanently deleted' });
  } catch (error) {
    console.error('Error clearing chat history:', error);
    res.status(500).json({ error: 'Failed to clear chat history' });
  }
});

app.post('/api/chat', authMiddleware, async (req, res) => {
  try {
    const { message, history, sessionId } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const db = await getDb();
    const membershipType = await getUserMembershipType(req.user.id, db);

    if (membershipType === 'free') {
      return res.status(403).json({ error: 'AI Assistant chat is a premium feature. Please upgrade your plan.' });
    }

    // Check daily chat limits before calling AI API
    const today = getLocalDateString();
    const record = await db.get('SELECT count FROM daily_chat_counts WHERE user_id = ? AND date = ?', [req.user.id, today]);
    const chatsSent = record ? record.count : 0;

    if (membershipType === 'silver' && chatsSent >= 30) {
      return res.status(403).json({ error: 'Daily chat limit reached for Silver plan. Upgrade to Gold for higher limits!' });
    }

    if (membershipType === 'gold' && chatsSent >= 100) {
      return res.status(403).json({ error: 'Daily chat limit reached for Gold plan. Please try again tomorrow!' });
    }

    // Create or locate chat session
    let activeSessionId = sessionId;
    let sessionTitle = '';
    if (activeSessionId) {
      const existingSession = await db.get('SELECT id, title FROM chat_sessions WHERE id = ? AND user_id = ?', [activeSessionId, req.user.id]);
      if (!existingSession) activeSessionId = null;
      else sessionTitle = existingSession.title;
    }

    if (!activeSessionId) {
      sessionTitle = message.length > 35 ? message.slice(0, 35).trim() + '...' : message.trim();
      const insertResult = await db.run(
        'INSERT INTO chat_sessions (user_id, title) VALUES (?, ?)',
        [req.user.id, sessionTitle]
      );
      activeSessionId = insertResult.lastID;
    }

    // Record user prompt in DB
    await db.run(
      'INSERT INTO chat_messages (session_id, user_id, role, content) VALUES (?, ?, ?, ?)',
      [activeSessionId, req.user.id, 'user', message]
    );

    // 1. Check for basic greetings to respond immediately without consuming RAG limits
    const cleanMsg = message.trim().toLowerCase();
    const isBasicGreeting = /^(hi\b|hello\b|hey\b|greetings\b|good morning\b|good afternoon\b|good evening\b|namaste\b|hallo\b|heyy\b|heya\b|hola\b|what'?s up\b)/i.test(cleanMsg) || /^(hi|hello|hey)\s/i.test(cleanMsg);

    if (isBasicGreeting) {
      const answer = 'Hello! 👋 Welcome to Diploma Senior AI Mentor! How can I assist you today? You can ask me about college cutoffs, fee structures, seat matrix, or college comparisons!';
      await db.run(
        'INSERT INTO chat_messages (session_id, user_id, role, content) VALUES (?, ?, ?, ?)',
        [activeSessionId, req.user.id, 'assistant', answer]
      );
      return res.json({
        sessionId: activeSessionId,
        sessionTitle,
        type: 'basic',
        answer
      });
    }

    // 2. Call Python AI RAG backend service (Primary with automatic live Hugging Face fallback)
    let aiBaseUrl = process.env.AI_BACKEND_URL || 'https://puneri-diplomasenior.hf.space';
    let response;

    try {
      response = await fetch(`${aiBaseUrl}/main`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.API_TOKEN || '12345678'}`
        },
        body: JSON.stringify({
          query: message,
          chat_history: history || []
        })
      });
    } catch (primaryErr) {
      if (aiBaseUrl !== 'https://puneri-diplomasenior.hf.space') {
        console.warn(`[AI BACKEND FALLBACK] Primary RAG at ${aiBaseUrl} offline. Connecting to live HuggingFace space...`);
        aiBaseUrl = 'https://puneri-diplomasenior.hf.space';
        response = await fetch(`${aiBaseUrl}/main`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.API_TOKEN || '12345678'}`
          },
          body: JSON.stringify({
            query: message,
            chat_history: history || []
          })
        });
      } else {
        throw primaryErr;
      }
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI RAG service error response:', errorText);
      throw new Error(`AI RAG service returned status ${response.status}`);
    }

    const data = await response.json();
    const answer = data.answer || data.message || 'Thank you for your query.';

    // Save assistant response in DB
    await db.run(
      'INSERT INTO chat_messages (session_id, user_id, role, content) VALUES (?, ?, ?, ?)',
      [activeSessionId, req.user.id, 'assistant', answer]
    );

    await db.run(
      'UPDATE chat_sessions SET updated_at = datetime("now") WHERE id = ?',
      [activeSessionId]
    );

    // 3. Only increment count if query is classified as RAG
    if (data.type === 'rag') {
      if (record) {
        await db.run(
          'UPDATE daily_chat_counts SET count = ? WHERE user_id = ? AND date = ?',
          [chatsSent + 1, req.user.id, today]
        );
      } else {
        await db.run(
          'INSERT INTO daily_chat_counts (user_id, date, count) VALUES (?, ?, ?)',
          [req.user.id, today, 1]
        );
      }
    }

    res.json({
      ...data,
      sessionId: activeSessionId,
      sessionTitle
    });
  } catch (error) {
    console.error('Chatbot proxy error:', error);
    res.status(500).json({ error: 'Failed to connect to AI Chatbot RAG service' });
  }
});


// Updated payment creation with coin option
app.post('/api/payments/create-order', authMiddleware, async (req, res) => {
  try {
    const { amount, currency, planName, useCoins } = req.body;

    if (!amount || !currency || !planName) {
      return res.status(400).json({ error: 'Amount, currency, and plan name are required' });
    }

    const db = await getDb();

    // Map plans to their base prices in Rupees
    const planPrices = {
      'Starter': 89,
      'Silver': 89,
      'Pro Counseling': 149,
      'Gold': 149,
      'Gold Premium': 149
    };

    const coinRecord = await db.get('SELECT coins FROM user_coins WHERE user_id = ?', req.user.id);
    const availableCoins = coinRecord?.coins || 0;

    let basePriceInRupees = planPrices[planName];
    if (basePriceInRupees === undefined) {
      // Fallback: derive base price from frontend amount (in paise) and coin eligibility
      const frontendAmountInRupees = Math.round(amount / 100);
      basePriceInRupees = frontendAmountInRupees + (useCoins ? Math.min(50, availableCoins) : 0);
    }

    let coinDiscountInRupees = 0;
    if (useCoins) {
      // 1 coin = 1 rupee, max 50 coins allowed
      coinDiscountInRupees = Math.min(50, availableCoins, basePriceInRupees);
    }

    const finalAmountInRupees = basePriceInRupees - coinDiscountInRupees;
    const finalAmountInPaise = finalAmountInRupees * 100;

    const options = {
      amount: finalAmountInPaise,
      currency: currency,
      receipt: `rcpt_${crypto.randomBytes(12).toString('hex')}`,
      notes: {
        planName: planName,
        userId: req.user.id,
        useCoins: useCoins || false,
        coinDiscount: coinDiscountInRupees
      }
    };

    const order = await razorpay.orders.create(options);
    // Return finalAmount and coinDiscount in rupees so the frontend receives the expected values in rupees
    res.json({ ...order, coinDiscount: coinDiscountInRupees, finalAmount: finalAmountInRupees });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({
      error: 'Failed to create order',
      details: error.message || (error.error && error.error.description) || String(error)
    });
  }
});

// Updated payment verification with coin handling
app.post('/api/payments/verify', authMiddleware, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, planName, useCoins, coinDiscount } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: 'Payment verification data is required' });
    }

    const db = await getDb();
    let paymentVerified = true;

    // Only verify Razorpay payment if amount > 0
    if (req.body.amount > 0) {
      const body = razorpay_order_id + '|' + razorpay_payment_id;
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || 'test_secret_1234567890')
        .update(body.toString())
        .digest('hex');

      paymentVerified = expectedSignature === razorpay_signature;
    } else {
      // For coin-only payments, no Razorpay verification needed
      paymentVerified = true;
    }

    if (paymentVerified) {
      // Handle coin deduction if used
      if (useCoins && coinDiscount > 0) {
        try {
          await deductCoins(req.user.id, coinDiscount, 'plan_purchase', `Purchased ${planName} plan using coins`, db);
        } catch (error) {
          return res.status(400).json({ error: 'Insufficient coins for purchase' });
        }
      }

      // Store payment record
      await db.run(`
        CREATE TABLE IF NOT EXISTS payments (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          plan_name TEXT NOT NULL,
          amount INTEGER NOT NULL,
          currency TEXT NOT NULL,
          razorpay_order_id TEXT,
          razorpay_payment_id TEXT,
          payment_method TEXT NOT NULL DEFAULT 'razorpay',
          status TEXT NOT NULL DEFAULT 'completed',
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY(user_id) REFERENCES users(id)
        )
      `);

      await db.run(`
        INSERT INTO payments (user_id, plan_name, amount, currency, razorpay_order_id, razorpay_payment_id, payment_method)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [req.user.id, planName, req.body.amount || 0, 'INR', razorpay_order_id, razorpay_payment_id, useCoins ? 'coins' : 'razorpay']);

      // Update user's role to premium in database
      await db.run("UPDATE users SET role = 'premium' WHERE id = ?", req.user.id);

      res.json({
        success: true,
        message: 'Payment verified successfully! Premium Access activated.',
        paymentId: razorpay_payment_id || 'coin_payment',
        paymentMethod: useCoins ? 'coins' : 'razorpay'
      });
    } else {
      res.status(400).json({ error: 'Invalid payment signature' });
    }
  } catch (error) {
    console.error('Error verifying payment:', error);
    res.status(500).json({
      error: 'Payment verification failed',
      details: error.message || String(error)
    });
  }
});

// Admin-only Razorpay Payment Sync & Verification endpoint
app.post('/api/admin/sync-razorpay', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { userId, paymentId } = req.body;
    if (!userId || !paymentId || typeof paymentId !== 'string') {
      return res.status(400).json({ error: 'User ID and Razorpay Payment ID are required' });
    }

    const cleanPaymentId = paymentId.trim();
    if (!cleanPaymentId.startsWith('pay_')) {
      return res.status(400).json({ error: 'Invalid Razorpay Payment ID format. It should start with "pay_"' });
    }

    const db = await getDb();
    const targetUser = await db.get("SELECT id FROM users WHERE id = ?", userId);
    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Fetch payment details directly from Razorpay SDK API
    let razorpayPayment;
    try {
      razorpayPayment = await razorpay.payments.fetch(cleanPaymentId);
    } catch (rzpErr) {
      console.error('Razorpay fetch error:', rzpErr);
      return res.status(400).json({
        error: 'Unable to verify payment with Razorpay API. Please verify the Payment ID.',
        details: rzpErr.message || (rzpErr.error && rzpErr.error.description)
      });
    }

    if (!razorpayPayment || (razorpayPayment.status !== 'captured' && razorpayPayment.status !== 'authorized')) {
      return res.status(400).json({
        error: `Payment status is '${razorpayPayment?.status || 'unknown'}'. Only captured/authorized payments can activate Premium Access.`
      });
    }

    // Determine plan name from Razorpay notes or amount
    let planName = razorpayPayment.notes?.planName || 'Gold';
    const amountInRupees = Math.round((razorpayPayment.amount || 0) / 100);
    if (amountInRupees <= 90 && amountInRupees > 0) {
      planName = 'Silver';
    }

    // Check existing payment record for security
    const existing = await db.get('SELECT id, user_id FROM payments WHERE razorpay_payment_id = ?', cleanPaymentId);
    if (existing && Number(existing.user_id) !== Number(userId)) {
      return res.status(400).json({ error: 'This Payment ID has already been assigned to another user account.' });
    }

    if (!existing) {
      await db.run(`
        CREATE TABLE IF NOT EXISTS payments (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          plan_name TEXT NOT NULL,
          amount INTEGER NOT NULL,
          currency TEXT NOT NULL,
          razorpay_order_id TEXT,
          razorpay_payment_id TEXT,
          payment_method TEXT NOT NULL DEFAULT 'razorpay',
          status TEXT NOT NULL DEFAULT 'completed',
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY(user_id) REFERENCES users(id)
        )
      `);

      await db.run(`
        INSERT INTO payments (user_id, plan_name, amount, currency, razorpay_order_id, razorpay_payment_id, payment_method)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [userId, planName, amountInRupees, 'INR', razorpayPayment.order_id || null, cleanPaymentId, 'admin_sync']);
    }

    // Grant premium role in DB
    await db.run("UPDATE users SET role = 'premium' WHERE id = ?", userId);

    res.json({
      success: true,
      message: `Successfully verified Payment ID ${cleanPaymentId} and granted Premium Access (${planName} Plan) to user #${userId}.`,
      planName
    });
  } catch (error) {
    console.error('Error in admin payment sync:', error);
    res.status(500).json({
      error: 'Failed to sync payment',
      details: error.message || String(error)
    });
  }
});

// --- Admin Endpoints ---

app.get('/api/admin/users', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { sortBy, order = 'DESC' } = req.query;
    const db = await getDb();
    await checkAndDowngradeAllPremiumUsers(db);

    let query = `
      SELECT u.id, u.email, u.full_name, u.mobile, u.role, u.created_at,
             p.passing_year, p.total_marks, p.percentage, p.category, p.diploma_status, p.diploma_college
      FROM users u
      LEFT JOIN profiles p ON u.id = p.user_id
      WHERE u.role != 'admin'
    `;

    // Sorting logic
    if (sortBy === 'marks') {
      query += ` ORDER BY p.percentage ${order} NULLS LAST`;
    } else if (sortBy === 'passing_year') {
      query += ` ORDER BY p.passing_year ${order} NULLS LAST`;
    } else if (sortBy === 'premium') {
      // Approximate premium by checking if they have payments
      // Or better, do a LEFT JOIN subquery count
      // For now, let's sort by having 'Pro' plan in payments
      // Check complex sort: case when exists(...)
      query += ` ORDER BY (SELECT COUNT(*) FROM payments WHERE user_id = u.id) ${order}`;
    } else {
      query += ` ORDER BY u.created_at DESC`; // Default
    }

    const users = await db.all(query);

    // Fetch payments to map latest subscription plans for displaying in the dashboard
    const payments = await db.all("SELECT id, user_id, plan_name, status, created_at FROM payments ORDER BY id ASC, created_at ASC");
    const userLatestPlan = {};
    if (payments && payments.length > 0) {
      // Sort payments by created_at / id ascending so later ones overwrite
      const sortedPayments = [...payments].sort((a, b) => (new Date(a.created_at || 0) - new Date(b.created_at || 0)) || ((a.id || 0) - (b.id || 0)));
      sortedPayments.forEach(p => {
        const isCompleted = p.status === 'completed' || p.status === 'Success' || p.status === undefined || p.status === null;
        if (isCompleted) {
          userLatestPlan[p.user_id] = p.plan_name;
        }
      });
    }

    const usersWithMembership = users.map(u => {
      const planName = userLatestPlan[u.id] || null;
      const pNorm = (planName || '').trim().toLowerCase();
      let membershipType = 'free';
      if (u.role === 'admin') {
        membershipType = 'gold';
      } else if (u.role === 'premium') {
        if (['gold', 'pro counseling', 'gold premium'].includes(pNorm)) {
          membershipType = 'gold';
        } else {
          membershipType = 'silver';
        }
      }
      return {
        ...u,
        membershipType
      };
    });

    res.json({ users: usersWithMembership });
  } catch (error) {
    console.error('Admin users error:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

app.get('/api/admin/payments', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const payments = await db.all(`
      SELECT p.*, 
             COALESCE(u.full_name, 'Deleted User') as full_name, 
             COALESCE(u.email, 'Deleted') as email, 
             COALESCE(u.mobile, 'Deleted') as mobile
      FROM payments p
      LEFT JOIN users u ON p.user_id = u.id
      ORDER BY p.created_at DESC
    `);
    res.json({ payments });
  } catch (error) {
    console.error('Admin payments error:', error);
    res.status(500).json({ error: 'Failed to fetch payments' });
  }
});

app.post('/api/admin/user-details', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { userId } = req.body;
    const db = await getDb();
    const user = await db.get(`SELECT * FROM users WHERE id = ?`, userId);
    const profile = await db.get(`SELECT * FROM profiles WHERE user_id = ?`, userId);
    const payments = await db.all(`SELECT * FROM payments WHERE user_id = ?`, userId);
    res.json({ user, profile, payments });
  } catch (error) {
    res.status(500).json({ error: 'Failed' });
  }
});

async function sendBatchEmails(emails, message) {
  const BATCH_SIZE = 50;
  const DELAY_MS = 1000; // 1 second between batches

  console.log(`[ALERT BATCH] Initializing dispatch for ${emails.length} recipients...`);

  for (let i = 0; i < emails.length; i += BATCH_SIZE) {
    const batch = emails.slice(i, i + BATCH_SIZE);
    console.log(`[ALERT BATCH] Dispatching batch ${Math.floor(i / BATCH_SIZE) + 1} (${batch.length} emails):`);

    const promises = batch.map(async (email) => {
      try {
        await sendMail({
          to: email,
          subject: '🔔 Important Announcement - DiplomaSenior',
          text: message,
          html: `
            <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
              <div style="background: linear-gradient(135deg, #2563eb, #7c3aed); padding: 20px; text-align: center; border-radius: 8px 8px 0 0; color: white;">
                <h1 style="margin: 0; font-size: 24px; font-weight: bold; letter-spacing: 0.5px;">DiplomaSenior Alert</h1>
                <p style="margin: 5px 0 0; font-size: 14px; opacity: 0.9;">Official Announcement</p>
              </div>
              <div style="padding: 24px; background-color: #ffffff; color: #333333; line-height: 1.6;">
                <p style="font-size: 15px; white-space: pre-wrap; margin-top: 0; color: #374151;">${message}</p>
                <hr style="border: 0; border-top: 1px solid #eeeeee; margin: 24px 0;" />
                <p style="font-size: 11px; color: #888888; text-align: center; margin-bottom: 0;">You received this email because you are a registered user of DiplomaSenior.</p>
              </div>
            </div>
          `
        });
      } catch (err) {
        console.error(`Failed to send alert to ${email}:`, err);
      }
    });

    await Promise.all(promises);

    if (i + BATCH_SIZE < emails.length) {
      await new Promise(resolve => setTimeout(resolve, DELAY_MS));
    }
  }

  console.log(`[ALERT BATCH] Successfully completed dispatching alerts to all ${emails.length} recipients!`);
}

app.post('/api/admin/alert', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { targetGroup, message } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'Message content is required' });
    }

    const db = await getDb();
    let emails = [];

    if (targetGroup === 'normal') {
      const rows = await db.all("SELECT email FROM users WHERE role != 'admin'");
      emails = rows.map(r => r.email);
    } else if (['subscription', 'silver', 'gold'].includes(targetGroup)) {
      const users = await db.all("SELECT id, email, role FROM users WHERE role != 'admin'");
      const payments = await db.all("SELECT id, user_id, plan_name, status, created_at FROM payments ORDER BY id ASC, created_at ASC");

      const userLatestPlan = {};
      if (payments && payments.length > 0) {
        const sortedPayments = [...payments].sort((a, b) => (new Date(a.created_at || 0) - new Date(b.created_at || 0)) || ((a.id || 0) - (b.id || 0)));
        sortedPayments.forEach(p => {
          const isCompleted = p.status === 'completed' || p.status === 'Success' || p.status === undefined || p.status === null;
          if (isCompleted) {
            userLatestPlan[p.user_id] = p.plan_name;
          }
        });
      }

      emails = users.filter(u => {
        if (u.role !== 'premium') return false;

        const planName = userLatestPlan[u.id] || null;
        const pNorm = (planName || '').trim().toLowerCase();
        let plan = 'silver';
        if (['gold', 'pro counseling', 'gold premium'].includes(pNorm)) {
          plan = 'gold';
        }

        if (targetGroup === 'subscription') return true;
        return plan === targetGroup;
      }).map(u => u.email);
    } else if (targetGroup === 'passing_year') {
      const rows = await db.all(`
        SELECT DISTINCT u.email 
        FROM users u
        JOIN profiles pr ON u.id = pr.user_id
        WHERE u.role != 'admin' AND pr.passing_year IS NOT NULL
        ORDER BY pr.passing_year DESC
      `);
      emails = rows.map(r => r.email);
    } else if (targetGroup === 'pursuing') {
      const rows = await db.all(`
        SELECT DISTINCT u.email 
        FROM users u
        JOIN profiles pr ON u.id = pr.user_id
        WHERE u.role != 'admin' AND LOWER(pr.diploma_status) = 'pursuing'
      `);
      emails = rows.map(r => r.email);
    } else {
      return res.status(400).json({ error: 'Invalid target group specified' });
    }

    if (emails.length === 0) {
      return res.status(404).json({ error: `No students found in target group "${targetGroup}"` });
    }

    sendBatchEmails(emails, message).catch(err => {
      console.error('Background batch email error:', err);
    });

    res.json({
      success: true,
      message: `Alert dispatch successfully queued in batches for ${emails.length} students.`
    });
  } catch (error) {
    console.error('Admin alert error:', error);
    res.status(500).json({ error: 'Failed to send alerts' });
  }
});

app.get('/api/admin/premium-validity', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const validityDate = await getSetting('premium_validity_date', getDefaultValidityDate(), db);
    res.json({ validityDate });
  } catch (error) {
    console.error('Get premium validity error:', error);
    res.status(500).json({ error: 'Failed to fetch premium validity date' });
  }
});

app.post('/api/admin/premium-validity', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { validityDate } = req.body;
    if (!validityDate || !/^\d{4}-\d{2}-\d{2}$/.test(validityDate)) {
      return res.status(400).json({ error: 'Invalid date format. Expected YYYY-MM-DD' });
    }
    const db = await getDb();
    await setSetting('premium_validity_date', validityDate, db);

    // Run the downgrade check immediately in case the new date is already in the past
    await checkAndDowngradeAllPremiumUsers(db);

    res.json({ success: true, validityDate });
  } catch (error) {
    console.error('Set premium validity error:', error);
    res.status(500).json({ error: 'Failed to update premium validity date' });
  }
});

app.get('/api/admin/list-admins', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const admins = await db.all("SELECT id, email, full_name, mobile, role, created_at FROM users WHERE role = 'admin'");
    res.json({ admins });
  } catch (error) {
    console.error('List admins error:', error);
    res.status(500).json({ error: 'Failed to fetch admins' });
  }
});

app.post('/api/admin/add-admin', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const sanitizedEmail = email.trim().toLowerCase();
    if (!validateEmail(sanitizedEmail)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }
    const db = await getDb();
    const existing = await db.get('SELECT id FROM users WHERE email = ?', sanitizedEmail);
    if (existing) {
      return res.status(409).json({ error: 'Email is already registered' });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await db.run(
      "INSERT INTO users (email, password_hash, full_name, mobile, role) VALUES (?, ?, ?, ?, 'admin')",
      [sanitizedEmail, passwordHash, 'Sub Admin', '0000000000']
    );
    res.json({ success: true, adminId: result.lastID });
  } catch (error) {
    console.error('Add admin error:', error);
    res.status(500).json({ error: 'Failed to add admin' });
  }
});

app.post('/api/admin/add-student', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { email, password, fullName, mobile, referralCode } = req.body;
    if (!email || !password || !fullName || !mobile) {
      return res.status(400).json({ error: 'Email, password, full name, and mobile number are required' });
    }

    // Sanitize inputs
    const sanitizedEmail = sanitizeInput(email).toLowerCase();
    const sanitizedFullName = sanitizeInput(fullName);
    const sanitizedMobile = sanitizeInput(mobile);
    const sanitizedReferralCode = referralCode ? sanitizeInput(referralCode).toUpperCase() : null;

    // Validate inputs
    if (!validateEmail(sanitizedEmail)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({
        error: 'Password must be 8-128 characters with uppercase, lowercase, number, and special character'
      });
    }

    if (!validateMobile(sanitizedMobile)) {
      return res.status(400).json({ error: 'Invalid mobile number' });
    }

    if (sanitizedFullName.length < 2 || sanitizedFullName.length > 100) {
      return res.status(400).json({ error: 'Full name must be 2-100 characters' });
    }

    const db = await getDb();

    // Check existing using a single optimized query
    const existingUser = await db.get('SELECT id, email, mobile FROM users WHERE email = ? OR mobile = ?', [sanitizedEmail, sanitizedMobile]);
    if (existingUser) {
      if (existingUser.email === sanitizedEmail) {
        return res.status(409).json({ error: 'Email already registered' });
      } else {
        return res.status(409).json({ error: 'Mobile number already registered' });
      }
    }

    const passwordHash = await bcrypt.hash(password, 12);

    let referredById = null;
    if (sanitizedReferralCode) {
      const refRow = await db.get('SELECT id FROM users WHERE referral_code = ?', sanitizedReferralCode);
      if (refRow) referredById = refRow.id;
    }

    // Pre-generate unique referral code to save database write query
    const last6 = String(sanitizedMobile.replace(/\D/g, '')).slice(-6).toUpperCase();
    let generatedReferralCode = last6;
    const codeConflict = await db.get('SELECT id FROM users WHERE referral_code = ?', generatedReferralCode);
    if (codeConflict) {
      generatedReferralCode = `${last6}${Math.floor(1000 + Math.random() * 9000)}`;
    }

    const result = await db.run(
      'INSERT INTO users (email, password_hash, full_name, mobile, referral_code, referred_by, role) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [sanitizedEmail, passwordHash, sanitizedFullName, sanitizedMobile, generatedReferralCode, referredById, 'user']
    );

    // Award referral coins immediately upon successful registration
    if (referredById) {
      try {
        const referralCount = await db.get('SELECT COUNT(*) as count FROM referral_rewards WHERE referrer_id = ?', referredById);
        if (referralCount.count < 2) {
          await db.run('INSERT OR IGNORE INTO referral_rewards (referrer_id, referred_user_id, reward_points) VALUES (?, ?, ?)', [referredById, result.lastID, 25]);
          await addCoins(result.lastID, 5, 'referral_bonus', 'Welcome bonus for being referred', db);
          await addCoins(referredById, 25, 'referral_reward', 'Reward for referring a new user', db);
        } else {
          await addCoins(result.lastID, 5, 'referral_bonus', 'Welcome bonus for being referred', db);
        }
      } catch (error) {
        console.error('Referral coin error:', error);
      }
    }

    res.json({ success: true, studentId: result.lastID });
  } catch (error) {
    console.error('Add student error:', error);
    res.status(500).json({ error: 'Failed to add student' });
  }
});

app.post('/api/admin/upgrade-student', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { userId, planType } = req.body;
    if (!userId || !planType) {
      return res.status(400).json({ error: 'User ID and plan type are required' });
    }

    const planPrices = {
      'Free': 0,
      'Starter': 89,
      'Pro Counseling': 149,
      'Silver': 89,
      'Gold': 149
    };

    const newPrice = planPrices[planType];
    if (newPrice === undefined) {
      return res.status(400).json({ error: 'Invalid plan type' });
    }

    const db = await getDb();
    // Retrieve the student's current role
    const student = await db.get("SELECT id, role FROM users WHERE id = ?", userId);
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    // Retrieve all completed payments to find their active plan
    const payments = await db.all("SELECT id, plan_name, status, created_at FROM payments WHERE user_id = ? ORDER BY id DESC, created_at DESC", userId);
    let currentPlan = 'Free';
    if (student.role === 'premium' && payments && payments.length > 0) {
      const completed = payments.filter(p => p.status === 'completed' || p.status === 'Success' || p.status === undefined || p.status === null);
      if (completed.length > 0) {
        completed.sort((a, b) => (new Date(b.created_at || 0) - new Date(a.created_at || 0)) || ((b.id || 0) - (a.id || 0)));
        currentPlan = completed[0].plan_name || 'Free';
      }
    }

    // Verify: If they are premium with plan x, they cannot upgrade/downgrade to x again
    if (currentPlan === planType && student.role === 'premium') {
      return res.status(400).json({ error: `Student is already subscribed to the ${planType} plan.` });
    }
    if (currentPlan === 'Free' && planType === 'Free') {
      return res.status(400).json({ error: `Student is already on the Free tier.` });
    }

    const currentPrice = planPrices[currentPlan] || 0;
    const amount = newPrice - currentPrice;

    // Set new role depending on the plan type
    const newRole = planType === 'Free' ? 'user' : 'premium';
    await db.run("UPDATE users SET role = ? WHERE id = ?", [newRole, userId]);

    // Insert payment record with the cost difference (amount)
    await db.run(`
      INSERT INTO payments (user_id, plan_name, amount, currency, razorpay_order_id, razorpay_payment_id, payment_method, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [userId, planType, amount, 'INR', 'ADMIN123', 'ADMIN123', 'admin_upgrade', 'completed']);

    res.json({
      success: true,
      message: `Successfully updated student's plan from ${currentPlan} to ${planType}. Price difference of ₹${amount} was recorded.`
    });
  } catch (error) {
    console.error('Upgrade student error:', error);
    res.status(500).json({ error: 'Failed to update student plan' });
  }
});

app.post('/api/admin/delete-user', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    const db = await getDb();

    const targetUser = await db.get("SELECT role FROM users WHERE id = ?", userId);
    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }
    if (targetUser.role === 'admin') {
      return res.status(400).json({ error: 'Cannot delete an administrator using this route' });
    }

    await db.run('DELETE FROM profiles WHERE user_id = ?', userId);
    await db.run('DELETE FROM password_resets WHERE user_id = ?', userId);
    await db.run('DELETE FROM referral_rewards WHERE referrer_id = ? OR referred_user_id = ?', [userId, userId]);
    await db.run('DELETE FROM user_coins WHERE user_id = ?', userId);
    await db.run('DELETE FROM coin_transactions WHERE user_id = ?', userId);
    await db.run('DELETE FROM users WHERE id = ?', userId);

    res.json({ success: true, message: 'User and related profile/coins data deleted successfully. Payment records have been preserved for accounting and total collection stats.' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

app.post('/api/admin/delete-admin', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { adminId, securityKey } = req.body;
    if (!adminId || !securityKey) {
      return res.status(400).json({ error: 'Admin ID and security key are required' });
    }
    const expectedKey = process.env.ADMIN_DELETE_SECURITY_KEY || 'Soham@1834';
    if (securityKey !== expectedKey) {
      return res.status(403).json({ error: 'Invalid security key' });
    }
    const db = await getDb();
    if (Number(adminId) === req.user.id) {
      return res.status(400).json({ error: 'You cannot delete yourself' });
    }
    const admin = await db.get("SELECT email FROM users WHERE id = ? AND role = 'admin'", adminId);
    if (!admin) {
      return res.status(404).json({ error: 'Admin not found' });
    }
    if (admin.email === 'shubham1834landge@gmail.com') {
      return res.status(400).json({ error: 'Cannot delete the primary system admin' });
    }
    await db.run('DELETE FROM users WHERE id = ?', adminId);
    res.json({ success: true, message: 'Admin deleted successfully' });
  } catch (error) {
    console.error('Delete admin error:', error);
    res.status(500).json({ error: 'Failed to delete admin' });
  }
});



console.log(`Attempting to bind to port ${PORT}...`);
app.listen(PORT, '0.0.0.0', () => {
  console.log(`API running on http://localhost:${PORT}`);
});

// Run initial premium validity check and admin seed on startup
(async () => {
  try {
    const db = await getDb();
    await checkAndDowngradeAllPremiumUsers(db);

    // Seed temporary admin user if not already present
    const adminEmail = 'admin@diplomasenior.com';
    const existingAdmin = await db.get("SELECT id FROM users WHERE email = ?", adminEmail);
    const passwordHash = await bcrypt.hash('Admin@123456', 12);
    if (!existingAdmin) {
      await db.run(
        "INSERT INTO users (email, password_hash, full_name, mobile, role) VALUES (?, ?, ?, ?, ?)",
        [adminEmail, passwordHash, 'System Admin', '9999999999', 'admin']
      );
      console.log('✅ Temporary Admin Seeded: admin@diplomasenior.com / Admin@123456');
    } else {
      await db.run("UPDATE users SET password_hash = ?, role = 'admin' WHERE email = ?", [passwordHash, adminEmail]);
    }
  } catch (err) {
    console.error('Failed to run initial startup check:', err);
  }
})();
// Triggered reload after port release

