import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // output: 'export' を削除してAPI Routesを有効化
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
