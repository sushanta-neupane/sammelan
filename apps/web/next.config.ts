import type { NextConfig } from 'next';
import { env } from '@/env';

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: env.API_URL.replace(/^https?:\/\//i, '').replace(
          /\/api$/,
          '',
        ),
      },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '7mb',
    },
  },
};

export default nextConfig;
