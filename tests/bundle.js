// Bundles one source module for the browser, so a spec can test it on its own (build.mjs's hcn:* modules are stubbed).
import { build } from "esbuild";

export async function bundle(entry) {
  const stubs = { name: "stubs", setup(b) { b.onResolve({ filter: /^hcn:/ }, a => ({ path: a.path, namespace: "stub" }));
    b.onLoad({ filter: /.*/, namespace: "stub" }, a => ({ contents: a.path === "hcn:langs" ? "export default { en: { meta: { name: \"English\", locale: \"en-GB\" }, default: {} } };" : "export default {}; export const TAGS = {};", loader: "js" })); } };
  const r = await build({ entryPoints: [entry], bundle: true, format: "esm", write: false, logLevel: "silent", plugins: [stubs], define: { __VERSION__: '"test"', __SUFFIX__: '""' } });
  return r.outputFiles[0].text;
}
/** opens a blank test page with a fake clock and the module as window.lib */
export async function loadModule(page, code) {
  await page.clock.install({ time: new Date("2026-12-24T12:00:00") });
  await page.goto("/tests/cam.html");
  await page.route("**/module-under-test.js", r => r.fulfill({ contentType: "text/javascript", body: code }));
  await page.evaluate(async () => { window.lib = await import("/module-under-test.js"); });
}
