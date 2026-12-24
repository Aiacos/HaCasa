# ✅ TODO: HaCasa Nova, Aiacos fork

## 📮 Upstream
- [ ] `gh auth login` on the server, then run `publish.sh`: fork, push the 6 `fix/*` branches, open the 6 PRs and 3 issues
- [ ] Follow up review comments on each PR
- [ ] Rebase `aiacos/main` on upstream after each merged PR

## 🐛 Fixes not yet sent
- [ ] Music library ingress keepalive never cleared (`src/integrations/musiclib.js` `newSession`): issue drafted
- [ ] `applyParts` and `stripEnd` run on every hass update (`src/panel.js` `updated`): issue drafted

## 🧪 Tests
- [ ] Screensaver: camera cards and `hcn-abs` stop while idle and start on wake
- [ ] Slideshow: a removed `<hcn-slides>` loads no more photos
- [ ] Signed photo addresses are signed again after 12 h (fake clock)
- [ ] "Today" statistics reload after 10 min (fake clock)

## ⚡ Performance
- [ ] Suggest Performance mode when a device draws below 30 fps (the panel can measure it, see `npm run perf`)
- [ ] Measure on the real wall tablet (RK3576) with `gfxinfo` before and after

## 🧹 Cleanup
- [ ] Remove the exports listed as unused in the cleanup pass, once confirmed with upstream (they may be used by themes or docs)

## 📚 Docs
- [ ] Keep `STATUS.md` numbers in step with `npm test` and `npm run perf`
