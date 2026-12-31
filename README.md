<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./brand/logo/video-enhancer-horizontal-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./brand/logo/video-enhancer-horizontal.svg" />
    <img alt="Video Enhancer" src="./brand/logo/video-enhancer-horizontal.svg" width="360" />
  </picture>

  <p><strong>Auto-mute HTML5 and YouTube embed videos, force 1080p/highest quality on YouTube embeds, clean up native video controls, and manage excluded sites.</strong></p>

  <p>
    <a href="https://greasyfork.org/en/scripts/614018-video-enhancer"><img alt="Version" src="https://img.shields.io/badge/version-1.1.0-f0a32e?style=flat-square" /></a>
    <a href="https://greasyfork.org/en/scripts/614018-video-enhancer"><img alt="Greasy Fork" src="https://img.shields.io/badge/Greasy%20Fork-auto--synced-670000?style=flat-square" /></a>
    <a href="https://jsoul-dev.github.io/video-enhancer/"><img alt="GitHub Pages" src="https://img.shields.io/badge/GitHub%20Pages-direct%20install-2563eb?style=flat-square" /></a>
    <a href="https://github.com/jsoul-dev/video-enhancer/blob/main/LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-10b981?style=flat-square" /></a>
  </p>

  <p><sub>Zero runtime dependencies · Shadow DOM isolated UI · Trusted Types CSP compliant</sub></p>
</div>

## Installation

1. Install [Violentmonkey](https://violentmonkey.github.io/) or [Tampermonkey](https://www.tampermonkey.net/).
2. **Recommended**: [Install via Greasy Fork](https://greasyfork.org/en/scripts/614018-video-enhancer) (auto-synced via GitHub webhook).
3. **Direct mirror**: [Install via GitHub Pages](https://jsoul-dev.github.io/video-enhancer/) (`install.user.js` with `.meta.js` automatic updates) or download `video-enhancer.user.js` from [GitHub Releases](https://github.com/jsoul-dev/video-enhancer/releases).
4. Press `Alt+Shift+V` on any page or open the userscript manager menu to configure settings.

## Features

- **Auto-mute on load**: Mutes HTML5 `<video>` elements and YouTube `/embed/` iframes on load and during the opening settle window (configurable, default `1200 ms`), then hands volume control back. Preserves the underlying volume level so unmuting restores sound right away.
- **YouTube embed quality lock**: Automatically selects `1080p` (or `Highest available`, `2160p`, `1440p`, `720p`, or `Off`) inside YouTube embeds. Leaves regular `youtube.com` pages untouched.
- **Direct HTML5 video player modes**:
  - **Clean native controls** (default): Keeps the browser's built-in HTML5 controls while stripping Chromium's dark bottom gradient scrim.
  - **Custom overlay player**: Replaces native browser `<video controls>` with a transparent Shadow DOM overlay player (no bottom box or gradient, scrub timeline with hover timestamp preview, volume slider, playback speed menu, loop toggle, Picture-in-Picture, fullscreen, and keyboard shortcuts).
  - **Browser native**: Leaves native HTML5 video controls unchanged.
- **Excluded hosts and import/export**:
  - Exclude or re-enable the current site in one click from the userscript menu or Settings modal (`Alt+Shift+V`).
  - Subdomain matching is automatic (`twitch.tv` covers `*.twitch.tv`), and YouTube embeds respect their embedding parent site's exclusion.
  - Export full settings as JSON or a plain host list; import from a remote `.txt`/`.json` URL, by file drop, file picker, or pasting JSON / newline-separated URLs and domains (merge or replace).

## Development

```bash
npm install
npm run typecheck
npm run build
```

Built artifacts are emitted to `dist/video-enhancer.user.js` and `dist/video-enhancer.meta.js`.

## Project structure

```text
src/
  const.ts                    Defaults, storage keys, quality ladder, player modes
  main.ts                     Entry point, frame routing, cross-tab sync
  state/store.ts              GM storage persistence, normalization, import/export
  features/
    autoMute.ts               Auto-mute engine for HTML5 videos and YouTube embeds
    youtubeQuality.ts         YouTube embed quality controller
    customPlayer.ts           Shadow DOM overlay player for direct HTML5 videos
    nativePlayerFix.ts        Chromium native controls gradient removal
  styles/
    player.css                Custom overlay player styles
    native-fix.css            Native controls scrim override
    modal.css                 Settings modal and toast styles
  ui/
    modal.ts                  Settings modal (Playback, Excluded hosts, Import/Export)
    menu.ts                   Userscript manager menu commands and Alt+Shift+V shortcut
    toast.ts                  Status toast notifications
  utils/
    dom.ts                    Trusted Types safe DOM and SVG helpers
    host.ts                   Host normalization, subdomain matching, embed detection
    remoteImport.ts           Remote .txt/.json URL fetcher via GM_xmlhttpRequest
```

## License

MIT
