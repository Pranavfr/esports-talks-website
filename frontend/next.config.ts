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

const nextConfig: NextConfig = {
  ...(process.env.VERCEL ? {} : { output: 'standalone' }),
  turbopack: {
    root: monorepoRoot,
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
}

export default nextConfig
