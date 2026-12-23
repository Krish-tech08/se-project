import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd());
  if (command === 'build' && !env.VITE_FIREBASE_API_KEY) {
    throw new Error('Firebase keys are missing. Copy apps/web/.env.example to apps/web/.env.production and fill it in.');
  }
  return {
    plugins: [react(), tailwindcss()],
    server: { port: 5173, strictPort: true, proxy: { '/api': 'http://127.0.0.1:5055' } },
  };
});
