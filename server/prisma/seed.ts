import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { prisma } from '../src/db.js';
import { slugify } from '../src/lib/slug.js';
import { importPaper } from '../src/lib/importer.js';

const tax = JSON.parse(readFileSync(resolve(import.meta.dirname, 'taxonomy.json'), 'utf8'));

await prisma.user.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
for (const [si, s] of tax.subjects.entries()) {
  const subj = await prisma.subject.upsert({ where: { slug: s.slug }, create: { slug: s.slug, name: s.name, order: si }, update: { name: s.name, order: si } });
  for (const [ci, c] of s.chapters.entries()) {
    const ch = await prisma.chapter.upsert({
      where: { subjectId_slug: { subjectId: subj.id, slug: c.slug } },
      create: { subjectId: subj.id, slug: c.slug, name: c.name, order: ci }, update: { name: c.name, order: ci },
    });
    for (const [ti, name] of (c.topics as string[]).entries()) {
      const slug = slugify(name);
      await prisma.topic.upsert({ where: { chapterId_slug: { chapterId: ch.id, slug } }, create: { chapterId: ch.id, slug, name, order: ti }, update: { name, order: ti } });
    }
  }
}
console.log('taxonomy seeded:', await prisma.topic.count(), 'topics');

// Import every reconciled paper file from research/extracted.
const dir = resolve(import.meta.dirname, '../../research/extracted');
if (existsSync(dir) && !process.env.SKIP_EXTRACTED) {
  for (const f of readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
    const r = await importPaper(prisma, JSON.parse(readFileSync(resolve(dir, f), 'utf8')));
    console.log(f, r.ok ? `imported ${r.imported}` : `REJECTED:\n  ${r.errors.join('\n  ')}`);
  }
}
await prisma.$disconnect();
