/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['poster.lk21.party', 'tv6.lk21official.cc'],
    // Or use remotePatterns for more control
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'poster.lk21.party',
      },
      {
        protocol: 'https',
        hostname: 'tv6.lk21official.cc',
      },
    ],
  },
};

export default nextConfig;