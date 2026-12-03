// Opens Distribution > Edit and prints the form (no changes saved).
const PW = 'C:/Users/panua/projektit/codegeist-2026/video/node_modules/playwright';
const { chromium } = require(PW);
(async () => {
  const b = await chromium.connectOverCDP('http://127.0.0.1:9333');
  const p = b.contexts()[0].pages().find((x) => x.url().includes('/manage/distribution'));
  await p.getByRole('button', { name: 'Edit' }).first().click();
  await p.waitForTimeout(4000);
  const main = await p.locator('main').innerText().catch(() => p.locator('body').innerText());
  console.log(main.slice(0, 3000));
  console.log('INPUTS:', JSON.stringify(await p.locator('input, textarea, select').evaluateAll((xs) => xs.map((x) => ({ n: x.name || x.id, t: x.type, v: x.value, l: x.labels && x.labels[0] ? x.labels[0].innerText : '' })))).slice(0, 2500));
  await b.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
