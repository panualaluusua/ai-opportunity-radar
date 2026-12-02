# Slice 4 – Portfolio UI (jira:globalPage)

**Main view (Panu, 2 Dec): the Opportunity Matrix**, a bubble chart: x = volume (tickets a month), y = automation
potential, bubble area = logged hours a month, purple = crosses team lines (number = handling teams), red dashed ring =
≥ 25 % reopened, quadrants Automate first / Quick fixes / Redesign the process / Watch (dashed lines: median volume,
potential 75). Short labels from the shared terms, placed to avoid bubbles and other labels. Clicking a bubble opens
the card in a drawer (silo badges with the team path, rework, example tickets as links). The Confluence page is only
the **"Publish executive summary"** export for approved cards; it is never the working view.

Also on the page: summary strip (tickets read, cards and coverage, logged hours a month,
waiting for scoring), **"Work bouncing between teams"** (the cross-functional aha), tabs Opportunity matrix / Idea cards /
Publish executive summary. Card detail: score with three factor bars and explanations, evidence facts, example ticket links, suggested
solution with reason, scoring (1–5 radio groups), note, rename, approve/reject, pilot brief with space picker.
Empty site: "Try it with sample data" (pick keys → review → confirm → progress), then mining starts automatically.
Publish: space picker → confirm → "AI idea portfolio" page (created or updated).

Local preview: `cd app/static/workbench; npm run preview:mock` → http://localhost:5199 (empty site) or `/?demo=1`
(loaded + mined). The mock bridge runs the real services on in-memory Jira/Confluence. Screenshots: `docs/screenshots/`.
