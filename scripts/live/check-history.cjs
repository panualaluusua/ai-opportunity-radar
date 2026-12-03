// Read-only: asks Jira (with the signed-in session) for a few BWSAL tickets with changelog, to check rework detection.
const PW = 'C:/Users/panua/projektit/codegeist-2026/video/node_modules/playwright';
const { chromium } = require(PW);
(async () => {
  const b = await chromium.connectOverCDP('http://127.0.0.1:9333');
  const p = b.contexts()[0].pages().find((x) => x.url().includes('/jira/apps/3752bdf8'));
  const out = await p.evaluate(async () => {
    const r = await fetch('/rest/api/3/search/jql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Atlassian-Token': 'no-check' },
      body: JSON.stringify({ jql: 'project = BWSAL ORDER BY key ASC', fields: ['summary', 'status'], maxResults: 40, expand: 'changelog' }),
    });
    const j = await r.json();
    const st = await (await fetch('/rest/api/3/status')).json();
    return {
      http: r.status,
      keys: Object.keys(j),
      sample: (j.issues || []).slice(0, 40).map((i) => ({
        key: i.key, status: i.fields.status && i.fields.status.id, cat: i.fields.status && i.fields.status.statusCategory.key,
        hist: i.changelog ? (i.changelog.histories || []).map((h) => (h.items || []).filter((x) => x.field === 'status').map((x) => `${x.from}>${x.to}`).join(',')).filter(Boolean) : 'NO CHANGELOG',
      })),
      statuses: st.filter((s) => /^(1|3|5|10\d+)$/.test(s.id) || true).slice(0, 12).map((s) => `${s.id}:${s.statusCategory.key}`),
    };
  });
  console.log(JSON.stringify(out, null, 1).slice(0, 3000));
  await b.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
