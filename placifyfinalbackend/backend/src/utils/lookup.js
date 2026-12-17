// Small helpers that turn "the logged-in user id" into the student / recruiter row.
const pool = require('../config/db');

async function getStudent(userId) {
  const [rows] = await pool.query('SELECT student_id FROM students WHERE user_id = ?', [userId]);
  return rows[0];
}

async function getRecruiter(userId) {
  const [rows] = await pool.query(
    'SELECT recruiter_id, company_id FROM recruiters WHERE user_id = ?',
    [userId]
  );
  return rows[0];
}

module.exports = { getStudent, getRecruiter };
