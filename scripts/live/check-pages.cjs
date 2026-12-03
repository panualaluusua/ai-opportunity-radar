// Read-only: lists pages in AIRADAR and prints the start of each body as text.
const { open } = require('./cdp.cjs');
(async () => {
  const { browser, page } = await open();
  const out = await page.evaluate(async () => {
    const H = { Accept: 'application/json' };
    const r = await (await fetch('/wiki/rest/api/content?spaceKey=AIRADAR&type=page&expand=body.view,ancestors&limit=20', { headers: H })).json();
    return r.results.map((p) => ({ id: p.id, title: p.title, parent: (p.ancestors.at(-1) || {}).title, text: p.body.view.value.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 900) }));
  });
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
