// Applying to jobs, viewing applications, changing their status.
const pool = require('../config/db');
const { getStudent, getRecruiter } = require('../utils/lookup');

// A student's skills for a list of student ids, as { studentId: ['React', ...] }
async function skillsByStudent(studentIds) {
  const map = {};
  if (studentIds.length === 0) return map;
  const [rows] = await pool.query(
    `SELECT ss.student_id, s.skill_name FROM student_skills ss
       JOIN skills s ON s.skill_id = ss.skill_id
      WHERE ss.student_id IN (?) ORDER BY s.skill_name`,
    [studentIds]
  );
  rows.forEach((r) => {
    (map[r.student_id] = map[r.student_id] || []).push(r.skill_name);
  });
  return map;
}

// POST /api/applications   body: { jobId }   (student)
// The stored procedure sp_apply_to_job does all the checking and gives back a message.
async function apply(req, res, next) {
  try {
    const jobId = Number(req.body.jobId);
    if (!Number.isInteger(jobId)) return res.status(400).json({ message: 'jobId is required' });

    const student = await getStudent(req.user.userId);
    await pool.query('CALL sp_apply_to_job(?, ?, @message)', [jobId, student.student_id]);
    const [[out]] = await pool.query('SELECT @message AS message');

    if (out.message === 'Application submitted') {
      return res.status(201).json({ message: out.message });
    }
    const code = out.message === 'You have already applied to this job' ? 409 : 400;
    res.status(code).json({ message: out.message });
  } catch (err) {
    next(err);
  }
}

// GET /api/applications/mine   (student) - every application the student made
async function myApplications(req, res, next) {
  try {
    const student = await getStudent(req.user.userId);
    const [rows] = await pool.query(
      `SELECT a.application_id, a.job_id, a.status, a.applied_date,
              j.title, j.job_type, j.location, j.stipend_per_month, j.logo, c.company_name
         FROM applications a
         JOIN jobs j ON j.job_id = a.job_id
         JOIN companies c ON c.company_id = j.company_id
        WHERE a.student_id = ?
        ORDER BY a.application_id DESC`,
      [student.student_id]
    );
    res.json(
      rows.map((r) => ({
        id: r.application_id,
        jobId: r.job_id,
        status: r.status,
        appliedDate: r.applied_date,
        jobTitle: r.title,
        company: r.company_name,
        type: r.job_type,
        location: r.location,
        stipend: r.stipend_per_month,
        logo: r.logo
      }))
    );
  } catch (err) {
    next(err);
  }
}

// GET /api/applications/received?jobId=   (recruiter) - applicants to the company's jobs
async function receivedApplications(req, res, next) {
  try {
    const recruiter = await getRecruiter(req.user.userId);
    const values = [recruiter.company_id];
    let jobFilter = '';
    if (req.query.jobId) {
      jobFilter = 'AND a.job_id = ?';
      values.push(Number(req.query.jobId));
    }

    const [rows] = await pool.query(
      `SELECT a.application_id, a.job_id, a.status, a.applied_date, j.title,
              st.student_id, st.full_name, st.phone, st.enrollment_no, st.batch, st.cgpa,
              st.portfolio_url, st.resume_file_name, u.email, b.branch_name
         FROM applications a
         JOIN jobs j      ON j.job_id = a.job_id
         JOIN students st ON st.student_id = a.student_id
         JOIN users u     ON u.user_id = st.user_id
         LEFT JOIN branches b ON b.branch_id = st.branch_id
        WHERE j.company_id = ? ${jobFilter}
        ORDER BY a.application_id DESC`,
      values
    );

    const skills = await skillsByStudent([...new Set(rows.map((r) => r.student_id))]);

    res.json(
      rows.map((r) => ({
        id: r.application_id,
        jobId: r.job_id,
        jobTitle: r.title,
        status: r.status,
        appliedDate: r.applied_date,
        studentName: r.full_name,
        studentEmail: r.email,
        profile: {
          fullName: r.full_name,
          phone: r.phone || '',
          enrollmentNo: r.enrollment_no || '',
          branch: r.branch_name || '',
          batch: r.batch ? String(r.batch) : '',
          cgpa: r.cgpa !== null ? String(Number(r.cgpa)) : '',
          skills: skills[r.student_id] || [],
          portfolio: r.portfolio_url || '',
          resumeFileName: r.resume_file_name || ''
        }
      }))
    );
  } catch (err) {
    next(err);
  }
}

// PATCH /api/applications/:id/status   body: { status }   (recruiter, own company only)
async function updateStatus(req, res, next) {
  try {
    const id = Number(req.params.id);
    const recruiter = await getRecruiter(req.user.userId);

    // Is this application for a job of THIS recruiter's company?
    const [rows] = await pool.query(
      `SELECT j.company_id FROM applications a JOIN jobs j ON j.job_id = a.job_id
        WHERE a.application_id = ?`,
      [id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Application not found' });
    if (rows[0].company_id !== recruiter.company_id) {
      return res.status(403).json({ message: 'You can only change applications to your own jobs' });
    }

    await pool.query('CALL sp_update_application_status(?, ?, @message)', [id, req.body.status]);
    const [[out]] = await pool.query('SELECT @message AS message');

    // The procedure says 'Status changed from X to Y' on success; anything else is a refusal
    if (!out.message.startsWith('Status changed')) {
      return res.status(400).json({ message: out.message });
    }
    const [[app]] = await pool.query(
      'SELECT application_id AS id, status FROM applications WHERE application_id = ?',
      [id]
    );
    res.json({ id: app.id, status: app.status, message: out.message });
  } catch (err) {
    next(err);
  }
}

// POST /api/applications/job/:jobId/shortlist   body: { minMatch, minCgpa }   (recruiter)
// Uses sp_shortlist_candidates (cursor + transaction): shortlists everyone who reaches both limits.
async function autoShortlist(req, res, next) {
  try {
    const jobId = Number(req.params.jobId);
    const minMatch = Number(req.body.minMatch ?? 50);
    const minCgpa = Number(req.body.minCgpa ?? 7);
    if (!(minMatch >= 0 && minMatch <= 100))
      return res.status(400).json({ message: 'minMatch must be between 0 and 100' });
    if (!(minCgpa >= 0 && minCgpa <= 10))
      return res.status(400).json({ message: 'minCgpa must be between 0 and 10' });

    const recruiter = await getRecruiter(req.user.userId);
    const [rows] = await pool.query('SELECT company_id FROM jobs WHERE job_id = ?', [jobId]);
    if (rows.length === 0) return res.status(404).json({ message: 'Job not found' });
    if (rows[0].company_id !== recruiter.company_id) {
      return res.status(403).json({ message: 'You can only shortlist for your own jobs' });
    }

    await pool.query('CALL sp_shortlist_candidates(?, ?, ?, @count)', [jobId, minMatch, minCgpa]);
    const [[out]] = await pool.query('SELECT @count AS shortlisted');
    res.json({ shortlisted: out.shortlisted });
  } catch (err) {
    next(err);
  }
}

// GET /api/applications/:id/history - every status change (filled by the trigger)
// Allowed for the student who applied, or a recruiter of the job's company.
async function history(req, res, next) {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query(
      `SELECT a.student_id, j.company_id FROM applications a JOIN jobs j ON j.job_id = a.job_id
        WHERE a.application_id = ?`,
      [id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Application not found' });

    let allowed = false;
    if (req.user.role === 'student') {
      const student = await getStudent(req.user.userId);
      allowed = student.student_id === rows[0].student_id;
    } else {
      const recruiter = await getRecruiter(req.user.userId);
      allowed = recruiter.company_id === rows[0].company_id;
    }
    if (!allowed) return res.status(403).json({ message: 'You are not allowed to see this' });

    const [log] = await pool.query(
      `SELECT old_status, new_status, changed_at FROM application_status_log
        WHERE application_id = ? ORDER BY log_id`,
      [id]
    );
    res.json(log.map((l) => ({ from: l.old_status, to: l.new_status, at: l.changed_at })));
  } catch (err) {
    next(err);
  }
}

module.exports = {
  apply,
  myApplications,
  receivedApplications,
  updateStatus,
  autoShortlist,
  history
};
