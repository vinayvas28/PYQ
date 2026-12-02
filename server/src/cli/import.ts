// Usage: npm run import -- <file.json> [...]
import { readFileSync } from 'node:fs';
import { prisma } from '../db.js';
import { importPaper } from '../lib/importer.js';

let failed = false;
for (const f of process.argv.slice(2)) {
  const r = await importPaper(prisma, JSON.parse(readFileSync(f, 'utf8')));
  console.log(f, r.ok ? `imported ${r.imported} questions (year ${r.year})` : `REJECTED:\n  ${r.errors.join('\n  ')}`);
  failed ||= !r.ok;
}
await prisma.$disconnect();
process.exit(failed ? 1 : 0);
