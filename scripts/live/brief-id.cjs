const PW = 'C:/Users/panua/projektit/codegeist-2026/video/node_modules/playwright';
const { chromium } = require(PW);
(async () => {
  const b = await chromium.connectOverCDP('http://127.0.0.1:9333');
  const p = b.contexts()[0].pages().find((x) => x.url().includes('/jira/apps/3752bdf8'));
  const f = p.frames().find((x) => /atlassian-dev\.net\/3752bdf8/.test(x.url()));
  console.log(await f.locator('.decision a').getAttribute('href'));
  await b.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
