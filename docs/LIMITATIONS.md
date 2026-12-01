# Known limitations

- **Inline scripts allowed in CSP.** Next.js static export embeds small inline bootstrap scripts; nonces need a server, so `script-src` includes `'unsafe-inline'`. The privacy guarantee (`connect-src 'self'`: no data can be sent to other sites) is unaffected.
- **Unlisted, not private.** Until public release the site has `noindex` but anyone with the URL can open it (Vercel's free plan can't password-protect the production domain).
- **Save-to-folder** needs Chrome or Edge (File System Access API). Other browsers download normally.
- **PDF thumbnails** in the file list show an icon for now; real page thumbnails arrive with the page tools (Phase 2).
- **Browser memory** limits very large inputs (multi-GB). Large-file guidance will be shown per tool.
- **Password-protected PDFs** must be unlocked first (password removal tool planned in Phase 5).
- **No per-app volume** for native Mac apps — only Chrome tabs, via the extension (Phase 3).
