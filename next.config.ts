import type { NextConfig } from 'next';

// Frames and models are large and change rarely: browsers keep them for a week without asking, then
// keep serving the cached copy while they check for a new one in the background. A changed file shows
// up within a week (or on a hard refresh); give it a new name if it must show at once.
const longCache = 'public, max-age=604800, stale-while-revalidate=2592000';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      { source: '/frames/:path*', headers: [{ key: 'Cache-Control', value: longCache }] },
      { source: '/models/:path*', headers: [{ key: 'Cache-Control', value: longCache }] },
      { source: '/hero/:path*', headers: [{ key: 'Cache-Control', value: longCache }] },
    ];
  },
};

export default nextConfig;
