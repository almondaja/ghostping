import type { NextConfig } from "next";

// Static export: no server, no API routes, no env vars. Deploy dist on any static host (Vercel included).
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
