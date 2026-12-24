# 📊 Status: HaCasa Nova, Aiacos fork

Branch `aiacos/main` = upstream `main` (v3.2.0) + the fixes below + fork tooling. Updated 2026-12-24.

## 🧭 Overview

| Area | Progress | State |
|---|---|---|
| 🐛 Upstream fixes ready | `██████████` 8/8 | 7 `fix/*` + 1 `perf/*` branch, PRs not opened yet (GitHub login pending) |
| 📮 Upstream PRs / issues | `░░░░░░░░░░` 0/9 (8 PRs, 1 issue) | texts ready, waiting for `gh auth login` |
| 🧪 Automated tests | `███████░░░` 18 tests (+9 in WebKit) | camera stream and popup (Chromium and WebKit), smoke, panel lifecycle, photos, music session, rest |
| 🔁 Pre-commit and CI | `████████░░` | hook active; fork CI runs once pushed |
| ⚡ Performance | `███████░░░` | bottleneck found (blur × endless animation); rest mode: 21 → 54 fps |
| 📚 Docs (STATUS, TODO, CHANGELOG, SECURITY) | `████████░░` | this round |
| 🧹 Cleanup | `██████░░░░` | 5 dead exports, 56 unused imports, dead local code (ESLint) |

## 🐛 Fixes (branch → effect)

| Branch | Effect | Tested by |
|---|---|---|
| `fix/camera-live-reconnect` | live camera (cards and popup) no longer freezes after 5 min; no connections left open, in WebKit (iPhone, iPad, Safari) too; nothing opened out of view or behind the screensaver | `tests/camsnap.spec.js`, `tests/campopup.spec.js` |
| `fix/still-behind-screensaver` | no animations under the screensaver | build + smoke |
| `fix/slideshow-stop-when-removed` | no invisible slideshow after a wake-up | build + smoke |
| `fix/template-subscriptions-on-disconnect` | a removed panel unsubscribes its templates | `tests/lifecycle.spec.js` |
| `fix/resign-photo-urls` | photos and posters keep working after 24 h; a failed signing is retried after a minute | `tests/photolib.spec.js` |
| `fix/today-stats-refresh` | "today" statistics keep updating | build + smoke |
| `fix/music-ingress-idle` | no Supervisor call every minute once the music is not used | `tests/musiclib.spec.js` |
| `perf/rest-decorative-motion` | decorative motion stops after a minute without a touch | `tests/rest.spec.js`, `npm run perf` |

## ⚡ Performance (`npm run perf`, headless Chromium 1280×800, mock home, 10 s)

| Setting | fps | Frames > 33 ms | Long tasks |
|---|---|---|---|
| Default | 21 `███████░░░░░░░░░░░░░` | 203 | 0 |
| At rest (no touch for 1 min) | 54 `██████████████████░░` | 32 | 0 |
| Performance mode | 60 `████████████████████` | 0 | 0 |
| Animations off | 59 `████████████████████` | 6 | 0 |

What costs the frames (`node tests/ablate.mjs`): backdrop blur off → 52 fps, all animations paused → 50, weather icons + sky paused → 46. Holiday decorations, page weather, live landscape, shadows or the background zoom alone: no change. Each frame an endless animation asks for re-blurs every glass card.

- Bundle import: 56 ms (120–150 ms with 6× CPU throttle). The 2.7 MB file is **not** the bottleneck.
- A hass update costs 17 ms with 4× CPU throttle: render 10 ms, `updated()` 3 ms (`fitRooms` 1.5, `applyParts` ~1, `stripEnd` 0.4). Not worth changing.
- Wall tablet (RK3576), at rest: app CPU 186 % → 90 %, WebView process 316 % → out of the top. The frames left follow the live camera (10 fps): each new camera frame re-blurs the cards (~85 ms).
- Requirement for wall tablets: ≥ 30 fps on the home page. Default needs rest or Performance mode.

## 🧪 Test suite

`npm test` (= `npm run dev` + Playwright): **17 passed**. Each fix test was seen failing on the code before it.

## 🏗️ Structure and refactoring

| Measure | Value |
|---|---|
| Source files (without translations) | 117 |
| Largest | `panel.js` 1400 lines, 106 methods; `styles.js` 1240 |
| Lines over 300 characters | 1045 (longest 6511) |
| Circular import chains (madge) | 76 |
| Duplicated blocks (jscpd, ≥ 8 lines) | 0 |
| ESLint correctness errors | 0 |

**Decision: no large refactor in the fork.** The dense one-line style and the big files are upstream's own, and upstream ships often (14 betas for 3.2). A fork-wide rewrite would make every upstream release a manual merge, and the fixes could no longer go back as small PRs. What pays instead:

- take out one responsibility at a time, with a test, when there is a reason to touch it (as `rest.js` came out of the panel);
- break circular imports where a shared helper sits in a big module (most chains run through `cards.js` and `settings.js`);
- keep the code clean with the ESLint pass and the tests, and send each improvement upstream.
