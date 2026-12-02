# Fifteen Days – rules for Claude Code

Forge app for Atlassian Codegeist 2026 (deadline 22 Dec 2026 22:00 Helsinki). A Rovo agent helps a pharma
quality team answer an FDA Form 483 or warning letter within 15 business days: it splits the findings,
finds the SOP version that was in force on the finding date, gathers evidence from Confluence and Jira,
drafts the response with citations, and creates Jira tasks for commitments after a person approves.

**Continuing work? Start with `docs/next-steps.md`.** Background: `discovery/ideakortti-fda-483.md`. Architecture: `arkkitehtuuri/` (start from
`kuvat/atlassian-overview.svg` and `kuvat/data-model.svg`). Slice specs: `specs/`.

## Constitution (never break these)

1. **No invented evidence.** Every claim in a draft cites a source (page or issue URL plus version). If evidence
   is missing, the output says so as a gap. Never fill a gap with plausible text.
2. **User's permissions only.** Every Confluence and Jira call uses `api.asUser()`. Never `asApp()` for reading
   customer content. MCP calls follow the same rule.
3. **A person approves every write.** Nothing is written to Jira or Confluence until the user has approved it
   in the UI or in chat. Rovo actions that write use `actionVerb: CREATE`/`UPDATE` so Rovo asks for confirmation.
4. **No patient or personal health data.** Demo data is synthetic. Do not log page bodies; log ids, versions
   and decisions only.
5. **Audit trail.** Every draft, approval and created task is recorded in Forge Storage with who, when, and
   which source versions were used.
6. **Runs on Atlassian.** All code runs in Forge. No external servers, no external LLM APIs. Use Rovo for the
   agent; Forge LLM only if a slice spec says so.
7. **Rule pack is swappable.** FDA-specific things (response structure, 15 business days, finding types) live in
   `src/rulepacks/fda/`. Core code must not import FDA names directly.

## How we work

- **Spec-driven, thin vertical slices.** Each slice has `specs/NN-name/spec.md` (what and why, acceptance
  criteria, test cases), `plan.md` (how), `tasks.md` (checklist). Read all three before coding. Do not start
  a slice until the previous one demos end to end.
- **Tests first.** Write the slice's test cases as tests before the implementation. Pure logic (date rules,
  ranking, parsing) lives in plain TypeScript modules with no Forge imports, so it runs under `vitest`
  without a site.
- **Agent quality = evaluation set.** Prompt and action changes are checked against `evals/` before merging.
- **Keep scope.** If something is not in the current slice spec, write it to `specs/backlog.md`, do not build it.
- **Status of Preview features** (`rovo:mcp`, Teamwork Graph API) must be checked against developer.atlassian.com
  when a slice depends on them; record the date checked in the slice plan.

## Stack and commands

- Forge CLI 16 as a local devDependency in `app/` (`npx forge ...`), TypeScript, Node 22 runtime. UI: Custom UI
  (React + Vite) in `app/static/workbench/`. Runbook with every command: `app/README.md`.
- Before every deploy, in `app/`: `npm test`, `npm run typecheck`, `npm --prefix static/workbench run build`,
  `npx forge lint`. Then `npx forge deploy -e development`. `forge tunnel` for debugging.
- Credentials: `FORGE_EMAIL` and `FORGE_API_TOKEN` in `.env` (gitignored); load with `. .\load-env.ps1`.
  Never print them.
- Sites (both have the app installed from the `development` environment):
  - **Demo site** `one-atlas-qtdv.atlassian.net`: Forge demo site with Rovo, expires 1 Mar 2027. Use this for Rovo
    chat, the eval and the video.
  - **Developer site** `panu-codegeist.atlassian.net`: original seeded site, no Rovo agents on its plan.
- Seed scripts take `ATLASSIAN_SITE` and `SOP_SPACE_KEY` from the environment; run from the repo root with
  `node --experimental-strip-types scripts/seed-*.ts`. They are idempotent.
- Never deploy to the production environment before 18 Dec without asking. Marketplace listing is out of scope
  for the hackathon (decided 1 Dec 2026).

## Language

Code, specs, UI text and commit messages in English. Panu writes in Finnish; answer him in Finnish.
