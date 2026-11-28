import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Load VITE_* vars from .env files AND the shell/dashboard environment so
  // they can be injected as build-time constants (also Jest-safe).
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const pick = (key) => env[key] || process.env[key] || '';

  return {
    plugins: [react()],
    define: {
      __API_URL__: JSON.stringify(pick('VITE_API_URL')),
      __SOCKET_URL__: JSON.stringify(pick('VITE_SOCKET_URL')),
    },
    server: {
      port: 5173,
      proxy: {
        '/api': 'http://localhost:5000',
        '/uploads': 'http://localhost:5000',
        '/socket.io': { target: 'http://localhost:5000', ws: true },
      },
    },
  };
});
