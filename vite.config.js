import { defineConfig } from 'vite'; import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: [
      "gusto-seclusion-suspect.ngrok-free.dev",
      "vgxccsx5-5173.inc1.devtunnels.ms",
    ],
    proxy: { "/api": "http://localhost:4000" },
  },
});
