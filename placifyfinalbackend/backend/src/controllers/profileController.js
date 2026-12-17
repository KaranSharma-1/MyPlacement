// Student profile and company profile (read + save).
const pool = require('../config/db');
const { getStudent, getRecruiter } = require('../utils/lookup');

// Empty text from a form becomes NULL in the database.
const orNull = (v) =>
  v === undefined || v === null || String(v).trim() === '' ? null : String(v).trim();

// Reads one student's full profile (joins users + branches + skills).
async function loadStudentProfile(studentId) {
  const [rows] = await pool.query(
    `SELECT st.*, u.email, b.branch_name
       FROM students st
       JOIN users u ON u.user_id = st.user_id
       LEFT JOIN branches b ON b.branch_id = st.branch_id
      WHERE st.student_id = ?`,
    [studentId]
  );
  const [skillRows] = await pool.query(
    `SELECT s.skill_name FROM student_skills ss JOIN skills s ON s.skill_id = ss.skill_id
      WHERE ss.student_id = ? ORDER BY s.skill_name`,
    [studentId]
  );
  const r = rows[0];
  return {
    fullName: r.full_name,
    email: r.email,
    phone: r.phone || '',
    enrollmentNo: r.enrollment_no || '',
    branch: r.branch_name || '',
    batch: r.batch ? String(r.batch) : '',
    cgpa: r.cgpa !== null ? String(Number(r.cgpa)) : '',
    skills: skillRows.map((s) => s.skill_name),
    portfolio: r.portfolio_url || '',
    resumeFileName: r.resume_file_name || ''
  };
}

// GET /api/profile/student
async function getStudentProfile(req, res, next) {
  try {
    const student = await getStudent(req.user.userId);
    res.json(await loadStudentProfile(student.student_id));
  } catch (err) {
    next(err);
  }
}

// PUT /api/profile/student
// body: { fullName, phone, enrollmentNo, branch (full name like 'Information Technology'), batch, cgpa, skills[], portfolio, resumeFileName }
async function saveStudentProfile(req, res, next) {
  const b = req.body;
  const phoneDigits = String(b.phone || '').replace(/\D/g, '');
  const phone =
    phoneDigits.length === 12 && phoneDigits.startsWith('91') ? phoneDigits.slice(2) : phoneDigits;
  const cgpa = orNull(b.cgpa);
  const batch = orNull(b.batch);
  const enrollmentNo = orNull(b.enrollmentNo);
  const portfolio = orNull(b.portfolio);
  const skills = Array.isArray(b.skills) ? b.skills : [];

  // --- validate (empty optional fields are allowed) ---
  if (!orNull(b.fullName)) return res.status(400).json({ message: 'Full name is required' });
  if (phone && phone.length !== 10)
    return res.status(400).json({ message: 'Enter a valid 10-digit phone number' });
  if (enrollmentNo && !/^[A-Za-z0-9]{6,15}$/.test(enrollmentNo))
    return res
      .status(400)
      .json({ message: 'Enter a valid enrollment number (6-15 letters/digits)' });
  if (cgpa !== null && !(Number(cgpa) >= 0 && Number(cgpa) <= 10))
    return res.status(400).json({ message: 'CGPA must be between 0 and 10' });
  if (batch !== null && !/^\d{4}$/.test(batch))
    return res.status(400).json({ message: 'Batch must be a 4-digit year' });
  if (portfolio !== null && !/^https?:\/\/\S+$/.test(portfolio))
    return res
      .status(400)
      .json({ message: 'Portfolio must be a link starting with http:// or https://' });

  const conn = await pool.getConnection();
  try {
    const student = await getStudent(req.user.userId);

    // branch name -> branch_id
    let branchId = null;
    if (orNull(b.branch)) {
      const [br] = await conn.query('SELECT branch_id FROM branches WHERE branch_name = ?', [
        b.branch
      ]);
      if (br.length === 0) return res.status(400).json({ message: 'Unknown branch' });
      branchId = br[0].branch_id;
    }

    await conn.beginTransaction();
    await conn.query(
      `UPDATE students SET full_name = ?, phone = ?, enrollment_no = ?, branch_id = ?, batch = ?,
              cgpa = ?, portfolio_url = ?, resume_file_name = ?
        WHERE student_id = ?`,
      [
        String(b.fullName).trim(),
        phone || null,
        enrollmentNo,
        branchId,
        batch,
        cgpa,
        portfolio,
        orNull(b.resumeFileName),
        student.student_id
      ]
    );

    // Replace the student's skills: delete the old links, add the new ones
    await conn.query('DELETE FROM student_skills WHERE student_id = ?', [student.student_id]);
    for (const name of skills) {
      const skillName = String(name).trim();
      if (!skillName) continue;
      await conn.query('INSERT IGNORE INTO skills (skill_name) VALUES (?)', [skillName]);
      await conn.query(
        'INSERT IGNORE INTO student_skills (student_id, skill_id) SELECT ?, skill_id FROM skills WHERE skill_name = ?',
        [student.student_id, skillName]
      );
    }
    await conn.commit();

    res.json(await loadStudentProfile(student.student_id));
  } catch (err) {
    await conn.rollback();
    // 1062 = duplicate value in a UNIQUE column (enrollment number already used)
    if (err.errno === 1062)
      return res.status(409).json({ message: 'This enrollment number is already registered' });
    next(err);
  } finally {
    conn.release();
  }
}

// ---------------- company profile ----------------
function toCompany(r) {
  return {
    companyName: r.company_name,
    industry: r.industry || '',
    companySize: r.company_size || '',
    website: r.website || '',
    location: r.location || '',
    about: r.about || ''
  };
}

// GET /api/profile/company
async function getCompanyProfile(req, res, next) {
  try {
    const recruiter = await getRecruiter(req.user.userId);
    const [rows] = await pool.query('SELECT * FROM companies WHERE company_id = ?', [
      recruiter.company_id
    ]);
    res.json(toCompany(rows[0]));
  } catch (err) {
    next(err);
  }
}

// PUT /api/profile/company
async function saveCompanyProfile(req, res, next) {
  try {
    const b = req.body;
    const website = orNull(b.website);
    if (!orNull(b.companyName))
      return res.status(400).json({ message: 'Company name is required' });
    if (website !== null && !/^https?:\/\/\S+$/.test(website))
      return res.status(400).json({ message: 'Website must start with http:// or https://' });

    const recruiter = await getRecruiter(req.user.userId);
    await pool.query(
      `UPDATE companies SET company_name = ?, industry = ?, company_size = ?, website = ?, location = ?, about = ?
        WHERE company_id = ?`,
      [
        String(b.companyName).trim(),
        orNull(b.industry),
        orNull(b.companySize),
        website,
        orNull(b.location),
        orNull(b.about),
        recruiter.company_id
      ]
    );

    const [rows] = await pool.query('SELECT * FROM companies WHERE company_id = ?', [
      recruiter.company_id
    ]);
    res.json(toCompany(rows[0]));
  } catch (err) {
    if (err.errno === 1062)
      return res.status(409).json({ message: 'Another company already uses this name' });
    next(err);
  }
}

module.exports = { getStudentProfile, saveStudentProfile, getCompanyProfile, saveCompanyProfile };
