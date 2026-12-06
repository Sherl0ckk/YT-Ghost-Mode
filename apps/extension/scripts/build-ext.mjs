import { build as viteBuild } from 'vite';
import { build as esbuild } from 'esbuild';
import { copyFileSync, cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const distDir = resolve(rootDir, 'dist');
const firefoxDistDir = resolve(rootDir, 'dist-firefox');

async function run() {
  // 1. Build React + Tailwind v4 Popup via Vite
  await viteBuild({ configFile: resolve(rootDir, 'vite.config.ts') });

  mkdirSync(distDir, { recursive: true });

  // 2. Bundle Background Service Worker / Event Page (ESM)
  await esbuild({
    entryPoints: [resolve(rootDir, 'src/background/index.ts')],
    outfile: resolve(distDir, 'background.js'),
    bundle: true,
    format: 'esm',
    target: 'firefox128',
    platform: 'browser',
    sourcemap: false,
  });

  // 3. Bundle MAIN-world Phantom 204 Interceptor (IIFE, zero external deps)
  await esbuild({
    entryPoints: [resolve(rootDir, 'src/interceptor/phantom.ts')],
    outfile: resolve(distDir, 'phantom.js'),
    bundle: true,
    format: 'iife',
    target: 'firefox128',
    platform: 'browser',
    sourcemap: false,
  });

  // 4. Bundle ISOLATED-world Content Script + Shadow DOM HUD (IIFE)
  await esbuild({
    entryPoints: [resolve(rootDir, 'src/content/index.ts')],
    outfile: resolve(distDir, 'content.js'),
    bundle: true,
    format: 'iife',
    target: 'firefox128',
    platform: 'browser',
    sourcemap: false,
  });

  // 5. Write cross-browser DNR empty 200 JSON target & copy icons
  writeFileSync(resolve(distDir, 'empty-ok.json'), '{"responseContext":{"serviceTrackingParams":[]}}');
  cpSync(resolve(rootDir, 'icons'), resolve(distDir, 'icons'), { recursive: true });

  // 6. Copy Chrome manifest into dist/
  copyFileSync(resolve(rootDir, 'manifest.json'), resolve(distDir, 'manifest.json'));

  // 7. Create Firefox MV3 build in dist-firefox/
  rmSync(firefoxDistDir, { recursive: true, force: true });
  cpSync(distDir, firefoxDistDir, { recursive: true });
  copyFileSync(
    resolve(rootDir, 'manifest.firefox.json'),
    resolve(firefoxDistDir, 'manifest.json')
  );

  console.log('[GhostWatch] Chrome build  -> apps/extension/dist');
  console.log('[GhostWatch] Firefox build -> apps/extension/dist-firefox');
}

run().catch((err) => {
  console.error('[GhostWatch] Extension build failed:', err);
  process.exit(1);
});
