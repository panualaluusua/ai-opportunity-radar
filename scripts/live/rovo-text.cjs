// Prints the Rovo conversation text from the open panel (read-only).
const PW = 'C:/Users/panua/projektit/codegeist-2026/video/node_modules/playwright';
const { chromium } = require(PW);
(async () => {
  const b = await chromium.connectOverCDP('http://127.0.0.1:9333');
  const p = b.contexts()[0].pages().find((x) => x.url().includes('one-atlas-qtdv'));
  const t = await p.evaluate(() => {
    // Collect text from every frame-less container in the Rovo panel, including scrolled-out parts.
    const all = [...document.querySelectorAll('[data-testid]')].filter((e) => /message|conversation|chat-history|turn/i.test(e.getAttribute('data-testid')));
    const ids = [...new Set(all.map((e) => e.getAttribute('data-testid')))];
    const box = all.sort((a, b) => b.textContent.length - a.textContent.length)[0];
    return { ids: ids.slice(0, 30), text: box ? box.innerText : '' };
  });
  console.log(t.ids.join(', '));
  console.log(t.text.slice(0, 20000));
  await b.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
