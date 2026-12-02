# Setup

## Requirements

- Node.js 22 or newer (developed on Node 26)
- Python 3.10+ with `pymupdf` (`pip install pymupdf`) — only for the research scripts that render PDF pages
- No PostgreSQL install is needed: `npm run db` runs real PostgreSQL 18 binaries from the `embedded-postgres` package, in user space. To use your own server instead, point `DATABASE_URL` at it and skip `npm run db`.

## First run

```bash
# terminal 1 – database (keep it running)
npm --prefix server install
npm run db                    # prints "PostgreSQL ready on postgresql://capf:capf@localhost:5433/capf"

# terminal 2 – one-time setup, then the API
npm run setup                 # installs client deps, applies migrations, seeds taxonomy, imports research/extracted/*.json
npm run dev:api               # http://localhost:4000/api

# terminal 3 – the app
npm run dev:web               # http://localhost:5173
```

The database files live in `data/pg/` and survive restarts. The cluster is initialised as **UTF-8** (needed for ₹, ≡, Hindi text); if you ever see a `WIN1252` warning from `npm run db`, stop it, delete `data/pg/` and start again (you will need to re-import; restore progress from a backup).

## Environment variables (`server/.env`)

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | `postgresql://capf:capf@localhost:5433/capf` | PostgreSQL connection string used by the API, migrations and import scripts |
| `PORT` | `4000` | API port (the Vite dev server proxies `/api` to it) |
| `PGPORT` | `5433` | Port used by `npm run db` for the embedded server |

`server/.env.example` holds the defaults.

## Commands

| Command | Where | What it does |
|---|---|---|
| `npm run db` | root | Start local PostgreSQL |
| `npm run setup` | root | Install, migrate, seed, import |
| `npm run dev:api` / `npm run dev:web` | root | API (watch mode) / web app |
| `npm test` | root | Server test suite (creates and drops a separate `capf_test` database; needs `npm run db` running) |
| `npm run build` | root | Production build of the web app into `client/dist` |
| `npm --prefix server run migrate` | | Apply migrations (`prisma migrate deploy`) |
| `npm --prefix server run seed` | | Re-seed taxonomy and re-import every `research/extracted/*.json` (idempotent) |
| `npm --prefix server run import -- file.json` | | Import one paper file (all-or-nothing) |
| `npm --prefix server run typecheck` | | TypeScript check |
| `python -I research/scripts/build_paper.py 2024` | | Build `research/extracted/2024.json` from transcription + metadata + key |
| `bash research/scripts/fetch_sources.sh` | | Download/verify source PDFs into `research/sources/upsc/` |

## Backups

- **Your progress**: Settings → *Download backup* (JSON of every attempt, bookmark and revision mark). *Restore* matches questions by year and question number, so it works even after rebuilding the database.
- **Question bank**: Question admin → Export → JSON (re-importable) or CSV.
- **Whole database**: `data/pg/` can be copied while `npm run db` is stopped, or use `pg_dump` against `DATABASE_URL`.

## Deployment notes

This first version is single-user and local (user id 1, no login). To host it for more than one person, add authentication and replace `USER_ID` in `server/src/db.ts` with the signed-in user; the schema already keys all progress by `userId`. Serve `client/dist` as static files and run the API behind the same origin (or configure CORS).
