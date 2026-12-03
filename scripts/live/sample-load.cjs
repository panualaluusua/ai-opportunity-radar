// Loads the sample set through the app UI, but only when every target project is new (will be created).
// Then waits for the automatic mining run and prints the summary. Usage: node sample-load.cjs <out dir>
const { open, app } = require('./cdp.cjs');
(async () => {
  const out = process.argv[2] || '.';
  const { browser, page } = await open();
  const f = await app(page);
  await f.waitForSelector('.sample table, .stats', { timeout: 90000 });
  if (!(await f.locator('.sample').count())) await f.getByRole('button', { name: 'Sample data…' }).click();
  await f.waitForSelector('.sample table', { timeout: 90000 });
  const hadCards = (await f.locator('.stats').count()) > 0;
  const tags = await f.locator('.sample td .tag').allInnerTexts();
  console.log('targets', tags.join(', '));
  const keys = await f.locator('.sample td input').evaluateAll((xs) => xs.map((x) => x.value));
  console.log('keys', keys.join(', '));
  // Existing projects are allowed only when they are the radar's own BW* sample projects.
  if (tags.some((t, i) => t !== 'will be created' && !/^BW/.test(keys[i] ?? ''))) throw new Error('A non-sample project would be written to; refusing.');
  await f.getByRole('button', { name: 'Review what will be created' }).click();
  await f.waitForSelector('.confirm', { timeout: 90000 });
  const confirm = await f.locator('.confirm').innerText();
  console.log(confirm.slice(0, 600));
  // Only write into empty projects (a full plan): anything else means someone else's tickets are there.
  // Resuming a partial load into our own BW* projects is fine (steps skip what exists); other projects are not.
  if (!/ 381 tickets/.test(confirm) && !keys.every((k) => /^BW/.test(k))) throw new Error('The projects are not empty; stopping before writing.');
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
    const busy = await f.locator('.banner.progress').count();
    if (await f.locator('.stats').count() && !busy && (!hadCards || i > 2)) break;
    const st = await f.locator('.banner').allInnerTexts();
    console.log('mining', st.join(' | ').slice(0, 200));
  }
  await page.waitForTimeout(2000);
  console.log((await f.locator('.stats').innerText().catch(() => 'no stats')).replace(/\n/g, ' '));
  await page.screenshot({ path: out + '/live-02-matrix.png' });
  await browser.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
