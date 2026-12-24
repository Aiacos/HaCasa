# Fork quality baseline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the fork `Aiacos/HaCasa` the constitution's quality baseline (tests, pre-commit checks, CI, status docs, cleanup) on top of the six upstream fixes, without diverging from upstream's code style.

**Architecture:** An integration branch `aiacos/main` = upstream `main` + the six `fix/*` branches + fork-only files. Fork-only tooling lives in new files (`tests/`, `.githooks/`, `.github/workflows/fork-tests.yml`, `STATUS.md`, `TODO.md`) so upstream merges stay conflict-free. Tests drive the real bundle (`npm run dev` → `dev/build/hacasa-nova.js`) in Chromium through Playwright, against the existing mock home (`dev/index.html`) and a local MJPEG server.

**Tech Stack:** Lit 3, esbuild 0.28, Node 22+, `@playwright/test` (dev dependency, fork only), Chromium.

**Spec:** `CLAUDE.md` (Constitution) and the measurements below.

## Global Constraints

- Upstream rules from `CONTRIBUTING.md` hold in the fork too: UI text via `t()`, styling via `--hc-*` tokens, never commit `dist/`.
- No new runtime dependency. Dev dependencies only in the fork.
- Existing checks stay: `npm run i18n:check`, `npm run tokens:check`, `npm run build`.
- No repo-wide reformat: upstream has no formatter/linter, and adopting one would rewrite every file and break merges. Principle 6 is met by the checks that exist plus tests; a formatter is a decision for upstream.

## Measured baseline (2026-12-24, headless Chromium, 1280×800, mock home)

| Workload | Result |
|---|---|
| Import of `dist/hacasa-nova.js` (2.7 MB) at 6× CPU throttle | 120–150 ms: **not** a bottleneck |
| Mock home, default settings, 10 s | 21 fps, 207 frames > 33 ms, 0 long tasks |
| Same, Performance mode on | 60 fps, 0 frames > 33 ms |
| Same, animations off | 58 fps, 10 frames > 33 ms |

Conclusion: jank is paint/compositing (backdrop blur, animations), not JavaScript. Performance work targets rendering, guarded by a repeatable measurement (`npm run perf`).

## Review Focus

- A camera live stream that ends cleanly must reconnect without a blank frame.
- A panel removed from the page must leave no running intervals and no template subscriptions.
- The screensaver must stop camera downloads and background animations, and everything must restart on wake.
- Tests must fail on the old code (run each new test once against upstream `main` to prove it detects the bug).
- The mock home must load without `pageerror` in every test run.

---

### Task 1: Integration branch

**Files:** `CLAUDE.md` (exists), merge commits only.

- [ ] Create `aiacos/main` from `main`, merge the six `fix/*` branches, commit `CLAUDE.md` and this plan.
- [ ] Run `npm run dev && npm run i18n:check && npm run tokens:check` → all OK.

### Task 2: Test harness and tests

**Files:**
- Create: `playwright.config.js`, `tests/server.mjs` (static files + MJPEG endpoints `?mode=end|stall|ok`), `tests/camsnap.spec.js`, `tests/smoke.spec.js`, `tests/lifecycle.spec.js`
- Modify: `package.json` (`"test": "npm run dev && playwright test"`, dev dependency `@playwright/test`)

**Interfaces:** `tests/server.mjs` exports `start(port) -> Promise<{ url, close() }>`; used by `playwright.config.js` `webServer`.

- [ ] `camsnap.spec.js`: "live stream renews after the stream ends" (stream ends after 2 s, `LIVE_RENEW` overridden through a `renew` property → after 5 s an `<img>` is still updating: its `src` changed and `naturalWidth > 0`); "paused closes the stream and resumes" (`paused = true` → no `<img>`; `false` → one `<img>` within 2 s).
- [ ] `smoke.spec.js`: "mock home loads without page errors" (no `pageerror`, `hacasa-nova` has a shadow root with `.strip`).
- [ ] `lifecycle.spec.js`: "removing the panel unsubscribes templates and clears intervals" (wrap `hass.connection.subscribeMessage` and `setInterval/clearInterval` in the page before load; remove the element; active template subscriptions → 0, intervals created by the panel → cleared).
- [ ] Prove detection: each spec fails on upstream `main` (`git stash`-free: run against a `main` build in `dev/build-main/`).
- [ ] Commit.

### Task 3: Pre-commit hook

**Files:** Create `.githooks/pre-commit`; modify `package.json` (`"prepare": "git config core.hooksPath .githooks"`, `"check": "npm run i18n:check && npm run tokens:check && npm run dev"`).

- [ ] Hook runs `npm run check` and `npx playwright test` when staged files touch `src/` or `tests/`; non-zero exit blocks the commit.
- [ ] Verify: a commit with a deliberate `t()` key missing in `en.js` is blocked.
- [ ] Commit.

### Task 4: Fork CI

**Files:** Create `.github/workflows/fork-tests.yml` (on push/PR to `aiacos/main`: `npm ci`, `npx playwright install --with-deps chromium`, `npm test`).

- [ ] Commit (runs on the fork once pushed).

### Task 5: Performance measurement

**Files:** Create `tests/perf.mjs` (the baseline script above, prints JSON); `package.json` `"perf": "npm run dev && node tests/perf.mjs"`.

- [ ] Output matches the baseline table within noise; documented in `STATUS.md`.
- [ ] Commit.

### Task 6: Status, TODO, changelog

**Files:** Create `STATUS.md` (progress bars per area, the perf table), `TODO.md` (checklist, links to upstream PRs/issues); modify `CHANGELOG.md` (an "Unreleased (fork)" section at the top).

- [ ] Commit.

### Task 7: Cleanup

**Files:** as found.

- [ ] List exported symbols never imported anywhere (`tests/` script, not committed if one-off); remove only those that are confirmed dead by grep across `src/`, `dev/` and `docs/`.
- [ ] `npm test` and `npm run perf` still pass; commit.
