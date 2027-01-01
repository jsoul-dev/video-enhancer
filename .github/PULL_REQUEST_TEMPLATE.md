## Summary

<!-- Briefly describe what this pull request changes and why. -->

## Changes

-

## Verification

- [ ] `npm test` passes
- [ ] `npm run build` succeeds without TypeScript or Vite errors
- [ ] `npm run format` has been run on modified files
- [ ] Trusted Types CSP compliant — no `innerHTML`, `outerHTML`, `insertAdjacentHTML`, or `document.write` (DOM built via `h()` / `svgIcon()` in `src/utils/dom.ts`)
- [ ] Shadow DOM isolated — injected UI (custom player, Settings modal, toasts) does not leak CSS to or from host sites
- [ ] Tested on direct HTML5 `<video>`, YouTube `/embed/` iframes, and excluded hosts (regular `youtube.com` untouched) in Violentmonkey and/or Tampermonkey
- [ ] Updated `CHANGELOG.md` (if user-facing)
