# Video Enhancer

Userscript for controlling HTML5 `<video>` elements and YouTube embeds across the web without altering normal `youtube.com` browsing.

## Features

- **Auto-mute on load**: Mutes HTML5 `<video>` elements and YouTube `/embed/` iframes on load and during the opening settle window (configurable, default `1200 ms`), then hands volume control back. Preserves the underlying volume level so unmuting restores sound right away.
- **YouTube embed quality lock**: Automatically selects `1080p` (or `Highest available`, `2160p`, `1440p`, `720p`, or `Off`) inside YouTube embeds. Leaves regular `youtube.com` pages untouched.
- **Direct HTML5 video player modes**:
  - **Custom overlay player** (default): Replaces native browser `<video controls>` with a Shadow DOM overlay player (no dark bottom gradient, scrub timeline with hover timestamp preview, volume slider, playback speed menu, loop toggle, Picture-in-Picture, fullscreen, and keyboard shortcuts).
  - **Clean native controls**: Keeps the browser's built-in HTML5 controls while stripping Chromium's dark bottom gradient scrim.
  - **Browser native**: Leaves native HTML5 video controls unchanged.
- **Excluded hosts and import/export**:
  - Exclude or re-enable the current site in one click from the userscript menu or Settings modal (`Alt+Shift+V`).
  - Subdomain matching is automatic (`twitch.tv` covers `*.twitch.tv`), and YouTube embeds respect their embedding parent site's exclusion.
  - Export full settings as JSON or a plain host list; import by file drop, file picker, or pasting JSON / newline-separated URLs and domains (merge or replace).

## Installation

1. Install [Violentmonkey](https://violentmonkey.github.io/) or [Tampermonkey](https://www.tampermonkey.net/).
2. Install from [GitHub Pages](https://jsoul-dev.github.io/video-enhancer/install.user.js) or download `video-enhancer.user.js` from [GitHub Releases](https://github.com/jsoul-dev/video-enhancer/releases).
3. Press `Alt+Shift+V` on any page or open the userscript manager menu to configure settings.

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
    logger.ts                 Optional console debug logging
```

## License

MIT
