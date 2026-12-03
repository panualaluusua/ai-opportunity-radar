// Screenshot of the current app tab without reloading. Usage: node shot.cjs <png>
const PW = 'C:/Users/panua/projektit/codegeist-2026/video/node_modules/playwright';
const { chromium } = require(PW);
(async () => {
  const b = await chromium.connectOverCDP('http://127.0.0.1:9333');
  const p = b.contexts()[0].pages().find((x) => x.url().includes('/jira/apps/3752bdf8'));
  await p.screenshot({ path: process.argv[2] });
  for (const f of p.frames()) if (/3752bdf8/.test(f.url())) console.log((await f.locator('body').innerText()).slice(0, 800));
  console.log((await p.locator('body').innerText()).slice(0, 600));
  await b.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
