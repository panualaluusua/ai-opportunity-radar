// Demo edit: cuts the screen takes, adds captions in a band under the screen, joins the motion graphics,
// writes out/ai-opportunity-radar-demo.mp4 + .en.srt.   Usage (from video/): node edit/build.mjs
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const V = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(V, "out"), PARTS = path.join(OUT, "parts"), CAPS = path.join(OUT, "captions");
for (const d of [OUT, PARTS, CAPS]) fs.mkdirSync(d, { recursive: true });
const ff = (args) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args], { stdio: "inherit" });
const dur = (f) => +execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString();
const S = (f) => path.join(V, "screen", f), A = (f) => path.join(V, "anim", f);

// piece: [file, from, to, speed, captions?]   captions: [[atSecondsInPiece, seconds, text], ...]
// Screen pieces are scaled to 90 % and get a caption band below; anim pieces carry their captions in the picture
// (`baked`: design times in ms, scaled to the recorded length for the .srt).
const scenes = [
  { name: "hook", kind: "anim", pieces: [[A("hook.mp4"), 0, 38.6, 1]], design: 37.5, baked: [
    [300, "Building AI is easy now."], [2800, "Knowing what to build is the hard part."],
    [5600, "Most teams pick AI projects in a workshop, with sticky notes and guesses."],
    [11200, "…and wonder why the impact never shows up."],
    [14600, "The real bottlenecks are already recorded in your Jira tickets."],
    [18600, "The same requests, again and again."], [22800, "AI Opportunity Radar: find, prove and score the work worth automating."],
    [27200, "Triage agents help with one ticket at a time."],
    [31400, "The radar looks across all of them, and shows which work to automate first."], [36000, null]] },
  { name: "portfolio", kind: "screen", pieces: [
    [S("s2.mp4"), 0.0, 4.9, 1, [[0.2, 4.6, "381 tickets read with your permissions, grouped in the background."]]],
    [S("s2.mp4"), 4.9, 11.6, 1, [[0.2, 3.4, "Each bubble is a kind of recurring work."],
      [3.6, 3.1, "Purple crosses team lines. A red ring keeps coming back."]]],
    [S("s2.mp4"), 11.6, 18.7, 1, [[0.2, 6.8, "Commission corrections: Evidence Score 95, every point explained."]]],
    [S("s2.mp4"), 18.7, 25.1, 1, [[0.2, 6.2, "39 tickets across three teams. 4 in 10 reopened."]]],
    [S("s2.mp4"), 25.1, 29.6, 1, [[0.2, 4.3, "Every number links to tickets you can click."]]],
  ] },
  { name: "decide", kind: "screen", pieces: [
    [S("s3.mp4"), 0.0, 8.1, 1.3, [[0.2, 6, "Data alone is not a decision. People score fit and risk."]]],
    [S("s3.mp4"), 8.1, 13.2, 1, [[0.2, 4.8, "Quick win. Approved for pilot, with who and when."]]],
    [S("s3.mp4"), 13.2, 21.3, 1.4, [[0.2, 5.5, "One click creates the pilot brief in Confluence."]]],
    [S("s3.mp4"), 21.3, 34.0, 2],
    [S("s3.mp4"), 34.0, 39.6, 1, [[0.0, 5.5, "Nothing is written to Confluence until you confirm."]]],
    [S("s3.mp4"), 39.6, 43.0, 1, [[0.0, 3.3, "Leadership gets one clean executive summary."]]],
  ] },
  { name: "rovo", kind: "screen", pieces: [
    [S("s4.mp4"), 30.0, 47.1, 3.5, [[0.2, 4.5, "Ask the AI Opportunity Radar agent in Rovo."]]],
    [S("s4.mp4"), 47.1, 57.1, 2],
    [S("s4.mp4"), 57.1, 72.1, 2.5, [[0.2, 5.5, "\"Why do the commission tickets get reopened?\""]]],
    [S("s4.mp4"), 72.1, 87.5, 1, [[0.5, 7, "It answers from the tickets themselves, with ticket keys."],
      [8.0, 7, "Signed amounts don't match, so work goes back to Sales."]]],
    [S("s4.mp4"), 87.5, 94.8, 1.8, [[0.2, 3.8, "\"Create a pilot brief for the commission card.\""]]],
    [S("s4.mp4"), 94.8, 105.5, 1.6, [[0.2, 6.2, "A writing action: it asks before it creates anything."]]],
    [S("s4.mp4"), 105.5, 117.0, 1, [[0.3, 6.5, "The approved idea becomes a pilot plan, baseline attached."]]],
  ] },
  { name: "arch", kind: "anim", pieces: [[A("arch.mp4"), 0, 16.2, 1]], design: 15.5, baked: [
    [200, "Built on Atlassian. It runs entirely on Forge."], [4800, "No external AI servers. Your permissions only."],
    [8600, "Tested on real support tickets: five cards held half of the queue."], [14400, null]] },
  { name: "try", kind: "screen", pieces: [
    [S("s1.mp4"), 0.0, 7.5, 2, [[0.1, 3.6, "On a new site, try it with sample data."]]],
    [S("s1.mp4"), 7.5, 11.5, 1.3],
    [S("s1.mp4"), 11.5, 91.5, 12, [[0.0, 6.5, "381 tickets of a fictional company, in a few clicks."]]],
    [S("s1.mp4"), 91.5, 100.6, 3],
    [S("s1.mp4"), 100.6, 106.0, 1, [[0.2, 5, "Mined, and ready to score."]]],
  ] },
  { name: "close", kind: "anim", pieces: [[A("close.mp4"), 0, 18.5, 1]], design: 16.0, real: 20.4, baked: [
    [300, "Real AI impact doesn't come from building more agents."],
    [3600, "It comes from finding and scoring the right work first."],
    [7000, "ServiceNow has an AI agent advisor. Now Atlassian teams have one too."],
    [10600, "Stop guessing. Build what moves work forward."], [16000, null]] },
];

// ---------------------------------------------------------------- caption PNGs (dark text, sits in the band)
const W = 1920, H = 1080, SW = 1728, SH = 972, SX = (W - SW) / 2, SY = 8, BAND = SY + SH; // band 980..1080
{
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: W, height: 200 } });
  let i = 0;
  for (const s of scenes) for (const p of s.pieces) for (const c of p[4] ?? []) {
    const file = path.join(CAPS, `cap${String(i++).padStart(2, "0")}.png`);
    await page.setContent(`<html><body style="margin:0;background:transparent">
      <div id="c" style="display:inline-block;padding:4px 10px;color:#172B4D;font:600 40px/1.25 'Segoe UI',system-ui,sans-serif;
      white-space:nowrap">${c[2]}</div></body></html>`);
    const box = await page.locator("#c").boundingBox();
    if (box.width > W - 80) throw new Error(`caption too long: ${c[2]}`);
    await page.screenshot({ path: file, omitBackground: true, clip: box });
    c.file = file; c.w = Math.round(box.width); c.h = Math.round(box.height);
  }
  await browser.close();
}

// ---------------------------------------------------------------- parts
const parts = [], srt = [], overlays = [];
let t = 0;
for (const s of scenes) {
  const sceneStart = t;
  for (const [k, p] of s.pieces.entries()) {
    const [file, from, to, speed, caps] = p;
    const out = path.join(PARTS, `${s.name}-${k}.mp4`);
    let vf = `trim=start=${from}:end=${to},setpts=(PTS-STARTPTS)/${speed}`;
    vf += s.kind === "screen" ? `,scale=${SW}:${SH},pad=${W}:${H}:${SX}:${SY}:color=0xF4F5F7` : `,scale=${W}:${H}`;
    vf += ",fps=30,format=yuv420p";
    ff(["-i", file, "-vf", vf, "-an", "-c:v", "libx264", "-crf", "17", "-preset", "medium", out]);
    const d = dur(out);
    for (const c of caps ?? []) {
      const a = t + c[0], b = Math.min(t + c[0] + c[1], t + d);
      overlays.push({ file: c.file, start: a, end: b, x: Math.round((W - c.w) / 2), y: Math.round(BAND + (H - BAND - c.h) / 2) });
      srt.push([a, b, c[2].replace(/"/g, "")]);
    }
    parts.push(out); t += d;
  }
  if (s.baked) {
    const k = (s.real ?? dur(s.pieces[0][0])) / s.design; // recorded length vs designed length
    for (const [j, [ms, text]] of s.baked.entries())
      if (text) srt.push([sceneStart + (ms / 1000) * k + 0.45, Math.min(sceneStart + (s.baked[j + 1][0] / 1000) * k, t), text]);
  }
  console.log(s.name, "ends at", t.toFixed(1));
}

// ---------------------------------------------------------------- concat + caption overlays
const body = path.join(OUT, "body.mp4");
fs.writeFileSync(path.join(PARTS, "list.txt"), parts.map((p) => `file '${p.replace(/\\/g, "/")}'`).join("\n"));
ff(["-f", "concat", "-safe", "0", "-i", path.join(PARTS, "list.txt"), "-c", "copy", body]);

const inputs = ["-i", body];
let fc = "[0:v]null[v0];";
overlays.forEach((o, i) => {
  const d = o.end - o.start;
  inputs.push("-loop", "1", "-t", (d + 0.1).toFixed(2), "-i", o.file);
  fc += `[${i + 1}:v]format=rgba,fade=t=in:st=0:d=0.25:alpha=1,fade=t=out:st=${(d - 0.25).toFixed(2)}:d=0.25:alpha=1,setpts=PTS+${o.start.toFixed(3)}/TB[c${i}];`;
  fc += `[v${i}][c${i}]overlay=x=${o.x}:y=${o.y}:eof_action=pass[v${i + 1}];`;
});
fc = fc.replace(/;$/, "");
const final = path.join(OUT, "ai-opportunity-radar-demo.mp4");
ff([...inputs, "-filter_complex", fc, "-map", `[v${overlays.length}]`, "-c:v", "libx264", "-crf", "18", "-preset", "slow",
  "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-t", t.toFixed(2), final]);

// ---------------------------------------------------------------- srt
const ts = (x) => { const ms = Math.round(x * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`; };
srt.sort((a, b) => a[0] - b[0]);
fs.writeFileSync(path.join(OUT, "ai-opportunity-radar-demo.en.srt"), srt.map(([a, b, x], i) => `${i + 1}\n${ts(a)} --> ${ts(b)}\n${x}\n`).join("\n"));
console.log("wrote", final, dur(final).toFixed(1), "s,", srt.length, "captions");
