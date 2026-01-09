// vite.config.js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Replace with your backend URL
const BACKEND_URL = 'http://localhost:5000';

export default defineConfig({
  plugins: [
    react(),       // React plugin
    tailwindcss(), // Tailwind plugin
  ],
  server: {
    proxy: {
      // Proxy all /api requests to the backend
      '/api': {
        target: BACKEND_URL,
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
