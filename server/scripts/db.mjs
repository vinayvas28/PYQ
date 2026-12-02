// Runs a local PostgreSQL (real binaries via embedded-postgres) so no admin install/Docker is needed.
// Skip this entirely if you point DATABASE_URL at your own PostgreSQL server.
import EmbeddedPostgres from 'embedded-postgres';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const dir = resolve(import.meta.dirname, '../../data/pg');
const port = Number(process.env.PGPORT ?? 5433);
const pg = new EmbeddedPostgres({ databaseDir: dir, user: 'capf', password: 'capf', port, persistent: true,
  // UTF8 regardless of the Windows code page, or non-Latin text (≡, ₹, Hindi) is rejected.
  initdbFlags: ['--encoding=UTF8', '--locale=C'] });

if (!existsSync(resolve(dir, 'PG_VERSION'))) await pg.initialise();
await pg.start();
try { await pg.createDatabase('capf'); } catch { /* already exists */ }
const client = pg.getPgClient(); await client.connect();
const { rows } = await client.query('SHOW server_encoding'); await client.end();
if (rows[0].server_encoding !== 'UTF8') console.warn(`WARNING: database encoding is ${rows[0].server_encoding}; delete data/pg and restart to re-initialise as UTF8.`);
console.log(`PostgreSQL ready on postgresql://capf:capf@localhost:${port}/capf`);
const stop = async () => { await pg.stop(); process.exit(0); };
process.on('SIGINT', stop); process.on('SIGTERM', stop);
