// Loads the sample set through the app UI, but only when every target project is new (will be created).
// Then waits for the automatic mining run and prints the summary. Usage: node sample-load.cjs <out dir>
const { open, app } = require('./cdp.cjs');
(async () => {
  const out = process.argv[2] || '.';
  const { browser, page } = await open();
  const f = await app(page);
  await f.waitForSelector('.sample table', { timeout: 90000 });
  const tags = await f.locator('.sample td .tag').allInnerTexts();
  console.log('targets', tags.join(', '));
  if (tags.some((t) => t !== 'will be created')) throw new Error('A target project already exists; refusing to write into it.');
  await f.getByRole('button', { name: 'Review what will be created' }).click();
  await f.waitForSelector('.confirm', { timeout: 90000 });
  console.log((await f.locator('.confirm').innerText()).slice(0, 600));
  await page.screenshot({ path: out + '/live-01-review.png' });
  await f.getByRole('button', { name: /Create sample data|Continue/ }).click();
  const t0 = Date.now();
  for (;;) {
    await page.waitForTimeout(5000);
    const err = await f.locator('.sample .banner.error').count();
    if (err) throw new Error('Sample step failed: ' + (await f.locator('.sample .banner.error').innerText()));
    if (!(await f.locator('.sample').count())) break;
    const prog = await f.locator('.confirm .small.muted').first().innerText().catch(() => '');
    console.log(Math.round((Date.now() - t0) / 1000) + 's', prog);
    if (Date.now() - t0 > 40 * 60 * 1000) throw new Error('Sample load took over 40 minutes');
  }
  console.log('sample loaded in', Math.round((Date.now() - t0) / 1000), 's');
  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(5000);
    if (await f.locator('.stats').count()) break;
    const st = await f.locator('.banner').allInnerTexts();
    console.log('mining', st.join(' | ').slice(0, 200));
  }
  await page.waitForTimeout(2000);
  console.log((await f.locator('.stats').innerText().catch(() => 'no stats')).replace(/\n/g, ' '));
  await page.screenshot({ path: out + '/live-02-matrix.png' });
  await browser.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
