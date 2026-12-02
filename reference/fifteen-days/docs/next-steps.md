# Where we are and what is next

Updated 2 Dec 2026. Read this first when you continue the project in a new session.
Deadline: **Tue 22 Dec 2026 22:00 Helsinki** (Devpost). Judging 5 Jan – 3 Feb 2027.

## State

- **App:** slices 1–6 built, 119 unit tests green. `development` 3.5.0 is installed on the demo site
  `one-atlas-qtdv.atlassian.net` (Rovo; expires 1 Mar 2027) and the developer site `panu-codegeist.atlassian.net`.
  `production` 2.0.0 (same code as development 3.5.0) deployed 1 Dec; not installed anywhere yet.
- **Sharing:** Developer console > Distribution = "Sharing with anyone", Confluence + Jira, installation link
  generated. Support = GitHub issues, privacy policy = `docs/privacy-policy.md`, personal data "No" (Panu's decision).
- **Repository:** public at github.com/panualaluusua/fifteen-days (commit emails are the GitHub noreply address).
  Work since commit `ca406db` is **not committed**: `video/`, `docs/demo-script.md`, this file, backlog, checklist,
  README.
- **Evaluation:** Rovo chat rows 1–8 pass on the demo site (3.5.0, 1 Dec). MCP tools tested from Claude Code.
- **Demo-site data:** space `PROJEKTINH` (SOP-042 = page 3637303), Jira `QE`, letter page 3538946, one case
  `320-27-18` (received 2026-12-01). Commitments 1.1–1.4 → QE-15..18, 2.1–2.2 → QE-19..20 (created while filming),
  2.3–2.4 still PROPOSED. Observation 1 is approved with demo gap texts written for the video ("Rebuild draft" resets).
- **Video:** rough cut **4:21** at `video/out/fifteen-days-demo.mp4` + `.en.srt` (not in git; rebuild with
  `cd video; node edit/build.mjs`). Status of every work package: `docs/demo-script.md` §0. Done: Act 1, Act 3,
  architecture scene with the numbered write path, progressive day strip, Act 2 recordings 2.1–2.7, edit, fact checks,
  end-card credit (LinkedIn as text). How to re-record: `video/README.md`.

## To do, in order

1. ~~**Panu: watch the rough cut**~~ done 2 Dec: Panu OK, no fixes. (was: list fixes (Act 3 and the new captions have not been reviewed by Panu yet).
2. ~~**Commit and push**~~ done 2 Dec (5633060). (was: `video/` sources (mp4s, `out/` and `.profile/` are gitignored) and the docs. Needs Panu's OK
   (public repo). `docs/demo-story.md` is superseded by `demo-script.md`: delete or keep out of git.
3. **Re-take Act 2 only if the app or its UI changes** before 19 Dec (scope locked since 7 Dec, so probably not).
   Each scene is a script (`video/act2/s2x.mjs`); 2.5 needs PROPOSED commitments (2.3, 2.4 left), 2.4 starts with
   "Rebuild draft". Set the Atlassian account language to English while filming, back to Finnish after.
4. **Installation link test on a site without the app** (Panu creates a free site; Claude can then install from the
   link, run "Set up sample data" end to end, and optionally film the full 2.7 load there). Then run the Rovo chat
   eval on that production install (`evals/rovo-chat.md`, checklist "Before submitting").
5. **W8 outsider test:** one person outside pharma watches the cut and says in one sentence what the app does; fix
   what they did not get.
6. **W9 publish:** YouTube public with the §7 title and description; URL into `submission-checklist.md`.
7. **Devpost submission** (`docs/submission-checklist.md`): text description, technology section, judges'
   instructions ("Confluence > Apps > 483 Response Workbench > Set up sample data", load once per site), installation
   link, video URL, repo link, gallery screenshots, **choose one bonus** (recommendation: Best app with Atlassian MCP,
   `skills/fifteen-days/SKILL.md` is ready), AI-use note (§7 of the script).
8. ~~Update the architecture diagrams~~ done 2 Dec: 5 actions, no Teamwork Graph, letter parser without LLM,
   Workbench as Confluence global page, statuses verified by deployment; new C4 dynamic view
   `arkkitehtuuri/kuvat/dynamic-write-path.svg`. Gallery PNGs in `docs/gallery/` (`cd video; node edit/gallery.mjs`).

## Optional

- Delete duplicates QE-15..QE-21 on the old developer site (permanent; needs Panu's OK).
- Backlog items found while filming: see `specs/backlog.md` "Added 2 Dec 2026".

## Install-link test, 2 Dec 2026 (production 2.0.0 on panualaluusua.atlassian.net, Free plan)

- Install via the sharing link works. **Jira is not pre-selected** on the install screen (optional product); added
  to the judges' instructions in `submission-checklist.md`.
- "Set up sample data" (personal space + project KAN): 10 SOP pages / 17 versions, 14 Jira records, letter page;
  done in ~60 s. Gather evidence (after ~45 s indexing wait) and Build draft work, evidence shows SOP versions in
  force on 2026-05-11 and KAN records before/after the finding. Approve/Create tasks not re-tested here (tested on
  the demo site 1 Dec).
- **Finding:** right after loading, the case shows "5 business days late" (letter date 2026-11-02, Received on
  empty). Fix: sample setup sets Received on = today, or the judges' instructions say "set Received on to today".
- Rovo eval on the production install not possible: the Free site has no Rovo. Rows 1–8 passed on development
  3.5.0 (same code as production 2.0.0) on the demo site.
- Jira status names appear in the site language (e.g. "Tekemättä" on a Finnish site); fine for judges.
