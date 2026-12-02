# Slice 1 – tasks

## Setup (Panu, ~1 h)
- [x] Follow `setup-windows.md` (dev site, Node, Forge CLI). Rovo agents missing on the dev site -> Forge demo site provisioned 1 Dec

## Build (Claude Code)
- [x] App registered (`forge register`, 1 Dec), vitest; deployed to development, installed on both sites
- [x] Fixtures `test/fixtures/sop-*.json` from test-cases.md
- [x] Tests for cases 1–13, 15, 16 in `core/sopVersion.test.ts` (red)
- [x] `core/pageProperties.ts` + tests with a real storage-format sample
- [x] `core/sopVersion.ts` until tests are green
- [x] Rovo agent + `sop-version-at` action; asked in Rovo Chat on the demo site 1 Dec (evals/rovo-chat.md rows 2–4, 8 pass)
- [x] `confluence/sopSource.ts` with asUser; swap fixtures for live reads (live data verified with `scripts/live-check.ts`, asUser verified in the deployed Workbench 1 Dec)
- [x] Script `scripts/seed-sops.ts` that creates the demo SOP pages and their versions on the dev site
- [x] `audit/log.ts`
- [ ] `rovo:mcp` module; admin enables external access; call from an MCP client
- [ ] Case 14 by hand with a second user without space access
- [ ] Teamwork Graph 2 h timebox (read page owner); write result in plan.md
- [ ] Fill spike notes in plan.md; record demo clip of cases 1, 4, 10

## Done when
All acceptance criteria in spec.md are checked.
