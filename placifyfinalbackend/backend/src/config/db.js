// One shared "pool" of MySQL connections. Every controller imports this file
// and calls pool.query(sql, values).
// Using "?" placeholders (values passed separately) stops SQL injection.
const mysql = require('mysql2/promise');

// Cloud databases only accept encrypted connections. DB_SSL=true turns encryption on
// (the server's certificate is checked unless DB_SSL_VERIFY=false).
const ssl = process.env.DB_SSL === 'true'
  ? { rejectUnauthorized: process.env.DB_SSL_VERIFY !== 'false' }
  : undefined;

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'placify',
  charset: 'utf8mb4',
  ssl,
  dateStrings: true,          // return DATE columns as plain 'YYYY-MM-DD' text (no timezone surprises)
  connectionLimit: 10
});

module.exports = pool;
