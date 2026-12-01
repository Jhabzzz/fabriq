import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export: the core app has no server. Hosts anywhere for $0.
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
