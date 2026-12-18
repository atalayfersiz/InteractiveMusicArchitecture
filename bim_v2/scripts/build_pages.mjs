import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const bimV2Dir = path.resolve(__dirname, '..');
const repoRootDir = path.resolve(bimV2Dir, '..');
const distDir = path.join(bimV2Dir, 'dist');
const outV2Dir = path.join(repoRootDir, 'v2');

if (!fs.existsSync(distDir)) {
  throw new Error(`Expected Vite dist directory at ${distDir}. Run vite build first.`);
}

fs.rmSync(outV2Dir, { recursive: true, force: true });
fs.mkdirSync(outV2Dir, { recursive: true });

fs.copyFileSync(path.join(distDir, 'index.html'), path.join(outV2Dir, 'index.html'));

for (const sub of ['assets', 'wasm', 'models']) {
  const srcSub = path.join(distDir, sub);
  const dstSub = path.join(outV2Dir, sub);
  if (!fs.existsSync(srcSub)) {
    throw new Error(`Missing required build artifact folder: ${srcSub}`);
  }
  fs.cpSync(srcSub, dstSub, { recursive: true });
}

console.log('[build_pages] Published static bundle -> ../v2/ (audio stems resolve from ../audio/)');
