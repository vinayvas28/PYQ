-- Add the exam a paper belongs to (CAPF | CDS-I | CDS-II); existing rows are CAPF.
ALTER TABLE "ExamPaper" ADD COLUMN "exam" TEXT NOT NULL DEFAULT 'CAPF';
ALTER TABLE "Question" ADD COLUMN "exam" TEXT NOT NULL DEFAULT 'CAPF';
DROP INDEX "ExamPaper_year_paper_key";
CREATE UNIQUE INDEX "ExamPaper_exam_year_paper_key" ON "ExamPaper"("exam", "year", "paper");
CREATE INDEX "Question_exam_idx" ON "Question"("exam");
