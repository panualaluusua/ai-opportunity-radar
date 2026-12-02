# Evaluation sets

Agent quality is checked against these files before merging prompt or action changes (CLAUDE.md).

| Set | What it checks | Run |
|---|---|---|
| `split-observations.expected.json` + `letters/` | Slice 2: splitting public FDA warning letters into observations, citations, finding types, requested actions, dates | `cd app && npx vitest run src/rulepacks/fda` |
| `rovo-chat.md` | Manual prompts for the Rovo agent on the dev site, with the expected answer shape | by hand after deploy |

`raw/` holds the downloaded fda.gov HTML; `letters/` the extracted text. Both are public domain (US government works).
Synthetic 483-style input is in `app/test/fixtures/`.
