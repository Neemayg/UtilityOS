import type { NextConfig } from "next";

// Static export: the whole site is plain files. No server, no API routes.
const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default config;
