# Slice 2 – Mining (background)

## What
A person (UI "Mine tickets") or the agent (`start-mining`) starts a run for up to 10 Jira projects. The run is queued
(`@forge/events`, queue `radar-mining`) and processed by the consumer (`timeoutSeconds: 900`): read tickets in pages
of 100 as the user, parse, group, build cards, store, audit. The UI polls the run status every 2 s.

## Engine (decided in the spike, no LLM)
1. Text: summary (weight 2) + description; pack synonyms (PO → purchase order, MFA → …), stopwords, light stemming,
   unigrams + bigrams.
2. TF-IDF (sublinear tf, smoothed idf, terms in only one ticket dropped), L2-normalised; cosine similarity.
3. Average-linkage agglomerative clustering, merge while similarity ≥ `pack.threshold` (0.15).
4. A group becomes a card only with ≥ `minCardSize` (6) tickets **and** a shared core: ≥ 2 terms each used by ≥ 55 %
   of its tickets (rule 1). This removed the "assorted questions" / "warehouse" noise groups that cohesion could not.
5. Re-runs carry people's work over to the new card with the most shared tickets (Jaccard ≥ 0.5).

## Flow (hand-offs and rework)
Search asks for `issuelinks` and `expand=changelog`. Per card: hand-offs (links between its tickets in different
projects), cases (connected linked tickets spanning projects), usual path (most common project order by request date),
reopened tickets (status history done → not done, via status categories). Shown on the card, the matrix and the
executive summary; hand-offs also count in the reach factor.

## Quality (tests + `npx tsx scripts/cluster-eval.ts`)
On the sample set (381 tickets): 12/12 planted patterns incl. both three-team diamonds recovered with recall 1.00 and purity ≥ 0.92; 0 noise cards; both
cross-functional patterns are single cards spanning two projects. Threshold sweep: 0.13–0.15 good, ≥ 0.17 splits
patterns, so the margin is narrow; validate on a public dataset in slice 6 before trusting it on real data.
Across 12 other seeds: 10–12 cards (extra cards come from a pattern split in two; noise was not checked per seed).

## Limits
`MAX_TICKETS` 3000 per run; stops early (marked partial) at the time budget (780 s). O(n²) memory.
Unmatched old cards are dropped on re-run (their decisions stay in the audit log) – backlog.
