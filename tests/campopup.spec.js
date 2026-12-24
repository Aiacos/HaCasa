// The camera popup's live picture: Home Assistant ends a proxied MJPEG stream after 5 minutes and an <img> does not
// notice, so the popup asks for the stream again every minute. Changing an <img>'s src keeps the old frame until the new
// one arrives, so there is no blank moment.
import { test, expect } from "./fixtures.js";

test("the camera popup renews its live stream every minute, on the same image", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-24T12:00:00") });
  await page.goto("/dev/index.html?nohint");
  await page.clock.runFor(5000);
  await expect.poll(() => page.evaluate(() => !!document.querySelector("hacasa-nova")?.shadowRoot?.querySelector(".strip")), { timeout: 20000 }).toBe(true);
  await page.evaluate(() => { const el = document.querySelector("hacasa-nova"); el.openPopup({ type: "camera", s: el.hass.states["camera.backyard"] }); });
  await page.clock.runFor(1000);
  const img = () => page.evaluate(() => { const i = document.querySelector("hacasa-nova").shadowRoot.querySelector(".popup img.stream"); if (!i) return null;
    i.__id ??= Math.random(); return { src: i.getAttribute("src"), id: i.__id }; });
  const a = await img();
  expect(a?.src).toContain("token=");
  await page.clock.runFor(30e3);
  expect((await img()).src).toBe(a.src);   // not on every redraw
  await page.clock.runFor(40e3);
  const b = await img();
  expect(b.src).not.toBe(a.src);
  expect(b.id).toBe(a.id);
});

test("closing the camera popup ends its stream", async ({ page }) => {
  // taking an <img> out of the page does not end its MJPEG download (Chromium, WebKit): each popup left one stream open
  await page.goto("/dev/index.html?nohint");
  await expect.poll(() => page.evaluate(() => !!document.querySelector("hacasa-nova")?.shadowRoot?.querySelector(".strip")), { timeout: 20000 }).toBe(true);
  await page.evaluate(() => { const el = document.querySelector("hacasa-nova"); el.openPopup({ type: "camera", s: el.hass.states["camera.backyard"] }); });
  await expect.poll(() => page.evaluate(() => !!(window.__pimg = document.querySelector("hacasa-nova").shadowRoot.querySelector(".popup img.stream")))).toBe(true);
  await page.evaluate(() => { document.querySelector("hacasa-nova").popup = null; });
  await expect.poll(() => page.evaluate(() => window.__pimg.isConnected)).toBe(false);
  expect(await page.evaluate(() => window.__pimg.hasAttribute("src"))).toBe(false);
});
