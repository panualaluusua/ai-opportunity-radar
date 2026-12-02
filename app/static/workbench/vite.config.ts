import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

// Custom UI is served from a relative path inside the Forge iframe.
// `vite --mode mock` previews the UI locally with dev/mockBridge.ts instead of @forge/bridge.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react()],
  resolve:
    mode === 'mock'
      ? { alias: { '@forge/bridge': fileURLToPath(new URL('./dev/mockBridge.ts', import.meta.url)) } }
      : {},
  build: { outDir: 'build', emptyOutDir: true, sourcemap: false },
}));
