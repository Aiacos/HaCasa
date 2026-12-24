// Which part of the page costs the frames? Turns off one thing at a time on the mock home and measures fps.
// Usage: node tests/ablate.mjs   (after npm run dev)
import { chromium } from "@playwright/test";
import { start } from "./server.mjs";
const CASES = {
  baseline: "",
  "no backdrop blur": "*,*::before,*::after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}",
  "no filter blur": "*,*::before,*::after{filter:none!important}",
  "no animations": "*,*::before,*::after{animation-play-state:paused!important;transition:none!important}",
  "no holiday decorations": "hcn-fest,hcn-festrow{display:none!important}",
  "no page weather": ".pwx{display:none!important}",
  "no live landscape": "hcn-abs,hcn-planes{display:none!important}",
  "no box-shadow": "*,*::before,*::after{box-shadow:none!important}",
};
const server = await start(); const browser = await chromium.launch(); const out = {};
for (const [name, css] of Object.entries(CASES)) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(`${server.url}/dev/index.html?nohint`);
  await page.waitForFunction(() => document.querySelector("hacasa-nova")?.shadowRoot?.querySelector(".strip"), null, { timeout: 30000 });
  await page.waitForTimeout(2000);
  out[name] = await page.evaluate(css => new Promise(done => {
    const inject = root => { if (css) { const s = document.createElement("style"); s.textContent = css; (root.head || root).appendChild(s); }
      for (const el of root.querySelectorAll("*")) if (el.shadowRoot) inject(el.shadowRoot); };
    inject(document); setInterval(() => inject(document), 1000);   // elements that appear later
    let frames = 0, slow = 0, last = performance.now(); const t0 = last;
    const tick = now => { if (now - last > 33) slow++; last = now; frames++; if (now - t0 < 8000) requestAnimationFrame(tick); else done({ fps: +(frames / 8).toFixed(1), slow }); };
    setTimeout(() => requestAnimationFrame(tick), 1000);
  }), css);
  await page.close();
}
console.table(out); await browser.close(); await server.close();
