// Records act1.html to act1-draft.mp4 (1920x1080). Uses ../lib.mjs (copied from the Neo4j video pipeline).
// Usage (from this folder): node record.mjs
import path from "node:path";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { pathToFileURL, fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const libPath = path.resolve(here, "../lib.mjs");
const { serve, launch, startRecording, sleep } = await import(pathToFileURL(libPath).href);

const srv = await serve(here, 8766);
const { browser, page } = await launch();
await page.emulateMedia({ colorScheme: "light" });
await page.goto("http://127.0.0.1:8766/act1.html");
await page.waitForTimeout(800);
const frames = path.join(here, "frames");
const rec = await startRecording(page, frames);
await page.evaluate(() => window.start());
const dur = await page.evaluate(() => window.DURATION);
await (sleep ? sleep(dur + 600) : page.waitForTimeout(dur + 600));
const info = await rec.stop();
await browser.close(); srv.close();
console.log("frames", info);

const out = path.join(here, "act1-draft.mp4");
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", path.join(frames, "list.txt"),
  "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-crf", "18", "-movflags", "+faststart", out], { cwd: frames, stdio: "inherit" });
console.log("wrote", out, fs.statSync(out).size);
