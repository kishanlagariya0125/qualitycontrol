import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
