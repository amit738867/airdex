import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
