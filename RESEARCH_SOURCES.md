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

### CDS General Knowledge (2024-I to 2026-II)

The CDS GK paper (120 questions, 100 marks, one-third negative marking) is in the bank for six sittings: **720 questions**. It is stored with `exam` = `CDS-I` / `CDS-II` and `paper` = `GK`. All are Series A booklets.

| Sitting | Question paper | Answer key | In the bank |
|---|---|---|---|
| CDS-I 2024 | ✅ Official (SRSU-S-GKL, Wayback copy of `QP_CDSI2024_GENERAL-KNOWLEDGE_22042024.pdf`) | ✅ Official (Q55 dropped) | 120/120, officially verified |
| CDS-II 2024 | ✅ Official (RAKU-S-GKL, Wayback copy) | **Not found** | 120/120, provisional |
| CDS-I 2025 | ✅ Official (CEBN-S-GKL, Wayback copy) | **Not found** | 120/120, provisional |
| CDS-II 2025 | ⚠ Re-typeset Series A copy (ANFB-S-GKL) by a coaching institute (The Cavalier); no official copy online or archived | ✅ Official (`upsc.gov.in/uploads/2026/08/AnsKey-CDS-II-Examination-2025-GK-130826.pdf`, none dropped) | 120/120, officially verified |
| CDS-I 2026 | ✅ Official (KPRS-S-KLG, `upsc.gov.in/uploads/2026/07/...`) | **Not found** | 120/120, provisional |
| CDS-II 2026 | ✅ Official (BFVS-S-LKG, `upsc.gov.in/uploads/2026/09/...`) | Not yet published | 120/120, provisional |

- The new UPSC site stores files under `www.upsc.gov.in/uploads/YYYY/MM/<original file name>`; the 2025-II key and the 2026 papers were found there.
- CDS-I 2024: the maintainer's answers agreed with the official key on every question.
- CDS-II 2025: the question text comes from a re-typeset (not photographic) copy, so wording may differ slightly from the printed booklet. Its question order and options were confirmed by the official Series A key, which agreed with the maintainer's independent answers on all 120 questions. Marked `isOfficial: false`.
- Questions left without an answer (note says why): 2024-II Q57; 2025-I Q14, Q61; 2026-I Q82; 2026-II Q3, Q47, Q55, Q84, Q98, Q99, Q101, Q103.
- CDS topics use the same taxonomy as CAPF (history, geography, polity, economy, science, environment, current affairs).

### UPSC CSE Prelims, General Studies Paper I (2025, 2026)

GS Paper I (100 questions, 200 marks, two hours, one-third negative marking) is in the bank for two years: **200 questions**. It is stored with `exam` = `CSE` and `paper` = `GS-I`. CSAT (Paper II) is not included. Both are Series A booklets, listed on the new UPSC site's previous-papers page.

| Year | Question paper | Answer key | In the bank |
|---|---|---|---|
| 2025 | ✅ Official (LVPK-O-PSO, `upsc.gov.in/uploads/2026/07/QP-CSP-25-GENERAL-STUDIES-PAPER-I-26052025.pdf`) | ✅ Official (`upsc.gov.in/uploads/2026/05/AnsKeyCivilServicesP-Exam-2025-GeneralStudies-I-130526.pdf`, none dropped) | 100/100, officially verified |
| 2026 | ✅ Official (TDMN-A-ASO, `upsc.gov.in/uploads/2026/07/QP_CSP_2026_GENERAL_STUDIES_PAPER-I_25052026.pdf`) | Not yet published (UPSC releases it after the final CSE result) | 100/100, provisional |

- 2025: the key had already been downloaded before the questions were transcribed, so the comparison is weaker than for other years. The maintainer's answers differed from the key on Q3 and Q64; both keep the official answer and carry a note.
- 2026: 96 provisional answers. Q16 and Q64 have no answer because no option fits the maintainer's reading. Q77 (NIRANTAR) and Q78 (outcomes of the German Chancellor's visit) have no answer because no source was found. Doubtful answers are marked "LOW CONFIDENCE".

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
