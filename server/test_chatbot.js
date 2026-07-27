import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

// Load environment variables for secrets
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.join(__dirname, 'data.sqlite');

async function runTests() {
  console.log('--- STARTING CHATBOT AND LIMITS INTEGRATION TESTS ---');
  console.log('Using Database Path:', dbPath);
  
  const db = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });

  // 1. Create/Ensure test user exists and has premium (silver) membership
  const email = 'test_silver_user@example.com';
  let user = await db.get('SELECT * FROM users WHERE email = ?', email);
  if (!user) {
    const hash = '$2a$12$HdGNTp0pOZuFJd3H.Y9N0OzQb9.yReuaUb/ooXKjZXojPMgbAgT9i';
    await db.run(
      'INSERT INTO users (email, password_hash, full_name, mobile, role) VALUES (?, ?, ?, ?, ?)',
      [email, hash, 'Test Silver User', '1112223333', 'premium']
    );
    user = await db.get('SELECT * FROM users WHERE email = ?', email);
    console.log('Created test silver user:', email);
  } else {
    await db.run('UPDATE users SET role = ? WHERE id = ?', ['premium', user.id]);
    console.log('Reset test silver user role to premium');
  }

  // Update session ID in the database to match our token payload
  const sessionId = 'test_session_123';
  await db.run('UPDATE users SET session_id = ? WHERE id = ?', [sessionId, user.id]);
  console.log('Updated user session_id in DB to:', sessionId);

  // Clear daily chat count for today for this user
  const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD
  await db.run('DELETE FROM daily_chat_counts WHERE user_id = ? AND date = ?', [user.id, today]);
  console.log('Cleared chat counts for today to start fresh.');

  // 2. Generate JWT token programmatically with correct payload
  console.log('Generating JWT Token...');
  const secret = process.env.JWT_SECRET || 'cf6beb0b2c5b00c5ae17ef28c21e164fe135e143e027565ee2bd25967596cbc7';
  const token = jwt.sign({ id: user.id, email: user.email, sessionId }, secret, {
    expiresIn: '7d',
    issuer: 'diploma-cutoff-api',
    audience: 'diploma-cutoff-frontend'
  });
  console.log('Token generated successfully.');

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };

  // Helper to send message and return response + type
  async function sendMessage(message, history = []) {
    const res = await fetch('http://localhost:4002/api/chat', {
      method: 'POST',
      headers,
      body: JSON.stringify({ message, history })
    });
    
    if (!res.ok) {
      return { status: res.status, error: await res.json() };
    }
    return { status: res.status, data: await res.json() };
  }

  // Helper to get daily count from DB
  async function getCount() {
    const record = await db.get('SELECT count FROM daily_chat_counts WHERE user_id = ? AND date = ?', [user.id, today]);
    return record ? record.count : 0;
  }

  // --- TEST 1: GREETING ---
  console.log('\n--- Test 1: Sending Greeting (Hello) ---');
  let countBefore = await getCount();
  console.log('Count before greeting:', countBefore);
  
  let chatRes = await sendMessage('Hello');
  console.log('Response Status:', chatRes.status);
  console.log('Response Answer:', chatRes.data?.answer);
  console.log('Response Type:', chatRes.data?.type);
  
  let countAfter = await getCount();
  console.log('Count after greeting:', countAfter);
  if (countBefore === countAfter && chatRes.data?.type === 'basic') {
    console.log('✅ Test 1 Passed: Greeting did NOT increment chat count and was marked basic!');
  } else {
    console.error('❌ Test 1 Failed: Greeting incremented chat count or was not basic.');
  }

  // --- TEST 2: PROGRESSIVE CUTOFF FLOW ---
  console.log('\n--- Test 2: Sending Progressive Cutoff Query ---');
  countBefore = await getCount();
  
  // Step 2a: Ask general cutoff
  console.log('Step 2a: Sending "What is the cutoff for COEP?"');
  let step1 = await sendMessage('What is the cutoff for COEP?');
  console.log('Response Answer:', step1.data?.answer);
  console.log('Response Type:', step1.data?.type);
  
  let countStep1 = await getCount();
  console.log('Count after Step 2a:', countStep1);
  if (countStep1 === countBefore && step1.data?.type === 'basic') {
    console.log('✅ Step 2a Passed: Department clarification request was free (basic).');
  } else {
    console.error('❌ Step 2a Failed.');
  }

  // Step 2b: Reply department (Mechanical)
  const history1 = [
    { role: 'user', content: 'What is the cutoff for COEP?' },
    { role: 'assistant', content: step1.data.answer }
  ];
  console.log('Step 2b: Replying "Mechanical"');
  let step2 = await sendMessage('Mechanical', history1);
  console.log('Response Answer:', step2.data?.answer);
  console.log('Response Type:', step2.data?.type);
  
  let countStep2 = await getCount();
  console.log('Count after Step 2b:', countStep2);
  if (countStep2 === countBefore && step2.data?.type === 'basic') {
    console.log('✅ Step 2b Passed: Category clarification request was free (basic).');
  } else {
    console.error('❌ Step 2b Failed.');
  }

  // Step 2c: Reply category (OBC)
  const history2 = [
    ...history1,
    { role: 'user', content: 'Mechanical' },
    { role: 'assistant', content: step2.data.answer }
  ];
  console.log('Step 2c: Replying "OBC"');
  let step3 = await sendMessage('OBC', history2);
  console.log('Response Answer (Truncated):', step3.data?.answer?.substring(0, 300) + '...');
  console.log('Response Type:', step3.data?.type);
  
  let countStep3 = await getCount();
  console.log('Count after Step 2c:', countStep3);
  if (countStep3 === countBefore + 1 && step3.data?.type === 'rag') {
    console.log('✅ Step 2c Passed: Final query executed RAG, incremented count, and was marked rag!');
  } else {
    console.error('❌ Step 2c Failed.');
  }

  // --- TEST 3: BEST COLLEGES FLOW ---
  console.log('\n--- Test 3: Best Colleges Comparison Flow ---');
  countBefore = await getCount();
  
  // Step 3a: Query
  console.log('Step 3a: Sending "which college is best in Pune?"');
  let comp1 = await sendMessage('which college is best in Pune?');
  console.log('Response Answer:', comp1.data?.answer);
  console.log('Response Type:', comp1.data?.type);
  
  let countComp1 = await getCount();
  console.log('Count after Step 3a:', countComp1);
  if (countComp1 === countBefore && comp1.data?.type === 'basic') {
    console.log('✅ Step 3a Passed: Department clarification request was free (basic).');
  } else {
    console.error('❌ Step 3a Failed.');
  }

  // Step 3b: Clarify Branch
  const historyComp1 = [
    { role: 'user', content: 'which college is best in Pune?' },
    { role: 'assistant', content: comp1.data.answer }
  ];
  console.log('Step 3b: Replying "Computer Engineering"');
  let comp2 = await sendMessage('Computer Engineering', historyComp1);
  console.log('Response Answer:', comp2.data?.answer);
  console.log('Response Type:', comp2.data?.type);
  
  let countComp2 = await getCount();
  console.log('Count after Step 3b:', countComp2);
  if (countComp2 === countBefore && comp2.data?.type === 'basic') {
    console.log('✅ Step 3b Passed: Criteria clarification request was free (basic).');
  } else {
    console.error('❌ Step 3b Failed.');
  }

  // Step 3c: Clarify Criteria
  const historyComp2 = [
    ...historyComp1,
    { role: 'user', content: 'Computer Engineering' },
    { role: 'assistant', content: comp2.data.answer }
  ];
  console.log('Step 3c: Replying "fees"');
  let comp3 = await sendMessage('fees', historyComp2);
  console.log('Response Answer (Truncated):', comp3.data?.answer?.substring(0, 500) + '...');
  console.log('Response Type:', comp3.data?.type);
  
  let countComp3 = await getCount();
  console.log('Count after Step 3c:', countComp3);
  if (countComp3 === countBefore + 1 && comp3.data?.type === 'rag') {
    console.log('✅ Step 3c Passed: Final query executed RAG, incremented count, and was marked rag!');
  } else {
    console.error('❌ Step 3c Failed.');
  }

  // --- TEST 4: DAILY LIMIT ENFORCEMENT ---
  console.log('\n--- Test 4: Enforcing daily limits on silver member ---');
  await db.run('UPDATE daily_chat_counts SET count = 60 WHERE user_id = ? AND date = ?', [user.id, today]);
  console.log('Set user count to 60 in the database.');
  
  console.log('Sending greeting "hello" when count = 60');
  let limitGreeting = await sendMessage('hello');
  console.log('Greeting Status:', limitGreeting.status);
  console.log('Greeting Answer:', limitGreeting.data?.answer);
  
  console.log('Sending RAG query "What is the cutoff for COEP Mechanical OBC?" when count = 60');
  let limitRag = await sendMessage('What is the cutoff for COEP Mechanical OBC?');
  console.log('RAG Query Status:', limitRag.status);
  console.log('RAG Query Error:', limitRag.error);
  
  if (limitGreeting.status === 200 && limitRag.status === 403) {
    console.log('✅ Test 4 Passed: Limits enforced correctly (greetings allowed, RAG blocked at 60 chats).');
  } else {
    console.error('❌ Test 4 Failed: Limit enforcement failed.');
  }

  // Clean up database updates
  await db.run('DELETE FROM daily_chat_counts WHERE user_id = ? AND date = ?', [user.id, today]);
  await db.close();
  console.log('\n--- TESTS COMPLETED ---');
}

runTests().catch(err => {
  console.error('Test Execution Error:', err);
});
