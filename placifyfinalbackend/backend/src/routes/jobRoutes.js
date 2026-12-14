const express = require('express');
const jobs = require('../controllers/jobController');
const { verifyToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Browsing jobs is public (the home page shows job numbers to visitors too).
// Everything that is personal or changes data needs a login.
// NOTE: '/mine' and '/recommended' must come BEFORE '/:id', otherwise Express
// would treat the word "mine" as a job id.
router.get('/', jobs.listJobs);
router.get('/mine', verifyToken, requireRole('recruiter'), jobs.myJobs);
router.get('/recommended', verifyToken, requireRole('student'), jobs.recommendedJobs);
router.get('/:id', jobs.getJob);
router.post('/', verifyToken, requireRole('recruiter'), jobs.createJob);
router.patch('/:id/status', verifyToken, requireRole('recruiter'), jobs.setJobStatus);

module.exports = router;
