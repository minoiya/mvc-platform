import fs from 'node:fs';
import path from 'node:path';
import { assetUrl, isProduction } from '#config/env';

interface ViteManifestEntry {
  file: string;
  css?: string[];
  isEntry?: boolean;
}

type ViteManifest = Record<string, ViteManifestEntry>;

const manifestPath = path.resolve(process.cwd(), 'public/assets/.vite/manifest.json');
let cachedManifest: ViteManifest | null = null;

function loadManifest(): ViteManifest {
  if (isProduction && cachedManifest) {
    return cachedManifest;
  }

  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Vite manifest not found at ${manifestPath}. Run "pnpm build:client" first.`);
  }

  const raw = fs.readFileSync(manifestPath, 'utf-8');
  const parsed = JSON.parse(raw) as ViteManifest;

  if (isProduction) {
    cachedManifest = parsed;
  }

  return parsed;
}

export function viteAssets(entry: string): string {
  if (!isProduction) {
    const vitePort = process.env.VITE_PORT ?? '5173';
    const devServerUrl = process.env.VITE_DEV_SERVER_URL ?? `http://localhost:${vitePort}`;

    return [
      `<script type="module" src="${devServerUrl}/assets/@vite/client"></script>`,
      `<script type="module" src="${devServerUrl}/assets/${entry}"></script>`,
    ].join('\n');
  }

  const manifest = loadManifest();
  const chunk = manifest[entry];

  if (!chunk) {
    throw new Error(`Vite entry "${entry}" not found in manifest.json`);
  }

  const tags: string[] = [];

  if (chunk.css) {
    for (const cssFile of chunk.css) {
      tags.push(`<link rel="stylesheet" href="${assetUrl}/${cssFile}" />`);
    }
  }

  tags.push(`<script type="module" src="${assetUrl}/${chunk.file}"></script>`);
  return tags.join('\n');
}
