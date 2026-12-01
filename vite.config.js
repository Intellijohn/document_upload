import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
  preview: {
    port: 4173,
    // Allow sharing the production preview through a Cloudflare quick tunnel.
    allowedHosts: ['.trycloudflare.com'],
  },
});
