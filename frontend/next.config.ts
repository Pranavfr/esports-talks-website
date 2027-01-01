import fs from 'node:fs'
import path from 'node:path'
import type { NextConfig } from 'next'

const monorepoRoot = fs.existsSync(path.resolve(process.cwd(), 'frontend/package.json'))
  ? process.cwd()
  : path.resolve(process.cwd(), '..')

const rootEnv = path.resolve(monorepoRoot, '.env')
if (fs.existsSync(rootEnv)) {
  process.loadEnvFile(rootEnv)
}
const rootEnvLocal = path.resolve(monorepoRoot, '.env.local')
if (fs.existsSync(rootEnvLocal)) {
  process.loadEnvFile(rootEnvLocal)
}

const nextConfig: NextConfig = {
  ...(process.env.VERCEL ? {} : { output: 'standalone' }),
  turbopack: {
    root: monorepoRoot,
  },
  experimental: {
    inlineCss: true,
  },
  transpilePackages: ['@esportstalks/backend'],
  serverExternalPackages: ['pg', '@aws-sdk/client-s3'],
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: '**.r2.dev' },
      { protocol: 'https', hostname: '**.r2.cloudflarestorage.com' },
      { protocol: 'https', hostname: '**' },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*.(png|jpg|jpeg|svg|webp|ico|woff2)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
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
        ],
      },
    ]
  },
}

export default nextConfig
