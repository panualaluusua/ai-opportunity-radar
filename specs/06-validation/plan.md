# Slice 6 – Validation on real tickets: test plan (written before the run)

Written 3 Dec 2026, before any real data was mined. Success criteria are fixed here so the result cannot be tuned
after the fact.

## Question
Does the radar find recurring kinds of work in **real** tickets (not our synthetic set), and would a person trust the
cards: one card = one recurring request, counts right, no cards made from noise?

## Data
**Zenodo 7648117, "Classification of IT Support Tickets"** (v2, 1 Dec 2022, CC BY 4.0). 2,229 real tickets from an IT
support company in Brazil, one free-text field each, PII replaced by tags such as [NAME]. Three IT support professionals
labelled every ticket with one of **7 categories** (ground truth). Languages: mainly English, also German, Portuguese,
Spanish. Files: X_train/X_test (text), y_train/y_test (labels), 1.2 MB total.
- Kept out of the repo (`validation/data/`, gitignored); the report cites the source and licence.
- No summary field: the first line of the text is used as the summary, the rest as the description.
- No dates, projects, links or worklogs: the run tests grouping, card building and the shared-core rule only. Volume
  per month, reach, hand-offs and rework cannot be tested on this data (they are covered by the live sample run).

## Procedure
1. **Out-of-the-box run (the result we report):** the business-teams pack exactly as shipped (threshold 0.15, min 6
   tickets, shared core 2 terms ≥ 55 %), all 2,229 tickets as one project. No tuning on this data.
2. **Blind review:** for every card, I read the five example tickets without seeing the labels and record: one recurring
   request? (yes / partly / no) and a short name. Done before computing label metrics.
3. **Label metrics** against the human categories.
4. **Stability:** 5 runs on random 80 % subsamples (fixed seeds); a card is stable when a card with Jaccard ≥ 0.5 on the
   shared tickets appears in ≥ 4 of 5 runs.
5. **Sensitivity (reported separately, not used for the verdict):** thresholds 0.10–0.25, English-only subset.

## Metrics and success criteria
| # | Metric | Pass if |
|---|---|---|
| M1 | Card purity = share of the card's tickets with its majority label | weighted mean ≥ 0.75 **and** ≥ 70 % of cards ≥ 0.70 |
| M1b | Lift over chance: mean purity minus the purity of same-size random groups | ≥ 0.20 |
| M2 | Coverage = tickets in cards / all tickets | reported only (expect 15–60 %; real queues have a long tail) |
| M3 | Blind review: cards judged "one recurring request" | ≥ 70 % yes (partly counts half) |
| M4 | Stability: stable cards / cards | ≥ 70 % |
| M5 | Noise: cards whose blind review is "no" **and** purity < 0.5 | ≤ 10 % of cards |
| M6 | Counts: every card's ticket count equals its listed keys; examples belong to the card | 100 % (automatic) |

Verdict: **works** if M1, M1b, M3, M4 and M5 pass; **works with limits** if M1/M3 pass but M4 or M5 does not;
**does not work** otherwise. Whatever the result, the report states it plainly with the numbers.

## Known risks (stated in advance)
- The stemmer, stopwords and synonyms are English; non-English tickets will group worse. Reported per language
  (detected by stopword share).
- 7 categories are coarse ("Hardware", "Access" …); cards are finer (a recurring request inside a category). So M1
  checks that a card stays inside one category; recall per category is not expected.
- Kinds of work in the pack are written for business teams; on IT tickets many cards may fall to "needs a closer look".
  Reported, not a failure criterion.

## Deliverables
`scripts/validate/zenodo.ts` (loader + run + metrics), `validation/report-zenodo.md` (results, verdict, examples),
`validation/blind-review.md` (review sheet). Optional second dataset (Hugging Face customer-support-tickets, 61.8k,
CC BY-NC 4.0, queue + tags) only with Panu's OK.

## Outcome (3 Dec 2026)
Run 1 (as shipped): does not work by the rule (M1, M3, M5 fail). Run 2 (concentration rule, chosen after run 1): passes M1 purity, M1b, M3, M4, M5, M6; fails M1 share of cards >= 0.70 by one card (68 %). Held-out dataset still needed. Summary: `validation/README.md`.
