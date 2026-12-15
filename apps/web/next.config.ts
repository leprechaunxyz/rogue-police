import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Compile the shared OHLCV evidence helpers from the workspace package.
  transpilePackages: ["@rogue-police/forensics"],
  reactStrictMode: true,
};

initOpenNextCloudflareForDev();

export default nextConfig;
