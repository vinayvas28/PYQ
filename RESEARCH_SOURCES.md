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

| Year | Question paper (official) | Final answer key (official) | In the bank |
|---|---|---|---|
| 2016 | **Not found yet** | ✅ `AnsKey_CAPFACs_Exam_20160001.pdf` (Series A, 2 dropped) | — |
| 2017 | **Not found yet** | ✅ `AnsKey-CAPF-2017.pdf` | — |
| 2018 | ⚠ `CAPF-2018-GENERAL-ABILITY.pdf` known, but only truncated or failed captures so far | **Not found yet** | — |
| 2019 | ✅ `QP-CAPF-19-GEA.pdf` (Series A, 48 pp) | ✅ `AnsKey-CAPF-2019-270922.pdf` (Series A, 1 dropped) | **125/125, officially verified** (Q14 dropped) |
| 2020 | ✅ `QP-CAPF-20-Gen_Ability_Intelligence.pdf` (Series A) | ✅ `AnsKey-CAPF-2020-040322.pdf` (Series A, none dropped) | **125/125, all officially verified** |
| 2021 | **Not found yet** | **Not found yet** | — |
| 2022 | ✅ `QP-CAPF-22-GAI-080822.pdf` (Series A, 48 pp) | ✅ `AnsKey-CAPF-2022-130923.pdf` (Series A, 1 dropped) | **125/125, officially verified** (Q40 dropped) |
| 2023 | ✅ `QP_CAPF_2023_GAI_07082023.pdf` (44 pp) | ✅ `AnsKey-CAPF-AC-2023-GAT-090724.pdf` (Series A, 3 dropped) | **125/125, officially verified** (Q70, Q102, Q111 dropped) |
| 2024 | ✅ `QP_CAPF_2024_GEN-ABILITY-AND-INTELLI_05082024.pdf` (Series A) | **Not found yet** | **125/125, answers provisional** |
| 2025 | **Not found yet** | ⚠ `AnsKey-CAPFACs-Exam-2025-GAI-110826.pdf` known, but the capture is an HTML page, not the PDF | — |
| 2026 | ✅ `QP-CAPF-Exam-2026-GENERAL-ABILITY-AND-INTELLIGENCE-200726.pdf` (Series A, live on the new UPSC site) | **Not published yet** (UPSC releases final keys after the final result) | **125/125, answers provisional** |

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

- **Missing originals**: question papers for 2016, 2017, 2021 and 2025, and a complete 2018 file. Coaching-site copies exist but are not used. Possible routes: an RTI request to UPSC, a library or institute archive, or further Wayback captures.
- **Missing keys**: 2018, 2021, 2024 (not yet located) and 2026 (not yet published). Until then those answers can at best be *independently verified* with a cited reference per question.
- **Hindi text** is not transcribed yet (the schema supports `language`; English only for now).
- **Current-affairs questions** are dated: answers reflect the facts at exam time, and explanations say so where relevant.
