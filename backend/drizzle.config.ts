import { defineConfig } from 'drizzle-kit'

try {
  process.loadEnvFile('../.env')
} catch {
  // Optional in CI or when env vars are pre-injected
}
try {
  process.loadEnvFile('../.env.local')
} catch {
  // Optional local overrides
}

export default defineConfig({
  schema: './src/db/schema/index.ts',
  out: './drizzle-d1',
  dialect: 'sqlite',
  driver: 'd1-http',
  dbCredentials: {
    accountId: process.env.CLOUDFLARE_ACCOUNT_ID || process.env.R2_ACCOUNT_ID || '',
    databaseId: process.env.D1_DATABASE_ID || '9c917044-f391-4a44-8f7f-1351a6cb5b32',
    token: process.env.CLOUDFLARE_API_TOKEN || '',
  },
})
