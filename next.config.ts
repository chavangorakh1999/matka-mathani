import type { NextConfig } from 'next';

// Frames and models are large and change rarely: browsers keep them for a week without asking, then
// keep serving the cached copy while they check for a new one in the background. A changed file shows
// up within a week (or on a hard refresh); give it a new name if it must show at once.
const longCache = 'public, max-age=604800, stale-while-revalidate=2592000';

// PAGES_BASE (set by scripts/deploy-pages.sh) builds a static export for GitHub Pages under that path,
// e.g. /matka-mathani. Pages can't send headers, so the cache rules apply only to `next start`.
const pagesBase = process.env.PAGES_BASE;

const nextConfig: NextConfig = pagesBase
  ? { reactStrictMode: true, output: 'export', basePath: pagesBase, trailingSlash: true, images: { unoptimized: true } }
  : {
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
