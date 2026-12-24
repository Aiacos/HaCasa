// A panel that is removed from the page must let go of its Home Assistant subscriptions: Home Assistant builds a new
// panel on every visit, and an old one that stays subscribed keeps re-rendering in the background (src/panel.js).
import { test, expect } from "./fixtures.js";

async function open(page) {
  await page.goto("/dev/index.html?nohint");
  await expect.poll(() => page.evaluate(() => !!document.querySelector("hacasa-nova")?.shadowRoot?.querySelector(".strip")), { timeout: 20000 }).toBe(true);
  // count live render_template subscriptions: wrap the mock connection, then subscribe again through the wrapper
  await page.evaluate(async () => {
    const el = document.querySelector("hacasa-nova"), conn = el.hass.connection, orig = conn.subscribeMessage.bind(conn);
    const live = window.__tplLive = new Set();
    conn.subscribeMessage = (cb, msg) => { const p = orig(cb, msg); if (msg.type !== "render_template") return p;
      const tok = {}; live.add(tok); return Promise.resolve(p).then(un => () => { live.delete(tok); return typeof un === "function" ? un() : undefined; }); };
    el._tplKey = null; el.subscribeTemplates();
    await new Promise(ok => setTimeout(ok, 200));
  });
}
const live = page => page.evaluate(() => window.__tplLive.size);

test("removing the panel unsubscribes its template subscriptions", async ({ page }) => {
  await open(page);
  const r = await page.evaluate(async () => {
    const before = window.__tplLive.size, el = document.querySelector("hacasa-nova");
    el.remove();
    await new Promise(ok => setTimeout(ok, 200));
    return { before, after: window.__tplLive.size };
  });
  expect(r.before).toBeGreaterThan(0);
  expect(r.after).toBe(0);
});

test("a panel put back in the page subscribes again, once", async ({ page }) => {
  await open(page);
  const before = await live(page);
  expect(before).toBeGreaterThan(0);
  await page.evaluate(async () => { const el = document.querySelector("hacasa-nova"), parent = el.parentNode; el.remove(); await new Promise(ok => setTimeout(ok, 100)); parent.append(el); await new Promise(ok => setTimeout(ok, 300)); });
  expect(await live(page)).toBe(before);
});
