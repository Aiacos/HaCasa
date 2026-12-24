// Render performance of the mock home: frames per second, slow frames and long tasks over 10 s, with default settings,
// at rest (rest.js), with Performance mode and with animations off. Usage: npm run perf [-- --cpu 6]
// Headless Chromium paints in software, so absolute numbers are lower than on a real GPU; compare runs, not devices.
import { chromium } from "@playwright/test";
import { start } from "./server.mjs";

const cpu = Number(process.argv[process.argv.indexOf("--cpu") + 1]) || 1;
const server = await start();
const browser = await chromium.launch();
const results = {};
for (const mode of ["default", "atRest", "perfMode", "noMotion"]) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const cdp = await page.context().newCDPSession(page); await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  await page.goto(`${server.url}/dev/index.html?nohint`);
  await page.waitForFunction(() => document.querySelector("hacasa-nova")?.shadowRoot?.querySelector(".strip"), null, { timeout: 30000 });
  if (mode === "atRest") { await page.evaluate(() => { document.querySelector("hacasa-nova").restAfter = 1000; }); await page.waitForFunction(() => document.querySelector("hacasa-nova").classList.contains("rest"), null, { timeout: 15000 }); }
  else if (mode !== "default") await page.evaluate(m => { const el = document.querySelector("hacasa-nova"); el.userConfig = { ...(el.userConfig || {}), [m]: true }; el.applyConfig(); el.requestUpdate(); }, mode);
  await page.waitForTimeout(3000);
  results[mode] = await page.evaluate(() => new Promise(done => {
    const long = []; new PerformanceObserver(l => long.push(...l.getEntries().map(e => e.duration))).observe({ type: "longtask" });
    let frames = 0, slow = 0, last = performance.now(); const t0 = last;
    const tick = now => { if (now - last > 33) slow++; last = now; frames++;
      if (now - t0 < 10000) requestAnimationFrame(tick); else done({ fps: +(frames / 10).toFixed(1), slowFrames: slow, longTasks: long.length, longTaskMs: Math.round(long.reduce((a, b) => a + b, 0)) }); };
    requestAnimationFrame(tick);
  }));
  await page.close();
}
const t0 = Date.now(); const page = await browser.newPage(); await page.goto(`${server.url}/package.json`);
const importMs = await page.evaluate(async () => { const t = performance.now(); await import("/dev/build/hacasa-nova.js"); return Math.round(performance.now() - t); });
console.log(JSON.stringify({ cpuThrottle: cpu, bundleImportMs: importMs, ...results }, null, 1));
await browser.close(); await server.close();
