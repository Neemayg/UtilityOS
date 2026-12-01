# Architecture

## Principles
- **Local-only processing.** Files are processed in the browser (Web Worker). No server, no uploads.
- **Static site.** `next build` with `output: "export"` produces plain files hosted on Vercel.
- **Tools are plug-ins.** Each tool is a folder; adding one never touches existing tools.

## Layers
```
app/                      routes: /, /[slug] (one per tool), /history, /settings, /privacy, /open
src/ui/                   design system + shared components (ToolPage, DropZone, FileList, ResultPanel, SearchOverlay…)
src/core/registry/        ToolManifest types, registry, fuzzy search
src/core/jobs/            job state machine (job.ts), Web Worker (worker.ts), executor, useJob hook
src/core/storage/         IndexedDB via Dexie: history (30-day prune), favourites, recents, settings
src/core/output/          output naming "name (action).ext", saving (download / chosen folder / ZIP)
src/core/handoff/         in-memory hand-off of files between tool pages
src/tools/<cat>/<tool>/   manifest.ts · ui.ts · process.ts · process.test.ts
scripts/gen-sw.mjs        generates the offline service worker after build
```

## A tool
- `manifest.ts`: id, slug, name, description, category, icon, keywords, accepted MIME types, multiple, minFiles, `actionLabel`, `loadUI()`, `loadProcessor()`.
- `ui.ts(x)`: default options + optional `Options` React component (loaded on the page).
- `process.ts`: `run(files, options, ctx)` → `OutputFile[]`. Pure, no React/DOM; runs inside the worker. Throws `ToolError(message, fileName?)` for user-facing errors.

## Job flow
Tool page → `useJob` → `createJob` state machine → worker executor (`new Worker(new URL("./worker.ts"))`, Comlink) → `processor.run` → outputs (Blobs) back to the page → ResultPanel → download or write to folder. Cancel terminates the worker; leaving the page cancels.

## Privacy enforcement
CSP via `vercel.json` header and a `<meta>` fallback: `connect-src 'self'` blocks sending data to other origins; `form-action 'none'`; no third-party resources. History stores names and sizes only.

## Offline
`scripts/gen-sw.mjs` precaches every exported file under a content-hash version. Pages are cached under clean URLs; worker scripts are served as synthetic responses so their `#params` bootstrap fragment survives.
