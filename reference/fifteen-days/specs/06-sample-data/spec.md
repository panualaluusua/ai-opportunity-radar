# Slice 6 – Load sample data (for judges and first-time users)

**Goal:** on an empty site, a person can load the synthetic demo set (SOP pages with their version history, quality
records and the public FDA warning letter) from the Workbench in one confirmed step, then walk the full flow
exactly as the video shows. Approved by Panu on 1 Dec 2026.

**Why:** judges install the app on their own site. Without SOP history, records and a letter, every action returns
only gaps, and the app does not "function as depicted in the video".

## Scope
- Workbench card "Load sample data", shown on the start screen.
- The person picks a Confluence space and a Jira project they can write to (lists come from their own permissions).
- Before anything is written, the Workbench shows what will be created and what already exists, and the person
  confirms (constitution rule 3).
- Loading runs in small steps from the UI (one SOP, one record or the letter per call) so no call hits the 25 s
  resolver limit; progress is shown; a failed step can be retried.
- After loading, the letter opens as a case, with record projects set to the chosen Jira project.
- Seed scripts in `scripts/` use the same data module (one source of truth).

Out of scope: creating spaces or Jira projects, deleting sample data, other rule packs' sample sets.

## Acceptance criteria
- [x] Every write runs `asUser()` and only after the confirmation in the UI.
- [x] Idempotent: a page or issue that already exists (same title in the space / same summary in the project) is
      skipped; a SOP page that was created but has fewer versions than planned is completed, not duplicated.
- [x] SOP pages carry the page properties core reads (SOP ID, Version, Effective Date, Status, Retired Date, Owner),
      one Confluence version per SOP revision, and a version message "SOP x.y, recorded YYYY-MM-DD".
- [x] Records carry "Event date: YYYY-MM-DD" in the description, labels, and are moved to the planned status
      category (done / in progress) when the workflow allows it.
- [x] Every created page or issue is marked synthetic ("Synthetic demo content ...") and the letter page says it is
      a public FDA letter.
- [x] Audit trail: each step records who, when, step and created ids/keys (no bodies).
- [x] Sample data is owned by the rule pack (`src/rulepacks/fda/`); core code has no FDA names.
- [x] Scopes added: `write:page:confluence`, `read:space:confluence`.

## Test cases
1. Plan on an empty target: 10 SOP steps, 14 record steps, 1 letter step, none marked existing.
2. Plan when the space already holds "SOP-042 Deviation handling" and the project holds one record summary: those two
   steps are marked existing; the rest are to create.
3. SOP storage body contains the details macro with SOP ID, Version, Effective Date, Status and Owner rows, a
   Retired Date row only for retired revisions, and the synthetic notice. It parses back with core
   `pageProperties` to the same values.
4. Remaining revisions: a SOP with 5 revisions and a page at version 2 → revisions 3–5 remain; at version 5 → none.
5. Record fields: project key, issue type id, summary, labels, ADF description starting with "Event date: ...".
6. Letter body: info notice + one paragraph per non-empty line, HTML escaped; the parsed letter has 2 observations.
7. Service: running every step against fake clients creates 10 pages (with the right number of PUT updates),
   14 issues with transitions, 1 letter page; running again creates nothing.
8. Service: a step id that is not in the plan is rejected; an invalid project key is rejected.
