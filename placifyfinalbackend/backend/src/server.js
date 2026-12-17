// Entry point: loads .env, checks the settings, then starts listening.
require('dotenv').config();

// In production a missing or sample secret would let anyone forge login tokens,
// so the server refuses to start instead of running unsafely.
if (process.env.NODE_ENV === 'production') {
  const secret = process.env.JWT_SECRET || '';
  if (secret.length < 24 || secret.startsWith('change-this')) {
    console.error(
      'JWT_SECRET must be a long random text (24+ characters) in production. Server not started.'
    );
    process.exit(1);
  }
}

const app = require('./app');

const PORT = process.env.PORT || 8080; // hosting services provide PORT themselves
app.listen(PORT, () => console.log(`Placify API running on http://localhost:${PORT}`));
