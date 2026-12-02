# Slice 1 – plan

Status of Preview features last checked: 30 Nov 2026 via Forge MCP docs (`rovo:mcp` Preview; external MCP clients
Preview). Re-check on day 1 of the spike and update this line.

## Code layout

```
manifest.yml
src/
  core/sopVersion.ts        # pure: resolveVersion(versions[], date) -> Result   (no Forge imports)
  core/pageProperties.ts    # pure: parse Page Properties (details macro) from storage-format XHTML
  core/sopVersion.test.ts   # vitest, cases from test-cases.md
  confluence/sopSource.ts   # asUser: find page by SOP id (CQL), list versions, fetch bodies
  actions/sopVersionAt.ts   # Rovo action handler: validate input, call source + core, audit, return JSON
  audit/log.ts              # Forge Storage: append audit record
  rulepacks/fda/            # empty in slice 1 (constitution rule 7)
test/fixtures/sop-*.json    # demo data from test-cases.md
```

## Manifest (sketch, verify field names against current docs)

```yaml
modules:
  rovo:agent:
    - key: fifteen-days-agent
      name: Fifteen Days
      prompt: resource:prompts;agent.md      # slice 1: short prompt, only this action
      actions: [sop-version-at]
  action:
    - key: sop-version-at
      name: SOP version at date
      function: sopVersionAt
      actionVerb: GET
      description: Returns the SOP version in force on a given date, with validity period and source link. Returns a gap instead of guessing.
      inputs:
        sopId: { title: SOP id, type: string, required: true, description: "e.g. SOP-042" }
        date:  { title: Date, type: string, required: true, description: "ISO date YYYY-MM-DD" }
  rovo:mcp:
    - key: fifteen-days-mcp
      name: Fifteen Days            # mandatory, max 30 chars
      tools: [sop-version-at]       # field is `tools`, not `actions` (docs 30 Nov)
  function:
    - key: sopVersionAt
      handler: actions/sopVersionAt.handler
permissions:
  scopes: [read:confluence-content.all, read:page:confluence, search:confluence, storage:app]
```

## Data access

1. Find page: CQL `type=page AND title ~ "<SOP-ID>"`, then confirm by parsed `SOP ID` property (0 → NOT_FOUND, >1 → AMBIGUOUS).
2. Versions: `GET /wiki/api/v2/pages/{id}/versions` (paginate).
3. Body per version: `GET /wiki/api/v2/pages/{id}?version={n}&body-format=storage`. Cache parsed properties in
   Forge Storage keyed by `pageId:version` (old versions never change), so repeat calls are cheap.
4. 403/404 from asUser → `NO_PERMISSION`.

## Spike timebox (1–3 Dec)

| Day | Goal | Exit |
|---|---|---|
| 1 Dec | Forge app skeleton, Rovo agent + action answering from fixtures; unit tests green | chat answers case 1 from fixture |
| 2 Dec | Real Confluence reads with asUser, demo pages created; `rovo:mcp` enabled, MCP client call works | MCP client gets case 1 JSON from live site |
| 3 Dec | Teamwork Graph 2 h timebox; audit log; write spike notes; go/no-go for TWG | notes below filled in |

## Spike notes (fill in)

- rovo:mcp manifest + admin enablement (docs, 30 Nov): `rovo:mcp` takes `key`, `name`, `tools` (action keys). External
  MCP is off by default; a site/org admin enables it in admin.atlassian.com > Apps > Sites > <site> > Connected apps >
  app details, per installation. Endpoint: `https://mcp.atlassian.com/forge/<app-id-uuid>`, OAuth 2.1 consent, runs
  with the invoking user's permissions. From 5 Jan 2027 `rovo:mcp` apps must also declare `app.rovo` metadata (after
  the deadline; add it before submission anyway). Free dev site: not yet verified (app not registered).
- Historical version body reads (latency for 5 versions): via REST with Basic auth from `app/scripts/live-check.ts`,
  SOP-042 (5 versions, no cache) answers in 1.3–2.0 s; 1-version SOPs ~0.6 s. Parsed versions are cached in KVS
  (`rev:<pageId>:<n>`), so repeat calls read only search + current page + version list. asUser latency: pending deploy.
- actionVerb GET over MCP: the official rovo:mcp example exposes a GET action as a tool, so GET is enough. Verify live.
- Teamwork Graph decision: not started (3 Dec timebox).

## Decisions taken while building (30 Nov, Claude Code; Panu to confirm)

- Case 14 (no access): CQL search as the user does not return pages they cannot see, so on the live site this
  normally comes back as `SOP_NOT_FOUND` with detail "No Confluence page that you can view has this SOP ID".
  `NO_PERMISSION` is returned only when a read is denied after the page was found. Telling the two apart would need
  `asApp()`, which constitution rule 2 forbids. Proposal: accept this and update case 14 in test-cases.md.
- A page with Status `Retired` but no valid `Retired Date` returns gap `MISSING_EFFECTIVE_DATE` (with detail) rather
  than a new reason, to keep the reason list as specified.
- Back-dating (`EFFECTIVE_BEFORE_RECORDED`) is judged against the *first* save of that SOP version, so a later typo fix
  does not trigger it.
- Runtime `nodejs22.x` as CLAUDE.md says; current docs examples use `nodejs24.x`. Switch if lint warns.
- Code lives in `app/` (setup-windows.md), not repo root.

## Decision 1 Dec 2026: declared record date on synthetic demo pages
Demo pages are saved when they are seeded or loaded, so their Confluence save time made every demo SOP look
back-dated. Synthetic demo pages now carry "Demo record date: YYYY-MM-DD" next to the synthetic-content marker in
the body. `declaredDemoRecordDate` (core/pageProperties.ts) honours it **only** when the marker is present; every
other page is judged on its real save time, so back-dating detection for real SOPs is unchanged. Answers say where the
date came from (`recordedAtSource`: `confluence` | `demo-declared`). Result on the demo site: only SOP-055 (the
intentional case) shows `EFFECTIVE_BEFORE_RECORDED`.
