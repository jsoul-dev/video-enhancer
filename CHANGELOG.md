# Changelog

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
