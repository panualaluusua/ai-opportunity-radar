# Demo video – production folder

Script, approach and work packages: [`../docs/demo-script.md`](../docs/demo-script.md) (start from §0).

## Layout

| Path | What |
|---|---|
| `lib.mjs` | Recording helpers: static server, Chrome via Playwright, CDP screencast to frames |
| `act1/` | Act 1 animation `act1.html` + `record.mjs` → `act1-draft.mp4` (done) |
| `arch/` | Scene 2.8 architecture `arch.html` + `record.mjs` → `arch-draft.mp4` (done) |
| `act3/` | Act 3 animation `act3.html` + `record.mjs` → `act3-draft.mp4` |
| `overlay/` | `overlay.html` + `make.mjs` → `strip-day1.png` (Act 2 calendar strip) |
| `act2/` | Scripted screen recordings: `site.mjs` (helpers), `s21.mjs` … `s27.mjs` → `2.x.mp4` + `2.x.marks.json`; `2.6-raw.mp4` is a desktop capture of Claude Code |
| `edit/build.mjs` | The edit (W7): cuts by the marks, caption panels, strip overlay → `out/fifteen-days-demo.mp4` + `.en.srt` |

## Commands (Windows PowerShell)

```powershell
cd codegeist-2026\video
npm install                 # once; uses the installed Google Chrome, no browser download
cd act1; node record.mjs    # writes act1-draft.mp4 (needs ffmpeg on PATH)
cd ..\arch; node record.mjs
```

Preview an animation in a browser without recording: open `act1/act1.html#play`.

New animation: copy a folder, change the HTML and the file names/port in `record.mjs`. Each page exposes
`window.start()` and `window.DURATION` (ms); the recorder calls `start()` and records for that long.
Keep the visual system in `demo-script.md` §5.

## Act 2 recordings (W6)

Google sign-in refuses browsers started by Playwright, so the recording browser is a normal Chrome with its own
profile (`video/.profile`, gitignored, holds the sign-in cookies):

```powershell
& "C:\Program Files\Google\Chrome\Application\chrome.exe" --user-data-dir="$PWD\.profile" --no-first-run   # sign in once, close the window normally
& "C:\Program Files\Google\Chrome\Application\chrome.exe" --user-data-dir="$PWD\.profile" --remote-debugging-port=9333 --window-size=1300,900
cd act2; node s21.mjs; node s22.mjs; ...      # each scene connects over CDP and records 1920x1080
cd ..; node edit/build.mjs                    # rebuild the cut after any re-take
```

Before filming: Atlassian account language **English** (id.atlassian.com > Account preferences; `node act2/setlang.mjs
"English (US)" x.png`, set back with `"Suomi"`). Light theme comes from the emulated `prefers-color-scheme`.
Scene 2.5 creates real Jira tasks (one approved pair per take); scene 2.7 stops at the review step on purpose.
Scene 2.6: `wt -w new --size 96,28 --pos 40,40 ... claude.cmd --allowedTools mcp__fifteen-days__sop-version-at_development`,
captured with `ffmpeg -f gdigrab -framerate 30 -offset_x 40 -offset_y 40 -video_size 1888x1148 -draw_mouse 0 -i desktop`
(display scale 200 %), prompt typed with WScript SendKeys; ask it to "answer in English" (the repo CLAUDE.md says Finnish).
