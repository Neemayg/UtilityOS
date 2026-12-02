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

## Done (Phase 5, 02 Dec 2026)
- [x] Edit PDF: text, highlight, pen, white-out, signature; select/move/resize/delete, undo; output verified to match the preview (incl. rotated/cropped pages)
- [x] Sign PDF: draw or type a signature (not stored)
- [x] Fill PDF form (text, checkbox, dropdown, radio, list; optional flatten)
- [x] Add page numbers · Watermark PDF
- [x] Protect PDF (AES-256) · Unlock PDF (qpdf, WebAssembly, self-hosted)
- [x] Recognize text (OCR): scans/photos → searchable PDF or .txt; lighting correction for phone photos; ~1.4 s/page; English
- [x] Bug fix: "Use in another tool" now hands files to Organize/Edit/Fill
- [x] Polish pass: no console errors on any page (audited in light and dark), leave-page warning during jobs, 404/error pages

## Done (Phase 6, 02 Dec 2026)
- [x] Spike A5 decided: Mediabunny + WebCodecs (hardware-accelerated; no ffmpeg.wasm). 15 s 1080p → 720p MP4 in 2.2 s, 10.5 → 2.9 MB
- [x] Compress video (Light/Balanced/Strong; 1080p/720p/480p cap, never enlarges)
- [x] Convert video (MP4, WebM, MOV)
- [x] Trim video or audio (player, drag handles, typed times, play selection; handles recordings without stored duration)
- [x] Extract audio (M4A, WAV, OGG)
- [x] Convert audio (M4A, WAV, OGG; MP3 accepted as input). MP3 output dropped to avoid LGPL (Neemay, 02 Dec)
- [x] Change volume (normalize to −1 dBFS or ±20 dB) for audio and video sound

## Done (02 Dec 2026, compression rework)
- [x] All compressors aim at a size: Light ≈75%, Balanced ≈50%, Strong ≈25–30% (gentlest setting that reaches it)
- [x] PDF: visually lossless optimisation (rounded drawing numbers except matrices, max zip, duplicate merging, unused-object removal, tags/metadata removed on Balanced/Strong), then image shrinking by size search; optional "pages become pictures"; masks never re-encoded (bug found on GoodNotes highlights)
- [x] Images: quality search, then downscaling only if needed
- [x] Video: bitrate from target size, constant-bitrate encoding, automatic correction and resolution step-down
- [x] Verified: real PDFs pixel-compared to originals; real Chrome video ranges 66/48/27%

## In progress

## Planned
- Phase 7: smart image tools · Phase 8: public release
