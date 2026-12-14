-- ============================================================
-- Placify - Seed data (same demo data the frontend shows today)
-- Run AFTER schema.sql.   Password for every demo user: Placify@123
-- ============================================================
USE placify;

-- 15 branches = the 15 options in the Profile page dropdown
INSERT INTO branches (branch_code, branch_name) VALUES
('CSE',   'Computer Science & Engineering'),
('IT',    'Information Technology'),
('ECE',   'Electronics & Communication'),
('EE',    'Electrical Engineering'),
('ME',    'Mechanical Engineering'),
('CE',    'Civil Engineering'),
('ChE',   'Chemical Engineering'),
('AE',    'Aerospace Engineering'),
('BT',    'Biotechnology'),
('DSAI',  'Data Science & Artificial Intelligence'),
('CYS',   'Cybersecurity'),
('RA',    'Robotics & Automation'),
('SE',    'Software Engineering'),
('TE',    'Telecommunication Engineering'),
('IC',    'Instrumentation & Control');

-- 8 users: ids 1-4 students, ids 5-8 recruiters
INSERT INTO users (email, password_hash, role) VALUES
('aisha@example.com',                  '$2a$10$f05dGEJm40/FmVF1.a9Qmez930U6oVmuetFg5KXJ1a7WQD7zMBmcO', 'student'),
('rohan@example.com',                  '$2a$10$f05dGEJm40/FmVF1.a9Qmez930U6oVmuetFg5KXJ1a7WQD7zMBmcO', 'student'),
('priya@example.com',                  '$2a$10$f05dGEJm40/FmVF1.a9Qmez930U6oVmuetFg5KXJ1a7WQD7zMBmcO', 'student'),
('devansh@example.com',                '$2a$10$f05dGEJm40/FmVF1.a9Qmez930U6oVmuetFg5KXJ1a7WQD7zMBmcO', 'student'),
('recruiter.techcorp@example.com',     '$2a$10$f05dGEJm40/FmVF1.a9Qmez930U6oVmuetFg5KXJ1a7WQD7zMBmcO', 'recruiter'),
('recruiter.designhub@example.com',    '$2a$10$f05dGEJm40/FmVF1.a9Qmez930U6oVmuetFg5KXJ1a7WQD7zMBmcO', 'recruiter'),
('recruiter.cloudscale@example.com',   '$2a$10$f05dGEJm40/FmVF1.a9Qmez930U6oVmuetFg5KXJ1a7WQD7zMBmcO', 'recruiter'),
('recruiter.datametrics@example.com',  '$2a$10$f05dGEJm40/FmVF1.a9Qmez930U6oVmuetFg5KXJ1a7WQD7zMBmcO', 'recruiter');

INSERT INTO students (user_id, full_name, phone, enrollment_no, branch_id, batch, cgpa, portfolio_url, resume_file_name) VALUES
(1, 'Aisha Khan',   '9876500001', '2310991001', (SELECT branch_id FROM branches WHERE branch_code='CSE'), 2027, 8.90, 'https://aisha.dev',         'aisha_resume.pdf'),
(2, 'Rohan Mehta',  '9876500002', '2310991002', (SELECT branch_id FROM branches WHERE branch_code='CSE'), 2027, 8.20, NULL,                      'rohan_cv.pdf'),
(3, 'Priya Sharma', '9876500003', '2310991003', (SELECT branch_id FROM branches WHERE branch_code='IT'),  2027, 9.10, 'https://behance.net/priya', NULL),
(4, 'Devansh Rao',  '9876500004', '2310991004', (SELECT branch_id FROM branches WHERE branch_code='CSE'), 2026, 7.40, NULL,                      'devansh_resume.pdf');

INSERT INTO companies (company_name, industry, company_size, website, location, about) VALUES
('TechCorp',   'Software Development',                       '500+ employees',     'https://techcorp.example',   'Bengaluru', 'Product company building web platforms.'),
('DesignHub',  'Consulting & Business Services',             '51-200 employees',   'https://designhub.example',  'Remote',    'Design studio for apps and brands.'),
('CloudScale', 'Information Technology & Services',          '201-500 employees',  'https://cloudscale.example', 'Hyderabad', 'Cloud infrastructure and backend services.'),
('DataMetrics','Artificial Intelligence & Machine Learning', '51-200 employees',   'https://datametrics.example','Remote',    'Analytics and reporting for campuses.');

INSERT INTO recruiters (user_id, company_id, full_name, hr_email) VALUES
(5, 1, 'TechCorp Recruiter',    'hr@techcorp.example'),
(6, 2, 'DesignHub Recruiter',   'hr@designhub.example'),
(7, 3, 'CloudScale Recruiter',  'hr@cloudscale.example'),
(8, 4, 'DataMetrics Recruiter', 'hr@datametrics.example');

INSERT INTO skills (skill_name) VALUES
('React'),('JavaScript'),('HTML'),('CSS'),('Figma'),('Wireframing'),('UI Design'),
('Java'),('Spring Boot'),('SQL'),('Excel'),('Python'),('Data Visualization');

-- Deadlines are relative to today, so the demo never expires
INSERT INTO jobs (company_id, posted_by, title, job_type, location, stipend_per_month, openings, logo, description, status, deadline) VALUES
(1, 1, 'Frontend Developer',   'Full-time',  'Bengaluru', 150000, 2, '💻', 'Build and maintain user-facing features using React.',          'Active', CURDATE() + INTERVAL 8 DAY),
(2, 2, 'UI/UX Design Intern',  'Internship', 'Remote',     80000, 1, '🎨', 'Assist in designing wireframes, prototypes, and user flows.',   'Active', CURDATE() + INTERVAL 18 DAY),
(3, 3, 'Backend Engineer',     'Full-time',  'Hyderabad', 170000, 1, '⚙️', 'Design and maintain REST APIs and database schemas.',            'Closed', CURDATE() - INTERVAL 70 DAY),
(4, 4, 'Data Analyst',         'Full-time',  'Remote',    130000, 3, '📊', 'Analyze placement trends and build reporting dashboards.',      'Active', CURDATE() + INTERVAL 28 DAY);

-- Skills are linked by NAME so we never depend on hard-coded skill ids
INSERT INTO job_skills (job_id, skill_id) SELECT 1, skill_id FROM skills WHERE skill_name IN ('React','JavaScript','HTML','CSS');
INSERT INTO job_skills (job_id, skill_id) SELECT 2, skill_id FROM skills WHERE skill_name IN ('Figma','Wireframing','UI Design','CSS');
INSERT INTO job_skills (job_id, skill_id) SELECT 3, skill_id FROM skills WHERE skill_name IN ('Java','Spring Boot','SQL');
INSERT INTO job_skills (job_id, skill_id) SELECT 4, skill_id FROM skills WHERE skill_name IN ('SQL','Excel','Python','Data Visualization');

INSERT INTO student_skills (student_id, skill_id) SELECT 1, skill_id FROM skills WHERE skill_name IN ('React','JavaScript','CSS');
INSERT INTO student_skills (student_id, skill_id) SELECT 2, skill_id FROM skills WHERE skill_name IN ('HTML','CSS','JavaScript','React');
INSERT INTO student_skills (student_id, skill_id) SELECT 3, skill_id FROM skills WHERE skill_name IN ('Figma','Wireframing','UI Design');
INSERT INTO student_skills (student_id, skill_id) SELECT 4, skill_id FROM skills WHERE skill_name IN ('SQL','Excel');

INSERT INTO applications (job_id, student_id, status, applied_date) VALUES
(1, 1, 'Applied',     '2026-10-12'),
(1, 2, 'Shortlisted', '2026-10-14'),
(2, 3, 'Applied',     '2026-10-15'),
(4, 4, 'Rejected',    '2026-10-10');

-- ============================================================
-- MORE DEMO DATA: 10 sample company recruiters and 30 sample jobs
-- (company names are used only as demo data for this college project)
-- Same password for all: Placify@123
-- ============================================================

INSERT IGNORE INTO skills (skill_name) VALUES
('AWS'),
('Android'),
('C++'),
('CSS'),
('Cybersecurity'),
('DSA'),
('Data Visualization'),
('Docker'),
('Excel'),
('Express'),
('Figma'),
('Git'),
('HTML'),
('Java'),
('JavaScript'),
('Kotlin'),
('Linux'),
('Machine Learning'),
('MongoDB'),
('Networking'),
('Node.js'),
('Python'),
('React'),
('SQL'),
('Selenium'),
('Tableau'),
('Testing'),
('TypeScript'),
('UI Design'),
('Wireframing');

INSERT INTO users (email, password_hash, role) VALUES
('recruiter.tcs@example.com', '$2a$10$f05dGEJm40/FmVF1.a9Qmez930U6oVmuetFg5KXJ1a7WQD7zMBmcO', 'recruiter'),
('recruiter.infosys@example.com', '$2a$10$f05dGEJm40/FmVF1.a9Qmez930U6oVmuetFg5KXJ1a7WQD7zMBmcO', 'recruiter'),
('recruiter.wipro@example.com', '$2a$10$f05dGEJm40/FmVF1.a9Qmez930U6oVmuetFg5KXJ1a7WQD7zMBmcO', 'recruiter'),
('recruiter.google@example.com', '$2a$10$f05dGEJm40/FmVF1.a9Qmez930U6oVmuetFg5KXJ1a7WQD7zMBmcO', 'recruiter'),
('recruiter.microsoft@example.com', '$2a$10$f05dGEJm40/FmVF1.a9Qmez930U6oVmuetFg5KXJ1a7WQD7zMBmcO', 'recruiter'),
('recruiter.amazon@example.com', '$2a$10$f05dGEJm40/FmVF1.a9Qmez930U6oVmuetFg5KXJ1a7WQD7zMBmcO', 'recruiter'),
('recruiter.flipkart@example.com', '$2a$10$f05dGEJm40/FmVF1.a9Qmez930U6oVmuetFg5KXJ1a7WQD7zMBmcO', 'recruiter'),
('recruiter.zoho@example.com', '$2a$10$f05dGEJm40/FmVF1.a9Qmez930U6oVmuetFg5KXJ1a7WQD7zMBmcO', 'recruiter'),
('recruiter.paytm@example.com', '$2a$10$f05dGEJm40/FmVF1.a9Qmez930U6oVmuetFg5KXJ1a7WQD7zMBmcO', 'recruiter'),
('recruiter.razorpay@example.com', '$2a$10$f05dGEJm40/FmVF1.a9Qmez930U6oVmuetFg5KXJ1a7WQD7zMBmcO', 'recruiter');

INSERT INTO companies (company_name, industry, company_size, website, location, about) VALUES
('Tata Consultancy Services', 'Information Technology & Services', '500+ employees', 'https://www.tcs.com', 'Mumbai', 'Global IT services, consulting and business solutions company.'),
('Infosys', 'Information Technology & Services', '500+ employees', 'https://www.infosys.com', 'Bengaluru', 'Digital services and consulting company working with clients worldwide.'),
('Wipro', 'Information Technology & Services', '500+ employees', 'https://www.wipro.com', 'Bengaluru', 'Technology services, consulting and engineering company.'),
('Google', 'Software Development', '500+ employees', 'https://www.google.com', 'Hyderabad', 'Search, cloud, Android and AI products used by billions of people.'),
('Microsoft', 'Software Development', '500+ employees', 'https://www.microsoft.com', 'Hyderabad', 'Software, cloud (Azure) and developer tools company.'),
('Amazon', 'E-Commerce & Retail', '500+ employees', 'https://www.amazon.jobs', 'Bengaluru', 'E-commerce, cloud computing (AWS) and logistics at global scale.'),
('Flipkart', 'E-Commerce & Retail', '500+ employees', 'https://www.flipkart.com', 'Bengaluru', 'Indian e-commerce marketplace serving millions of customers.'),
('Zoho', 'Software Development', '500+ employees', 'https://www.zoho.com', 'Chennai', 'Business software suite with 50+ cloud applications.'),
('Paytm', 'Fintech & Financial Services', '500+ employees', 'https://paytm.com', 'Noida', 'Digital payments and financial services platform.'),
('Razorpay', 'Fintech & Financial Services', '201-500 employees', 'https://razorpay.com', 'Bengaluru', 'Payments and banking platform for online businesses.');

INSERT INTO recruiters (user_id, company_id, full_name, hr_email)
SELECT (SELECT user_id FROM users WHERE email='recruiter.tcs@example.com'), (SELECT company_id FROM companies WHERE company_name='Tata Consultancy Services'), 'Tata Consultancy Services Recruiter', 'hr@tcs.example'
UNION ALL
SELECT (SELECT user_id FROM users WHERE email='recruiter.infosys@example.com'), (SELECT company_id FROM companies WHERE company_name='Infosys'), 'Infosys Recruiter', 'hr@infosys.example'
UNION ALL
SELECT (SELECT user_id FROM users WHERE email='recruiter.wipro@example.com'), (SELECT company_id FROM companies WHERE company_name='Wipro'), 'Wipro Recruiter', 'hr@wipro.example'
UNION ALL
SELECT (SELECT user_id FROM users WHERE email='recruiter.google@example.com'), (SELECT company_id FROM companies WHERE company_name='Google'), 'Google Recruiter', 'hr@google.example'
UNION ALL
SELECT (SELECT user_id FROM users WHERE email='recruiter.microsoft@example.com'), (SELECT company_id FROM companies WHERE company_name='Microsoft'), 'Microsoft Recruiter', 'hr@microsoft.example'
UNION ALL
SELECT (SELECT user_id FROM users WHERE email='recruiter.amazon@example.com'), (SELECT company_id FROM companies WHERE company_name='Amazon'), 'Amazon Recruiter', 'hr@amazon.example'
UNION ALL
SELECT (SELECT user_id FROM users WHERE email='recruiter.flipkart@example.com'), (SELECT company_id FROM companies WHERE company_name='Flipkart'), 'Flipkart Recruiter', 'hr@flipkart.example'
UNION ALL
SELECT (SELECT user_id FROM users WHERE email='recruiter.zoho@example.com'), (SELECT company_id FROM companies WHERE company_name='Zoho'), 'Zoho Recruiter', 'hr@zoho.example'
UNION ALL
SELECT (SELECT user_id FROM users WHERE email='recruiter.paytm@example.com'), (SELECT company_id FROM companies WHERE company_name='Paytm'), 'Paytm Recruiter', 'hr@paytm.example'
UNION ALL
SELECT (SELECT user_id FROM users WHERE email='recruiter.razorpay@example.com'), (SELECT company_id FROM companies WHERE company_name='Razorpay'), 'Razorpay Recruiter', 'hr@razorpay.example';

INSERT INTO jobs (company_id, posted_by, title, job_type, location, stipend_per_month, openings, logo, description, status, deadline)
SELECT r.company_id, r.recruiter_id, 'Assistant System Engineer', 'Full-time', 'Mumbai', 45000, 50, '🏢', 'Join the TCS Ninja program: build and test enterprise applications with a mentor.', 'Active', CURDATE() + INTERVAL 20 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Tata Consultancy Services'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Digital Cloud Intern', 'Internship', 'Pune', 20000, 10, '☁️', 'Hands-on internship on cloud migration projects for global clients.', 'Active', CURDATE() + INTERVAL 12 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Tata Consultancy Services'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Business Analyst Trainee', 'Full-time', 'Chennai', 42000, 15, '📈', 'Gather requirements, prepare reports and work with client teams.', 'Active', CURDATE() + INTERVAL 25 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Tata Consultancy Services'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Systems Engineer', 'Full-time', 'Bengaluru', 48000, 40, '💼', 'Develop and support applications through Infosys training at Mysuru campus.', 'Active', CURDATE() + INTERVAL 15 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Infosys'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Power Programmer', 'Full-time', 'Pune', 80000, 8, '⚡', 'Solve complex problems with strong data structures and clean code.', 'Active', CURDATE() + INTERVAL 22 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Infosys'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Full Stack Intern', 'Internship', 'Remote', 25000, 6, '🌐', 'Build small full-stack features using React and Node.js.', 'Active', CURDATE() + INTERVAL 9 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Infosys'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Project Engineer', 'Full-time', 'Hyderabad', 42000, 30, '🏢', 'Work on application development and maintenance for global customers.', 'Active', CURDATE() + INTERVAL 18 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Wipro'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Cybersecurity Analyst Trainee', 'Full-time', 'Bengaluru', 50000, 6, '🛡️', 'Monitor threats, analyse alerts and support incident response.', 'Active', CURDATE() + INTERVAL 30 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Wipro'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Testing Intern', 'Internship', 'Remote', 18000, 8, '🧪', 'Write and run automated test cases for web applications.', 'Active', CURDATE() + INTERVAL 7 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Wipro'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Software Engineer Intern', 'Internship', 'Hyderabad', 100000, 5, '🔍', 'Work on a real product team with a host and mentor for 12 weeks.', 'Active', CURDATE() + INTERVAL 35 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Google'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Android Developer Intern', 'Internship', 'Bengaluru', 90000, 3, '📱', 'Build features for Android apps used by millions of users.', 'Active', CURDATE() + INTERVAL 28 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Google'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Cloud Support Engineer', 'Full-time', 'Hyderabad', 120000, 4, '☁️', 'Help customers solve technical problems on Google Cloud.', 'Active', CURDATE() + INTERVAL 40 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Google'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Software Engineer', 'Full-time', 'Hyderabad', 150000, 6, '🪟', 'Design, build and ship features for Azure and Microsoft 365.', 'Active', CURDATE() + INTERVAL 33 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Microsoft'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Explore Intern', 'Internship', 'Bengaluru', 85000, 4, '🧭', 'Early-career internship for second and third year students.', 'Active', CURDATE() + INTERVAL 14 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Microsoft'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Data & Applied Scientist Intern', 'Internship', 'Remote', 90000, 2, '🤖', 'Apply machine learning to real product telemetry.', 'Active', CURDATE() + INTERVAL 26 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Microsoft'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'SDE Intern', 'Internship', 'Bengaluru', 80000, 10, '📦', 'Own a project end-to-end with a team during a 6-month internship.', 'Active', CURDATE() + INTERVAL 10 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Amazon'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Cloud Support Associate', 'Full-time', 'Chennai', 60000, 12, '☁️', 'Troubleshoot AWS services for customers and write internal tools.', 'Active', CURDATE() + INTERVAL 21 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Amazon'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Business Intelligence Engineer', 'Full-time', 'Hyderabad', 110000, 3, '📊', 'Build dashboards and pipelines that guide business decisions.', 'Active', CURDATE() + INTERVAL 38 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Amazon'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'SDE-1', 'Full-time', 'Bengaluru', 130000, 8, '🛒', 'Build scalable services for catalogue, search and checkout.', 'Active', CURDATE() + INTERVAL 24 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Flipkart'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Frontend Engineer Intern', 'Internship', 'Bengaluru', 50000, 4, '💻', 'Build fast, accessible web experiences with React.', 'Active', CURDATE() + INTERVAL 11 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Flipkart'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'UI/UX Design Intern', 'Internship', 'Remote', 35000, 2, '🎨', 'Design flows and prototypes for the seller and buyer apps.', 'Active', CURDATE() + INTERVAL 16 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Flipkart'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Member Technical Staff', 'Full-time', 'Chennai', 60000, 20, '🧩', 'Work on Zoho products from design to deployment.', 'Active', CURDATE() + INTERVAL 19 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Zoho'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Software Developer Trainee', 'Full-time', 'Tenkasi', 35000, 10, '🌱', 'Join the Zoho Schools of Learning program and grow into a developer.', 'Active', CURDATE() + INTERVAL 27 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Zoho'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Technical Support Engineer', 'Full-time', 'Chennai', 40000, 6, '🎧', 'Support customers on Zoho CRM and Zoho Books.', 'Closed', CURDATE() - INTERVAL 20 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Zoho'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Backend Developer', 'Full-time', 'Noida', 95000, 5, '💳', 'Build payment APIs that handle millions of transactions daily.', 'Active', CURDATE() + INTERVAL 17 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Paytm'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Android Developer', 'Full-time', 'Noida', 90000, 3, '📱', 'Develop and optimise the Paytm Android app.', 'Active', CURDATE() + INTERVAL 23 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Paytm'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Frontend Engineer', 'Full-time', 'Bengaluru', 120000, 3, '⚛️', 'Build the merchant dashboard using React and TypeScript.', 'Active', CURDATE() + INTERVAL 29 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Razorpay'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'DevOps Intern', 'Internship', 'Remote', 40000, 2, '🔧', 'Automate deployments with Docker and CI pipelines.', 'Active', CURDATE() + INTERVAL 13 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Razorpay'
UNION ALL
SELECT r.company_id, r.recruiter_id, 'Data Analyst', 'Full-time', 'Bengaluru', 85000, 2, '📊', 'Analyse payment trends and build reports for merchants.', 'Closed', CURDATE() - INTERVAL 35 DAY FROM recruiters r JOIN companies c ON c.company_id=r.company_id WHERE c.company_name='Razorpay';

-- link skills by NAME (job found by company + title)
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('Java','SQL','HTML') WHERE c.company_name='Tata Consultancy Services' AND jb.title='Assistant System Engineer';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('AWS','Linux','Python') WHERE c.company_name='Tata Consultancy Services' AND jb.title='Digital Cloud Intern';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('SQL','Excel','Data Visualization') WHERE c.company_name='Tata Consultancy Services' AND jb.title='Business Analyst Trainee';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('Java','SQL','JavaScript') WHERE c.company_name='Infosys' AND jb.title='Systems Engineer';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('DSA','Java','Python') WHERE c.company_name='Infosys' AND jb.title='Power Programmer';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('React','Node.js','MongoDB') WHERE c.company_name='Infosys' AND jb.title='Full Stack Intern';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('Java','SQL','Git') WHERE c.company_name='Wipro' AND jb.title='Project Engineer';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('Networking','Linux','Cybersecurity') WHERE c.company_name='Wipro' AND jb.title='Cybersecurity Analyst Trainee';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('Selenium','Java','Testing') WHERE c.company_name='Wipro' AND jb.title='Testing Intern';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('DSA','C++','Python') WHERE c.company_name='Google' AND jb.title='Software Engineer Intern';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('Kotlin','Android','Git') WHERE c.company_name='Google' AND jb.title='Android Developer Intern';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('Linux','Networking','Python') WHERE c.company_name='Google' AND jb.title='Cloud Support Engineer';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('C++','DSA','TypeScript') WHERE c.company_name='Microsoft' AND jb.title='Software Engineer';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('Python','JavaScript','Git') WHERE c.company_name='Microsoft' AND jb.title='Explore Intern';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('Python','Machine Learning','SQL') WHERE c.company_name='Microsoft' AND jb.title='Data & Applied Scientist Intern';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('DSA','Java','AWS') WHERE c.company_name='Amazon' AND jb.title='SDE Intern';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('AWS','Linux','Networking') WHERE c.company_name='Amazon' AND jb.title='Cloud Support Associate';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('SQL','Python','Tableau') WHERE c.company_name='Amazon' AND jb.title='Business Intelligence Engineer';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('Java','DSA','SQL') WHERE c.company_name='Flipkart' AND jb.title='SDE-1';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('React','JavaScript','CSS') WHERE c.company_name='Flipkart' AND jb.title='Frontend Engineer Intern';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('Figma','UI Design','Wireframing') WHERE c.company_name='Flipkart' AND jb.title='UI/UX Design Intern';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('Java','SQL','JavaScript') WHERE c.company_name='Zoho' AND jb.title='Member Technical Staff';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('Java','HTML','CSS') WHERE c.company_name='Zoho' AND jb.title='Software Developer Trainee';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('SQL','Networking','Excel') WHERE c.company_name='Zoho' AND jb.title='Technical Support Engineer';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('Node.js','Express','SQL') WHERE c.company_name='Paytm' AND jb.title='Backend Developer';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('Kotlin','Android','Git') WHERE c.company_name='Paytm' AND jb.title='Android Developer';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('React','TypeScript','CSS') WHERE c.company_name='Razorpay' AND jb.title='Frontend Engineer';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('Docker','Linux','Git') WHERE c.company_name='Razorpay' AND jb.title='DevOps Intern';
INSERT INTO job_skills (job_id, skill_id) SELECT jb.job_id, s.skill_id FROM jobs jb JOIN companies c ON c.company_id=jb.company_id JOIN skills s ON s.skill_name IN ('SQL','Python','Excel') WHERE c.company_name='Razorpay' AND jb.title='Data Analyst';
