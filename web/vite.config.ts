import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' makes the static build work from any path, e.g. a DeWEB container.
export default defineConfig({
  base: './',
  plugins: [react()],
})
