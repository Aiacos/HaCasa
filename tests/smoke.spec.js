// The mock home (dev/index.html) loads and renders without a page error.
import { test, expect } from "@playwright/test";

test("mock home loads without page errors", async ({ page }) => {
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  await page.goto("/dev/index.html?nohint");
  await expect.poll(() => page.evaluate(() => !!document.querySelector("hacasa-nova")?.shadowRoot?.querySelector(".strip")), { timeout: 20000 }).toBe(true);
  await page.waitForTimeout(2000);
  expect(errors).toEqual([]);
});
