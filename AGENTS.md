# Instructions for coding agents

The rules for this repository live in [`CLAUDE.md`](CLAUDE.md): read it first, then `docs/next-steps.md` and
`docs/lessons-from-fifteen-days.md`. They apply to every coding agent.

- Constitution: no invented evidence, `asUser()` only, a person decides every write, minimal personal data, audit
  trail, runs on Atlassian, taxonomy in `app/src/packs/`.
- Spec-driven slices, tests first, scope changes to `specs/backlog.md`.
- `npm test`, `npm run typecheck`, `npx forge lint` in `app/` before any deploy. No production deploy or public push
  without asking the owner. Credentials only in `.env`.
- `reference/fifteen-days/` is read-only reference material from the first submission; copy and adapt, never import.
