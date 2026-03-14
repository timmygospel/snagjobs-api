import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Shared PostgreSQL connection pool.
 * The pool maintains multiple idle connections and reuses them across queries,
 * avoiding the overhead of opening a new connection per request.
 * Configuration is loaded from the DATABASE_URL environment variable.
 */
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

/**
 * Verifies database connectivity by running a lightweight SELECT 1 query.
 * Acquires a client from the pool, runs the query, then releases the client back.
 * Throws an error if the database is unreachable or the query fails.
 */
export async function checkDatabaseConnection(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('SELECT 1');
  } finally {
    client.release();
  }
}

export default pool;
