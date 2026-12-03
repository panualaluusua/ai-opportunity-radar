// Read-only: lists the transitions Jira offers for a sample ticket.
const PW = 'C:/Users/panua/projektit/codegeist-2026/video/node_modules/playwright';
const { chromium } = require(PW);
(async () => {
  const b = await chromium.connectOverCDP('http://127.0.0.1:9333');
  const p = b.contexts()[0].pages().find((x) => x.url().includes('/jira/apps/3752bdf8'));
  const out = await p.evaluate(async (keys) => {
    const res = {};
    for (const k of keys) {
      const j = await (await fetch(`/rest/api/3/issue/${k}/transitions`)).json();
      res[k] = (j.transitions || []).map((t) => `${t.id}:${t.name}->${t.to.id}/${t.to.statusCategory.key}`);
    }
    const proj = await (await fetch('/rest/api/3/project/BWSAL')).json();
    res.style = proj.style; res.type = proj.projectTypeKey;
    return res;
  }, process.argv.slice(2));
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
