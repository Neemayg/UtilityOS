# Phase 0 spike results

| Spike | Result | Decision |
|---|---|---|
| A1 Word → PDF | pending | |
| A2 PDF compression | **Pass** (01 Dec 2026) | Method A (re-encode embedded images, keep text) shipped as Compress PDF. Scan mode (rasterise pages) not needed yet. |
| A3 PDF → Word | pending | |
| A4 Extension (tab volume, shortcut) | pending | |
| A5 Video (WebCodecs vs ffmpeg.wasm) | pending | |

## A2 — PDF compression (real documents, Chrome, M-series Mac)
Method: decode JPEG/Flate image XObjects (RGB, Gray, CMYK, ICC 1/3/4), downscale to max edge, re-encode JPEG, replace only if ≥10% smaller; re-save with object streams. Presets: Low 2400 px / q0.80 · Balanced 1700 px / q0.65 · Strong 1200 px / q0.45. Pages preserved in all 30 runs; ≤ 4.4 s per file.

| Document type | Original | Low | Balanced | Strong |
|---|---|---|---|---|
| Large scan (exam papers) | 48 MB | −81% | −87% | −93% |
| Scan (question paper) | 763 KB | −14% | −71% | −89% |
| Scan (handwritten notes) | 7.1 MB | −6% | −50% | −77% |
| Slides (images) | 4.8 MB | kept | −46% | −73% |
| Slides | 3.0 MB | −51% | −51% | −51% |
| Slides (other image formats) | 3.4 MB | −3% | −3% | −3% |
| Colab export | 7.0 MB | −35% | −35% | −35% |
| Text notes | 315 KB | −47% | −47% | −47% |
| Text notes (already compact) | 68 KB | kept + note | kept + note | kept + note |
| Text + figures | 2.5 MB | −4% | −16% | −23% |

Gaps: images in JPX/JBIG2/Indexed/Separation colour spaces are left untouched (safety).

**Visual check (Strong, rendered with pdf.js): pass.** Scanned exam paper, question paper, handwritten notes and typeset notes with charts/tables/code are visually indistinguishable from the originals at screen size; no colour shifts or missing images.
