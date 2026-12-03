# Where we are and what is next

Updated 3 Dec 2026 (night session). Read this first in a new session. Deadline: **Tue 22 Dec 2026 22:00 Helsinki**.

## Tila 3.12. aamulla (suomeksi)
- Panu rekisteröi apin (app id `3752bdf8-7c5e-48e2-a8c8-d1bbcae391da`). `forge lint` puhdas, deploy development 2.2.0
  (kelpaa Runs on Atlassian -ohjelmaan), asennettu one-atlas-qtdv:lle Jiraan ja Confluenceen.
  Appin sivu: https://one-atlas-qtdv.atlassian.net/jira/apps/3752bdf8-7c5e-48e2-a8c8-d1bbcae391da/e277841e-6e6f-49af-bb44-0ee046bd6569
- **Odottaa Panua:** "Allow access" -suostumus appin sivulla (asUser-OAuth). Ilman sitä mikään Jira-kutsu ei toimi.
- Sivustolla on jo projektit ITS ja PROC (eivät radarin) → esimerkkidatan oletusavaimet BWIT/BWHR/BWFIN/BWPRC/BWSAL.
- Seuraavaksi: aja `node scripts/live/sample-load.cjs docs/screenshots/live` (Chrome-profiili `codegeist-2026/video/.profile`
  portissa 9333), tarkista kortit, sitten Rovo-eval (`evals/rovo-chat.md`).

## Added 2 Dec evening (Panu's request)
- **Opportunity Matrix as the main view:** bubble chart volume × automation potential, bubble = logged hours, purple =
  crosses teams, red ring = ≥ 25 % reopened, click → drawer with silo path and evidence ticket links.
  Confluence is only the **"Publish executive summary"** export of approved cards (page "AI idea portfolio – executive summary").
- **Diamond cross-silo patterns in the demo data:** new project SAL (Sales Operations). Commission correction
  SAL → FIN → PPL: 39 tickets, 13 linked cases, 41 % reopened (Evidence 95). Customer return SAL → PROC → FIN:
  31 tickets, 10 cases, 29 % reopened (91). Hand-offs come from real Jira issue links and rework from real status
  history (changelog + status categories), so the same numbers appear on a live site.
- Screenshots refreshed in `docs/screenshots/` (01-opportunity-matrix.png is the new first view).

## State (with evidence)
| Slice | Status | Evidence |
|---|---|---|
| 0 Spike | Limits verified on developer.atlassian.com (2 Dec); decisions recorded. Register blocked (terms prompt). | `specs/00-spike/plan.md` |
| 1 Sample data | 381 synthetic tickets in 5 projects, 12 planted patterns (2 three-team diamonds + 2 two-team), 93 noise; loader creates projects (admin) and tickets with worklogs, step-wise, idempotent | `specs/01-sample-data/`, `core/sampleData.test.ts`, `service/services.test.ts` |
| 2 Mining | Deterministic TF-IDF + average linkage + shared-core rule: 12/12 patterns, purity ≥ 0.91, 0 noise cards; hand-offs + rework per card; async-event consumer; re-runs keep people's scores | `specs/02-mining/spec.md`, `core/cluster.test.ts`, `scripts/cluster-eval.ts` |
| 3 Cards + score | Evidence Score 0–100 with explained factors; fit/risk 1–5; status flow; matrix; audit events | `specs/03-cards-score/spec.md`, `core/mining.test.ts`, `core/portfolio.test.ts` |
| 4 Portfolio UI | jira:globalPage Custom UI; empty-site sample flow → auto mining → cards → approve → pilot brief → publish; checked in the mock preview | `specs/04-portfolio-ui/spec.md`, `docs/screenshots/` |
| 5 Rovo agent | Agent + 5 actions (GET ×3, TRIGGER, CREATE), prompt, eval table | `specs/05-rovo-agent/spec.md`, `app/manifest.yml`, `app/prompts/agent.md`, `evals/rovo-chat.md` |
| Video | Script draft 1 | `docs/demo-script.md` |

Checks run: `npm test` 45/45, `npm run typecheck` clean, UI `tsc` + `vite build` clean. **Not run:** `forge lint`
(needs a registered app id), deploy, install, live mining, Rovo eval.

## Blocked and why
- `forge register` stops at "agree to the Atlassian Developer Terms … agree to be billed for excess usage". Accepting
  terms/billing was not allowed tonight. Everything Forge-live waits for it.

## Next, in order (after registration)
1. `forge lint`; fix any manifest issues (watch: `manage:jira-project` + `read:jira-user` scopes for creating sample
   projects; TRIGGER verb; consumer `timeoutSeconds` on the function).
2. Deploy + install on one-atlas-qtdv (Jira and Confluence). Verify live: async consumer runs as the user
   (`api.asUser()` in the consumer), project creation via REST, worklog past dates, search/jql paging.
3. Load sample data into new projects ITS/PPL/FIN/PROC/SAL (check those keys are free on one-atlas-qtdv; Fifteen Days
   uses QE – do not touch), mine, run `evals/rovo-chat.md`.
4. Slice 6: validate clustering on a public dataset (threshold margin is narrow).
5. Slice 7: clean install on panualaluusua.atlassian.net (Free, no Rovo: UI path only), INSTALL.md, video, Devpost.

## Reuse map (from `reference/fifteen-days/`)
| Need | Start from |
|---|---|
| Demo script, Devpost texts, submission checklist, privacy policy, INSTALL.md | `reference/fifteen-days/docs/*`, `INSTALL.md` |
| Recording + edit | `video/` (README, `lib.mjs`, `templates/`) |
| Screenshot script (system Chrome via Playwright from `codegeist-2026/video/node_modules`) | `scripts/screenshots.cjs` |
