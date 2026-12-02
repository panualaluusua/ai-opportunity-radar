// Renders the architecture SVGs to PNG for the Devpost gallery: docs/gallery/*.png (2x). Usage (from video/): node edit/gallery.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const src = path.join(root, "arkkitehtuuri/kuvat"), out = path.join(root, "docs/gallery");
fs.mkdirSync(out, { recursive: true });
const files = ["atlassian-overview.svg", "dynamic-write-path.svg", "path-workbench.svg", "path-mcp.svg", "c2-fifteen-days.svg", "data-model.svg"];
const browser = await chromium.launch({ channel: "chrome" });
for (const f of files) {
  const svg = fs.readFileSync(path.join(src, f), "utf8");
  const [, w, h] = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
  const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2 });
  await page.goto(pathToFileURL(path.join(src, f)).href);
  await page.screenshot({ path: path.join(out, f.replace(".svg", ".png")) });
  await page.close();
  console.log("wrote", f.replace(".svg", ".png"), w, "x", h);
}
await browser.close();
