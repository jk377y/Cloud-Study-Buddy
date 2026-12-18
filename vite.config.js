import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// serve the app from the root of the site
export default defineConfig({
  base: '/',
  plugins: [react()],
})