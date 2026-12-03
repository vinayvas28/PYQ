# Research sources and verification

Status as of 2 December 2026. The live per-year numbers are on the app's **Research coverage** page.

## Ground rules

1. Only questions transcribed from an **original UPSC Paper I booklet** enter the bank. No generated, reconstructed or "memory-based" questions.
2. Wording, options, numbering and typos are kept exactly as printed (English version). Figures that can't be reproduced as text are described in square brackets, with `hasFigure` set and a note.
3. Answers come from the **official UPSC final answer key** whenever one exists. UPSC publishes keys **per booklet series (A–D)**, so a key is only applied to a transcription of the same series. Questions UPSC dropped ("X" in the key) are stored as *Disputed*, have no answer, and are excluded from mock scoring.
4. Where no official key has been found, the maintainer's own worked answer is stored as **provisional** (`NEEDS_REVIEW`), and the app labels it as provisional. Questions whose answer can't be settled confidently have no answer at all.
5. When an official key is applied, every answer is compared with the maintainer's independent answer. A disagreement keeps the **official** answer, clears the explanation (it argued for the other option) and adds a note, so it can be investigated rather than hidden.
6. Each source PDF is kept in `research/sources/upsc/`, with its SHA-256 in `research/sources/SHA256SUMS` and its original URL in the question's provenance.

## Where the files come from

UPSC replaced its website in 2026. The new site (`upsc.gov.in/previous-exam-details/` and its JSON endpoint `/api/exam-resources/remaining`) only lists CAPF question papers for **2026**. For other years it lists cut-offs and marks only. The papers and keys from the old site (`upsc.gov.in/sites/default/files/...`) were found by enumerating the Internet Archive's capture index (CDX) by filename prefix, then downloaded from the raw (`id_`) captures. Several archived captures were cut off at exactly 1 MB; `research/scripts/fetch_sources.sh` rejects those and tries other captures.

Coaching websites (Aglasem, Jagran Josh, Prepp, Careers360, etc.) were used **only to discover** that a document exists. No question or answer in the bank comes from them.

## Inventory (Paper I – General Ability and Intelligence)

All 11 years are in the bank: **1,375 questions**.

| Year | Question paper | Answer key | In the bank |
|---|---|---|---|
| 2016 | ⚠ Scan of the original Series A booklet via IASExamPortal (no upsc.gov.in copy found) | ✅ Official (Series A, 2 dropped) | 125/125, officially verified answers |
| 2017 | ⚠ Scan of the original Series A booklet via IASExamPortal | ✅ Official (Series A, 1 dropped) | 125/125, officially verified answers |
| 2018 | ✅ Official `CAPF-2018-GENERAL-ABILITY.pdf` (Series A, full 2018 capture) | **Not found** | 125/125, provisional answers |
| 2019 | ✅ Official (Series A) | ✅ Official (1 dropped) | 125/125, officially verified |
| 2020 | ✅ Official (Series A) | ✅ Official | 125/125, officially verified |
| 2021 | ✅ Official `GENERAL ABILITY AND INTELLIGENCE_0.pdf` (Series A, archived 2022) | **Not found** | 125/125, provisional answers |
| 2022 | ✅ Official (Series A) | ✅ Official (1 dropped) | 125/125, officially verified |
| 2023 | ✅ Official (Series A) | ✅ Official (3 dropped) | 125/125, officially verified |
| 2024 | ✅ Official (Series A) | **Not found** | 125/125, provisional answers |
| 2025 | ⚠ Phone photos of a candidate's Series C booklet via Testbook | ⚠ Official key not retrievable; Testbook's unofficial key used only for cross-checking | 125/125, provisional answers |
| 2026 | ✅ Official (Series A) | Not yet published | 125/125, provisional answers |

**Non-official copies (2016, 2017, 2025).** UPSC no longer hosts these papers and no archived copy was found. The question text was transcribed from scans/photos of the printed booklets, which carry the booklet's own series code and page layout. They are marked `isOfficial: false` in the paper metadata. For 2016 and 2017 every transcribed question was checked against the official UPSC key with no disagreements, which confirms the scans match the official Series A booklets.

**Provisional answers.** For 2018, 2021, 2024, 2025 and 2026 the answers are the maintainer's own and are labelled provisional in the app. Wherever an answer is uncertain, ambiguous, or has no source, the question's note says so (look for "AMBIGUITY", "LOW CONFIDENCE" or "NO SOURCE FOUND"). For 2025, every answer that differs from Testbook's unofficial key (22 questions) says so in its note.

All the papers are bilingual scans with no text layer, so text extraction needs OCR or manual transcription (see DATA_IMPORT_GUIDE.md).

## Per-year notes

### 2019, 2022, 2023 (complete, officially verified)
- Series A booklets: 2019 GHY-F-BST, 2022 JDFG-U-PFT, 2023 FWLB-F-GAI. 125 questions, 250 marks, one-third negative marking.
- The maintainer's independent answers were checked against each official key: **no disagreements** in any of the three years.
- Dropped by UPSC (stored as Disputed, excluded from scoring): 2019 Q14; 2022 Q40; 2023 Q70, Q102, Q111.
- Figures transcribed as text descriptions (flagged): 2019 Q113 and Q120 (maps), Q116 (number wheel).
- Every answered question has an explanation except 2023 Q105 (South Indian textile taxes), which still needs an epigraphic source.

### 2020 (complete, officially verified)
- Series A booklet (VMI-U-LHW), 125 questions, 250 marks, one-third negative marking (instruction 10 on the cover).
- The official key matched the maintainer's independent answers on every question that had one, except **Q56, Q57, Q72 and Q95**. Those keep the official answer; their explanations now set out the reasoning the key accepts, and their notes record the original disagreement. In **Q57** and **Q72**, and in **Q50** (first-phase Green Revolution States), the official answer conflicts with standard sources (Heywood and NCERT), so they are flagged for review.
- Q123 is a figure puzzle, transcribed as a text description (flagged).
- All 125 questions have explanations.

### 2026 (complete, provisional)
- Series A booklet (TARP-A-GAT), 125 questions, 250 marks, one-third negative marking.
- 115 answers are provisional; 10 are left blank because they depend on 2026 facts or documents not yet checked, or the item looks flawed (Q2, 5, 7, 10, 16, 23, 27, 30, 31, 41). Q41 appears to have no correct option (all four rights are in the UDHR). Notes explain each.
- Q68 (wall-colouring diagram) is transcribed as a text description (flagged).
- Re-run `build_paper.py 2026` with `keys/2026.json` once UPSC publishes the final key.

### 2024 (complete, provisional)
- Series A booklet (KSCB-A-GAI), 125 questions, 250 marks, one-third negative marking.
- No official final key located. 111 answers are provisional; 14 are left blank because the question is ambiguous or needs a source (Q10, 19, 37, 39, 54, 71, 74, 79, 80, 88, 92, 96, 97, 105). Notes explain each.
- Q54 as printed has no correct option under a literal reading (the tank empties 16 2/3 min after the start; 11 2/3 min is the time after tap C opens).

## Known limitations

- **Non-official paper copies**: 2016, 2017 and 2025 come from coaching-site scans of the printed booklets. Official copies would still be preferable (RTI request to UPSC, or further Wayback captures).
- **Missing keys**: 2018, 2021, 2024 and 2025 (not retrievable) and 2026 (not yet published). Re-run `build_paper.py` with a `keys/<year>.json` when one is found.
- **Hindi text** is not transcribed yet (the schema supports `language`; English only for now).
- **Current-affairs questions** are dated: answers reflect the facts at exam time, and explanations say so where relevant.
