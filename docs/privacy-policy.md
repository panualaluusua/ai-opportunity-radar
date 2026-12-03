# AI Opportunity Radar – privacy policy

Last updated 3 Dec 2026.

AI Opportunity Radar is a Forge app built for Atlassian Codegeist 2026. It finds recurring work in an organisation's
Jira tickets and turns it into AI idea cards that people score and approve.

## Where it runs

All code runs on Atlassian Forge ("Runs on Atlassian"). The app has no external servers and sends no data outside
Atlassian. It does not use external AI services; grouping is deterministic code, and the agent runs on Atlassian Rovo.

## What it reads

Jira issues (summary, description, status, links, logged time) in the projects the person chooses, and Confluence
spaces and pages when publishing. Always with the permissions of the person using it: it never reads content the user
cannot see.

## What it stores (Forge storage, in your Atlassian site's app storage)

- Idea cards: counts, dates, team (project) names, the keys and summaries of up to five example tickets, the keys of
  all tickets on the card, people's scores, status and notes.
- Mining runs: who started them (Atlassian account ID), when, which projects and which ticket keys were read.
- Ticket text is staged in storage only while a mining run groups it, and deleted when the run finishes.
- Audit trail: who (Atlassian account ID) scored, approved, published or created a pilot brief, when, and which ids
  were involved.

Cards show teams and counts, not people. The app does not store names or email addresses and does not log ticket or
page bodies.

## What it writes

Only after a person presses the button (or confirms in Rovo Chat): the "AI idea portfolio – executive summary" page
and pilot brief pages in the Confluence space the person chooses, and, if the person chooses "Try it with sample data",
synthetic tickets, worklogs and links in the Jira projects the person created for them.

## Retention and deletion

Stored data stays in the site's Forge storage while the app is installed. After uninstall, Atlassian removes it under
Forge's data retention rules. Mining again replaces the cards; ask the contact below to remove data sooner.

## Contact

GitHub issues: https://github.com/panualaluusua/ai-opportunity-radar/issues
