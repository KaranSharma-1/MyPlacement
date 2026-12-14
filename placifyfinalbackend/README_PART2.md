# Placify database - Part 2 (procedural SQL)

## Run order (MySQL Workbench: File > Open SQL Script > lightning bolt)
1. database/schema.sql      (drops and recreates the placify database)
2. database/seed.sql
3. database/procedures.sql  (views, 2 functions, 6 procedures, 4 triggers)
4. database/app_user.sql    (limited MySQL user for the backend)
5. database/usecases.sql    (the 7 demo use cases - run on a fresh database)
(run_all.sql runs steps 1-4 in one go)

To demo again, repeat steps 1-3 first.
docs/usecase_output.txt is the real output of step 4 (use it for report screenshots).

## What each rubric concept maps to
| Concept | Where |
|---|---|
| Stored procedures | sp_apply_to_job, sp_update_application_status, sp_recommend_jobs, sp_close_expired_jobs, sp_shortlist_candidates, sp_post_job |
| Functions | fn_match_percent, fn_stipend_band |
| Cursors | sp_close_expired_jobs, sp_shortlist_candidates |
| Triggers | trg_app_before_insert, trg_app_after_insert, trg_app_after_update, trg_job_before_insert |
| Exception handling | EXIT / CONTINUE HANDLERS (1062, 1452, NOT FOUND, SQLEXCEPTION), SIGNAL, GET DIAGNOSTICS |
| Control structures | IF / ELSEIF, CASE, LOOP + LEAVE |
| Transactions | START TRANSACTION / COMMIT / ROLLBACK in sp_shortlist_candidates |
| Basic SQL | Use case 7: JOIN, LEFT JOIN, GROUP BY + HAVING, subquery, UNION, aggregates |
| Access control | app_user.sql: CREATE USER + GRANT (no DROP/ALTER rights) |
| Views | v_job_overview, v_application_details |

## Notes
- procedures.sql ends by giving every existing application a first log entry.
- Seed deadlines are relative to today (CURDATE), so the demo does not expire.
- sp_post_job does not add skills yet; the backend will insert job_skills in Part 4 (Jobs API).
- Dates in the use cases are relative to today (CURDATE), so they keep working.
