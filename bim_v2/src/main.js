import * as THREE from 'three';
import { DirectIfcLoader } from './ifc/ifcLoader.js';
import { exportBimAnalyticsJson, exportModifiedIfc } from './ifc/ifcExporter.js';
import { ACTIVE_VOICE_KEYS, VOICE_CONFIG } from './ifc/ifcSchema.js';
import { SOUNDPACKS, SpatialAudioEngine } from './audio/audioEngine.js';
import { BimSceneManager } from './scene/sceneManager.js';
import { SequencerUI } from './ui/sequencerUi.js';
import { BimPanels } from './ui/bimPanels.js';

const VISUAL_MODES = ['HYBRID', 'LIDAR', 'ARCHITECTURAL'];
const VISUAL_MODE_LABELS = {
  HYBRID: 'Hybrid',
  LIDAR: 'LiDAR',
  ARCHITECTURAL: 'Arch',
};

const ifcLoader = new DirectIfcLoader();
const audio = new SpatialAudioEngine();

let currentModelMeta = null;
let scene = null;
let sequencerUi = null;
let panels = null;

let isLayersOpen = true;
let isInspectorOpen = true;
let activeSpaceId = null;
let toastTimer = null;
let uiRefreshAcc = 0;
let lastFrameTime = performance.now();

function showToast(msg, durationMs = 2600) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('visible');
  }, durationMs);
}

function setLoadingOverlay(visible, title = 'Parsing IFC...', detail = '', pct = 10) {
  const overlay = document.getElementById('loading-overlay');
  const titleEl = document.getElementById('loading-title');
  const detailEl = document.getElementById('loading-detail');
  const barEl = document.getElementById('loading-bar-fill');
  if (!overlay) return;

  overlay.classList.toggle('hidden', !visible);
  if (titleEl && title) titleEl.textContent = title;
  if (detailEl) detailEl.textContent = detail || '';
  if (barEl) barEl.style.width = `${Math.max(4, Math.min(100, Math.round(pct * 100)))}%`;
}

function setDrawerVisibility(which, open) {
  if (which === 'layers') {
    isLayersOpen = open === null ? !isLayersOpen : Boolean(open);
    document.getElementById('layers-drawer')?.classList.toggle('collapsed', !isLayersOpen);
    document.getElementById('btn-toggle-layers')?.classList.toggle('active', isLayersOpen);
  } else if (which === 'inspector') {
    isInspectorOpen = open === null ? !isInspectorOpen : Boolean(open);
    document.getElementById('inspector-drawer')?.classList.toggle('collapsed', !isInspectorOpen);
    document.getElementById('btn-toggle-inspector')?.classList.toggle('active', isInspectorOpen);
  }
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function auditionElement(el, hitPoint = null, allowSequencerRecord = false) {
  if (!el) return;
  audio.init();
  audio.startSequencerLoop();

  const vk = el.imaMusic?.VoiceId;
  if (!vk || vk === 'CONTEXT_MASS' || !VOICE_CONFIG[vk]) {
    if (allowSequencerRecord) {
      showToast(`"${el.name}" is mapped to CONTEXT_MASS (muted environment).`);
    }
    return;
  }

  const cfg = VOICE_CONFIG[vk];
  const colorHex = el.imaMusic.ColorHex || cfg.colorHex;
  const pt = hitPoint
    ? new THREE.Vector3(hitPoint.x, hitPoint.y, hitPoint.z)
    : el.center
      ? new THREE.Vector3(el.center[0], el.center[1], el.center[2])
      : new THREE.Vector3(0, 1, 0);

  const stepIdx = audio.getNearestQuantizedStep();
  audio.triggerVoiceStep(vk, stepIdx, 0.92, false, null, el);
  sequencerUi.pulseVoice(vk, 1.0);
  scene.spawnRipple(pt, colorHex);

  el.imaInteraction.TriggerCount = (el.imaInteraction.TriggerCount || 0) + 1;
  el.imaInteraction.LastModified = new Date().toISOString();
  el.dirty = true;

  if (allowSequencerRecord && audio.interactionMode === 'ACTIVE') {
    const added = audio.toggleStep(stepIdx, vk, pt, el);
    const pattern = audio.getVoicePatternString(vk);
    el.imaInteraction.SequencerPattern = pattern;
    for (const item of currentModelMeta?.elementsMap.values() || []) {
      if (item.imaMusic.VoiceId === vk && !item.isContextCandidate) {
        item.imaInteraction.SequencerPattern = pattern;
      }
    }
    sequencerUi.syncSequencerStepsUI();
    showToast(
      added
        ? `Armed ${cfg.shortName} step ${stepIdx + 1} (${el.name})`
        : `Removed ${cfg.shortName} step ${stepIdx + 1}`
    );
  }

  if (panels.selectedElement?.expressID === el.expressID) {
    const patInput = document.getElementById('insp-seq-pattern');
    if (patInput && document.activeElement !== patInput) {
      patInput.value = el.imaInteraction.SequencerPattern || '0000000000000000';
    }
  }
  panels.refreshLiveInteractionMetrics();
}

function hydrateSequencerFromIfc(modelMeta) {
  audio.clearAllSteps();
  const appliedVoices = new Set();

  for (const el of modelMeta.elementsMap.values()) {
    const vk = el.imaMusic?.VoiceId;
    const pat = el.imaInteraction?.SequencerPattern;
    if (!vk || vk === 'CONTEXT_MASS' || appliedVoices.has(vk)) continue;
    if (typeof pat === 'string' && pat.includes('1')) {
      const pt = el.center ? new THREE.Vector3(el.center[0], el.center[1], el.center[2]) : null;
      audio.applyPatternString(vk, pat, el, pt);
      appliedVoices.add(vk);
    }
  }

  sequencerUi.syncSequencerStepsUI();
}

async function loadIfcBytes(uint8Array, fileName) {
  document.getElementById('welcome-overlay')?.classList.add('hidden');
  document.getElementById('pause-menu')?.classList.add('hidden');
  setLoadingOverlay(true, `Loading ${fileName}`, 'Initializing Web-IFC WebAssembly...', 0.06);

  try {
    await ifcLoader.init();
    const meta = await ifcLoader.loadFromUint8Array(uint8Array, fileName, (detail, progress) => {
      setLoadingOverlay(true, `Loading ${fileName}`, detail || 'Processing IFC...', progress || 0.25);
    });

    currentModelMeta = meta;
    audio.init();
    audio.startSequencerLoop();

    hydrateSequencerFromIfc(meta);
    scene.loadModel(meta);
    panels.onModelLoaded(meta);

    document.getElementById('zone-box')?.classList.remove('hidden');
    document.getElementById('sequencer-dock')?.classList.remove('hidden');

    const pack = SOUNDPACKS[audio.activeSoundpackId];
    if (pack) scene.applySoundpackAtmosphere(pack);

    showToast(
      `Loaded ${meta.buildingName} (${meta.elementsMap.size} elements · ${meta.layers.length} layers)`
    );
  } catch (err) {
    console.error('[IMA BIM v2] Failed to load IFC:', err);
    showToast(`Failed to parse IFC: ${err.message || err}`, 4500);
    if (!currentModelMeta) {
      document.getElementById('welcome-overlay')?.classList.remove('hidden');
    }
  } finally {
    setLoadingOverlay(false);
  }
}

async function loadDemoPavilion() {
  setLoadingOverlay(true, 'Loading Demo Pavilion', 'Fetching Resonance Pavilion IFC4...', 0.08);
  try {
    const res = await fetch('./models/sample_pavilion.ifc');
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching sample_pavilion.ifc`);
    const buf = await res.arrayBuffer();
    await loadIfcBytes(new Uint8Array(buf), 'sample_pavilion.ifc');
  } catch (err) {
    console.error(err);
    setLoadingOverlay(false);
    showToast(`Could not load demo IFC: ${err.message}`, 4000);
  }
}

async function handleFileObject(file) {
  if (!file) return;
  if (!/\.ifc$/i.test(file.name)) {
    showToast('Please select a valid .ifc file.', 3200);
    return;
  }
  const buf = await file.arrayBuffer();
  await loadIfcBytes(new Uint8Array(buf), file.name);
}

function handleExportIfc() {
  if (!currentModelMeta || !ifcLoader.api) {
    showToast('Load an IFC model first.');
    return;
  }
  try {
    const { bytes, updatedCount } = exportModifiedIfc(ifcLoader.api, currentModelMeta, {
      includeUntouched: false,
    });
    const base = (currentModelMeta.fileName || 'model.ifc').replace(/\.ifc$/i, '');
    const outName = `${base}_IMA.ifc`;
    downloadBlob(new Blob([bytes], { type: 'application/x-step' }), outName);
    panels.refreshLiveInteractionMetrics();
    showToast(
      `Exported ${outName} (${updatedCount} elements stamped with IMA_Music / IMA_Acoustics / IMA_Interaction)`,
      3600
    );
  } catch (err) {
    console.error('[IMA BIM v2] Export IFC failed:', err);
    showToast(`IFC export error: ${err.message || err}`, 4500);
  }
}

function handleExportJson() {
  if (!currentModelMeta) {
    showToast('Load an IFC model first.');
    return;
  }
  const seqState = {
    bpm: audio.currentBpm,
    soundpack: audio.activeSoundpackId,
    patterns: Object.fromEntries(ACTIVE_VOICE_KEYS.map((vk) => [vk, audio.getVoicePatternString(vk)])),
  };
  const jsonText = exportBimAnalyticsJson(currentModelMeta, seqState);
  const base = (currentModelMeta.fileName || 'model.ifc').replace(/\.ifc$/i, '');
  downloadBlob(new Blob([jsonText], { type: 'application/json' }), `${base}_IMA_BIM.json`);
  showToast(`Exported ${base}_IMA_BIM.json analytics snapshot.`);
}

function cycleVisualMode() {
  const idx = VISUAL_MODES.indexOf(scene.visualStyle);
  const next = VISUAL_MODES[(idx + 1) % VISUAL_MODES.length];
  scene.applyVisualStyle(next);
  const lbl = document.getElementById('view-mode-label');
  if (lbl) lbl.textContent = VISUAL_MODE_LABELS[next] || next;
  showToast(`Visual Style: ${VISUAL_MODE_LABELS[next]}`);
}

function toggleAudioInteractionMode() {
  const next = audio.interactionMode === 'AUTONOMOUS' ? 'ACTIVE' : 'AUTONOMOUS';
  audio.interactionMode = next;
  ACTIVE_VOICE_KEYS.forEach((vk) => {
    audio.voiceTargetLevels[vk] = 0;
  });
  const lbl = document.getElementById('audio-mode-label');
  if (lbl) lbl.textContent = next === 'AUTONOMOUS' ? 'Speaks' : 'Seq';
  showToast(
    next === 'AUTONOMOUS'
      ? 'Mode: Building Speaks (gaze & space modulate voices)'
      : 'Mode: Sequencer (click architectural elements to step-sequence)'
  );
}

function syncNavUi(mode) {
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.nav === mode);
  });
  const reticle = document.getElementById('reticle');
  if (reticle) reticle.classList.toggle('hidden', mode === 'ORBIT');
  if (mode === 'ORBIT') {
    document.getElementById('pause-menu')?.classList.add('hidden');
    audio.setPauseMuffled(false);
  }
}

function bindTopBarAndOverlays() {
  const fileInput = document.getElementById('ifc-file-input');
  const triggerFilePicker = () => {
    if (fileInput) {
      fileInput.value = '';
      fileInput.click();
    }
  };

  document.getElementById('btn-open-ifc')?.addEventListener('click', triggerFilePicker);
  document.getElementById('btn-top-open-ifc')?.addEventListener('click', triggerFilePicker);
  document.getElementById('btn-pause-open')?.addEventListener('click', triggerFilePicker);

  fileInput?.addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (f) handleFileObject(f);
  });

  document.getElementById('btn-load-demo')?.addEventListener('click', loadDemoPavilion);
  document.getElementById('btn-top-demo')?.addEventListener('click', loadDemoPavilion);

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      scene.setNavMode(btn.dataset.nav);
      if (btn.dataset.nav !== 'ORBIT') {
        showToast(
          `${btn.dataset.nav === 'WALK' ? 'Walk' : 'Fly'} mode: WASD move · Drag right-mouse or click sky to look`
        );
      }
    });
  });

  document.getElementById('btn-view-mode')?.addEventListener('click', cycleVisualMode);
  document.getElementById('btn-audio-mode')?.addEventListener('click', toggleAudioInteractionMode);

  document.getElementById('btn-toggle-layers')?.addEventListener('click', () => setDrawerVisibility('layers', null));
  document.getElementById('btn-close-layers')?.addEventListener('click', () => setDrawerVisibility('layers', false));

  document
    .getElementById('btn-toggle-inspector')
    ?.addEventListener('click', () => setDrawerVisibility('inspector', null));
  document
    .getElementById('btn-close-inspector')
    ?.addEventListener('click', () => setDrawerVisibility('inspector', false));

  document.getElementById('btn-save-ifc')?.addEventListener('click', handleExportIfc);

  const muteBtn = document.getElementById('btn-mute');
  muteBtn?.addEventListener('click', () => {
    const muted = audio.setMuted(!audio.isMuted);
    muteBtn.textContent = muted ? 'Audio: Muted' : 'Audio: On';
    muteBtn.classList.toggle('active', muted);
  });

  // Pause menu actions
  document.getElementById('btn-pause-resume')?.addEventListener('click', () => {
    document.getElementById('pause-menu')?.classList.add('hidden');
    audio.setPauseMuffled(false);
    scene.requestPointerLock();
  });
  document.getElementById('btn-pause-orbit')?.addEventListener('click', () => {
    scene.setNavMode('ORBIT');
  });
  document.getElementById('btn-pause-studio')?.addEventListener('click', () => {
    document.getElementById('pause-menu')?.classList.add('hidden');
    audio.setPauseMuffled(false);
    sequencerUi.toggleStudioMode(true);
  });
  document.getElementById('btn-pause-save')?.addEventListener('click', handleExportIfc);
  document.getElementById('btn-pause-reset')?.addEventListener('click', () => {
    scene.resetWalkPositionToBuilding();
    document.getElementById('pause-menu')?.classList.add('hidden');
    audio.setPauseMuffled(false);
    showToast('Reset position to building plaza.');
  });

  // Drag & Drop anywhere on window + welcome dropzone
  const dropOverlay = document.getElementById('drop-overlay');
  const welcomeDrop = document.getElementById('welcome-dropzone');
  let dragDepth = 0;

  window.addEventListener('dragenter', (e) => {
    e.preventDefault();
    dragDepth++;
    dropOverlay?.classList.remove('hidden');
    welcomeDrop?.classList.add('drag-active');
  });

  window.addEventListener('dragover', (e) => {
    e.preventDefault();
  });

  window.addEventListener('dragleave', (e) => {
    e.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) {
      dropOverlay?.classList.add('hidden');
      welcomeDrop?.classList.remove('drag-active');
    }
  });

  window.addEventListener('drop', (e) => {
    e.preventDefault();
    dragDepth = 0;
    dropOverlay?.classList.add('hidden');
    welcomeDrop?.classList.remove('drag-active');
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFileObject(file);
  });
}

function bindKeyboardShortcuts() {
  const keyMap = {
    KeyW: 'w',
    ArrowUp: 'w',
    KeyS: 's',
    ArrowDown: 's',
    KeyA: 'a',
    ArrowLeft: 'a',
    KeyD: 'd',
    ArrowRight: 'd',
    Space: 'up',
    KeyQ: 'up',
    ShiftLeft: 'down',
    ShiftRight: 'down',
    KeyZ: 'down',
  };

  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    const isTyping = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';

    if (e.code === 'Escape') {
      if (sequencerUi.isStudioOpen) {
        sequencerUi.toggleStudioMode(false);
        return;
      }
      const pauseEl = document.getElementById('pause-menu');
      if (pauseEl && !pauseEl.classList.contains('hidden')) {
        pauseEl.classList.add('hidden');
        audio.setPauseMuffled(false);
        return;
      }
    }

    if (isTyping) return;

    if (e.code in keyMap) {
      scene.moveKeys[keyMap[e.code]] = true;
      if (scene.navMode !== 'ORBIT' && (e.code === 'Space' || e.code.startsWith('Arrow'))) {
        e.preventDefault();
      }
      return;
    }

    if (!currentModelMeta) return;

    if (e.code === 'Tab') {
      e.preventDefault();
      scene.setNavMode(scene.navMode === 'WALK' ? 'ORBIT' : 'WALK');
    } else if (e.code === 'KeyF') {
      scene.setNavMode(scene.navMode === 'FLY' ? 'WALK' : 'FLY');
    } else if (e.code === 'KeyV') {
      cycleVisualMode();
    } else if (e.code === 'KeyM') {
      toggleAudioInteractionMode();
    } else if (e.code === 'KeyL') {
      setDrawerVisibility('layers', null);
    } else if (e.code === 'KeyB') {
      setDrawerVisibility('inspector', null);
    } else if (e.code === 'KeyE') {
      sequencerUi.toggleStudioMode();
    } else if (e.code === 'KeyP') {
      audio.init();
      audio.startSequencerLoop();
      audio.isRunning = !audio.isRunning;
      sequencerUi.syncSequencerStepsUI();
    } else if (e.code === 'KeyC') {
      scene.frameVisibleBuilding();
      showToast('Re-centered camera on visible building elements.');
    } else if (e.code === 'KeyH') {
      if (e.altKey) {
        scene.showAll();
        panels.syncCropUiFromState();
        panels.renderAllLists();
        panels.refreshDirtyCount();
        showToast('Restored all hidden elements and layers.');
      } else if (scene.selectedElementId !== null) {
        const el = currentModelMeta.elementsMap.get(scene.selectedElementId);
        scene.hideElement(scene.selectedElementId);
        panels.renderAllLists();
        panels.refreshDirtyCount();
        showToast(`Hidden "${el?.name || scene.selectedElementId}" (Alt+H to restore)`);
      }
    } else if (e.code === 'KeyI' && scene.selectedElementId !== null) {
      const el = currentModelMeta.elementsMap.get(scene.selectedElementId);
      scene.isolateElement(scene.selectedElementId);
      showToast(`Isolated "${el?.name || scene.selectedElementId}" (Alt+H to restore)`);
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code in keyMap) {
      scene.moveKeys[keyMap[e.code]] = false;
    }
  });

  window.addEventListener('blur', () => {
    Object.keys(scene.moveKeys).forEach((k) => {
      scene.moveKeys[k] = false;
    });
  });
}

function bootstrap() {
  const container = document.getElementById('canvas-container');

  scene = new BimSceneManager(container, {
    onSelectElement: (el, hitPoint, triggerAudio) => {
      panels.selectElement(el);
      if (el && !isInspectorOpen) {
        setDrawerVisibility('inspector', true);
      }
      if (el && triggerAudio) {
        auditionElement(el, hitPoint, true);
      }
    },
    onHoverElement: (gazeHit, activeSpace, dt) => {
      // Update target levels for continuous Web Audio voices
      ACTIVE_VOICE_KEYS.forEach((vk) => {
        audio.voiceTargetLevels[vk] = 0;
      });

      const captionEl = document.getElementById('gaze-caption');

      if (gazeHit && gazeHit.element) {
        const el = gazeHit.element;
        const maxDist = Number(el.imaMusic?.MaxDist || 50);
        const withinRange = gazeHit.distance <= maxDist;

        if (withinRange) {
          el.imaInteraction.GazeSeconds = Number(((el.imaInteraction.GazeSeconds || 0) + dt).toFixed(3));
          if (el.imaInteraction.GazeSeconds >= 0.5) {
            el.dirty = true;
          }
        }

        const vk = el.imaMusic?.VoiceId;
        const cfg = VOICE_CONFIG[vk];
        if (audio.interactionMode === 'AUTONOMOUS' && withinRange && vk && vk !== 'CONTEXT_MASS') {
          const proximity = 1 - Math.min(1, gazeHit.distance / maxDist) * 0.45;
          const gainScale = Number(el.imaMusic.Gain ?? 1.0);
          audio.voiceTargetLevels[vk] = Math.min(1.0, 0.85 * proximity * gainScale);
        }

        if (captionEl && currentModelMeta) {
          const sw = cfg ? `<span style="color:${cfg.colorCss};font-weight:600">[${cfg.shortName}]</span>` : '';
          captionEl.innerHTML = `${el.name} <span class="dim">(${el.ifcType})</span> ${sw} · <span class="mono-val">${gazeHit.distance.toFixed(1)}m</span>`;
          captionEl.classList.remove('hidden');
        }
      } else {
        captionEl?.classList.add('hidden');
      }

      if (audio.interactionMode === 'AUTONOMOUS' && currentModelMeta) {
        const isWalking =
          scene.navMode === 'WALK' &&
          (scene.moveKeys.w || scene.moveKeys.s || scene.moveKeys.a || scene.moveKeys.d);
        if (isWalking) {
          audio.voiceTargetLevels.EXT_STAIR = Math.max(audio.voiceTargetLevels.EXT_STAIR, 0.65);
        }
        audio.voiceTargetLevels.FOYER_VOID = Math.max(
          audio.voiceTargetLevels.FOYER_VOID,
          activeSpace ? 0.55 : 0.22
        );
      }

      const spaceReverbScale = activeSpace
        ? Math.min(1.0, Math.max(0.1, (activeSpace.imaAcoustics?.ReverbDecay || 2.4) / 4.0))
        : 0;

      audio.updateContinuousAudio(dt, spaceReverbScale);

      // Update spatial Zone readout when transitioning between IfcSpaces or nav modes
      const zoneNameEl = document.getElementById('zone-name');
      const zoneSubEl = document.getElementById('zone-sub');
      const spaceId = activeSpace ? activeSpace.expressID : null;
      if (zoneNameEl && zoneSubEl) {
        if (activeSpace) {
          zoneNameEl.textContent = activeSpace.name || activeSpace.imaAcoustics?.AcousticZone || 'Interior Space';
          zoneSubEl.textContent = `${activeSpace.imaAcoustics?.MaterialClass || 'Space'} · RT60 ${(
            activeSpace.imaAcoustics?.ReverbDecay || 2.4
          ).toFixed(1)}s`;
        } else {
          zoneNameEl.textContent = currentModelMeta?.buildingName || 'Architectural Field';
          zoneSubEl.textContent =
            scene.navMode === 'ORBIT'
              ? 'Orbit View · Click element to audition & inspect [TAB Walk]'
              : scene.navMode === 'WALK'
                ? 'First-Person Walk · WASD Move · Drag Right-Mouse Look [TAB Orbit]'
                : 'Free Fly · WASD Move · Space/Shift Elevate [F Walk]';
        }
      }
      if (spaceId !== activeSpaceId) {
        activeSpaceId = spaceId;
      }

      uiRefreshAcc += dt;
      if (uiRefreshAcc >= 0.35) {
        uiRefreshAcc = 0;
        panels.refreshLiveInteractionMetrics();
      }
    },
    onVisibilityChanged: ({ visibleCount, totalCount }) => {
      panels.updateCounts(visibleCount, totalCount);
    },
    onNavModeChanged: (mode) => {
      syncNavUi(mode);
    },
    onPointerLockChanged: (locked) => {
      if (!locked && scene.navMode !== 'ORBIT' && currentModelMeta && !sequencerUi.isStudioOpen) {
        document.getElementById('pause-menu')?.classList.remove('hidden');
        audio.setPauseMuffled(true);
      } else if (locked) {
        document.getElementById('pause-menu')?.classList.add('hidden');
        audio.setPauseMuffled(false);
      }
    },
  });

  sequencerUi = new SequencerUI(audio, {
    onSelectSoundpack: (pack) => {
      scene.applySoundpackAtmosphere(pack);
    },
    onPatternChanged: (vk, patternStr) => {
      if (!currentModelMeta) return;
      for (const el of currentModelMeta.elementsMap.values()) {
        if (el.imaMusic.VoiceId === vk && !el.isContextCandidate) {
          el.imaInteraction.SequencerPattern = patternStr;
          el.dirty = true;
        }
      }
      if (panels.selectedElement?.imaMusic?.VoiceId === vk) {
        const patInput = document.getElementById('insp-seq-pattern');
        if (patInput) patInput.value = patternStr;
      }
      panels.refreshLiveInteractionMetrics();
    },
    onToast: showToast,
  });
  sequencerUi.init();

  panels = new BimPanels(scene, audio, {
    onAuditionElement: (el) => auditionElement(el, null, false),
    onRequestExportIfc: handleExportIfc,
    onRequestExportJson: handleExportJson,
    onSequencerPatternSynced: () => {
      sequencerUi.syncSequencerStepsUI();
    },
    onToast: showToast,
  });
  panels.init();

  audio.onStepCallback = (stepIdx, events) => {
    sequencerUi.syncPlayhead(stepIdx);
    if (Array.isArray(events)) {
      events.forEach((ev) => {
        sequencerUi.pulseVoice(ev.voice, 0.92);
        if (ev.point) {
          const cfg = VOICE_CONFIG[ev.voice];
          scene.spawnRipple(ev.point, ev.elementData?.imaMusic?.ColorHex || cfg?.colorHex || 0xe5c378);
        }
      });
    }
  };

  audio.onStemLoadedCallback = (vk) => {
    if (vk === sequencerUi.activeShaperVoice) {
      sequencerUi.drawShaperScopes();
    }
  };

  bindTopBarAndOverlays();
  bindKeyboardShortcuts();

  const animate = (now) => {
    requestAnimationFrame(animate);
    const dt = Math.min(0.08, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    audio.pollVisualClock();
    scene.update(dt, audio.walkSpeed);
    sequencerUi.syncVoiceMeters(dt);
    sequencerUi.updateDjVisualizer();
  };
  requestAnimationFrame(animate);
}

bootstrap();
