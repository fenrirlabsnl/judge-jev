import type { NextConfig } from "next";

// standalone: `next build` emits a self-contained server for the production image (see Dockerfile).
const nextConfig: NextConfig = {
  output: "standalone",
  experimental: { agentUpgrade: "security" },
};

export default nextConfig;
