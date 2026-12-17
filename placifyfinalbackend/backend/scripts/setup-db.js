// Creates the Placify tables, demo data and stored procedures from the files in ../database,
// using the connection settings in .env. Run it with:
//     npm run setup-db        (first time)
//     npm run reset-db        (wipe everything in the database and build it again)
//
// Why a script and not just `mysql < file.sql`?
//   - On Windows the `mysql` command is often not on the PATH.
//   - Cloud MySQL services give you ONE ready-made database and do not allow DROP/CREATE DATABASE,
//     so the DATABASE lines in the .sql files are skipped here and DB_NAME from .env is used.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const FILES = ['schema.sql', 'seed.sql', 'procedures.sql']; // app_user.sql is for local MySQL only
const reset = process.argv.includes('--reset');

// Splits an .sql file into single statements. The mysql command-line tool understands
// "DELIMITER $$" (used around stored procedures, whose bodies contain ";"), but the server does not,
// so we have to handle it ourselves.
function splitStatements(text) {
  const statements = [];
  let delimiter = ';';
  let current = '';

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!current && (trimmed === '' || trimmed.startsWith('--'))) continue; // blank lines and comments between statements

    const delimiterMatch = trimmed.match(/^DELIMITER\s+(\S+)$/i);
    if (!current && delimiterMatch) {
      delimiter = delimiterMatch[1];
      continue;
    }

    current += line + '\n';
    if (trimmed.endsWith(delimiter)) {
      const statement = current.trim().slice(0, -delimiter.length).trim();
      if (statement) statements.push(statement);
      current = '';
    }
  }
  return statements;
}

// Statements that are about the database itself are left out (see the top of this file).
const isDatabaseStatement = (sql) => /^(DROP\s+DATABASE|CREATE\s+DATABASE|USE)\b/i.test(sql);

async function main() {
  const dbName = process.env.DB_NAME || 'placify';
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    charset: 'utf8mb4',
    ssl:
      process.env.DB_SSL === 'true'
        ? { rejectUnauthorized: process.env.DB_SSL_VERIFY !== 'false' }
        : undefined
  });

  console.log(`Connected to MySQL as ${process.env.DB_USER || 'root'}. Target database: ${dbName}`);

  // Local MySQL: create the database if it is missing. Cloud MySQL: it already exists, and
  // this statement may be refused - that is fine.
  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } catch {
    /* ignore: the database already exists and we are not allowed to create databases */
  }
  await connection.query(`USE \`${dbName}\``);

  const [existing] = await connection.query(
    'SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = ?',
    [dbName]
  );
  if (existing[0].n > 0) {
    if (!reset) {
      console.error(`\nThe database "${dbName}" already has tables. Nothing was changed.`);
      console.error('To wipe it and build it again, run:  npm run reset-db');
      process.exit(1);
    }
    await dropEverything(connection, dbName);
  }

  for (const file of FILES) {
    const sql = fs.readFileSync(path.join(__dirname, '..', '..', 'database', file), 'utf8');
    const statements = splitStatements(sql).filter((s) => !isDatabaseStatement(s));
    for (const statement of statements) {
      try {
        await connection.query(statement);
      } catch (err) {
        console.error(
          `\nFailed in ${file}:\n${statement.slice(0, 200)}...\n\n${err.code}: ${err.message}`
        );
        if (
          /SUPER|log_bin_trust_function_creators|TRIGGER|CREATE ROUTINE|command denied/i.test(
            err.message
          )
        ) {
          console.error(
            '\nThis MySQL account is not allowed to create stored procedures/functions/triggers.'
          );
          console.error(
            'Placify needs them (they are part of the DBMS project). Use a host or account that allows it.'
          );
        }
        process.exit(1);
      }
    }
    console.log(`  ${file}: ${statements.length} statements ran`);
  }

  const [[counts]] = await connection.query(
    'SELECT (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM jobs) AS jobs'
  );
  console.log(
    `\nDone. The database "${dbName}" is ready (${counts.users} users, ${counts.jobs} jobs).`
  );
  await connection.end();
}

// Removes every table, view, stored procedure and function in the database (triggers go with their tables).
async function dropEverything(connection, dbName) {
  console.log(`Resetting "${dbName}": removing the old tables, views and procedures...`);
  await connection.query('SET FOREIGN_KEY_CHECKS = 0');
  const [views] = await connection.query(
    'SELECT table_name AS name FROM information_schema.views WHERE table_schema = ?',
    [dbName]
  );
  for (const v of views) await connection.query(`DROP VIEW IF EXISTS \`${v.name}\``);
  const [tables] = await connection.query(
    "SELECT table_name AS name FROM information_schema.tables WHERE table_schema = ? AND table_type = 'BASE TABLE'",
    [dbName]
  );
  for (const t of tables) await connection.query(`DROP TABLE IF EXISTS \`${t.name}\``);
  const [routines] = await connection.query(
    'SELECT routine_name AS name, routine_type AS type FROM information_schema.routines WHERE routine_schema = ?',
    [dbName]
  );
  for (const r of routines) await connection.query(`DROP ${r.type} IF EXISTS \`${r.name}\``);
  await connection.query('SET FOREIGN_KEY_CHECKS = 1');
}

main().catch((err) => {
  console.error(`\nCould not set up the database: ${err.code || ''} ${err.message}`);
  process.exit(1);
});
