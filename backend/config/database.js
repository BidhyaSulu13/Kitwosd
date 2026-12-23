
import mysql from 'mysql2/promise';

try {
  process.loadEnvFile?.();
} catch {
  // .env is optional when environment variables are provided by cPanel/host
}

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'kitwosd_db',
  timezone: 'Z',
  dateStrings: true,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

export default pool;

export async function testDatabaseConnection() {
  const [rows] = await pool.query('SELECT DATABASE() AS databaseName');
  return rows[0].databaseName;
}
