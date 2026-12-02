// Screenshots of the mock preview (npm run preview:mock must be running). Run from codegeist-2026/video:
//   node ../../ai-opportunity-radar/scripts/screenshots.cjs "$PWD/node_modules/playwright" <out dir>
const { chromium } = require(process.argv[2]);
(async () => {
  const out = process.argv[3];
  const b = await chromium.launch({ channel: 'chrome' });
  const p = await b.newPage({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2 });
  await p.goto('http://localhost:5199/?demo=1');
  await p.waitForSelector('.opp-svg .bubble');
  await p.screenshot({ path: out + '/01-opportunity-matrix.png', fullPage: true });
  // Open the biggest cross-functional card (three teams).
  await p.locator('.bubble.xfn').first().click();
  await p.waitForSelector('.detail');
  await p.screenshot({ path: out + '/02-matrix-card-detail.png' });
  await p.locator('[aria-label="Strategic fit"] >> text=5').click();
  await p.waitForTimeout(400);
  await p.locator('[aria-label="Risk"] >> text=2').click();
  await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Approve for pilot' }).click();
  await p.waitForTimeout(500);
  await p.locator('.detail').evaluate((e) => e.scrollTo(0, e.scrollHeight));
  await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/03-card-approved.png' });
  await p.getByRole('tab', { name: /Idea cards/ }).click();
  await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/04-idea-cards.png' });
  await p.getByRole('tab', { name: /Publish executive summary/ }).click();
  await p.waitForTimeout(500);
  await p.screenshot({ path: out + '/05-publish-executive-summary.png' });
  const p2 = await b.newPage({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2 });
  await p2.goto('http://localhost:5199/');
  await p2.waitForSelector('.sample');
  await p2.screenshot({ path: out + '/00-empty-site.png' });
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
