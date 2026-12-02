# Data import guide

There are two ways questions enter the bank. Both go through the same validator (`server/src/lib/importer.ts`); a file with **any** invalid question is rejected as a whole, so nothing half-checked slips in.

## 1. Paper JSON (one file per year) — the main path

`research/extracted/<year>.json` (built by `research/scripts/build_paper.py`), imported by `npm --prefix server run seed`, `npm --prefix server run import -- <file>`, or Question admin → Import.

```jsonc
{
  "year": 2024, "paper": "I",
  "totalQuestions": 125,            // as printed on the paper; used for reconciliation
  "maxMarks": 250, "durationMinutes": 120,
  "negativeMarkFraction": 0.3333,   // from the paper's own instructions
  "series": "A",                    // booklet series the numbering follows
  "notes": "…",
  "questionPaper": { "title": "…", "url": "https://upsc.gov.in/…pdf", "archiveUrl": "…", "localPath": "research/sources/upsc/2024_paper1.pdf", "sha256": "…", "isOfficial": true, "series": "A" },
  "answerKey": null,                // or the same shape; isOfficial:true is required for OFFICIALLY_VERIFIED answers
  "questions": [
    {
      "n": 1,                                   // original question number
      "text": "Which one among the following …", // verbatim; statements on separate lines with \n
      "options": { "A": "LISP", "B": "Python", "C": "Prolog", "D": "ML" },
      "answer": "B",                            // or null
      "dropped": false,
      "status": "NEEDS_REVIEW",                 // OFFICIALLY_VERIFIED | INDEPENDENTLY_VERIFIED | NEEDS_REVIEW | DISPUTED
      "answerSource": "…",
      "explanation": "…",                       // or null = explanation pending
      "topics": ["scitech/it/computers-and-internet"],   // subject/chapter/topic slugs, first = primary
      "notes": null,                            // extraction doubts, ambiguity
      "hasFigure": false                        // question depends on a figure not reproduced
    }
  ]
}
```

Validation checks: four non-empty options; unique question numbers ≤ `totalQuestions`; topic slugs exist; status rules from [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md#verification-status). Re-importing a year updates questions in place (matched by year + number), keeps user progress, and logs any answer/status change in `AnswerVerification`.

Topic slugs: `subject-slug/chapter-slug/topic-slug`, where the topic slug is the lower-case, hyphenated topic name from `server/prisma/taxonomy.json` (e.g. `polity/emergency/president-s-rule`). To add a topic, add it to `taxonomy.json` and run the seed.

## 2. CSV — bulk edits for a year that already exists

Question admin → Import → CSV, with the year. The year's paper JSON must be imported first (it carries the source documents, so CSV rows always inherit provenance). Columns (header row required; same as the CSV export):

```
number,question,option_a,option_b,option_c,option_d,answer,dropped,status,answer_source,explanation,topics,notes,has_figure
```

`topics` are slugs separated by `;`. `dropped` / `has_figure` are `true` or `false`. Standard CSV quoting applies (fields with commas, quotes or line breaks in double quotes).

## Transcription workflow (how a year gets into the bank)

1. **Get the source**: add the official URL to `research/sources/urls.txt`; run `bash research/scripts/fetch_sources.sh` (downloads live or via Wayback, rejects truncated captures, writes `SHA256SUMS`).
2. **Render pages**: `python -I research/scripts/render_pages.py research/sources/upsc/<year>_paper1.pdf research/pages/qp<year> 150`. The papers are bilingual scans with no text layer; English pages are the odd-numbered ones.
3. **Transcribe** each English page into `research/transcription/<year>.jsonl` (one question per line: `n`, `text`, `options`, `topics`, `proposed` answer or null, `explanation`, `notes`, `hasFigure`). Wording, spelling and punctuation are kept as printed, including the paper's own typos.
4. **Metadata**: `research/meta/<year>.json` (marking scheme from the booklet cover, series, sources).
5. **Official key** (if found): `research/keys/<year>.json` → `{"series": "A", "answers": "<125 letters, X for dropped>"}`. The series **must** match the transcribed booklet; keys are per series.
6. **Build**: `python -I research/scripts/build_paper.py <year>` → `research/extracted/<year>.json`. With a key, every answer becomes the official one and any disagreement with the provisional answer is flagged (and its explanation cleared for rewriting).
7. **Import** and check the coverage page shows `extracted == totalInSource`.
