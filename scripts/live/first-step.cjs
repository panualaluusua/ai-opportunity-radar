// Clicks Review and Create once, waits 25 s and reports the panel text (to see the first step's outcome).
const { open, app } = require('./cdp.cjs');
(async () => {
  const { browser, page } = await open();
  const f = await app(page);
  await f.waitForSelector('.sample table', { timeout: 90000 });
  const tags = await f.locator('.sample td .tag').allInnerTexts();
  if (tags.some((t) => t !== 'will be created')) throw new Error('A target project already exists');
  await f.getByRole('button', { name: 'Review what will be created' }).click();
  await f.waitForSelector('.confirm', { timeout: 90000 });
  await f.getByRole('button', { name: /Create sample data|Continue/ }).click();
  await page.waitForTimeout(25000);
  console.log((await f.locator('.sample').innerText()).slice(-500));
  await browser.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
