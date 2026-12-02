// Same as prisma/seed.ts but without importing research/extracted, so tests use only fixtures.
process.env.SKIP_EXTRACTED = '1';
await import('../prisma/seed.js');
