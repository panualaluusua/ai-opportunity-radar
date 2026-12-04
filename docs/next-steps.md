# Where we are and what is next

Updated 3 Dec 2026 (evening). Read this first in a new session. Deadline: **Tue 22 Dec 2026 22:00 Helsinki**.

## Demo video done (3 Dec 2026, evening)
- `video/out/ai-opportunity-radar-demo.mp4` (3:31, 1920x1080, captions only) + `.en.srt`. Rebuild from `video/`:
  `node edit/build.mjs` (needs the takes below; mp4s and frames are gitignored).
- Takes: `video/screen/s1–s4.mjs` (Playwright over CDP Chrome, profile `codegeist-2026\video\.profile`, port 9333,
  account language English via `setlang.mjs`, set back to Suomi after), `video/anim/{hook,arch,close}.html` →
  `node record.mjs <name>`. Script: `docs/demo-script.md` (draft 2).
- Demo site state after the takes: commission card approved, pilot brief + executive summary in AIRADAR. A retake of
  the approve step needs fresh state (Start over + remine, or new project keys).
- Video on YouTube: https://youtu.be/DyvJ6a2ObuQ (4 Dec). Panu is filling in the Devpost form from docs/devpost-submission.md.

## Tila 3.12. klo 7.20 (suomeksi)
**Toimii livenä one-atlas-qtdv:llä (development 2.10.0):** esimerkkidata apin kautta (5 BW-projektia, 381 tikettiä,
worklogit, 46 linkkiä, uudelleenavaukset) → louhinta → 12 korttia, provisioketju 39 tikettiä / 13 tapausta /
41 % uudelleenavattu → pisteytys + hyväksyntä → pilot brief ja executive summary Confluence-tilassa **AIRADAR**
→ Rovo-agentti vastaa (eval-rivit 1, 2, 3, 7 ok). Kuvat: `docs/screenshots/live/`.

Livenä opittua (korjattu ja dokumentoitu koodiin):
- **asUser ei toimi async-event-kuluttajassa** (AUTH_TYPE_UNAVAILABLE) → tiketit luetaan käyttäjänä UI:sta vaiheittain
  (`mineStep`), vain ryhmittely ajetaan taustalla; Rovo-action lukee itse 35 s ajan.
- **Jira-projektin luonti asUser-kutsulla ei onnistu** (NEEDS_AUTHENTICATION → suostumussilmukka) → appi pyytää luomaan
  projektit itse. Tuomaripolku: tuomari luo 5 projektia (tai valitsee tyhjät) ennen "Create sample data" → INSTALL.md:hen.
- Business-pohjan työnkulku To Do → Done → Reopen (ei In Progress) → uudelleenavaus mihin tahansa ei-valmis-tilaan.
- POST /issueLink palauttaa tyhjän 201 → vastauksen jäsennys sietää tyhjän rungon.
- Ensimmäinen pilot brief meni vahingossa tilaan "Employee Onboarding" (listan ensimmäinen) → siirretty roskakoriin,
  luotu uudelleen AIRADARiin; tilaa ei enää valita oletuksena.

**Tehty klo 7.45 mennessä:** appi ei enää yritä luoda projekteja (UI: "Step 1: create these projects", linkki Jiraan,
"Check again"), turhat scopet pois (development 3.0.0, asennus päivitetty, ei uutta suostumusta), Rovo-eval 4–6 läpi
(rivi 8 vaatii toisen käyttäjän), `INSTALL.md`-luonnos (asennuslinkki tulee production-deployn jälkeen).

**3.12. klo 18 – toinen aineisto + liiketoimintavaikutus:** HF customer-support-tickets (synteettinen, LLM-tuotettu,
CC BY-NC): jäädytetty radar EI näyttänyt vaikutusta (kattavuus 9 %, top-5 3 %, vakaus 32 %); oikealla Zenodo-datalla
jälkikäteen top-5 = 48 % tiketeistä, ~52 % toimeenpantavissa korteissa. Johtopäätös `validation/README.md`:
vaikutusta syntyy siellä, missä työ toistuu; keskittymissääntö ei vahvistunut näkemättömällä datalla.

**3.12. klo 17 – validointi ja hiominen:**
- Validointi oikeilla tiketeillä (Zenodo 7648117, CC BY 4.0, 2 229 IT-tukitikettiä, 7 asiantuntijaluokkaa):
  ajo 1 sellaisenaan EI läpäissyt ennalta kirjattuja kriteerejä (sokkoarvio 66 %, 12 % sekakortteja sähköpostin
  vakiofraaseista). Korjaus: ytimen sanan pitää keskittyä korttiin (≥ 50 % sanaa käyttävistä tiketeistä samassa
  kortissa). Ajo 2: sokkoarvio 86 %, puhtaus 0,94 (sattuma 0,36), vakaus 73 %, kohina 5 %; "≥ 70 % korteista
  puhtaus ≥ 0,70" jäi 68 %:iin. Korjaus valittu tämän datan perusteella → toinen aineisto odottaa Panun latauslupaa
  (HF customer-support-tickets, CC BY-NC). Raportti: `validation/README.md`.
- Korttien otsikot johdolle: yhteinen fraasi ("Purchase order", "Employment certificate") tai tyypillinen pyyntö
  ilman tunnisteita ("Recalculate commission for deal"). Demosivusto louhittu uudelleen, hyväksyntä säilyi.
- Synteettisen datan johdonmukaisuuskorjaus kokeiltu ja peruttu (hajotti demon: 15 korttia) → backlog.
- Devpost-galleria: `docs/gallery/` (7 kuvaa, 3:2, < 0,4 MB kpl).
- Versiot: production 2.6.0, development 3.5.0 (tai uudempi).

**3.12. klo 14.15 – tuomaripolku testattu Free-sivustolla panualaluusua (production 2.3.0, ilman Rovoa):**
asennus → Allow access → 5 projektia → esimerkkidata (410 s) → louhinta → 12 korttia → provisiokortti (39 tikettiä,
13 tapausta, 41 % uudelleenavattu) → pisteytys + hyväksyntä → pilot brief + executive summary tilaan AIRADAR.
Kuvat: `docs/screenshots/free/`. Löydökset ja korjaukset: hitaalla sivustolla vaihe ylitti 25 s → vaiheet pysähtyvät
14 s:ssa ja jatkuvat; Jira-haun viive teki 5 tuplatikettiä → luodut avaimet kirjataan nyt Forge Storageen.
Free-sivustolle jäi 5 tuplaa (BWPRC-29/39/49/62, BWSAL-7): poisto vaatii Jira-oikeuden, jota Panun tunnuksella ei
ollut (403). Ne vain muuttavat Free-sivuston lukuja hieman (386 tikettiä).

**3.12. klo 13.30:** repo julkinen (https://github.com/panualaluusua/ai-opportunity-radar, haara master), jakaminen
päällä ("Sharing with anyone", Jira + Confluence), asennuslinkki `INSTALL.md`:ssä, Devpost-luonnoksessa vain
YouTube-URL puuttuu. Free-sivusto panualaluusua: production asennettu; tuomaripolun testi odottaa Panun Allow access
-klikkausta ja projekteja (`.\scripts\create-sample-projects.ps1 -Site panualaluusua.atlassian.net`).

**Seuraavaksi (Panun luvalla):** production-deploy + jakolinkki INSTALL.md:hen, puhdas asennus Free-sivustolle
panualaluusua (ilman Rovoa, vain UI) tuomaripolun testiksi, eval-rivi 8 toisella käyttäjällä, video ja Devpost-tekstit.
Ilman lupaa jatkettavissa: arkkitehtuurikuvat (`arkkitehtuuri/`), Devpost-luonnokset, slice 6 (validointi julkisella datalla).

## Added 2 Dec evening (Panu's request)
- **Opportunity Matrix as the main view:** bubble chart volume × automation potential, bubble = logged hours, purple =
  crosses teams, red ring = ≥ 25 % reopened, click → drawer with silo path and evidence ticket links.
  Confluence is only the **"Publish executive summary"** export of approved cards (page "AI idea portfolio – executive summary").
- **Diamond cross-silo patterns in the demo data:** new project SAL (Sales Operations). Commission correction
  SAL → FIN → PPL: 39 tickets, 13 linked cases, 41 % reopened (Evidence 95). Customer return SAL → PROC → FIN:
  31 tickets, 10 cases, 29 % reopened (91). Hand-offs come from real Jira issue links and rework from real status
  history (changelog + status categories), so the same numbers appear on a live site.
- Screenshots refreshed in `docs/screenshots/` (01-opportunity-matrix.png is the new first view).

## State (with evidence)
| Slice | Status | Evidence |
|---|---|---|
| 0 Spike | Limits verified on developer.atlassian.com (2 Dec); decisions recorded. Register blocked (terms prompt). | `specs/00-spike/plan.md` |
| 1 Sample data | 381 synthetic tickets in 5 projects, 12 planted patterns (2 three-team diamonds + 2 two-team), 93 noise; loader creates projects (admin) and tickets with worklogs, step-wise, idempotent | `specs/01-sample-data/`, `core/sampleData.test.ts`, `service/services.test.ts` |
| 2 Mining | Deterministic TF-IDF + average linkage + shared-core rule: 12/12 patterns, purity ≥ 0.91, 0 noise cards; hand-offs + rework per card; async-event consumer; re-runs keep people's scores | `specs/02-mining/spec.md`, `core/cluster.test.ts`, `scripts/cluster-eval.ts` |
| 3 Cards + score | Evidence Score 0–100 with explained factors; fit/risk 1–5; status flow; matrix; audit events | `specs/03-cards-score/spec.md`, `core/mining.test.ts`, `core/portfolio.test.ts` |
| 4 Portfolio UI | jira:globalPage Custom UI; empty-site sample flow → auto mining → cards → approve → pilot brief → publish; checked in the mock preview | `specs/04-portfolio-ui/spec.md`, `docs/screenshots/` |
| 5 Rovo agent | Agent + 5 actions (GET ×3, TRIGGER, CREATE), prompt, eval table | `specs/05-rovo-agent/spec.md`, `app/manifest.yml`, `app/prompts/agent.md`, `evals/rovo-chat.md` |
| Video | Script draft 1 | `docs/demo-script.md` |

Checks run: `npm test` 45/45, `npm run typecheck` clean, UI `tsc` + `vite build` clean. **Not run:** `forge lint`
(needs a registered app id), deploy, install, live mining, Rovo eval.

## Blocked and why
- `forge register` stops at "agree to the Atlassian Developer Terms … agree to be billed for excess usage". Accepting
  terms/billing was not allowed tonight. Everything Forge-live waits for it.

## Next, in order (after registration)
1. `forge lint`; fix any manifest issues (watch: `manage:jira-project` + `read:jira-user` scopes for creating sample
   projects; TRIGGER verb; consumer `timeoutSeconds` on the function).
2. Deploy + install on one-atlas-qtdv (Jira and Confluence). Verify live: async consumer runs as the user
   (`api.asUser()` in the consumer), project creation via REST, worklog past dates, search/jql paging.
3. Load sample data into new projects ITS/PPL/FIN/PROC/SAL (check those keys are free on one-atlas-qtdv; Fifteen Days
   uses QE – do not touch), mine, run `evals/rovo-chat.md`.
4. Slice 6: validate clustering on a public dataset (threshold margin is narrow).
5. Slice 7: clean install on panualaluusua.atlassian.net (Free, no Rovo: UI path only), INSTALL.md, video, Devpost.

## Reuse map (from `reference/fifteen-days/`)
| Need | Start from |
|---|---|
| Demo script, Devpost texts, submission checklist, privacy policy, INSTALL.md | `reference/fifteen-days/docs/*`, `INSTALL.md` |
| Recording + edit | `video/` (README, `lib.mjs`, `templates/`) |
| Screenshot script (system Chrome via Playwright from `codegeist-2026/video/node_modules`) | `scripts/screenshots.cjs` |
