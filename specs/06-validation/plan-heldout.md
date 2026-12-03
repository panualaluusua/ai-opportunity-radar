# Slice 6b – Held-out check and business impact: test plan (written before the run)

Written 3 Dec 2026, before the data was downloaded. The radar is frozen as it was after the Zenodo run (business-teams
pack, threshold 0.15, min 6 tickets, shared core 2 terms ≥ 55 %, concentration ≥ 0.5). **No parameter is changed on
this data.**

## Main question (Panu, 3 Dec)
Would leadership get **business impact** from these cards? Concretely: does a short list of cards cover a large share
of the work, is that work something a known solution type can take over, and would a person act on the cards?

## Data
Hugging Face `Tobi-Bueck/customer-support-tickets`, file `aa_dataset-tickets-multi-lang-5-2-50-version.csv`
(26 MB, CC BY-NC 4.0: used for evaluation only, not redistributed, kept out of the repo). **Synthetic**: the dataset
card says it comes from a "Synthetic IT Ticket Generator". It is held-out (never seen by the radar), not real.
Fields: subject, body, answer, type, queue, priority, language, business type, tags. No dates, teams, links or time.

Sample: English tickets only (the radar's stemming is English; the Zenodo run already showed the language limit),
3,000 tickets drawn with a fixed seed (the app reads at most 3,000 per run), as one project.

## Procedure
1. Run the frozen radar on the sample.
2. **Blind review** of every card before looking at queue, type or tags: one recurring request (yes / partly / no),
   a short name, and **"would a manager act on this?"** (act / maybe / no) with one line why.
3. Label metrics against `queue` (department) and the first tag.
4. Stability on 5 random 80 % subsamples. Repeat the whole run on a second 3,000-ticket sample (different seed).

## Success criteria
Grouping (same as the Zenodo plan): M1 weighted queue purity ≥ 0.75 and ≥ 70 % of cards ≥ 0.70; M1b lift ≥ 0.20;
M3 blind "one recurring request" ≥ 70 %; M4 stability ≥ 70 %; M5 noise ≤ 10 %.

Business impact (new, fixed now):
| # | Metric | Pass if |
|---|---|---|
| B1 | Concentration: share of all tickets in the 5 largest cards | ≥ 20 % |
| B2 | Actionable: share of tickets in cards judged "act" in the blind review | ≥ 25 % of all tickets |
| B3 | Solution fit: share of carded tickets whose card has a concrete solution type (not "to be decided") | ≥ 50 % |
| B4 | Second sample: the same top-5 card names reappear (by blind name) | ≥ 3 of 5 |

Verdict: **impact shown** if B1–B3 pass and grouping passes M1b, M3, M5; **impact possible** if B1 and B2 pass;
otherwise **no impact shown**. The report also re-computes B1–B3 for the Zenodo real-data run (labelled post hoc).

## What cannot be measured here (stated in advance)
Hours saved need handling time per ticket; neither dataset has it. The report gives no hour or euro figure for these
datasets. It shows the formula a customer would use (tickets a month × minutes per ticket × share automated) and where
the radar takes those numbers from in Jira (worklogs, dates), as in the live sample run.

## Outcome (3 Dec 2026)
No impact shown on the held-out synthetic set: B1 3 %, B2 2 %, B3 4 %, B4 2 of 5; grouping fails M1, M1b, M4, M5 (M3 passes, 75 %). Zenodo real data, post hoc: B1 48 %, B2 ≈ 52 %, B3 62 %. Summary: `validation/README.md`.
