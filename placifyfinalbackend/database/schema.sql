-- ============================================================
-- Placify - Database Schema (MySQL 8)            PART 1 (rebuilt)
-- Normalised to 3NF. Run this file first, then seed.sql.
-- WARNING: it DROPS and re-creates the placify database.
-- ============================================================

DROP DATABASE IF EXISTS placify;
CREATE DATABASE placify CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE placify;

-- ---------- 1. users : one row per login (student or recruiter) ----------
CREATE TABLE users (
    user_id        INT AUTO_INCREMENT PRIMARY KEY,
    email          VARCHAR(100) NOT NULL UNIQUE,
    password_hash  VARCHAR(100) NOT NULL,              -- bcrypt hash, never the real password
    role           ENUM('student','recruiter') NOT NULL,
    created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------- 2. branches : lookup table (removes repeated branch text) ----------
CREATE TABLE branches (
    branch_id    INT AUTO_INCREMENT PRIMARY KEY,
    branch_code  VARCHAR(10)  NOT NULL UNIQUE,         -- CSE, IT, ECE ...
    branch_name  VARCHAR(80)  NOT NULL
);

-- ---------- 3. students : profile of a student user ----------
CREATE TABLE students (
    student_id       INT AUTO_INCREMENT PRIMARY KEY,
    user_id          INT NOT NULL UNIQUE,              -- 1 user = 1 student profile
    full_name        VARCHAR(80) NOT NULL,
    phone            VARCHAR(15),
    enrollment_no    VARCHAR(20) UNIQUE,
    branch_id        INT,
    batch            YEAR,                             -- graduation year
    cgpa             DECIMAL(4,2),                     -- 4 digits in total, 2 after the point: fits 10.00
    portfolio_url    VARCHAR(200),
    resume_file_name VARCHAR(100),
    CONSTRAINT fk_student_user   FOREIGN KEY (user_id)   REFERENCES users(user_id)       ON DELETE CASCADE,
    CONSTRAINT fk_student_branch FOREIGN KEY (branch_id) REFERENCES branches(branch_id),
    CONSTRAINT chk_cgpa CHECK (cgpa IS NULL OR cgpa BETWEEN 0 AND 10)
);

-- ---------- 4. companies ----------
CREATE TABLE companies (
    company_id    INT AUTO_INCREMENT PRIMARY KEY,
    company_name  VARCHAR(80) NOT NULL UNIQUE,
    industry      VARCHAR(80),
    company_size  VARCHAR(30),
    website       VARCHAR(150),
    location      VARCHAR(80),
    about         TEXT
);

-- ---------- 5. recruiters : a recruiter user works for ONE company ----------
CREATE TABLE recruiters (
    recruiter_id  INT AUTO_INCREMENT PRIMARY KEY,
    user_id       INT NOT NULL UNIQUE,
    company_id    INT NOT NULL,
    full_name     VARCHAR(80) NOT NULL,
    hr_email      VARCHAR(100),
    CONSTRAINT fk_recruiter_user    FOREIGN KEY (user_id)    REFERENCES users(user_id)       ON DELETE CASCADE,
    CONSTRAINT fk_recruiter_company FOREIGN KEY (company_id) REFERENCES companies(company_id)
);

-- ---------- 6. skills : each skill stored once ----------
CREATE TABLE skills (
    skill_id    INT AUTO_INCREMENT PRIMARY KEY,
    skill_name  VARCHAR(50) NOT NULL UNIQUE
);

-- ---------- 7. student_skills : M:N between students and skills ----------
CREATE TABLE student_skills (
    student_id  INT NOT NULL,
    skill_id    INT NOT NULL,
    PRIMARY KEY (student_id, skill_id),                -- composite key stops duplicates
    CONSTRAINT fk_ss_student FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE,
    CONSTRAINT fk_ss_skill   FOREIGN KEY (skill_id)   REFERENCES skills(skill_id)     ON DELETE CASCADE
);

-- ---------- 8. jobs ----------
CREATE TABLE jobs (
    job_id             INT AUTO_INCREMENT PRIMARY KEY,
    company_id         INT NOT NULL,
    posted_by          INT NOT NULL,                   -- recruiter who posted it
    title              VARCHAR(100) NOT NULL,
    job_type           ENUM('Full-time','Part-time','Internship') NOT NULL,
    location           VARCHAR(80)  NOT NULL,
    stipend_per_month  INT NOT NULL DEFAULT 0,         -- rupees per month
    openings           INT NOT NULL DEFAULT 1,
    logo               VARCHAR(10) DEFAULT '💼',       -- emoji shown on the job card
    description        TEXT,
    status             ENUM('Active','Closed') NOT NULL DEFAULT 'Active',
    deadline           DATE NOT NULL,
    created_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_job_company   FOREIGN KEY (company_id) REFERENCES companies(company_id),
    CONSTRAINT fk_job_recruiter FOREIGN KEY (posted_by)  REFERENCES recruiters(recruiter_id),
    CONSTRAINT chk_openings CHECK (openings >= 1),
    CONSTRAINT chk_stipend  CHECK (stipend_per_month >= 0)
);

-- ---------- 9. job_skills : M:N between jobs and skills ----------
CREATE TABLE job_skills (
    job_id    INT NOT NULL,
    skill_id  INT NOT NULL,
    PRIMARY KEY (job_id, skill_id),
    CONSTRAINT fk_js_job   FOREIGN KEY (job_id)   REFERENCES jobs(job_id)     ON DELETE CASCADE,
    CONSTRAINT fk_js_skill FOREIGN KEY (skill_id) REFERENCES skills(skill_id) ON DELETE CASCADE
);

-- ---------- 10. applications : a student applying to a job ----------
CREATE TABLE applications (
    application_id  INT AUTO_INCREMENT PRIMARY KEY,
    job_id          INT NOT NULL,
    student_id      INT NOT NULL,
    status          ENUM('Applied','Shortlisted','Rejected') NOT NULL DEFAULT 'Applied',
    applied_date    DATE NOT NULL DEFAULT (CURRENT_DATE),
    CONSTRAINT fk_app_job     FOREIGN KEY (job_id)     REFERENCES jobs(job_id)         ON DELETE CASCADE,
    CONSTRAINT fk_app_student FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE,
    CONSTRAINT uq_one_application UNIQUE (job_id, student_id)   -- a student can apply to a job only once
);

-- ---------- 11. application_status_log : history of status changes ----------
-- Filled automatically by a trigger (written in Part 2 - procedural SQL).
CREATE TABLE application_status_log (
    log_id          INT AUTO_INCREMENT PRIMARY KEY,
    application_id  INT NOT NULL,
    old_status      VARCHAR(20),
    new_status      VARCHAR(20) NOT NULL,
    changed_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_log_app FOREIGN KEY (application_id) REFERENCES applications(application_id) ON DELETE CASCADE
);

-- Indexes for the columns we search/join on most (foreign keys already get one automatically)
CREATE INDEX idx_jobs_status       ON jobs(status);
CREATE INDEX idx_applications_stat ON applications(status);
