// Helpers for checking the development app on one-atlas-qtdv through the signed-in Chrome profile
// (codegeist-2026/video/.profile, started with --remote-debugging-port=9333). Opens its own tab; never touches others.
const PW = process.env.PW || 'C:/Users/panua/projektit/codegeist-2026/video/node_modules/playwright';
const { chromium } = require(PW);
// RADAR_APP_URL picks another site, e.g. the Free judge-path site (production install).
const APP = process.env.RADAR_APP_URL || 'https://one-atlas-qtdv.atlassian.net/jira/apps/3752bdf8-7c5e-48e2-a8c8-d1bbcae391da/e277841e-6e6f-49af-bb44-0ee046bd6569';
async function open(url = APP) {
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9333');
  const ctx = browser.contexts()[0];
  let page = ctx.pages().find((p) => p.url().startsWith('https://one-atlas-qtdv.atlassian.net/jira/apps/3752bdf8'));
  if (!page) page = await ctx.newPage();
  // Always (re)load so a new deploy is picked up.
  if (url) await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.setViewportSize({ width: 1400, height: 900 });
  return { browser, page };
}
/** The app's Custom UI iframe. */
async function app(page, timeout = 60000) {
  const start = Date.now();
  for (;;) {
    const f = page.frames().find((x) => /atlassian-dev\.net\/3752bdf8/.test(x.url()));
    if (f) return f;
    if (Date.now() - start > timeout) throw new Error('App iframe not found; is the profile signed in? URL: ' + page.url());
    await page.waitForTimeout(1000);
  }
}
module.exports = { open, app, APP };
