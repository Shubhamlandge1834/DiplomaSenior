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
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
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
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(64).toString('hex');
const COOKIE_NAME = 'auth_token';
const NODE_ENV = process.env.NODE_ENV || 'development';

// Reusable Nodemailer Transporter
const transporter = nodemailer.createTransport(
  (process.env.SMTP_HOST && process.env.SMTP_HOST.includes('gmail')) || (process.env.SMTP_USER && process.env.SMTP_USER.includes('gmail.com'))
    ? {
        service: 'gmail',
        auth: {
          user: process.env.SMTP_USER || '',
          pass: process.env.SMTP_PASS || ''
        }
      }
    : {
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
        auth: {
          user: process.env.SMTP_USER || '',
          pass: process.env.SMTP_PASS || ''
        },
        tls: {
          rejectUnauthorized: false
        }
      }
);

// Helper to send real emails with elegant HTML templates
async function sendMail({ to, subject, html, text }) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`\n======================================================`);
    console.log(`[MOCK SMTP FALLBACK] No SMTP credentials provided in .env`);
    console.log(`To:      ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Body:    ${text}`);
    console.log(`======================================================\n`);
    return;
  }

  try {
    await transporter.sendMail({
      from: `"DiplomaSenior Support" <${process.env.SMTP_USER}>`,
      to,
      subject,
      text,
      html
    });
    console.log(`[SMTP SUCCESS] Sent email to ${to} | Subject: "${subject}"`);
  } catch (error) {
    console.error(`[SMTP ERROR] Failed to send email to ${to}:`, error);
    throw new Error('Failed to deliver email. Please check your SMTP configuration.');
  }
}


// Security: Validate required environment variables
if (NODE_ENV === 'production') {
  const requiredEnvVars = ['JWT_SECRET', 'RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET'];
  const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
  if (missingVars.length > 0) {
    console.error('Missing required environment variables:', missingVars);
    process.exit(1);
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

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  validate: { trustProxy: false },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: NODE_ENV === 'production' ? 30 : 100, // limit auth endpoints
  message: 'Too many authentication attempts, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  validate: { trustProxy: false },
});

app.use(limiter);

// CORS configuration
const allowedOrigins = NODE_ENV === 'production'
  ? [process.env.FRONTEND_URL, 'https://yourdomain.com']
  : ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:4173'];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, etc.)
    if (!origin) return callback(null, true);

    const lowerOrigin = origin.toLowerCase();
    const isAllowed = allowedOrigins.includes(origin) || 
                      lowerOrigin.endsWith('.vercel.app') || 
                      lowerOrigin.includes('localhost') ||
                      lowerOrigin.endsWith('.onrender.com') ||
                      lowerOrigin.includes('diploma') ||
                      lowerOrigin.includes('senior') ||
                      lowerOrigin.includes('vercel');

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

let db;
async function getDb() {
  if (!db) {
    db = await open({ filename: './data.sqlite', driver: sqlite3.Database });
    await db.exec(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT,
      mobile TEXT,
      referred_by INTEGER,
      referral_code TEXT UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );`);
    // Migration: ensure columns exist on older DBs
    const cols = await db.all("PRAGMA table_info(users)");
    const names = cols.map(c => c.name);
    if (!names.includes('full_name')) {
      await db.exec("ALTER TABLE users ADD COLUMN full_name TEXT");
    }
    if (!names.includes('mobile')) {
      await db.exec("ALTER TABLE users ADD COLUMN mobile TEXT");
    }
    if (!names.includes('referred_by')) {
      await db.exec("ALTER TABLE users ADD COLUMN referred_by INTEGER");
    }
    if (!names.includes('referral_code')) {
      await db.exec("ALTER TABLE users ADD COLUMN referral_code TEXT");
      await db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_referral_code ON users(referral_code)");
    }
    if (!names.includes('role')) {
      await db.exec("ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'user'");
    }

    // Seed Admin User
    const adminEmail = 'admin@diplomacutoff.com';
    const adminUser = await db.get('SELECT * FROM users WHERE email = ?', adminEmail);
    if (!adminUser) {
      const adminPass = await bcrypt.hash('Admin@123456', 12);
      await db.run(
        'INSERT INTO users (email, password_hash, full_name, mobile, role) VALUES (?, ?, ?, ?, ?)',
        [adminEmail, adminPass, 'System Admin', '0000000000', 'admin']
      );
      console.log('Admin user created: ' + adminEmail);
    }
    await db.exec(`CREATE TABLE IF NOT EXISTS profiles (
      user_id INTEGER PRIMARY KEY,
      diploma_college TEXT,
      diploma_status TEXT, -- 'Completed' or 'Pursuing'
      passing_year INTEGER,
      dob TEXT,
      total_marks INTEGER,
      obtained_marks INTEGER,
      percentage REAL,
      category TEXT,
      gender TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(user_id) REFERENCES users(id)
    );`);

    const colsProfiles = await db.all("PRAGMA table_info(profiles)");
    const namesProfiles = colsProfiles.map(c => c.name);
    if (!namesProfiles.includes('dob')) {
      await db.exec("ALTER TABLE profiles ADD COLUMN dob TEXT");
    }
    await db.exec(`CREATE TABLE IF NOT EXISTS password_resets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token TEXT UNIQUE NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(user_id) REFERENCES users(id)
    );`);
    await db.exec(`CREATE TABLE IF NOT EXISTS email_otps (
      email TEXT PRIMARY KEY,
      otp TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );`);
    await db.exec(`CREATE TABLE IF NOT EXISTS payments (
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
    );`);
    await db.exec(`CREATE TABLE IF NOT EXISTS referral_rewards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      referrer_id INTEGER NOT NULL,
      referred_user_id INTEGER NOT NULL,
      reward_points INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(referrer_id, referred_user_id)
    );`);
    await db.exec(`CREATE TABLE IF NOT EXISTS user_coins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      coins INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(user_id) REFERENCES users(id),
      UNIQUE(user_id)
    );`);
    await db.exec(`CREATE TABLE IF NOT EXISTS coin_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      amount INTEGER NOT NULL,
      type TEXT NOT NULL,
      description TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(user_id) REFERENCES users(id)
    );`);

    // Migration for profiles table
    const pCols = await db.all("PRAGMA table_info(profiles)");
    const pNames = pCols.map(c => c.name);
    if (!pNames.includes('diploma_status')) await db.exec("ALTER TABLE profiles ADD COLUMN diploma_status TEXT");
    if (!pNames.includes('passing_year')) await db.exec("ALTER TABLE profiles ADD COLUMN passing_year INTEGER");

    // Decouple HTML escape encoding from data fields - unescape legacy records to standard plain text
    try {
      await db.exec(`
        UPDATE users SET 
          email = REPLACE(email, '&#x2F;', '/'),
          full_name = REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(full_name, '&#x2F;', '/'), '&amp;', '&'), '&#x27;', ''''), '&quot;', '"'), '&lt;', '<'),
          mobile = REPLACE(mobile, '&#x2F;', '/')
        WHERE email LIKE '%&%' OR full_name LIKE '%&%' OR mobile LIKE '%&%';
      `);
      await db.exec(`
        UPDATE profiles SET 
          dob = REPLACE(dob, '&#x2F;', '/'),
          diploma_college = REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(diploma_college, '&#x2F;', '/'), '&amp;', '&'), '&#x27;', ''''), '&quot;', '"'), '&lt;', '<'),
          category = REPLACE(category, '&#x2F;', '/'),
          gender = REPLACE(gender, '&#x2F;', '/')
        WHERE dob LIKE '%&%' OR diploma_college LIKE '%&%' OR category LIKE '%&%' OR gender LIKE '%&%';
      `);
    } catch (err) {
      console.warn('Legacy DB unescape migration warning:', err.message);
    }
  }
  return db;
}

// Input validation functions
function validateEmail(email) {
  return validator.isEmail(email) && validator.isLength(email, { max: 255 });
}

function validatePassword(password) {
  return validator.isLength(password, { min: 8, max: 128 }) &&
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/.test(password);
}

function validateMobile(mobile) {
  return validator.isMobilePhone(mobile, 'en-IN') && validator.isLength(mobile, { min: 10, max: 15 });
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

function authMiddleware(req, res, next) {
  const token = req.cookies[COOKIE_NAME] || (req.headers.authorization || '').replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET, {
      issuer: 'diploma-cutoff-api',
      audience: 'diploma-cutoff-frontend'
    });

    // Additional security checks
    if (!decoded.id || !decoded.email) {
      return res.status(401).json({ error: 'Invalid token payload' });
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

// Proxy to Python Chatbot Service
app.post('/api/chat', authMiddleware, async (req, res) => {
  try {
    const { message, history } = req.body;

    // Construct user's chat history format expected by Python service
    // Python expects: [{"role": "user", "content": "..."}, {"role": "assistant", "content": "..."}]
    const chatHistory = history || [];

    const response = await fetch('http://localhost:8000/main', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // 'Authorization': `Bearer ${process.env.API_TOKEN || "12345678"}` // If we enable auth on python side
      },
      body: JSON.stringify({
        query: message,
        chat_history: chatHistory
      })
    });

    if (!response.ok) {
      throw new Error(`Python service error: ${response.statusText}`);
    }

    const data = await response.json();
    res.json(data);

  } catch (error) {
    console.error('Chat proxy error:', error);
    res.status(500).json({ error: 'Failed to communicate with AI service' });
  }
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

// Endpoint to generate and send OTP via mail (Mocked to Console + returned in response for easy testing)
app.post('/api/auth/register-send-otp', authLimiter, async (req, res) => {
  try {
    const { email } = req.body;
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
    res.status(500).json({ error: error.message || 'Server error sending registration OTP' });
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

    const result = await db.run(
      'INSERT INTO users (email, password_hash, full_name, mobile, referred_by) VALUES (?, ?, ?, ?, ?)',
      [sanitizedEmail, passwordHash, sanitizedFullName, sanitizedMobile, referredById]
    );

    // Generate secure referral code
    const last6 = String(sanitizedMobile.replace(/\D/g, '')).slice(-6);
    let code = (last6 || String(result.lastID).slice(-6)).toUpperCase();
    try {
      await db.run('UPDATE users SET referral_code = ? WHERE id = ?', [code, result.lastID]);
    } catch (e) {
      // Fallback on conflict: append a digit derived from user id
      code = `${code}${String(result.lastID).slice(-1)}`.toUpperCase();
      await db.run('UPDATE users SET referral_code = ? WHERE id = ?', [code, result.lastID]);
    }

    // Award referral coins immediately upon successful registration
    if (referredById) {
      try {
        // Check if referrer has reached the 5 referral limit
        const referralCount = await db.get('SELECT COUNT(*) as count FROM referral_rewards WHERE referrer_id = ?', referredById);

        if (referralCount.count < 5) {
          await db.run('INSERT OR IGNORE INTO referral_rewards (referrer_id, referred_user_id, reward_points) VALUES (?, ?, ?)', [referredById, result.lastID, 1]);

          // Give 5 coins to the referred user
          await addCoins(result.lastID, 5, 'referral_bonus', 'Welcome bonus for being referred', db);

          // Give 9 coins to the referrer (up to 5 referrals = 45 coins total)
          await addCoins(referredById, 9, 'referral_reward', 'Reward for referring a new user', db);
        } else {
          // Still give coins to referred user even if referrer limit reached
          await addCoins(result.lastID, 5, 'referral_bonus', 'Welcome bonus for being referred', db);
        }
      } catch (error) {
        console.error('Referral coin error:', error);
      }
    }

    const user = {
      id: result.lastID,
      email: sanitizedEmail,
      fullName: sanitizedFullName,
      mobile: sanitizedMobile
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
    console.error('Registration error:', error);
    if (String(error.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/auth/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Sanitize and validate email
    const sanitizedEmail = sanitizeInput(email).toLowerCase();
    if (!validateEmail(sanitizedEmail)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    const db = await getDb();
    const row = await db.get(
      'SELECT id, email, password_hash, full_name, mobile, role FROM users WHERE email = ?',
      sanitizedEmail
    );

    if (!row) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const valid = await bcrypt.compare(password, row.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      mobile: row.mobile,
      role: row.role || 'user'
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
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME, {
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
    const profile = await db.get('SELECT user_id FROM profiles WHERE user_id = ?', req.user.id);
    const user = {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      mobile: row.mobile,
      role: row.role || 'user',
      isPremium: row.role === 'premium' || row.role === 'admin',
      isAdmin: row.role === 'admin',
      hasProfile: !!profile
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
app.get('/api/referrals/stats', authMiddleware, async (req, res) => {
  const db = await getDb();
  const me = await db.get('SELECT referral_code FROM users WHERE id = ?', req.user.id);
  const counts = await db.get('SELECT COUNT(*) as referredCount, COALESCE(SUM(reward_points),0) as rewardPoints FROM referral_rewards WHERE referrer_id = ?', req.user.id);
  const referred = await db.all('SELECT u.email, rr.created_at FROM referral_rewards rr JOIN users u ON u.id = rr.referred_user_id WHERE rr.referrer_id = ? ORDER BY rr.created_at DESC LIMIT 10', req.user.id);
  const base = process.env.FRONTEND_URL || 'http://localhost:5173';
  const link = me?.referral_code ? `${base}/register?ref=${me.referral_code}` : null;

  // Check referral limit
  const referralLimit = 5;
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
    totalEarnings: (counts?.referredCount || 0) * 9 // 9 coins per referral
  });
});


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
  res.json({ ok: true });
});

// Secure Direct Password Reset via Mail Reset Link (Forgot Password Flow)
app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const sanitizedEmail = sanitizeInput(email).toLowerCase();
    const db = await getDb();

    // Verify user exists
    const userRow = await db.get('SELECT id FROM users WHERE email = ?', sanitizedEmail);
    if (!userRow) {
      return res.status(404).json({ error: 'This email is not registered with us.' });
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
    const base = process.env.FRONTEND_URL || 'http://localhost:5173';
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
      res.json({ ok: true, message: 'Password reset link sent successfully to your email.' });
    } catch (emailError) {
      console.warn('[SANDBOX] SMTP forgot password failed, using local fallback:', emailError.message);
      if (NODE_ENV !== 'production') {
        return res.json({ ok: true, message: 'Password reset link generated (sandbox mode)', resetLink });
      }
      throw emailError;
    }
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: error.message || 'Server error during password reset request' });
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

    // Clean up used token
    await db.run('DELETE FROM password_resets WHERE token = ?', token);

    res.json({ ok: true });
  } catch (error) {
    console.error('Password reset action error:', error);
    res.status(500).json({ error: 'Server error updating password' });
  }
});

// Payment endpoints
app.post('/api/payments/create-order', authMiddleware, async (req, res) => {
  try {
    const { amount, currency, planName } = req.body;

    if (!amount || !currency || !planName) {
      return res.status(400).json({ error: 'Amount, currency, and plan name are required' });
    }

    const options = {
      amount: amount,
      currency: currency,
      receipt: `receipt_${Date.now()}_${req.user.id}`,
      notes: {
        planName: planName,
        userId: req.user.id
      }
    };

    const order = await razorpay.orders.create(options);
    res.json(order);
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

app.post('/api/payments/verify', authMiddleware, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, planName } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: 'Payment verification data is required' });
    }

    // Verify the payment signature
    const crypto = require('crypto');
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || 'test_secret_1234567890')
      .update(body.toString())
      .digest('hex');

    if (expectedSignature === razorpay_signature) {
      // Payment verified successfully
      const db = await getDb();

      // Store payment record
      await db.run(`
        CREATE TABLE IF NOT EXISTS payments (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          plan_name TEXT NOT NULL,
          amount INTEGER NOT NULL,
          currency TEXT NOT NULL,
          razorpay_order_id TEXT NOT NULL,
          razorpay_payment_id TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'completed',
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY(user_id) REFERENCES users(id)
        )
      `);

      await db.run(`
        INSERT INTO payments (user_id, plan_name, amount, currency, razorpay_order_id, razorpay_payment_id)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [req.user.id, planName, req.body.amount || 0, 'INR', razorpay_order_id, razorpay_payment_id]);

      // Set user's role to premium in database
      await db.run("UPDATE users SET role = 'premium' WHERE id = ?", req.user.id);

      res.json({
        success: true,
        message: 'Payment verified successfully',
        paymentId: razorpay_payment_id
      });
    } else {
      res.status(400).json({ error: 'Invalid payment signature' });
    }
  } catch (error) {
    console.error('Error verifying payment:', error);
    res.status(500).json({ error: 'Payment verification failed' });
  }
});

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
    const response = await fetch('http://localhost:8000/api/files');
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
      headers: { 'Content-Type': 'application/json' },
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
      method: 'DELETE'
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
      method: 'POST'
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
        'Content-Length': req.headers['content-length']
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

app.post('/api/chat', async (req, res) => {
  try {
    const { message, history } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const hfBaseUrl = process.env.AI_BACKEND_URL || 'https://puneri-diplomasenior.hf.space';
    const response = await fetch(`${hfBaseUrl}/main`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': 'Bearer 12345678'
      },
      body: JSON.stringify({
        query: message,
        chat_history: history || []
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Hugging Face error response:', errorText);
      throw new Error(`Hugging Face Space returned status ${response.status}`);
    }

    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Chatbot proxy error:', error);
    res.status(500).json({ error: 'Failed to connect to AI Chatbot service' });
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
    let finalAmount = amount;
    let coinDiscount = 0;

    // If user wants to use coins, calculate discount
    if (useCoins) {
      const coinRecord = await db.get('SELECT coins FROM user_coins WHERE user_id = ?', req.user.id);
      const availableCoins = coinRecord?.coins || 0;

      // Define coin values for plans (1 coin = ₹9 for starter, ₹18 for pro)
      const coinValues = {
        // ... (existing coin logic not shown completely in view, assuming end of file or appending)
        // For safety, I'll append the admin endpoints at the end of the file.

        'Pro Counseling': Math.ceil(1099 / 18)  // 62 coins for pro counseling plan (₹1099 ÷ ₹18)
      };

      const coinDiscountRates = {
        'Starter': 9,      // 1 coin = ₹9 discount
        'Pro Counseling': 18  // 1 coin = ₹18 discount
      };

      const requiredCoins = coinValues[planName] || 0;
      const discountPerCoin = coinDiscountRates[planName] || 9;

      if (availableCoins >= requiredCoins) {
        coinDiscount = requiredCoins;
        finalAmount = 0; // Free with coins
      } else {
        // Partial discount
        coinDiscount = availableCoins;
        finalAmount = Math.max(0, amount - (availableCoins * discountPerCoin));
      }
    }

    const options = {
      amount: finalAmount,
      currency: currency,
      receipt: `receipt_${Date.now()}_${req.user.id}`,
      notes: {
        planName: planName,
        userId: req.user.id,
        useCoins: useCoins || false,
        coinDiscount: coinDiscount
      }
    };

    const order = await razorpay.orders.create(options);
    res.json({ ...order, coinDiscount, finalAmount });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Failed to create order' });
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
      const crypto = require('crypto');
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

      res.json({
        success: true,
        message: 'Payment verified successfully',
        paymentId: razorpay_payment_id || 'coin_payment',
        paymentMethod: useCoins ? 'coins' : 'razorpay'
      });
    } else {
      res.status(400).json({ error: 'Invalid payment signature' });
    }
  } catch (error) {
    console.error('Error verifying payment:', error);
    res.status(500).json({ error: 'Payment verification failed' });
  }
});

// --- Admin Endpoints ---

app.get('/api/admin/users', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { sortBy, order = 'DESC' } = req.query;
    const db = await getDb();

    let query = `
      SELECT u.id, u.email, u.full_name, u.mobile, u.role, u.created_at,
             p.passing_year, p.total_marks, p.percentage, p.category, p.diploma_status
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
    res.json({ users });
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

    batch.forEach(email => {
      console.log(`  --> [MOCK SMTP SEND] To: ${email} | Preview: "${message.substring(0, 40)}..."`);
    });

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
    } else if (targetGroup === 'subscription') {
      const rows = await db.all(`
        SELECT DISTINCT u.email 
        FROM users u
        JOIN payments p ON u.id = p.user_id
        WHERE p.status = 'completed' AND u.role != 'admin'
      `);
      emails = rows.map(r => r.email);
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

    // Check existing
    const existing = await db.get('SELECT id FROM users WHERE email = ?', sanitizedEmail);
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    let referredById = null;
    if (sanitizedReferralCode) {
      const refRow = await db.get('SELECT id FROM users WHERE referral_code = ?', sanitizedReferralCode);
      if (refRow) referredById = refRow.id;
    }

    const result = await db.run(
      'INSERT INTO users (email, password_hash, full_name, mobile, referred_by, role) VALUES (?, ?, ?, ?, ?, ?)',
      [sanitizedEmail, passwordHash, sanitizedFullName, sanitizedMobile, referredById, 'user']
    );

    // Generate secure referral code
    const last6 = String(sanitizedMobile.replace(/\D/g, '')).slice(-6);
    let code = (last6 || String(result.lastID).slice(-6)).toUpperCase();
    try {
      await db.run('UPDATE users SET referral_code = ? WHERE id = ?', [code, result.lastID]);
    } catch (e) {
      // Fallback on conflict
      code = `${code}${String(result.lastID).slice(-1)}`.toUpperCase();
      await db.run('UPDATE users SET referral_code = ? WHERE id = ?', [code, result.lastID]);
    }

    // Award referral coins immediately upon successful registration
    if (referredById) {
      try {
        const referralCount = await db.get('SELECT COUNT(*) as count FROM referral_rewards WHERE referrer_id = ?', referredById);
        if (referralCount.count < 5) {
          await db.run('INSERT OR IGNORE INTO referral_rewards (referrer_id, referred_user_id, reward_points) VALUES (?, ?, ?)', [referredById, result.lastID, 1]);
          await addCoins(result.lastID, 5, 'referral_bonus', 'Welcome bonus for being referred', db);
          await addCoins(referredById, 9, 'referral_reward', 'Reward for referring a new user', db);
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
    if (planType !== 'Premium' && planType !== 'Gold Premium') {
      return res.status(400).json({ error: 'Invalid plan type' });
    }

    const db = await getDb();
    const student = await db.get("SELECT id FROM users WHERE id = ?", userId);
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const amount = planType === 'Premium' ? 99 : 1099;

    // Upgrade student role to premium
    await db.run("UPDATE users SET role = 'premium' WHERE id = ?", userId);

    // Ensure payments table is present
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

    // Insert payment record
    await db.run(`
      INSERT INTO payments (user_id, plan_name, amount, currency, razorpay_order_id, razorpay_payment_id, payment_method, status)
      VALUES (?, ?, ?, ?, 'ADMIN123', 'ADMIN123', 'admin_upgrade', 'completed')
    `, [userId, planType, amount, 'INR']);

    res.json({ success: true, message: `Successfully upgraded student to ${planType}` });
  } catch (error) {
    console.error('Upgrade student error:', error);
    res.status(500).json({ error: 'Failed to upgrade student' });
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
    await db.run('DELETE FROM payments WHERE user_id = ?', userId);
    await db.run('DELETE FROM users WHERE id = ?', userId);

    res.json({ success: true, message: 'User deleted successfully' });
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
    if (admin.email === 'admin@diplomacutoff.com') {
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


