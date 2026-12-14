const express = require('express');
const apps = require('../controllers/applicationController');
const { verifyToken, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(verifyToken);

router.post('/', requireRole('student'), apps.apply);
router.get('/mine', requireRole('student'), apps.myApplications);
router.get('/received', requireRole('recruiter'), apps.receivedApplications);
router.post('/job/:jobId/shortlist', requireRole('recruiter'), apps.autoShortlist);
router.patch('/:id/status', requireRole('recruiter'), apps.updateStatus);
router.get('/:id/history', apps.history);

module.exports = router;
