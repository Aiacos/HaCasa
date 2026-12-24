// A panel that is removed from the page must let go of its Home Assistant subscriptions: Home Assistant builds a new
// panel on every visit, and an old one that stays subscribed keeps re-rendering in the background (src/panel.js).
import { test, expect } from "@playwright/test";

test("removing the panel unsubscribes its template subscriptions", async ({ page }) => {
  await page.goto("/dev/index.html?nohint");
  await expect.poll(() => page.evaluate(() => !!document.querySelector("hacasa-nova")?.shadowRoot?.querySelector(".strip")), { timeout: 20000 }).toBe(true);
  const r = await page.evaluate(async () => {
    const el = document.querySelector("hacasa-nova"), conn = el.hass.connection, orig = conn.subscribeMessage.bind(conn);
    const live = new Set();
    conn.subscribeMessage = (cb, msg) => { const p = orig(cb, msg); if (msg.type !== "render_template") return p;
      const tok = {}; live.add(tok); return Promise.resolve(p).then(un => () => { live.delete(tok); return typeof un === "function" ? un() : undefined; }); };
    el._tplKey = null; el.subscribeTemplates();   // subscribe again, now through the counting wrapper
    await new Promise(ok => setTimeout(ok, 200));
    const before = live.size;
    el.remove();
    await new Promise(ok => setTimeout(ok, 200));
    return { before, after: live.size };
  });
  expect(r.before).toBeGreaterThan(0);
  expect(r.after).toBe(0);
});
