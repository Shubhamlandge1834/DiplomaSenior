import 'dotenv/config';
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

const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(64).toString('hex');
const COOKIE_NAME = 'auth_token';
const NODE_ENV = process.env.NODE_ENV || 'development';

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
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit auth endpoints to 5 requests per windowMs
  message: 'Too many authentication attempts, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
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

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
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
      tenth_roll_no TEXT,
      tenth_marks INTEGER, -- Obtained out of 500
      total_marks INTEGER,
      obtained_marks INTEGER,
      percentage REAL,
      category TEXT,
      gender TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(user_id) REFERENCES users(id)
    );`);
    await db.exec(`CREATE TABLE IF NOT EXISTS password_resets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token TEXT UNIQUE NOT NULL,
      expires_at INTEGER NOT NULL,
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
    if (!pNames.includes('tenth_roll_no')) await db.exec("ALTER TABLE profiles ADD COLUMN tenth_roll_no TEXT");
    if (!pNames.includes('tenth_marks')) await db.exec("ALTER TABLE profiles ADD COLUMN tenth_marks INTEGER");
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
  return validator.escape(input.trim());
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

app.post('/api/auth/register', authLimiter, async (req, res) => {
  try {
    const { email, password, fullName, mobile, referralCode } = req.body;

    // Input validation
    if (!email || !password || !fullName || !mobile) {
      return res.status(400).json({ error: 'All fields are required' });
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

app.get('/api/auth/me', authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

// Profile endpoints
app.get('/api/profile', authMiddleware, async (req, res) => {
  const db = await getDb();
  const profile = await db.get('SELECT * FROM profiles WHERE user_id = ?', req.user.id);
  res.json({ profile: profile || null });
});


app.post('/api/profile', authMiddleware, async (req, res) => {
  const {
    diplomaCollege, diplomaStatus, passingYear, tenthRollNo, tenthMarks,
    totalMarks, obtainedMarks, percentage, category, gender
  } = req.body;

  // Basic validation - 10th marks and passing year are now mandatory for everyone
  if (!diplomaCollege || !diplomaStatus || !tenthRollNo || !tenthMarks || !passingYear || !category || !gender) {
    return res.status(400).json({ error: 'All mandatory fields (including 10th marks & year) are required' });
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
  await db.run(
    `INSERT INTO profiles (
      user_id, diploma_college, diploma_status, passing_year, tenth_roll_no, tenth_marks,
      total_marks, obtained_marks, percentage, category, gender, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id) DO UPDATE SET 
      diploma_college=excluded.diploma_college,
      diploma_status=excluded.diploma_status,
      passing_year=excluded.passing_year,
      tenth_roll_no=excluded.tenth_roll_no,
      tenth_marks=excluded.tenth_marks,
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
      tenthRollNo,
      tenthMarks || null,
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

// Password reset endpoints (email sending is stubbed via console)
app.post('/api/auth/request-reset', async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email required' });
  const db = await getDb();
  const user = await db.get('SELECT id FROM users WHERE email = ?', email);
  if (!user) return res.json({ ok: true }); // do not reveal
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + 60 * 60 * 1000; // 1h
  await db.run('INSERT INTO password_resets (user_id, token, expires_at) VALUES (?, ?, ?)', [user.id, token, expiresAt]);
  const base = process.env.FRONTEND_URL || 'http://localhost:5173';
  const link = `${base}/reset-password?token=${token}`;
  console.log('Password reset link:', link);
  res.json({ ok: true });
});

app.post('/api/auth/reset', async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) return res.status(400).json({ error: 'Token and password required' });
  const db = await getDb();
  const row = await db.get('SELECT pr.user_id, pr.expires_at FROM password_resets pr WHERE pr.token = ?', token);
  if (!row || Number(row.expires_at) < Date.now()) return res.status(400).json({ error: 'Invalid or expired token' });
  const passwordHash = await bcrypt.hash(password, 12);
  await db.run('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, row.user_id]);
  await db.run('DELETE FROM password_resets WHERE token = ?', token);
  res.json({ ok: true });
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
      SELECT u.id, u.email, u.full_name, u.mobile, u.created_at,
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
      SELECT p.*, u.full_name, u.email, u.mobile
      FROM payments p
      JOIN users u ON p.user_id = u.id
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

app.post('/api/admin/alert', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { targetGroup, message } = req.body; // targetGroup: 'passing_year', 'subscription', 'normal'
    // This is a mock implementation as no real email/SMS provider is configured in description
    console.log(`[ADMIN ALERT] Sending to ${targetGroup}: ${message}`);

    // In a real app, query users based on targetGroup and enqueue jobs

    res.json({ success: true, message: 'Alerts queued for delivery' });
  } catch (error) {
    console.error('Admin alert error:', error);
    res.status(500).json({ error: 'Failed to send alerts' });
  }
});

console.log(`Attempting to bind to port ${PORT}...`);
app.listen(PORT, '0.0.0.0', () => {
  console.log(`API running on http://localhost:${PORT}`);
});


