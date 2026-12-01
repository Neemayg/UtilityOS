# Known limitations

- **Inline scripts allowed in CSP.** Next.js static export embeds small inline bootstrap scripts; nonces need a server, so `script-src` includes `'unsafe-inline'`. The privacy guarantee (`connect-src 'self'`: no data can be sent to other sites) is unaffected.
- **Unlisted, not private.** Until public release the site has `noindex` but anyone with the URL can open it (Vercel's free plan can't password-protect the production domain).
- **Save-to-folder** needs Chrome or Edge (File System Access API). Other browsers download normally.
- **PDF thumbnails** in the file list show an icon for now; real page thumbnails arrive with the page tools (Phase 2).
- **Browser memory** limits very large inputs (multi-GB). Large-file guidance will be shown per tool.
- **Password-protected PDFs** must be unlocked first (password removal tool planned in Phase 5).
- **No per-app volume** for native Mac apps — only Chrome tabs, via the extension (Phase 3).
- **PDF → Word** rebuilds text, headings and bullet lists. Multi-column pages interleave, tables become lines of text, bold/italic isn't kept, and scanned pages are inserted as pictures (OCR planned).
- **Compress PDF** leaves images in JPEG 2000, JBIG2, indexed or spot-colour formats untouched, so some PDFs shrink only a little.
- **HEIC photos** can't be opened in Chrome yet (Safari works).
- **Word → PDF** uses the browser's print dialog ("Save as PDF"); layouts can differ slightly from Word; old .doc files aren't supported.
- **Builds use webpack**, not Turbopack: Turbopack (Next 16.4) crashed/hung on this project's worker graph. Revisit on a later Next.js release.
- **Offline:** the app shell works offline after the first visit; pdf.js-based tools (PDF to images/Word, Organize) work offline after you have used one of them once online.
- **Extension volume** can lower or mute a tab, not boost it above 100%. DRM players and audio in cross-origin iframes may not respond. Chrome must be running for the global shortcut.
- **Workflows** can't include Word to PDF (it needs the print dialog) or produce outputs that the next step can't accept.
