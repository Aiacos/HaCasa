# Security

HaCasa Nova runs in the Home Assistant frontend with the rights of the logged-in user. It has no server part of its own and stores its settings in Home Assistant's per-user frontend storage.

## Reporting a vulnerability

Please **don't** open a public issue for security problems. Report them privately via **Security → Report a vulnerability** on this repository, or send a direct message to [@damianeickhoff](https://github.com/damianeickhoff).

You'll get a reply as soon as possible. Once a fix is released, the report can be made public with credit to you if you like.

## Supported versions

Only the latest release of HaCasa Nova receives fixes. HaCasa v2 (the [`legacy`](https://github.com/damianeickhoff/HaCasa/tree/legacy) branch) is no longer maintained.

## 🔒 Notes for this fork

- [x] No secrets in the repository; the TMDB key is entered by the user and stays in their Home Assistant settings.
- [x] Signed media addresses (`authSig`, 24 h) are renewed after 12 h, so a long-running panel does not keep retrying expired ones, which can trigger Home Assistant's IP ban.
- [x] Live camera streams are closed when they are not shown, so a panel does not hold camera connections it does not use.
- [ ] Review the three `unsafeHTML` uses in `src/sky.js` whenever their inputs change: today they only take internal weather keys and numbers.
