-- ============================================================
-- Placify - limited MySQL user for the backend (do NOT use root in the app)
-- It can read/write data and run the stored procedures, but cannot
-- create, alter or drop tables. Change the password and put it in backend/.env
-- ============================================================
CREATE USER IF NOT EXISTS 'placify_app'@'localhost' IDENTIFIED BY 'Placify_App@123';
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON placify.* TO 'placify_app'@'localhost';
