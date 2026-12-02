# Where we are and what is next

Updated 3 Dec 2026 (night session). Read this first in a new session. Deadline: **Tue 22 Dec 2026 22:00 Helsinki**.

## Aamulla Panulle (lyhyesti)
1. **Rekisteröi appi** (vaatii Atlassianin kehittäjäehtojen hyväksynnän, jota en saanut tehdä):
   `cd app; . ..\load-env.ps1; npx forge register "AI Opportunity Radar" -s 3aaff94f-a65e-43e0-ac8a-494e140402d8`
2. Sitten minä (tai sinä) jatkan: `npx forge lint` → `npx forge deploy -e development` →
   `npx forge install -e development --site one-atlas-qtdv.atlassian.net --product jira` (ja `--product confluence`).
3. Katso UI jo nyt ilman deployta: `cd app\static\workbench; npm run preview:mock` → http://localhost:5199/?demo=1
   (tai ilman `?demo=1` tyhjän sivuston polku). Kuvakaappaukset: `docs/screenshots/`.

## State (with evidence)
| Slice | Status | Evidence |
|---|---|---|
| 0 Spike | Limits verified on developer.atlassian.com (2 Dec); decisions recorded. Register blocked (terms prompt). | `specs/00-spike/plan.md` |
| 1 Sample data | 302 synthetic tickets, 10 planted patterns (2 cross-functional), 83 noise; loader creates projects (admin) and tickets with worklogs, step-wise, idempotent | `specs/01-sample-data/`, `core/sampleData.test.ts`, `service/services.test.ts` |
| 2 Mining | Deterministic TF-IDF + average linkage + shared-core rule: 10/10 patterns, purity ≥ 0.92, 0 noise cards; async-event consumer; re-runs keep people's scores | `specs/02-mining/spec.md`, `core/cluster.test.ts`, `scripts/cluster-eval.ts` |
| 3 Cards + score | Evidence Score 0–100 with explained factors; fit/risk 1–5; status flow; matrix; audit events | `specs/03-cards-score/spec.md`, `core/mining.test.ts`, `core/portfolio.test.ts` |
| 4 Portfolio UI | jira:globalPage Custom UI; empty-site sample flow → auto mining → cards → approve → pilot brief → publish; checked in the mock preview | `specs/04-portfolio-ui/spec.md`, `docs/screenshots/` |
| 5 Rovo agent | Agent + 5 actions (GET ×3, TRIGGER, CREATE), prompt, eval table | `specs/05-rovo-agent/spec.md`, `app/manifest.yml`, `app/prompts/agent.md`, `evals/rovo-chat.md` |
| Video | Script draft 1 | `docs/demo-script.md` |

Checks run: `npm test` 42/42, `npm run typecheck` clean, UI `tsc` + `vite build` clean. **Not run:** `forge lint`
(needs a registered app id), deploy, install, live mining, Rovo eval.

## Blocked and why
- `forge register` stops at "agree to the Atlassian Developer Terms … agree to be billed for excess usage". Accepting
  terms/billing was not allowed tonight. Everything Forge-live waits for it.

## Next, in order (after registration)
1. `forge lint`; fix any manifest issues (watch: `manage:jira-project` + `read:jira-user` scopes for creating sample
   projects; TRIGGER verb; consumer `timeoutSeconds` on the function).
2. Deploy + install on one-atlas-qtdv (Jira and Confluence). Verify live: async consumer runs as the user
   (`api.asUser()` in the consumer), project creation via REST, worklog past dates, search/jql paging.
3. Load sample data into new projects ITS/PPL/FIN/PROC (check those keys are free on one-atlas-qtdv; Fifteen Days
   uses QE – do not touch), mine, run `evals/rovo-chat.md`.
4. Slice 6: validate clustering on a public dataset (threshold margin is narrow).
5. Slice 7: clean install on panualaluusua.atlassian.net (Free, no Rovo: UI path only), INSTALL.md, video, Devpost.

## Reuse map (from `reference/fifteen-days/`)
| Need | Start from |
|---|---|
| Demo script, Devpost texts, submission checklist, privacy policy, INSTALL.md | `reference/fifteen-days/docs/*`, `INSTALL.md` |
| Recording + edit | `video/` (README, `lib.mjs`, `templates/`) |
| Screenshot script (system Chrome via Playwright from `codegeist-2026/video/node_modules`) | see git history of this file, 3 Dec |
