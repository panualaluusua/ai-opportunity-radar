# Fifteen Days – Forge app

Rovo agent + 483 Response Workbench. Rules: [`../CLAUDE.md`](../CLAUDE.md). Slices: [`../specs/`](../specs/).

App id `dec5a243-012a-499f-8927-5daf5d68cae8` (Developer Space created 1 Dec 2026). Environment in use:
`development`.

## Layout

| Path | What |
|---|---|
| `manifest.yml` | Rovo agent, 5 actions, `rovo:mcp` (3 tools), Confluence global page, scopes |
| `prompts/agent.md` | Rovo agent prompt (sections A–E, one per action) |
| `src/core/` | Pure logic, no Forge imports (vitest): SOP version at date, page properties, rule-pack contract, evidence map, draft, case rules, text, business days |
| `src/rulepacks/fda/` | Everything FDA: letter parser, 21 CFR classification, US holidays, evidence profiles, response structure |
| `src/confluence/`, `src/platform/` | `asUser()` Confluence and Jira clients, KVS case store |
| `src/service/` | Workflow (open, gather, draft, approve, create) with injected transports |
| `src/audit/` | Audit log and revision cache in Forge KVS |
| `src/index.ts` | Rovo action handlers + Workbench resolver |
| `static/workbench/` | Custom UI (React + Vite); `dev/mockBridge.ts` for a local preview without Forge |
| `scripts/` | `live-check.ts` (slice 1 cases against a site), `live-workflow.ts` (split + evidence + draft, no writes) |
| `test/fixtures/` | Synthetic SOP histories and a synthetic Form 483 for unit tests |

### Modules

| Module | Key | What |
|---|---|---|
| `rovo:agent` | `fifteen-days-agent` | The agent, with actions `sop-version-at`, `split-observations`, `gather-evidence`, `draft-response` (GET) and `create-commitments` (CREATE, Rovo asks to confirm) |
| `rovo:mcp` | | Exposes `sop-version-at`, `split-observations`, `gather-evidence` to external MCP clients |
| `confluence:globalPage` | `workbench` | 483 Response Workbench |

Scopes: `read:page:confluence`, `search:confluence`, `read:jira-work`, `write:jira-work`, `storage:app`.
Compatibility: Confluence required, Jira optional.

## Everyday commands (PowerShell, in `app/`)

```powershell
. ..\load-env.ps1                            # FORGE_EMAIL / FORGE_API_TOKEN from ../.env
npm test                                     # vitest (88 tests)
npm run typecheck                            # tsc --noEmit
npm --prefix static/workbench run build      # UI bundle -> static/workbench/build/
npm --prefix static/workbench run preview:mock   # UI preview on http://localhost:5199 (needs dev/case.json)
```

## Deploy and install

```powershell
npm test; npm run typecheck; npm --prefix static/workbench run build
npx forge lint
npx forge deploy -e development
npx forge install -e development --upgrade --demo-site -p confluence    # after scope changes
npx forge install -e development --upgrade -s panu-codegeist.atlassian.net -p confluence
```

The first install on a site is the same without `--upgrade`, once per product (`-p confluence`, `-p jira`).

Gotchas found on the first deploy:
- `forge lint` rejects action descriptions over 255 characters.
- `tsconfig.json` must not set `noEmit`, or the Forge bundler emits nothing. The type check passes `--noEmit` on
  the command line instead.

## Sites and demo data

| Site | Notes |
|---|---|
| `one-atlas-qtdv.atlassian.net` | Forge demo site (`npx forge site provision`), Rovo enterprise, expires 1 Mar 2027. Seeded: Jira QE-1..QE-14, Confluence space key `PROJEKTINH` ("QMS - Quality Management System (demo)"; the API cannot create spaces here, it was made in the UI). Letter page 3538946. SOP pages re-seeded 1 Dec 2026 with declared demo record dates (SOP-042 is page 3637303). |
| `panu-codegeist.atlassian.net` | Original developer site. QMS space + QE project seeded. No Rovo agents on its plan. QE-15..QE-21 are accidental duplicates. |

Judges and new sites: Workbench > "Set up sample data" loads the same set as the scripts, as the user, after a
confirmation (slice 6). Seed a site from the repo root (idempotent):

```powershell
$env:ATLASSIAN_SITE = "https://one-atlas-qtdv.atlassian.net"; $env:SOP_SPACE_KEY = "PROJEKTINH"
node --experimental-strip-types scripts/seed-sops.ts             # SOP pages with versions in space QMS
node --experimental-strip-types scripts/seed-quality-records.ts  # Jira QE records + the public warning letter page
```

End-to-end check without writes (in `app/`, same `ATLASSIAN_SITE`):

```powershell
npx tsx scripts/live-check.ts          # slice 1 cases
npx tsx scripts/live-workflow.ts       # split + evidence + draft; writes ../evals/out-live-draft.json
```

## Using it

- **Workbench:** Confluence > Apps > 483 Response Workbench.
- **Rovo chat:** Ask Rovo > agent "Fifteen Days". Prompts and expected answers: [`../evals/rovo-chat.md`](../evals/rovo-chat.md).
- **External MCP:** admin.atlassian.com > Apps > Sites > site > Connected apps > Fifteen Days > enable tools;
  endpoint `https://mcp.atlassian.com/forge/<app uuid>`.
