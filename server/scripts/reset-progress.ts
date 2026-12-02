// Deletes ALL progress (attempts, flags, mock attempts) for the local user. Questions are untouched.
// Usage: npx tsx scripts/reset-progress.ts --yes
import { prisma } from '../src/db.js';
if (!process.argv.includes('--yes')) { console.log('Refusing without --yes. Download a backup first (Settings).'); process.exit(1); }
const [a, s, m] = await prisma.$transaction([prisma.attempt.deleteMany({}), prisma.userQuestionState.deleteMany({}), prisma.mockAttempt.deleteMany({})]);
console.log(`removed ${a.count} attempts, ${s.count} question states, ${m.count} mock attempts`);
await prisma.$disconnect();
