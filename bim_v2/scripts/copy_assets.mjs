import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const bimV2Dir = path.resolve(__dirname, '..');
const repoRootDir = path.resolve(bimV2Dir, '..');
const publicDir = path.join(bimV2Dir, 'public');

// 1. Copy single-threaded web-ifc.wasm (do NOT use web-ifc-mt.wasm to avoid COOP/COEP issues)
const wasmSrc = path.join(bimV2Dir, 'node_modules', 'web-ifc', 'web-ifc.wasm');
const wasmOutDir = path.join(publicDir, 'wasm');
fs.mkdirSync(wasmOutDir, { recursive: true });
if (fs.existsSync(wasmSrc)) {
  fs.copyFileSync(wasmSrc, path.join(wasmOutDir, 'web-ifc.wasm'));
  console.log('[copy_assets] Copied web-ifc.wasm -> public/wasm/web-ifc.wasm');
} else {
  console.warn('[copy_assets] web-ifc.wasm not found yet at', wasmSrc);
}

// 2. Copy LMMS architectural stem WAV files from ../audio/*.wav -> public/audio/*.wav
const audioSrcDir = path.join(repoRootDir, 'audio');
const audioOutDir = path.join(publicDir, 'audio');
fs.mkdirSync(audioOutDir, { recursive: true });

if (fs.existsSync(audioSrcDir)) {
  const wavFiles = fs.readdirSync(audioSrcDir).filter((f) => f.toLowerCase().endsWith('.wav'));
  for (const file of wavFiles) {
    fs.copyFileSync(path.join(audioSrcDir, file), path.join(audioOutDir, file));
  }
  console.log(`[copy_assets] Copied ${wavFiles.length} WAV stems -> public/audio/`);
} else {
  console.warn('[copy_assets] ../audio directory not found at', audioSrcDir);
}
