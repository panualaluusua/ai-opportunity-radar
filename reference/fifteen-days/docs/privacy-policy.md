# Fifteen Days – privacy policy

Last updated 1 Dec 2026.

Fifteen Days is a Forge app built for Atlassian Codegeist 2026. It helps a quality team answer an FDA warning letter
or Form 483 with evidence from their own Confluence and Jira.

## Where it runs

All code runs on Atlassian Forge ("Runs on Atlassian"). The app has no external servers and sends no data outside
Atlassian. It does not use external AI services; the agent runs on Atlassian Rovo.

## What it reads

Confluence pages and Jira issues, always with the permissions of the person using it. It never reads content the
user cannot see.

## What it stores (Forge storage, in your Atlassian site's app storage)

- Response cases: the parsed letter, links and version numbers of the cited pages and issues, the draft text the
  team writes or edits, commitments and their due dates.
- Audit trail: who (Atlassian account ID) approved, drafted or created tasks, when, and which source versions were
  used.
- A cache of parsed SOP page properties (SOP ID, version, dates, owner account ID). Page bodies are not stored.

It does not store names, email addresses or patient data, and does not log page bodies.

## What it writes

Only after a person approves it: Jira tasks for approved commitments, and, if the user chooses "Set up sample data",
synthetic demo pages and issues in the space and project the user picks.

## Retention and deletion

Stored data stays in the site's Forge storage while the app is installed. After uninstall, Atlassian removes it
under Forge's data retention rules. Ask the contact below to remove a case sooner.

## Contact

GitHub issues: https://github.com/panualaluusua/fifteen-days/issues
