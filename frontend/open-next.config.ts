import { defineCloudflareConfig } from '@opennextjs/cloudflare'
import r2IncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache'

export default defineCloudflareConfig({
  // Uses R2 incremental cache across Worker isolates + native D1 binding (`env.DB`) via client.ts.
  incrementalCache: r2IncrementalCache,
})
