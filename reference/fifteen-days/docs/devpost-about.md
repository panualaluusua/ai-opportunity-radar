## Inspiration

When the US drug regulator (FDA) finds problems at a medicine plant, the company has **fifteen working days** to answer with proof. Quality teams already keep their procedures in Confluence and their incidents and fixes in Jira, so the proof exists, but it is scattered. The hardest question is not what a procedure says today, but **which version applied on the day of the problem**. Most of the fifteen days go to searching. We wanted them to go to the fix.

## What it does

Fifteen Days is a Rovo agent and a Confluence workbench that:

- splits the letter into problems and counts the due date in working days
- finds the procedure version that was in force on the problem date, linked to that exact page version
- gathers the proof from Confluence and Jira, keeping apart what existed before the inspection and what was fixed after
- drafts the answer in the structure the FDA asks for, citing a source for every claim and leaving what only people can write as a visible gap
- turns approved promises into Jira tasks
- offers the same tools to any AI agent through Atlassian's MCP server

It never invents evidence, works with the user's own permissions, and a person approves every write.

## How we built it

A Forge app: a `rovo:agent` with five actions, a `rovo:mcp` module exposing the read-only actions, a Custom UI Confluence page (React), and Forge Storage for drafts and the audit trail. All Confluence and Jira calls run as the user. FDA-specific rules live in a swappable rule pack. We worked in thin, spec-driven slices with tests first: 119 unit tests, an evaluation set of public FDA letters, and a Rovo chat evaluation on a live site.

## Challenges

Demo data has no past: every page created today looks new, so validity is stored as page metadata and back-dated versions are flagged. Keeping the agent honest was the other challenge: a missing root cause is a gap that blocks approval, never plausible text.

## What we learned

Atlassian already holds the context regulated teams need. What was missing is a layer that respects time, sources and human approval. Agents are only as trustworthy as their context.

## How to try it (for judges)

Install from the link in **Try it out** (also at github.com/panualaluusua/fifteen-days/blob/main/INSTALL.md).

1. On the install screen, **select Jira as well as Confluence**. Jira is optional, so it is not pre-selected.
2. In Confluence: **Apps > 483 Response Workbench > Set up sample data**. Pick any space and Jira project, review, confirm. It loads 10 procedure pages, 14 Jira records and a public FDA warning letter in about a minute. Load it once per site.
3. Wait a minute for search to index the pages, then **Gather evidence**, **Build draft**, write a short root cause where the draft shows a gap, **Approve** and **Create Jira tasks**.
4. With Rovo: ask the *Fifteen Days* agent "Which version of SOP-042 was in force on 12 March 2026?" (answer: 3.0, not today's 4.0).
