import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export: `npm run build` writes a self-contained site to `out/`
  // that any static host can serve. No server, no API routes.
  output: "export",
  // GitHub Pages serves a project site under /<repo-name>; the deploy workflow sets BASE_PATH.
  basePath: process.env.BASE_PATH || undefined,
  // Emit `/orders/index.html` instead of `/orders.html`, which most static
  // hosts (GitHub Pages, Netlify, Cloudflare Pages, S3) resolve without rewrites.
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
