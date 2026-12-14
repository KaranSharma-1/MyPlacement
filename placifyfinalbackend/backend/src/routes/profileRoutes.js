const express = require('express');
const profile = require('../controllers/profileController');
const { verifyToken, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(verifyToken);

router.get('/student', requireRole('student'), profile.getStudentProfile);
router.put('/student', requireRole('student'), profile.saveStudentProfile);
router.get('/company', requireRole('recruiter'), profile.getCompanyProfile);
router.put('/company', requireRole('recruiter'), profile.saveCompanyProfile);

module.exports = router;
