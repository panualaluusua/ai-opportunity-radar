// W7 edit: cuts the clips, adds the Act 2 captions and the strip overlay, writes out/fifteen-days-demo.mp4 + .en.srt.
// Usage (from video/): node edit/build.mjs        Needs ffmpeg on PATH and the clips from W1–W6.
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

// ---------------------------------------------------------------- timeline
// piece: [file, from, to, speed, captions?]  captions: [[atSecondsInPiece, seconds, text], ...]
// kind: "anim" (captions already in the picture) | "screen" (gets caption panels + strip overlay) | "term" (framed terminal)
const A2 = (f) => path.join(V, "act2", f);
const scenes = [
  { name: "act1", kind: "anim", pieces: [[path.join(V, "act1/act1-draft.mp4"), 0, 34.5, 1]],
    baked: [[0.3, "Monday, 8:02."], [3.6, "The US drug regulator (FDA) found problems at their medicine plant."],
      [6.2, "Two problems. Fifteen working days to prove they are fixed."], [9.8, "Day 1 of 15."],
      [12.2, "Today, most of those days go to searching for proof."], [18.2, "What's left to write the answer: a few rushed days."],
      [21.2, "Answer late or weak, and it can escalate."], [27.6, "The proof exists. It is scattered across Confluence and Jira."], [31.0, null]] },
  { name: "2.1", kind: "screen", pieces: [
    [A2("2.1.mp4"), 0.1, 15.4, 2, [[0.4, 5.5, "Maya asks the Fifteen Days agent in Rovo, Atlassian's AI."]]],
    [A2("2.1.mp4"), 15.4, 22.9, 1.5],
    [A2("2.1.mp4"), 22.9, 24.0, 1],
    [A2("2.1.mp4"), 32.4, 41.0, 1, [[1.0, 5, "Two problems, and the exact due date."]]],
  ] },
  { name: "2.2", kind: "screen", pieces: [
    [A2("2.2.mp4"), 0.0, 7.2, 1.5, [[0.3, 4.6, "Rules change. Which version applied on the day of the problem?"]]],
    [A2("2.2.mp4"), 15.6, 21.2, 1, [[0.4, 4.8, "Not today's procedure. The one in force back then."]]],
    [A2("2.2.mp4"), 21.2, 25.6, 1.5],
    [A2("2.2.mp4"), 33.4, 39.6, 1, [[0.5, 5, "No answer? It says so. It never guesses."]]],
    [A2("2.2.mp4"), 39.6, 42.4, 1],
    [A2("2.2.mp4"), 48.6, 54.2, 1, [[0.3, 5, "Linked to the exact page version."]]],
  ] },
  { name: "2.3", kind: "screen", pieces: [
    [A2("2.3.mp4"), 0.0, 9.0, 1, [[0.3, 4.8, "All the proof for each problem, in one place."]]],
    [A2("2.3.mp4"), 9.0, 14.4, 3],
    [A2("2.3.mp4"), 14.4, 35.0, 1.3, [[1.0, 5, "Every row links to its source in Confluence or Jira."],
      [7.0, 5.5, "What happened before the inspection, and what was fixed after."]]],
  ] },
  { name: "2.4", kind: "screen", pieces: [
    [A2("2.4.mp4"), 0.0, 3.3, 1, [[0.2, 4.8, "A first draft, in the structure the FDA asks for."]]],
    [A2("2.4.mp4"), 3.3, 16.2, 2.5],
    [A2("2.4.mp4"), 16.2, 28.4, 1.2, [[2.0, 5.5, "Why it happened is Maya's to write. The app won't invent it."]]],
    [A2("2.4.mp4"), 28.4, 34.0, 1, [[0.3, 4.8, "Nothing is approved while a gap is open."]]],
    [A2("2.4.mp4"), 36.4, 66.7, 3],
    [A2("2.4.mp4"), 66.7, 72.6, 1, [[0.6, 5, "Approved, with who, when and which sources."]]],
  ] },
  { name: "2.5", kind: "screen", pieces: [
    [A2("2.5.mp4"), 1.3, 9.4, 1, [[0.5, 5.5, "Each promise to the FDA becomes a Jira task, with a due date."]]],
    [A2("2.5.mp4"), 36.0, 40.6, 1],
    [A2("2.5.mp4"), 40.6, 44.8, 2],
    [A2("2.5.mp4"), 44.8, 49.3, 1, [[0.3, 4, "Only after a person approves."]]],
    [A2("2.5b.mp4"), 0.0, 8.0, 1],
  ] },
  { name: "2.6", kind: "term", pieces: [
    [A2("2.6-raw.mp4"), 1.5, 8.0, 1.6, [[0.3, 5.5, "The same tools work from other AI agents, through Atlassian's MCP server."]]],
    [A2("2.6-raw.mp4"), 8.0, 16.0, 2],
    [A2("2.6-raw.mp4"), 16.0, 26.0, 1, [[1.0, 5, "Same permissions. Same data. Still on Atlassian."]]],
  ] },
  { name: "2.7", kind: "screen", pieces: [
    [A2("2.7.mp4"), 0.0, 9.3, 2, [[0.2, 6, "No data yet? Load a sample case to try it yourself."]]],
    [A2("2.7.mp4"), 9.3, 21.8, 1.5],
  ] },
  { name: "2.8", kind: "anim", pieces: [[path.join(V, "arch/arch-draft.mp4"), 0, 25.6, 1]],
    baked: [[0.2, "One Forge app. Three ways in."], [6.8, "It reads only what the user may see, and writes only after approval."],
      [12.4, "Everything runs on Atlassian."], [17.0, "Nothing is written until a person approves, and every write is logged."], [25.4, null]] },
  { name: "act3", kind: "anim", pieces: [[path.join(V, "act3/act3-draft.mp4"), 0, 25.4, 1]],
    baked: [[0.9, "Day 3. The answer is drafted, every claim sourced."], [7.4, "A person signs. Every step is on record."],
      [13.4, "Spend the fifteen days on the fix, not the search."], [18.0, null]] },
];

// ---------------------------------------------------------------- caption PNGs (white rounded panel, §5)
const capList = [];
{
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 1920, height: 300 } });
  let i = 0;
  for (const s of scenes) for (const p of s.pieces) for (const c of p[4] ?? []) {
    const file = path.join(CAPS, `cap${String(i++).padStart(2, "0")}.png`);
    await page.setContent(`<html><body style="margin:0;background:transparent;display:flex;justify-content:center;align-items:flex-start">
      <div id="c" style="margin:20px;padding:16px 34px;border-radius:16px;background:rgba(255,255,255,.96);color:#172B4D;
      font:600 40px/1.3 'Segoe UI',system-ui,sans-serif;box-shadow:0 6px 24px rgba(9,30,66,.25),0 0 1px rgba(9,30,66,.4);
      max-width:1500px;text-align:center">${c[2]}</div></body></html>`);
    const box = await page.locator("#c").boundingBox();
    await page.screenshot({ path: file, omitBackground: true, clip: { x: box.x - 20, y: box.y - 20, width: box.width + 40, height: box.height + 40 } });
    c.file = file; c.w = Math.round(box.width + 40); c.h = Math.round(box.height + 40);
  }
  await browser.close();
}

// ---------------------------------------------------------------- parts
const parts = [];
let t = 0;
const srt = [];
const overlays = []; // {file, start, end, x, y}
const DAY = { "2.1": 1, "2.2": 1, "2.3": 2, "2.4": 3, "2.5": 3 }; // the strip follows Maya's week; 2.6+ are not part of it
const strips = []; // {day, from, to}
for (const s of scenes) {
  const sceneStart = t;
  for (const [k, p] of s.pieces.entries()) {
    const [file, from, to, speed, caps] = p;
    const out = path.join(PARTS, `${s.name}-${k}.mp4`);
    let vf = `trim=start=${from}:end=${to},setpts=(PTS-STARTPTS)/${speed}`;
    if (s.kind === "term") vf += ",scale=-2:880,pad=1920:1080:(ow-iw)/2:56:color=0xF4F5F7";
    else vf += ",scale=1920:1080";
    vf += ",fps=30,format=yuv420p";
    ff(["-i", file, "-vf", vf, "-an", "-c:v", "libx264", "-crf", "17", "-preset", "medium", out]);
    const d = dur(out);
    for (const c of caps ?? []) {
      const a = t + c[0], b = Math.min(t + c[0] + c[1], t + d + 3);
      overlays.push({ file: c.file, start: a, end: b, x: Math.round((1920 - c.w) / 2), y: 1080 - 64 - c.h });
      srt.push([a, b, c[2]]);
    }
    parts.push(out); t += d;
  }
  if (s.baked) for (const [j, [at, text]] of s.baked.entries()) if (text) srt.push([sceneStart + at, sceneStart + s.baked[j + 1][0] - 0.2, text]);
  const day = DAY[s.name];
  if (day) { const last = strips.at(-1); if (last && last.day === day) last.to = t; else strips.push({ day, from: sceneStart, to: t }); }
}
console.log("body length", t.toFixed(1), "s");

// ---------------------------------------------------------------- concat + overlays
const body = path.join(OUT, "body.mp4");
fs.writeFileSync(path.join(PARTS, "list.txt"), parts.map((p) => `file '${p.replace(/\\/g, "/")}'`).join("\n"));
ff(["-f", "concat", "-safe", "0", "-i", path.join(PARTS, "list.txt"), "-c", "copy", body]);

const inputs = ["-i", body];
let fc = "", last = "0:v";
strips.forEach((st, k) => {
  inputs.push("-loop", "1", "-t", (st.to - st.from).toFixed(2), "-i", path.join(V, `overlay/strip-day${st.day}.png`));
  const d = st.to - st.from;
  fc += `[${k + 1}:v]scale=640:-1,format=rgba,fade=t=in:st=0:d=0.5:alpha=1,fade=t=out:st=${(d - 0.5).toFixed(2)}:d=0.5:alpha=1,setpts=PTS+${st.from.toFixed(3)}/TB[s${k}];`;
  fc += `[${last}][s${k}]overlay=x=6:y=0:eof_action=pass[t${k}];`;
  last = `t${k}`;
});
fc += `[${last}]null[v0];`;
const capBase = strips.length + 1;
overlays.forEach((o, i) => {
  inputs.push("-loop", "1", "-t", (o.end - o.start + 0.1).toFixed(2), "-i", o.file);
  const d = o.end - o.start;
  fc += `[${i + capBase}:v]format=rgba,fade=t=in:st=0:d=0.3:alpha=1,fade=t=out:st=${(d - 0.3).toFixed(2)}:d=0.3:alpha=1,setpts=PTS+${o.start.toFixed(3)}/TB[c${i}];`;
  fc += `[v${i}][c${i}]overlay=x=${o.x}:y=${o.y}:eof_action=pass[v${i + 1}];`;
});
fc = fc.replace(/;$/, "");
const final = path.join(OUT, "fifteen-days-demo.mp4");
ff([...inputs, "-filter_complex", fc, "-map", `[v${overlays.length}]`, "-c:v", "libx264", "-crf", "18", "-preset", "slow",
  "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-t", t.toFixed(2), final]);

// ---------------------------------------------------------------- srt
const ts = (x) => { const ms = Math.round(x * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`; };
srt.sort((a, b) => a[0] - b[0]);
fs.writeFileSync(path.join(OUT, "fifteen-days-demo.en.srt"), srt.map(([a, b, x], i) => `${i + 1}\n${ts(a)} --> ${ts(b)}\n${x}\n`).join("\n"));
console.log("wrote", final, dur(final).toFixed(1), "s,", srt.length, "captions");
