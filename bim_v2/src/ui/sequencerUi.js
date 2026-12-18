import { ACTIVE_VOICE_KEYS, VOICE_CONFIG } from '../ifc/ifcSchema.js';
import {
  SOUNDPACKS,
  formatDjFilter,
  formatFilterHz,
  formatPan,
} from '../audio/audioEngine.js';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function snapStep(v, min, max, step) {
  const raw = step ? min + Math.round((v - min) / step) * step : v;
  return clamp(Number(raw.toFixed(5)), min, max);
}

export function createRotaryKnob({
  label,
  min = 0,
  max = 1,
  step = 0.01,
  value = 0.5,
  defaultValue = null,
  small = false,
  formatFn = null,
  accentColor = '#e5c378',
  onChange = null,
}) {
  let current = clamp(Number(value), min, max);
  const resetVal = defaultValue !== null ? clamp(Number(defaultValue), min, max) : current;

  const wrap = document.createElement('div');
  wrap.className = `rotary-knob${small ? ' small' : ''}`;
  wrap.title = `${label} — Drag vertically to adjust · Double-click to reset`;

  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 36 36');

  const cx = 18;
  const cy = 18;
  const r = 13;
  const startDeg = 135;
  const sweepDeg = 270;

  const polar = (deg) => {
    const rad = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  };

  const describeArc = (a0, a1) => {
    const [x0, y0] = polar(a0);
    const [x1, y1] = polar(a1);
    const largeArc = Math.abs(a1 - a0) > 180 ? 1 : 0;
    return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };

  const trackPath = document.createElementNS(svgNS, 'path');
  trackPath.setAttribute('class', 'knob-track');
  trackPath.setAttribute('d', describeArc(startDeg, startDeg + sweepDeg));

  const arcPath = document.createElementNS(svgNS, 'path');
  arcPath.setAttribute('class', 'knob-arc');
  arcPath.style.stroke = accentColor;

  const pointerLine = document.createElementNS(svgNS, 'line');
  pointerLine.setAttribute('class', 'knob-pointer');
  pointerLine.setAttribute('x1', String(cx));
  pointerLine.setAttribute('y1', String(cy));

  svg.appendChild(trackPath);
  svg.appendChild(arcPath);
  svg.appendChild(pointerLine);

  const lblEl = document.createElement('span');
  lblEl.className = 'knob-label';
  lblEl.textContent = label;

  const valEl = document.createElement('span');
  valEl.className = 'knob-readout';

  wrap.appendChild(svg);
  wrap.appendChild(lblEl);
  wrap.appendChild(valEl);

  const render = () => {
    const norm = max > min ? (current - min) / (max - min) : 0;
    const angle = startDeg + norm * sweepDeg;
    if (norm <= 0.004) {
      arcPath.setAttribute('d', '');
    } else {
      arcPath.setAttribute('d', describeArc(startDeg, Math.max(startDeg + 0.5, angle)));
    }
    const rad = (angle * Math.PI) / 180;
    pointerLine.setAttribute('x2', (cx + (r - 2) * Math.cos(rad)).toFixed(2));
    pointerLine.setAttribute('y2', (cy + (r - 2) * Math.sin(rad)).toFixed(2));
    valEl.textContent = formatFn ? formatFn(current) : current.toFixed(step >= 1 ? 0 : 2);
  };

  const setValue = (v, triggerCallback = false) => {
    current = snapStep(Number(v), min, max, step);
    render();
    if (triggerCallback && onChange) onChange(current);
  };

  let dragging = false;
  let dragStartY = 0;
  let dragStartNorm = 0;

  const onMove = (e) => {
    if (!dragging) return;
    const dy = dragStartY - e.clientY;
    const mult = e.shiftKey ? 0.3 : 1.0;
    const nextNorm = clamp(dragStartNorm + (dy / 135) * mult, 0, 1);
    const nextVal = min + nextNorm * (max - min);
    setValue(nextVal, true);
  };

  const onUp = () => {
    if (!dragging) return;
    dragging = false;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
  };

  wrap.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    dragging = true;
    dragStartY = e.clientY;
    dragStartNorm = max > min ? (current - min) / (max - min) : 0;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  });

  wrap.addEventListener('dblclick', (e) => {
    e.preventDefault();
    setValue(resetVal, true);
  });

  render();
  return { element: wrap, setValue, getValue: () => current };
}

export class SequencerUI {
  constructor(audioEngine, callbacks = {}) {
    this.audio = audioEngine;
    this.callbacks = callbacks; // { onSelectSoundpack, onStepToggled, onPatternChanged, onToast }

    this.isStudioOpen = false;
    this.activeShaperVoice = 'EXT_COLUMNS';
    this.stepCellsByVoice = {};
    this.voicePadEls = {};
    this.voiceMuteBtns = {};
    this.voiceSoloBtns = {};
    this.shaperKnobs = {};
    this.masterKnobs = {};
    this.voicePeakMeters = {};
    this.freqData = null;

    ACTIVE_VOICE_KEYS.forEach((vk) => {
      this.voicePeakMeters[vk] = 0;
      this.stepCellsByVoice[vk] = [];
    });
  }

  init() {
    this.initSoundpackPills();
    this.initTempoControls();
    this.renderVoiceStrip();
    this.renderMasterKnobs();
    this.renderSequencerMatrix();
    this.renderSoundShaper();
    this.bindDockButtons();
    this.syncTempoUI();
    this.syncSequencerStepsUI();
  }

  toast(msg) {
    if (this.callbacks.onToast) this.callbacks.onToast(msg);
  }

  initSoundpackPills() {
    const startWrap = document.getElementById('start-mood-pills');
    const studioWrap = document.getElementById('studio-pack-pills');
    const dockSelect = document.getElementById('dock-pack-select');

    if (startWrap) {
      startWrap.innerHTML = '';
      Object.values(SOUNDPACKS).forEach((pack) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `start-mood-pill${pack.id === this.audio.activeSoundpackId ? ' active' : ''}`;
        btn.dataset.packId = pack.id;
        btn.innerHTML = `<strong>${pack.shortName}</strong><span>${pack.keyLabel}</span>`;
        btn.addEventListener('click', () => this.selectSoundpack(pack.id));
        startWrap.appendChild(btn);
      });
    }

    if (studioWrap) {
      studioWrap.innerHTML = '';
      Object.values(SOUNDPACKS).forEach((pack) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `pack-pill${pack.id === this.audio.activeSoundpackId ? ' active' : ''}`;
        btn.dataset.packId = pack.id;
        btn.title = `${pack.name} (${pack.keyLabel})`;
        btn.textContent = pack.shortName;
        btn.addEventListener('click', () => this.selectSoundpack(pack.id));
        studioWrap.appendChild(btn);
      });
    }

    if (dockSelect) {
      dockSelect.innerHTML = '';
      Object.values(SOUNDPACKS).forEach((pack) => {
        const opt = document.createElement('option');
        opt.value = pack.id;
        opt.textContent = pack.shortName;
        dockSelect.appendChild(opt);
      });
      dockSelect.value = this.audio.activeSoundpackId;
      dockSelect.addEventListener('change', () => this.selectSoundpack(dockSelect.value));
    }
  }

  selectSoundpack(packId) {
    const pack = this.audio.setSoundpack(packId);
    if (!pack) return;

    document.querySelectorAll('.start-mood-pill').forEach((el) => {
      el.classList.toggle('active', el.dataset.packId === packId);
    });
    document.querySelectorAll('.pack-pill').forEach((el) => {
      el.classList.toggle('active', el.dataset.packId === packId);
    });
    const dockSelect = document.getElementById('dock-pack-select');
    if (dockSelect) dockSelect.value = packId;

    this.drawShaperScopes();
    if (this.callbacks.onSelectSoundpack) this.callbacks.onSelectSoundpack(pack);
    this.toast(`Soundpack: ${pack.name} (${pack.keyLabel})`);
  }

  initTempoControls() {
    const box = document.getElementById('tempo-box');
    const bpmVal = document.getElementById('bpm-val');
    const bpmInput = document.getElementById('bpm-input');
    if (!box || !bpmVal || !bpmInput) return;

    let dragging = false;
    let startX = 0;
    let startBpm = this.audio.currentBpm;

    const onMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      this.audio.setUnifiedTempo({ bpm: Math.round(startBpm + dx * 0.35) });
      this.syncTempoUI();
    };

    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    box.addEventListener('pointerdown', (e) => {
      if (e.target === bpmInput) return;
      dragging = true;
      startX = e.clientX;
      startBpm = this.audio.currentBpm;
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });

    bpmVal.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      bpmInput.value = String(this.audio.currentBpm);
      bpmVal.classList.add('hidden');
      bpmInput.classList.remove('hidden');
      bpmInput.focus();
      bpmInput.select();
    });

    const commitBpm = () => {
      const parsed = parseInt(bpmInput.value, 10);
      if (Number.isFinite(parsed)) {
        this.audio.setUnifiedTempo({ bpm: parsed });
        this.syncTempoUI();
      }
      bpmInput.classList.add('hidden');
      bpmVal.classList.remove('hidden');
    };

    bpmInput.addEventListener('blur', commitBpm);
    bpmInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitBpm();
      } else if (e.key === 'Escape') {
        bpmInput.classList.add('hidden');
        bpmVal.classList.remove('hidden');
      }
    });
  }

  syncTempoUI() {
    const bpmVal = document.getElementById('bpm-val');
    const speedVal = document.getElementById('speed-val');
    if (bpmVal) bpmVal.textContent = String(this.audio.currentBpm);
    if (speedVal) speedVal.textContent = `${this.audio.walkSpeed.toFixed(1)} m/s`;
  }

  renderVoiceStrip() {
    const strip = document.getElementById('voice-strip');
    if (!strip) return;
    strip.innerHTML = '';

    ACTIVE_VOICE_KEYS.forEach((vk) => {
      const cfg = VOICE_CONFIG[vk];
      const pad = document.createElement('div');
      pad.className = 'voice-pad';
      pad.dataset.voice = vk;
      pad.title = `${cfg.label} — Click to audition & edit in Shaper · Right-click to Mute`;

      const top = document.createElement('div');
      top.className = 'voice-pad-top';
      top.innerHTML = `<span style="color:${cfg.colorCss}">${cfg.shortName}</span><span class="dim">${cfg.scaleLevel[0]}</span>`;

      const sub = document.createElement('div');
      sub.className = 'voice-pad-sub';
      sub.textContent = `${cfg.triggerMode} · ${cfg.scaleLevel}`;

      const bar = document.createElement('div');
      bar.className = 'voice-pad-bar';
      bar.style.background = cfg.colorCss;

      pad.appendChild(top);
      pad.appendChild(sub);
      pad.appendChild(bar);

      pad.addEventListener('click', () => {
        this.audio.init();
        this.audio.startSequencerLoop();
        this.audio.triggerVoiceStep(vk, this.audio.currentStep, 0.9, false);
        this.voicePeakMeters[vk] = 1.0;
        this.selectShaperVoice(vk);
      });

      pad.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        this.audio.layerMix[vk].muted = !this.audio.layerMix[vk].muted;
        this.syncSequencerStepsUI();
      });

      this.voicePadEls[vk] = { pad, bar };
      strip.appendChild(pad);
    });
  }

  renderMasterKnobs() {
    const container = document.getElementById('master-knobs-container');
    if (!container) return;
    container.innerHTML = '';

    this.masterKnobs.volume = createRotaryKnob({
      label: 'MST',
      min: 0,
      max: 1,
      step: 0.01,
      value: this.audio.masterMix.volume,
      defaultValue: 0.8,
      formatFn: (v) => `${Math.round(v * 100)}%`,
      onChange: (v) => this.audio.setMasterVolume(v),
    });

    this.masterKnobs.djFilter = createRotaryKnob({
      label: 'HP/LP',
      min: -1,
      max: 1,
      step: 0.01,
      value: this.audio.masterMix.djFilter,
      defaultValue: 0.0,
      formatFn: formatDjFilter,
      accentColor: '#4ea8ff',
      onChange: (v) => this.audio.setMasterDjFilter(v),
    });

    this.masterKnobs.reverb = createRotaryKnob({
      label: 'REV',
      min: 0,
      max: 1,
      step: 0.01,
      value: this.audio.masterMix.reverb,
      defaultValue: 0.42,
      formatFn: (v) => `${Math.round(v * 100)}%`,
      onChange: (v) => this.audio.setMasterReverb(v),
    });

    this.masterKnobs.delay = createRotaryKnob({
      label: 'DLY',
      min: 0,
      max: 0.9,
      step: 0.01,
      value: this.audio.masterMix.delay,
      defaultValue: 0.25,
      formatFn: (v) => `${Math.round(v * 100)}%`,
      onChange: (v) => this.audio.setMasterDelay(v),
    });

    Object.values(this.masterKnobs).forEach((k) => container.appendChild(k.element));
  }

  renderSequencerMatrix() {
    const matrix = document.getElementById('seq-matrix');
    if (!matrix) return;
    matrix.innerHTML = '';

    ACTIVE_VOICE_KEYS.forEach((vk) => {
      const cfg = VOICE_CONFIG[vk];
      const mix = this.audio.layerMix[vk];

      const row = document.createElement('div');
      row.className = 'seq-row';
      row.dataset.voice = vk;

      const labelWrap = document.createElement('div');
      labelWrap.className = 'seq-row-label';
      labelWrap.style.cursor = 'pointer';
      labelWrap.title = `Select ${cfg.shortName} in Sound Shaper`;
      labelWrap.innerHTML = `
        <div class="seq-voice-swatch" style="background:${cfg.colorCss}"></div>
        <div class="seq-voice-names">
          <strong style="color:${cfg.colorCss}">${cfg.shortName}</strong>
          <span>${cfg.triggerMode} · ${cfg.scaleLevel}</span>
        </div>
      `;
      labelWrap.addEventListener('click', () => {
        this.selectShaperVoice(vk);
      });

      const mixerWrap = document.createElement('div');
      mixerWrap.className = 'seq-row-mixer';

      const mBtn = document.createElement('button');
      mBtn.type = 'button';
      mBtn.className = 'ms-btn';
      mBtn.textContent = 'M';
      mBtn.title = `Mute ${cfg.shortName}`;
      mBtn.addEventListener('click', () => {
        mix.muted = !mix.muted;
        this.syncSequencerStepsUI();
      });

      const sBtn = document.createElement('button');
      sBtn.type = 'button';
      sBtn.className = 'ms-btn';
      sBtn.textContent = 'S';
      sBtn.title = `Solo ${cfg.shortName}`;
      sBtn.addEventListener('click', () => {
        mix.solo = !mix.solo;
        this.syncSequencerStepsUI();
      });

      this.voiceMuteBtns[vk] = mBtn;
      this.voiceSoloBtns[vk] = sBtn;

      const volKnob = createRotaryKnob({
        label: 'VOL',
        min: 0,
        max: 1,
        step: 0.01,
        value: mix.vol,
        defaultValue: 0.85,
        small: true,
        accentColor: cfg.colorCss,
        formatFn: (v) => `${Math.round(v * 100)}`,
        onChange: (v) => {
          mix.vol = v;
        },
      });

      const panKnob = createRotaryKnob({
        label: 'PAN',
        min: -1,
        max: 1,
        step: 0.02,
        value: mix.pan,
        defaultValue: 0,
        small: true,
        accentColor: cfg.colorCss,
        formatFn: formatPan,
        onChange: (v) => {
          mix.pan = v;
        },
      });

      const fltKnob = createRotaryKnob({
        label: 'FLT',
        min: 0,
        max: 1,
        step: 0.01,
        value: mix.filter,
        defaultValue: 1,
        small: true,
        accentColor: cfg.colorCss,
        formatFn: formatFilterHz,
        onChange: (v) => {
          mix.filter = v;
        },
      });

      mixerWrap.appendChild(mBtn);
      mixerWrap.appendChild(sBtn);
      mixerWrap.appendChild(volKnob.element);
      mixerWrap.appendChild(panKnob.element);
      mixerWrap.appendChild(fltKnob.element);

      const stepsGrid = document.createElement('div');
      stepsGrid.className = 'seq-steps-grid';
      this.stepCellsByVoice[vk] = [];

      for (let s = 0; s < 16; s++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = `seq-step${s % 4 === 0 ? ' beat-start' : ''}`;
        cell.dataset.step = String(s);
        cell.dataset.voice = vk;
        cell.title = `${cfg.shortName} Step ${s + 1}`;
        cell.addEventListener('click', () => {
          this.audio.init();
          this.audio.startSequencerLoop();
          const added = this.audio.toggleStep(s, vk);
          if (added) {
            this.audio.triggerVoiceStep(vk, s, 0.85, false);
            this.voicePeakMeters[vk] = 1.0;
          }
          this.syncSequencerStepsUI();
          if (this.callbacks.onPatternChanged) {
            this.callbacks.onPatternChanged(vk, this.audio.getVoicePatternString(vk));
          }
          if (this.callbacks.onStepToggled) {
            this.callbacks.onStepToggled(vk, s, added);
          }
        });
        this.stepCellsByVoice[vk].push(cell);
        stepsGrid.appendChild(cell);
      }

      row.appendChild(labelWrap);
      row.appendChild(mixerWrap);
      row.appendChild(stepsGrid);
      matrix.appendChild(row);
    });
  }

  renderSoundShaper() {
    const tabsEl = document.getElementById('shaper-voice-tabs');
    const knobsEl = document.getElementById('shaper-knobs-row');
    if (!tabsEl || !knobsEl) return;

    tabsEl.innerHTML = '';
    ACTIVE_VOICE_KEYS.forEach((vk) => {
      const cfg = VOICE_CONFIG[vk];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `shaper-tab${vk === this.activeShaperVoice ? ' active' : ''}`;
      btn.dataset.voice = vk;
      btn.textContent = cfg.shortName;
      btn.addEventListener('click', () => this.selectShaperVoice(vk));
      tabsEl.appendChild(btn);
    });

    knobsEl.innerHTML = '';
    const knobDefs = [
      { key: 'trimStart', label: 'TRIM', min: 0, max: 0.85, step: 0.01, def: 0, fmt: (v) => `${Math.round(v * 100)}%` },
      { key: 'length', label: 'LEN', min: 0.15, max: 1.0, step: 0.01, def: 1.0, fmt: (v) => `${Math.round(v * 100)}%` },
      { key: 'pitch', label: 'PITCH', min: -12, max: 12, step: 1, def: 0, fmt: (v) => `${v > 0 ? '+' : ''}${Math.round(v)}st` },
      { key: 'attack', label: 'ATT', min: 0.002, max: 0.25, step: 0.002, def: 0.006, fmt: (v) => `${Math.round(v * 1000)}ms` },
      { key: 'sustain', label: 'SUS', min: 0.1, max: 1.0, step: 0.01, def: 0.7, fmt: (v) => `${Math.round(v * 100)}%` },
      { key: 'filter', label: 'FLT', min: 0, max: 1.0, step: 0.01, def: 1.0, fmt: formatFilterHz },
      { key: 'drive', label: 'DRV', min: 0, max: 1.0, step: 0.01, def: 0, fmt: (v) => `${Math.round(v * 100)}%` },
      { key: 'reverb', label: 'REV', min: 0, max: 1.0, step: 0.01, def: 0.55, fmt: (v) => `${Math.round(v * 100)}%` },
      { key: 'delay', label: 'DLY', min: 0, max: 0.9, step: 0.01, def: 0.25, fmt: (v) => `${Math.round(v * 100)}%` },
    ];

    const mix = this.audio.layerMix[this.activeShaperVoice];
    knobDefs.forEach((def) => {
      const k = createRotaryKnob({
        label: def.label,
        min: def.min,
        max: def.max,
        step: def.step,
        value: mix[def.key],
        defaultValue: def.def,
        formatFn: def.fmt,
        onChange: (val) => {
          const activeMix = this.audio.layerMix[this.activeShaperVoice];
          if (!activeMix) return;
          activeMix[def.key] = val;
          this.drawShaperScopes();
        },
      });
      this.shaperKnobs[def.key] = k;
      knobsEl.appendChild(k.element);
    });

    const eucBtn = document.getElementById('btn-fill-euclidean');
    const pulseBtn = document.getElementById('btn-fill-quarter');
    const clearBtn = document.getElementById('btn-clear-voice');
    const testBtn = document.getElementById('btn-test-voice');

    if (eucBtn) {
      eucBtn.onclick = () => {
        this.audio.init();
        this.audio.startSequencerLoop();
        const euclideanPresets = {
          EXT_STAIR: '1000100010001000',
          EXT_COLUMNS: '1010010110100100',
          ENTRANCE_GLASS: '1000000010000000',
          FOYER_VOID: '1000000000000000',
          FOYER_FRAMES: '0010010000100101',
          INT_STAIR_DOWN: '1010101010101010',
          SKYLIGHT_ROOF: '0000100000001000',
        };
        const mask = euclideanPresets[this.activeShaperVoice] || '1000100010001000';
        this.audio.applyPatternString(this.activeShaperVoice, mask);
        this.syncSequencerStepsUI();
        if (this.callbacks.onPatternChanged) {
          this.callbacks.onPatternChanged(this.activeShaperVoice, mask);
        }
        this.toast(`Applied Euclidean pattern to ${VOICE_CONFIG[this.activeShaperVoice].shortName}`);
      };
    }

    if (pulseBtn) {
      pulseBtn.onclick = () => {
        this.audio.init();
        this.audio.startSequencerLoop();
        const mask = '1000100010001000';
        this.audio.applyPatternString(this.activeShaperVoice, mask);
        this.syncSequencerStepsUI();
        if (this.callbacks.onPatternChanged) {
          this.callbacks.onPatternChanged(this.activeShaperVoice, mask);
        }
      };
    }

    if (clearBtn) {
      clearBtn.onclick = () => {
        this.audio.clearVoiceLayer(this.activeShaperVoice);
        this.syncSequencerStepsUI();
        if (this.callbacks.onPatternChanged) {
          this.callbacks.onPatternChanged(this.activeShaperVoice, '0000000000000000');
        }
      };
    }

    if (testBtn) {
      testBtn.onclick = () => {
        this.audio.init();
        this.audio.startSequencerLoop();
        this.audio.triggerVoiceStep(this.activeShaperVoice, this.audio.currentStep, 0.95, false);
        this.voicePeakMeters[this.activeShaperVoice] = 1.0;
      };
    }

    this.drawShaperScopes();
  }

  selectShaperVoice(vk) {
    if (!VOICE_CONFIG[vk] || vk === 'CONTEXT_MASS') return;
    this.activeShaperVoice = vk;

    document.querySelectorAll('.shaper-tab').forEach((el) => {
      el.classList.toggle('active', el.dataset.voice === vk);
    });

    const mix = this.audio.layerMix[vk];
    if (mix) {
      Object.entries(this.shaperKnobs).forEach(([key, knob]) => {
        if (key in mix) knob.setValue(mix[key], false);
      });
    }
    this.drawShaperScopes();
  }

  drawShaperScopes() {
    const waveCanvas = document.getElementById('shaper-wave-canvas');
    const envCanvas = document.getElementById('shaper-env-canvas');
    const vk = this.activeShaperVoice;
    const mix = this.audio.layerMix[vk];
    const cfg = VOICE_CONFIG[vk];
    if (!mix || !cfg) return;

    if (waveCanvas) {
      const ctx = waveCanvas.getContext('2d');
      const w = waveCanvas.width;
      const h = waveCanvas.height;
      ctx.fillStyle = '#040508';
      ctx.fillRect(0, 0, w, h);

      const trimX = mix.trimStart * w;
      const sliceW = Math.max(4, mix.length * (w - trimX));
      ctx.fillStyle = 'rgba(229, 195, 120, 0.14)';
      ctx.fillRect(trimX, 0, sliceW, h);

      ctx.strokeStyle = cfg.colorCss || '#e5c378';
      ctx.lineWidth = 1.2;
      ctx.beginPath();

      const buf = this.audio.stemBuffers?.[vk];
      if (buf) {
        const ch = buf.getChannelData(0);
        const step = Math.max(1, Math.floor(ch.length / w));
        for (let x = 0; x < w; x++) {
          let peak = 0;
          const idx0 = x * step;
          for (let j = 0; j < step; j++) {
            const v = Math.abs(ch[idx0 + j] || 0);
            if (v > peak) peak = v;
          }
          const yTop = h * 0.5 - peak * h * 0.44;
          const yBot = h * 0.5 + peak * h * 0.44;
          ctx.moveTo(x, yTop);
          ctx.lineTo(x, yBot);
        }
      } else {
        for (let x = 0; x < w; x++) {
          const t = (x / w) * Math.PI * 10;
          const amp = (0.35 + 0.15 * Math.sin(t * 0.35)) * Math.sin(t + (mix.pitch || 0) * 0.25);
          const y = h * 0.5 + amp * h * 0.4;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      }
      ctx.stroke();

      ctx.strokeStyle = '#e5c378';
      ctx.beginPath();
      ctx.moveTo(trimX, 0);
      ctx.lineTo(trimX, h);
      ctx.stroke();
    }

    if (envCanvas) {
      const ctx = envCanvas.getContext('2d');
      const w = envCanvas.width;
      const h = envCanvas.height;
      ctx.fillStyle = '#040508';
      ctx.fillRect(0, 0, w, h);

      const attX = clamp((mix.attack / 0.25) * (w * 0.38), 4, w * 0.4);
      const lenW = clamp(mix.length * w, attX + 12, w - 4);
      const susY = h - 6 - mix.sustain * (h - 14);

      ctx.strokeStyle = '#4ea8ff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(2, h - 4);
      ctx.lineTo(attX, 6);
      ctx.lineTo(attX + (lenW - attX) * 0.68, susY);
      ctx.lineTo(lenW, h - 4);
      ctx.stroke();
    }
  }

  bindDockButtons() {
    const playBtn = document.getElementById('btn-seq-play');
    const metroBtn = document.getElementById('btn-metronome');
    const recBtn = document.getElementById('btn-rec-live');
    const exportWavBtn = document.getElementById('btn-export-wav');
    const clearBtn = document.getElementById('btn-seq-clear');
    const studioBtn = document.getElementById('btn-toggle-studio');
    const backdrop = document.getElementById('studio-backdrop');

    if (playBtn) {
      const updatePlayLabel = () => {
        playBtn.textContent = this.audio.isRunning ? 'Pause' : 'Play';
        playBtn.classList.toggle('active', this.audio.isRunning);
      };
      updatePlayLabel();
      playBtn.addEventListener('click', () => {
        this.audio.init();
        this.audio.startSequencerLoop();
        this.audio.isRunning = !this.audio.isRunning;
        updatePlayLabel();
      });
      this._syncPlayBtn = updatePlayLabel;
    }

    if (metroBtn) {
      metroBtn.addEventListener('click', () => {
        this.audio.init();
        this.audio.isMetronomeOn = !this.audio.isMetronomeOn;
        metroBtn.classList.toggle('active', this.audio.isMetronomeOn);
        this.toast(`Metronome ${this.audio.isMetronomeOn ? 'On' : 'Off'}`);
      });
    }

    if (recBtn) {
      recBtn.addEventListener('click', () => {
        const res = this.audio.toggleLiveRecording((blob, ext) => {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `IMA_BIM_Performance_${Date.now()}.${ext}`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          this.toast('Live performance audio saved.');
        });
        if (!res.supported) {
          this.toast('Live recording not supported in this browser.');
          return;
        }
        recBtn.classList.toggle('active', res.recording);
        recBtn.textContent = res.recording ? 'Stop Rec' : 'Rec';
      });
    }

    if (exportWavBtn) {
      exportWavBtn.addEventListener('click', async () => {
        exportWavBtn.disabled = true;
        exportWavBtn.textContent = 'Rendering...';
        try {
          const blob = await this.audio.exportSequencerWav(2);
          if (!blob) {
            this.toast('Add at least 1 sequencer step before exporting WAV.');
          } else {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `IMA_BIM_Mix_${this.audio.currentBpm}BPM.wav`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 4000);
            this.toast('Rendered 2-bar stereo .WAV stem mix!');
          }
        } finally {
          exportWavBtn.disabled = false;
          exportWavBtn.textContent = 'Export .WAV';
        }
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        this.audio.clearAllSteps();
        this.syncSequencerStepsUI();
        ACTIVE_VOICE_KEYS.forEach((vk) => {
          if (this.callbacks.onPatternChanged) {
            this.callbacks.onPatternChanged(vk, '0000000000000000');
          }
        });
        this.toast('Cleared all 16-step patterns.');
      });
    }

    if (studioBtn) {
      studioBtn.addEventListener('click', () => this.toggleStudioMode());
    }
    if (backdrop) {
      backdrop.addEventListener('click', () => this.toggleStudioMode(false));
    }
  }

  toggleStudioMode(force = null) {
    const panel = document.getElementById('studio-panel');
    const backdrop = document.getElementById('studio-backdrop');
    const btn = document.getElementById('btn-toggle-studio');
    if (!panel) return;

    this.isStudioOpen = force === null ? !this.isStudioOpen : Boolean(force);
    panel.classList.toggle('hidden', !this.isStudioOpen);
    if (backdrop) backdrop.classList.toggle('hidden', !this.isStudioOpen);
    if (btn) btn.classList.toggle('active', this.isStudioOpen);

    if (this.isStudioOpen) {
      this.drawShaperScopes();
    }
    return this.isStudioOpen;
  }

  syncSequencerStepsUI() {
    ACTIVE_VOICE_KEYS.forEach((vk) => {
      const cfg = VOICE_CONFIG[vk];
      const mix = this.audio.layerMix[vk];
      const audible = this.audio.isVoiceAudible(vk);

      if (this.voicePadEls[vk]) {
        this.voicePadEls[vk].pad.classList.toggle('muted', !audible);
      }
      if (this.voiceMuteBtns[vk]) {
        this.voiceMuteBtns[vk].classList.toggle('mute-on', Boolean(mix.muted));
      }
      if (this.voiceSoloBtns[vk]) {
        this.voiceSoloBtns[vk].classList.toggle('solo-on', Boolean(mix.solo));
      }

      const cells = this.stepCellsByVoice[vk] || [];
      cells.forEach((cell, stepIdx) => {
        const active = this.audio.sequencerSteps[stepIdx]?.some((e) => e.voice === vk);
        cell.classList.toggle('active', Boolean(active));
        cell.style.background = active ? cfg.colorCss : 'rgba(255, 255, 255, 0.04)';
        cell.style.borderColor = active ? cfg.colorCss : 'rgba(255, 255, 255, 0.12)';
      });
    });

    if (this._syncPlayBtn) this._syncPlayBtn();
  }

  syncPlayhead(stepIdx) {
    ACTIVE_VOICE_KEYS.forEach((vk) => {
      const cells = this.stepCellsByVoice[vk] || [];
      cells.forEach((c, idx) => {
        c.classList.toggle('playhead', idx === stepIdx);
      });
    });
  }

  pulseVoice(vk, strength = 1.0) {
    if (vk in this.voicePeakMeters) {
      this.voicePeakMeters[vk] = Math.max(this.voicePeakMeters[vk], strength);
    }
  }

  syncVoiceMeters(dt = 0.016) {
    ACTIVE_VOICE_KEYS.forEach((vk) => {
      const entry = this.voicePadEls[vk];
      if (!entry) return;
      this.voicePeakMeters[vk] = Math.max(0, (this.voicePeakMeters[vk] || 0) - dt * 2.4);
      const lvl = Math.max(this.audio.voiceLevels[vk] || 0, this.voicePeakMeters[vk]);
      entry.bar.style.width = `${Math.round(clamp(lvl, 0, 1) * 100)}%`;
    });
  }

  updateDjVisualizer() {
    if (!this.isStudioOpen) return;
    const canvas = document.getElementById('dj-viz-canvas');
    const analyser = this.audio.analyserNode;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#040508';
    ctx.fillRect(0, 0, w, h);

    if (!analyser) return;
    if (!this.freqData || this.freqData.length !== analyser.frequencyBinCount) {
      this.freqData = new Uint8Array(analyser.frequencyBinCount);
    }
    analyser.getByteFrequencyData(this.freqData);

    const bars = 40;
    const barW = (w - 4) / bars;
    for (let i = 0; i < bars; i++) {
      const binIdx = Math.floor((i / bars) * (this.freqData.length * 0.55));
      const v = this.freqData[binIdx] / 255;
      const barH = Math.max(2, v * (h - 6));
      ctx.fillStyle = i < 12 ? '#e5c378' : '#4ea8ff';
      ctx.fillRect(2 + i * barW, h - barH - 2, Math.max(2, barW - 2), barH);
    }
  }
}
