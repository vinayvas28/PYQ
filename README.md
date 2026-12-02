# CAPF PYQ Master

A local-first practice platform for **UPSC CAPF (Assistant Commandants) Paper I – General Ability and Intelligence**, built on original previous-year questions (PYQs), 2016–2026.

The rule this project is built around: **every question in the bank is transcribed from an original UPSC paper, and every answer says where it came from.** Nothing is generated to make the bank look complete. See [RESEARCH_SOURCES.md](RESEARCH_SOURCES.md) for exactly what is in, what is missing, and why.

## What it does

- **Question bank** organised Subject → Chapter → Topic (11 subjects, 86 chapters, 406 topics), with multiple topic tags per question.
- **UPSC-style MCQs**: the answer stays hidden until *Show answer*; then the correct option turns green, your wrong choice red, with the explanation, source paper, answer source and verification status.
- **Progress that survives restarts**, stored in PostgreSQL: every attempt is kept (never overwritten), plus latest result, bookmarks, revision list and review marks.
- **Practice modes**: chapter, subject, year-wise, incorrect, unattempted, revision, random, and **full-length mock tests** (125 questions, timer, palette, mark for review, auto-submit, per-year marking scheme with configurable negative marking).
- **Dashboard and analytics**: totals, accuracy (latest and all-time), subject/chapter/topic accuracy, weakest areas, most-missed topics, daily activity, year distribution, revision progress.
- **Search and filters**: text, subject, chapter, topic, year, question number, progress state, verification status.
- **Admin**: add/edit/delete questions, re-tag, change answers with an audit trail, JSON/CSV import with validation, JSON/CSV export, duplicate finder, review queue, error reports.
- **Research coverage tracker** comparing what's in the DB with each source paper.
- Light and dark themes; works on desktop and mobile.

## Quick start

```bash
npm run setup        # install, migrate, seed taxonomy + import research/extracted/*.json
npm run db           # terminal 1: local PostgreSQL on :5433 (no admin rights or Docker needed)
npm run dev:api      # terminal 2: API on :4000
npm run dev:web      # terminal 3: app on http://localhost:5173
```

Run `npm run db` before `setup` on first install (setup needs the database). Full details are in [SETUP.md](SETUP.md).

## Documents

| File | Contents |
|---|---|
| [SETUP.md](SETUP.md) | Requirements, environment variables, commands, using your own PostgreSQL, backups |
| [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) | Tables, relationships, constraints and the reasons behind them |
| [RESEARCH_SOURCES.md](RESEARCH_SOURCES.md) | Source inventory per year, verification rules, known gaps |
| [DATA_IMPORT_GUIDE.md](DATA_IMPORT_GUIDE.md) | Paper JSON / CSV formats and the transcription workflow |
| [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md) | Phase plan, what's done, what's next |

## Stack

React 19 + Vite + TypeScript + Tailwind CSS 4 + Recharts · Node + Express 5 + TypeScript · PostgreSQL 18 · Prisma 7 · Vitest + Supertest.
