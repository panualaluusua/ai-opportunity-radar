# Does the radar work on real tickets? Validation, 3 Dec 2026

**Short answer (updated after the held-out check):**
- **Real helpdesk tickets (Zenodo):** after one fix the test revealed, the radar finds the recurring requests (5 of 6
  grouping criteria). Business impact is large there: the 5 biggest cards hold **48 %** of all tickets and about half of
  all tickets sit in cards a manager would act on (judged after the run, so post hoc).
- **Held-out synthetic tickets (Hugging Face):** the frozen radar shows **no business impact**: only 9 % of tickets end
  in cards, the 5 biggest hold 3 %, and grouping fails most criteria (stability 32 %). This dataset is LLM-generated with
  very varied, polite e-mail text and little real repetition, so it is a hard and atypical test, but it is the result.
- **What that means:** the radar is useful where work really repeats (a typical internal helpdesk or business queue)
  and says honestly when it does not. The fix from the Zenodo run is **not confirmed** on unseen data.

Plan and success criteria, written before the run: [`specs/06-validation/plan.md`](../specs/06-validation/plan.md).
Detailed tables: [`report-zenodo-run1.md`](report-zenodo-run1.md) (as shipped), [`report-zenodo.md`](report-zenodo.md)
(with the fix), blind review sheet: [`blind-review.md`](blind-review.md).

## Data

"Classification of IT Support Tickets", Zenodo record 7648117 (CC BY 4.0, data not copied into this repo). 2,229 real
tickets of an IT support company. Three IT professionals labelled every ticket with one of 7 categories (Support general
762, Fileservice 684, Software 222, O365 219, Active Directory 133, Computer-Services 106, EOL 103). Mostly English, also
Portuguese, Spanish and German. Only one free-text field: no dates, teams, links or logged time. So this tests grouping
and card building only; hand-offs, rework and volume per month are covered by the live sample run.

Preparation: anonymisation tags such as `[NAME]` removed (real Jira has none). First sentence used as the summary.

## How it was judged

1. **Blind review.** Before looking at any labels, I read the examples of every card and wrote down whether it is one
   recurring request (yes / partly / no) and a name. Caveat: the first four label rows were visible while I checked
   the file format.
2. **Label metrics** against the experts' categories, compared with random groups of the same size.
3. **Stability** over five random 80 % samples.

## Results

| Metric (criterion) | Run 1: as shipped | Run 2: with the fix |
|---|---|---|
| Cards | 41 | 22 |
| Tickets in cards (reported only) | 76 % | 58 % |
| M1 weighted label purity (≥ 0.75) | 0.86 ✔ | 0.94 ✔ |
| M1 cards with purity ≥ 0.70 (≥ 70 %) | 51 % ✘ | 68 % ✘ (15 of 22; one card short) |
| M1b lift over random groups (≥ 0.20) | 0.49 ✔ | 0.58 ✔ |
| M3 blind review "one recurring request" (≥ 70 %) | 66 % ✘ | 86 % ✔ |
| M4 stable in ≥ 4 of 5 samples (≥ 70 %) | 71 % ✔ | 73 % ✔ |
| M5 noise cards (≤ 10 %) | 12 % ✘ | 5 % ✔ |
| M6 counts and examples consistent | ✔ | ✔ |
| **Verdict by the pre-set rule** | **does not work** | **does not pass (M1, by one card)** |

## What failed in run 1, and the fix

In the blind review, 8 of 41 cards were mixtures. All of them were held together by e-mail boilerplate that most
tickets of this helpdesk carry ("New Support Ticket received", "forwarded to your role", "new information received
on closed ticket") plus one generic word ("problem", "error", "can't", "computer"). The shared-core rule counted these
words even though they appear all over the queue.

**Fix (run 2):** a core word must be *concentrated* in the card: at least half of all tickets that use the word belong
to that card. Boilerplate and generic words are spread over the whole queue, so they no longer hold a card together. A
real request, such as "file share access", is concentrated even when it is a quarter of the queue. The synthetic set
still gives the same 12 cards. A unit test covers the rule and fails without it.

Why I did not just remove frequent words: that also drops the largest real pattern ("File Share Access", 567 tickets,
25 % of the queue). Concentration keeps it.

## What the radar found (run 2, best cards)

| Card (blind name) | Tickets | Experts' category | Purity |
|---|---|---|---|
| File share access requests | 567 | Fileservice | 1.00 |
| Shared mailbox create / access | 197 | Support general | 0.97 |
| New user account (Basis / Light user) | 152 | Support general | 0.93 |
| End-of-life system removal (automated) | 104 | EOL | 0.99 |
| Missing security tool connection (automated) | 45 | Software | 1.00 |
| Network folder access (Portuguese) | 25 | Fileservice | 0.88 |
| Leaving employee | 14 | Active Directory | 0.64 |

These are the textbook automation candidates of an IT helpdesk: access requests, account creation and removal, and
automated alerts. The radar found them in seconds, without any labels.

## Limits (honest)

- **One card short on M1.** Four cards I judged as one clear request in the blind review fall below 0.70 purity
  (vulnerability alerts 0.60, locked out 0.50, install-order decisions 0.67, leaving employee 0.64). In those, the
  experts filed the same request under two categories (e.g. "locked out" under Active Directory and Support general).
  That is my reading; it is not counted as a pass.
- **The fix was tuned on this data.** It needs a second, unseen dataset to show it generalises (next step).
- **Kinds of work are wrong on IT tickets.** The pack is written for business teams; "File share access" was labelled
  "New starter set-up" because of the word "access", and most cards fell to "needs a closer look". An IT service pack
  would be needed for IT queues; the grouping itself does not depend on it.
- **Non-English tickets group less** (coverage 48 % vs 66 % for English): stemming and stopwords are English.
- **No time, teams or links in this data:** volume per month, cross-silo reach, hand-offs and rework are not validated
  here.


---

# Held-out check and business impact (3 Dec 2026)

Plan, written before the download and with the radar frozen: [`specs/06-validation/plan-heldout.md`](../specs/06-validation/plan-heldout.md).
Tables: [`report-hf.md`](report-hf.md); blind review with "would a manager act on this?": [`blind-review-hf.md`](blind-review-hf.md).

**Data:** Hugging Face `Tobi-Bueck/customer-support-tickets` (CC BY-NC 4.0, used for evaluation only, not copied here).
The dataset card says it is generated by a "Synthetic IT Ticket Generator". English sample of 3,000 tickets (seed 2026)
out of 16,338 English tickets; queue (department) used as the label.

## Results

| Metric (criterion) | Held-out synthetic (HF) | Real tickets (Zenodo, run 2) |
|---|---|---|
| Tickets in cards | 9 % | 58 % |
| M1 queue / category purity (≥ 0.75) | 0.55 ✘ | 0.94 ✔ |
| M1b lift over chance (≥ 0.20) | 0.17 ✘ | 0.58 ✔ |
| M3 blind "one recurring request" (≥ 70 %) | 75 % ✔ | 86 % ✔ |
| M4 stability (≥ 70 %) | 32 % ✘ | 73 % ✔ |
| M5 noise cards (≤ 10 %) | 15 % ✘ | 5 % ✔ |
| **B1** 5 largest cards, share of all tickets (≥ 20 %) | **3 % ✘** | **48 %** (post hoc) |
| **B2** tickets in cards a manager would act on (≥ 25 %) | **2 % ✘** | **≈ 52 %** (post hoc, judged after the run) |
| **B3** carded tickets with a concrete solution type (≥ 50 %) | **4 % ✘** | **62 %** (post hoc) |
| B4 top-5 reappear in a second sample (≥ 3 of 5) | 2 of 5 ✘ | not run |
| **Verdict** | **no impact shown** | impact visible, but not pre-registered |

## What the held-out run shows

- Cards that did form are mostly real requests (75 % in the blind review), but they are **small** (6–26 tickets out of
  3,000) and few are things to automate: only 6 of 34 would make a manager act (login difficulties, billing options,
  billing detail updates, Zapier, API and scalability questions). Most are one-off consulting or incident themes
  (campaign engagement, investment analytics) that no tool should "automate".
- Five mixed cards are again held together by polite e-mail phrasing ("I hope this message reaches you", "writing to
  report an issue"). The concentration rule catches most of it, not all.
- Diagnostic only (not used for the verdict): without the concentration rule the same sample gives 118 cards and 36 %
  coverage, mostly e-mail phrasing; with a lower threshold 0.10 coverage rises to 13 %. Tuning cannot turn scattered
  text into recurring work.
- The solution type is "To be decided" for almost every HF card: the business-teams taxonomy does not know marketing,
  analytics or healthcare-security topics. A different pack would name them; it would not create repetition.

## Business impact: honest summary for leadership

1. Where the same requests repeat, the radar turns a queue into a short list: on the real helpdesk, five cards (file
   share access, shared mailboxes, new user accounts, end-of-life removals, missing security-tool connections) hold
   almost half of all tickets, and each maps to a known fix (self-service form, workflow automation, alert
   remediation). That is the impact case.
2. Where requests do not repeat, it finds little and says so (low coverage) instead of inventing cards. That is by
   design (constitution rule 1), but it also means: **no impact without repetition**.
3. Hours and money need handling time. Neither dataset has it, so no hour or euro figure is claimed. In Jira the radar
   reads worklogs (as in the live sample: commission corrections 4.6 h a month, 41 % reopened); a customer's estimate is
   tickets a month × minutes per ticket × share automated, with their own assumptions.
4. Not yet proven: that the concentration rule generalises (fails on the synthetic held-out set) and that an IT pack
   would name IT work correctly. Both stay open.
