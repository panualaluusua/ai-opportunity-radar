// Scene 4: Rovo Chat with the AI Opportunity Radar agent: why commission tickets are reopened, then the pilot brief
// (Rovo asks to confirm; the brief already exists from scene 3, so the agent returns its link).
import { open, record, overlay, clickL, marker, polish, sleep, APP, rovoPickAgent, rovoAsk, scrollPanel } from "./site.mjs";
import fs from "node:fs";
const log = (x) => console.log(new Date().toISOString().slice(11, 19), x);
setTimeout(() => { log("TIMEOUT"); process.exit(2); }, 540000);
const { browser, page } = await open();
page.setDefaultTimeout(30000);
await page.goto(APP);
await sleep(7000);
await polish(page);
const m = marker();
await record(page, "s4", async () => {
  await overlay(page);
  await clickL(page, page.getByRole("button", { name: /Ask Rovo/ }).first());
  await sleep(3500);
  await page.getByTestId("rovo-chat-header-new-chat-button").click().catch(() => {});
  await sleep(1500);
  await rovoPickAgent(page, "AI Opportunity Radar");
  m.mark("agent");
  await rovoAsk(page, "Why do the commission tickets get reopened?", { onSent: () => m.mark("q1") });
  m.mark("a1"); await sleep(2500);
  await scrollPanel(page, 500, { x: 1100, y: 360 });
  await sleep(3000);
  await scrollPanel(page, 500, { x: 1100, y: 360 });
  await sleep(2500);
  log("q2");
  const box = page.locator("[role=textbox][contenteditable=true]").last();
  await clickL(page, box, 500);
  await page.keyboard.type("Create a pilot brief for the commission card", { delay: 32 });
  await page.keyboard.press("Enter");
  m.mark("q2");
  await page.getByRole("button", { name: "Confirm selected" }).last().waitFor({ timeout: 90000 });
  await sleep(2000);
  m.mark("confirm");
  const before = await page.getByRole("button", { name: "Good response" }).count();
  await clickL(page, page.getByRole("button", { name: "Confirm selected" }).last());
  for (let i = 0; i < 120; i++) { await sleep(1000); if ((await page.getByRole("button", { name: "Good response" }).count()) > before) break; }
  m.mark("a2"); await sleep(2000);
  await scrollPanel(page, 600, { x: 1100, y: 360 });
  await sleep(4000);
});
fs.writeFileSync("s4.marks.json", JSON.stringify(m.marks, null, 1));
log("done");
process.exit(0);
