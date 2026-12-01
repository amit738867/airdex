import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentUpgrade: "security",
  },
  async redirects() {
    return [
      {
        source: "/transparency",
        destination: "/about",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
