import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.SALPA_NEXT_DIST_DIR || ".next",
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
