// Opens the sample-data panel and prints which keys exist (read-only: stops before "Create sample data").
const { open, app } = require('./cdp.cjs');
(async () => {
  const { browser, page } = await open();
  const f = await app(page);
  await f.waitForSelector('.sample table, .sample .banner.error', { timeout: 90000 });
  console.log((await f.locator('.sample').innerText()).slice(0, 2000));
  await page.screenshot({ path: process.argv[2] || 'plan.png' });
  await browser.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
