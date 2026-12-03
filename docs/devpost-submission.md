# Devpost submission – copy-paste texts (draft)

Drafted 3 Dec 2026. Paste field by field into the Codegeist 2026 form. Placeholder: `<YOUTUBE URL>`.
Every number below comes from the sample set and the live run on the demo site
(3 Dec 2026); re-check after any data change.

---

## Project name

AI Opportunity Radar

## Elevator pitch (short tagline)

Triage agents handle one ticket faster. AI Opportunity Radar looks across all your Jira tickets and shows leadership
which work to automate first, with the evidence and the teams it bounces between.

## Category

Apps for Business Teams

## Bonus prize (choose one)

**Best use of Rovo agents.** Write-up:

> The *AI Opportunity Radar* Rovo agent has five actions: list the idea cards, explain one card's Evidence Score,
> summarise a sample of a card's own tickets (exceptions and hand-offs, with ticket keys), start a mining run
> (`TRIGGER`) and create a pilot brief (`CREATE`). Reading actions answer from counted evidence only; the prompt ranks
> strictly by score and never invents savings. The write action only works for cards a person approved, and Rovo asks
> to confirm before it runs. We evaluated the agent on a live Rovo site (7 of 8 eval rows run, all passing after one
> prompt fix; table in `evals/rovo-chat.md`).

## About the project

### Inspiration

Every company is asked "where should we use AI first?" Most answer it in a workshop, with guesses. Yet the answer is
already written down in the tickets business teams handle every day: the same requests, again and again, handed from
team to team and reopened when something was missing. ServiceNow customers get an "AI agent advisor" that mines their
incidents. Atlassian teams had nothing like it, and business teams (HR, finance, procurement, sales) least of all.

### What it does

1. **Mines Jira tickets** of the projects you choose, with your own permissions, and groups them into recurring kinds
   of work.
2. **Builds an idea card** for each group that the data supports: how many tickets, how many a month, which teams
   handle and request it, logged hours, five example tickets (links) and why they were grouped. Counts are counted,
   never estimated; a group without a clear shared core is not a card.
3. **Finds work bouncing between teams**: tickets linked across projects (hand-offs) and tickets reopened after being
   closed (rework). In the sample company, commission corrections pass Sales → Finance → Payroll in 13 cases, and
   41 % of those tickets were reopened.
4. **Scores every card** with an Evidence Score (0–100) from three explained factors: volume, fit and cross-silo
   reach, and suggests a solution type (workflow automation, self-service, Rovo agent or personal assistant).
5. **Shows the portfolio as an Opportunity Matrix**: volume against automation potential, bubble size = hours a
   month, purple bubbles cross team lines, red rings mark rework.
6. **People decide**: they score strategic fit and risk, approve or reject. Approved cards get a Confluence pilot
   brief (goal, scope, baseline, risks, draft Rovo agent instructions) and an executive summary page.
7. **A Rovo agent** explains scores, summarises what the tickets say and creates pilot briefs on request.

### How we built it

- **Forge** app: a Custom UI Jira global page (React), a `rovo:agent` with five `action` modules, an **async events**
  consumer, **Forge Storage** for cards and the audit trail.
- Jira and Confluence REST APIs, always **as the user** (`api.asUser()`): search with token paging, changelog with
  status categories (never status names), issue links, worklogs.
- **Deterministic, explainable grouping, no LLM**: TF-IDF over ticket text, average-linkage clustering, and a
  "shared core" rule. Rovo does the language work on demand.
- Kinds of work, solution types and levels live in a swappable **taxonomy pack**.
- A synthetic company (381 tickets, 12 planted patterns incl. two three-team chains) loaded by a "Try it with sample
  data" button, step by step and idempotent. Tests prove the miner recovers all 12 patterns and makes no card from
  noise (46 unit and service tests).

### Challenges we ran into

- **Async events have no user**: `asUser` is unavailable in the background consumer, so tickets are read as the user
  from the page in short steps and only the grouping runs in the background.
- **Demo data has no past**: Jira cannot back-date tickets, so request dates live in the ticket text; rework is real
  status history made by the loader.
- **Clustering noise**: a group of unrelated "question" tickets looked as cohesive as real patterns. The shared-core
  rule (two words most tickets use) separated them where similarity scores could not.

### Accomplishments that we're proud of

- The cross-team finding: one request travelling through three teams and coming back 41 % of the time, shown in
  seconds and every number clickable down to the tickets.
- A portfolio people can trust: counted evidence, explained scores, and nothing written until a person approves.

### What we learned

The data for an AI strategy already sits in Jira. What leaders need is not another chatbot but a view across tickets
that shows where work repeats and where it breaks between teams.

### What's next

Validate on public Jira datasets, time-based measures (waiting time between hand-offs), a Jira epic per approved
idea, and more taxonomy packs (IT service management, customer support).

### Validation on real tickets

We fixed success criteria before each run. On 2,229 real IT support tickets (Zenodo, CC BY 4.0) the first run failed
(e-mail boilerplate held some cards together); after one rule (a card's key words must belong mostly to that card) the
radar found the textbook automation candidates: the five biggest cards hold 48 % of all tickets (file-share access,
shared mailboxes, new accounts, end-of-life removals, security-tool alerts), 86 % of cards were one clear request in a
blind review. A held-out check on an LLM-generated dataset with little repetition found almost nothing (9 % of tickets
in cards): the radar shows impact where work repeats and says so when it does not. Full report: `validation/README.md`.

## Gallery

`docs/gallery/01…07.png` (3:2).

## Built with

forge, rovo, jira, confluence, custom-ui, react, typescript, vite, forge-storage, async-events, vitest

## Try it out / links

- Installation link: https://github.com/panualaluusua/ai-opportunity-radar/blob/master/INSTALL.md (the link is ~1,500 characters, too long for Devpost fields)
- Source code: https://github.com/panualaluusua/ai-opportunity-radar
- Demo video: `<YOUTUBE URL>`

## Testing instructions for judges

See `INSTALL.md`. In short: install (**tick Confluence as well as Jira**), **create five empty Jira projects** with the
keys BWIT, BWHR, BWFIN, BWPRC, BWSAL (Forge apps cannot create projects), open **Jira > Apps > AI Opportunity Radar**,
**Allow access**, **Try it with sample data** (about 10 minutes), then open the purple **Commission** bubble, score,
approve and create the pilot brief. With Rovo: ask the agent "What should we automate first?".

## How the project meets the technology requirement

Built entirely on Forge and integrated with Jira, Confluence and Rovo: `jira:globalPage` Custom UI, `rovo:agent` with
five `action` modules, an async events `consumer`, Forge Storage, and the Jira and Confluence REST APIs called as the
user. No external servers or LLM APIs ("Runs on Atlassian" eligible per `forge deploy`).

## AI use

The app uses Rovo (Atlassian's AI) as its agent; grouping is deterministic code. App code was written with Claude Code
(Anthropic). All company data, teams and tickets are synthetic.
