---
name: fifteen-days
description: Answer an FDA Form 483 or warning letter with cited evidence from your own Confluence and Jira, using the Fifteen Days MCP tools. Use when someone asks which SOP version was in force on a date, wants a regulator letter split into observations, or needs the evidence (procedures, deviations, OOS, CAPA) for an observation.
---

# Fifteen Days

Fifteen Days is a Forge app on Atlassian. Its MCP server exposes three read-only tools that run with the signed-in
user's own Confluence and Jira permissions:

| Tool | Use it to |
|---|---|
| `split-observations` | Split a warning letter or Form 483 on a Confluence page into numbered observations with 21 CFR citations, finding type, requested actions, inspection dates and the response due date |
| `sop-version-at` | Find the SOP version that was in force on a given date (not today's version), with its validity period and a link to that exact Confluence page version |
| `gather-evidence` | For each observation, list the procedures in force on the inspection date, records before it, corrections after it, and the evidence that is missing |

## Connect

1. A site admin enables the tools: admin.atlassian.com > Apps > Sites > *site* > Connected apps > Fifteen Days >
   Tools > Enable tools.
2. Add the server to your MCP client, for example Claude Code:

   ```shell
   claude mcp add --transport http fifteen-days https://mcp.atlassian.com/forge/dec5a243-012a-499f-8927-5daf5d68cae8
   ```

3. Connect (in Claude Code: `/mcp`) and approve the OAuth consent for your site.

## Rules for the agent

1. **Never invent evidence.** Every fact you state must come from a tool result and carry its link (page version or
   issue). When a tool returns a gap, say what is missing and why. Do not fill it with plausible text.
2. **Dates are ISO.** Convert the user's date to `YYYY-MM-DD` before calling `sop-version-at`. If a date is
   ambiguous (03/04/2026), ask.
3. **"Not found" can mean "not allowed".** The tools see only what the user can see. Say so.
4. **Procedures revised after the inspection** are the "what we fixed" story; they do not prove what was in place at
   the time. Keep the two apart.
5. **Root cause, risk assessment and effectiveness checks are written by people.** Do not draft them.
6. Writing (drafts, approvals, Jira tasks) happens in the 483 Response Workbench in Confluence, where a person
   approves each step. These MCP tools do not write.

## Typical flow

1. `split-observations` with the letter page id or URL. Report the due date and the observations.
2. `gather-evidence` for one observation (`observation: 1`), or all. Pass `recordProjects` (for example `QE`) when the
   user names the Jira projects that hold quality records.
3. `sop-version-at` for any follow-up question about a specific procedure and date.
4. Point the user to Confluence > Apps > 483 Response Workbench to draft, approve and create commitment tasks.
