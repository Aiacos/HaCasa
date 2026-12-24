# CLAUDE.md

Guidance for Claude Code in this clone of HaCasa Nova (upstream `damianeickhoff/HaCasa`, fork `Aiacos/HaCasa`).

## Project facts

- Lit 3 web component (panel + Lovelace card) for Home Assistant, bundled by esbuild (`build.mjs`) into `dist/hacasa-nova.js`.
- `npm run dev` builds into `dev/build/` (git-ignored); `dev/index.html` runs the panel against a mock home (`dev/mock-*.js`).
- CI (`.github/workflows/validate.yml`): `npm run i18n:check`, `npm run tokens:check`, `npm run build`, `mkdocs build --strict`.
- Upstream rules (`CONTRIBUTING.md`): one change per pull request, branch from `main`, never commit `dist/`, all UI text through `t()` with the Dutch text as key and an English value in `src/lang/en.js`, styling only through `--hc-*` theme tokens.
- Pull requests to upstream stay small and focused; larger restructuring lives in the fork.

## Constitution

These principles are mandatory for all work in this repository.

1. Prioritize code simplicity, quality, correctness, security, readability, and maintainability.
2. Plan the architecture before implementation, apply appropriate design patterns, and use object-oriented programming where it provides clear benefits without unnecessary complexity.
3. Research and verify SDKs, libraries, and APIs against official documentation before integrating them, and document relevant versions, constraints, and usage decisions.
4. Define and maintain meaningful testing standards, ensuring that automated tests and checks validate actual behavior, cover critical workflows and failure cases, and detect regressions rather than merely passing.
5. Implement automated debugging and validation workflows to identify issues, investigate root causes, verify fixes, and prevent recurring failures.
6. Automatically run formatting, linting, applicable type checks, compilation or build steps, and relevant tests before every commit, and resolve failures rather than bypassing checks.
7. Maintain consistent, useful, and reliable CI/CD pipelines that enforce quality standards, execute effective checks and tests, and prevent invalid changes from being merged or deployed.
8. Define performance requirements, measure relevant workloads, and optimize verified bottlenecks without compromising correctness or maintainability.
9. Maintain a consistent user experience across interfaces, interactions, terminology, feedback, and error handling.
10. Use subagents appropriately for clearly scoped tasks, with explicit responsibilities, sufficient context, and verification of their outputs.
11. Use Superpowers and Impeccable plugins and skills wherever available and appropriate to the task, and use the unslop skill, properly updating and refactoring existing components if needed. Pick UI sources by need:
    - Animation engines: motion.dev, animejs.com.
    - Component libraries already in use: bklit.com, kokonutui.com.
    - App UI and theming: daisyUI (daisyui.com), Tailwind CSS 4 plugin with semantic classes (btn, card, modal). Install the official skill with `npx skills add saadeghi/daisyui --agent claude-code --yes` and say "use daisyUI skill" in prompts; use daisyui.com/llms.txt or the Context7 / GitMCP servers for docs. Blueprint MCP is paid: use it only if a license is configured.
    - Animated components on shadcn/ui: Animate UI (animate-ui.com, MIT; `npx shadcn@latest add "https://animate-ui.com/r/<name>"`) and Vengeance UI (vengenceui.com, note the spelling; `npx shadcn@latest add https://www.vengenceui.com/r/<name>.json`) for hover, tooltip and scroll-driven marketing sections.
    - SaaS blocks and templates: Forge UI (forgeui.in), free tier plus Pro; do not use Pro assets without a license.
    - Single elements with no dependencies (buttons, loaders, toggles): Uiverse (uiverse.io, MIT). There is no npm package: copy the element and own the code.
    - Web + React Native: Uilora (uilora.com), has MCP support; check free vs paid before using.
    - Framer or React animated sections: Originkit (originkit.dev, beta), via its MCP plugin (vellum-ai/originkit; free API key needed to fetch source).
    - Particle heroes and backgrounds: AI Particle Simulator (particles.casberry.in), WebGL2 with code export.
    - Effect vocabulary to build with motion.dev / anime.js when no component fits: smooth loader, entrance/pixel reveal, parallax, hover card fan, 3D scroll-and-drag motion, liquid cursor reveal, particle assembly, 3D page flythrough, 3D product flip, grain dissolve, colour flood and brushstroke transitions, SDF smooth-min "glass" micro-interactions with spring physics.

    Prefer one library per project area, copy components in as editable source, and verify license and current install command on the library's docs before adding.
12. Write and continuously update technical and user documentation so that it accurately reflects the implementation, configuration, workflows, and known limitations.
13. Maintain TODO.md, SECURITY.md, and CHANGELOG.md as clear, concise, and easy-to-update documents, using checklists and references where appropriate while preserving each file's intended purpose; use STATUS.md to have a visual and clear way of the status of the project using progress bars and graphical elements.
14. Use consistent icons for corresponding sections across the README and other documentation.
15. Regularly clean up the repository, identify and remove dead code, unused dependencies, obsolete files, and redundant implementations, and verify that cleanup preserves expected behavior.

### How the constitution applies here

- Principle 11 lists libraries for React/Tailwind projects. HaCasa Nova is Lit with its own theme tokens and no runtime dependency beyond `lit`; upstream does not accept new runtime dependencies without discussion. Use those libraries only where a project area actually adopts them, not by default here.
- Principles 6 and 7 must not weaken upstream's checks: local hooks and fork CI add checks, they never replace `i18n:check`, `tokens:check` or the build.
