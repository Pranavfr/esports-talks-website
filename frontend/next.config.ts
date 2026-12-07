import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'standalone',
  transpilePackages: ['@esportstalks/backend'],
  serverExternalPackages: ['postgres', '@aws-sdk/client-s3'],
  images: {
    unoptimized: true,
  },
}

export default nextConfig
