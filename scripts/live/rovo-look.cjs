const PW = 'C:/Users/panua/projektit/codegeist-2026/video/node_modules/playwright';
const { chromium } = require(PW);
(async () => {
  const b = await chromium.connectOverCDP('http://127.0.0.1:9333');
  const p = b.contexts()[0].pages().find((x) => x.url().includes('one-atlas-qtdv'));
  await p.screenshot({ path: process.argv[2] });
  const ids = await p.locator('[data-testid]').evaluateAll((xs) => xs.map((x) => x.getAttribute('data-testid')).filter((t) => /rovo|agent|chat/i.test(t)).slice(0, 40));
  console.log(ids.join('\n'));
  await b.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
