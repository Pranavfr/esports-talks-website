import { build } from 'esbuild'

await build({
  entryPoints: ['src/api/server.ts'],
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  packages: 'external',
  outfile: 'dist/vercel-bundle.mjs',
})
