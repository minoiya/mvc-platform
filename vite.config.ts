import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';

function discoverEntries(): Record<string, string> {
  const patterns = ['resources/layouts/*/*.ts', 'resources/admin/**/*.ts', 'resources/web/**/*.ts'];

  const entries: Record<string, string> = {};

  for (const pattern of patterns) {
    for (const file of fs.globSync(pattern)) {
      const normalized = file.replaceAll('\\', '/');
      const name = normalized.replace(/^resources\//, '').replace(/\.ts$/, '');
      entries[name] = path.resolve(import.meta.dirname, normalized);
    }
  }

  return entries;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const vitePort = Number(env.VITE_PORT || 5173);
  const viteOrigin = env.VITE_DEV_SERVER_URL || `http://localhost:${vitePort}`;
  const rawBase = (env.ASSET_URL || '/assets').replace(/\/+$/, '');

  return {
    base: `${rawBase}/`,
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, 'resources'),
      },
    },
    build: {
      outDir: path.resolve(import.meta.dirname, 'public/assets'),
      emptyOutDir: true,
      manifest: true,
      rollupOptions: {
        input: discoverEntries(),
      },
    },
    server: {
      port: vitePort,
      strictPort: false,
      origin: viteOrigin,
    },
  };
});
