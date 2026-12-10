import type { NextConfig } from "next";
const config: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  turbopack: { root: process.cwd() },
  images: { localPatterns: [{ pathname: "/media/**" }], formats: ["image/avif", "image/webp"] }, // AVIF is about 20% smaller than WebP on phones; browsers without it get WebP
  htmlLimitedBots: /.*/, // search tags are always in the page head
  experimental: { serverActions: { bodySizeLimit: "110mb" }, turbopackPluginRuntimeStrategy: "workerThreads" }, // Hostinger's build box blocks loopback TCP between Turbopack and its PostCSS workers
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ] }];
  },
};
export default config;
