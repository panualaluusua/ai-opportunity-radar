## Inspiration

Every company is asked *"where should we use AI first?"* Most answer it in a workshop, with sticky notes and guesses, and then wonder why the impact never shows up. Yet the answer is already written down in the tickets business teams handle every day: the same requests, again and again, handed from team to team and reopened when something was missing.

Triage agents help with one ticket at a time. We wanted the opposite view: look across **all** the tickets and show leadership which kind of work is worth automating first, with the proof attached. Atlassian teams had no AI agent advisor that mines this work, and business teams (HR, finance, procurement, sales) least of all.

## What it does

1. **Mines Jira tickets** of the projects you choose, with your own permissions, and groups them into recurring kinds of work.
2. **Builds an idea card** for each group the data supports: tickets, tickets a month, teams that handle and request it, logged hours, example tickets (links) and why they were grouped. Counts are counted, never estimated. A group without a clear shared core is not a card.
3. **Finds work bouncing between teams**: tickets linked across projects (hand-offs) and tickets reopened after being closed (rework). In the sample company, commission corrections pass Sales → Finance → People in 13 cases, and 41 % of those tickets were reopened.
4. **Scores every card** with an explained Evidence Score and suggests a solution type (workflow automation, self-service, Rovo agent or personal assistant).
5. **Shows the portfolio as an Opportunity Matrix**: volume against automation potential, bubble size = hours a month, purple bubbles cross team lines, red rings mark rework.
6. **People decide**: they score strategic fit and risk, then approve or reject. Approved cards get a Confluence pilot brief (goal, scope, baseline, risks, draft Rovo agent instructions) and an executive summary page, written only after the person confirms.
7. **A Rovo agent** explains scores, summarises what a card's tickets actually say (with ticket keys) and creates pilot briefs on request.

## How we built it

- **Forge** app: a Custom UI Jira global page (React + Vite), a `rovo:agent` with five actions (start mining is a `TRIGGER`, the pilot brief a `CREATE` that asks to confirm), an **async events** consumer for grouping, and **Forge Storage** for cards, decisions and the audit trail.
- Jira and Confluence REST APIs, always **as the user** (`api.asUser()`): search with token paging, changelog with status categories (never status names), issue links and worklogs.
- **Deterministic, explainable grouping, no LLM and no external servers**: TF-IDF over ticket text (unigrams and bigrams), cosine similarity and average-linkage clustering, plus a *shared core* rule: a card needs at least two key terms used by most of its tickets, and those terms must be concentrated in the card. Rovo does the language work on demand.
- The **Evidence Score** is the sum of three explained parts:

$$
S = \underbrace{V}_{\le 40} + \underbrace{F}_{\le 35} + \underbrace{R}_{\le 25},
\qquad
R = 15\cdot\min\!\left(1,\tfrac{p-1}{2}\right) + 10\cdot\max\!\left(s,\ \tfrac{2h}{n}\right)
$$

  where $V$ is volume, $F$ is fit for the suggested solution type, $p$ the number of handling projects, $s$ the spread of work across teams, $h$ linked hand-offs and $n$ tickets on the card. The commission card scores $40 + 30 + 25 = 95$.
- Kinds of work, solution types and levels live in a swappable **taxonomy pack**, so core code never hard-codes them.
- A fictional company (381 tickets in five projects, 12 planted patterns including two three-team chains) is loaded by a **"Try it with sample data"** button, step by step and idempotent. Tests prove the miner recovers all 12 patterns and makes no card from noise (50 unit and service tests).

## Challenges we ran into

- **Async events have no user.** `asUser` is unavailable in the background consumer, so the page reads tickets as the user in short steps and only the grouping runs in the background.
- **Apps cannot create Jira projects as the user**, so the sample flow asks the person to create five empty projects first and then fills them.
- **Demo data has no past.** Jira cannot back-date tickets, so request dates live in the ticket text; rework is real status history created by the loader.
- **Clustering noise.** On real tickets, e-mail boilerplate ("New support ticket received") held unrelated tickets together. The concentration rule fixed it without dropping the largest real pattern.

## Validation on real tickets

We fixed success criteria **before** each run. On 2,229 real IT support tickets (Zenodo, CC BY 4.0) the first run failed; after the concentration rule the radar found the textbook automation candidates: the five biggest cards hold **48 %** of all tickets (file-share access, shared mailboxes, new accounts, end-of-life removals, security-tool alerts), and 86 % of cards were one clear request in a blind review. A held-out check on an LLM-generated dataset with little repetition found almost nothing (9 % of tickets in cards). We report both: the radar shows impact where work repeats and says so when it does not. Full report in the repo (`validation/README.md`).

## Accomplishments that we're proud of

- The cross-team finding: one request travelling through three teams and coming back 41 % of the time, shown in seconds, every number clickable down to the tickets.
- A portfolio people can trust: counted evidence, explained scores, and nothing written until a person approves.
- An honest validation, including the run that failed.

## What we learned

- The data for an AI strategy already sits in Jira. Leaders don't need another chatbot; they need a view across tickets that shows where work repeats and where it breaks between teams.
- **No repetition, no impact.** Discovery has to come before building, and a good tool should say when there is nothing worth automating.
- Simple, explainable maths earns more trust than a black box: every point of the score can be traced to tickets.

## What's next

Time-based measures (waiting time between hand-offs), a Jira epic per approved idea, an IT service management taxonomy pack, and better grouping for non-English tickets.
