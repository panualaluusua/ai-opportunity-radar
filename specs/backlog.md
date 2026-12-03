# Slices and backlog

Revised 2 Dec 2026 after the external review (`discovery/review-2026-12-02.md`). Lessons applied: sample data first,
data/time model first, Rovo site on day 1. Scope locks after the spike (target 4 Dec).

## Decisions from the review (2 Dec 2026)
- **Bonus: Rovo agents** (`rovo:agent` + focused actions). No Teamwork Graph (admin role, preview, graph enrichment
  not instant on a judge's fresh site). No MCP unless it carries over from Fifteen Days in about an hour.
- **Mining runs in the background** (Forge async events / queue), never in a synchronous Rovo action or resolver call.
  Results (clusters, cards) are stored in Forge Storage; the agent and the UI only read them (the agent may start a run).
- **Automatic Evidence Score (0–100)** on every card: volume (count and share), fit (clarity of repetition and
  solution type), cross-silo reach (number of projects/teams). The person adds strategic fit / risk (1–5) and moves
  the status `Proposed` → `Approved for pilot` / `Rejected`.
- **Close the loop:** an approved card gets "Create pilot brief": a Confluence page with goal, scope, data needed and
  a draft of instructions for a Rovo agent.
- **Design:** the portfolio is the app's own UI (cards/matrix, volume and team badges, evidence links, scoring,
  "Publish approved cards to Confluence"), not just a Confluence page writer.
- **Aha moment:** a cross-functional finding (tickets bouncing between HR and IT, or Product and Finance).
- **Framing:** "Triage agents handle one ticket faster. AI Opportunity Radar looks across 500 tickets and tells
  leadership which work should be automated entirely." Business teams (HR, finance, procurement, support).

## Slices

| # | Slice | Forge pieces | Planned |
|---|---|---|---|
| 0 | **Spike (1 day):** register app; hello-world on the Rovo demo site; async event consumer with long timeout writing to Storage; Jira search paging vs. limits; clustering engine (see open decision); **verify** the review's limits (Rovo action ~55 s / 5 MB, async event timeout up to 900 s) on developer.atlassian.com and record the date | `forge register`, `consumer`/queue, Storage | 3 Dec |
| 1 | **Sample data:** ~300–350 synthetic tickets in 4 projects (IT support, HR, Finance, Procurement), 8–12 planted patterns incl. 2 cross-functional ones, noise; dates in fields/worklogs; "Set up sample data" step-wise, idempotent, review before write | Custom UI, Jira REST asUser | 4–5 Dec |
| 2 | **Mine (background):** fetch tickets in pages, stage 1 summarise each ticket to a structured intent/action, stage 2 group + synthesise cards; progress in UI | async events, Storage | 6–8 Dec |
| 3 | **Cards + Evidence Score + human layer:** score 0–100 with its three factors shown; strategic fit/risk 1–5; status flow; audit | core + Storage | 9–10 Dec |
| 4 | **Portfolio UI:** cards/matrix, badges, evidence drill-down, cross-silo view, "Publish approved cards to Confluence" | Custom UI (Confluence or Jira global page) | 11–12 Dec |
| 5 | **Rovo agent:** 2–3 actions (explain a card's score, summarise its example tickets' exceptions, create pilot brief after approval) | `rovo:agent`, `action` (CREATE for the brief) | 13 Dec |
| 6 | **Validation** on a public dataset (2–3 h, outside the app) | scripts | 14 Dec |
| 7 | **Clean install test on a fresh site, README/INSTALL, video, submission** | `video/`, `INSTALL.md` | 15–21 Dec |

## Status 3 Dec 2026 (night session)
Slices 1–5 are built and tested in code (pure core + services with in-memory ports, 42 tests) and the UI works
end to end in the mock preview. **Nothing is deployed:** `forge register` needs Panu to accept the developer terms.
Decided in the spike (`specs/00-spike/plan.md`): deterministic clustering (no Forge LLM), Jira global page as host,
Jira required + Confluence optional.

## Open decisions (spike)
- **Clustering engine under "no external LLM APIs":** the review assumes LLM summarising/grouping in the background,
  but a background job cannot call the Rovo agent. Options: (a) Forge LLM (optional, billed, allowed by the rules);
  (b) deterministic text similarity in code; (c) hybrid: deterministic grouping + Rovo explains on demand. Decide in
  the spike with a quality check on the sample set.
- Global page host: Confluence or Jira.
- App name.

## Before starting (review checklist)
- [ ] Fifteen Days judge-readiness audit (1 day max). Already done 2 Dec: clean install via link on an empty Free
      site, sample data, evidence, draft; received-on fix deployed. Left: outsider test of the video, Rovo eval not
      possible on a Free site (passed on the demo site).

## Backlog (not now)
- Validation follow-ups (3 Dec): concentration rule not confirmed on the held-out synthetic set; an IT-service pack
  (access, accounts, alerts) would name IT queues correctly; titles on IT tickets can still carry boilerplate
  ("Received install", "- A Support Ticket was forwarded…"): strip known e-mail prefixes in the title.
- Sample ledger (`sample:<project>:<index>` in storage) skips a ticket the person later deleted; add "Reset sample
  ledger" if judges ever need to reload into a recreated project with the same key.
- Synthetic data: a ticket's summary and text pick slot values (job title, app) independently, so they can disagree
  (the Rovo agent noticed). Tried 3 Dec 2026 (same random sequence, text reuses the summary's values): the set then
  mines into 15 cards instead of 12 and the new-starter pattern splits in two. Reverted: the demo story and every
  number in the video depend on the current set; revisit only with a full re-check of cards and docs.
- Rovo explain: fit detail is paraphrased loosely ("100 % similarity"); reword the fit detail in `views.ts`.
- Pilot brief / summary titles use the kind label + one ticket summary (e.g. "deal D-4627"); a generic title per kind
  would read better for leadership (Rovo could suggest one; person renames today).
- Keep cards that no longer match after a re-run when people decided on them (now dropped; decision stays in audit).
- Clustering margin is narrow (threshold 0.13–0.15): validate on a public dataset (slice 6) and consider a
  per-site threshold or automatic threshold choice.
- Show the audit trail in the UI (data is stored, no view yet).
- "Open pilot brief" uses `/wiki/pages/viewpage.action?pageId=`; check the link on the live site.
- Teamwork Graph integration; MCP server.
- Time-based process mining (cycle/waiting time, hand-offs from changelog) on real customer data.
- Jira epic per approved idea.
