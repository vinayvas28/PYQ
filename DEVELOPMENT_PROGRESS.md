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
| 6. PYQ ingestion | **Done (11 of 11 years, 1,375 questions)** | Officially verified: 2016, 2017, 2019, 2020, 2022, 2023. Provisional: 2018, 2021, 2024, 2025, 2026. 2016, 2017 and 2025 question text is from non-official scans. See RESEARCH_SOURCES.md |
| 6b. CDS GK ingestion | **Done (6 sittings, 720 questions)** | 2024-I to 2026-II. Officially verified: 2024-I, 2025-II. Provisional: 2024-II, 2025-I, 2026-I, 2026-II. New `exam` field (CAPF / CDS-I / CDS-II) on papers and questions; Exam filter in Practice; full-paper and mixed CDS mocks. See RESEARCH_SOURCES.md |
| 6c. CSE Prelims GS I ingestion | **Done (2 years, 200 questions)** | 2025 officially verified, 2026 provisional. Exam value `CSE`, paper `GS-I`; Exam filter option and a mixed 100-question CSE mock. CSAT out of scope. See RESEARCH_SOURCES.md |
| 7. Testing & deployment | **Partly done** | 23 automated tests, browser end-to-end check, deployment notes in SETUP.md |

## Verified so far

- `npm test`: 24/24 passing (the new test checks that a CDS paper of the same year stays separate and that the exam filter works). Covers creation and retrieval, classification, correct/incorrect evaluation, answer hiding and reveal, attempt history (wrong then right), bookmarks, revision, accuracy, mock scoring with negative marking, dropped-question exclusion, persistence through a fresh DB connection, JSON/CSV import validation, admin audit trail, export, coverage reconciliation, backup round-trip, and Unicode text.
- Browser end-to-end check (headless Chrome): choose an option → *Show answer* shows red/green → reload → the palette still shows the results.
- Screenshots checked at 1400 px and 420 px wide.

## Bugs found and fixed during the build

1. **Database encoding**: the cluster was initialised as WIN1252 (the Windows locale), so `≡` and `₹` were rejected. It is now forced to UTF-8, the launcher warns if the encoding is anything else, and a Unicode regression test was added. The failed import rolled back cleanly, confirming that imports are all-or-nothing.
2. **Mobile overflow**: `fieldset` has `min-width: min-content` by default, and grid tracks were not `minmax(0,1fr)`.
3. **Colour token clash**: a token named `right` collided with Tailwind's `text-right` (alignment). Renamed to `correct`.
4. **Chart bars not drawn on first paint**: animations are now off, which also suits reduced-motion users.

## Next steps (in order)

1. Find official keys for 2018, 2021, 2024 and 2025, and apply the 2026 key when UPSC publishes it (`build_paper.py` re-checks every answer).
2. Replace the non-official 2016, 2017 and 2025 paper copies with official ones if they can be obtained.
3. CDS GK: apply official keys for 2024-II, 2025-I, 2026-I and 2026-II when found (UPSC posts them under `www.upsc.gov.in/uploads/YYYY/MM/` a few days after each final result), and replace the re-typeset 2025-II copy with the official booklet if it appears.
4. CSE Prelims: apply the official 2026 GS I key when UPSC publishes it (after the final CSE 2026 result) as `research/keys/cse2026.json`, then re-run `build_paper.py cse2026`.
5. Review questions flagged "LOW CONFIDENCE", "AMBIGUITY" or "NO SOURCE FOUND", and the 2020 items where the official key conflicts with standard sources (Q50, Q57, Q72).
