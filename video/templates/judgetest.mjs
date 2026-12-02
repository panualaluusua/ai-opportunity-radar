// Install-link test on a judge-like site (production install). Step-by-step; not a recording.
// Usage: node judgetest.mjs <step> [args]   steps: open | setup | review <spaceValue> <projectValue> | confirm | text
import { chromium } from "playwright";
const SITE = "https://panualaluusua.atlassian.net";
const WB = `${SITE}/wiki/apps/dec5a243-012a-499f-8927-5daf5d68cae8/f2d2944b-2f68-436a-bf13-9a8e3d4b9552/workbench`;
const OUT = process.env.SHOT_DIR || ".";
const [step, a1, a2] = process.argv.slice(2);
const browser = await chromium.connectOverCDP("http://127.0.0.1:9333");
const page = browser.contexts()[0].pages()[0];
await page.setViewportSize({ width: 1400, height: 950 }).catch(() => {});
const frame = () => page.frames().find((f) => f !== page.mainFrame() && /atlassian-dev|forge/.test(f.url()));
const sleep = (ms) => page.waitForTimeout(ms);
async function idle(t = 180000) { const t0 = Date.now(); await sleep(800);
  while (Date.now() - t0 < t) { const busy = await frame()?.evaluate(() => !!document.querySelector('.banner.info[role="status"]')).catch(() => false); if (!busy) return; await sleep(500); } }
async function text() { const f = frame(); return f ? (await f.evaluate(() => document.body.innerText)).slice(0, 4000) : "(no app frame)"; }

if (step === "open") { await page.goto(WB); await sleep(9000); }
if (step === "setup") { await frame().getByRole("button", { name: "Set up sample data" }).click(); await sleep(3000);
  const opts = await frame().locator("select").evaluateAll((ss) => ss.map((s) => [...s.options].map((o) => `${o.value}=${o.text}`)));
  console.log("SELECT OPTIONS", JSON.stringify(opts)); }
if (step === "review") { const s = frame().locator("select"); await s.nth(0).selectOption(a1); await s.nth(1).selectOption(a2);
  await frame().getByRole("button", { name: "Review" }).click(); await idle(); await sleep(1500); }
if (step === "confirm") { const b = frame().getByRole("button", { name: /^(Create|Load|Confirm)/ }).first(); console.log("CLICK", await b.innerText());
  await b.click(); await idle(300000); await sleep(3000); }
if (step === "click") { await frame().getByRole("button", { name: a1 }).first().click(); await idle(300000); await sleep(3000); }
console.log("URL", page.url());
console.log("---TEXT---\n" + await text());
await page.screenshot({ path: `${OUT}/jt-${step}.png` });
await browser.close();
