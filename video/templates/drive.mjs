// Ad-hoc driver for the connected Chrome (port 9333): node drive.mjs <url|-> <shot.png> [js-to-eval]
import { chromium } from "playwright";
const [url, shot, js] = process.argv.slice(2);
const browser = await chromium.connectOverCDP("http://127.0.0.1:9333");
const ctx = browser.contexts()[0];
const page = ctx.pages()[0];
if (url && url !== "-") await page.goto(url, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(6000);
if (js) { const r = await page.evaluate(js); console.log(JSON.stringify(r)); await page.waitForTimeout(4000); }
console.log("URL", page.url());
if (shot) await page.screenshot({ path: shot });
await browser.close();
