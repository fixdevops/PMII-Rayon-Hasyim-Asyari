import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // Redirect URL lama /kegiatan → /hasyara
      {
        source: '/kegiatan',
        destination: '/hasyara',
        permanent: true,
      },
      {
        source: '/kegiatan/:slug*',
        destination: '/hasyara/:slug*',
        permanent: true,
      },
      // Redirect URL lama /news → /hasyara
      {
        source: '/news',
        destination: '/hasyara',
        permanent: true,
      },
      {
        source: '/news/:slug*',
        destination: '/hasyara/:slug*',
        permanent: true,
      },
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "ajlsffxxlvnzukevlcna.supabase.co",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
