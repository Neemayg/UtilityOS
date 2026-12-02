<p align="center">
  <img src="docs/logo.svg" width="88" height="88" alt="UtilityOS logo">
</p>

<h1 align="center">UtilityOS</h1>

<p align="center">
  <strong>Private, everyday file tools that run entirely in your browser.</strong><br>
  PDF, image, text-recognition, audio and video tools — your files never leave your computer.
</p>

<p align="center">
  <a href="https://utilityos-alpha.vercel.app">Live site</a> ·
  <a href="docs/FEATURES.md">Features</a> ·
  <a href="docs/ARCHITECTURE.md">Architecture</a> ·
  <a href="docs/LIMITATIONS.md">Known limitations</a>
</p>

<p align="center">
  <img alt="Licence: MIT" src="https://img.shields.io/badge/licence-MIT-3d5afe">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000000">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6">
  <img alt="No uploads" src="https://img.shields.io/badge/uploads-none-22a06b">
</p>

---

## Overview

UtilityOS is an all-in-one collection of file utilities — the kind of tools people normally find on websites that upload documents to a server — rebuilt so that **every operation happens locally, inside the browser tab**. There are no accounts, no servers that receive files, no analytics and no tracking. Once a tool has been opened, it keeps working offline.

The project consists of two parts:

| Part | Description |
|---|---|
| **Website** (`web/`) | A static Next.js application containing all the tools. It can be installed as an app from Chrome and registers as an “Open with” handler for PDFs and images. |
| **Chrome extension** (`extension/`) | Adds per-tab volume control (for example, two YouTube tabs at different volumes) and a global keyboard shortcut that opens UtilityOS. |

<p align="center">
  <img src="docs/screenshots/home-light.png" width="49%" alt="UtilityOS home page in light mode">
  <img src="docs/screenshots/home-dark.png" width="49%" alt="UtilityOS home page in dark mode">
</p>

## Tools

### PDF
| Tool | What it does |
|---|---|
| Merge PDFs | Combine several PDFs into one, in any order. |
| Compress PDF | Make a PDF about 25%, 50% or 75% smaller (Light / Balanced / Strong) while keeping text sharp. |
| Organize PDF | Thumbnail view to reorder, rotate and delete pages across one or more PDFs. |
| Split PDF | Split into single pages, fixed-size chunks or custom ranges. |
| Extract or remove pages | Keep only the pages you need, or delete the ones you don't. |
| Rotate PDF | Rotate all pages or selected pages. |
| Edit PDF | Add text, highlights, freehand drawing, white-out and signatures; move, resize and undo. |
| Sign PDF | Draw or type a signature and place it on the document. |
| Fill PDF form | Fill text fields, checkboxes, dropdowns and radio buttons; optionally flatten. |
| Add page numbers | Choice of position, format and starting number. |
| Watermark PDF | Stamp text such as CONFIDENTIAL or DRAFT across every page. |
| Protect / Unlock PDF | Add or remove AES-256 password protection. |
| Images to PDF | Turn photos and scans into a single PDF (A4, Letter or fit-to-image). |

### Images
| Tool | What it does |
|---|---|
| Compress images | Size-targeted JPEG, WebP and PNG compression; location and camera data removed. |
| Convert images | Convert between JPG, PNG and WebP (also reads AVIF, GIF, BMP and more). |
| Resize images | By percentage or exact pixel dimensions. |

### Convert
| Tool | What it does |
|---|---|
| PDF to images | Export pages as JPG or PNG at 72, 150 or 300 DPI. |
| PDF to Word | Rebuild an editable `.docx` (headings, paragraphs, lists). |
| Word to PDF | Render a `.docx` in the browser and save it as a PDF. |
| Recognize text (OCR) | Turn scans and photos into searchable PDFs or plain text, with lighting correction for phone photos. |

### Audio and video
| Tool | What it does |
|---|---|
| Compress video | Size-targeted MP4 output using the computer's hardware encoder. |
| Convert video | MP4, WebM or MOV. |
| Trim video or audio | Visual start/end selection with playback of the selection. |
| Extract audio | Save a video's sound as M4A, WAV or OGG. |
| Convert audio | M4A, WAV or OGG (MP3 files are accepted as input). |
| Change volume | Normalise loudness or raise/lower by a fixed amount. |

### Workflows
Chain tools into repeatable sequences — for example *images → one PDF → compressed* — using ready-made presets or the visual builder. Workflows are saved in the browser.

## Privacy by design

Privacy is enforced technically, not just promised:

- **A strict Content Security Policy** (`connect-src 'self'`) prevents the page from sending data to any other origin, so files cannot be uploaded even by accident.
- **No third-party code at runtime.** No CDNs, analytics, fonts, ads or trackers. All processing engines (pdf.js, qpdf, Tesseract, encoders) are served from the site itself.
- **Processing happens in a Web Worker** inside the tab; inputs are read with the File API and results are saved straight back to the user's disk.
- **Only metadata is stored**, and only in the user's own browser: favourites, recent tools, settings and a 30-day history of file *names and sizes*. File contents are never stored. Everything can be cleared from Settings.
- **Offline support** through a custom service worker. Disconnect from the internet after opening a tool and it continues to work.

## Architecture

```
web/
  app/                    Next.js App Router pages (static export)
  src/core/
    registry/             Tool manifests, registry and fuzzy search
    jobs/                 Job state machine + Comlink Web Worker executor
    compress/             Shared size targets for all compressors
    storage/              IndexedDB (Dexie): history, favourites, settings, workflows
    output/, handoff/     File naming, saving, passing files between tools
    workflows/            Presets, step compatibility, persistence
  src/tools/<category>/<tool>/
    manifest.ts           Name, category, accepted types, lazy loaders
    ui.tsx                Options panel (or a full custom page)
    process.ts            Processing logic, runs in the worker
  src/ui/                 Design tokens, layout and shared components
  scripts/                Engine copying, service-worker generation, licence check
extension/                Manifest V3 extension (volume mixer, shortcut)
docs/                     Architecture, features, limitations, screenshots
```

Each tool is self-contained: a **manifest** describes it, a **UI module** renders its options, and a **processor** does the work in a Web Worker. The home page, search, drag-and-drop suggestions and workflows are generated from the manifests, so adding a tool never requires changes elsewhere. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for details.

### Technology

| Area | Libraries |
|---|---|
| Application | Next.js 16 (static export), React 19, TypeScript (strict) |
| PDF | pdf-lib (writing), pdf.js (rendering), qpdf compiled to WebAssembly (encryption) |
| Text recognition | tesseract.js with self-hosted LSTM models |
| Audio and video | Mediabunny on top of WebCodecs (hardware-accelerated) |
| Word documents | docx (writing), docx-preview (rendering) |
| Storage and UI | Dexie (IndexedDB), Comlink, cmdk, dnd-kit, Lucide icons, fflate |
| Testing | Vitest, Playwright (end-to-end, extension and live-site tests) |

## Getting started

**Requirements:** Node.js 22 or later and npm. Chrome or another Chromium browser is recommended (some features, such as saving directly to a folder and the extension, are Chromium-only).

```bash
git clone https://github.com/Neemayg/UtilityOS.git
cd UtilityOS
npm install
npm run dev -w web          # http://localhost:3000
```

### Useful commands

| Command | Purpose |
|---|---|
| `npm run build` | Production build: static site in `web/out`, with the offline service worker. |
| `npm test` | Unit tests (Vitest). |
| `npm run e2e` | Build, then run browser end-to-end tests (Playwright, Chromium) for the site and the extension. |
| `npm run licenses` | Fails if any production dependency has a GPL/AGPL or unknown licence. |

### Installing the Chrome extension (development)

1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select the `extension/src` folder.
3. The default shortcut to open UtilityOS is **⌘⇧1** (Ctrl+Shift+1 on Windows/Linux); change it at `chrome://extensions/shortcuts`.

See [extension/README.md](extension/README.md) for details.

### Deployment

The site is a fully static export and can be hosted anywhere. The reference deployment uses Vercel (`web/vercel.json` sets the security headers and the build command); any static host works as long as the same headers are applied.

## Adding a tool

1. Create a folder at `web/src/tools/<category>/<tool-name>/` containing `manifest.ts`, `ui.tsx` and `process.ts`, plus tests.
2. Register the manifest in `web/src/tools/index.ts`.

The tool automatically appears on the home page, in search and in drop suggestions, and can be used in workflows if it declares itself as a workflow step.

## Quality and testing

- **Unit tests** cover processing logic, geometry, compression targets and file-format handling.
- **End-to-end tests** drive every tool in a real browser — including a console-error audit of every page in light and dark mode.
- **Extension tests** load the unpacked extension and verify per-tab volume behaviour.
- **Live tests** run against the deployed site to verify security headers and real tool runs.
- Processed outputs are checked for correctness (for example, compressed PDFs are compared with the originals pixel by pixel).

## Known limitations

UtilityOS aims for results that are good rather than perfect where browsers impose limits — for example, PDF-to-Word conversion works best on single-column documents, OCR currently reads printed English only, and MP3 output is not offered. The complete list is maintained in [docs/LIMITATIONS.md](docs/LIMITATIONS.md).

## Contributing

Issues and pull requests are welcome. Please keep the core principles intact:

1. Files must never leave the user's device — no network requests to other origins.
2. Every tool must be independent and covered by tests.
3. Production dependencies must pass the licence check (no GPL/AGPL).

Run `npm test` and `npm run e2e` before opening a pull request.

## Acknowledgements

UtilityOS is built on excellent open-source work, including pdf.js (Mozilla), pdf-lib, qpdf, Tesseract and tesseract.js, Mediabunny, docx, docx-preview, Dexie, fflate, UPNG.js and Lucide.

## Licence

Released under the [MIT Licence](LICENSE). © 2026 Neemay Gupta.
