import fs from 'node:fs'
import path from 'node:path'
import type { NextConfig } from 'next'

const rootEnv = path.resolve(process.cwd(), '../.env')
if (fs.existsSync(rootEnv)) {
  process.loadEnvFile(rootEnv)
}

const nextConfig: NextConfig = {
  ...(process.env.VERCEL ? {} : { output: 'standalone' }),
  transpilePackages: ['@esportstalks/backend'],
  serverExternalPackages: ['pg', '@aws-sdk/client-s3'],
  experimental: {
    cpus: 1,
    staticGenerationMaxConcurrency: 2,
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: '**.r2.dev' },
      { protocol: 'https', hostname: '**.r2.cloudflarestorage.com' },
    ],
  },
}

export default nextConfig
