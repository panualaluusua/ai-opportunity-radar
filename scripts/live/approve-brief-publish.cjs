// Judge path end: open the commission bubble, score 5/3, approve, create the pilot brief in AIRADAR and publish the
// executive summary there. Uses RADAR_APP_URL for the site.
const { open, app } = require('./cdp.cjs');
(async () => {
  const out = process.argv[2] || '.';
  const { browser, page } = await open();
  await page.setViewportSize({ width: 1500, height: 950 });
  const f = await app(page);
  await f.waitForSelector('.opp-svg .bubble', { timeout: 90000 });
  await page.screenshot({ path: out + '/free-01-matrix.png' });
  const bubbles = f.locator('.bubble.xfn');
  for (let i = 0; i < (await bubbles.count()); i++) if (/commission/i.test((await bubbles.nth(i).getAttribute('aria-label')) ?? '')) await bubbles.nth(i).click();
  const d = f.locator('.detail');
  await d.waitFor();
  console.log('facts:', (await d.locator('.facts').innerText()).split('\n').join(' | ').slice(0, 500));
  if (await d.getByRole('button', { name: 'Approve for pilot' }).count()) {
    await d.locator('[aria-label="Strategic fit"] >> text=5').click();
    await page.waitForTimeout(2000);
    await d.locator('[aria-label="Risk"] >> text=3').click();
    await page.waitForTimeout(2000);
    await d.getByRole('button', { name: 'Approve for pilot' }).click();
    await page.waitForTimeout(3000);
  }
  const sel = d.locator('select[aria-label="Confluence space for the pilot brief"]');
  await page.waitForTimeout(3000);
  if (await sel.count()) {
    await sel.selectOption(await sel.locator('option', { hasText: '(AIRADAR)' }).getAttribute('value'));
    await d.getByRole('button', { name: 'Create pilot brief' }).click();
    await page.waitForTimeout(9000);
  }
  console.log('decision:', (await d.locator('.decision').innerText()).split('\n').join(' '));
  await page.screenshot({ path: out + '/free-02-approved.png' });
  await d.getByRole('button', { name: 'Close card' }).click();
  await f.getByRole('tab', { name: /Publish executive summary/ }).click();
  await page.waitForTimeout(4000);
  const ps = f.locator('section.card select');
  await ps.selectOption(await ps.locator('option', { hasText: '(AIRADAR)' }).getAttribute('value'));
  await f.getByRole('button', { name: 'Publish…' }).click();
  await f.locator('.confirm').getByRole('button', { name: 'Publish' }).click();
  await page.waitForTimeout(9000);
  console.log('banners:', (await f.locator('.banner').allInnerTexts()).join(' | ').slice(0, 400));
  await page.screenshot({ path: out + '/free-03-published.png' });
  await browser.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
