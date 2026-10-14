import fs from 'node:fs';
import path from 'node:path';
import { Pool } from 'pg';

const env = {};
const envPath = path.join(process.cwd(), '.env.local');
for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
  const match = line.match(/^([\w.-]+)\s*=\s*(.*)$/);
  if (!match) continue;
  env[match[1]] = match[2].trim().replace(/^['"]|['"]$/g, '');
}

const pool = new Pool({ connectionString: env.DATABASE_URL });
try {
  const result = await pool.query(`
    SELECT
      (SELECT count(*)::int FROM material_categories) AS categories,
      (SELECT count(*)::int FROM material_types) AS material_types,
      (SELECT count(*)::int FROM test_definitions) AS definitions,
      (SELECT count(*)::int FROM test_definition_versions) AS versions,
      (SELECT count(*)::int FROM unit_definitions) AS units,
      (SELECT count(*)::int FROM test_requests) AS requests
  `);
  console.log(JSON.stringify(result.rows[0]));
} finally {
  await pool.end();
}
