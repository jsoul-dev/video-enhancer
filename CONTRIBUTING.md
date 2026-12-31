# Contributing to Video Enhancer

Thank you for contributing to **Video Enhancer**.

## Development setup

1. Fork and clone the repository:
   ```bash
   git clone https://github.com/jsoul-dev/video-enhancer.git
   cd video-enhancer
   npm install
   ```
2. Start the Vite dev server for live userscript reload:
   ```bash
   npm run dev
   ```
3. Run type-checking and build production artifacts:
   ```bash
   npm run build
   ```

## Guidelines

- **Trusted Types CSP compliance**: Never use `innerHTML`, `outerHTML`, `insertAdjacentHTML`, or `document.write`. Build DOM elements through `h()` and `svgIcon()` in `src/utils/dom.ts`.
- **Shadow DOM isolation**: Mount injected UI (custom player overlay, Settings modal, and toasts) inside Shadow DOM roots so host site styles cannot break the controls and userscript CSS cannot leak onto host sites.
- **Formatting and checks**: Run `npm test`, `npm run format`, and `npm run build` before opening a pull request.
- **Changelog**: Document user-facing changes in `CHANGELOG.md` under `## [x.y.z] - YYYY-MM-DD` ([Keep a Changelog](https://keepachangelog.com/en/1.1.0/)). GitHub Release notes for `v*` tags are automatically extracted from `CHANGELOG.md`.
- **Commit messages**: Follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`).
