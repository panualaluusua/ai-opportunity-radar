// Read-only: lists duplicate summaries in the BW* projects on the given site (signed-in session).
const PW = 'C:/Users/panua/projektit/codegeist-2026/video/node_modules/playwright';
const { chromium } = require(PW);
(async () => {
  const site = process.argv[2];
  const b = await chromium.connectOverCDP('http://127.0.0.1:9333');
  const p = b.contexts()[0].pages().find((x) => x.url().startsWith(site));
  const out = await p.evaluate(async () => {
    const H = { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Atlassian-Token': 'no-check' };
    const all = [];
    let token;
    for (let i = 0; i < 10; i++) {
      const r = await (await fetch('/rest/api/3/search/jql', { method: 'POST', headers: H, body: JSON.stringify({ jql: 'project in (BWIT,BWHR,BWFIN,BWPRC,BWSAL) ORDER BY key ASC', fields: ['summary', 'project', 'created'], maxResults: 100, ...(token ? { nextPageToken: token } : {}) }) })).json();
      all.push(...r.issues.map((x) => ({ key: x.key, p: x.fields.project.key, s: x.fields.summary, c: x.fields.created })));
      token = r.nextPageToken;
      if (!token) break;
    }
    const by = {};
    for (const x of all) (by[x.p + '|' + x.s] ??= []).push(x.key + '@' + x.c.slice(11, 19));
    return { total: all.length, dupes: Object.entries(by).filter(([, v]) => v.length > 1) };
  });
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
