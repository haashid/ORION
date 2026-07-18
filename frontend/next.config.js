/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  env: {
    CESIUM_BASE_URL: '/cesium',
  },
  webpack: (config) => {
    config.resolve.fallback = { fs: false };
    config.externals = [...(config.externals || []), { cesium: 'Cesium' }];
    return config;
  }
};

module.exports = nextConfig;
