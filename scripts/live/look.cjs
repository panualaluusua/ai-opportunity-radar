// Usage: node look.cjs <screenshot.png>  – opens the app page, waits for it and saves a screenshot + the iframe text.
const { open, app } = require('./cdp.cjs');
(async () => {
  const { browser, page } = await open();
  console.log('url', page.url());
  const f = await app(page);
  await f.waitForSelector('.wb', { timeout: 60000 });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: process.argv[2] || 'look.png' });
  console.log((await f.locator('body').innerText()).slice(0, 1500));
  await browser.close(); // disconnects only; Chrome keeps running
})().catch((e) => { console.error(String(e)); process.exit(1); });
