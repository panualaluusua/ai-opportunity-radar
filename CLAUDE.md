# AI Opportunity Radar – rules for Claude Code

Forge app for Atlassian Codegeist 2026, second submission (deadline 22 Dec 2026 22:00 Helsinki). It mines the
organisation's Jira tickets for recurring kinds of work and turns them into **AI idea cards** in a Confluence
**AI idea portfolio**, where they wait for a person to score them. Every card shows its evidence: volume, teams and
links to example tickets. Category: Apps for Business Teams. Bonus: Rovo agents. Mining runs in the background (async events), cards get an
automatic Evidence Score plus a human score, approved cards can produce a pilot brief (decisions: `specs/backlog.md`).

**Continuing work? Start with `docs/next-steps.md`.** Idea and review questions: `discovery/ideakortti-ai-opportunity-radar.md`.
What we learned building Fifteen Days (read before planning): `docs/lessons-from-fifteen-days.md`.
Reusable code and docs from Fifteen Days: `reference/fifteen-days/` (copies; adapt, do not import).

## Constitution (never break these)

1. **No invented evidence.** Every idea card cites the tickets it was built from (links). Counts are counted, not
   estimated. A pattern the data does not support is not a card.
2. **User's permissions only.** Every Jira and Confluence call uses `api.asUser()`. MCP calls follow the same rule.
3. **A person decides.** The app proposes cards; scoring and approval are human. Nothing is written to Confluence or
   Jira until the user has approved it in the UI or in chat (`actionVerb: CREATE/UPDATE` for writing actions).
4. **Minimal personal data.** Tickets can name people. Cards show teams and counts, not individuals, unless the user
   opts in; logs hold ids and decisions only, never ticket bodies. Demo data is synthetic.
5. **Audit trail.** Every mining run, card, score and approval is recorded in Forge Storage with who, when and which
   tickets were used.
6. **Runs on Atlassian.** All code runs in Forge. No external servers, no external LLM APIs.
7. **Taxonomy is swappable.** Kinds of work, solution types and levels live in one pack (`src/packs/`); core code does
   not hard-code them.

## How we work

- Spec-driven thin slices (`specs/NN-name/spec.md`, `plan.md`, `tasks.md`); a slice demos end to end before the next.
- Tests first; pure logic (clustering, counting, card building) in plain TypeScript without Forge imports (vitest).
- Agent quality = evaluation set in `evals/`, run on the Rovo demo site.
- Scope: anything not in the current slice goes to `specs/backlog.md`.
- Update `docs/next-steps.md` at the end of every session.

## Stack and commands

- Forge CLI as a devDependency in `app/` (`npx forge ...`), TypeScript, Node 22. UI: Custom UI (React + Vite) in
  `app/static/workbench/` (copied shell from Fifteen Days; replace `App.tsx`).
- Before every deploy, in `app/`: `npm test`, `npm run typecheck`, `npm --prefix static/workbench run build`,
  `npx forge lint`, then `npx forge deploy -e development`.
- Credentials: `FORGE_EMAIL`, `FORGE_API_TOKEN` in `.env` (gitignored); load with `. .\load-env.ps1`. Never print them.
- Sites: Rovo demo site `one-atlas-qtdv.atlassian.net` (shared with Fifteen Days; use its own Jira projects/space);
  Free judge-path test site `panualaluusua.atlassian.net`.
- Repo is public since 3 Dec 2026: github.com/panualaluusua/ai-opportunity-radar (needed for the privacy policy and judges). Never commit secrets. Never deploy production without asking Panu.

## Language

Code, specs, UI text and commit messages in English. Panu writes in Finnish; answer him in Finnish.
