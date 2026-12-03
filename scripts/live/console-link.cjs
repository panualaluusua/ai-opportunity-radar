// Read-only: prints the installation link shown on the Distribution page.
const PW = 'C:/Users/panua/projektit/codegeist-2026/video/node_modules/playwright';
const { chromium } = require(PW);
(async () => {
  const b = await chromium.connectOverCDP('http://127.0.0.1:9333');
  const p = b.contexts()[0].pages().find((x) => x.url().includes('3752bdf8') && x.url().includes('/manage/distribution'));
  const links = await p.evaluate(() => {
    const out = [];
    for (const e of document.querySelectorAll('input, textarea, a, code, span, div')) {
      const v = (e.value || e.getAttribute('href') || (e.children.length === 0 ? e.textContent : '') || '').trim();
      if (/console\/install\//.test(v)) out.push(v);
    }
    return [...new Set(out)];
  });
  console.log(links.join('\n'));
  await b.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
