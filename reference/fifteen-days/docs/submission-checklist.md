# Codegeist 2026 submission checklist

Source: official rules at codegeist2026.devpost.com/rules, read 1 Dec 2026.

## Key dates

| What | When |
|---|---|
| Submission deadline | **Tue 22 Dec 2026, 12:00 Pacific = 22:00 Helsinki** |
| Judging | 5 Jan – 3 Feb 2027 (the app must keep working on judges' sites through this period) |
| Winners | around 15 Feb 2027 |

Note: the demo site `one-atlas-qtdv` expires 1 Mar 2027, after judging. The `app.rovo` requirement starts
5 Jan 2027, the first judging day; it is already in the manifest.

Installation link (production, Sharing with anyone): [`../INSTALL.md`](../INSTALL.md); short URL for forms: https://github.com/panualaluusua/fifteen-days/blob/main/INSTALL.md

Copy-paste texts for every form field: [`devpost-submission.md`](devpost-submission.md).

## Required (rules §4 "Submission Requirements")

- [ ] **Project** built on Forge, integrating with at least one Atlassian product. ✅ Confluence, Jira, Rovo.
- [ ] **Category:** Apps for Specialized Industries.
- [ ] **Video** under 5:00, **public on YouTube**, showing the app working, no third-party trademarks or copyrighted
      music without permission. Script: [`demo-script.md`](demo-script.md). **Rough cut 4:21 done 2 Dec**
      (`video/out/`); still to do: Panu's review, outsider test, YouTube upload.
- [x] **Installation link** for judges (sharing on 1 Dec 2026, production 2.0.0; copy the link from Developer console >
      Distribution; it covers Confluence and Jira). Made by "Start sharing your app":
  1. Panu's OK for the production deploy (CLAUDE.md: no production before 18 Dec without asking).
  2. `npx forge deploy -e production`.
  3. Developer console > Fifteen Days > Distribution > Edit > **Sharing** (judges are outside our organization), fill
     in app details, select Confluence **and** Jira.
  4. Copy the installation link into the submission.
- [ ] **Instructions for judges' environment**: every configuration step. Judges' sites have no SOPs, quality records
      or letters, so the app must be testable on an empty site (see "Open risk" below).
- [ ] **Text description** of features and functionality.
- [ ] **How the project meets the technology requirement** (Forge modules used: `rovo:agent`, `action` ×5,
      `rovo:mcp`, `confluence:globalPage` Custom UI, Forge KVS, Confluence and Jira REST as the user).
- [ ] **Bonus prize write-up.** A submission can win one grand prize and **one** bonus prize. Choose one:
  - *Best Agents* (`rovo:agent` + actions other agents can call), or
  - *Best app with Atlassian MCP* (`rovo:mcp`; "can also be combined with open-source skill.md files"):
    [`../skills/fifteen-days/SKILL.md`](../skills/fifteen-days/SKILL.md) is ready for this.
  - Not eligible: Teamwork Graph (not used), Marketplace (decided out of scope).
- [ ] **English** for all materials (video captions, description, instructions).
- [ ] Original work, owned by the entrant. Public FDA letters are US government works; demo data is synthetic.

## Judging criteria (all equal weight)

Technological implementation · Design · Potential impact · Innovation/idea · Presentation. Stage 1 is pass/fail:
fits the theme and uses the required APIs. How the video covers each criterion: see `demo-script.md`.

## Judges test on an empty site (resolved 1 Dec 2026)

The rules say the app must install via the link and "function as depicted in the video". On an empty site every
action would only return gaps, so the Workbench start screen has **"Set up sample data"** (slice 6,
`specs/06-sample-data/`): the judge picks a Confluence space and a Jira project, reviews what will be created,
confirms, and the app writes the demo SOPs (with version history), 14 quality records and the public letter as the
judge, then opens the letter with records searched in the chosen project. Seed scripts in `scripts/` use the same
data for developers.

- [ ] Mention it in the Devpost testing instructions: "Confluence > Apps > 483 Response Workbench > Set up sample data".
- [ ] Testing instructions must say: **on the install screen, select Jira as well as Confluence** (Jira is optional in the
      manifest, so it is not pre-selected; found in the install-link test on 2 Dec 2026). Without Jira the app finds no
      quality records and cannot create tasks.
- Known limit: SOP search is site-wide. Loading the set into two spaces on one site makes every SOP ambiguous
  (reported as a gap, never guessed). Instructions: load once per site.

## Before submitting

- [ ] Production deploy ✅ and sharing on ✅ (1 Dec 2026); installation link **not yet tested** on a site that is not ours (the demo site counts only
      if installed via the link, not the CLI).
- [ ] Evaluation set green on the production install (`evals/rovo-chat.md`).
- [x] Repository public: https://github.com/panualaluusua/fifteen-days (checked 1 Dec: no `.env`, no tokens in history,
      commit emails are the GitHub noreply address).
- [ ] Screenshots for the Devpost gallery: Rovo split, SOP version answer, Workbench evidence, draft with gaps,
      Jira tasks, MCP call. Architecture PNGs ready in `docs/gallery/` (overview + C4 dynamic write path, 2 Dec).
