/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // The persisted dev cache has caused valid routes to return 404 after a restart.
    turbopackFileSystemCacheForDev: false,
  },
};

export default nextConfig;
