# ✅ TODO: HaCasa Nova, Aiacos fork

## 📮 Upstream
- [ ] `gh auth login` on the server, then run `publish.sh`: fork, push the 8 branches and `aiacos/main`, open 8 PRs and 1 issue
- [ ] Follow up review comments on each PR
- [ ] Rebase `aiacos/main` on upstream after each merged PR

## 🐛 Fixes
- [x] Music library ingress keepalive never cleared → `fix/music-ingress-idle`
- [x] ~~`applyParts` and `stripEnd` on every hass update~~ measured: ~1.5 ms of a 17 ms update at 4× CPU, not worth it
- [x] Failed first photo signing left the picture empty for 12 h → retry after a minute
- [x] Camera popup froze after 5 min → renewed every minute
- [x] Off-screen live card opened then closed a stream → waits for the observer
- [x] Pre-commit tested the working tree → checks a temporary copy of the index
- [x] Playwright could reuse a server from another checkout → never reused, `TEST_PORT`
- [ ] Wake from rest/screensaver: `hcn-abs` redraws in full once (may stutter on slow tablets); measure on the tablet
- [ ] `PH.signed`, `PX.sigAt`, `Slides._urls` grow without bound (like `PH.url` already does); harmless at tablet scale

## 🔎 To investigate
- [ ] Wall panel (Android WebView): now and then 3–6 extra camera streams open for 20–110 s and close together. Seen with the original 3.2.0 bundle too (Frigate log 2026-12-24 20:19:51), so not caused by the renewal; source not found yet

## 🧪 Tests
- [ ] Screensaver: camera cards and `hcn-abs` stop while idle and start on wake
- [ ] Slideshow: a removed `<hcn-slides>` loads no more photos
- [x] Signed photo addresses are signed again after 12 h (fake clock)
- [ ] "Today" statistics reload after 10 min (fake clock)

## ⚡ Performance
- [x] Rest: decorative motion stops after a minute without a touch (21 → 54 fps)
- [x] Measured on the real wall tablet (RK3576) with `gfxinfo` before and after
- [ ] A live camera card keeps re-blurring every card at its frame rate: offer a lower live fps, or a still behind the screensaver only
- [ ] Suggest Performance mode when a device draws below 30 fps (the panel can measure it, see `npm run perf`)

## 🏗️ Structure (see the refactoring note in STATUS.md)
- [ ] 76 circular import chains (e.g. cards.js → cards2.js → settings.js → addpanel.js → popups.js): break the cheap ones, e.g. move shared helpers out of cards.js
- [ ] `panel.js`: 1400 lines, 106 methods; take out one responsibility at a time, as `rest.js` did
- [ ] An ESLint correctness pass (no-undef, no-unused-vars, …) in CI: today clean

## 🧹 Cleanup
- [ ] Remove the exports listed as unused in the cleanup pass, once confirmed with upstream (they may be used by themes or docs)

## 📚 Docs
- [ ] Keep `STATUS.md` numbers in step with `npm test` and `npm run perf`

## WebKit (iPhone, iPad, Safari) keeps every MJPEG download open
Measured 2026-12-24 in Playwright WebKit: removing an `<img>`'s `src`, setting it to `""`, a data GIF or `about:blank`, or removing the element
does not end its multipart download. Each renewal and each closed camera popup leaves one connection open, up to Safari's 6 per host
(seen on an iPhone: 6 HA→Frigate streams that only ended when the app went to the background). What does end it in WebKit: removing an
`<iframe>` that holds the `<img>`, or aborting a `fetch()`. Fix to make: render the live stream in a small srcdoc iframe in `camsnap.js`
and the popup, removed to close. Tests: run `camsnap.spec.js` and `campopup.spec.js` under WebKit too (4 fail today).
