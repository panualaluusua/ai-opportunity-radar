# Demo video script – draft 2 (3 Dec 2026)

Target 3:30 (limit 5:00). Red thread: **AI impact comes from building the right things; the radar finds and scores
them from the work itself.** Calm editorial style as in Fifteen Days: plain language, motion-graphic openers, scripted
screen recordings on one-atlas-qtdv (Atlassian account language **English** before every take; ask the
**AI Opportunity Radar** agent, not Fifteen Days).

Every number below is what the app shows on the demo site after the sample load and mining (live run 3 Dec 2026:
381 tickets, 12 cards, 294 tickets in cards, 31 h logged a month; commission card 39 tickets, 13 cases, 26 linked
hand-offs, 16 of 39 reopened, Evidence 95 = 40 + 30 + 25, 7.8 a month, 4.6 h a month). Re-check on screen before
recording. On-screen titles: the card is called **"Recalculate commission for deal"**.

Voice-over (VO) is written for a recorded voice. If the video uses captions only, split every VO line into captions of
at most 10–12 words, keep them off buttons and menus, and keep them clear of the Rovo chat panel in 2:40–3:15.

## 0:00–0:25 Hook: discovery decides impact (motion graphics)
- Visual: a leadership slide "Where should we use AI?" covered in workshop sticky notes, each a guess; then a Jira queue
  seen from above, the same requests lighting up again and again.
- VO: "Building AI is easy now. Knowing what to build is the hard part. Most teams pick AI projects in a workshop, with
  sticky notes and guesses, and wonder why the impact never shows up. The real bottlenecks are already recorded in the
  Jira tickets your teams handle every day."
- Title: **AI Opportunity Radar** – find, prove and score the work worth automating.

## 0:25–0:45 The difference (motion graphics)
- Visual: one ticket with a triage agent next to it, versus 381 tickets seen from above, grouped into a few clusters.
- VO: "Triage agents help with one ticket at a time. The radar looks across all of them and shows which kind of work
  is worth automating first, with the proof attached."

## 0:45–1:10 The portfolio (screen, demo site already loaded)
- Jira > Apps > AI Opportunity Radar opens on the **Opportunity Matrix**: 381 tickets read, 12 idea cards covering
  77 %, 31 h logged a month. Bubbles by volume × automation potential; two purple bubbles with a red dashed ring sit in
  "Automate first".
- VO: "The radar reads the tickets with your permissions, then groups them in the background. Each bubble is a kind of
  recurring work: how often it comes, how well it suits automation, how many hours it takes. Purple means it crosses
  team lines; a red ring means the work keeps coming back."

## 1:10–1:45 The aha: hidden friction (screen)
- Point at "Work bouncing between teams", then click the biggest purple bubble: **Recalculate commission for deal**,
  Sales Operations → Finance → People (HR).
- Drawer: 39 tickets, 13 cases, 26 linked hand-offs, **16 of 39 reopened (41 %)**; Evidence Score **95** = volume 40 +
  fit 30 + cross-silo reach 25, each explained; example tickets from all three teams, each a link.
- VO: "The radar mines both volume and hidden friction: 39 tickets bouncing across three teams, four in ten reopened.
  It turns that into an Evidence Score of 95, and every number is counted from tickets you can click."

## 1:45–2:25 People decide (screen)
- In the drawer: score strategic fit **5**, risk **2**; the People's assessment heading shows **Quick win**. Press
  **Approve for pilot**: the card's state reads **Approved for pilot** and its bubble gets a green ring.
- Choose a Confluence space and **Create pilot brief**.
- Publish tab: choose the space, **Publish…** → the **"Write to Confluence as you?"** confirmation → Publish.
- VO: "Data alone is not a decision. People score strategic fit and risk, approve only what matters, and nothing is
  written to Confluence until they confirm. Leadership gets one clean executive summary."

## 2:25–2:55 Rovo agent closes the loop (screen, Rovo Chat, agent AI Opportunity Radar)
- "Why do the commission tickets get reopened?" → summary with ticket keys (discount not deducted, payroll needs the
  corrected amount, sent back to Sales to confirm).
- "Create a pilot brief for the commission card" → the agent returns the brief already created (link): goal, scope,
  baseline 7.8 tickets and 4.6 h a month, 41 % reopened, 26 hand-offs, risks, draft instructions for a Rovo agent.
- VO: "The Rovo agent explains every score and what the tickets actually say, and turns an approved idea into a pilot
  plan with its baseline attached."

## 2:55–3:10 Built on Atlassian, tested on real data (motion graphics)
- Visual: architecture strip from `arkkitehtuuri/kuvat/atlassian-overview.svg`, simplified to four steps: Jira tickets
  read as the user → grouping in a Forge queue (no external AI servers) → portfolio and Rovo agent → Confluence only
  after approval. Then one line: "Tested on 2,229 real public support tickets: five cards held half the queue."
- VO: "It runs entirely on Forge: no external AI servers, your permissions only. On 2,229 real support tickets, five
  cards held half of the queue."

## 3:10–3:20 Try it (screen, empty site, 10 s)
- Empty site: "Try it with sample data": step 1 names the five projects to create, then Review → Create sample data
  (sped up).
- VO: "On a new site, load a fictional company's tickets in a few clicks and see it for yourself."

## 3:20–3:30 Close (motion graphics)
- Visual: the Opportunity Matrix fades to the line "Stop guessing. Build what moves work forward."
- VO: "Real AI impact doesn't come from building more agents. It comes from finding and scoring the right work first.
  ServiceNow has an AI agent advisor. Now Atlassian teams have one too. Stop guessing. Build what moves work forward."

## Checklist before recording
- Account language English; demo site loaded and mined; commission card **not yet approved** at the start of 1:45.
  On both sites it is already approved with a pilot brief (cards with a brief cannot go back to Proposed), so the
  approve take needs fresh state: load the sample into five new project keys (type them in the sample panel) and mine
  those, or add a "reset decisions" option first (backlog).
- Rovo: new chat, agent AI Opportunity Radar.
- Recording setup: Fifteen Days pipeline (`video/`, Chrome profile `codegeist-2026\video\.profile`).
