// Scene 3: people decide: score fit 5 and risk 2, approve for pilot, create the pilot brief in AIRADAR, publish the
// executive summary after the "Write to Confluence as you?" confirmation. Writes two Confluence pages (approved card only).
import { open, record, overlay, clickL, marker, polish, sleep, wb, APP, sidebarCollapsed, wheel } from "./site.mjs";
import { moveTo } from "../lib.mjs";
import fs from "node:fs";
const log = (x) => console.log(new Date().toISOString().slice(11, 19), x);
setTimeout(() => { log("TIMEOUT"); process.exit(2); }, 420000);
const { browser, page } = await open();
page.setDefaultTimeout(30000);
log("open");
await page.goto(APP);
await sleep(6000);
await sidebarCollapsed(page);
let f = wb(page);
for (let i = 0; i < 30 && !f; i++) { await sleep(1000); f = wb(page); }
await f.waitForSelector(".opp-svg .bubble", { timeout: 90000 });
log("matrix");
await sleep(2000);
await polish(page);
await page.mouse.move(640, 420);
await wheel(page, 430, { x: 640, y: 420 });
const b = f.locator(".bubble.xfn");
for (let i = 0; i < (await b.count()); i++) if (/commission/i.test((await b.nth(i).getAttribute("aria-label")) ?? "")) await b.nth(i).locator("circle").last().click();
await f.waitForSelector(".detail");
log("detail");
await sleep(1500);
await f.locator(".detail").evaluate((e) => { const h = [...e.querySelectorAll("h3")].find((x) => /People/.test(x.textContent)); e.scrollTo(0, h.offsetTop - 20); });
await sleep(800);
const d = f.locator(".detail");
log("record");
const m = marker();
await record(page, "s3", async () => {
  await overlay(page);
  m.mark("assessment"); await sleep(2000);
  await clickL(page, d.locator('[aria-label="Strategic fit"] >> text=5'));
  await sleep(1800);
  await clickL(page, d.locator('[aria-label="Risk"] >> text=2'));
  await sleep(2200);
  m.mark("scored"); await sleep(1500);
  await clickL(page, d.getByRole("button", { name: "Approve for pilot" }));
  await sleep(2500);
  m.mark("approved"); await sleep(2000);
  const sel = d.locator('select[aria-label="Confluence space for the pilot brief"]');
  await sel.scrollIntoViewIfNeeded();
  await clickL(page, sel, 500);
  await sel.selectOption(await sel.locator("option", { hasText: "(AIRADAR)" }).getAttribute("value"));
  await page.keyboard.press("Escape").catch(() => {});
  await sleep(1200);
  await clickL(page, d.getByRole("button", { name: "Create pilot brief" }));
  for (let i = 0; i < 30; i++) { await sleep(1000); if (await d.locator(".decision a").count()) break; }
  m.mark("brief"); await sleep(3500);
  await clickL(page, d.getByRole("button", { name: "Close card" }), 500);
  await sleep(800);
  await clickL(page, f.getByRole("tab", { name: /Publish executive summary/ }));
  await sleep(2500);
  const ps = f.locator("section.card select");
  await clickL(page, ps, 500);
  await ps.selectOption(await ps.locator("option", { hasText: "(AIRADAR)" }).getAttribute("value"));
  await page.keyboard.press("Escape").catch(() => {});
  await sleep(1000);
  await clickL(page, f.getByRole("button", { name: "Publish…" }));
  await sleep(800);
  m.mark("confirm"); await sleep(3500);
  await clickL(page, f.locator(".confirm").getByRole("button", { name: "Publish" }));
  for (let i = 0; i < 30; i++) { await sleep(1000); if (await f.locator(".banner.ok").count()) break; }
  m.mark("published"); await sleep(3500);
});
fs.writeFileSync("s3.marks.json", JSON.stringify(m.marks, null, 1));
await browser.close().catch(() => {});
