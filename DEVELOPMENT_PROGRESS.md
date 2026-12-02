# Development progress

Last updated: 2 December 2026.

## Architecture decisions

| Decision | Why |
|---|---|
| React + Vite + TS + Tailwind 4 + Recharts / Express 5 + TS / PostgreSQL + Prisma 7 | The requested stack. Kept to one small app and one small API, with no extra layers. |
| **Embedded PostgreSQL** (`embedded-postgres`, real PG 18 binaries) | This machine has no PostgreSQL, no Docker and no admin rights. It is still real PostgreSQL, so moving to a hosted server only means changing `DATABASE_URL`. The cluster is forced to UTF-8 (see the bug below). |
| Single local user, no login | The first version is for one person. All progress is keyed by `userId`, so auth can be added later without schema changes. |
| Answer hidden server-side until *Show answer* | The list API never sends `correctOption`/`explanation`. The reveal endpoint returns them **and** records the attempt in one step, so every reveal is saved. |
| Append-only `Attempt` + `UserQuestionState` snapshot | Keeps the full history (wrong, then right) and makes "incorrect / correct / unattempted" filters cheap. |
| Per-year marking scheme on `ExamPaper` | Negative marking is configurable per paper; mocks copy the scheme when they are created. |
| One validator for every entry path | JSON import, CSV import and admin edits share `questionRuleErrors()`, so an "officially verified" answer without an official key cannot get in by any route. |
| Transcription by reading page images, not OCR | The UPSC PDFs are bilingual scans with no text layer. Reading the rendered page images directly is more accurate than Tesseract on these scans, and every line stays traceable to a page. |

## Phase status

| Phase | Status | Notes |
|---|---|---|
| 1. Research & planning | **Done** | Taxonomy (11 subjects / 86 chapters / 406 topics), schema, source inventory (see RESEARCH_SOURCES.md) |
| 2. Foundation | **Done** | Monorepo, DB launcher, migrations, seed, layout, dashboard |
| 3. Question bank | **Done** | CRUD, taxonomy navigation, filters, search, MCQ rendering, reveal + explanation |
| 4. User progress | **Done** | Attempts, history, bookmarks, revision, review marks, drafts, backup/restore |
| 5. Analytics & mocks | **Done** | Charts, subject/chapter/topic tables, weak areas, 8 practice modes, timed mocks with palette and auto-submit |
| 6. PYQ ingestion | **In progress (6 of 11 years, 750 questions)** | **2019, 2020, 2022, 2023: 125/125 each, officially verified** (5 dropped items stored as Disputed). 2024 and 2026: 125/125 each, answers provisional (no official key yet). See RESEARCH_SOURCES.md |
| 7. Testing & deployment | **Partly done** | 23 automated tests, browser end-to-end check, deployment notes in SETUP.md |

## Verified so far

- `npm test`: 23/23 passing. Covers creation and retrieval, classification, correct/incorrect evaluation, answer hiding and reveal, attempt history (wrong then right), bookmarks, revision, accuracy, mock scoring with negative marking, dropped-question exclusion, persistence through a fresh DB connection, JSON/CSV import validation, admin audit trail, export, coverage reconciliation, backup round-trip, and Unicode text.
- Browser end-to-end check (headless Chrome): choose an option → *Show answer* shows red/green → reload → the palette still shows the results.
- Screenshots checked at 1400 px and 420 px wide.

## Bugs found and fixed during the build

1. **Database encoding**: the cluster was initialised as WIN1252 (the Windows locale), so `≡` and `₹` were rejected. It is now forced to UTF-8, the launcher warns if the encoding is anything else, and a Unicode regression test was added. The failed import rolled back cleanly, confirming that imports are all-or-nothing.
2. **Mobile overflow**: `fieldset` has `min-width: min-content` by default, and grid tracks were not `minmax(0,1fr)`.
3. **Colour token clash**: a token named `right` collided with Tailwind's `text-right` (alignment). Renamed to `correct`.
4. **Chart bars not drawn on first paint**: animations are now off, which also suits reduced-motion users.

## Next steps (in order)

1. Find the 2016, 2017, 2021 and 2025 question papers and a complete 2018 paper; find the 2018, 2021 and 2024 keys. Apply the 2026 key once UPSC publishes it (transcription is done).
2. Settle the questions left without an answer (2024: 14; 2026: 10), then explain them; write the 2023 Q105 explanation once a source is found.
3. Review the 2020 items where the official key conflicts with standard sources (Q50, Q57, Q72).
