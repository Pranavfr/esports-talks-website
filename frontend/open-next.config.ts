import { defineCloudflareConfig } from '@opennextjs/cloudflare'

export default defineCloudflareConfig({
  // Uses native Cloudflare D1 binding (`env.DB`) automatically via backend client.ts.
})
