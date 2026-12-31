# Changelog

## 1.1.0

- Replaced the placeholder icon with the **Frame Cut** brand identity (`brand/logo/` and `brand/BRAND-GUIDELINES.md`), including optically refined symbol cuts, outlined Plus Jakarta Sans horizontal/stacked/wordmark lockups, monochrome variants, and a full web-icon / favicon set.
- Updated the userscript manager icon, README light/dark logo header, and GitHub Pages install page with the new brand assets.

## 1.0.2

- Added Import from URL in Settings (using `GM_xmlhttpRequest` with `fetch` fallback) to load `.txt` host lists or `.json` config bundles directly from raw GitHub URLs, Gists, or other HTTPS links.
- Automatically detects `.txt` and `.json` URLs pasted into the direct import box instead of adding the link's domain as an excluded host.

## 1.0.1

- Changed default HTML5 video player mode to `Clean native controls`.
- Made the custom overlay player dock transparent and removed the center play button circle so the video stays unobstructed.
- Removed the default pre-populated excluded hosts list so new installs start empty, and replaced Reset defaults with Clear all.
- Removed console debug logging and its toggle from Settings.
- Styled thin overlay-like scrollbars in the Settings modal.

## 1.0.0

- Rewrote the monolithic `Auto Mute HTML5 Video` script into a modular TypeScript + Vite userscript (`Video Enhancer`).
- Fixed auto-mute volume zeroing so unmuting restores sound without dragging the volume slider up, added YouTube embed API mute sync, and added parent-host exclusion checks for embeds.
- Added automatic YouTube embed quality selection (`1080p` default, plus `Highest available`, `2160p`, `1440p`, `720p`, or `Off`).
- Added a Shadow DOM custom overlay player for direct HTML5 `<video controls>` elements alongside a gradient-free native mode and untouched native mode.
- Added a Settings modal (`Alt+Shift+V`), userscript manager menu commands, one-click site exclusion, and JSON / plain-text import and export.
