// Public numbers for the home page (no login needed, nothing personal in them).
const pool = require('../config/db');

// GET /api/stats
async function getStats(req, res, next) {
  try {
    const [[open]] = await pool.query(
      `SELECT COUNT(*) AS jobs, COUNT(DISTINCT company_id) AS companies
         FROM jobs WHERE status = 'Active' AND deadline >= CURDATE()`
    );
    const [[apps]] = await pool.query(
      `SELECT COUNT(*) AS total, COALESCE(SUM(status = 'Shortlisted'), 0) AS shortlisted FROM applications`
    );
    res.json({
      openJobs: open.jobs,
      companiesHiring: open.companies,
      applications: apps.total,
      shortlisted: Number(apps.shortlisted)
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getStats };
