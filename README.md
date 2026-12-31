<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./brand/logo/video-enhancer-horizontal-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./brand/logo/video-enhancer-horizontal.svg" />
    <img alt="Video Enhancer" src="./brand/logo/video-enhancer-horizontal.svg" width="380" />
  </picture>

  <p><strong>Auto-mute web videos, lock 1080p on YouTube embeds, clean up HTML5 controls, and manage per-site exclusions — without touching normal <code>youtube.com</code> browsing.</strong></p>

  <p>
    <a href="https://greasyfork.org/en/scripts/614018-video-enhancer"><img alt="Version" src="https://img.shields.io/badge/version-1.1.0-f0a32e?style=flat-square" /></a>
    <a href="https://greasyfork.org/en/scripts/614018-video-enhancer"><img alt="Greasy Fork" src="https://img.shields.io/badge/Greasy%20Fork-recommended-670000?style=flat-square" /></a>
    <a href="https://jsoul-dev.github.io/video-enhancer/"><img alt="GitHub Pages" src="https://img.shields.io/badge/GitHub%20Pages-direct%20install-2563eb?style=flat-square" /></a>
    <a href="https://github.com/jsoul-dev/video-enhancer/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/jsoul-dev/video-enhancer/ci.yml?branch=main&label=CI&style=flat-square" /></a>
    <a href="https://github.com/jsoul-dev/video-enhancer/blob/main/LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-10b981?style=flat-square" /></a>
  </p>

  <p><sub>Zero runtime dependencies · Shadow DOM isolated UI · Trusted Types CSP compliant</sub></p>
</div>

---

## Installation

1. Install a userscript manager ([Violentmonkey](https://violentmonkey.github.io/) recommended; also compatible with [Tampermonkey](https://www.tampermonkey.net/)).
2. **Recommended — [Install via Greasy Fork](https://greasyfork.org/en/scripts/614018-video-enhancer)**: no login required, auto-synced with automatic updates.
3. Press `Alt+Shift+V` on any page — or open **Video Enhancer** from your userscript manager menu — to configure playback settings, player modes, and excluded hosts.

### Alternative Install Mirrors (all auto-update)
- **[GitHub Pages (Direct Install)](https://jsoul-dev.github.io/video-enhancer/)** — 1-click install directly from `install.user.js` with lightweight `.meta.js` automatic updates (no third-party site needed).
- **[GitHub Releases](https://github.com/jsoul-dev/video-enhancer/releases)** — versioned release archives and changelogs.

---

## Features

### Auto-Mute on Load
- **HTML5 `<video>` & YouTube `/embed/` Support**: Automatically mutes direct HTML5 videos and embedded YouTube iframes on load and throughout a configurable opening settle window (`200–4000 ms`, default `1200 ms`), then hands volume control straight back to you.
- **Volume-Preserving Unmute**: Preserves each video's underlying volume level instead of zeroing it out, so unmuting immediately restores sound without needing to drag the slider back up.
- **Leaves Regular YouTube Untouched**: Normal `youtube.com` pages are always ignored so your standard YouTube playback preferences stay intact.

### YouTube Embed Quality Lock
- Automatically selects **`1080p`** by default inside YouTube `/embed/` iframes, with selectable targets for `Highest available`, `2160p (4K)`, `1440p`, `1080p`, `720p`, or `Off (YouTube default)`.
- Synchronizes mute state through the YouTube embed player API and honors the embedding parent site's exclusion rule.

### Direct HTML5 Video Player Modes
Switch between three player modes at any time from Settings (`Alt+Shift+V`) or the userscript manager menu:

| Mode | Behavior |
| :--- | :--- |
| **Clean native controls** *(default)* | Keeps the browser's built-in HTML5 `<video controls>` while stripping Chromium's dark bottom gradient scrim. |
| **Custom overlay player** | Replaces native `<video controls>` with a transparent Shadow DOM overlay player featuring a scrub timeline with hover timestamp preview, volume slider, playback speed menu (`0.25x–2x`), loop toggle, Picture-in-Picture, fullscreen, and full keyboard shortcuts. |
| **Browser native** | Leaves the browser's native HTML5 video controls completely untouched. |

### Excluded Hosts & Import / Export
- **One-Click Site Exclusion**: Exclude or re-enable the current site instantly from the userscript menu or the Settings modal header.
- **Automatic Subdomain & Embed Inheritance**: Adding `twitch.tv` automatically covers `*.twitch.tv`, and YouTube embeds inherit their parent page's exclusion status.
- **Flexible Import & Export**: Export full settings as JSON or a plain host list; import via **Merge** or **Replace** from a remote `.txt`/`.json` URL (`GM_xmlhttpRequest` with `fetch` fallback), file drag-and-drop, file picker, or direct paste.
- **Example Remote Host List**: See the [`hosts` branch](https://github.com/jsoul-dev/video-enhancer/tree/hosts) for a ready-to-copy / ready-to-import `excluded-hosts.txt` template.

### Cross-Tab Sync & Privacy
- **Native Userscript Storage**: Persists configuration via `GM_getValue` / `GM_setValue` with real-time cross-tab synchronization (`GM_addValueChangeListener`) and automatic Violentmonkey Cloud Sync support.
- **Zero Telemetry & Strict CSP Safety**: No external runtime dependencies, no tracking, Shadow DOM isolated UI, and zero `innerHTML`/`outerHTML` usage for full Trusted Types CSP compliance.

---

## Keyboard Shortcuts

### Global
| Shortcut | Action |
| :--- | :--- |
| `Alt + Shift + V` | Open / close the Settings modal |

### Custom Overlay Player *(when focused)*
| Shortcut | Action |
| :--- | :--- |
| `Space` / `K` | Play / pause |
| `M` | Mute / unmute |
| `F` | Toggle fullscreen |
| `L` | Toggle loop |
| `←` / `→` | Seek backward / forward 5 seconds |
| `↑` / `↓` | Increase / decrease volume by 5% |
| `0` – `9` | Jump to 0% – 90% of video duration |
| `Home` / `End` | Jump to start / end *(on timeline slider)* |
| `Esc` | Close playback speed menu |

---

## Greasy Fork Auto-Sync Setup

Because this repository publishes clean, unminified bundles to the `dist` branch via [publish.yml](.github/workflows/publish.yml) and omits `@updateURL` / `@downloadURL` in the Greasy Fork artifact, it is ready for Greasy Fork auto-sync out of the box:

- **Script sync URL**: `https://raw.githubusercontent.com/jsoul-dev/video-enhancer/dist/video-enhancer.user.js`
- **Additional info (README) sync URL**: `https://raw.githubusercontent.com/jsoul-dev/video-enhancer/main/README.md`
- **Auto-sync**: Enable the Greasy Fork GitHub webhook so releases sync automatically.

---

## Architecture & Development

Written in strict TypeScript and modular CSS, bundled with **Vite** and **`vite-plugin-monkey`** — with **zero external runtime dependencies** and **zero `innerHTML` usage**:

```text
src/
├── main.ts                      # Entry point, frame routing, cross-tab sync
├── const.ts                     # Defaults, storage keys, quality ladder, player modes
├── typings/
│   └── index.ts                 # Shared TypeScript interfaces
├── state/
│   └── store.ts                 # GM storage persistence, normalization, import/export
├── features/
│   ├── autoMute.ts              # Auto-mute engine for HTML5 videos and YouTube embeds
│   ├── youtubeQuality.ts        # YouTube embed quality controller
│   ├── customPlayer.ts          # Shadow DOM overlay player for direct HTML5 videos
│   └── nativePlayerFix.ts       # Chromium native controls gradient removal
├── styles/
│   ├── player.css               # Custom overlay player styles
│   ├── native-fix.css           # Native controls scrim override
│   └── modal.css                # Settings modal and toast styles
├── ui/
│   ├── modal.ts                 # Settings modal (Playback, Excluded hosts, Import / Export)
│   ├── menu.ts                  # Userscript manager menu commands and Alt+Shift+V shortcut
│   └── toast.ts                 # Status toast notifications
└── utils/
    ├── dom.ts                   # Trusted Types safe DOM and SVG helpers
    ├── host.ts                  # Host normalization, subdomain matching, embed detection
    └── remoteImport.ts          # Remote .txt/.json URL fetcher via GM_xmlhttpRequest
```

### Commands

```bash
# Install dependencies
npm install

# Start Vite dev server (live reload in Violentmonkey)
npm run dev

# Run unit tests
npm test

# Type-check & build dist/video-enhancer.user.js + dist/video-enhancer.meta.js
npm run build

# Type-check only / format source files
npm run typecheck
npm run format
```

### Releases

Release notes for `v*` tags are automatically extracted from the matching `## [x.y.z]` section in [CHANGELOG.md](CHANGELOG.md) by [publish.yml](.github/workflows/publish.yml) when creating GitHub Releases.

---

## Other Projects

| Project | Description |
| :--- | :--- |
| [**Messenger Enhancer**](https://github.com/jsoul-dev/messenger-enhancer) | Modern visual redesign and power-user productivity suite for Facebook Messenger — curated themes, pinned chats, custom folders, formatting tools, bulk unsend, Zen mode, and cloud sync. |
| [**nHentai Page Badges**](https://github.com/jsoul-dev/nhentai-page-badges) | Clean page-count badges (`123P`) for nHentai gallery cards — zero-request passive extraction, Svelte 5 hydration-safe, and cross-tab rate-limit aware. |

---

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting a pull request.

## License

Released under the [MIT License](LICENSE).
