import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages project site: served under /pentadraft/, so assets must be relative to it.
  base: '/pentadraft/',
  plugins: [react()],
})
