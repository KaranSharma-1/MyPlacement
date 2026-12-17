// Register, login and "who am I" logic.
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

// Makes the login token. It carries who the user is, and is signed with JWT_SECRET
// so nobody can change it without the server noticing.
function makeToken(user) {
  return jwt.sign(
    { userId: user.user_id, role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// Loads the profile bits the frontend needs (name, company) for a user row.
async function buildUserResponse(user) {
  if (user.role === 'student') {
    const [rows] = await pool.query(
      'SELECT student_id, full_name FROM students WHERE user_id = ?',
      [user.user_id]
    );
    return {
      id: user.user_id,
      email: user.email,
      role: 'student',
      name: rows[0].full_name,
      studentId: rows[0].student_id
    };
  }
  const [rows] = await pool.query(
    `SELECT r.recruiter_id, r.full_name, c.company_id, c.company_name
       FROM recruiters r JOIN companies c ON c.company_id = r.company_id
      WHERE r.user_id = ?`,
    [user.user_id]
  );
  return {
    id: user.user_id,
    email: user.email,
    role: 'recruiter',
    name: rows[0].full_name,
    recruiterId: rows[0].recruiter_id,
    companyId: rows[0].company_id,
    companyName: rows[0].company_name
  };
}

// POST /api/auth/register   body: { name, email, password, role, companyName? }
async function register(req, res, next) {
  const { name, password, role, companyName } = req.body;
  const email = String(req.body.email || '')
    .trim()
    .toLowerCase();

  // --- validate (same rules as the React form, because the server must never trust the browser) ---
  if (!name || !String(name).trim())
    return res.status(400).json({ message: 'Full name is required' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ message: 'Please enter a valid email' });
  if (!password || String(password).length < 6)
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  if (!['student', 'recruiter'].includes(role))
    return res.status(400).json({ message: 'Please select an account type' });
  if (role === 'recruiter' && !(companyName && String(companyName).trim())) {
    return res.status(400).json({ message: 'Company name is required' });
  }

  // A transaction = all the inserts below succeed together, or none of them are saved.
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [existing] = await conn.query('SELECT user_id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      await conn.rollback();
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    // Never store the real password - only the bcrypt hash (10 = how many times it is scrambled)
    const hash = await bcrypt.hash(String(password), 10);
    const [userResult] = await conn.query(
      'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
      [email, hash, role]
    );
    const userId = userResult.insertId;

    if (role === 'student') {
      await conn.query('INSERT INTO students (user_id, full_name) VALUES (?, ?)', [
        userId,
        String(name).trim()
      ]);
    } else {
      // Reuse the company if it already exists (two recruiters can work for the same company)
      const company = String(companyName).trim();
      const [found] = await conn.query('SELECT company_id FROM companies WHERE company_name = ?', [
        company
      ]);
      let companyId;
      if (found.length > 0) {
        companyId = found[0].company_id;
      } else {
        const [c] = await conn.query('INSERT INTO companies (company_name) VALUES (?)', [company]);
        companyId = c.insertId;
      }
      await conn.query(
        'INSERT INTO recruiters (user_id, company_id, full_name, hr_email) VALUES (?, ?, ?, ?)',
        [userId, companyId, String(name).trim(), email]
      );
    }

    await conn.commit();

    const user = { user_id: userId, email, role };
    res.status(201).json({ token: makeToken(user), user: await buildUserResponse(user) });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release(); // always give the connection back to the pool
  }
}

// POST /api/auth/login   body: { email, password }
async function login(req, res, next) {
  try {
    const email = String(req.body.email || '')
      .trim()
      .toLowerCase();
    const password = String(req.body.password || '');
    if (!email || !password)
      return res.status(400).json({ message: 'Email and password are required' });

    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    const user = rows[0];

    // Same message for "no such email" and "wrong password", so attackers can't tell which emails exist
    const ok = user && (await bcrypt.compare(password, user.password_hash));
    if (!ok) return res.status(401).json({ message: 'Invalid email or password' });

    res.json({ token: makeToken(user), user: await buildUserResponse(user) });
  } catch (err) {
    next(err);
  }
}

// GET /api/auth/me   (needs a token) - lets the frontend restore the session after a page refresh
async function me(req, res, next) {
  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE user_id = ?', [req.user.userId]);
    if (rows.length === 0) return res.status(401).json({ message: 'Account no longer exists' });
    res.json({ user: await buildUserResponse(rows[0]) });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, me };
