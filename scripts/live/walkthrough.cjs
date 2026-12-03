// Live walkthrough on one-atlas-qtdv: matrix, open the commission card, score, approve, pilot brief, publish summary.
// Writes only what the UI writes after these clicks (app storage, one Confluence pilot brief + one summary page).
const { open, app } = require('./cdp.cjs');
(async () => {
  const out = process.argv[2] || '.';
  const { browser, page } = await open();
  await page.setViewportSize({ width: 1500, height: 950 });
  const f = await app(page);
  await f.waitForSelector('.opp-svg .bubble', { timeout: 90000 });
  await page.waitForTimeout(1500);
  console.log('cross:', (await f.locator('.cross').innerText()).replace(/\n/g, ' ').slice(0, 700));
  await page.screenshot({ path: out + '/live-03-matrix.png' });
  // Commission card: biggest Evidence Score, three teams.
  const bubbles = f.locator('.bubble.xfn');
  let target = null;
  for (let i = 0; i < (await bubbles.count()); i++) {
    const label = await bubbles.nth(i).getAttribute('aria-label');
    if (/commission/i.test(label ?? '')) target = bubbles.nth(i);
  }
  if (!target) throw new Error('commission bubble not found');
  await target.click();
  await f.waitForSelector('.detail');
  await page.waitForTimeout(800);
  console.log('facts:', (await f.locator('.detail .facts').innerText()).replace(/\n/g, ' | '));
  await page.screenshot({ path: out + '/live-04-card.png' });
  const d = f.locator('.detail');
  if ((await d.getByRole('button', { name: 'Approve for pilot' }).count()) > 0) {
    await d.locator('[aria-label="Strategic fit"] >> text=5').click();
    await page.waitForTimeout(1500);
    await d.locator('[aria-label="Risk"] >> text=3').click();
    await page.waitForTimeout(1500);
    await d.getByRole('button', { name: 'Approve for pilot' }).click();
    await page.waitForTimeout(2500);
  }
  const brief = d.getByRole('button', { name: 'Create pilot brief' });
  if (await brief.count()) {
    await page.waitForTimeout(2000);
    console.log('space:', await d.locator('select').inputValue().catch(() => '?'), await d.locator('select option:checked').innerText().catch(() => '?'));
    await brief.click();
    await page.waitForTimeout(8000);
  }
  console.log('decision:', (await d.locator('.decision').innerText()).replace(/\n/g, ' '));
  console.log('banner:', (await f.locator('.banner').allInnerTexts()).join(' | ').slice(0, 400));
  await d.evaluate((e) => e.scrollTo(0, e.scrollHeight));
  await page.screenshot({ path: out + '/live-05-approved.png' });
  await browser.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
