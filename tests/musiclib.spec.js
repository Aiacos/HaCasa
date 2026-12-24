// Music Assistant's pictures come through an ingress session that has to be kept alive (src/integrations/musiclib.js).
// It is kept alive while the music is in use, then let go, so a panel that once showed the music page does not call
// the Supervisor every minute for as long as it stays open; using the music again opens a new session.
import { test, expect } from "./fixtures.js";
import { bundle, loadModule } from "./bundle.js";

let code;
test.beforeAll(async () => { code = await bundle("src/integrations/musiclib.js"); });

test("the ingress session is kept alive while used, let go when not, and opened again on use", async ({ page }) => {
  await loadModule(page, code);
  await page.evaluate(() => {
    window.calls = [];
    window.p = { config: {}, requestUpdate() {}, hass: { user: { is_admin: true }, states: {}, callWS: async m => {
      const ep = m.endpoint || m.type; window.calls.push(ep);
      if (ep === "/addons") return { addons: [{ slug: "abc_music_assistant", state: "started" }] };
      if (ep === "/addons/abc_music_assistant/info") return { ingress_url: "/api/hassio_ingress/xyz/" };
      if (ep === "/ingress/session") return { session: "s" + calls.length };
      return {}; } } };
  });
  const count = ep => page.evaluate(ep => calls.filter(c => c === ep).length, ep);
  await page.evaluate(() => lib.view(p, "artists"));
  await page.clock.runFor(5 * 60e3);
  expect(await count("/ingress/session")).toBe(1);
  expect(await count("/ingress/validate_session")).toBeGreaterThanOrEqual(4);   // kept alive while in use
  await page.clock.runFor(60 * 60e3);                                          // an hour without the music
  const idle = await count("/ingress/validate_session");
  await page.clock.runFor(30 * 60e3);
  expect(await count("/ingress/validate_session")).toBe(idle);                 // no more calls once let go
  expect(idle).toBeLessThan(25);
  await page.evaluate(() => lib.view(p, "artists"));                            // the music page again
  await page.clock.runFor(1000);
  expect(await count("/ingress/session")).toBe(2);
});
