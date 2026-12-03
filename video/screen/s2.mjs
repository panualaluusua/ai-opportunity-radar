// Scene 2: Opportunity Matrix → work bouncing between teams → open the commission card → score factors → friction and
// example tickets. Read-only.
import { open, record, overlay, clickL, marker, polish, sleep, wb, APP, sidebarCollapsed, wheel } from "./site.mjs";
import { moveTo } from "../lib.mjs";
import fs from "node:fs";
const { browser, page } = await open();
await page.goto(APP);
await sleep(6000);
await sidebarCollapsed(page);
let f = wb(page);
for (let i = 0; i < 30 && !f; i++) { await sleep(1000); f = wb(page); }
await f.waitForSelector(".opp-svg .bubble", { timeout: 90000 });
await sleep(2500);
await polish(page);
const m = marker();
const bubble = async () => {
  const b = f.locator(".bubble.xfn");
  for (let i = 0; i < (await b.count()); i++) if (/commission/i.test((await b.nth(i).getAttribute("aria-label")) ?? "")) return b.nth(i).locator("circle").last();
};
await record(page, "s2", async () => {
  await overlay(page);
  m.mark("top"); await sleep(3000);
  await moveTo(page, { x: 640, y: 420 }, 600);
  await wheel(page, 430, { x: 640, y: 420 });
  m.mark("matrix"); await sleep(4500);
  const c = await bubble();
  await c.scrollIntoViewIfNeeded();
  await sleep(800);
  await clickL(page, c, 900);
  await f.waitForSelector(".detail");
  m.mark("card"); await sleep(5500);
  // Scroll the drawer to the friction lines and example tickets.
  const box = await f.locator(".detail").boundingBox();
  await moveTo(page, { x: box.x + box.width / 2, y: box.y + box.height / 2 }, 500);
  for (let i = 0; i < 14; i++) { await page.mouse.wheel(0, 40); await sleep(60); }
  m.mark("friction"); await sleep(5500);
  for (let i = 0; i < 14; i++) { await page.mouse.wheel(0, 40); await sleep(60); }
  m.mark("examples"); await sleep(4500);
});
fs.writeFileSync("s2.marks.json", JSON.stringify(m.marks, null, 1));
await browser.close().catch(() => {});
