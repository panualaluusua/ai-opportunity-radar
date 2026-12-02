# Slice 1 – sopVersionAt: which SOP version was in force on date X

**Goal:** given an SOP id and a date, return the SOP version that was in force on that date, with its validity
period and a source link, or an explicit gap. Callable from Rovo (as a Rovo action) and from outside Atlassian
(as an MCP tool via `rovo:mcp`). This is also the technical spike (1–3 Dec).

**Why first:** it is the core of the "bi-temporal" idea, it is pure logic that can be tested without a site, and
it proves the riskiest platform piece (`rovo:mcp`, Preview) on day one.

## User stories

1. As a QA lead in Rovo Chat, I ask "Which version of SOP-042 was in force on 12 March 2026?" and get the
   version, its validity period and a link to that exact page version.
2. As an external AI agent (MCP client), I call `sopVersionAt(sopId, date)` and get the same answer as JSON.
3. If no version was in force, I get a clear gap with the reason, never a guess.

## How an SOP is stored in Confluence (demo convention)

- One Confluence page per SOP. Title starts with the SOP id, e.g. `SOP-042 Deviation handling`.
- The page has a **Page Properties** macro (`details`) with rows:
  `SOP ID`, `Version`, `Effective Date` (YYYY-MM-DD), `Status` (`Effective` | `Retired`), `Retired Date` (only when retired), `Owner` (user mention).
- A new SOP version = the page is edited, `Version` and `Effective Date` change, and the page is published.
  Small edits that keep the same `Version` are typo fixes, not new versions.

## Validity rule

1. Read all Confluence versions of the page, parse the page properties of each.
2. Group by `Version`; for each SOP version take its **latest** Confluence save (typo fixes win).
3. Sort SOP versions by `Effective Date`. Version *n* is valid on `[Effective_n, Effective_n+1)`.
   The last version is valid on `[Effective_last, Retired Date)` if retired, otherwise open-ended.
4. Answer = the version whose interval contains the date (start inclusive, end exclusive).
5. Confluence save timestamps are **record time** only. They never decide validity, but they are returned
   (`recordedAt`) so the response can show "published on X, effective from Y".

## Output

```json
{
  "status": "found",                     // found | gap
  "sopId": "SOP-042",
  "date": "2026-03-12",
  "version": "3.0",
  "validFrom": "2026-02-01",
  "validTo": "2026-06-15",               // null = still in force
  "recordedAt": "2026-01-28T09:14:00Z",  // Confluence save of that version
  "confluencePageId": "123456",
  "confluenceVersion": 7,
  "sourceUrl": "https://<site>/wiki/pages/viewpage.action?pageId=123456&pageVersion=7",
  "owner": "accountId",
  "warnings": []
}
```

Gap example: `{"status": "gap", "sopId": "SOP-042", "date": "2025-12-01", "reason": "BEFORE_FIRST_EFFECTIVE", "sourceUrl": "..."}`.
Gap reasons: `SOP_NOT_FOUND`, `NO_PERMISSION`, `BEFORE_FIRST_EFFECTIVE`, `AFTER_RETIRED`, `MISSING_EFFECTIVE_DATE`, `AMBIGUOUS` (two pages with the same SOP id).

Warnings (answer still returned): `EFFECTIVE_BEFORE_RECORDED` (effective date earlier than the save, i.e. back-dated),
`DUPLICATE_EFFECTIVE_DATE` (two versions share a date: later save wins).

## Acceptance criteria

- [ ] All test cases in `test-cases.md` pass as unit tests (pure function, no Forge imports).
- [ ] Rovo action `sop-version-at` answers the chat question above on the dev site with demo data.
- [ ] `rovo:mcp` exposes the same action; an external MCP client (e.g. Claude Code or MCP Inspector) gets the same JSON.
- [ ] Calls run as the user: a user without access to the SOP page gets `NO_PERMISSION`, not data.
- [ ] Each call writes an audit record (who, sopId, date, version returned, source page version) to Forge Storage.
- [ ] Spike notes in `plan.md` answer the open questions below.

## Out of scope

Splitting findings, evidence ranking, Workbench UI, Teamwork Graph, Jira. (See later slices.)

## Open questions the spike answers

1. Exact `rovo:mcp` manifest shape and how a site admin enables external access; does it work on a free dev site?
2. Can `api.asUser()` read historical page versions with body (`GET /wiki/api/v2/pages/{id}?version=n&body-format=storage`) within Forge rate limits for ~20 versions?
3. Is `actionVerb: GET` enough for a read action to be exposed over MCP?
4. Teamwork Graph: 2-hour timebox to read page owner via Cypher. If it does not work, drop it (decision 3 Dec).
