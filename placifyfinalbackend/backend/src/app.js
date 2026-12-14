// Builds the Express app (kept separate from server.js so it is easy to test later).
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const pool = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const jobRoutes = require('./routes/jobRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const profileRoutes = require('./routes/profileRoutes');
const { listSkills } = require('./controllers/jobController');
const { verifyToken } = require('./middleware/auth');
const { getStats } = require('./controllers/statsController');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Hosting services (Render etc.) put a proxy in front of the app. Without this line every
// visitor would look like the same IP address to the rate limiter below.
app.set('trust proxy', 1);

app.use(helmet());   // adds safe security headers to every reply (hides "X-Powered-By: Express", etc.)

// FRONTEND_URL can hold several addresses separated by commas, e.g.
//   http://localhost:5173,https://placify.vercel.app
// Only these websites are allowed to call the API from a browser.
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173').split(',').map(url => url.trim());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());                                                          // read JSON request bodies

// Brute-force protection: one IP address may try login/register only so many times per 15 minutes.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT) || 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please wait a few minutes and try again.' }
});

app.get('/', (req, res) => res.json({ name: 'Placify API', status: 'UP' }));

// Health check - proves the server AND the database are working
app.get('/api/health', async (req, res) => {
  try {
    const [[u]] = await pool.query('SELECT COUNT(*) AS n FROM users');
    const [[j]] = await pool.query('SELECT COUNT(*) AS n FROM jobs');
    res.json({ status: 'UP', database: 'connected', users: u.n, jobs: j.n });
  } catch (err) {
    res.status(500).json({ status: 'DOWN', database: err.code || err.message });
  }
});

app.get('/api/stats', getStats);   // public numbers for the home page
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobRoutes);
app.get('/api/skills', verifyToken, listSkills);
app.use('/api/applications', applicationRoutes);
app.use('/api/profile', profileRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
