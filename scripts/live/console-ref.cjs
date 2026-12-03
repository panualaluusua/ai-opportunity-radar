// Read-only: shows Fifteen Days' distribution details (to reuse the same pattern).
const PW = 'C:/Users/panua/projektit/codegeist-2026/video/node_modules/playwright';
const { chromium } = require(PW);
(async () => {
  const b = await chromium.connectOverCDP('http://127.0.0.1:9333');
  const ctx = b.contexts()[0];
  const p = await ctx.newPage();
  await p.goto('https://developer.atlassian.com/console/myapps/dec5a243-012a-499f-8927-5daf5d68cae8/manage/distribution');
  await p.waitForTimeout(12000);
  const t = await p.locator('body').innerText();
  const i = t.indexOf('Distribution status');
  console.log(t.slice(i, i + 1500));
  await p.close();
  await b.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
