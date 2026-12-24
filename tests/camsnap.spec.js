// <hcn-cam-snap> live mode: an <img> on an MJPEG stream gets no event when the stream ends or stalls, so the card
// must renew the stream itself, without a blank moment, and close it when it can't be seen (src/camsnap.js).
// Runs in WebKit too (iPhone, iPad, Safari), where nothing done to an <img> ends its MJPEG download.
import { test, expect } from "./fixtures.js";

// tests run in parallel, Chromium and WebKit together, against one server: each counts only the streams it opened
let tag = "";
test.beforeEach(({}, info) => { tag = `snap-${info.project.name}-${info.repeatEachIndex}-${Math.random().toString(36).slice(2, 8)}`; });
const openNow = request => request.get(`/streams?tag=${tag}`).then(r => r.json()).then(j => j.open);

async function mount(page, { mode = "end", frames = 10, renew = 1500 } = {}) {
  await page.goto("/tests/cam.html");
  await page.waitForFunction(() => window.ready);
  await page.evaluate(([mode, frames, renew, tag]) => {
    const c = document.getElementById("c");
    c.renew = renew; c.src = "/dev/photos/lake.jpg"; c.stream = `/mjpeg?mode=${mode}&frames=${frames}&tag=${tag}`; c.live = true;
  }, [mode, frames, renew, tag]);
}
const imgs = page => page.evaluate(() => [...document.getElementById("c").shadowRoot.querySelectorAll("img, hcn-mjpeg")].map(i => ({ src: i.getAttribute("src"), cls: i.className, w: i.naturalWidth })));
const shown = async page => (await imgs(page)).filter(i => i.cls !== "next");

test("live stream that ends is renewed and keeps a frame on screen", async ({ page }) => {
  await mount(page, { mode: "end", frames: 5 });   // the stream ends after ~1 s
  await expect.poll(async () => (await shown(page))[0]?.w || 0).toBeGreaterThan(0);
  const first = (await shown(page))[0].src;
  await expect.poll(async () => (await shown(page))[0]?.src, { timeout: 6000 }).not.toBe(first);
  // through every swap there is always one shown, decoded frame: never a blank card
  for (let i = 0; i < 10; i++) { const s = await shown(page); expect(s.length).toBe(1); expect(s[0].w).toBeGreaterThan(0); await page.waitForTimeout(200); }
});

test("live stream that stalls is renewed too", async ({ page }) => {
  await mount(page, { mode: "stall", frames: 3 });
  await expect.poll(async () => (await shown(page))[0]?.src).toBeTruthy();
  const first = (await shown(page))[0].src;
  await expect.poll(async () => (await shown(page))[0]?.src, { timeout: 6000 }).not.toBe(first);
});

test("paused closes the stream, unpaused opens it again", async ({ page, request }) => {
  await mount(page, { mode: "stall", frames: 1000, renew: 60000 });
  await expect.poll(async () => (await openNow(request))).toBe(1);
  await page.evaluate(() => { document.getElementById("c").paused = true; });
  await expect.poll(async () => (await imgs(page)).length).toBe(0);
  await expect.poll(async () => (await openNow(request))).toBe(0);
  await page.evaluate(() => { document.getElementById("c").paused = false; });
  await expect.poll(async () => (await shown(page)).length).toBe(1);
});

test("renewing does not leave old stream connections open", async ({ page, request }) => {
  await mount(page, { mode: "stall", frames: 1000, renew: 800 });   // a stream that never ends: only a renewal replaces it
  await page.waitForTimeout(6000);   // ~7 renewals
  // the shown stream, and at most the next one still starting; polled, as a closed connection can take a moment to go
  // (WebKit on a slow machine), while a leak only grows: it was 6 here before the streams could be closed in WebKit
  await expect.poll(() => openNow(request), { timeout: 3000 }).toBeLessThanOrEqual(2);
});

test("removing the card closes its stream", async ({ page, request }) => {
  await mount(page, { mode: "stall", frames: 1000, renew: 60000 });
  await expect.poll(async () => (await openNow(request))).toBe(1);
  await page.evaluate(() => document.getElementById("c").remove());
  await expect.poll(async () => (await openNow(request))).toBe(0);
});

test("a stream that never sends a frame is not renewed into a pile of connections", async ({ page, request }) => {
  await mount(page, { mode: "stall", frames: 0, renew: 500 });   // a camera that is slow to start or silently offline
  await page.waitForTimeout(5000);   // ~10 renewal ticks
  await expect.poll(() => openNow(request), { timeout: 3000 }).toBeLessThanOrEqual(2);
});

test("a live card out of view never opens a stream", async ({ page, request }) => {
  await page.goto("/tests/cam.html");
  await page.waitForFunction(() => window.ready);
  await page.evaluate(tag => {   // a card rendered below the fold, as in a long room page
    const box = document.createElement("div"); box.style.cssText = "position:relative;width:320px;height:240px;margin-top:3000px";
    const c = document.createElement("hcn-cam-snap"); c.src = "/dev/photos/lake.jpg"; c.stream = `/mjpeg?mode=stall&frames=1000&tag=${tag}`; c.live = true;
    box.append(c); document.body.append(box); }, tag);
  await page.waitForTimeout(800);
  expect((await request.get(`/streams/opened?tag=${tag}`).then(r => r.json())).opened).toBe(0);
});
