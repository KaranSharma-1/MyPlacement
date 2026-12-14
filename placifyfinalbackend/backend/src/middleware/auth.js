// Two small middleware functions used to protect routes.
//   verifyToken  -> "is the person logged in?"   (reads the JWT from the Authorization header)
//   requireRole  -> "are they a student / recruiter?"
const jwt = require('jsonwebtoken');

function verifyToken(req, res, next) {
  // The frontend sends:  Authorization: Bearer <token>
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Please log in first' });
  }

  try {
    // jwt.verify throws if the token is fake or expired
    req.user = jwt.verify(token, process.env.JWT_SECRET);   // { userId, role, email }
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Session expired, please log in again' });
  }
}

// Usage:  router.post('/jobs', verifyToken, requireRole('recruiter'), createJob)
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You are not allowed to do this' });
    }
    next();
  };
}

module.exports = { verifyToken, requireRole };
