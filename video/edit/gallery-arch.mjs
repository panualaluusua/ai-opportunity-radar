// Renders architecture SVGs as 3:2 PNGs (1920x1280, white, centred) for the Devpost gallery: docs/gallery/08–11.
// Usage (from video/): node edit/gallery-arch.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const src = path.join(root, "arkkitehtuuri/kuvat"), out = path.join(root, "docs/gallery");
const files = [
  ["atlassian-overview.svg", "08-architecture-overview.png"],
  ["path-portfolio.svg", "09-path-portfolio.png"],
  ["path-rovo.svg", "10-path-rovo.png"],
  ["dynamic-write-path.svg", "11-write-path.png"],
];
const W = 1920, H = 1280, PAD = 40;
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: W, height: H } });
for (const [f, name] of files) {
  const svg = fs.readFileSync(path.join(src, f), "utf8");
  await page.setContent(`<html><body style="margin:0;width:${W}px;height:${H}px;background:#fff;display:flex;align-items:center;justify-content:center">
    <div style="width:${W - 2 * PAD}px;height:${H - 2 * PAD}px;display:flex;align-items:center;justify-content:center">${svg}</div></body></html>`);
  await page.evaluate(() => { const s = document.querySelector("svg"); s.removeAttribute("width"); s.removeAttribute("height");
    Object.assign(s.style, { maxWidth: "100%", maxHeight: "100%", width: "100%", height: "100%" }); });
  await page.screenshot({ path: path.join(out, name) });
  console.log("wrote", name);
}
await browser.close();
