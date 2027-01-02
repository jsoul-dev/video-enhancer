# Video Enhancer Brand and Logo Guidelines

## 1. The Logo: Frame Cut

- **Idea**: A sculpted cinema squircle with a 45-degree top-right corner bevel, vertical quiet-gate bar, and exact 30-degree play wedge carved as true negative space (`fill-rule="evenodd"`).
- **Master files** (in `brand/logo/`):
  - **Primary symbol**: `video-enhancer-symbol.svg` (Studio Amber `#D97F08`, `256x256` master)
  - **Small-size / favicon cut**: `video-enhancer-symbol-small.svg` (widened quiet-gate bar and opened play cavity for `16-24 px` legibility)
  - **Reversed symbol**: `video-enhancer-symbol-reversed.svg` (pure white `#FFFFFF`, optically thinned ~3% against dark-background irradiation)
  - **App icons**: `video-enhancer-app-icon-dark.svg` (Lumen Amber `#F0A32E` on Obsidian Ink `#111317` tile, used as the userscript manager icon) and `video-enhancer-symbol-app-icon.svg`
  - **Horizontal lockups** (outlined vector paths, zero `<text>`): `video-enhancer-horizontal.svg` (light mode), `video-enhancer-horizontal-dark.svg` (dark mode), and `video-enhancer-horizontal-adaptive.svg` (auto-adapting via `@media (prefers-color-scheme: dark)` for `<img>`-only embeds like Greasy Fork)
  - **Stacked lockups**: `video-enhancer-stacked.svg` and `video-enhancer-stacked-dark.svg`
  - **Wordmark only**: `video-enhancer-wordmark.svg` and `video-enhancer-wordmark-dark.svg`
  - **One-colour variants**: `*-black.svg`, `*-white.svg`, `*-mono-d97f08.svg`, `*-mono-111317.svg`
  - **Web / PWA icon set**: `brand/logo/web-icons/` (`favicon.ico`, `favicon.svg`, `favicon-16/32/48.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `maskable-512.png`, `site.webmanifest`, `head-snippet.html`)

## 2. Clear Space

Maintain a minimum clear zone of `1 x u` around all sides of the symbol or lockup, where `u` equals the width of the carved vertical quiet-gate bar + play gap (~20% of symbol height, or the cap height of `V` in horizontal lockups). Keep text, borders, and neighboring icons outside this zone.

## 3. Minimum Size

| Version | Screen | Print | Notes |
| --- | --- | --- | --- |
| **Symbol** | `16 px` | `6 mm` | Use `video-enhancer-symbol-small.svg` (or `web-icons/favicon.svg`) below `28 px` |
| **Horizontal lockup** | `140 px` wide | `32 mm` wide | Below `140 px`, switch to the standalone symbol |
| **Stacked lockup** | `96 px` wide | `22 mm` wide | Use for square cards and social avatars |

## 4. Colour Palette

### Primary

| Name | HEX | RGB | CMYK (approx.) | Pantone (approx.) | Role |
| --- | --- | --- | --- | --- | --- |
| **Studio Amber** | `#D97F08` | `217, 127, 8` | `0 / 41 / 96 / 15` | `144 C` | Primary light-mode symbol (`3.00:1` non-text contrast on `#FFFFFF`, `6.19:1` on `#111317`) |
| **Lumen Amber** | `#F0A32E` | `240, 163, 46` | `0 / 32 / 81 / 6` | `137 C` | Dark-mode symbol, dark app icon, and Settings/player accent (`8.84:1` on `#111317`) |
| **Obsidian Ink** | `#111317` | `17, 19, 23` | `26 / 17 / 0 / 91` | `Black 6 C` | Primary dark canvas, dark app-icon tile, light-mode `Video` wordmark |
| **Elevated Charcoal** | `#181B21` | `24, 27, 33` | `27 / 18 / 0 / 87` | `433 C` | Settings inputs and elevated dark UI surfaces |

### Neutrals

| Name | HEX | RGB | Role |
| --- | --- | --- | --- |
| **Cloud White** | `#EEF0F6` | `238, 240, 246` | Dark-mode `Video` wordmark and primary UI text |
| **Slate (Light)** | `#5B6478` | `91, 100, 120` | Light-mode `Enhancer` wordmark |
| **Slate (Dark)** | `#95A0B5` | `149, 160, 181` | Dark-mode `Enhancer` wordmark |

*(CMYK and Pantone values are approximations; proof against physical swatches before print production.)*

### Approved Logo and Background Pairs

- **Light-mode lockup / symbol (`#D97F08`)** on pure white `#FFFFFF` or soft neutral `#F4F5F7`
- **Dark-mode lockup / dark app icon (`#F0A32E`)** on Obsidian Ink `#111317` or `#14171D`
- **Reversed white (`video-enhancer-symbol-reversed.svg`)** on Obsidian Ink `#111317` or deep charcoal surfaces
- **One-colour black (`*-black.svg`)** for print or monochrome UI contexts

## 5. Typography

- **Wordmark typeface**: **Plus Jakarta Sans**, Bold (700) for **Video** (`-0.025em` tracking) paired with Medium (500) for **Enhancer** (`-0.015em` tracking).
- **Licensing**: [SIL Open Font License 1.1](https://scripts.sil.org/OFL) (open-source, permitted for commercial and open-source brand marks). All shipped lockup SVGs contain **outlined vector paths** with zero `<text>` elements.
- **UI fallback stack**: `'Segoe UI', system-ui, -apple-system, sans-serif`.

## 6. Usage Don'ts

- Do not stretch, squash, rotate, or skew the mark or wordmark.
- Do not fill the carved quiet-gate bar or play wedge with an opaque colour; keep them as true transparent negative space (`fill-rule="evenodd"`).
- Do not add drop shadows, outer glows, gradients, or strokes to the master mark.
- Do not place the light-mode lockup on dark backgrounds (use `*-dark.svg` instead).
- Do not alter the wordmark spacing or substitute another font in lockups.

## 7. Handover and Maintenance Notes

- **Audit verification**: All symbol masters (`symbol`, `symbol-small`, `symbol-reversed`, `app-icon-dark`) passed `svg_audit.py` at `100/100` with zero warnings and pure path geometry (`fill-rule="evenodd"`). Horizontal lockups passed at `99/100` with outlined vector letterforms and zero `<text>` elements.
- **Trademark note**: Automated checks cannot guarantee legal trademark clearance. Perform a reverse image search and trademark database check before commercialising or registering the mark.
- **Source files**: [`brand/logo/`](./logo/) in [`jsoul-dev/video-enhancer`](https://github.com/jsoul-dev/video-enhancer).
