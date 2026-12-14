-- ============================================================
-- Placify - Use cases (problem statements + queries)     PART 2
-- Run on a FRESH database: schema.sql -> seed.sql -> procedures.sql -> this file.
-- Each block = one use case for the report: statement, SQL, output.
-- ============================================================
USE placify;

-- ------------------------------------------------------------
-- USE CASE 1: Apply to a job safely
-- Problem: A student applies to a job. The system must reject duplicates, closed
--          jobs, passed deadlines and unknown ids, and never leave half-saved data.
-- Concepts: stored procedure, transaction, exception handlers, trigger T1
-- ------------------------------------------------------------
SELECT 'UC1: student 1 (Aisha) applies to job 4 -> should succeed' AS test;
CALL sp_apply_to_job(4, 1, @msg);  SELECT @msg AS result;

SELECT 'UC1: student 4 applies to job 4 again -> duplicate' AS test;
CALL sp_apply_to_job(4, 4, @msg);  SELECT @msg AS result;

SELECT 'UC1: student 2 applies to job 3 -> closed job' AS test;
CALL sp_apply_to_job(3, 2, @msg);  SELECT @msg AS result;

SELECT 'UC1: student 99 applies to job 4 -> unknown student' AS test;
CALL sp_apply_to_job(4, 99, @msg); SELECT @msg AS result;

SELECT 'UC1: direct INSERT into a closed job is blocked by the trigger' AS test;
INSERT INTO applications (job_id, student_id) VALUES (3, 3);  -- expect ERROR 1644 from trigger

-- ------------------------------------------------------------
-- USE CASE 2: Change an application status with an automatic audit trail
-- Problem: A recruiter shortlists or rejects an applicant. Every change must be
--          recorded (old status, new status, time) without the recruiter doing anything.
-- Concepts: stored procedure, AFTER UPDATE / AFTER INSERT triggers
-- ------------------------------------------------------------
SELECT 'UC2: reject application 3, try an invalid status, then show the log' AS test;
CALL sp_update_application_status(3, 'Rejected', @msg);  SELECT @msg AS result;
CALL sp_update_application_status(3, 'Hired', @msg);     SELECT @msg AS result;
CALL sp_update_application_status(500, 'Rejected', @msg);SELECT @msg AS result;

SELECT l.application_id, l.old_status, l.new_status, l.changed_at
  FROM application_status_log l ORDER BY l.log_id;

-- ------------------------------------------------------------
-- USE CASE 3: Recommend jobs to a student by skill match
-- Problem: Show a student the Active jobs they have not applied to, best fit first,
--          with the % of required skills they already have and a pay band.
-- Concepts: user-defined functions, CASE, joins, subquery
-- ------------------------------------------------------------
SELECT 'UC3: recommendations for student 2 (Rohan)' AS test;
CALL sp_recommend_jobs(2);

-- ------------------------------------------------------------
-- USE CASE 4: Auto-shortlist applicants
-- Problem: A recruiter wants every 'Applied' student of a job whose skill match is at
--          least 70% and CGPA at least 8.0 to be shortlisted in one step.
-- Concepts: cursor, loop, IF, function call, transaction, trigger T3 logs each change
-- ------------------------------------------------------------
SELECT 'UC4: auto-shortlist for job 1 (match >= 70, cgpa >= 8.0)' AS test;
CALL sp_shortlist_candidates(1, 70, 8.0, @n);  SELECT @n AS shortlisted;
SELECT application_id, student_name, job_title, status FROM v_application_details WHERE job_id = 1;

-- ------------------------------------------------------------
-- USE CASE 5: Close expired jobs
-- Problem: Jobs whose deadline has passed must stop accepting applications.
--          (Setup: we make job 2's deadline yesterday to simulate an expiry.)
-- Concepts: cursor with CONTINUE HANDLER FOR NOT FOUND, loop, LEAVE
-- ------------------------------------------------------------
UPDATE jobs SET deadline = CURDATE() - INTERVAL 1 DAY WHERE job_id = 2;
SELECT 'UC5: jobs before' AS test;
SELECT job_id, title, status, deadline FROM jobs ORDER BY job_id;
CALL sp_close_expired_jobs(@closed);  SELECT @closed AS jobs_closed;
SELECT 'UC5: jobs after' AS test;
SELECT job_id, title, status, deadline FROM jobs ORDER BY job_id;

-- ------------------------------------------------------------
-- USE CASE 6: Post a job with validation
-- Problem: A recruiter posts a job. The company is taken from the recruiter's record,
--          and a deadline in the past or zero openings must be rejected clearly.
-- Concepts: stored procedure with OUT params, BEFORE INSERT trigger, CHECK, GET DIAGNOSTICS
-- ------------------------------------------------------------
SELECT 'UC6: valid job, past deadline, zero openings, unknown recruiter' AS test;
CALL sp_post_job(1, 'React Intern', 'Internship', 'Remote', 40000, 2, 'Work on UI components', CURDATE() + INTERVAL 30 DAY, @jid, @msg);
SELECT @jid AS job_id, @msg AS result;
CALL sp_post_job(1, 'Old Job', 'Internship', 'Remote', 40000, 2, 'x', CURDATE() - INTERVAL 5 DAY, @jid, @msg);
SELECT @jid AS job_id, @msg AS result;
CALL sp_post_job(1, 'Empty Job', 'Internship', 'Remote', 40000, 0, 'x', CURDATE() + INTERVAL 5 DAY, @jid, @msg);
SELECT @jid AS job_id, @msg AS result;
CALL sp_post_job(77, 'Ghost Job', 'Internship', 'Remote', 40000, 1, 'x', CURDATE() + INTERVAL 5 DAY, @jid, @msg);
SELECT @jid AS job_id, @msg AS result;

SELECT job_id, title, company_name, stipend_per_month, status, skills, applicants FROM v_job_overview ORDER BY job_id;

-- ------------------------------------------------------------
-- USE CASE 7: Placement statistics with basic SQL
-- Problem: The placement cell wants quick answers: who applied where, how busy each
--          company is, which jobs have no applicants, and how pay differs by job type.
-- Concepts: JOIN, LEFT JOIN, GROUP BY + HAVING, subquery, UNION, aggregate functions
-- ------------------------------------------------------------
SELECT 'UC7a: JOIN - every application with student, job and company' AS test;
SELECT st.full_name, j.title, c.company_name, a.status
  FROM applications a
  JOIN students  st ON st.student_id = a.student_id
  JOIN jobs      j  ON j.job_id      = a.job_id
  JOIN companies c  ON c.company_id  = j.company_id
 ORDER BY c.company_name, st.full_name;

SELECT 'UC7b: GROUP BY + HAVING - companies with at least 2 applications' AS test;
SELECT c.company_name, COUNT(*) AS total_applications
  FROM applications a
  JOIN jobs j      ON j.job_id     = a.job_id
  JOIN companies c ON c.company_id = j.company_id
 GROUP BY c.company_name
HAVING COUNT(*) >= 2;

SELECT 'UC7c: LEFT JOIN - jobs that have no applicants yet' AS test;
SELECT j.title, c.company_name, j.status
  FROM jobs j
  JOIN companies c ON c.company_id = j.company_id
  LEFT JOIN applications a ON a.job_id = j.job_id
 WHERE a.application_id IS NULL;

SELECT 'UC7d: subquery - students with CGPA above the average' AS test;
SELECT full_name, cgpa FROM students WHERE cgpa > (SELECT AVG(cgpa) FROM students);

SELECT 'UC7e: aggregates - pay by job type' AS test;
SELECT job_type, COUNT(*) AS jobs, ROUND(AVG(stipend_per_month)) AS avg_stipend, MAX(stipend_per_month) AS max_stipend
  FROM jobs GROUP BY job_type;

SELECT 'UC7f: UNION - everyone registered on Placify' AS test;
SELECT full_name, 'Student'   AS role FROM students
UNION
SELECT full_name, 'Recruiter' AS role FROM recruiters
ORDER BY role, full_name;
