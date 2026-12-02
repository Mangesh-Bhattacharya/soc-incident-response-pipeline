import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages serves the demo under /<repo>/, so CI sets VITE_BASE for that build.
  base: process.env.VITE_BASE ?? '/',
  plugins: [react()],
})
