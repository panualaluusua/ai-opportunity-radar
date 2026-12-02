# Demo video – Fifteen Days (master script)

Single source for the Codegeist 2026 demo video: approach, script, captions, production and publishing.
Replaces the earlier scene list and `demo-story.md` (1 Dec 2026). Draft of Act 1: `video/act1/act1-draft.mp4`.

Rules that bind the video (`submission-checklist.md`): under 5:00, public on YouTube, shows the app working,
English, no third-party trademarks or copyrighted music without permission. **Target 4:45.**

---

## 0. Handoff: status and work packages (1 Dec 2026)

Whoever makes the video starts here, then reads §1 (approach) and §3 (script). Everything needed is in this file,
`video/` and `video/README.md`.

| # | Work package | Status | Output | Depends on |
|---|---|---|---|---|
| W1 | Act 1 animation (letter, strip "before", escalation) | **Done**, approved by Panu | `video/act1/act1-draft.mp4` | – |
| W2 | Scene 2.8 architecture animation | **Done**, approved by Panu | `video/arch/arch-draft.mp4` | – |
| W3 | Act 3 animation: strip "after", signature + audit trail, title card | **Done** 1 Dec (Claude), needs Panu's review | `video/act3/act3-draft.mp4` | – |
| W4 | Strip overlay for Act 2 (small, day 1 red), transparent PNG | **Done** 1 Dec; placed top-left over the Confluence logo (top-right covers Ask Rovo and the Rovo panel) | `video/overlay/strip-day1.png` | W1 |
| W5 | Fact checks in §8 (escalation wording, company name, no cost figure without source) | **Done** 1 Dec; Act 1 now says "can escalate" | ticks in §8 | – |
| W6 | Screen recordings of scenes 2.1–2.7 on the demo site, one clip each | **First take done** 1 Dec (scripted, `video/act2/s2x.mjs`); re-run after the app is final (19 Dec) | `video/act2/2.x.mp4` | §9 checklist |
| W7 | Edit: W1 + W6 + W2 + W3, overlay W4, burned-in captions + `.srt`, ≤ 4:50 | **Rough cut done** 1 Dec, 4:13 (`node edit/build.mjs`) | `video/out/fifteen-days-demo.mp4` + `.en.srt` | W1–W6 |
| W8 | Outsider test of the rough cut (§4), fix what they did not understand | To do | note in this file | W7 |
| W9 | Publish: YouTube public with §7 texts; Devpost gallery screenshots (update the full architecture diagram first) | To do, by 21 Dec | YouTube URL in `submission-checklist.md` | W7, W8 |

Who can do what: W3–W5 and W7 can be done by Claude Code from this repo. W6 needs the demo site in a browser
(Panu or Claude with the built-in browser, demo-site sign-in). W8 and the YouTube upload in W9 need Panu.

## 1. Our approach (decided 1 Dec 2026)

1. **Tell a story, not a feature tour.** One person, one letter, one deadline. *Maya, Head of Quality at Northbridge
   Pharma (fictional)* receives an FDA warning letter on Monday morning. Every product scene is a step in her week.
2. **Before / after on one image.** A 15-cell calendar strip is the signature visual. Act 1 shows the old way
   (most days spent searching for proof). Act 3 shows the same strip the new way (proof in days 1–3, the rest for the
   real fix). The strip stays small in a corner during the product scenes.
3. **Tone: calm editorial motion graphics.** Not a cartoon, not a thriller.
   - Too playful: cartoon faces and gags, deliberately "bad" drawing, emoji, sound effects, jokes about inspectors.
   - Too serious: thriller music, flashing alarms, court or prison imagery, scare numbers, fake news clips, the FDA
     logo or a real company's letterhead.
   - Right: flat vector shapes, Atlassian-like neutral palette with one alert red for the deadline, soft easing, no
     bounces, short captions. Maya appears only as a point of view (desk, screen, signature), never as a face.
4. **Plain language.** Judges are not pharma experts. Captions use everyday words (glossary in §4). Jargon may appear
   inside the product on screen, never as the point of a caption.
5. **Product fast.** Animation at the start is at most ~35 s; judges want to see the working app.
6. **Honest.** Illustrative graphics are labelled "Illustrative" or "Dramatization". No invented statistics; every
   number on screen has an opened source (§8). The real public FDA letter is used inside the app; all company data,
   people and records are synthetic.
7. **Show that judges can run it.** One short scene shows "Set up sample data", because judges test on an empty site.

## 2. What the judges score, and where the video answers it

All five criteria are weighted equally.

| Criterion | Where the video answers it |
|---|---|
| Presentation | The story arc: letter → the week → signed answer; plain captions throughout |
| Potential impact | Act 1: the deadline, what escalation means, where the days go today |
| Innovation | Scene 2.2: "which procedure applied **on that day**", and gaps instead of invented text (2.4) |
| Technological implementation | Rovo agent + actions, Custom UI Workbench, Jira writes after approval, `rovo:mcp` from an external agent, audit trail; scene 2.8 shows the architecture |
| Design | One continuous Workbench flow with approval gates; consistent visual system in the animated parts |

## 3. Script

Times are cumulative. Captions: under ~12 words, 3–4 s each, bottom centre. "Strip" = the calendar overlay.

### Act 1 – The letter (animated, 0:00–0:35) · built: `video/act1/act1.html`

| Time | Picture | Caption |
|---|---|---|
| 0:00 | Desk, monitor, coffee. Clock "Monday · 8:02". Mail notification "U.S. FDA – Warning letter". | Monday, 8:02. |
| 0:04 | Letter rises: red WARNING LETTER, "Dramatization" tag, two observations. | The US drug regulator (FDA) found problems at their medicine plant. |
| 0:06 | "within fifteen (15) business days" highlights. | Two problems. Fifteen working days to prove they are fixed. |
| 0:10 | Strip appears, day 1 red. | Day 1 of 15. |
| 0:12 | Grey blocks fill days 1–11: "Which procedure applied?", "Dig up incident records", "Chase who fixed what", "Who was trained?". Red block days 12–15 "Write the answer". Label "Illustrative". | Today, most of those days go to searching for proof. |
| 0:18 | (hold) | What's left to write the answer: a few rushed days. |
| 0:21 | Strip shrinks to the top; escalation ladder rises: Inspection → Warning letter → Import alert → Consent decree (red). | Answer late or weak, and it escalates. |
| 0:28 | (hold) | The proof exists. It is scattered across Confluence and Jira. |
| 0:31 | White card "Day 1 · 8:15 – Northbridge Pharma · Confluence"; final cut zooms into the monitor instead. | — |

### Act 2 – Fifteen Days at work (screen recording, 0:35–4:20)

Strip in the top-right corner, day 1 red. Rovo waits cut; keep the first and last frame of each answer.

**2.1 Split the letter (0:35–1:05)**
- Shot: the letter page in Confluence. Open Rovo, pick **Fifteen Days**, paste *"Split the warning letter on this
  page into observations. We received it today."*
- Show: 2 observations, the regulation for each, inspection dates, due date counted from today.
- Captions: "Maya asks the Fifteen Days agent in Rovo, Atlassian's AI." · "Two problems, and the exact due date."

**2.2 The procedure that applied *then* (1:05–1:45)** – the innovation
- Shot: *"Which version of SOP-042 was in force on 12 March 2026?"* → **3.0**, valid 2026-02-01 → 2026-06-15 (not
  today's 4.0). Click the link: Confluence opens that page version.
- Then *"Was SOP-017 in force on 1 May 2026?"* → gap: retired 2026-04-01.
- Captions: "Rules change. Which version applied on the day of the problem?" · "Not today's procedure. The one in
  force back then." · "Linked to the exact page version." · "No answer? It says so. It never guesses."

**2.3 Workbench: the proof for each problem (1:45–2:25)**
- Shot: Confluence > Apps > **483 Response Workbench**. Countdown visible once. Click **Gather evidence**.
- Show: observation 1: procedures in force on the inspection date, records before the inspection (failed tests),
  fixes after it (new procedure version, the fix record), each with a link.
- Captions: "All the proof for each problem, in one place." · "Every row links to its source in Confluence or Jira."
  · "What happened before the inspection, and what was fixed after."

**2.4 Draft with gaps, and the approval gate (2:25–3:05)**
- As filmed 1 Dec: all three gaps (root cause, risk, effectiveness) are typed (sped up 3×), then Approve; extra
  caption "Approved, with who, when and which sources."
- Shot: **Build draft**. Scroll the sections: cited facts and `[GAP: root cause …]`.
- Click **Approve** on observation 1 → refused: open gaps. Type a short root cause, approve → approved, who/when.
- Captions: "A first draft, in the structure the FDA asks for." · "Why it happened is Maya's to write. The app won't
  invent it." · "Nothing is approved while a gap is open."

**2.5 Promises become tracked work (3:05–3:35)**
- Shot: commitments of **observation 2** (left proposed on the demo site for this). Select two, **Approve**,
  **Create Jira tasks** → confirm → keys appear. Open one in Jira.
- Captions: "Each promise to the FDA becomes a Jira task, with a due date." · "Only after a person approves."
  (Changed 1 Dec: tasks are created unassigned, so "owner" was not true on screen.)

**2.6 Same tools, any AI agent (3:35–3:55)**
- Shot: Claude Code connected to the app's MCP endpoint; ask the SOP-042 question; `sop-version-at` returns 3.0 with
  the link.
- Captions: "The same tools work from other AI agents, through Atlassian's MCP server." · "Same permissions. Same
  data. Still on Atlassian."

**2.7 Try it on an empty site (3:55–4:03)**
- Shot: a fresh site, Workbench start screen, **Set up sample data** → review list → confirm.
- Captions: "No data yet? Load a sample case to try it yourself."
- Filmed on the demo site up to the review step only (nothing confirmed): a second sample set there would make
  every SOP ambiguous. Film the full load on a fresh site if one becomes available.

**2.8 Under the hood (4:03–4:20)** – animated, built from `arkkitehtuuri/kuvat/atlassian-overview.svg`
- Not the full diagram (too dense for video). A simplified three-layer version that builds up in four steps,
  same visual system as Act 1:
  1. Top: three ways in – Confluence Workbench, Rovo Chat, any AI agent (MCP).
  2. Middle: one Forge app – the Fifteen Days agent and its 5 actions, our evidence and procedure-version logic,
     drafts and audit log in Forge Storage.
  3. Bottom: Confluence and Jira APIs, always called as the signed-in user.
  4. A frame around everything: "Runs on Atlassian. No external servers."
- Captions: "One Forge app. Three ways in." · "It reads only what the user may see, and writes only after approval."
  · "Everything runs on Atlassian."
  5. (Added 2 Dec) The write path as a numbered flow: the other boxes dim, a dot travels Workbench → our logic →
     Jira API → audit log with badges "1 Maya approves in the Workbench", "2 The app checks the approval", "3 Jira
     task created as Maya", "4 Logged: who, when, which versions". Caption: "Nothing is written until a person
     approves, and every write is logged." The read path is not drawn: scenes 2.2 and 2.6 already show it live.
     Adds ~8 s (scene is now ~25 s).
- The full diagram goes to the Devpost gallery and the repo, not the video. A full C4 dynamic view of the read and
  write paths (`arkkitehtuuri/kuvat/path-workbench.svg`, `path-mcp.svg`) belongs there too.

Timing: scenes 2.3 and 2.4 are 5 s shorter than first planned (cut loading waits) to make room for 2.8; total stays 4:45.

### Act 3 – Day 3 (animated + title, 4:20–4:45) · built: `video/act3/act3.html`

| Time | Picture | Caption |
|---|---|---|
| 4:20 | Strip full size again, new way: days 1–3 green "Proof gathered, answer drafted", days 4–15 blue "Fix the root cause". Label "Illustrative". | Day 3. The answer is drafted, every claim sourced. |
| 4:27 | A pen stroke signs the response; the audit trail fades in behind (who, when, which versions). | A person signs. Every step is on record. |
| 4:33 | Days 4–15 glow. | Spend the fifteen days on the fix, not the search. |
| 4:38 | Title card **Fifteen Days** · Runs on Atlassian · Rovo · Forge · MCP · small grey credit "Built by Panu Alaluusua · linkedin.com/in/panu-alaluusua" (text only, no LinkedIn logo). Small print: "Letter excerpt: public FDA document. Company, people and records are fictional." | — |

## 4. Plain-language glossary (captions)

| In the product / domain | In captions |
|---|---|
| FDA | "the US drug regulator (FDA)" once, then "the FDA" |
| Form 483, warning letter | "inspection", "warning letter" |
| Observation | "problem" |
| SOP | "procedure" |
| Deviation / OOS | "incident" / "failed test" |
| CAPA | "the fix", "who fixed what" |
| Commitment | "promise to the FDA" |
| 15 business days | "fifteen working days" |
| 21 CFR 211.192 | not in captions |
| Consent decree | "a court oversees the fix" |
| Rovo | "Rovo, Atlassian's AI" (first mention) |
| MCP | "other AI agents, through Atlassian's MCP server" |

Test before publishing: one person outside pharma watches the cut and says in one sentence what the app does.

## 5. Visual system

- Canvas 1920×1080, background `#F4F5F7`, text navy `#172B4D`, greys `#DFE1E6`/`#A5ADBA`, alert red `#C9372C`
  (deadline only), done green `#1F845A`, Atlassian blue `#0C66E4` for "new way" blocks.
- Font: Segoe UI semibold for captions (40 px), bold for headings. Captions navy on the light animated scenes; on
  screen recordings use a white rounded panel behind the caption.
- Motion: ease in-out, 0.5–1.2 s; no bounce, no shake, no sound effects. No music (rules and tone).
- Strip overlay in Act 2 (changed 2 Dec): top-left over the Confluence logo, ~33 % width, and it **advances with
  Maya's week** so Act 3 ("Day 3") follows on: 2.1–2.2 Day 1 · 2.3 Day 2 (day 1 green) · 2.4–2.5 Day 3 (days 1–2
  green). Not shown in 2.6–2.7 (product, not the story). Files `video/overlay/strip-day1..3.png`.
- Browser for recordings: light theme, zoom 125 %, Confluence sidebar collapsed in Workbench scenes, bookmarks bar
  and notifications hidden, nothing personal visible.

## 6. Production

| Part | How | Files |
|---|---|---|
| Act 1 | HTML/SVG animation recorded with Playwright CDP screencast (pipeline from the Neo4j video) | `video/act1/act1.html`, `node record.mjs` |
| Act 3 | Same method, `video/act3/act3.html` (to build) | |
| Scene 2.8 | Same method, simplified architecture – **done, approved 1 Dec** | `video/arch/arch.html`, `node record.mjs` |
| Act 2 | Screen recording on `one-atlas-qtdv` (OBS, or Playwright with injected cursor), one scene per clip, in story order on one case | `video/act2/` |
| Strip overlay | Transparent PNG from the Act 1 page, composited in the edit | `video/overlay/` |
| Edit | Clipchamp or DaVinci Resolve; cut Rovo waits; captions burned in, also exported as `.srt` | `video/out/` |
| Export | 1080p H.264, check length < 4:50 | `video/out/fifteen-days-demo.mp4` |

## 7. Publishing texts

**YouTube title:** Fifteen Days – answer an FDA warning letter with proof from Confluence and Jira (Codegeist 2026)

**YouTube description:**
> When the US drug regulator (FDA) finds problems at a medicine plant, the company has fifteen working days to show
> how it will fix them, with proof. Fifteen Days is a Forge app with a Rovo agent that splits the letter into
> problems, finds the procedure that applied on the day of each problem, gathers the records from Confluence and
> Jira, drafts a sourced answer that marks what only people can write, and turns approved promises into Jira tasks.
> The same tools are available to other AI agents through Atlassian's MCP server. Built for Atlassian Codegeist 2026.
>
> The warning letter excerpt is a public FDA document. The company, people and records shown are fictional.

**Devpost gallery screenshots:** Rovo split · SOP version answer · Workbench evidence · draft with gaps · Jira tasks ·
MCP call · Act 1 strip (before) · Act 3 strip (after) · architecture: `docs/gallery/atlassian-overview.png` and
the C4 dynamic write path `docs/gallery/dynamic-write-path.png` (updated 2 Dec: 5 actions, no Teamwork Graph).

**AI-use note (Devpost description):** Animated scenes were designed and coded with Claude (Anthropic) as HTML/SVG;
app code was written with Claude Code. No AI-generated voice or music.

## 8. Facts to verify before they go on screen

- [x] "within fifteen (15) business days" – in the demo letter (`app/src/rulepacks/fda/sampleData.ts`) and two eval letters.
- [x] Escalation ladder (checked 1 Dec): FDA lists seizure, injunction, consent decree and prosecution as legal tools
      and import alerts for foreign firms, but there is no fixed order, and a warning letter is not required first. The
      demo letter itself says failure "may result in regulatory or legal action without further notice". So Act 1 says
      "it **can** escalate", not "it escalates". No fine amount shown.
- [x] Any cost figure: none in the video.
- [x] "Northbridge Pharma": web search 1 Dec found no company of that name (closest: NewBridge Pharmaceuticals,
      Dubai). Always shown with "(fictional)".
- [x] No FDA logo, no real company letterhead in the animated letter.

## 9. Before filming (checklist)

- [ ] Fresh case on the demo site: Workbench > Re-read letter or a copy of the letter page; **Received on** = filming day.
- [ ] Observation 2 commitments still PROPOSED (for scene 2.5).
- [ ] Evaluation set (`evals/rovo-chat.md`) run the same day.
- [ ] Claude Code connected to the MCP server (OAuth done) for scene 2.6.
- [ ] A fresh site (not the demo site) for scene 2.7, so sample data does not duplicate SOPs.
- [ ] Jira board filtered to the demo records; nothing personal on screen.
- [ ] Outsider test of the rough cut (§4).
