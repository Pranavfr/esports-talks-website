import fs from 'node:fs'
import path from 'node:path'
import type { NextConfig } from 'next'

const rootEnv = path.resolve(process.cwd(), '../.env')
if (fs.existsSync(rootEnv)) {
  process.loadEnvFile(rootEnv)
}

const nextConfig: NextConfig = {
  output: 'standalone',
  transpilePackages: ['@esportstalks/backend'],
  serverExternalPackages: ['postgres', '@aws-sdk/client-s3'],
  images: {
    unoptimized: true,
  },
}

export default nextConfig
