# Slice 4 – Portfolio UI (jira:globalPage)

First view is the portfolio, not a form: summary strip (tickets read, cards and coverage, logged hours a month,
waiting for scoring), **"Work bouncing between teams"** (the cross-functional aha), tabs Idea cards / Portfolio matrix /
Publish. Card detail: score with three factor bars and explanations, evidence facts, example ticket links, suggested
solution with reason, scoring (1–5 radio groups), note, rename, approve/reject, pilot brief with space picker.
Empty site: "Try it with sample data" (pick keys → review → confirm → progress), then mining starts automatically.
Publish: space picker → confirm → "AI idea portfolio" page (created or updated).

Local preview: `cd app/static/workbench; npm run preview:mock` → http://localhost:5199 (empty site) or `/?demo=1`
(loaded + mined). The mock bridge runs the real services on in-memory Jira/Confluence. Screenshots: `docs/screenshots/`.
