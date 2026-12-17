import wasm from 'vite-plugin-wasm'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue(), wasm()],
  optimizeDeps: { include: ['@mediapipe/tasks-vision'], exclude: ['@dimforge/rapier3d'] },
})
