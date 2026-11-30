import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Social crawlers need absolute image URLs: SITE_URL=https://example.com npm run build */
const socialUrls = (): Plugin => ({
  name: 'social-urls',
  transformIndexHtml: (html) =>
    process.env.SITE_URL ? html.replaceAll('content="./brand/', `content="${process.env.SITE_URL.replace(/\/$/, '')}/brand/`) : html,
})

// base './' makes the static build work from any path, e.g. a DeWEB container.
export default defineConfig({
  base: './',
  plugins: [react(), socialUrls()],
})
