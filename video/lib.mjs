// Shared helpers: static server, browser, CDP screencast recorder, fake cursor, captions.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".jpg": "image/jpeg",
  ".png": "image/png", ".cypher": "text/plain", ".woff2": "font/woff2" };

export function serve(root, port = 8765) {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(root, p);
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => srv.listen(port, "127.0.0.1", () => ok(srv)));
}

export const W = 1920, H = 1080;

export async function launch({ headless = true } = {}) {
  const browser = await chromium.launch({ channel: "chrome", headless, args: ["--hide-scrollbars", "--force-color-profile=srgb"] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, colorScheme: "dark" });
  const page = await ctx.newPage();
  return { browser, ctx, page };
}

// CDP screencast -> JPEG frames with timestamps. stop() returns frame list.
export async function startRecording(page, dir) {
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) fs.unlinkSync(path.join(dir, f));
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  cdp.on("Page.screencastFrame", async (e) => {
    const name = `f${String(frames.length).padStart(6, "0")}.jpg`;
    fs.writeFileSync(path.join(dir, name), Buffer.from(e.data, "base64"));
    frames.push({ name, t: e.metadata.timestamp });
    try { await cdp.send("Page.screencastFrameAck", { sessionId: e.sessionId }); } catch {}
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
  const t0 = Date.now() / 1000;
  return {
    async stop() {
      const tEnd = Date.now() / 1000;
      await cdp.send("Page.stopScreencast");
      // concat list with per-frame durations
      const lines = [];
      for (let i = 0; i < frames.length; i++) {
        const next = i + 1 < frames.length ? frames[i + 1].t : tEnd;
        lines.push(`file '${frames[i].name}'`, `duration ${Math.max(0.001, next - frames[i].t).toFixed(4)}`);
      }
      if (frames.length) lines.push(`file '${frames[frames.length - 1].name}'`);
      fs.writeFileSync(path.join(dir, "list.txt"), lines.join("\n"));
      return { frames: frames.length, seconds: tEnd - (frames[0]?.t ?? t0) };
    },
  };
}

// Overlay layer injected into the page: fake cursor, caption, eyelids. Not part of the app.
export async function installOverlay(page) {
  await page.addStyleTag({ content: `
    #vx-cursor{position:fixed;left:0;top:0;width:28px;height:28px;z-index:2147483647;pointer-events:none;
      transform:translate(-100px,-100px);transition:none}
    #vx-cursor svg{filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}
    .vx-ripple{position:fixed;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;border:3px solid #ffd76a;
      z-index:2147483646;pointer-events:none;animation:vxr .5s ease-out forwards}
    @keyframes vxr{to{transform:scale(3.2);opacity:0}}
    #vx-cap{position:fixed;left:var(--vxl,50%);bottom:84px;transform:translateX(-50%);z-index:2147483645;pointer-events:none;
      max-width:1150px;text-align:center;font:600 31px/1.25 "Segoe UI",system-ui,sans-serif;color:#fff;
      background:rgba(8,10,20,.82);padding:14px 30px;border-radius:14px;opacity:0;transition:opacity .35s}
    #vx-cap.on{opacity:1}
    #vx-lids{position:fixed;inset:0;z-index:2147483640;pointer-events:none}
    #vx-lids div{position:absolute;left:-10%;width:120%;height:60%;background:#000}
    #vx-lids .t{top:0;border-radius:0 0 50% 50%/0 0 40% 40%}
    #vx-lids .b{bottom:0;border-radius:50% 50% 0 0/40% 40% 0 0}
  `});
  await page.evaluate(() => {
    const c = document.createElement("div"); c.id = "vx-cursor";
    c.innerHTML = `<svg width="28" height="28" viewBox="0 0 24 24"><path d="M3 2l7 19 2.6-8.1L21 10z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
    document.body.appendChild(c);
    const cap = document.createElement("div"); cap.id = "vx-cap"; document.body.appendChild(cap);
    window.__vx = { x: 960, y: 620 };
  });
}

export async function caption(page, text) {
  await page.evaluate((t) => { const c = document.getElementById("vx-cap");
    if (!t) { c.classList.remove("on"); return; }
    c.innerHTML = t; c.classList.add("on"); }, text);
}

// Ease the fake cursor to an element (or point) and click it with a ripple.
export async function moveTo(page, target, ms = 700) {
  let x, y;
  if (typeof target === "string") {
    const box = await page.locator(target).first().boundingBox();
    if (!box) throw new Error("no box for " + target);
    x = box.x + box.width / 2; y = box.y + box.height / 2;
  } else ({ x, y } = target);
  await page.evaluate(([x, y, ms]) => new Promise((ok) => {
    const c = document.getElementById("vx-cursor"), s = window.__vx, t0 = performance.now();
    const f = (now) => { const p = Math.min(1, (now - t0) / ms), e = p < .5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
      const cx = s.x + (x - s.x) * e, cy = s.y + (y - s.y) * e;
      c.style.transform = `translate(${cx - 4}px,${cy - 2}px)`;
      if (p < 1) requestAnimationFrame(f); else { window.__vx = { x, y }; ok(); } };
    requestAnimationFrame(f);
  }), [x, y, ms]);
  await page.mouse.move(x, y);
  return { x, y };
}

export async function click(page, sel, ms = 700) {
  const { x, y } = await moveTo(page, sel, ms);
  await page.evaluate(([x, y]) => { const r = document.createElement("div"); r.className = "vx-ripple";
    r.style.left = x + "px"; r.style.top = y + "px"; document.body.appendChild(r); setTimeout(() => r.remove(), 600); }, [x, y]);
  await page.locator(sel).first().click();
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
