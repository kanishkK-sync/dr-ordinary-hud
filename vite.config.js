import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'

// Use the same global response headers in browser tests as on Cloudflare Pages.
const policy = readFileSync(new URL('./public/_headers', import.meta.url), 'utf8')
const headers = Object.fromEntries(policy.split(/\r?\n\//)[0].trim().split(/\r?\n/).slice(1).map(row => {
  const separator = row.indexOf(':')
  return [row.slice(0, separator).trim(), row.slice(separator + 1).trim()]
}))

export default defineConfig({
  plugins: [react()],
  // Avoid a discovery-triggered reload on first camera use in dev.
  optimizeDeps: { include: ['@mediapipe/tasks-vision'] },
  preview: { headers },
  worker: { format: 'es' },
})
