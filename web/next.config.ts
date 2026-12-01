import type { NextConfig } from "next";

// Static export: the whole site is plain files. No server, no API routes.
const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  // Emscripten builds (qpdf) reference Node modules they never use in the browser.
  webpack: (config) => {
    config.resolve = config.resolve ?? {};
    config.resolve.fallback = { ...(config.resolve.fallback ?? {}), fs: false, path: false, crypto: false, process: false, module: false };
    return config;
  },
};

export default config;
