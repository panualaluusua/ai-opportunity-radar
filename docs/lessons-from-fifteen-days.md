# Lessons from Fifteen Days (Codegeist 2026, first submission)

Harvested 2 Dec 2026 from `C:\Users\panua\projektit\codegeist-2026` (Fifteen Days: Forge app + Rovo agent for answering
FDA warning letters; built 30 Nov – 2 Dec, submitted 2 Dec). Read this before planning a slice. Copies of the files
referred to are in [`../reference/fifteen-days/`](../reference/fifteen-days/); the live repo is the source of truth.

## 1. Workflow that worked (reuse as is)

| Step | What we did | Where it lives (reference) |
|---|---|---|
| Discovery | "Follow the money" signals → pain cards → gates (context-heavy, Forge/Rovo stack, bonus, demoable) → one idea card → external review | `discovery/` (this repo already has the idea card) |
| Scope lock | Fixed date after the spike; anything new goes to `specs/backlog.md`, not into a slice | `reference/.../specs/backlog.md` |
| Constitution | 7 non-negotiable rules in `CLAUDE.md`; `AGENTS.md` points every agent to it | `reference/.../CLAUDE.md` |
| Thin vertical slices | `specs/NN-name/spec.md` (what, why, acceptance, test cases) + `plan.md` (how) + `tasks.md`; each slice demoable end to end before the next | `reference/.../specs/01-*`, `06-*` |
| Tests first, pure core | Domain logic in plain TypeScript with no Forge imports (`src/core/`), unit-tested with vitest; Forge adapters thin (`src/platform/`); services take injected transports so they test with fakes | `reference/.../app/src/` |
| Swappable domain pack | Everything domain-specific behind one interface (FDA "rule pack"); core never imports domain names | `reference/.../app/src/core/*` |
| Agent eval set | A markdown table of Rovo chat prompts + expected answers, run on the live site after every prompt/action change | `reference/.../evals/rovo-chat.md` |
| Handoff file | `docs/next-steps.md`: state, open decisions, ordered to-do; `CLAUDE.md` says "start here". Every session updates it | `reference/.../docs/next-steps.md` |
| Architecture as code | `arkkitehtuuri/spec.py` + `build.py` render ABB/SBB, request paths, C4, data model to SVG; English, every box names the Atlassian product | `arkkitehtuuri/` (copied) |
| Sample data button | Judges install on an empty site → "Set up sample data" in the app, writes as the user after a review step, idempotent, step-wise | `reference/.../specs/06-sample-data/`, `core/sampleData.ts`, `service/sampleService.ts` |
| Video | Story-led, calm editorial motion graphics, plain language, before/after visual; HTML/SVG animations + scripted screen recordings + scripted edit | `video/` (copied pipeline), `reference/.../docs/demo-script.md` |
| Submission | All Devpost answers drafted as raw Markdown in code blocks; `INSTALL.md` as the short install URL | `reference/.../docs/devpost-*.md`, `INSTALL.md` |

## 2. Forge / Atlassian facts we paid for (do not rediscover)

**Sites and Rovo**
- Rovo agents are not on every plan: the original dev site and a Free site had **no Rovo**. `forge site provision`
  creates a demo site with Rovo (one per account; ours is `one-atlas-qtdv.atlassian.net`, expires 1 Mar 2027).
  Install the new app's development environment there too (a site can host several apps).
- Free test site for the judge path: `panualaluusua.atlassian.net` (no Rovo; has Fifteen Days sample data).

**Install and distribution**
- The sharing link needs a **production** deploy and Developer console > Distribution > "Sharing with anyone".
- **Optional products are not pre-selected** on the install screen. If the app needs Jira and Confluence, either make
  both required or tell judges in bold to tick the second one.
- The sharing link is ~1,900 characters: too long for Devpost fields. Put it in `INSTALL.md` and give that URL.
- Never deploy production without Panu's OK.

**Runtime limits and behaviour**
- Resolver calls time out at ~25 s: long jobs (seeding, mining many tickets) must run in steps driven by the UI
  (or async events), with progress and retry.
- Confluence search needs ~1 minute to index pages the app just wrote; tell the user.
- **Timestamps cannot be back-dated** in Jira (created, changelog) or Confluence (page versions). Synthetic history
  must carry its dates in content/fields; Jira **worklogs** accept a past start date. Design around this from day 1.
- Site-wide search sees duplicates: load a sample set once per site, or scope searches to the chosen space/project.
- Status names come back in the site language ("Tekemättä"); never match on status names, use status categories.
- Every product call `api.asUser()`; Rovo actions that write use `actionVerb: CREATE/UPDATE` so Rovo asks first.
- `rovo:mcp`: one module per app, exposes chosen actions; a site admin must enable the tools; external client does
  OAuth; endpoint `https://mcp.atlassian.com/forge/<app id>`. `app.rovo` metadata is required from 5 Jan 2027.
- Teamwork Graph: writing needs a `graph:connector` (admin setup, Jira install); new apps read only via curated
  queries. Time-box it to one day in the spike.
- No external LLM APIs ("Runs on Atlassian"). LLM work happens in Rovo (agent) or Forge LLM (optional, billed);
  a resolver cannot call the Rovo agent. **For this project: decide in the spike how clustering runs** (deterministic
  text similarity in code, Forge LLM, or Rovo-only).

**Tooling on Panu's Windows laptop**
- Claude desktop is MSIX: `npm -g` from a Claude session lands in a virtualised AppData. Use the Forge CLI as an app
  devDependency (`npx forge ...`); Panu installs global CLIs himself.
- Forge CLI non-interactive needs `forge settings set usage-analytics false` once; credentials from `.env` via
  `. .\load-env.ps1` (`FORGE_EMAIL`, `FORGE_API_TOKEN`). Never print them.
- PowerShell 5.1 mangles `git commit -m` with quotes: write the message to a file and use `git commit -F`.
- Google sign-in refuses Playwright-launched browsers: record with a normal Chrome started with its own profile and
  `--remote-debugging-port=9333`, then connect over CDP (`video/templates/site.mjs`). Sessions expire: Panu signs in.
- Set the Atlassian account language to English while filming; personal names show on screen (Reporter, bylines).
- The repo is public: do not push unfinished competition ideas or secrets (an auto-check blocked such a push).

**Devpost / Codegeist rules**
- Video < 5:00, public YouTube; judges test via the install link on their own (empty) site.
- One grand prize + **one** bonus per submission; several submissions allowed if "unique and substantially different".
- Judging: technology, design, impact, innovation, presentation, 20 % each.
- Form fields seen: tagline, About (Markdown), built with, try-it links, video, gallery (≤15 images, 3:2, ≤5 MB),
  install link URL, App ID, technology explanation, category + why, bonus + materials, Marketplace URL (optional),
  "experience with Forge", AI tools used.

## 3. What we would do differently

1. Make the **sample data + empty-site judge path** slice 1, not slice 6: every demo and test depends on it.
2. Decide the **time/history model of demo data** before any code (cost us a back-dating workaround).
3. Provision the **Rovo site on day 1** and run the eval there from the first agent slice.
4. Write the **video story and plain-language glossary early**; UI captions and labels follow from it.
5. Keep **one handoff file** current from the start (`docs/next-steps.md`).
6. Test the **install link on an empty site** as soon as production exists (found the "tick Jira" issue late).

## 4. Applying it to AI Opportunity Radar

| Fifteen Days | Radar |
|---|---|
| Rule pack (FDA) | Taxonomy pack: kinds of work, solution types (automate / self-service / agent / personal assistant), levels (person / team / org) |
| SOP version on a date (wow moment) | "Same request in 3 teams" org-level card with evidence tickets |
| Evidence map with links | Idea card with volume, teams, example tickets (links) |
| Draft with gaps, person approves | Card status "waiting for scoring"; a person scores and approves before anything is written to Confluence |
| Commitments → Jira tasks | Approved cards → Confluence portfolio page (and optionally a Jira epic per idea) |
| 10 SOPs + 14 records sample set | 300–500 synthetic tickets with 8–12 planted patterns, loaded step-wise |
| MCP bonus | Teamwork Graph or Rovo agents bonus (decide in spike) |
