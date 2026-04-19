import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@anbu/core", "@anbu/firebase-storage"]
};

export default nextConfig;
