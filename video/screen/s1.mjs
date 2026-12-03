// Scene 1: fresh portfolio → "Try it with sample data" → review → create (all tickets exist, steps skip) → mining →
// Opportunity Matrix. Before recording: Start over (clears cards and decisions in the app only).
import { open, record, overlay, clickL, marker, polish, sleep, wb, APP, sidebarCollapsed } from "./site.mjs";
import fs from "node:fs";
const { browser, page } = await open();
await page.goto(APP);
await sleep(6000);
await sidebarCollapsed(page);
let f = wb(page);
for (let i = 0; i < 30 && !f; i++) { await sleep(1000); f = wb(page); }
await f.waitForSelector(".wb", { timeout: 60000 });
await sleep(3000);
if (await f.locator(".stats").count()) {
  await f.getByRole("button", { name: "Start over…" }).click();
  await f.getByRole("button", { name: "Remove" }).click();
  await sleep(4000);
  await page.reload(); await sleep(6000); f = wb(page);
}
await f.waitForSelector(".sample table", { timeout: 90000 });
await polish(page);
const m = marker();
await record(page, "s1", async () => {
  await overlay(page);
  m.mark("panel"); await sleep(3500);
  await clickL(page, f.getByRole("button", { name: "Review what will be created" }));
  await f.waitForSelector(".confirm", { timeout: 90000 });
  m.mark("review"); await sleep(3000);
  await clickL(page, f.getByRole("button", { name: /Create sample data|Continue/ }));
  m.mark("create");
  for (let i = 0; i < 600; i++) { await sleep(1000); if (!(await f.locator(".sample").count())) break; }
  m.mark("mining");
  for (let i = 0; i < 300; i++) { await sleep(1000); if ((await f.locator(".stats").count()) && !(await f.locator(".banner.progress").count())) break; }
  m.mark("matrix"); await sleep(4000);
});
fs.writeFileSync("s1.marks.json", JSON.stringify(m.marks, null, 1));
await browser.close().catch(() => {});
