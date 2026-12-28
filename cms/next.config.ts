import fs from 'node:fs'
import path from 'node:path'
import type { NextConfig } from 'next'

const rootEnv = path.resolve(process.cwd(), '../.env')
if (fs.existsSync(rootEnv)) {
  process.loadEnvFile(rootEnv)
}
const rootEnvLocal = path.resolve(process.cwd(), '../.env.local')
if (fs.existsSync(rootEnvLocal)) {
  process.loadEnvFile(rootEnvLocal)
}

const nextConfig: NextConfig = {
  ...(process.env.VERCEL ? {} : { output: 'standalone' }),
  transpilePackages: ['@esportstalks/backend'],
  serverExternalPackages: ['pg', '@aws-sdk/client-s3'],
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: '**.r2.dev' },
      { protocol: 'https', hostname: '**.r2.cloudflarestorage.com' },
    ],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-Robots-Tag',
            value: 'noindex, nofollow',
          },
        ],
      },
    ]
  },
  async rewrites() {
    const backendUrl = (
      process.env.BACKEND_URL ||
      process.env.NEXT_PUBLIC_BACKEND_URL ||
      'http://localhost:4000'
    ).replace(/\/$/, '')
    return [
      {
        source: '/api/:path*',
        destination: `${backendUrl}/api/:path*`,
      },
    ]
  },
}

export default nextConfig
