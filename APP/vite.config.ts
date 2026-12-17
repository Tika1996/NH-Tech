import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: true,
    watch: {
      ignored: ['**/release/**', '**/dist/**', '**/android/**', '**/.gradle/**']
    }
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('firebase')) return 'firebase';
          if (id.includes('recharts') || id.includes('d3-')) return 'recharts';
          if (id.includes('xlsx')) return 'xlsx';
          if (id.includes('lucide-react')) return 'lucide';
          if (id.includes('react-router') || id.includes('react-dom') || id.includes(`${'/react/'}`) || id.includes('\\react\\')) {
            return 'react-vendor';
          }
        }
      }
    }
  }
})
