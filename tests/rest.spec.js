// At rest (nobody has touched the panel for a while; src/rest.js) the decorative motion stops: weather icons, the sky,
// the holiday decorations and the moving backgrounds. Each frame they ask for makes the browser blur every card again,
// which is what keeps a wall tablet at 100 % slow frames. Any touch starts them again at once.
import { test, expect } from "./fixtures.js";

async function open(page) {
  await page.addInitScript(() => {   // count what the canvas loops draw
    window.draws = 0; for (const f of ["clearRect", "putImageData"]) { const o = CanvasRenderingContext2D.prototype[f]; CanvasRenderingContext2D.prototype[f] = function (...a) { window.draws++; return o.apply(this, a); }; }
  });
  await page.goto("/dev/index.html?nohint");
  await expect.poll(() => page.evaluate(() => !!document.querySelector("hacasa-nova")?.shadowRoot?.querySelector(".strip")), { timeout: 20000 }).toBe(true);
  await page.evaluate(() => { document.querySelector("hacasa-nova").restAfter = 1500; });
}
// endless animations that are playing, in the page and every shadow root (document.getAnimations() does not look inside them)
const running = page => page.evaluate(() => { let n = 0; const walk = r => { n += r.getAnimations().filter(a => a.playState === "running" && a.effect?.getComputedTiming().iterations === Infinity).length;
  for (const el of r.querySelectorAll("*")) if (el.shadowRoot) walk(el.shadowRoot); }; walk(document); return n; });
const drawsIn = async (page, ms) => { const a = await page.evaluate(() => window.draws); await page.waitForTimeout(ms); return (await page.evaluate(() => window.draws)) - a; };

test("decorative motion stops at rest and starts again on a touch", async ({ page }) => {
  await open(page);
  await page.mouse.move(600, 300);
  expect(await running(page)).toBeGreaterThan(0);
  await expect.poll(() => page.evaluate(() => document.querySelector("hacasa-nova").classList.contains("rest")), { timeout: 15000 }).toBe(true);
  await page.waitForTimeout(300);
  expect(await running(page)).toBe(0);
  expect(await drawsIn(page, 1000)).toBe(0);
  await page.mouse.move(620, 320);
  await expect.poll(() => running(page)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.querySelector("hacasa-nova").classList.contains("rest"))).toBe(false);
});

test("at rest the weather card's drifting clouds fade out instead of stopping over its text", async ({ page }) => {
  await open(page);
  await page.mouse.move(600, 300);
  await expect.poll(() => page.evaluate(() => document.querySelector("hacasa-nova").classList.contains("rest")), { timeout: 15000 }).toBe(true);
  await page.waitForTimeout(1500);
  const shown = await page.evaluate(() => [...document.querySelector("hacasa-nova").shadowRoot.querySelectorAll(".card .sky :is(.sk-cl,.sk-sb)")].map(e => +getComputedStyle(e).opacity));
  expect(shown.length).toBeGreaterThan(0);
  expect(Math.max(...shown)).toBe(0);
});
