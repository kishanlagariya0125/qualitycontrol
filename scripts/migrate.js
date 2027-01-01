/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

// Read local environment files manually when Next.js is not loading them.
if (!process.env.DATABASE_URL) {
  for (const envName of ['.env.local', '.env']) {
    const envPath = path.join(__dirname, '..', envName);
    if (!fs.existsSync(envPath)) continue;
    const envContent = fs.readFileSync(envPath, 'utf-8');
    envContent.split('\n').forEach((line) => {
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
      if (!match || process.env[match[1]]) return;
      let value = match[2] || '';
      if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
      if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
      process.env[match[1]] = value;
    });
  }
}

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL must be configured before running migrations.');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function runMigration() {
  try {
    const migrationDir = path.join(__dirname, '..', 'db', 'migrations');
    const migrations = fs.readdirSync(migrationDir)
      .filter((file) => /^\d+_.+\.sql$/.test(file))
      .sort();
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename VARCHAR(255) PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    const baseSchemaExists = await pool.query("SELECT to_regclass('public.sites') IS NOT NULL AS exists");
    const applied = await pool.query('SELECT filename FROM schema_migrations');
    const appliedNames = new Set(applied.rows.map((row) => row.filename));

    // Databases created before the migration ledger existed already contain the
    // base schema and migrations 001-008. Baseline those files, then safely
    // apply the newer additive migrations through the normal ledger.
    if (baseSchemaExists.rows[0].exists && appliedNames.size === 0) {
      for (const file of migrations.filter((name) => /^(00[1-8])_/.test(name))) {
        await pool.query('INSERT INTO schema_migrations (filename) VALUES ($1) ON CONFLICT DO NOTHING', [file]);
        appliedNames.add(file);
      }
    }

    for (const file of migrations) {
      if (appliedNames.has(file)) continue;
      const sqlPath = path.join(migrationDir, file);
      console.log(`Running migration from: ${sqlPath}`);
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query(fs.readFileSync(sqlPath, 'utf-8'));
        await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
        await client.query('COMMIT');
        appliedNames.add(file);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    }
    console.log('✓ Migration executed successfully.');
    const workflowSeeder = path.join(__dirname, 'seed-handbook-workflows.cjs');
    if (fs.existsSync(workflowSeeder)) {
      require('child_process').execFileSync(process.execPath, [workflowSeeder], { stdio: 'inherit' });
    }
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runMigration();
