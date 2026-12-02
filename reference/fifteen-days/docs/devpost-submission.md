# Devpost submission – copy-paste texts

Drafted 2 Dec 2026. Paste field by field into the Codegeist 2026 submission form. Placeholders: `<YOUTUBE URL>`.
Rules and checklist: [`submission-checklist.md`](submission-checklist.md). Plain language first (judges are not
pharma experts); domain terms are explained once.

---

## Project name

Fifteen Days

## Elevator pitch (short tagline)

When the FDA finds problems at a medicine plant, the company has fifteen working days to answer with proof.
Fifteen Days finds that proof in Confluence and Jira and drafts the answer a person signs.

## Category

Apps for Specialized Industries

## Bonus prize (choose one)

**Best app with Atlassian MCP.** Write-up:

> Fifteen Days declares one `rovo:mcp` module that exposes three of its Rovo actions (`sop-version-at`,
> `split-observations`, `gather-evidence`) as MCP tools. The same code serves Rovo Chat, the Confluence Workbench and
> any external AI agent, always with the signed-in user's permissions; the write action (creating Jira tasks) is
> deliberately not exposed over MCP, so an outside agent can read evidence but never write. We tested the tools from
> Claude Code as the MCP client (shown in the demo video). An open-source skill file,
> [`skills/fifteen-days/SKILL.md`](https://github.com/panualaluusua/fifteen-days/blob/main/skills/fifteen-days/SKILL.md),
> teaches any agent how to use the tools: split first, ask for the procedure version on the finding date, never fill
> a gap with invented text.

## About the project

### Inspiration

The US drug regulator (FDA) inspects medicine plants. When it finds problems, it sends an inspection report
(Form 483) or a public warning letter, and the company has **fifteen working days** to answer: what went wrong,
why, what was fixed, and the proof. Late or weak answers can escalate to import alerts or a court-supervised fix.

Many quality teams already keep their procedures (SOPs) in Confluence and their incidents, failed tests and fixes
(deviations, OOS results, CAPAs) in Jira. The proof exists, but it is scattered, and the hardest question is not
"what does the procedure say today?" but **"which version of the procedure applied on the day of the problem?"**
Most of the fifteen days go to searching. We wanted them to go to the fix.

### What it does

1. **Splits the letter** into numbered problems, with the regulation cited for each and the exact due date counted
   in working days from the day the letter was received.
2. **Finds the procedure that applied then.** For any procedure and date it returns the version that was in force
   on that day (not today's), with a link to that exact Confluence page version. If it cannot tell, it says so.
3. **Gathers the proof** for each problem from the team's own Confluence and Jira, keeping apart what existed before
   the inspection and what was fixed after it. Every row links to its source.
4. **Drafts the answer** in the structure the FDA asks for. Every statement cites its source; what only people can
   write (root cause, risk, effectiveness check) is left as a visible gap. Nothing can be approved while a gap is
   open.
5. **Turns promises into Jira tasks** with owners and dates, only after a person approves them.
6. **Works from any AI agent** through Atlassian's MCP server, with the same permissions.

Everything runs with the user's own permissions, a person approves every write, every step is in an audit trail,
and all code runs on Atlassian.

### How we built it

- **Forge** app with a **Rovo agent** (`rovo:agent`) and five **Rovo actions** (`action`), one `rovo:mcp` module,
  and a **Custom UI** Confluence global page (the 483 Response Workbench, React + Vite).
- Confluence and Jira REST APIs, always called **as the user** (`api.asUser()`); **Forge Storage** for drafts,
  approvals and the audit trail.
- The "version in force on a date" comes from each procedure page's own validity metadata (effective / superseded
  date and version, the way regulated teams already record it), matched to Confluence page versions.
- Everything regulator-specific (response structure, the fifteen-day rule, finding types, holidays) lives in a
  swappable **rule pack**; the core does not know about the FDA.
- Spec-driven thin slices with tests first: 119 unit tests on the pure logic, an evaluation set of public FDA
  warning letters, and a Rovo chat evaluation run on a live site.
- A "Set up sample data" button so anyone can try it on an empty site.

### Challenges we ran into

- **Time is the core of the problem, and demo data has no past.** Pages created today all look as if they were
  written today, so we model validity as metadata and flag when a version was recorded after its effective date.
- **Not inventing.** The agent must never fill a missing root cause with plausible text. Gaps are first-class
  objects that block approval.
- **Same logic, three doors.** Rovo Chat, the Workbench and external MCP clients share one set of actions, so
  permissions and audit had to live in the actions, not in the UI.

### Accomplishments that we're proud of

- The "which procedure applied on that day" answer, linked to the exact page version.
- A draft that is honest about what it does not know.
- Read-only MCP tools that let any agent use the evidence without ever writing.

### What we learned

Atlassian already holds the context regulated teams need; what is missing is a layer that respects time,
provenance and approval. Agents are only as trustworthy as the context they are given.

### What's next

More rule packs (EU MDR, national regulators, ISO audits), reading root-cause and effectiveness data from linked
CAPA fields, and a Marketplace listing.

## Built with

forge, rovo, rovo-mcp, confluence, jira, custom-ui, react, typescript, vite, forge-storage, vitest

## Try it out / links

- Installation link: see `submission-checklist.md` (production, "Sharing with anyone")
- Source code: https://github.com/panualaluusua/fifteen-days
- Demo video: `<YOUTUBE URL>`

## Testing instructions for judges

1. Open the installation link and install on your site. **On the install screen, select Jira as well as
   Confluence** (Jira is optional, so it is not pre-selected; without it the app finds no quality records and
   cannot create tasks).
2. In Confluence: **Apps > 483 Response Workbench > Set up sample data**. Choose any Confluence space and Jira
   project, review the list and confirm. It writes, as you: 10 procedure pages with 17 versions, 14 Jira records and
   one public FDA warning letter (about one minute). Load the sample set **once per site**.
3. The sample case opens with today as the received date. Wait about a minute for Confluence search to index the new
   pages, then click **Gather evidence**, then **Build draft**. Write a short root cause where the draft shows a gap,
   **Approve**, select commitments and **Create Jira tasks**.
4. **Rovo Chat** (sites with Rovo): pick the *Fifteen Days* agent and ask, for example, "Which version of SOP-042
   was in force on 12 March 2026?" (answer: 3.0, not today's 4.0).
5. **MCP** (optional): an admin enables the app's tools under admin.atlassian.com > Apps > Sites > your site >
   Connected apps > Fifteen Days; then connect an MCP client to `https://mcp.atlassian.com/forge/<app id>`.

## How the project meets the technology requirement

Built entirely on Forge and integrated with Confluence, Jira and Rovo: `rovo:agent` with five `action` modules,
`rovo:mcp`, a `confluence:globalPage` Custom UI, Forge Storage, and the Confluence and Jira REST APIs called as the
user. No external servers or LLM APIs ("Runs on Atlassian" eligible per `forge deploy`).

## AI use

The app uses Rovo (Atlassian's AI) as its agent. App code was written with Claude Code (Anthropic). The animated
scenes of the demo video were designed and coded with Claude as HTML/SVG. No AI-generated voice or music. The FDA
warning letter is a public US government document; all company data, people and records are synthetic.
