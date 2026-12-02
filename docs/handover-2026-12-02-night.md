# Handover: build AI Opportunity Radar overnight (from 2 Dec 2026 evening)

You are continuing a project on Panu's Windows laptop. Panu is asleep and cannot answer until morning. Work
autonomously, as far as you can, inside the limits below. Answer Panu in Finnish; code and docs in English.

## Read first (in this order)
1. `C:\Users\panua\projektit\ai-opportunity-radar\CLAUDE.md` – constitution and commands.
2. `docs/next-steps.md` – state and reuse map.
3. `specs/backlog.md` – decided slices 0–7 and decisions from the external review.
4. `docs/lessons-from-fifteen-days.md` – Forge facts and workflow we already paid for. Do not rediscover them.
5. `discovery/ideakortti-ai-opportunity-radar.md` and `discovery/review-2026-12-02.md` – the idea and the review.
6. Working reference implementation: `C:\Users\panua\projektit\codegeist-2026` (Fifteen Days, submitted). Copies of
   the reusable parts are in `reference/fifteen-days/`.

## Goal for tonight
Get as far down `specs/backlog.md` as possible, slice by slice, each slice demoable before the next:
0 spike → 1 sample data → 2 mining (background) → 3 cards + Evidence Score + human layer → 4 portfolio UI →
5 Rovo agent (incl. pilot brief) → draft of the video script. Write a spec/plan/tasks per slice, tests first.

## Pre-approved by Panu (you may do these without asking)
- Create and edit files in `C:\Users\panua\projektit\ai-opportunity-radar`; local git commits.
- `npm install` inside the project (not global installs).
- `npx forge register` for this new app in Panu's existing Developer Space (created for Fifteen Days), `forge deploy -e development`,
  `forge install -e development` on the demo site `one-atlas-qtdv.atlassian.net` (Confluence + Jira).
- On `one-atlas-qtdv`: create the radar's own Jira projects / Confluence space for sample data and write synthetic data into them.
- Read-only checks on any of Panu's sites.

## Not allowed tonight (leave for Panu, note in next-steps)
- Production deploy, sharing link, Devpost, YouTube.
- `git push` or any public remote (unfinished competition idea).
- Deleting anything outside what you created tonight; touching Fifteen Days data, projects or its app.
- Anything that costs money or changes billing: **do not enable or call Forge LLM**. Choose a deterministic
  clustering engine (text normalisation + similarity, e.g. TF-IDF/keyword shingles + agglomerative grouping) and
  let the Rovo agent do the language work on demand (explanations, summaries, pilot brief text).
- Entering passwords or tokens anywhere. Credentials are in `codegeist-2026\.env` (`FORGE_EMAIL`, `FORGE_API_TOKEN`);
  copy them into this project's `.env` only if `forge register`/deploy needs them, load with `. .\load-env.ps1`, never print.

## Known traps (from Fifteen Days)
- Forge CLI: use `npx forge` from `app/` (devDependency). If non-interactive commands complain, run
  `npx forge settings set usage-analytics false` once. If `forge register` insists on an interactive prompt you cannot
  answer, skip Forge work and continue with the pure core + UI mock (see "If blocked").
- Resolver ~25 s limit: anything over ~50 tickets runs as async event consumers or UI-driven steps.
- Jira cannot back-date `created` or changelog: put event dates in description/fields; worklogs accept past start dates.
- Confluence search indexes new pages after ~1 min. Status names are localised: use status categories.
- Install: Jira optional products are not pre-selected – make both products required in this app if you can.
- PowerShell 5.1: `git commit -F <file>` instead of `-m` with quotes.
- Verify on developer.atlassian.com (record the date in the spike plan): Rovo action time/size limits, async event
  (queue consumer) timeout, scopes.

## If blocked
If Forge registration/deploy is blocked, do everything that does not need a site: the synthetic ticket set (as data
module + seed script), clustering, Evidence Score, card building, pilot-brief template, all with vitest tests; the
portfolio UI with the mock bridge (`npm run preview:mock`, copied from Fifteen Days); the video script draft. That is
most of the value.

## Definition of done for the night
- Each finished slice: tests green, typecheck clean, `forge lint` clean (if registered), deployed to development and
  checked on `one-atlas-qtdv` (screenshots via the built-in browser or the Chrome profile in `codegeist-2026\video\.profile`
  if its sign-in is still valid).
- `docs/next-steps.md` updated at the end with: what is done (with evidence), what is blocked and why, and the exact
  next step for Panu in the morning (in Finnish, short).
