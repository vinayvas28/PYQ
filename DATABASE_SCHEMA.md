# Database schema

PostgreSQL via Prisma. Source of truth: [`server/prisma/schema.prisma`](server/prisma/schema.prisma); migrations in `server/prisma/migrations/`.

```
Subject 1─* Chapter 1─* Topic *─* Question (via QuestionTopic, one row isPrimary)
ExamPaper 1─* Question                ExamPaper *─1 SourceDocument (question paper / answer key)
Question 1─* AnswerVerification      (append-only answer audit trail)
User 1─* Attempt *─1 Question        (append-only attempt history)
User 1─* UserQuestionState *─1 Question   (latest result + flags, one row per user/question)
Question 1─* ErrorReport
MockTest 1─* MockTestQuestion *─1 Question;  MockTest 1─* MockAttempt *─1 User
```

## Content tables

| Table | Key columns | Notes |
|---|---|---|
| `Subject`, `Chapter`, `Topic` | `slug`, `name`, `order` | Unique `slug` per parent. Seeded from `server/prisma/taxonomy.json`. Every chapter has a *General / Miscellaneous* topic so a question is never forced into a wrong topic. |
| `SourceDocument` | `year`, `kind` (QUESTION_PAPER / ANSWER_KEY / NOTICE / OTHER), `url` (unique), `archiveUrl`, `localPath`, `sha256`, `isOfficial`, `series` | One row per physical document. `sha256` ties the record to the exact file in `research/sources/`. |
| `ExamPaper` | `year`+`paper` unique, `totalQuestions`, `maxMarks`, `durationMinutes`, `negativeMarkFraction`, `series`, `questionPaperId`, `answerKeyId` | Holds the **per-year marking scheme** (nothing hard-coded app-wide) and the booklet series the stored numbering follows. `totalQuestions` is what the source paper prints and drives coverage reconciliation. |
| `Question` | `examPaperId`+`originalQuestionNumber` unique, `year`, `questionText`, `optionA–D`, `correctOption` (A–D, nullable), `isDropped`, `explanation` (null = pending), `answerSource`, `verificationStatus`, `language`, `extractionNotes`, `hasFigure`, timestamps | Indexed on `year` and `verificationStatus`. Options are columns because every CAPF Paper I MCQ has exactly four; this keeps queries and imports simple. |
| `QuestionTopic` | PK (`questionId`, `topicId`), `isPrimary` | Multi-tagging. Subject and chapter are derived through the topic, so they can never disagree with it. |
| `AnswerVerification` | `questionId`, `answer`, `status`, `method`, `source`, `notes`, `createdAt` | A row is appended whenever a question's answer or status is created or changed (import or admin edit). |

### Verification status

| Status | Meaning | Enforced rule |
|---|---|---|
| `OFFICIALLY_VERIFIED` | Matches the official UPSC answer key | needs an answer **and** the paper's answer-key source must be `isOfficial` |
| `INDEPENDENTLY_VERIFIED` | No official key; checked against authoritative references | needs an answer **and** `answerSource` |
| `NEEDS_REVIEW` | Not yet checked; any answer shown is provisional | — |
| `DISPUTED` | Sources conflict, or UPSC dropped the question | dropped ⇒ must be DISPUTED with answer null |

Rules live in `questionRuleErrors()` in `server/src/lib/importer.ts` and are applied to file imports, CSV imports and admin edits alike.

## Progress tables

| Table | Notes |
|---|---|
| `User` | Single local user (id 1) for now; all progress is keyed by `userId`, ready for auth. |
| `Attempt` | **Append-only.** One row per reveal / mock answer: `selectedOption` (null = revealed without answering), `isCorrect` (null when the question has no gradable answer), `timeSpentSec`, `mode`, `mockAttemptId`. Indexed on (`userId`,`questionId`) and (`userId`,`createdAt`). |
| `UserQuestionState` | PK (`userId`,`questionId`). Latest result (`lastSelected`, `lastIsCorrect`, `lastAttemptAt`), counters (`attemptsCount`, `correctCount`), flags (`bookmarked`, `markedForRevision`, `markedForReview`) and `draftSelected` (chosen but not yet revealed, so you can come back later). Wrong-then-right leaves two `Attempt` rows and `lastIsCorrect = true`. |
| `ErrorReport` | User reports from the question screen; shown in the admin review queue. |
| `MockTest`, `MockTestQuestion` | A fixed question set with its own `durationMinutes`, `marksPerQuestion`, `negativeMarkFraction` copied from the paper's scheme at creation. |
| `MockAttempt` | `startedAt`, `submittedAt`, `responses` JSON (`{questionId: {selected, review}}`, autosaved), and the score summary. Submitting also writes normal `Attempt` rows, so mock answers count in analytics. |

## Scoring

`scoreTest()` in `server/src/lib/scoring.ts`: correct = +marksPerQuestion; wrong = −marksPerQuestion × negativeMarkFraction; unanswered = 0; dropped or unknown-answer questions are excluded from both score and maximum.

## Accuracy

- **Accuracy** (dashboard headline) = latest-result correct ÷ (latest correct + latest incorrect), one vote per question.
- **Historical accuracy** = all graded attempts ever.
