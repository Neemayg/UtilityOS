// Content-Security-Policy for UtilityOS.
// connect-src 'self' is the privacy guarantee: the page cannot send data to any
// other origin. 'unsafe-inline' for scripts is required by Next.js static export
// (inline bootstrap scripts; nonces need a server). See docs/LIMITATIONS.md.
export const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self' data: blob:",
  "connect-src 'self'",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join("; ");
