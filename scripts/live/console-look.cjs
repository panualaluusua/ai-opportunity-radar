// Reads the developer console tab (read-only): waits, screenshots and prints text + buttons.
const PW = 'C:/Users/panua/projektit/codegeist-2026/video/node_modules/playwright';
const { chromium } = require(PW);
(async () => {
  const b = await chromium.connectOverCDP('http://127.0.0.1:9333');
  const p = b.contexts()[0].pages().find((x) => x.url().includes('developer.atlassian.com/console'));
  await p.waitForTimeout(8000);
  await p.screenshot({ path: process.argv[2], timeout: 60000, animations: 'disabled' }).catch((e) => console.log('shot failed', String(e).slice(0, 80)));
  console.log(p.url());
  console.log((await p.locator('body').innerText()).slice(0, 2500));
  console.log('BUTTONS:', (await p.getByRole('button').allInnerTexts()).filter((t) => t.trim()).slice(0, 40).join(' | '));
  await b.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
