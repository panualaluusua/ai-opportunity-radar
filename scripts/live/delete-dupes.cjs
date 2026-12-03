// Deletes the later copy of each duplicated sample ticket on the Free site (created by the app's sample loader on
// 3 Dec 2026, no links). Checks each key is in a BW* project, has the expected summary and no links before deleting.
const PW = 'C:/Users/panua/projektit/codegeist-2026/video/node_modules/playwright';
const { chromium } = require(PW);
const TARGETS = {
  'BWPRC-29': 'Which supplier offer is better for barcode scanners?',
  'BWPRC-39': 'Please create supplier record for Bluefield Electrical',
  'BWPRC-49': 'Need three quotes for pallet wrap',
  'BWPRC-62': 'Sample order for new packaging',
  'BWSAL-7': 'Customer reference case approval',
};
(async () => {
  const b = await chromium.connectOverCDP('http://127.0.0.1:9333');
  const p = b.contexts()[0].pages().find((x) => x.url().startsWith('https://panualaluusua.atlassian.net'));
  const out = await p.evaluate(async (targets) => {
    const H = { Accept: 'application/json', 'X-Atlassian-Token': 'no-check' };
    const res = {};
    for (const [key, summary] of Object.entries(targets)) {
      const i = await (await fetch(`/rest/api/3/issue/${key}?fields=summary,issuelinks,created`, { headers: H })).json();
      if (i.fields?.summary !== summary || (i.fields?.issuelinks ?? []).length || !String(i.fields?.created).startsWith('2026-12-03')) {
        res[key] = 'refused: ' + JSON.stringify({ s: i.fields?.summary, links: (i.fields?.issuelinks ?? []).length, c: i.fields?.created });
        continue;
      }
      const d = await fetch(`/rest/api/3/issue/${key}`, { method: 'DELETE', headers: H });
      res[key] = d.status;
    }
    return res;
  }, TARGETS);
  console.log(JSON.stringify(out));
  await b.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
