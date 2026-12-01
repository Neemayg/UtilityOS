# UtilityOS Chrome extension

- **Per-tab volume:** click the UtilityOS icon to see every tab playing sound, each with a slider and Mute. Volumes reset when a tab closes.
- **Open UtilityOS from anywhere:** ⌘⇧1 (Mac) / Ctrl+Shift+1 — works even when Chrome isn't the front app, as long as Chrome is running. Change it at `chrome://extensions/shortcuts`.

## Install (developer mode, until it's on the Chrome Web Store)
1. Open `chrome://extensions` and turn on **Developer mode** (top right).
2. Click **Load unpacked** and choose this folder's `src` directory.
3. Pin the UtilityOS icon from the puzzle-piece menu.

## How volume works
A small script in each page multiplies the volume of `<audio>`/`<video>` elements (including ones created later and in same-origin frames) and routes Web Audio through a gain node. The page keeps seeing the volume it set itself, so sites' own sliders keep working. It needs access to all sites only for this; it reads nothing from pages and sends nothing anywhere.

Limits: volume can be lowered or muted, not boosted above 100%; audio inside cross-origin iframes that load before the extension, and protected (DRM) players, may not respond.

## Tests
`npm run e2e -w extension` loads the unpacked extension in Chromium and checks the real output volume.
