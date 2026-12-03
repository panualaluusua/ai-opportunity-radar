// Sets Distribution to "Sharing with anyone" with the app details (same answers as Fifteen Days), saves and prints
// the result. Approved by Panu 3 Dec 2026.
const PW = 'C:/Users/panua/projektit/codegeist-2026/video/node_modules/playwright';
const { chromium } = require(PW);
const URL = 'https://developer.atlassian.com/console/myapps/3752bdf8-7c5e-48e2-a8c8-d1bbcae391da/manage/distribution';
(async () => {
  const b = await chromium.connectOverCDP('http://127.0.0.1:9333');
  const ctx = b.contexts()[0];
  const p = ctx.pages().find((x) => x.url().startsWith(URL)) ?? (await ctx.newPage());
  await p.goto(URL);
  await p.waitForTimeout(10000);
  await p.getByRole('button', { name: 'Edit' }).first().click();
  await p.waitForTimeout(3000);
  await p.locator('input[name=distributionStatus][value=public]').check({ force: true });
  await p.locator('input[name=vendorName]').fill('Independent developer');
  await p.locator('input[name=supportUrl]').fill('https://github.com/panualaluusua/ai-opportunity-radar/issues');
  await p.locator('input[name=privacyPolicyUrl]').fill('https://github.com/panualaluusua/ai-opportunity-radar/blob/master/docs/privacy-policy.md');
  const form = await p.locator('form').first().innerText().catch(() => '');
  console.log('FORM:', form.replace(/\s+/g, ' ').slice(0, 900));
  await p.getByRole('button', { name: 'Save changes' }).click();
  await p.waitForTimeout(6000);
  const t = await p.locator('body').innerText();
  const i = t.indexOf('Distribution status');
  console.log('AFTER:', t.slice(i, i + 1200));
  await b.close();
})().catch((e) => {
  console.error(String(e));
  process.exit(1);
});
