import { Pool, QueryResult, QueryResultRow, types } from 'pg';

// Keep PostgreSQL scalar values serializable across Server/Client Component
// boundaries. pg returns DECIMAL values as strings and timestamp values as
// Date objects by default; both representations caused runtime rendering
// failures in the UI.
types.setTypeParser(1082, (value) => value); // date
types.setTypeParser(1114, (value) => value); // timestamp without time zone
types.setTypeParser(1184, (value) => value); // timestamp with time zone
types.setTypeParser(1700, (value) => Number.parseFloat(value)); // numeric

type DbGlobal = typeof globalThis & { __qualityControlPgPool?: Pool };
const globalForDb = globalThis as DbGlobal;

// Keep one pool during Next.js development reloads. Creating a new pool for
// every module evaluation can exhaust the Neon pooler and surface as a
// connection timeout on otherwise healthy queries.
const pool = globalForDb.__qualityControlPgPool ?? new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  // Neon pooler connections may need extra time for TLS negotiation/wakeup.
  connectionTimeoutMillis: 30000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000,
});

if (process.env.NODE_ENV !== 'production') {
  globalForDb.__qualityControlPgPool = pool;
}

function isRetryableDnsError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = 'code' in error ? error.code : undefined;
  return code === 'ENOTFOUND' || code === 'EAI_AGAIN';
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function withDnsRetry<T>(operation: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      // DNS failures happen before PostgreSQL receives the query, so retrying
      // these errors cannot duplicate a write that already reached the DB.
      if (!isRetryableDnsError(error) || attempt >= 2) throw error;
      await delay(250 * (attempt + 1));
    }
  }
}

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  const start = Date.now();
  try {
    const result = await withDnsRetry(() => pool.query<T>(text, params));
    const duration = Date.now() - start;
    if (process.env.NODE_ENV === 'development') {
      console.log('Executed query', { text: text.substring(0, 80), duration, rows: result.rowCount });
    }
    return result;
  } catch (error) {
    console.error('Database query error:', { text: text.substring(0, 80), error });
    throw error;
  }
}

export async function getOne<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<T | null> {
  const result = await query<T>(text, params);
  return result.rows[0] || null;
}

export async function getMany<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<T[]> {
  const result = await query<T>(text, params);
  return result.rows;
}

export async function execute(
  text: string,
  params?: unknown[]
): Promise<number> {
  const result = await query(text, params);
  return result.rowCount ?? 0;
}

export async function transaction<T>(
  callback: (client: {
    query: <R extends QueryResultRow = QueryResultRow>(text: string, params?: unknown[]) => Promise<QueryResult<R>>;
    getOne: <R extends QueryResultRow = QueryResultRow>(text: string, params?: unknown[]) => Promise<R | null>;
    getMany: <R extends QueryResultRow = QueryResultRow>(text: string, params?: unknown[]) => Promise<R[]>;
  }) => Promise<T>
): Promise<T> {
  const client = await withDnsRetry(() => pool.connect());
  try {
    await client.query('BEGIN');
    const txHelpers = {
      query: async <R extends QueryResultRow = QueryResultRow>(text: string, params?: unknown[]) =>
        client.query<R>(text, params),
      getOne: async <R extends QueryResultRow = QueryResultRow>(text: string, params?: unknown[]): Promise<R | null> => {
        const res = await client.query<R>(text, params);
        return (res.rows[0] as R) || null;
      },
      getMany: async <R extends QueryResultRow = QueryResultRow>(text: string, params?: unknown[]): Promise<R[]> => {
        const res = await client.query<R>(text, params);
        return res.rows as R[];
      },
    };
    const result = await callback(txHelpers);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export { pool };
const db = { query, getOne, getMany, execute, transaction, pool };
export default db;
