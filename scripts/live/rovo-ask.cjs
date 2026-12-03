// Asks the AI Opportunity Radar agent one prompt in a new chat and stops at the first answer or confirmation card.
// Usage: node rovo-ask.cjs "<prompt>" <png>   – prints panel text and the buttons it offers.
const { open } = require('./cdp.cjs');
(async () => {
  const [text, png, confirm] = process.argv.slice(2);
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
  const box = page.locator('[role=textbox][contenteditable=true]').last();
  await box.click();
  await page.keyboard.type(text, { delay: 10 });
  await page.keyboard.press('Enter');
  await page.waitForTimeout(45000);
  if (confirm === 'confirm') {
    await page.getByRole('button', { name: 'Confirm selected' }).last().click();
    await page.waitForTimeout(45000);
  }
  const panel = page.getByTestId('conversation-assistant.ui.conversation-assistant');
  const all = await panel.innerText();
  console.log(all.slice(Math.max(0, all.indexOf(text))).slice(0, 2500));
  console.log('BUTTONS:', (await panel.getByRole('button').allInnerTexts()).filter((t) => t.trim()).join(' | '));
  await page.screenshot({ path: png });
  await browser.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
