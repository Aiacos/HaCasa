# 📊 Status: HaCasa Nova, Aiacos fork

Branch `aiacos/main` = upstream `main` (v3.2.0) + the fixes below + fork tooling. Updated 2026-12-24.

## 🧭 Overview

| Area | Progress | State |
|---|---|---|
| 🐛 Upstream fixes ready | `██████████` 6/6 | committed on `fix/*` branches, PRs not opened yet (GitHub login pending) |
| 📮 Upstream PRs / issues | `░░░░░░░░░░` 0/9 | texts ready, waiting for `gh auth login` |
| 🧪 Automated tests | `████░░░░░░` 7 tests | camera stream, smoke, panel lifecycle |
| 🔁 Pre-commit and CI | `████████░░` | hook active; fork CI runs once pushed |
| ⚡ Performance | `███░░░░░░░` | measured; bottleneck identified, not yet optimized |
| 📚 Docs (STATUS, TODO, CHANGELOG, SECURITY) | `████████░░` | this round |
| 🧹 Cleanup | `██░░░░░░░░` | first pass |

## 🐛 Fixes (branch → effect)

| Branch | Effect | Tested by |
|---|---|---|
| `fix/camera-live-reconnect` | live camera no longer freezes after 5 min; no connections left open; paused behind the screensaver | `tests/camsnap.spec.js` |
| `fix/still-behind-screensaver` | no animations under the screensaver | build + smoke |
| `fix/slideshow-stop-when-removed` | no invisible slideshow after a wake-up | build + smoke |
| `fix/template-subscriptions-on-disconnect` | a removed panel unsubscribes its templates | `tests/lifecycle.spec.js` |
| `fix/resign-photo-urls` | photos and posters keep working after 24 h | build + smoke |
| `fix/today-stats-refresh` | "today" statistics keep updating | build + smoke |

## ⚡ Performance (`npm run perf`, headless Chromium 1280×800, mock home, 10 s)

| Setting | fps | Frames > 33 ms | Long tasks |
|---|---|---|---|
| Default | 21 `████░░░░░░░░░░░░░░░░` | 205 | 0 |
| Performance mode | 60 `████████████████████` | 0 | 0 |
| Animations off | 59 `████████████████████` | 6 | 0 |

- Bundle import: 58 ms (120–150 ms with 6× CPU throttle). The 2.7 MB file is **not** the bottleneck.
- No long tasks: the cost is painting (live backdrop blur, animations), not JavaScript.
- Requirement for wall tablets: ≥ 30 fps on the home page. Today this needs Performance mode.

## 🧪 Test suite

`npm test` (= `npm run dev` + Playwright): **7 passed**. On upstream `main` 5 of the 7 fail, so the tests detect the bugs they cover.
