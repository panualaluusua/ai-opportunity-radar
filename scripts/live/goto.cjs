// Usage: node goto.cjs <url> <png> – opens url in the radar tab, screenshots, prints visible text.
const PW = 'C:/Users/panua/projektit/codegeist-2026/video/node_modules/playwright';
const { chromium } = require(PW);
(async () => {
  const b = await chromium.connectOverCDP('http://127.0.0.1:9333');
  const ctx = b.contexts()[0];
  const p = ctx.pages().find((x) => x.url().includes('one-atlas-qtdv')) ?? (await ctx.newPage());
  await p.goto(process.argv[2], { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(6000);
  await p.screenshot({ path: process.argv[3] });
  console.log(p.url());
  console.log((await p.locator('body').innerText()).slice(0, 1500));
  await b.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
