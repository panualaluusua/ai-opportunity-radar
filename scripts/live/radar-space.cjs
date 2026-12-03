// Creates the radar's own Confluence space (if missing) with the signed-in session and moves the pilot brief page the
// app created by mistake in another space into it. Only touches the space it creates and the page the app created.
const PW = 'C:/Users/panua/projektit/codegeist-2026/video/node_modules/playwright';
const { chromium } = require(PW);
const pageId = process.argv[2];
(async () => {
  const b = await chromium.connectOverCDP('http://127.0.0.1:9333');
  const p = b.contexts()[0].pages().find((x) => x.url().includes(process.env.RADAR_SITE || 'one-atlas-qtdv'));
  const out = await p.evaluate(async (pageId) => {
    const H = { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Atlassian-Token': 'no-check' };
    const res = {};
    let sp = await fetch('/wiki/rest/api/space/AIRADAR?expand=homepage', { headers: H });
    if (sp.status === 404) {
      const c = await fetch('/wiki/rest/api/space', {
        method: 'POST', headers: H,
        body: JSON.stringify({ key: 'AIRADAR', name: 'AI Opportunity Radar (sample)', description: { plain: { value: 'Pilot briefs and executive summaries from AI Opportunity Radar (synthetic demo data, Codegeist 2026).', representation: 'plain' } } }),
      });
      res.create = c.status;
      sp = await fetch('/wiki/rest/api/space/AIRADAR?expand=homepage', { headers: H });
    }
    const space = await sp.json();
    res.space = { key: space.key, name: space.name, homepage: space.homepage && space.homepage.id };
    const page = await (await fetch(`/wiki/rest/api/content/${pageId}?expand=space,version`, { headers: H })).json();
    res.page = { id: page.id, title: page.title, space: page.space && page.space.key, by: page.version && page.version.by && page.version.by.displayName };
    if (page.space && page.space.key !== 'AIRADAR' && /^Pilot brief: /.test(page.title)) {
      const m = await fetch(`/wiki/rest/api/content/${pageId}/move/append/${space.homepage.id}`, { method: 'PUT', headers: H });
      res.move = m.status;
      const after = await (await fetch(`/wiki/rest/api/content/${pageId}?expand=space`, { headers: H })).json();
      res.after = after.space && after.space.key;
    }
    return res;
  }, pageId);
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
