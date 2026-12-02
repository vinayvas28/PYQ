// Fresh capf_test database per run: create, migrate, seed taxonomy. Requires `npm run db` running.
import { execSync } from 'node:child_process';
import pg from 'pg';

export default async function () {
  const c = new pg.Client({ connectionString: 'postgresql://capf:capf@localhost:5433/postgres' });
  await c.connect();
  await c.query('DROP DATABASE IF EXISTS capf_test WITH (FORCE)');
  await c.query('CREATE DATABASE capf_test');
  await c.end();
  const env = { ...process.env, DATABASE_URL: 'postgresql://capf:capf@localhost:5433/capf_test' };
  execSync('npx prisma migrate deploy', { env, stdio: 'ignore' });
  execSync('npx tsx tests/seed-taxonomy-only.ts', { env, stdio: 'inherit' });
}
