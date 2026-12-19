import pg from 'pg';

export function pgOptions(connectionString) {
  return { connectionString, connectionTimeoutMillis: 3000, query_timeout: 7000, application_name: 'timero' };
}

export function createPool(connectionString) {
  return new pg.Pool({ ...pgOptions(connectionString), statement_timeout: 6000, max: 12 });
}

export async function transaction(db, run, begin = 'BEGIN') {
  const client = await db.connect();
  let destroy = false;
  try {
    await client.query(begin);
    const result = await run(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch { destroy = true; }
    throw error;
  } finally {
    client.release(destroy);
  }
}
