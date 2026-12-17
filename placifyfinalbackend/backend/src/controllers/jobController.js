// Everything about jobs: list, details, post, open/close, recommendations.
const pool = require('../config/db');

// The database view gives us snake_case columns and the skills as one text "React, CSS".
// This turns a row into the shape the React app uses.
function toJob(row) {
  return {
    id: row.job_id,
    title: row.title,
    company: row.company_name,
    type: row.job_type,
    location: row.location,
    stipend: row.stipend_per_month, // rupees per month (a number; the frontend formats it)
    openings: row.openings,
    logo: row.logo,
    description: row.description,
    status: row.status,
    deadline: row.deadline, // 'YYYY-MM-DD'
    skills: row.skills ? row.skills.split(', ') : [],
    applicants: row.applicants
  };
}

// Calls the stored procedure from Part 2 (it uses a CURSOR) so jobs whose
// deadline has passed are closed automatically before we show any list.
async function closeExpiredJobs() {
  await pool.query('CALL sp_close_expired_jobs(@closed)');
}

// Which company does this logged-in recruiter work for?
async function getRecruiter(userId) {
  const [rows] = await pool.query(
    'SELECT recruiter_id, company_id FROM recruiters WHERE user_id = ?',
    [userId]
  );
  return rows[0];
}

// GET /api/jobs?status=Active&type=Internship&search=react
async function listJobs(req, res, next) {
  try {
    await closeExpiredJobs();

    // Build the WHERE part step by step; values go in a separate array (safe from SQL injection)
    const conditions = [];
    const values = [];
    if (req.query.status) {
      conditions.push('status = ?');
      values.push(req.query.status);
    }
    if (req.query.type) {
      conditions.push('job_type = ?');
      values.push(req.query.type);
    }
    if (req.query.search) {
      conditions.push('(title LIKE ? OR company_name LIKE ? OR skills LIKE ?)');
      const like = `%${req.query.search}%`;
      values.push(like, like, like);
    }
    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

    const [rows] = await pool.query(
      `SELECT * FROM v_job_overview ${where} ORDER BY job_id DESC`,
      values
    );
    res.json(rows.map(toJob));
  } catch (err) {
    next(err);
  }
}

// GET /api/jobs/mine   (recruiter) - every job of the recruiter's company
async function myJobs(req, res, next) {
  try {
    await closeExpiredJobs();
    const recruiter = await getRecruiter(req.user.userId);
    const [rows] = await pool.query(
      `SELECT * FROM v_job_overview
        WHERE job_id IN (SELECT job_id FROM jobs WHERE company_id = ?)
        ORDER BY job_id DESC`,
      [recruiter.company_id]
    );
    res.json(rows.map(toJob));
  } catch (err) {
    next(err);
  }
}

// GET /api/jobs/recommended   (student) - uses sp_recommend_jobs (match % + pay band)
async function recommendedJobs(req, res, next) {
  try {
    await closeExpiredJobs();
    const [[student]] = await pool.query('SELECT student_id FROM students WHERE user_id = ?', [
      req.user.userId
    ]);
    // CALL returns [ [rows...], extraInfo ] - the rows are the first item
    const [result] = await pool.query('CALL sp_recommend_jobs(?)', [student.student_id]);
    res.json(
      result[0].map((r) => ({
        id: r.job_id,
        title: r.title,
        company: r.company_name,
        stipend: r.stipend_per_month,
        payBand: r.pay_band,
        matchPercent: Number(r.match_percent)
      }))
    );
  } catch (err) {
    next(err);
  }
}

// GET /api/jobs/:id
async function getJob(req, res, next) {
  try {
    const [rows] = await pool.query('SELECT * FROM v_job_overview WHERE job_id = ?', [
      req.params.id
    ]);
    if (rows.length === 0) return res.status(404).json({ message: 'Job not found' });
    res.json(toJob(rows[0]));
  } catch (err) {
    next(err);
  }
}

// POST /api/jobs   (recruiter)
// body: { title, type, location, stipend, openings, deadline: 'YYYY-MM-DD', description, skills: [] }
async function createJob(req, res, next) {
  const { title, type, location, description, deadline } = req.body;
  const stipend = Number(req.body.stipend) || 0;
  const openings = Number(req.body.openings);
  const skills = Array.isArray(req.body.skills) ? req.body.skills : [];

  // --- validate ---
  if (!title || String(title).trim().length < 3)
    return res.status(400).json({ message: 'Job title must be at least 3 characters' });
  if (!['Full-time', 'Part-time', 'Internship'].includes(type))
    return res.status(400).json({ message: 'Please choose a valid job type' });
  if (!location || !String(location).trim())
    return res.status(400).json({ message: 'Location is required' });
  if (!Number.isInteger(openings) || openings < 1)
    return res.status(400).json({ message: 'Openings must be a whole number of at least 1' });
  if (stipend < 0) return res.status(400).json({ message: 'Stipend cannot be negative' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(deadline || '')))
    return res.status(400).json({ message: 'Deadline must be a date (YYYY-MM-DD)' });
  if (!description || String(description).trim().length < 10)
    return res.status(400).json({ message: 'Description must be at least 10 characters' });

  const conn = await pool.getConnection();
  try {
    const recruiter = await getRecruiter(req.user.userId);

    await conn.beginTransaction();

    // The stored procedure inserts the job and hands back the new id + a message in OUT variables.
    await conn.query('CALL sp_post_job(?, ?, ?, ?, ?, ?, ?, ?, @job_id, @message)', [
      recruiter.recruiter_id,
      String(title).trim(),
      type,
      String(location).trim(),
      stipend,
      openings,
      String(description).trim(),
      deadline
    ]);
    const [[out]] = await conn.query('SELECT @job_id AS jobId, @message AS message');

    if (!out.jobId) {
      // the procedure/trigger refused (e.g. deadline in the past)
      await conn.rollback();
      return res.status(400).json({ message: out.message });
    }

    // Link each skill to the job. A skill that does not exist yet is created once.
    for (const name of skills) {
      const skillName = String(name).trim();
      if (!skillName) continue;
      await conn.query('INSERT IGNORE INTO skills (skill_name) VALUES (?)', [skillName]);
      await conn.query(
        'INSERT IGNORE INTO job_skills (job_id, skill_id) SELECT ?, skill_id FROM skills WHERE skill_name = ?',
        [out.jobId, skillName]
      );
    }

    await conn.commit();

    const [rows] = await pool.query('SELECT * FROM v_job_overview WHERE job_id = ?', [out.jobId]);
    res.status(201).json(toJob(rows[0]));
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

// PATCH /api/jobs/:id/status   (recruiter, own company only)
// body: { status: 'Active' | 'Closed' }  - if left out, the status is flipped
async function setJobStatus(req, res, next) {
  try {
    const recruiter = await getRecruiter(req.user.userId);
    const [rows] = await pool.query('SELECT status, company_id FROM jobs WHERE job_id = ?', [
      req.params.id
    ]);
    if (rows.length === 0) return res.status(404).json({ message: 'Job not found' });
    if (rows[0].company_id !== recruiter.company_id) {
      return res.status(403).json({ message: "You can only change your own company's jobs" });
    }

    const newStatus = req.body.status || (rows[0].status === 'Active' ? 'Closed' : 'Active');
    if (!['Active', 'Closed'].includes(newStatus))
      return res.status(400).json({ message: 'Status must be Active or Closed' });

    await pool.query('UPDATE jobs SET status = ? WHERE job_id = ?', [newStatus, req.params.id]);
    const [updated] = await pool.query('SELECT * FROM v_job_overview WHERE job_id = ?', [
      req.params.id
    ]);
    res.json(toJob(updated[0]));
  } catch (err) {
    next(err);
  }
}

// GET /api/skills - every skill name (for suggestions in the Post Job form)
async function listSkills(req, res, next) {
  try {
    const [rows] = await pool.query('SELECT skill_name FROM skills ORDER BY skill_name');
    res.json(rows.map((r) => r.skill_name));
  } catch (err) {
    next(err);
  }
}

module.exports = { listJobs, myJobs, recommendedJobs, getJob, createJob, setJobStatus, listSkills };
