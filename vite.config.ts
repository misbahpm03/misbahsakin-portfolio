import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';

export default defineConfig({
  // Explicit root base: the site is deployed at the domain root on Vercel, and
  // making that assumption visible keeps a future subpath deploy from silently
  // requesting /assets/... from the wrong place.
  base: '/',
  plugins: [react()],
  build: {
    // esnext excluded older browsers for no reason here; nothing in the app
    // needs syntax newer than es2020.
    target: 'es2020',
    outDir: 'build',
  },
  server: {
    port: 3000,
  },
});
