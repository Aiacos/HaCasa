// Shared test setup: every test fails if the page throws (pageerror), whatever it checks itself.
import { test as base, expect } from "@playwright/test";

export const test = base.extend({
  page: async ({ page }, use) => {
    const errors = []; page.on("pageerror", e => errors.push(e.message));
    await use(page);
    expect(errors, "page errors").toEqual([]);
  },
});
export { expect };
