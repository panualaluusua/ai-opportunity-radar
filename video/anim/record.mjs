// Records an animation page to <name>.mp4 (1920x1080). Usage (from video/anim): node record.mjs hook
import path from "node:path";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { serve, launch, startRecording, sleep } from "../lib.mjs";
const here = path.dirname(fileURLToPath(import.meta.url));
const name = process.argv[2];
const srv = await serve(here, 8767);
const { browser, page } = await launch();
await page.emulateMedia({ colorScheme: "light" });
await page.goto(`http://127.0.0.1:8767/${name}.html`);
await page.waitForTimeout(800);
const frames = path.join(here, "frames", name);
const rec = await startRecording(page, frames);
await page.evaluate(() => window.start());
const dur = await page.evaluate(() => window.DURATION);
await sleep(dur + 500);
console.log(name, await rec.stop());
await browser.close(); srv.close();
const out = path.join(here, `${name}.mp4`);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", path.join(frames, "list.txt"),
  "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-crf", "18", "-movflags", "+faststart", out], { cwd: frames, stdio: "inherit" });
console.log("wrote", out, fs.statSync(out).size);
