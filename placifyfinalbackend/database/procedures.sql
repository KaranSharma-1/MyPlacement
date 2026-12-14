-- ============================================================
-- Placify - Procedural SQL (MySQL 8)               PART 2
-- Views, functions, stored procedures, triggers, cursors, exception handling.
-- Run order:  schema.sql  ->  seed.sql  ->  procedures.sql
-- (In Workbench just open the file and press the lightning bolt.)
-- ============================================================
USE placify;

DROP VIEW IF EXISTS v_job_overview;
DROP VIEW IF EXISTS v_application_details;
DROP FUNCTION IF EXISTS fn_match_percent;
DROP FUNCTION IF EXISTS fn_stipend_band;
DROP PROCEDURE IF EXISTS sp_apply_to_job;
DROP PROCEDURE IF EXISTS sp_update_application_status;
DROP PROCEDURE IF EXISTS sp_recommend_jobs;
DROP PROCEDURE IF EXISTS sp_close_expired_jobs;
DROP PROCEDURE IF EXISTS sp_shortlist_candidates;
DROP PROCEDURE IF EXISTS sp_post_job;
DROP TRIGGER IF EXISTS trg_app_before_insert;
DROP TRIGGER IF EXISTS trg_app_after_insert;
DROP TRIGGER IF EXISTS trg_app_after_update;
DROP TRIGGER IF EXISTS trg_job_before_insert;

-- ------------------------------------------------------------
-- VIEWS : saved SELECTs the backend can query like tables
-- ------------------------------------------------------------
CREATE VIEW v_job_overview AS
SELECT j.job_id, j.title, c.company_name, j.job_type, j.location, j.stipend_per_month,
       j.openings, j.logo, j.description, j.status, j.deadline,
       (SELECT GROUP_CONCAT(s.skill_name ORDER BY s.skill_name SEPARATOR ', ')
          FROM job_skills js JOIN skills s ON s.skill_id = js.skill_id
         WHERE js.job_id = j.job_id) AS skills,
       (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.job_id) AS applicants
FROM jobs j
JOIN companies c ON c.company_id = j.company_id;

CREATE VIEW v_application_details AS
SELECT a.application_id, a.status, a.applied_date,
       st.student_id, st.full_name AS student_name, u.email AS student_email, st.cgpa,
       j.job_id, j.title AS job_title, c.company_name
FROM applications a
JOIN students  st ON st.student_id = a.student_id
JOIN users     u  ON u.user_id     = st.user_id
JOIN jobs      j  ON j.job_id      = a.job_id
JOIN companies c  ON c.company_id  = j.company_id;

DELIMITER $$

-- ------------------------------------------------------------
-- FUNCTION 1: what % of a job's required skills does a student have?
-- ------------------------------------------------------------
CREATE FUNCTION fn_match_percent(p_student_id INT, p_job_id INT)
RETURNS DECIMAL(5,2)
READS SQL DATA
BEGIN
    DECLARE v_required INT DEFAULT 0;
    DECLARE v_matched  INT DEFAULT 0;

    SELECT COUNT(*) INTO v_required FROM job_skills WHERE job_id = p_job_id;

    IF v_required = 0 THEN
        RETURN 100.00;                         -- job asks for no skills: everyone matches
    END IF;

    SELECT COUNT(*) INTO v_matched
      FROM job_skills js
      JOIN student_skills ss ON ss.skill_id = js.skill_id AND ss.student_id = p_student_id
     WHERE js.job_id = p_job_id;

    RETURN ROUND(v_matched * 100 / v_required, 2);
END$$

-- ------------------------------------------------------------
-- FUNCTION 2: label a stipend (uses CASE control structure)
-- ------------------------------------------------------------
CREATE FUNCTION fn_stipend_band(p_amount INT)
RETURNS VARCHAR(10)
DETERMINISTIC
BEGIN
    RETURN CASE
        WHEN p_amount >= 150000 THEN 'High'
        WHEN p_amount >= 100000 THEN 'Medium'
        ELSE 'Entry'
    END;
END$$

-- ------------------------------------------------------------
-- TRIGGERS
-- ------------------------------------------------------------
-- T1: nobody can apply to a closed job, even if someone bypasses the procedure
CREATE TRIGGER trg_app_before_insert
BEFORE INSERT ON applications
FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(10);
    SELECT status INTO v_status FROM jobs WHERE job_id = NEW.job_id;
    IF v_status = 'Closed' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cannot apply: this job is closed';
    END IF;
END$$

-- T2: log the first status of every new application
CREATE TRIGGER trg_app_after_insert
AFTER INSERT ON applications
FOR EACH ROW
BEGIN
    INSERT INTO application_status_log (application_id, old_status, new_status)
    VALUES (NEW.application_id, NULL, NEW.status);
END$$

-- T3: log every status change (audit trail)
CREATE TRIGGER trg_app_after_update
AFTER UPDATE ON applications
FOR EACH ROW
BEGIN
    IF OLD.status <> NEW.status THEN
        INSERT INTO application_status_log (application_id, old_status, new_status)
        VALUES (NEW.application_id, OLD.status, NEW.status);
    END IF;
END$$

-- T4: an Active job cannot be posted with a deadline in the past
CREATE TRIGGER trg_job_before_insert
BEFORE INSERT ON jobs
FOR EACH ROW
BEGIN
    IF NEW.status = 'Active' AND NEW.deadline < CURDATE() THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Deadline cannot be in the past';
    END IF;
END$$

-- ------------------------------------------------------------
-- PROCEDURE 1: a student applies to a job (transaction + exception handling)
-- ------------------------------------------------------------
CREATE PROCEDURE sp_apply_to_job(IN p_job_id INT, IN p_student_id INT, OUT p_message VARCHAR(150))
BEGIN
    DECLARE v_status   VARCHAR(10);
    DECLARE v_deadline DATE;

    DECLARE EXIT HANDLER FOR 1062 SET p_message = 'You have already applied to this job';   -- UNIQUE violated
    DECLARE EXIT HANDLER FOR 1452 SET p_message = 'Student or job does not exist';          -- FOREIGN KEY violated
    DECLARE EXIT HANDLER FOR NOT FOUND SET p_message = 'Job does not exist';                -- SELECT INTO found no row
    DECLARE EXIT HANDLER FOR SQLEXCEPTION GET DIAGNOSTICS CONDITION 1 p_message = MESSAGE_TEXT;  -- anything else (e.g. trigger T1)

    SELECT status, deadline INTO v_status, v_deadline FROM jobs WHERE job_id = p_job_id;

    IF v_status = 'Closed' THEN
        SET p_message = 'This job is closed';
    ELSEIF v_deadline < CURDATE() THEN
        SET p_message = 'The application deadline has passed';
    ELSE
        INSERT INTO applications (job_id, student_id) VALUES (p_job_id, p_student_id);
        SET p_message = 'Application submitted';
    END IF;
END$$

-- ------------------------------------------------------------
-- PROCEDURE 2: recruiter changes an application's status (trigger T3 logs it)
-- ------------------------------------------------------------
CREATE PROCEDURE sp_update_application_status(IN p_application_id INT, IN p_new_status VARCHAR(20), OUT p_message VARCHAR(150))
BEGIN
    DECLARE v_old VARCHAR(20);

    DECLARE EXIT HANDLER FOR NOT FOUND SET p_message = 'Application not found';
    DECLARE EXIT HANDLER FOR SQLEXCEPTION GET DIAGNOSTICS CONDITION 1 p_message = MESSAGE_TEXT;

    SELECT status INTO v_old FROM applications WHERE application_id = p_application_id;

    IF p_new_status NOT IN ('Applied','Shortlisted','Rejected') THEN
        SET p_message = 'Invalid status';
    ELSEIF v_old = p_new_status THEN
        SET p_message = CONCAT('Status is already ', v_old);
    ELSE
        UPDATE applications SET status = p_new_status WHERE application_id = p_application_id;
        SET p_message = CONCAT('Status changed from ', v_old, ' to ', p_new_status);
    END IF;
END$$

-- ------------------------------------------------------------
-- PROCEDURE 3: jobs ranked by how well they fit a student (uses both functions)
-- ------------------------------------------------------------
CREATE PROCEDURE sp_recommend_jobs(IN p_student_id INT)
BEGIN
    SELECT j.job_id, j.title, c.company_name, j.stipend_per_month,
           fn_stipend_band(j.stipend_per_month)   AS pay_band,
           fn_match_percent(p_student_id, j.job_id) AS match_percent
      FROM jobs j
      JOIN companies c ON c.company_id = j.company_id
     WHERE j.status = 'Active'
       AND j.job_id NOT IN (SELECT job_id FROM applications WHERE student_id = p_student_id)
     ORDER BY match_percent DESC, j.stipend_per_month DESC;
END$$

-- ------------------------------------------------------------
-- PROCEDURE 4: close every Active job whose deadline has passed (CURSOR + LOOP)
-- ------------------------------------------------------------
CREATE PROCEDURE sp_close_expired_jobs(OUT p_closed INT)
BEGIN
    DECLARE v_job_id INT;
    DECLARE v_done   INT DEFAULT 0;
    DECLARE cur_expired CURSOR FOR
        SELECT job_id FROM jobs WHERE status = 'Active' AND deadline < CURDATE();
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

    SET p_closed = 0;
    OPEN cur_expired;
    read_loop: LOOP
        FETCH cur_expired INTO v_job_id;
        IF v_done = 1 THEN
            LEAVE read_loop;
        END IF;
        UPDATE jobs SET status = 'Closed' WHERE job_id = v_job_id;
        SET p_closed = p_closed + 1;
    END LOOP;
    CLOSE cur_expired;
END$$

-- ------------------------------------------------------------
-- PROCEDURE 5: auto-shortlist applicants of a job (CURSOR + function + IF + TRANSACTION)
-- A student is shortlisted if skill match and CGPA both reach the limits.
-- ------------------------------------------------------------
CREATE PROCEDURE sp_shortlist_candidates(IN p_job_id INT, IN p_min_match DECIMAL(5,2), IN p_min_cgpa DECIMAL(4,2), OUT p_shortlisted INT)
BEGIN
    DECLARE v_app_id  INT;
    DECLARE v_student INT;
    DECLARE v_cgpa    DECIMAL(4,2);
    DECLARE v_done    INT DEFAULT 0;
    DECLARE cur_applicants CURSOR FOR
        SELECT a.application_id, a.student_id, s.cgpa
          FROM applications a JOIN students s ON s.student_id = a.student_id
         WHERE a.job_id = p_job_id AND a.status = 'Applied';
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;
    -- if anything fails halfway, undo ALL the shortlisting
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SET p_shortlisted = 0;
    END;

    SET p_shortlisted = 0;
    START TRANSACTION;
    OPEN cur_applicants;
    applicant_loop: LOOP
        FETCH cur_applicants INTO v_app_id, v_student, v_cgpa;
        IF v_done = 1 THEN
            LEAVE applicant_loop;
        END IF;
        IF v_cgpa >= p_min_cgpa AND fn_match_percent(v_student, p_job_id) >= p_min_match THEN
            UPDATE applications SET status = 'Shortlisted' WHERE application_id = v_app_id;
            SET p_shortlisted = p_shortlisted + 1;
        END IF;
    END LOOP;
    CLOSE cur_applicants;
    COMMIT;
END$$

-- ------------------------------------------------------------
-- PROCEDURE 6: recruiter posts a job (company comes from the recruiter's row)
-- ------------------------------------------------------------
CREATE PROCEDURE sp_post_job(
    IN p_recruiter_id INT, IN p_title VARCHAR(100), IN p_job_type VARCHAR(20),
    IN p_location VARCHAR(80), IN p_stipend INT, IN p_openings INT,
    IN p_description TEXT, IN p_deadline DATE,
    OUT p_job_id INT, OUT p_message VARCHAR(150))
BEGIN
    DECLARE v_company INT;

    DECLARE EXIT HANDLER FOR NOT FOUND SET p_message = 'Recruiter not found';
    DECLARE EXIT HANDLER FOR SQLEXCEPTION GET DIAGNOSTICS CONDITION 1 p_message = MESSAGE_TEXT;

    SET p_job_id = NULL;       -- stays NULL if anything below fails
    SELECT company_id INTO v_company FROM recruiters WHERE recruiter_id = p_recruiter_id;

    INSERT INTO jobs (company_id, posted_by, title, job_type, location, stipend_per_month, openings, description, deadline)
    VALUES (v_company, p_recruiter_id, p_title, p_job_type, p_location, p_stipend, p_openings, p_description, p_deadline);

    SET p_job_id  = LAST_INSERT_ID();
    SET p_message = 'Job posted';
END$$

DELIMITER ;

-- ------------------------------------------------------------
-- Give the seed applications a first log entry (safe to re-run: skips ones already logged)
-- ------------------------------------------------------------
INSERT INTO application_status_log (application_id, old_status, new_status)
SELECT application_id, NULL, status FROM applications
 WHERE application_id NOT IN (SELECT application_id FROM application_status_log);
