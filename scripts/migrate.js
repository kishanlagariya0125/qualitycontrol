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
    const baseSchemaExists = await pool.query("SELECT to_regclass('public.sites') IS NOT NULL AS exists");
    for (const file of migrations) {
      if (file === '001_initial.sql' && baseSchemaExists.rows[0].exists) {
        console.log('Skipping 001_initial.sql because the existing base schema is present.');
        continue;
      }
      const sqlPath = path.join(migrationDir, file);
      console.log(`Running migration from: ${sqlPath}`);
      await pool.query(fs.readFileSync(sqlPath, 'utf-8'));
    }
    console.log('✓ Migration executed successfully.');
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runMigration();
