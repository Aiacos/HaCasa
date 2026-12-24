// Signed photo addresses (src/integrations/photolib.js): renewed after 12 h, and a failed signing is tried again soon
// instead of leaving the picture empty until the next renewal. Runs the module itself, bundled for the browser.
import { test, expect } from "./fixtures.js";
import { build } from "esbuild";

let code;
test.beforeAll(async () => {
  // build.mjs makes the hcn:* modules (icons, languages, fonts); they are not needed here
  const stubs = { name: "stubs", setup(b) { b.onResolve({ filter: /^hcn:/ }, a => ({ path: a.path, namespace: "stub" }));
    b.onLoad({ filter: /.*/, namespace: "stub" }, a => ({ contents: a.path === "hcn:langs" ? "export default { en: { meta: { name: \"English\", locale: \"en-GB\" }, default: {} } };" : "export default {}; export const TAGS = {};", loader: "js" })); } };
  const r = await build({ entryPoints: ["src/integrations/photolib.js"], bundle: true, format: "esm", write: false, logLevel: "silent", plugins: [stubs],
    define: { __VERSION__: '"test"', __SUFFIX__: '""' } });
  code = r.outputFiles[0].text;
});

async function load(page) {
  await page.clock.install({ time: new Date("2026-12-24T12:00:00") });
  await page.goto("/tests/cam.html");
  await page.route("**/photolib-under-test.js", r => r.fulfill({ contentType: "text/javascript", body: code }));
  await page.evaluate(async () => {
    window.lib = await import("/photolib-under-test.js");
    window.calls = []; window.fail = 0;
    window.p = { config: {}, requestUpdate() {}, hass: { callWS: async m => { window.calls.push(m.type);
      if (window.fail > 0) { window.fail--; throw new Error("offline"); }
      return m.type === "auth/sign_path" ? { path: m.path + "?authSig=" + Date.now() } : { url: "/signed/" + m.media_content_id + "?authSig=" + Date.now() }; } } };
  });
}

test("a photo whose first signing failed is signed again within a few minutes", async ({ page }) => {
  await load(page);
  await page.evaluate(() => { window.fail = 1; lib.photoUrl(p, "media-source://x/a.jpg"); });
  await page.clock.runFor(1000);
  expect(await page.evaluate(() => lib.photoUrl(p, "media-source://x/a.jpg"))).toBe("");   // failed: nothing yet
  await page.clock.runFor(3 * 60e3);
  await page.evaluate(() => lib.photoUrl(p, "media-source://x/a.jpg")); await page.clock.runFor(1000);
  expect(await page.evaluate(() => lib.photoUrl(p, "media-source://x/a.jpg"))).toContain("/signed/");
});

test("a thumbnail whose first signing failed is signed again within a few minutes", async ({ page }) => {
  await load(page);
  const x = { id: "media-source://x/b.jpg", thumb: "/api/thumb/b.jpg" };
  await page.evaluate(x => { window.fail = 1; lib.thumbUrl(p, x); }, x);
  await page.clock.runFor(1000);
  await page.clock.runFor(3 * 60e3);
  await page.evaluate(x => lib.thumbUrl(p, x), x); await page.clock.runFor(1000);
  expect(await page.evaluate(x => lib.thumbUrl(p, x), x)).toContain("authSig=");
});

test("a signed photo keeps its address, and is signed again after 12 h", async ({ page }) => {
  await load(page);
  await page.evaluate(() => lib.photoUrl(p, "media-source://x/c.jpg")); await page.clock.runFor(1000);
  const first = await page.evaluate(() => lib.photoUrl(p, "media-source://x/c.jpg"));
  expect(first).toContain("/signed/");
  await page.clock.runFor(11 * 3600e3);
  expect(await page.evaluate(() => lib.photoUrl(p, "media-source://x/c.jpg"))).toBe(first);
  await page.clock.runFor(2 * 3600e3);
  expect(await page.evaluate(() => lib.photoUrl(p, "media-source://x/c.jpg"))).toBe(first);   // the old one while signing again
  await page.clock.runFor(1000);
  expect(await page.evaluate(() => lib.photoUrl(p, "media-source://x/c.jpg"))).not.toBe(first);
});
