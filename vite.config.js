import { defineConfig } from 'vitest/config'
export default defineConfig({
  server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy: { '/api': 'http://127.0.0.1:3000' } },
  test: { setupFiles: ['./tests/setup.js'] }
})
