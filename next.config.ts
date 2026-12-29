import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    '/*': ['./assets/fonts/*.ttf'],
  },
  experimental: {
    serverActions: {
      // Keep the action below Vercel's default 4.5 MB function request limit.
      bodySizeLimit: '4mb',
    },
  },
  images: {
    localPatterns: [
      {
        pathname: '/photos/view/**',
        search: '?variant=stamped',
      },
      {
        pathname: '/photos/view/**',
        search: '?variant=original',
      },
    ],
  },
};

export default nextConfig;
