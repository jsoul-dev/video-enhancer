# Changelog

All notable changes to **Video Enhancer** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.1] - 2027-01-01

### Changed
- Replaced the native YouTube embed quality `<select>` with a dark-styled custom listbox dropdown matching the Settings modal theme.
- Vertically centered the radio buttons inside each **Direct HTML5 video player** card.
- Improved section hierarchy, divider, and spacing across the **Import / Export** tab and raised modal `max-height` so status banners fit without triggering outer scrollbars.

### Fixed
- Fixed Chromium custom scrollbar hover repaint glitches by using a subtle always-visible pill thumb that brightens on direct thumb hover/active.
- Disabled `<textarea>` resize in **Import / Export** to eliminate the clipped white corner handle artifact.

## [1.1.0] - 2026-12-31

### Added
- Designed and added the **Frame Cut** brand identity (`brand/logo/` and `brand/BRAND-GUIDELINES.md`), including optically refined symbol cuts, outlined Plus Jakarta Sans horizontal/stacked/wordmark lockups, monochrome variants, and a full web-icon and favicon set.

### Changed
- Replaced the placeholder userscript `@icon` with a self-contained inline SVG **Frame Cut** icon.
- Updated the README adaptive light/dark header and GitHub Pages install page with the new brand assets and favicons.

## [1.0.2] - 2026-12-31

### Added
- Added **Import from URL** in Settings (using `GM_xmlhttpRequest` with `fetch` fallback) to load `.txt` host lists or `.json` config bundles directly from raw GitHub URLs, Gists, or other HTTPS links.
- Automatically detects `.txt` and `.json` URLs pasted into the direct import box instead of adding the link's domain as an excluded host.

## [1.0.1] - 2026-12-31

### Changed
- Changed the default HTML5 video player mode to **Clean native controls**.
- Made the custom overlay player dock transparent and removed the center play button circle so the video stays unobstructed.
- Styled thin overlay-like scrollbars in the Settings modal.

### Removed
- Removed the default pre-populated excluded hosts list so new installs start empty, and replaced **Reset defaults** with **Clear all**.
- Removed console debug logging and its toggle from Settings.

## [1.0.0] - 2026-12-31

### Added
- Rewrote the monolithic `Auto Mute HTML5 Video` script into a modular TypeScript + Vite userscript (**Video Enhancer**).
- Added automatic YouTube embed quality selection (`1080p` default, plus `Highest available`, `2160p`, `1440p`, `720p`, or `Off`).
- Added a Shadow DOM custom overlay player for direct HTML5 `<video controls>` elements alongside a gradient-free native mode and untouched native mode.
- Added a Settings modal (`Alt+Shift+V`), userscript manager menu commands, one-click site exclusion, and JSON / plain-text import and export.

### Fixed
- Fixed auto-mute volume zeroing so unmuting restores sound immediately without dragging the volume slider up.
- Added YouTube embed API mute synchronization and parent-host exclusion checks for embeds.

[1.1.1]: https://github.com/jsoul-dev/video-enhancer/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/jsoul-dev/video-enhancer/compare/v1.0.2...v1.1.0
[1.0.2]: https://github.com/jsoul-dev/video-enhancer/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/jsoul-dev/video-enhancer/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/jsoul-dev/video-enhancer/releases/tag/v1.0.0
