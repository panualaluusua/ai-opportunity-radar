# Instructions for coding agents

The rules for this repository live in [`CLAUDE.md`](CLAUDE.md): read it first. They apply to every coding agent,
not only Claude Code. In short:

- Follow the constitution in `CLAUDE.md` (no invented evidence, `asUser()` only, a person approves every write,
  no patient data, audit trail, runs on Atlassian, FDA specifics only in `app/src/rulepacks/fda/`).
- Work in spec-driven slices (`specs/NN-name/`), tests first, scope changes go to `specs/backlog.md`.
- Run `npm test`, `npm run typecheck` and `npx forge lint` in `app/` before any deploy.
- Never deploy to the Forge production environment without asking the owner.
- Never put credentials in code, logs or chat. They live in `.env` (gitignored).

Forge skills for Claude Code are installed by the Forge CLI into `.claude/skills/` (not versioned). The Forge
documentation MCP server is configured in `.mcp.json`.
