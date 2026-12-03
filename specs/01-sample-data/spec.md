# Slice 1 – Sample data

## What and why
Judges install the app on an empty site. "Set up sample data" fills four Jira projects of a fictional company
(Brightwater Group) with 381 synthetic tickets so the radar has something to mine. Every later slice (mining, cards,
UI, agent, video) depends on this set, so it comes first (lesson 3.1 from Fifteen Days).

## Data and time model (decided before code, lesson 3.2)
- Projects (handling teams): `ITS` IT Service Desk, `PPL` People (HR), `FIN` Finance, `PROC` Procurement, `SAL` Sales Operations. Keys are
  defaults; the person picks one existing project per role in the UI.
- Jira cannot back-date `created`. Each ticket carries its event date in the description (`Reported on: YYYY-MM-DD`)
  in a 6-month window (1 Jun – 30 Nov 2026). The miner reads that line when present, otherwise `created`.
- Handling effort is written as a Jira **worklog** with a past start date (allowed by Jira) on tickets that have it.
- The requesting department is a line in the description (`Requesting team: Sales`). No person names anywhere.
- Every description ends with the synthetic marker `Synthetic demo ticket (AI Opportunity Radar, Codegeist 2026).`
- Ground truth (which planted pattern a ticket belongs to) stays in the code for tests; it is never written to Jira.

## Planted patterns (10) + noise
| # | Pattern | Projects | ~Count | Expected solution type |
|---|---|---|---|---|
| P1 | Password / MFA reset | ITS | 38 | self-service |
| P2 | New starter laptop and access (cross-functional) | PPL → ITS | 14 + 16 | automate (workflow) |
| P3 | Employment certificate requests | PPL | 22 | automate (document generation) |
| P4 | Holiday balance / leave questions | PPL | 20 | agent (answers from policy) |
| P5 | Invoice blocked – missing purchase order (cross-functional) | FIN + PROC | 17 + 13 | agent (triage + routing) |
| P6 | Travel expense claim corrections | FIN | 20 | agent |
| P7 | Supplier bank detail change | FIN | 11 | automate (with control) |
| P8 | New supplier set-up | PROC | 18 | automate (workflow) |
| P9 | Quote comparison for purchases | PROC | 14 | personal assistant |
| P10 | Software licence requests | ITS | 16 | self-service |
| D1 | **Commission correction (diamond):** Sales Operations → Finance → People (payroll) → back to Sales; 13 linked cases, 40 % of tickets reopened | SAL + FIN + PPL | 39 | agent (triage across teams) |
| D2 | **Customer return and refund (diamond):** Sales Operations → Procurement (supplier claim) → Finance (credit note); 10 linked cases, 30 % reopened | SAL + PROC + FIN | 30 | agent |
| – | Noise: one-off tickets | all | 93 | – |

## Hand-offs and rework (added 2 Dec, Panu's request)
- Tickets of one diamond case are linked in Jira ("Relates", a final "Link hand-offs" step); the miner counts links
  between a card's tickets in different projects as hand-offs and connected linked tickets as cases.
- Rework = the ticket was closed, reopened and closed again. The loader makes that real status history with
  transitions (timestamps are "now", which is fine: only the order matters). The miner reads the changelog and maps
  status ids to status categories (`/rest/api/3/status`), never status names.

## Acceptance
- The set is deterministic (seeded): same input → same tickets; summaries unique within a project.
- Loader plan shows what will be created and what exists; writes only after the person confirms; one step per call
  (each step ≤ 10 tickets). The person creates the five projects first: Forge apps cannot create Jira projects as the user (NEEDS_AUTHENTICATION, seen live 3 Dec 2026); the UI shows step 1 with the keys, a link to Jira and "Check again"; safe to re-run (matches on summary in code, never duplicates); audit records ids only.
- Unit tests: counts per pattern and project, uniqueness, date window, marker present, no person names, step plan
  and resume logic, issue field shape.
