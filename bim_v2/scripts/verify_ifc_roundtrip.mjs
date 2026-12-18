import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { DirectIfcLoader } from '../src/ifc/ifcLoader.js';
import { exportModifiedIfc, exportBimAnalyticsJson } from '../src/ifc/ifcExporter.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const samplePath = path.resolve(__dirname, '../public/models/sample_pavilion.ifc');

async function runVerification() {
  const loader = new DirectIfcLoader();
  await loader.init();

  const bytes = fs.readFileSync(samplePath);
  const meta = await loader.loadFromUint8Array(bytes, 'sample_pavilion.ifc');

  console.log(`[verify] Loaded ${meta.fileName} (${meta.schema}) — ${meta.elementsMap.size} elements`);
  console.log('[verify] Layers:', meta.layers.map((l) => `${l.name}(${l.count})`).join(', '));
  console.log('[verify] Spaces:', meta.spacesList.map((s) => `${s.name} [${s.imaAcoustics.AcousticZone}]`).join(', '));

  assert.ok(meta.elementsMap.size >= 35, 'Expected >= 35 elements in sample pavilion');
  assert.ok(meta.layers.some((l) => l.name === 'A-SITE-CONTEXT'), 'Expected A-SITE-CONTEXT layer');
  assert.equal(meta.spacesList.length, 3, 'Expected 3 IfcSpace rooms');

  // Find a column (initially without IMA_Music) and the Exterior Stair (with pre-authored IMA_Music)
  const col = Array.from(meta.elementsMap.values()).find((e) => e.name === 'Colonnade_Column_02');
  const stair = Array.from(meta.elementsMap.values()).find((e) => e.name === 'Grand_Exterior_Stair');
  const contextBlock = Array.from(meta.elementsMap.values()).find((e) => e.layer === 'A-SITE-CONTEXT');

  assert.ok(col, 'Colonnade_Column_02 must exist');
  assert.ok(stair, 'Grand_Exterior_Stair must exist');
  assert.ok(contextBlock, 'A-SITE-CONTEXT element must exist');

  // Mutate parameters on both new and pre-existing IMA elements
  col.imaMusic.VoiceId = 'FOYER_FRAMES';
  col.imaMusic.PitchOffset = 7;
  col.imaMusic.Gain = 1.25;
  col.imaInteraction.GazeSeconds = 12.5;
  col.imaInteraction.TriggerCount = 9;
  col.imaInteraction.SequencerPattern = '1010101010101010';
  col.dirty = true;

  stair.imaMusic.PitchOffset = -5;
  stair.imaInteraction.TriggerCount = 42;
  stair.dirty = true;

  contextBlock.imaMusic.Hidden = true;
  contextBlock.dirty = true;

  // Export modified IFC bytes
  const { bytes: outBytes, updatedCount } = exportModifiedIfc(loader.api, meta);
  assert.ok(updatedCount >= 3, `Expected >= 3 updated elements, got ${updatedCount}`);
  assert.ok(outBytes.length > bytes.length, 'Exported IFC must include added property sets');

  // Verify analytics JSON output
  const jsonStr = exportBimAnalyticsJson(meta, { bpm: 120, soundpack: 'NOCTURNE' });
  const parsedJson = JSON.parse(jsonStr);
  assert.ok(parsedJson.taggedElementCount >= 3, 'JSON analytics should include tagged elements');

  // Re-open exported IFC in a completely fresh DirectIfcLoader to prove real IFC round-trip persistence!
  loader.closeCurrentModel();
  const verifyLoader = new DirectIfcLoader();
  await verifyLoader.init();
  const roundTripMeta = await verifyLoader.loadFromUint8Array(outBytes, 'sample_pavilion_IMA.ifc');

  const rtCol = Array.from(roundTripMeta.elementsMap.values()).find((e) => e.globalId === col.globalId);
  const rtStair = Array.from(roundTripMeta.elementsMap.values()).find((e) => e.globalId === stair.globalId);
  const rtContext = Array.from(roundTripMeta.elementsMap.values()).find((e) => e.globalId === contextBlock.globalId);

  assert.ok(rtCol && rtStair && rtContext, 'All GlobalIds must survive round-trip');
  assert.equal(rtCol.imaMusic.VoiceId, 'FOYER_FRAMES');
  assert.equal(rtCol.imaMusic.PitchOffset, 7);
  assert.equal(rtCol.imaMusic.Gain, 1.25);
  assert.equal(rtCol.imaInteraction.GazeSeconds, 12.5);
  assert.equal(rtCol.imaInteraction.TriggerCount, 9);
  assert.equal(rtCol.imaInteraction.SequencerPattern, '1010101010101010');

  assert.equal(rtStair.imaMusic.PitchOffset, -5);
  assert.equal(rtStair.imaInteraction.TriggerCount, 42);
  assert.equal(rtContext.imaMusic.Hidden, true);

  verifyLoader.closeCurrentModel();
  console.log('[verify] Round-trip IFC4 read/write/re-parse PASSED! Exported size:', (outBytes.length / 1024).toFixed(1), 'KB');
}

runVerification().catch((err) => {
  console.error('[verify] FAILED:', err);
  process.exit(1);
});
