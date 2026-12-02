# Slice 3 – Cards, Evidence Score, human layer

## Card
Kind of work and solution type from the pack (keyword match on the group's term weights, ≥ 20 % of weight, else
"needs a closer look"), level (org: ≥ 2 projects or ≥ 6 requesting teams; person: assistant-type work; else team),
typical request (most central ticket), volume (count, share, months, per month, first/last date), projects, requesting
teams, logged effort (only from worklogs), 5 examples (taking turns between projects, distinct wording), all ticket
keys, shared core terms with their share.

## Evidence Score 0–100 (deterministic, every factor explained on the card)
- **Volume (40):** 40 × min(1, 0.7 × min(1, ln n / ln 40) + 0.3 × min(1, share / 10 %)).
- **Fit (35):** 35 × (0.6 × solution-type fit from the pack + 0.4 × min(1, cohesion / 0.35)).
- **Cross-silo reach (25):** 15 × min(1, (projects − 1) / 2) + 10 × max(min(1, (requesting teams − 1) / 5),
  min(1, 2 × hand-offs / tickets)). Full points need 3 handling teams.
- **Automation potential (0–100, matrix y-axis):** 100 × (0.6 × solution-type fit + 0.4 × min(1, cohesion / 0.35)).

## Human layer (rule 3)
Strategic fit 1–5, risk 1–5, note, card name. Status Proposed → Approved for pilot / Rejected; approval needs both
scores; scores are locked while decided; a card with a pilot brief cannot go back to Proposed. Matrix: Evidence ≥ 70
vs. fit − risk ≥ 1 → Quick win / Strategic bet / Nice to have / Not now. Every change is an audit event (rule 5).

## Tests
`core/mining.test.ts`, `core/portfolio.test.ts`, `service/services.test.ts`.
