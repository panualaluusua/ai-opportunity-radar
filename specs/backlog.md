# Slices and backlog

Proposed 2 Dec 2026 from the Fifteen Days lessons (`docs/lessons-from-fifteen-days.md` §3: sample data first, decide
the data/time model first, Rovo site on day 1). Scope locks after the spike (target 5 Dec).

| # | Slice | Forge pieces | Planned |
|---|---|---|---|
| 0 | **Spike (1 day):** clustering approach inside Forge (deterministic text similarity vs. Forge LLM vs. Rovo-only); Jira search volume vs. 25 s limit (paging, step-wise); Teamwork Graph curated queries (go/no-go for the bonus); register app, deploy hello-world to the Rovo demo site | `forge register`, resolver, `requestJira` | 3 Dec |
| 1 | **Sample data:** synthetic ticket set (300–500, 3–4 business projects, 8–12 planted patterns + noise), dates in fields/worklogs; "Set up sample data" in the Workbench, step-wise, idempotent, review before write | Custom UI, Jira REST asUser, Storage | 4–5 Dec |
| 2 | **Mine:** read tickets from chosen projects step-wise, normalise text, group into recurring kinds of work, count volume/teams/period, pick example tickets | resolver, Storage | 6–9 Dec |
| 3 | **Idea cards:** card per group (title, description, volume, teams, examples with links, suggested solution type and level), status "waiting for scoring"; person scores/approves; approved cards written to a Confluence portfolio page | Confluence REST asUser, Storage, audit | 10–12 Dec |
| 4 | **Workbench UI:** portfolio first (cards with evidence), drill-down to tickets, approve/score | Custom UI | 12–14 Dec |
| 5 | **Rovo agent + bonus:** agent explains cards and answers "where should we use AI first?"; actions reusable as tools; bonus module (Teamwork Graph or `rovo:agent`) per spike | `rovo:agent`, `action`, TWG/`rovo:mcp` | 15–17 Dec |
| 6 | **Video, install-link test on an empty site, submission** | reuse `video/`, `INSTALL.md` | 18–21 Dec |

## Open decisions (spike)
- Clustering engine (see slice 0). Constraint: no external LLM APIs.
- Bonus: Teamwork Graph (fits "who does what across teams") or Rovo agents.
- Card scoring in MVP: none ("waiting for scoring") vs. a light volume × solution-type hint.
- App name.

## Backlog (not now)
- Time-based process mining (cycle time, waiting time, hand-offs from changelog) on real customer data.
- Validation on public datasets (Public Jira Dataset, BPI Challenge 2014) outside the app; quote results in the video.
- Jira epic per approved idea.
