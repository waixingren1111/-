import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Capacitor serves the bundled app from file:// on Android.
// Relative asset URLs are required; absolute /assets paths render a blank screen.
export default defineConfig({
  base: './',
  plugins: [react()],
})
