import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'webstatic.aiproxy.vip',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'www.runninghub.cn',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
