// Starts "Mine tickets" with the projects of the last run and waits for the cards (the page reads tickets as the user).
const { open, app } = require('./cdp.cjs');
(async () => {
  const { browser, page } = await open();
  await page.setViewportSize({ width: 1500, height: 950 });
  const f = await app(page);
  await f.waitForSelector('.stats', { timeout: 90000 });
  await f.getByRole('button', { name: 'Mine tickets' }).click();
  await f.waitForSelector('.popover .chip', { timeout: 60000 });
  await f.getByRole('button', { name: /Start mining/ }).click();
  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(5000);
    if (!(await f.locator('.banner.progress').count())) break;
  }
  await page.waitForTimeout(3000);
  await page.reload();
  const g = await app(page);
  await g.waitForSelector('.opp-svg .bubble', { timeout: 90000 });
  await page.waitForTimeout(2000);
  console.log((await g.locator('.stats').innerText()).split('\n').join(' '));
  await g.getByRole('tab', { name: /Idea cards/ }).click();
  await page.waitForTimeout(1500);
  console.log((await g.locator('.idea h4').allInnerTexts()).join(' | '));
  await browser.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
