// Moves the pilot brief page the app created in the wrong space to the trash (recoverable). Checks it is that page
// (title "Pilot brief: …", created tonight) before touching it.
const { open } = require('./cdp.cjs');
const id = process.argv[2];
(async () => {
  const { browser: b, page: p } = await open();
  const out = await p.evaluate(async (id) => {
    const H = { Accept: 'application/json', 'X-Atlassian-Token': 'no-check' };
    const pg = await (await fetch(`/wiki/api/v2/pages/${id}`, { headers: H })).json();
    if (!/^Pilot brief: /.test(pg.title || '') || !(pg.createdAt || '').startsWith('2026-12-03')) return { refused: pg.title, createdAt: pg.createdAt };
    const d = await fetch(`/wiki/api/v2/pages/${id}`, { method: 'DELETE', headers: H });
    return { title: pg.title, createdAt: pg.createdAt, deleteStatus: d.status };
  }, id);
  console.log(JSON.stringify(out));
  await b.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
