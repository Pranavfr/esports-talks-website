import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'drizzle-kit'

const rootEnv = path.resolve(process.cwd(), '../.env')
if (fs.existsSync(rootEnv)) {
  process.loadEnvFile(rootEnv)
}

const rawUrl = (process.env.DATABASE_URL ?? '').replace(/[?&]sslmode=require/, '')

export default defineConfig({
  schema: './src/db/schema/index.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: rawUrl,
    ssl:
      rawUrl.includes('supabase.co') || rawUrl.includes('supabase.com')
        ? { rejectUnauthorized: false }
        : undefined,
  },
})
