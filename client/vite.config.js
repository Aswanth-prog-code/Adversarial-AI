import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const modulePath = id.replaceAll('\\', '/');
          if (modulePath.includes('/node_modules/recharts/')) return 'charts';
          if (modulePath.includes('/node_modules/d3-')) return 'd3-vendor';
        }
      }
    }
  }
});
