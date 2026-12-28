import { app } from './api/app'
import { setD1Binding, type D1BindingLike } from './db/client'

export interface WorkerEnv {
  DB?: D1BindingLike
  [key: string]: unknown
}

export default {
  async fetch(
    request: Request,
    env: WorkerEnv,
    ctx: { waitUntil(promise: Promise<unknown>): void; passThroughOnException(): void }
  ): Promise<Response> {
    if (env.DB) {
      setD1Binding(env.DB)
    }
    for (const [key, value] of Object.entries(env)) {
      if (typeof value === 'string' && !process.env[key]) {
        process.env[key] = value
      }
    }
    return app.fetch(request, env, ctx as never)
  },
}
