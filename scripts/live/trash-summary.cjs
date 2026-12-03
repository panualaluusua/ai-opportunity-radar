// Moves the executive summary page the app published on the demo site today to the trash (recoverable).
const { open } = require('./cdp.cjs');
(async () => {
  const { browser: b, page: p } = await open();
  const out = await p.evaluate(async () => {
    const H = { Accept: 'application/json', 'X-Atlassian-Token': 'no-check' };
    const pg = await (await fetch('/wiki/api/v2/pages/5406731', { headers: H })).json();
    if (pg.title !== 'AI idea portfolio – executive summary' || !(pg.createdAt || '').startsWith('2026-12-03')) return { refused: pg.title };
    const d = await fetch('/wiki/api/v2/pages/5406731', { method: 'DELETE', headers: H });
    return { title: pg.title, deleteStatus: d.status };
  });
  console.log(JSON.stringify(out));
  await b.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
