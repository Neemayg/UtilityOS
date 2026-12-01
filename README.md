# UtilityOS

Private file tools that run **entirely in your browser** — nothing is uploaded. PDF and image tools now, audio/video later, plus a small Chrome extension for per-tab volume and a global shortcut.

- Live (unlisted until public release): https://utilityos-alpha.vercel.app (utilityos.vercel.app was taken)
- Docs: [Architecture](docs/ARCHITECTURE.md) · [Features](docs/FEATURES.md) · [Limitations](docs/LIMITATIONS.md)

## Repository
```
web/          Next.js static site (all tools)
extension/    Chrome extension (per-tab volume, global shortcut) — see extension/README.md
spikes/       throwaway experiments (Phase 0)
scripts/      runner.sh — build runner used during development with Claude
docs/         documentation
```

## Develop
Requires Node 22+.
```bash
npm install
npm run dev -w web        # http://localhost:3000
npm test                  # unit tests (Vitest)
npm run e2e               # build + end-to-end tests (Playwright, Chromium)
npm run licenses          # fails on GPL/AGPL/unknown production licences
npm run build             # static site in web/out (+ offline service worker; webpack build)
npm run spike:live        # smoke tests against the live site
```

## Add a tool
1. Create `web/src/tools/<category>/<tool>/` with `manifest.ts`, `ui.ts(x)`, `process.ts`, `process.test.ts`.
2. Add one line to `web/src/tools/index.ts`.
Home tiles, search, drop suggestions and the tool page come from the manifest automatically.

## Dependencies (production)
| Package | Purpose |
|---|---|
| next, react, react-dom | Framework; static export |
| pdf-lib | Create/modify PDFs (merge, split, images → PDF) |
| pdfjs-dist | Render PDF pages (thumbnails, PDF → images) — Phase 2 |
| comlink | Typed messaging with the processing Web Worker |
| dexie | IndexedDB storage (history, favourites, settings) |
| fflate | ZIP when a tool produces more than 3 files |
| cmdk | ⌘K command palette |
| @dnd-kit/* | Drag-to-reorder files |
| lucide-react | Icons (ISC) |
