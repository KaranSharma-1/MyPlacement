-- Runs everything in order. Used by 1-setup-database.bat / .sh
SOURCE schema.sql;
SOURCE seed.sql;
SOURCE procedures.sql;
SOURCE app_user.sql;
