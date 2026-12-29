import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/** Built under /labs/voice/ on the public site (lab-kit SITE_PATHS); served at / in dev. */
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/labs/voice/' : '/',
  plugins: [react(), tailwindcss()],
  resolve: {
    // One CPU-only ONNX runtime. transformers.js imports its own WebGPU build, but the lab only uses its Whisper
    // feature extractor, never its sessions. Without this the site ships two ~27–30 MB WASM files, over Cloudflare
    // Pages' 25 MiB per-file limit (ADR 0017). The wasm-only build is 14.8 MB.
    alias: [{ find: /^onnxruntime-web\/webgpu$/, replacement: 'onnxruntime-web/wasm' }],
    dedupe: ['onnxruntime-web'],
  },
  server: {
    port: 5177,
    strictPort: true,
    proxy: { '/api': 'http://localhost:8787' },
  },
}))
