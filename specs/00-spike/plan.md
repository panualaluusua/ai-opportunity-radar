# Slice 0 – spike: findings

Date: 2 Dec 2026 (night session). Sources read on developer.atlassian.com on 2 Dec 2026.

## Verified limits
| Limit | Value | Source |
|---|---|---|
| Resolver / UI invocation runtime | 25 s | /platform/forge/limits-invocation/ |
| Async event consumer runtime | default 55 s, max 900 s (`timeoutSeconds` on the **function** module) | limits-invocation, manifest-reference/modules/consumer |
| Rovo action (and web trigger) runtime | 55 s; action data up to 5 MB | limits-invocation, modules/rovo-action |
| Invocation request payload | 5 MB (front-end request 500 KB) | limits-invocation |
| Async events | 50 events per push, 500 events/min, 200 KB per push, 100 KB per event when timeout > 55 s, 1000 pushes per chain | /platform/forge/limits-async-events/ |
| KVS value | 240 KiB per value, key ≤ 500 chars, regex `[a-zA-Z0-9:._\s-#]+` | /platform/forge/limits-kvs-ce/ |

API shape (`@forge/events` v3): `new Queue({ key })`, `queue.push({ body } | [{ body }])` → `{ jobId }`; consumer
handler `(event, context)` reads `event.body` (not `payload`).

## Decisions
- **Host:** `jira:globalPage` (the data is Jira tickets; only one global page per app). Confluence is used for
  publishing and pilot briefs.
- **Compatibility:** only one product can be required. Jira `required: true`, Confluence `required: false` → judges
  must tick Confluence on install (bold note in INSTALL.md), the app degrades to "publish unavailable" without it.
- **Clustering engine:** deterministic (option b/c from the backlog): normalised text → keyword + bigram features with
  TF-IDF weights → cosine similarity → average-linkage agglomerative grouping with a threshold. No Forge LLM (billed;
  not allowed tonight). The Rovo agent does the language work on demand (explain, summarise exceptions, pilot brief).
- **Mining budget:** ticket fetch in pages of 100 (Jira search/jql, `nextPageToken`), one async event per page batch,
  final clustering in one consumer run (pure CPU, ~500 tickets is milliseconds). Results in KVS, chunked < 240 KiB.

## Blocked
- `npx forge register` (2 Dec, CLI 16.0.0, Developer Space "Panu-Codegeist") stops at the Atlassian Developer Terms
  prompt, which includes agreeing to be billed for usage over the free allowance. Accepting terms / billing is
  Panu's call, so registration, deploy, install and the live async-event test are left for the morning.
  Command for Panu: `cd app; npx forge register "AI Opportunity Radar" -s 3aaff94f-a65e-43e0-ac8a-494e140402d8`
  (interactive, answer the terms prompt yourself). Then: `npx forge deploy -e development`, `npx forge install -e development --site one-atlas-qtdv.atlassian.net --product jira`
  (and `--product confluence`).
- The spike code is in the app (resolver `ping`, `spikeStart`/`spikeStatus`, consumer that waits 40 s) – replaced by
  the real mining pipeline in slice 2; the 40 s live test can be repeated with the real mining run.
