# Feature inventory

## Done (Phase 1)
- [x] Static Next.js site, CSP privacy lock, noindex (unlisted)
- [x] Design system (Apple-style, light/dark/system)
- [x] Home: search + category tiles, favourites, recents, drop files → suggested tools
- [x] ⌘K / Ctrl+K search anywhere (synonyms, typo tolerant)
- [x] Shared tool page: drop/choose/paste, reorder (drag or buttons), errors, progress, cancel, result, "Use in another tool"
- [x] Background Web Worker job runner
- [x] Merge PDFs
- [x] History (30 days, names/sizes only), Settings (theme, save-to-folder, clear data), Privacy page
- [x] Offline support; installable app; Finder "Open With" file handling
- [x] Licence check (no GPL/AGPL)
- [x] Deployed (unlisted): https://utilityos-alpha.vercel.app — security headers verified live

## Done (Phase 2, 01 Dec 2026)
- [x] Compress PDF (real docs: 48 MB scan → 6.4 MB balanced / 3.3 MB strong; visually checked)
- [x] Images to PDF (A4/Letter/Fit, orientation, margins, EXIF rotation)
- [x] Split PDF · Extract/remove pages · Rotate PDF
- [x] PDF to images (JPG/PNG, 72/150/300 DPI)
- [x] PDF to Word (headings, paragraphs, bullets; scanned pages as images)
- [x] Word to PDF (preview + browser Save as PDF)
- [x] Compress images · Convert images · Resize images

## Done (Phases 3–4, 01 Dec 2026)
- [x] Organize PDF (thumbnail grid: drag/move, rotate, delete, multi-file)
- [x] Chrome extension: per-tab volume popup (slider + mute, frames, Web Audio, survives reload), global shortcut ⌘⇧1 to open UtilityOS
- [x] Workflows: 4 ready-made, builder with compatible-step filtering, saved in the browser, run with progress per step
- [x] Live-site smoke tests

## In progress
- [ ] Spike A5: video (WebCodecs vs ffmpeg.wasm)

## Planned
- Phase 5: PDF editing · Phase 6: Audio & video · Phase 7: smart image tools · Phase 8: public release
