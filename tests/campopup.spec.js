// The camera popup's live picture. Home Assistant ends a proxied MJPEG stream after 5 minutes and the picture does not
// notice, so the popup shows it through <hcn-cam-snap>, which renews the stream every minute without a blank moment
// and closes it for good when the popup closes: in Chromium and in WebKit (iPhone, iPad, Safari), where changing or
// dropping an <img>'s src never ends its download. Runs in WebKit too.
import { test, expect } from "./fixtures.js";

const open = (request, tag) => request.get(`/streams?tag=${tag}`).then(r => r.json()).then(j => j.open);
const opened = (request, tag) => request.get(`/streams/opened?tag=${tag}`).then(r => r.json()).then(j => j.opened);
// tests run in parallel, Chromium and WebKit together, against one server: each test has a tag of its own
const uid = (name, info) => `${name}-${info.project.name}-${info.repeatEachIndex}-${Math.random().toString(36).slice(2, 8)}`;
async function popup(page, tag) {
  await page.goto("/dev/index.html?nohint");
  await expect.poll(() => page.evaluate(() => !!document.querySelector("hacasa-nova")?.shadowRoot?.querySelector(".strip")), { timeout: 20000 }).toBe(true);
  // a camera of its own, so no card on the page shares its stream; camStream keeps only the path, so the tag is in it
  await page.evaluate(tag => { const el = document.querySelector("hacasa-nova");
    el.openPopup({ type: "camera", s: { entity_id: "camera.popup_test", state: "streaming", last_changed: new Date().toISOString(),
      attributes: { friendly_name: "Popup test", entity_picture: `/mjpeg/stall/100000/${tag}?x=1`, access_token: "abc", supported_features: 0 } } }); }, tag);
}

test("the camera popup shows a frame and renews its live stream every minute", async ({ page, request }, info) => {
  const tag = uid("popup-renew", info);
  await page.clock.install({ time: new Date("2026-12-24T12:00:00") });
  await popup(page, tag);
  await expect.poll(() => open(request, tag)).toBe(1);
  await expect.poll(() => page.evaluate(() => document.querySelector("hacasa-nova").shadowRoot.querySelector(".popup hcn-cam-snap")?.shadowRoot
    .querySelector("hcn-mjpeg:not(.next)")?.naturalWidth || 0)).toBeGreaterThan(0);
  await page.clock.runFor(61e3);
  await expect.poll(() => opened(request, tag)).toBe(2);   // a new connection…
  await expect.poll(() => open(request, tag)).toBe(1);     // …that replaced the old one
});

test("closing the camera popup ends its stream", async ({ page, request }, info) => {
  const tag = uid("popup-close", info);
  await popup(page, tag);
  await expect.poll(() => open(request, tag)).toBe(1);
  await page.evaluate(() => { document.querySelector("hacasa-nova").popup = null; });
  await expect.poll(() => open(request, tag)).toBe(0);
});
