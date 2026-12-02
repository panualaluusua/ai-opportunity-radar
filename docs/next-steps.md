# Where we are and what is next

Updated 2 Dec 2026. Read this first in a new session. Deadline: **Tue 22 Dec 2026 22:00 Helsinki** (Devpost).

## State
- Project folder created 2 Dec 2026 with the Fifteen Days jump-start: rules (`CLAUDE.md`), lessons
  (`docs/lessons-from-fifteen-days.md`), slice plan (`specs/backlog.md`), idea card + research (`discovery/`),
  copied infrastructure (Workbench shell, video pipeline, architecture generator, env loading) and reference copies
  of reusable code/docs (`reference/fifteen-days/`).
- No app registered yet, no code written. Local git only; no remote (the idea is unfinished; ask Panu before pushing).
- External review received 2 Dec and applied (Rovo agents bonus, async mining, Evidence Score, pilot brief, portfolio UI).

## To do, in order
1. ~~External review~~ done 2 Dec (`discovery/review-2026-12-02.md`); decisions applied to `specs/backlog.md`. Panu: go / no-go.
2. Slice 0 spike (see `specs/backlog.md`): `cd app; npx forge register` (Panu's Developer Space), hello-world deploy to
   `one-atlas-qtdv`, async event consumer writing to Storage, Jira paging, clustering engine (Forge LLM vs.
   deterministic), verify Rovo action and async event limits. Write `specs/00-spike/plan.md` with findings and dates.
3. Lock scope (target 4 Dec), then slices 1 → 7.

## Reuse map (from `reference/fifteen-days/`)
| Need | Start from |
|---|---|
| Manifest shape (agent, actions, mcp, global page, scopes, `app.rovo`) | `app/manifest.yml` |
| Forge adapters (asUser Jira client, KVS store) | `app/src/platform/forgePlatform.ts` |
| Step-wise sample loader with review + idempotency | `app/src/core/sampleData.ts`, `app/src/service/sampleService.ts`, `app/src/platform/forgeSample.ts`, `specs/06-sample-data/` |
| Resolver/action wiring | `app/src/index.ts` |
| Case + audit trail pattern | `app/src/core/case.ts`, `app/src/audit/log.ts` |
| Agent prompt style ("never invent") | `app/prompts/agent.md` |
| Rovo eval table | `evals/rovo-chat.md` |
| MCP skill file | `skills/fifteen-days/SKILL.md` |
| Demo script, Devpost texts, submission checklist, privacy policy, INSTALL.md | `docs/*`, `INSTALL.md` |
| Recording + edit | `video/` (README, `lib.mjs`, `templates/`) |
