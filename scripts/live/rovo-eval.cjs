// Rovo Chat eval (read-only rows of evals/rovo-chat.md) on one-atlas-qtdv through the signed-in Chrome profile.
// Usage: node rovo-eval.cjs <out dir>
const fs = require('fs');
const { open } = require('./cdp.cjs');
const ONLY = process.argv.slice(3);
const PROMPTS_ALL = [
  ['1', 'What should we automate first?'],
  ['2', 'Why does the commission card score so high?'],
  ['3', 'What exceptions show up in the new starter tickets?'],
  ['7', 'Is the password reset card approved?'],
];
const PROMPTS = ONLY.length ? PROMPTS_ALL.filter(([r]) => ONLY.includes(r)) : PROMPTS_ALL;
(async () => {
  const out = process.argv[2] || '.';
  const { browser, page } = await open('https://one-atlas-qtdv.atlassian.net/jira/your-work');
  await page.setViewportSize({ width: 1500, height: 950 });
  await page.waitForTimeout(5000);
  if (!(await page.getByTestId('agent-title-pressable').isVisible().catch(() => false))) {
    await page.getByRole('button', { name: /Ask Rovo|Kysy Rovolta/ }).first().click();
    await page.waitForTimeout(4000);
  }
  await page.getByTestId('rovo-chat-header-new-chat-button').click().catch(() => undefined);
  await page.waitForTimeout(1500);
  await page.getByTestId('agent-title-pressable').click();
  await page.waitForTimeout(800);
  await page.getByPlaceholder(/Search agents|Hae agentteja/).fill('Opportunity');
  await page.waitForTimeout(1500);
  await page.getByTestId('menu-item-label').filter({ hasText: 'AI Opportunity Radar' }).first().click();
  await page.waitForTimeout(2000);
  const results = [];
  for (const [row, text] of PROMPTS) {
    const box = page.getByRole('textbox', { name: /Ask, @mention|Describe what you want|Tiedustele/i }).or(page.locator('[role=textbox][contenteditable=true]')).last();
    const before = await page.getByRole('button', { name: /Good response|Hyvä vastaus/ }).count();
    await box.click();
    await page.keyboard.type(text, { delay: 10 });
    await page.keyboard.press('Enter');
    const t0 = Date.now();
    let ok = false;
    while (Date.now() - t0 < 150000) {
      if ((await page.getByRole('button', { name: /Good response|Hyvä vastaus/ }).count()) > before) { ok = true; break; }
      await page.waitForTimeout(1000);
    }
    await page.waitForTimeout(1500);
    // The last answer: text of the conversation after the prompt.
    // Scroll the conversation to the end, then read the whole panel.
    const all = await page.getByTestId('conversation-assistant.ui.conversation-assistant').innerText();
    const i = all.lastIndexOf(text);
    const answer = (i >= 0 ? all.slice(i + text.length) : all.slice(-4000)).slice(0, 4000);
    results.push({ row, prompt: text, answered: ok, answer });
    await page.screenshot({ path: `${out}/rovo-${row}.png` });
    console.log(`--- row ${row} (${ok ? 'answered' : 'TIMEOUT'})\n${answer.slice(0, 1500)}\n`);
  }
  fs.writeFileSync(`${out}/rovo-eval.json`, JSON.stringify(results, null, 1));
  await browser.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
