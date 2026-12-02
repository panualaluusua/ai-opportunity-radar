// Act 2 helpers: a separate Chrome with its own persistent profile (video/.profile, gitignored), signed in once by a
// person (login.mjs). Viewport 1280x720 CSS at device scale 1.5 = 1920x1080 frames, the same as the script's
// "125 % zoom" legibility goal. Recording uses ../lib.mjs (CDP screencast + injected cursor and captions).
import path from "node:path";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { pathToFileURL, fileURLToPath } from "node:url";
import { chromium } from "playwright";

const here = path.dirname(fileURLToPath(import.meta.url));
export const lib = await import(pathToFileURL(path.resolve(here, "../lib.mjs")).href);
export const SITE = "https://one-atlas-qtdv.atlassian.net";
export const LETTER = `${SITE}/wiki/spaces/PROJEKTINH/pages/3538946`;
export const PROFILE = path.resolve(here, "../.profile");

// Connects to a normal Chrome started with --user-data-dir=video/.profile --remote-debugging-port=9333 (Google sign-in
// refuses browsers launched by Playwright, so a person signs in there once). Emulates 1280x720 CSS at scale 1.5.
export async function open() {
  const browser = await chromium.connectOverCDP("http://127.0.0.1:9333");
  const ctx = browser.contexts()[0];
  const page = ctx.pages().find((p) => p.url().startsWith(SITE)) ?? ctx.pages()[0];
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1.5, mobile: false });
  await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
  await page.bringToFront();
  return { browser, ctx, page, cdp };
}

// Records fn(page) into act2/<name>.mp4. Frames are 1920x1080 (device pixels).
export async function record(page, name, fn) {
  const dir = path.join(here, "frames", name);
  const rec = await lib.startRecording(page, dir);
  try { await fn(page); } finally {
    const info = await rec.stop();
    console.log(name, info);
    const out = path.join(here, `${name}.mp4`);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", path.join(dir, "list.txt"),
      "-vf", "scale=1920:1080:flags=lanczos,fps=30,format=yuv420p", "-c:v", "libx264", "-crf", "18", "-movflags", "+faststart", out],
      { cwd: dir, stdio: "inherit" });
    console.log("wrote", out, fs.statSync(out).size);
  }
}

// Re-inject the cursor overlay after every navigation (Confluence is a SPA, but full loads drop it).
export async function overlay(page) {
  const has = await page.evaluate(() => !!document.getElementById("vx-cursor")).catch(() => false);
  if (!has) await lib.installOverlay(page);
}

export async function typeSlow(page, text, delay = 28) { await page.keyboard.type(text, { delay }); }
export const sleep = lib.sleep;

// Fake cursor glides to a Playwright locator, ripples, then clicks it for real.
export async function clickL(page, loc, ms = 650) {
  await overlay(page);
  await loc.scrollIntoViewIfNeeded().catch(() => {});
  const b = await loc.boundingBox();
  if (!b) throw new Error("no box: " + loc);
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await lib.moveTo(page, { x, y }, ms);
  await page.evaluate(([x, y]) => { const r = document.createElement("div"); r.className = "vx-ripple";
    r.style.left = x + "px"; r.style.top = y + "px"; document.body.appendChild(r); setTimeout(() => r.remove(), 600); }, [x, y]);
  await loc.click();
}

// Timeline marks for the edit: seconds since recording start.
export function marker() {
  const t0 = Date.now(), marks = [];
  return { mark: (label) => { marks.push({ label, t: (Date.now() - t0) / 1000 }); console.log("mark", label, marks.at(-1).t.toFixed(1)); }, marks };
}

// Recording polish: hide the notification count badge (nothing personal on screen).
export async function polish(page) {
  await page.addStyleTag({ content: `[data-testid="notification-indicator-badge"]{visibility:hidden!important}` }).catch(() => {});
  await page.evaluate(() => { const hide = () => { for (const e of document.querySelectorAll("header span, nav span, [role=banner] span"))
      if (e.childElementCount === 0 && /^\d+\+?$/.test(e.textContent.trim()) && e.getBoundingClientRect().top < 40) (e.parentElement || e).style.visibility = "hidden"; };
    hide(); setInterval(hide, 500); }).catch(() => {});
}

// Rovo chat helpers (English UI).
export async function rovoClose(page) {
  const c = page.getByTestId("rovo-chat-header-close-button");
  if (await c.isVisible().catch(() => false)) { await c.click(); await page.waitForTimeout(800); }
}
export async function rovoPickAgent(page, name = "Fifteen Days") {
  await clickL(page, page.getByTestId("agent-title-pressable"));
  await page.waitForTimeout(700);
  await clickL(page, page.getByPlaceholder("Search agents"), 400);
  await page.getByPlaceholder("Search agents").fill("");
  await typeSlow(page, name.split(" ")[0], 70);
  await page.waitForTimeout(900);
  await clickL(page, page.getByTestId("menu-item-label").filter({ hasText: name }).first());
  await page.waitForTimeout(1500);
}
export async function rovoAsk(page, text, { timeout = 120000, onSent } = {}) {
  const box = page.getByRole("textbox", { name: /Ask, @mention|Describe what you want/i }).or(page.locator("[role=textbox][contenteditable=true]")).last();
  const before = await page.getByRole("button", { name: "Good response" }).count();
  await clickL(page, box, 500);
  await typeSlow(page, text, 32);
  await page.waitForTimeout(500);
  await page.keyboard.press("Enter");
  onSent?.();
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if ((await page.getByRole("button", { name: "Good response" }).count()) > before) return true;
    await page.waitForTimeout(500);
  }
  throw new Error("Rovo answer timed out");
}
// Scroll the Rovo panel (mouse wheel over it) in small steps.
export async function scrollPanel(page, total, { x = 1240, y = 300, step = 60, pause = 90 } = {}) {
  await page.mouse.move(x, y);
  for (let s = 0; Math.abs(s) < Math.abs(total); s += Math.sign(total) * step) { await page.mouse.wheel(0, Math.sign(total) * step); await page.waitForTimeout(pause); }
}
export async function sidebarCollapsed(page) {
  const btn = page.getByRole("button", { name: /Collapse sidebar/i });
  if (await btn.isVisible().catch(() => false)) { await btn.click(); await page.waitForTimeout(600); }
}

export const WORKBENCH = "https://one-atlas-qtdv.atlassian.net/wiki/apps/dec5a243-012a-499f-8927-5daf5d68cae8/79612ec2-75ab-403d-8897-a16c907e929c/workbench";
export function wb(page) {
  return page.frames().find((f) => f !== page.mainFrame() && /cdn\.prod\.atlassian-dev/.test(f.url()));
}
// Smooth wheel scroll until the locator's top sits at targetY (page coordinates).
export async function scrollTo(page, loc, targetY = 110, { x = 640, y = 420, speed = 14, pause = 16 } = {}) {
  await page.mouse.move(x, y);
  for (let i = 0; i < 400; i++) {
    const b = await loc.boundingBox(); if (!b) return;
    const d = b.y - targetY; if (Math.abs(d) < 8) return;
    await page.mouse.wheel(0, Math.sign(d) * Math.min(Math.abs(d), speed)); await page.waitForTimeout(pause);
  }
}
export async function wheel(page, total, { x = 640, y = 420, speed = 14, pause = 16 } = {}) {
  await page.mouse.move(x, y);
  for (let s = 0; s < Math.abs(total); s += speed) { await page.mouse.wheel(0, Math.sign(total) * speed); await page.waitForTimeout(pause); }
}
export async function waitIdle(frame, timeout = 120000) {
  const t0 = Date.now();
  await new Promise((r) => setTimeout(r, 700));
  while (Date.now() - t0 < timeout) {
    const busy = await frame.evaluate(() => !!document.querySelector('.banner.info[role="status"]')).catch(() => false);
    if (!busy) return; await new Promise((r) => setTimeout(r, 300));
  }
}
