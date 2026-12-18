import { ACTIVE_VOICE_KEYS, VOICE_CONFIG } from '../ifc/ifcSchema.js';

export const BASE_BPM = 116;

export const SOUNDPACKS = {
  LMMS_CUSTOM: {
    id: 'LMMS_CUSTOM',
    name: 'Galerie Studio',
    shortName: 'Studio WAV',
    keyLabel: 'LMMS · C Min',
    accent: '#e5c378',
    bgHex: 0x050609,
    fogHex: 0x050609,
    foyerLightHex: 0xe5c378,
    fillLightHex: 0x8ab4f8,
    useLmmsStems: true,
    ambientChords: {
      FOYER_VOID: [65.41, 98.0, 130.81, 155.56, 196.0, 293.66],
      ENTRANCE_GLASS: [311.13, 392.0, 466.16, 587.33, 698.46],
      SKYLIGHT_ROOF: [392.0, 466.16, 523.25, 587.33, 783.99],
    },
  },
  NOCTURNE: {
    id: 'NOCTURNE',
    name: 'Nocturne Clearing',
    shortName: 'Nocturne',
    keyLabel: 'C# Min · Forest',
    accent: '#72efdd',
    bgHex: 0x04070a,
    fogHex: 0x04070a,
    foyerLightHex: 0x72efdd,
    fillLightHex: 0x4ea8ff,
    useLmmsStems: false,
    ambientChords: {
      FOYER_VOID: [69.3, 103.83, 138.59, 164.81, 207.65, 311.13],
      ENTRANCE_GLASS: [277.18, 329.63, 415.3, 493.88, 622.25],
      SKYLIGHT_ROOF: [415.3, 493.88, 554.37, 622.25, 830.61],
    },
    notes: {
      bass: [69.3, 82.41, 92.5, 103.83],
      pluck: [277.18, 329.63, 369.99, 415.3, 493.88, 554.37, 493.88, 415.3],
      bell: [554.37, 659.25, 830.61, 987.77],
      knock: [207.65, 246.94, 277.18, 329.63, 415.3, 493.88],
      cascade: [830.61, 739.99, 659.25, 622.25, 554.37, 493.88, 415.3, 369.99, 329.63, 277.18],
      roof: [830.61, 987.77, 1108.73, 1244.51],
    },
  },
  LYDIAN_MIST: {
    id: 'LYDIAN_MIST',
    name: 'Lilac Mist',
    shortName: 'Lilac Mist',
    keyLabel: 'E Lydian · Handpan',
    accent: '#c792ea',
    bgHex: 0x0b0712,
    fogHex: 0x0b0712,
    foyerLightHex: 0xc792ea,
    fillLightHex: 0x9d7cd8,
    useLmmsStems: false,
    ambientChords: {
      FOYER_VOID: [82.41, 123.47, 164.81, 207.65, 233.08, 311.13],
      ENTRANCE_GLASS: [329.63, 415.3, 466.16, 493.88, 622.25],
      SKYLIGHT_ROOF: [493.88, 622.25, 739.99, 830.61, 932.33],
    },
    notes: {
      bass: [82.41, 92.5, 103.83, 116.54],
      pluck: [329.63, 415.3, 466.16, 493.88, 622.25, 659.25, 493.88, 415.3],
      bell: [659.25, 830.61, 932.33, 1244.51],
      knock: [246.94, 311.13, 329.63, 415.3, 466.16, 493.88],
      cascade: [932.33, 830.61, 739.99, 659.25, 622.25, 493.88, 466.16, 415.3, 329.63],
      roof: [987.77, 1244.51, 1318.51, 1479.98],
    },
  },
  LIMINAL_HALL: {
    id: 'LIMINAL_HALL',
    name: 'Liminal Hall',
    shortName: 'Liminal',
    keyLabel: 'G Dorian · Rhodes',
    accent: '#f6d365',
    bgHex: 0x100d07,
    fogHex: 0x100d07,
    foyerLightHex: 0xf6d365,
    fillLightHex: 0xd4a359,
    useLmmsStems: false,
    ambientChords: {
      FOYER_VOID: [98.0, 146.83, 196.0, 233.08, 261.63, 293.66],
      ENTRANCE_GLASS: [293.66, 349.23, 392.0, 466.16, 587.33],
      SKYLIGHT_ROOF: [392.0, 466.16, 587.33, 659.25, 783.99],
    },
    notes: {
      bass: [98.0, 116.54, 130.81, 146.83],
      pluck: [293.66, 349.23, 392.0, 466.16, 523.25, 587.33, 466.16, 392.0],
      bell: [587.33, 392.0, 466.16, 698.46],
      knock: [196.0, 233.08, 261.63, 293.66, 349.23, 392.0],
      cascade: [783.99, 698.46, 587.33, 523.25, 466.16, 440.0, 392.0, 349.23, 293.66],
      roof: [783.99, 932.33, 1046.5, 1174.66],
    },
  },
  DEEP_SEA: {
    id: 'DEEP_SEA',
    name: 'Deep Sea',
    shortName: 'Deep Sea',
    keyLabel: 'A Hirajoshi · Abyss',
    accent: '#48cae4',
    bgHex: 0x030b0f,
    fogHex: 0x030b0f,
    foyerLightHex: 0x48cae4,
    fillLightHex: 0x00b4d8,
    useLmmsStems: false,
    ambientChords: {
      FOYER_VOID: [55.0, 110.0, 130.81, 164.81, 174.61, 220.0],
      ENTRANCE_GLASS: [220.0, 246.94, 261.63, 329.63, 349.23],
      SKYLIGHT_ROOF: [329.63, 349.23, 440.0, 493.88, 523.25],
    },
    notes: {
      bass: [55.0, 65.41, 82.41, 87.31],
      pluck: [220.0, 246.94, 261.63, 329.63, 349.23, 440.0, 349.23, 329.63],
      bell: [440.0, 523.25, 659.25, 698.46],
      knock: [164.81, 174.61, 220.0, 246.94, 261.63, 329.63],
      cascade: [698.46, 659.25, 523.25, 493.88, 440.0, 349.23, 329.63, 261.63, 220.0],
      roof: [659.25, 698.46, 880.0, 1046.5],
    },
  },
};

export function createDefaultLayerMix(vk) {
  return {
    vol: 0.85,
    pan: 0.0,
    filter: 1.0,
    drive: 0.0,
    muted: false,
    solo: false,
    trimStart: 0.0,
    length: 1.0,
    pitch: 0,
    attack: 0.006,
    sustain: 0.7,
    reverb: vk === 'EXT_STAIR' ? 0.15 : 0.55,
    delay:
      vk === 'EXT_COLUMNS' || vk === 'FOYER_FRAMES'
        ? 0.45
        : vk === 'EXT_STAIR' || vk === 'FOYER_VOID'
          ? 0.0
          : 0.25,
  };
}

export function formatFilterHz(norm) {
  const hz = 250 * Math.pow(64, Math.max(0, Math.min(1, norm)));
  return hz >= 1000 ? `${(hz / 1000).toFixed(1)}k` : `${Math.round(hz)}`;
}

export function formatDjFilter(val) {
  if (Math.abs(val) < 0.04) return 'THRU';
  if (val < 0) {
    const hz = 120 * Math.pow(150, 1 + val);
    return hz >= 1000 ? `LP ${(hz / 1000).toFixed(1)}k` : `LP ${Math.round(hz)}`;
  }
  const hz = 25 * Math.pow(220, val);
  return hz >= 1000 ? `HP ${(hz / 1000).toFixed(1)}k` : `HP ${Math.round(hz)}`;
}

export function formatPan(pan) {
  if (Math.abs(pan) < 0.04) return 'C';
  const pct = Math.round(Math.abs(pan) * 100);
  return pan < 0 ? `L${pct}` : `R${pct}`;
}

export class SpatialAudioEngine {
  constructor() {
    this.audioCtx = null;
    this.masterGain = null;
    this.djFilterNode = null;
    this.pauseFilterNode = null;
    this.pauseGainNode = null;
    this.analyserNode = null;
    this.compressor = null;
    this.reverbNode = null;
    this.reverbSendGain = null;
    this.delayNode = null;
    this.delaySendGain = null;
    this.mediaStreamDest = null;

    this.liveRecorder = null;
    this.liveRecChunks = [];
    this.isLiveRecording = false;

    this.isRunning = true;
    this.isMuted = false;
    this.isPauseMuffled = false;
    this.interactionMode = 'AUTONOMOUS'; // 'AUTONOMOUS' | 'ACTIVE'
    this.activeSoundpackId = 'LMMS_CUSTOM';

    this.currentBpm = BASE_BPM;
    this.walkSpeed = 2.4;

    this.currentStep = 0;
    this.schedulerStep = 0;
    this.nextStepTime = 0;
    this.lastStepTime = 0;
    this.nextStepExpectedTime = 0;
    this.schedulerTimerId = null;
    this.uiStepQueue = [];

    this.isMetronomeOn = false;
    this.sequencerSteps = Array.from({ length: 16 }, () => []);

    this.masterMix = { volume: 0.8, djFilter: 0.0, reverb: 0.42, delay: 0.25 };
    this.layerMix = {};
    ACTIVE_VOICE_KEYS.forEach((vk) => {
      this.layerMix[vk] = createDefaultLayerMix(vk);
    });

    this.voiceLevels = {};
    this.voiceTargetLevels = {};
    ACTIVE_VOICE_KEYS.forEach((vk) => {
      this.voiceLevels[vk] = 0;
      this.voiceTargetLevels[vk] = 0;
    });

    this.continuousNodes = {};
    this.stemBuffers = {};
    this.stemLoopSources = {};
    this.activeVoiceInstances = {};
    this.stemLoadPromise = null;
    this.distortionCurveCache = {};

    this.onStepCallback = null;
    this.onStemLoadedCallback = null;
  }

  init() {
    if (this.audioCtx) {
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      return;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    this.audioCtx = new AudioContextClass();
    const graph = this.buildMasterAudioGraph(
      this.audioCtx,
      this.isMuted ? 0.00001 : this.masterMix.volume,
      this.masterMix.djFilter,
      this.masterMix.reverb,
      this.masterMix.delay,
      true
    );

    this.compressor = graph.compressor;
    this.masterGain = graph.masterGain;
    this.djFilterNode = graph.djFilterNode;
    this.pauseFilterNode = graph.pauseFilterNode;
    this.pauseGainNode = graph.pauseGainNode;
    this.analyserNode = graph.analyserNode;
    this.mediaStreamDest = graph.mediaStreamDest;
    this.reverbNode = graph.reverbNode;
    this.reverbSendGain = graph.reverbSendGain;
    this.delayNode = graph.delayNode;
    this.delaySendGain = graph.delaySendGain;

    this.loadStems();
    this.setupContinuousVoices();
    this.startSequencerLoop();
  }

  applyDjFilterParams(filterNode, val, when) {
    if (!filterNode) return;
    if (Math.abs(val) < 0.04) {
      filterNode.type = 'allpass';
      filterNode.frequency.setTargetAtTime(1000, when, 0.015);
      filterNode.Q.setTargetAtTime(0.7, when, 0.015);
    } else if (val < 0) {
      const hz = 120 * Math.pow(150, 1 + val);
      filterNode.type = 'lowpass';
      filterNode.frequency.setTargetAtTime(hz, when, 0.015);
      filterNode.Q.setTargetAtTime(1.4, when, 0.015);
    } else {
      const hz = 25 * Math.pow(220, val);
      filterNode.type = 'highpass';
      filterNode.frequency.setTargetAtTime(hz, when, 0.015);
      filterNode.Q.setTargetAtTime(1.4, when, 0.015);
    }
  }

  buildMasterAudioGraph(ctx, masterVol, djFilt, revAmt, dlyAmt, withLiveOutputs = false) {
    const now = ctx.currentTime;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-16, now);
    comp.knee.setValueAtTime(14, now);
    comp.ratio.setValueAtTime(4.5, now);
    comp.attack.setValueAtTime(0.008, now);
    comp.release.setValueAtTime(0.22, now);

    const mGain = ctx.createGain();
    mGain.gain.value = masterVol;

    const djFiltNode = ctx.createBiquadFilter();
    this.applyDjFilterParams(djFiltNode, djFilt, now);

    const rev = ctx.createConvolver();
    const revLen = Math.floor(ctx.sampleRate * 3.4);
    const impulse = ctx.createBuffer(2, revLen, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < revLen; i++) {
        const t = i / revLen;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.4) * 0.6;
      }
    }
    rev.buffer = impulse;
    const revSend = ctx.createGain();
    revSend.gain.value = revAmt;

    const dly = ctx.createDelay(1.0);
    dly.delayTime.value = 0.375;
    const dlyFeedback = ctx.createGain();
    dlyFeedback.gain.value = 0.34;
    const dlyFilter = ctx.createBiquadFilter();
    dlyFilter.type = 'lowpass';
    dlyFilter.frequency.value = 1800;
    const dlySend = ctx.createGain();
    dlySend.gain.value = dlyAmt;

    dly.connect(dlyFilter);
    dlyFilter.connect(dlyFeedback);
    dlyFeedback.connect(dly);
    dly.connect(dlySend);
    dlySend.connect(mGain);

    revSend.connect(rev);
    rev.connect(mGain);

    mGain.connect(djFiltNode);

    let pFilter = null;
    let pGain = null;
    let analyser = null;
    let mDest = null;

    if (withLiveOutputs && typeof ctx.createAnalyser === 'function') {
      pFilter = ctx.createBiquadFilter();
      pFilter.type = 'lowpass';
      pFilter.frequency.setValueAtTime(this.isPauseMuffled ? 420 : 20000, now);
      pFilter.Q.setValueAtTime(0.8, now);

      pGain = ctx.createGain();
      pGain.gain.setValueAtTime(this.isPauseMuffled ? 0.28 : 1.0, now);

      djFiltNode.connect(pFilter);
      pFilter.connect(pGain);
      pGain.connect(comp);

      analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.55;
      comp.connect(analyser);
      analyser.connect(ctx.destination);
      if (typeof ctx.createMediaStreamDestination === 'function') {
        mDest = ctx.createMediaStreamDestination();
        comp.connect(mDest);
      }
    } else {
      djFiltNode.connect(comp);
      comp.connect(ctx.destination);
    }

    return {
      compressor: comp,
      masterGain: mGain,
      djFilterNode: djFiltNode,
      pauseFilterNode: pFilter,
      pauseGainNode: pGain,
      analyserNode: analyser,
      mediaStreamDest: mDest,
      reverbNode: rev,
      reverbSendGain: revSend,
      delayNode: dly,
      delaySendGain: dlySend,
    };
  }

  async loadStems() {
    if (!this.audioCtx) return;
    if (this.stemLoadPromise) return this.stemLoadPromise;

    const inV2Pages =
      typeof window !== 'undefined' && /\/v2(\/|$)/.test(window.location.pathname || '');

    const tasks = ACTIVE_VOICE_KEYS.map(async (vk) => {
      const url = VOICE_CONFIG[vk]?.stemFile;
      if (!url) return;
      const altUrl = url.replace(/^\.\//, '../');
      const candidates = inV2Pages ? [altUrl, url] : [url, altUrl];
      try {
        let res = null;
        for (const candidate of candidates) {
          try {
            const attempt = await fetch(candidate);
            if (attempt.ok) {
              res = attempt;
              break;
            }
          } catch {
            // Try next stem URL candidate
          }
        }
        if (!res) return;
        const arrBuf = await res.arrayBuffer();
        const decoded = await this.audioCtx.decodeAudioData(arrBuf);
        this.stemBuffers[vk] = decoded;
        if (['FOYER_VOID', 'ENTRANCE_GLASS', 'SKYLIGHT_ROOF'].includes(vk)) {
          this.startStemLoop(vk);
        }
        if (this.onStemLoadedCallback) this.onStemLoadedCallback(vk);
      } catch {
        // Silent graceful fallback to Web Audio synth voices
      }
    });

    this.stemLoadPromise = Promise.all(tasks);
    return this.stemLoadPromise;
  }

  startStemLoop(vk) {
    if (!this.audioCtx || !this.stemBuffers[vk] || this.stemLoopSources[vk]) return;
    const buf = this.stemBuffers[vk];
    const src = this.audioCtx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const gain = this.audioCtx.createGain();
    gain.gain.value = 0.0001;

    const filter = this.audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = vk === 'FOYER_VOID' ? 280 : 950;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    if (this.reverbSendGain) gain.connect(this.reverbSendGain);
    if (this.delaySendGain && vk !== 'FOYER_VOID') gain.connect(this.delaySendGain);

    src.start(0);
    this.stemLoopSources[vk] = { src, gain, filter };
  }

  setupContinuousVoices() {
    const now = this.audioCtx.currentTime;

    const makePad = (vk, freqs, filterHz, detuneStep, types, gains, useDelay) => {
      const gNode = this.audioCtx.createGain();
      gNode.gain.value = 0.0001;
      const filt = this.audioCtx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = filterHz;

      const oscs = [];
      freqs.forEach((f, idx) => {
        const osc = this.audioCtx.createOscillator();
        osc.type = types(idx);
        osc.frequency.value = f;
        osc.detune.value = (idx - (freqs.length - 1) * 0.5) * detuneStep;
        const g = this.audioCtx.createGain();
        g.gain.value = gains(idx);
        osc.connect(g);
        g.connect(filt);
        osc.start(now);
        oscs.push(osc);
      });

      filt.connect(gNode);
      gNode.connect(this.masterGain);
      if (this.reverbSendGain) gNode.connect(this.reverbSendGain);
      if (useDelay && this.delaySendGain) gNode.connect(this.delaySendGain);
      this.continuousNodes[vk] = { gain: gNode, filter: filt, oscs };
    };

    makePad(
      'FOYER_VOID',
      [65.41, 98.0, 130.81, 155.56, 196.0, 293.66],
      280,
      3.5,
      (i) => (i < 2 ? 'sine' : 'sawtooth'),
      (i) => (i < 2 ? 0.16 : 0.045),
      false
    );

    makePad(
      'ENTRANCE_GLASS',
      [311.13, 392.0, 466.16, 587.33, 698.46],
      650,
      4.0,
      (i) => (i % 2 === 0 ? 'sine' : 'triangle'),
      () => 0.065,
      true
    );

    makePad(
      'SKYLIGHT_ROOF',
      [392.0, 466.16, 523.25, 587.33, 783.99],
      950,
      5.0,
      () => 'sine',
      () => 0.055,
      true
    );
  }

  setUnifiedTempo({ bpm = null, speed = null }) {
    if (bpm !== null && !Number.isNaN(bpm)) {
      this.currentBpm = Math.max(60, Math.min(200, Math.round(bpm)));
      this.walkSpeed = Math.max(0.8, Math.min(6.0, +((this.currentBpm - 68) / 20).toFixed(2)));
    } else if (speed !== null && !Number.isNaN(speed)) {
      this.walkSpeed = Math.max(0.8, Math.min(6.0, +parseFloat(speed).toFixed(2)));
      this.currentBpm = Math.round(68 + this.walkSpeed * 20);
    }
    return { bpm: this.currentBpm, speed: this.walkSpeed };
  }

  setMasterVolume(normVal) {
    const v = Math.max(0, Math.min(1, parseFloat(normVal) || 0));
    this.masterMix.volume = v;
    if (!this.isMuted && this.masterGain && this.audioCtx) {
      this.masterGain.gain.setTargetAtTime(Math.max(0, v), this.audioCtx.currentTime, 0.02);
    }
    return v;
  }

  setMasterDjFilter(val) {
    this.masterMix.djFilter = Math.max(-1, Math.min(1, val));
    if (this.djFilterNode && this.audioCtx) {
      this.applyDjFilterParams(this.djFilterNode, this.masterMix.djFilter, this.audioCtx.currentTime);
    }
  }

  setMasterReverb(val) {
    this.masterMix.reverb = Math.max(0, Math.min(1, val));
    if (this.reverbSendGain && this.audioCtx) {
      this.reverbSendGain.gain.setTargetAtTime(this.masterMix.reverb, this.audioCtx.currentTime, 0.02);
    }
  }

  setMasterDelay(val) {
    this.masterMix.delay = Math.max(0, Math.min(0.9, val));
    if (this.delaySendGain && this.audioCtx) {
      this.delaySendGain.gain.setTargetAtTime(this.masterMix.delay, this.audioCtx.currentTime, 0.02);
    }
  }

  setMuted(muted) {
    this.init();
    this.isMuted = Boolean(muted);
    if (this.masterGain && this.audioCtx) {
      const target = this.isMuted ? 0.00001 : Math.max(0.00001, this.masterMix.volume);
      this.masterGain.gain.setTargetAtTime(target, this.audioCtx.currentTime, 0.05);
    }
    return this.isMuted;
  }

  setPauseMuffled(muffled) {
    this.isPauseMuffled = Boolean(muffled);
    if (this.audioCtx) {
      const now = this.audioCtx.currentTime;
      if (this.pauseGainNode) {
        this.pauseGainNode.gain.setTargetAtTime(this.isPauseMuffled ? 0.28 : 1.0, now, 0.12);
      }
      if (this.pauseFilterNode) {
        this.pauseFilterNode.frequency.setTargetAtTime(this.isPauseMuffled ? 420 : 20000, now, 0.12);
      }
    }
  }

  setSoundpack(packId) {
    const pack = SOUNDPACKS[packId];
    if (!pack) return null;
    this.activeSoundpackId = packId;
    if (this.audioCtx && pack.ambientChords) {
      const now = this.audioCtx.currentTime;
      Object.entries(pack.ambientChords).forEach(([vk, freqs]) => {
        const node = this.continuousNodes[vk];
        if (node?.oscs) {
          node.oscs.forEach((osc, i) => {
            osc.frequency.setTargetAtTime(freqs[i % freqs.length], now, 0.14);
          });
        }
      });
    }
    return pack;
  }

  isVoiceAudible(voiceKey) {
    const mix = this.layerMix[voiceKey];
    if (!mix || mix.muted) return false;
    const anySolo = ACTIVE_VOICE_KEYS.some((vk) => this.layerMix[vk]?.solo);
    return anySolo ? Boolean(mix.solo) : true;
  }

  updateContinuousAudio(dt, spaceReverbScale = 0) {
    if (!this.audioCtx) return;
    const now = this.audioCtx.currentTime;
    const useLmmsStems = Boolean(SOUNDPACKS[this.activeSoundpackId]?.useLmmsStems);

    for (const key of ACTIVE_VOICE_KEYS) {
      const target = this.isMuted ? 0 : this.voiceTargetLevels[key] || 0;
      const curr = this.voiceLevels[key] || 0;
      const speed = target > curr ? 4.2 : 2.4;
      this.voiceLevels[key] = curr + (target - curr) * Math.min(1, dt * speed);
      if (this.voiceLevels[key] < 0.002 && target === 0) this.voiceLevels[key] = 0;
    }

    const activeGazeMax = Math.max(
      this.voiceLevels.EXT_COLUMNS,
      this.voiceLevels.ENTRANCE_GLASS,
      this.voiceLevels.FOYER_FRAMES,
      this.voiceLevels.INT_STAIR_DOWN,
      this.voiceLevels.SKYLIGHT_ROOF
    );
    const voidDuck = 1.0 - activeGazeMax * 0.45;

    const routeAmbientVoice = (vk, stemMul, synthMul, stemCutBase, stemCutSpan, synthCutBase, synthCutSpan) => {
      const rawLvl = vk === 'FOYER_VOID' ? this.voiceLevels.FOYER_VOID * voidDuck : this.voiceLevels[vk];
      const stemNode = this.stemLoopSources[vk];
      const synthNode = this.continuousNodes[vk];
      const preferStem = useLmmsStems && Boolean(stemNode);

      if (stemNode) {
        const g = preferStem ? rawLvl * stemMul : 0.0001;
        stemNode.gain.gain.setTargetAtTime(g, now, 0.1);
        stemNode.filter.frequency.setTargetAtTime(stemCutBase + rawLvl * stemCutSpan, now, 0.12);
      }
      if (synthNode) {
        const g = !preferStem ? rawLvl * synthMul : 0.0001;
        synthNode.gain.gain.setTargetAtTime(g, now, 0.1);
        synthNode.filter.frequency.setTargetAtTime(synthCutBase + rawLvl * synthCutSpan, now, 0.12);
      }
    };

    routeAmbientVoice('FOYER_VOID', 0.72, 0.52, 180, 1400, 180, 420);
    routeAmbientVoice('ENTRANCE_GLASS', 0.65, 0.44, 450, 2600, 420, 1450);
    routeAmbientVoice('SKYLIGHT_ROOF', 0.55, 0.4, 600, 2800, 500, 1800);

    if (this.reverbSendGain) {
      const revTarget = Math.min(
        1.0,
        Math.max(0.12, this.masterMix.reverb * 0.85 + this.voiceLevels.FOYER_VOID * 0.3 + spaceReverbScale * 0.2)
      );
      this.reverbSendGain.gain.setTargetAtTime(revTarget, now, 0.2);
    }
  }

  makeDistortionCurve(amount) {
    const clamped = Math.max(0, Math.min(1, amount));
    const bucket = Math.round(clamped * 50);
    if (this.distortionCurveCache[bucket]) return this.distortionCurveCache[bucket];
    const driveGain = 1 + clamped * 14;
    const norm = Math.tanh(driveGain) || 1;
    const n = 2048;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      curve[i] = Math.tanh(x * driveGain) / norm;
    }
    this.distortionCurveCache[bucket] = curve;
    return curve;
  }

  applyShapedEnvelope(gainParam, now, baseDur, peak, minAttack = 0.004, mix = null) {
    const lenScale = mix ? Math.max(0.15, Math.min(1.0, mix.length || 1.0)) : 1.0;
    const sus = mix ? Math.max(0.1, Math.min(1.0, mix.sustain ?? 0.7)) : 0.7;
    const dur = Math.max(0.05, baseDur * lenScale);
    const att = Math.min(dur * 0.45, Math.max(minAttack, mix ? mix.attack || minAttack : minAttack));
    const susHoldEnd = now + att + (dur - att) * (0.12 + 0.7 * sus);
    const susLevel = Math.max(0.002, peak * (0.18 + 0.82 * sus));

    gainParam.setValueAtTime(0.001, now);
    gainParam.linearRampToValueAtTime(peak, now + att);
    if (susHoldEnd > now + att + 0.002) {
      gainParam.exponentialRampToValueAtTime(susLevel, susHoldEnd);
    }
    gainParam.exponentialRampToValueAtTime(0.0008, now + dur);
    return dur;
  }

  triggerVoiceStep(voiceKey, stepIndex, intensity = 0.8, respectMix = true, when = null, elementOverrides = null) {
    if (!this.audioCtx || this.isMuted || intensity <= 0.02) return;
    if (!VOICE_CONFIG[voiceKey] || voiceKey === 'CONTEXT_MASS') return;

    this.scheduleVoiceStep(
      this.audioCtx,
      {
        master: this.masterGain,
        reverb: this.reverbSendGain,
        delay: this.delaySendGain,
        activeMap: this.activeVoiceInstances,
      },
      voiceKey,
      stepIndex,
      when !== null ? when : this.audioCtx.currentTime,
      intensity,
      respectMix,
      elementOverrides
    );
  }

  scheduleVoiceStep(ctx, targets, voiceKey, stepIndex, when, intensity = 0.8, respectMix = true, elementOverrides = null) {
    if (!ctx || intensity <= 0.02) return;
    const baseMix = this.layerMix[voiceKey] || createDefaultLayerMix(voiceKey);
    if (respectMix && !this.isVoiceAudible(voiceKey)) return;

    // Combine layer mix with BIM element-level IMA_Music & IMA_Acoustics parameters
    const elMusic = elementOverrides?.imaMusic || null;
    const elAcoustics = elementOverrides?.imaAcoustics || null;
    const mix = {
      ...baseMix,
      vol: baseMix.vol * (elMusic ? Math.max(0, Math.min(1.5, elMusic.Gain ?? 1.0)) : 1.0),
      pitch: baseMix.pitch + (elMusic ? Number(elMusic.PitchOffset || 0) : 0),
      filter: Math.max(0, Math.min(1, baseMix.filter * (elMusic ? Math.max(0.05, elMusic.FilterCutoff ?? 1.0) : 1.0))),
      reverb: elAcoustics ? Math.max(0, Math.min(1, (baseMix.reverb + elAcoustics.ReverbSend) * 0.5)) : baseMix.reverb,
      delay: elAcoustics ? Math.max(0, Math.min(1, (baseMix.delay + elAcoustics.DelaySend) * 0.5)) : baseMix.delay,
    };

    const effIntensity = intensity * mix.vol;
    if (effIntensity <= 0.01) return;

    const now = when;
    const targetMaster = targets.master;
    const targetReverb = targets.reverb;
    const targetDelay = targets.delay;
    const activeMap = targets.activeMap || this.activeVoiceInstances;
    const pitchRatio = Math.pow(2, (mix.pitch || 0) / 12);

    const stepFilter = ctx.createBiquadFilter();
    stepFilter.type = 'lowpass';
    stepFilter.frequency.setValueAtTime(250 * Math.pow(64, mix.filter), now);
    stepFilter.Q.setValueAtTime(0.85, now);

    let stepInputNode = stepFilter;
    if ((mix.drive || 0) > 0.02 && typeof ctx.createWaveShaper === 'function') {
      const shaper = ctx.createWaveShaper();
      shaper.curve = this.makeDistortionCurve(mix.drive);
      shaper.oversample = '2x';
      const driveTrim = ctx.createGain();
      driveTrim.gain.setValueAtTime(1.0 / (1.0 + mix.drive * 0.45), now);
      shaper.connect(driveTrim);
      driveTrim.connect(stepFilter);
      stepInputNode = shaper;
    }

    const stepOut =
      typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : ctx.createGain();
    if (stepOut.pan) {
      stepOut.pan.setValueAtTime(Math.max(-1, Math.min(1, mix.pan)), now);
    }
    stepFilter.connect(stepOut);
    stepOut.connect(targetMaster);

    if (targetReverb && mix.reverb > 0.005) {
      const revWet = ctx.createGain();
      revWet.gain.setValueAtTime(mix.reverb, now);
      stepOut.connect(revWet);
      revWet.connect(targetReverb);
    }
    if (targetDelay && mix.delay > 0.005) {
      const dlyWet = ctx.createGain();
      dlyWet.gain.setValueAtTime(mix.delay, now);
      stepOut.connect(dlyWet);
      dlyWet.connect(targetDelay);
    }

    const activePack = SOUNDPACKS[this.activeSoundpackId] || SOUNDPACKS.LMMS_CUSTOM;
    if (activePack.useLmmsStems && this.stemBuffers[voiceKey]) {
      const buf = this.stemBuffers[voiceKey];
      const prev = activeMap[voiceKey];
      if (prev && prev.endTime > now) {
        try {
          prev.gain.gain.cancelScheduledValues(now);
          prev.gain.gain.setTargetAtTime(0.0001, now, 0.004);
          prev.src.stop(now + 0.022);
        } catch {
          // ignore
        }
      }

      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.setValueAtTime(pitchRatio, now);

      const stepDurSec = 60 / this.currentBpm / 4;
      const offset = Math.min(buf.duration - 0.05, buf.duration * (mix.trimStart || 0));
      const availSourceLen = Math.max(0.05, buf.duration - offset);
      const availRealDur = availSourceLen / pitchRatio;
      const loopCapDur = Math.max(0.28, 16 * stepDurSec);
      const maxRealDur = Math.min(availRealDur, loopCapDur);
      const shapedDur = Math.max(0.06, maxRealDur * (mix.length || 1.0));

      const gain = ctx.createGain();
      const peak = Math.min(1.0, effIntensity * 0.88);
      this.applyShapedEnvelope(gain.gain, now, shapedDur, peak, 0.003, { ...mix, length: 1.0 });

      src.connect(gain);
      gain.connect(stepInputNode);

      src.start(now, offset, Math.min(availSourceLen, shapedDur * pitchRatio + 0.04));
      activeMap[voiceKey] = { src, gain, endTime: now + shapedDur };
      return;
    }

    const synthStepScale = BASE_BPM / this.currentBpm;
    if (!activePack.useLmmsStems && activePack.notes) {
      this.triggerMoodInstrument(
        ctx,
        stepInputNode,
        activePack,
        voiceKey,
        stepIndex,
        now,
        effIntensity,
        pitchRatio,
        mix,
        synthStepScale
      );
      return;
    }

    this.triggerLmmsFallbackSynth(
      ctx,
      stepInputNode,
      voiceKey,
      stepIndex,
      now,
      effIntensity,
      pitchRatio,
      mix,
      synthStepScale
    );
  }

  triggerLmmsFallbackSynth(ctx, stepInputNode, voiceKey, stepIndex, now, effIntensity, pitchRatio, mix, synthStepScale) {
    if (voiceKey === 'EXT_STAIR') {
      if (stepIndex % 4 === 0) {
        const kickOsc = ctx.createOscillator();
        const kickEnv = ctx.createGain();
        kickOsc.type = 'sine';
        kickOsc.frequency.setValueAtTime(118.0 * pitchRatio, now);
        kickOsc.frequency.exponentialRampToValueAtTime(42.0 * pitchRatio, now + 0.11);
        const dur = this.applyShapedEnvelope(kickEnv.gain, now, 0.24 * synthStepScale, Math.min(0.4, effIntensity * 0.36), 0.004, mix);
        kickOsc.connect(kickEnv);
        kickEnv.connect(stepInputNode);
        kickOsc.start(now);
        kickOsc.stop(now + dur + 0.02);
      } else if (stepIndex % 2 === 0) {
        const bassNotes = [65.41, 77.78, 87.31, 98.0];
        const freq = bassNotes[Math.floor(stepIndex / 4) % bassNotes.length] * pitchRatio;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const env = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(180 + effIntensity * 320, now);
        filter.frequency.exponentialRampToValueAtTime(95, now + 0.2 * synthStepScale);
        const dur = this.applyShapedEnvelope(env.gain, now, 0.22 * synthStepScale, Math.min(0.28, effIntensity * 0.24), 0.01, mix);
        osc.connect(filter);
        filter.connect(env);
        env.connect(stepInputNode);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      }
    } else if (voiceKey === 'EXT_COLUMNS') {
      const colArp = [261.63, 311.13, 392.0, 466.16, 587.33, 466.16, 392.0, 311.13];
      const freq = colArp[stepIndex % colArp.length] * pitchRatio;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(450 + effIntensity * 1200, now);
      filter.frequency.exponentialRampToValueAtTime(280, now + 0.2 * synthStepScale);
      const dur = this.applyShapedEnvelope(env.gain, now, 0.24 * synthStepScale, Math.min(0.3, effIntensity * 0.26), 0.008, mix);
      osc.connect(filter);
      filter.connect(env);
      env.connect(stepInputNode);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } else if (voiceKey === 'ENTRANCE_GLASS') {
      const glassNotes = [622.25, 698.46, 783.99, 932.33];
      const freq = glassNotes[Math.floor(stepIndex / 4) % glassNotes.length] * pitchRatio;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const dur = this.applyShapedEnvelope(env.gain, now, 0.65 * synthStepScale, Math.min(0.2, effIntensity * 0.18), 0.02, mix);
      osc.connect(env);
      env.connect(stepInputNode);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } else if (voiceKey === 'FOYER_VOID') {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(65.41 * pitchRatio, now);
      const dur = this.applyShapedEnvelope(env.gain, now, 0.95 * synthStepScale, Math.min(0.3, effIntensity * 0.26), 0.04, mix);
      osc.connect(env);
      env.connect(stepInputNode);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } else if (voiceKey === 'FOYER_FRAMES') {
      const frameNotes = [261.63, 311.13, 349.23, 392.0, 466.16, 523.25];
      const freq = frameNotes[stepIndex % frameNotes.length] * pitchRatio;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 1.003, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(380 + effIntensity * 1350, now);
      filter.frequency.exponentialRampToValueAtTime(220, now + 0.18 * synthStepScale);
      const dur = this.applyShapedEnvelope(env.gain, now, 0.2 * synthStepScale, Math.min(0.26, effIntensity * 0.22), 0.008, mix);
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(env);
      env.connect(stepInputNode);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + dur + 0.02);
      osc2.stop(now + dur + 0.02);
    } else if (voiceKey === 'INT_STAIR_DOWN') {
      const descendingScale = [783.99, 698.46, 622.25, 523.25, 466.16, 392.0, 349.23, 311.13, 261.63, 233.08, 196.0, 155.56];
      const freq = descendingScale[stepIndex % descendingScale.length] * pitchRatio;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420 + effIntensity * 1100, now);
      filter.frequency.exponentialRampToValueAtTime(240, now + 0.26 * synthStepScale);
      const dur = this.applyShapedEnvelope(env.gain, now, 0.28 * synthStepScale, Math.min(0.3, effIntensity * 0.26), 0.01, mix);
      osc.connect(filter);
      filter.connect(env);
      env.connect(stepInputNode);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } else if (voiceKey === 'SKYLIGHT_ROOF') {
      const skyArp = [783.99, 932.33, 1046.5, 1174.66];
      const freq = skyArp[Math.floor(stepIndex / 2) % skyArp.length] * pitchRatio;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const dur = this.applyShapedEnvelope(env.gain, now, 0.55 * synthStepScale, Math.min(0.18, effIntensity * 0.16), 0.02, mix);
      osc.connect(env);
      env.connect(stepInputNode);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
  }

  triggerMoodInstrument(ctx, stepInputNode, pack, voiceKey, stepIndex, now, effIntensity, pitchRatio, mix, synthStepScale) {
    const notes = pack.notes;
    if (voiceKey === 'EXT_STAIR') {
      if (stepIndex % 4 === 0) {
        const subRoot = (notes.bass[0] || 65.41) * pitchRatio;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(pack.id === 'DEEP_SEA' ? subRoot * 2.2 : subRoot * 1.9, now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(32, subRoot * 0.6), now + 0.13);
        const dur = this.applyShapedEnvelope(env.gain, now, 0.28 * synthStepScale, Math.min(0.42, effIntensity * 0.38), 0.004, mix);
        osc.connect(env);
        env.connect(stepInputNode);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      } else {
        const freq = notes.bass[Math.floor(stepIndex / 4) % notes.bass.length] * pitchRatio;
        const isEven = stepIndex % 2 === 0;
        const osc = ctx.createOscillator();
        const filt = ctx.createBiquadFilter();
        const env = ctx.createGain();
        osc.type = pack.id === 'LIMINAL_HALL' ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime((pack.id === 'LIMINAL_HALL' ? 420 : isEven ? 260 : 190) + effIntensity * 340, now);
        filt.frequency.exponentialRampToValueAtTime(110, now + 0.24 * synthStepScale);
        const dur = this.applyShapedEnvelope(
          env.gain,
          now,
          (isEven ? 0.26 : 0.16) * synthStepScale,
          Math.min(0.32, effIntensity * (isEven ? 0.26 : 0.17)),
          0.008,
          mix
        );
        osc.connect(filt);
        filt.connect(env);
        env.connect(stepInputNode);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      }
    } else if (voiceKey === 'EXT_COLUMNS') {
      const freq = notes.pluck[stepIndex % notes.pluck.length] * pitchRatio;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const overGain = ctx.createGain();
      const filt = ctx.createBiquadFilter();
      const env = ctx.createGain();

      osc.type = pack.id === 'DEEP_SEA' ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * (pack.id === 'LYDIAN_MIST' ? 4.0 : pack.id === 'LIMINAL_HALL' ? 3.0 : 2.0), now);
      overGain.gain.setValueAtTime(0.32, now);
      overGain.gain.exponentialRampToValueAtTime(0.01, now + 0.06);

      filt.type = 'lowpass';
      filt.Q.setValueAtTime(pack.id === 'DEEP_SEA' ? 5.5 : 1.8, now);
      filt.frequency.setValueAtTime(650 + effIntensity * 1900, now);
      filt.frequency.exponentialRampToValueAtTime(240, now + 0.25 * synthStepScale);

      const dur = this.applyShapedEnvelope(env.gain, now, 0.36 * synthStepScale, Math.min(0.34, effIntensity * 0.28), 0.005, mix);
      osc.connect(filt);
      overtone.connect(overGain);
      overGain.connect(filt);
      filt.connect(env);
      env.connect(stepInputNode);
      osc.start(now);
      overtone.start(now);
      osc.stop(now + dur + 0.02);
      overtone.stop(now + dur + 0.02);
    } else if (voiceKey === 'ENTRANCE_GLASS') {
      const freq = notes.bell[Math.floor(stepIndex / 4) % notes.bell.length] * pitchRatio;
      const carrier = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      const env = ctx.createGain();
      const modRatio = pack.id === 'DEEP_SEA' ? 2.76 : pack.id === 'LYDIAN_MIST' ? 3.5 : 2.0;

      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(freq, now);
      mod.type = 'sine';
      mod.frequency.setValueAtTime(freq * modRatio, now);
      modGain.gain.setValueAtTime(freq * 0.42, now);
      modGain.gain.exponentialRampToValueAtTime(1.0, now + 0.22);

      const dur = this.applyShapedEnvelope(env.gain, now, 0.72 * synthStepScale, Math.min(0.24, effIntensity * 0.2), 0.006, mix);
      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(env);
      env.connect(stepInputNode);
      carrier.start(now);
      mod.start(now);
      carrier.stop(now + dur + 0.02);
      mod.stop(now + dur + 0.02);
    } else if (voiceKey === 'FOYER_VOID') {
      const rootFreq = (notes.bass[0] || 65.41) * pitchRatio;
      const fifthFreq = rootFreq * 1.5;
      const env = ctx.createGain();
      const dur = this.applyShapedEnvelope(env.gain, now, 1.05 * synthStepScale, Math.min(0.28, effIntensity * 0.24), 0.04, mix);
      [rootFreq, fifthFreq].forEach((f, idx) => {
        const o = ctx.createOscillator();
        o.type = idx === 0 ? 'sine' : 'triangle';
        o.frequency.setValueAtTime(f, now);
        o.detune.setValueAtTime(idx === 0 ? -4 : 5, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(idx === 0 ? 0.65 : 0.35, now);
        o.connect(g);
        g.connect(env);
        o.start(now);
        o.stop(now + dur + 0.03);
      });
      env.connect(stepInputNode);
    } else if (voiceKey === 'FOYER_FRAMES') {
      const freq = notes.knock[stepIndex % notes.knock.length] * pitchRatio;
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const env = ctx.createGain();
      osc.type = pack.id === 'NOCTURNE' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (pack.id === 'LYDIAN_MIST') {
        osc.frequency.exponentialRampToValueAtTime(freq * 0.992, now + 0.08);
      }
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(800 + effIntensity * 1400, now);
      const dur = this.applyShapedEnvelope(env.gain, now, 0.24 * synthStepScale, Math.min(0.3, effIntensity * 0.25), 0.004, mix);
      osc.connect(filt);
      filt.connect(env);
      env.connect(stepInputNode);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } else if (voiceKey === 'INT_STAIR_DOWN') {
      const freq = notes.cascade[stepIndex % notes.cascade.length] * pitchRatio;
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const env = ctx.createGain();
      osc.type = pack.id === 'LIMINAL_HALL' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(500 + effIntensity * 1200, now);
      const dur = this.applyShapedEnvelope(env.gain, now, 0.32 * synthStepScale, Math.min(0.28, effIntensity * 0.24), 0.008, mix);
      osc.connect(filt);
      filt.connect(env);
      env.connect(stepInputNode);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } else if (voiceKey === 'SKYLIGHT_ROOF') {
      const freq = notes.roof[Math.floor(stepIndex / 2) % notes.roof.length] * pitchRatio;
      const osc = ctx.createOscillator();
      const shimmer = ctx.createOscillator();
      const shimG = ctx.createGain();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      shimmer.type = 'sine';
      shimmer.frequency.setValueAtTime(freq * 2.0, now);
      shimG.gain.setValueAtTime(0.22, now);
      const dur = this.applyShapedEnvelope(env.gain, now, 0.58 * synthStepScale, Math.min(0.2, effIntensity * 0.17), 0.015, mix);
      osc.connect(env);
      shimmer.connect(shimG);
      shimG.connect(env);
      env.connect(stepInputNode);
      osc.start(now);
      shimmer.start(now);
      osc.stop(now + dur + 0.02);
      shimmer.stop(now + dur + 0.02);
    }
  }

  scheduleMetronomeClick(when, isAccent) {
    if (!this.audioCtx || this.isMuted || !this.masterGain) return;
    const osc = this.audioCtx.createOscillator();
    const env = this.audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isAccent ? 1320 : 880, when);
    env.gain.setValueAtTime(0.001, when);
    env.gain.linearRampToValueAtTime(isAccent ? 0.22 : 0.12, when + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0008, when + 0.045);
    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(when);
    osc.stop(when + 0.05);
  }

  getNearestQuantizedStep() {
    if (!this.audioCtx || this.nextStepExpectedTime <= this.lastStepTime) return this.currentStep;
    const span = Math.max(0.04, this.nextStepExpectedTime - this.lastStepTime);
    const phase = (this.audioCtx.currentTime - this.lastStepTime) / span;
    return phase >= 0.5 ? (this.currentStep + 1) % 16 : this.currentStep;
  }

  scheduleStepEvents(stepIdx, when) {
    if (this.interactionMode === 'ACTIVE') {
      if (this.isMetronomeOn && stepIdx % 4 === 0) {
        this.scheduleMetronomeClick(when, stepIdx === 0);
      }
      const events = this.sequencerSteps[stepIdx];
      if (events && events.length > 0) {
        events.forEach((ev) => {
          if (!this.isVoiceAudible(ev.voice)) return;
          this.triggerVoiceStep(ev.voice, stepIdx, 0.85, true, when, ev.elementData || null);
        });
      }
    }

    if (this.interactionMode === 'AUTONOMOUS') {
      if (this.voiceLevels.EXT_STAIR > 0.05 && stepIdx % 2 === 0) {
        this.triggerVoiceStep('EXT_STAIR', stepIdx, this.voiceLevels.EXT_STAIR, false, when);
      }
      const gazeCandidates = ['EXT_COLUMNS', 'ENTRANCE_GLASS', 'FOYER_FRAMES', 'INT_STAIR_DOWN', 'SKYLIGHT_ROOF'];
      let domVoice = null;
      let domLevel = 0.04;
      for (const gk of gazeCandidates) {
        if (this.voiceLevels[gk] > domLevel) {
          domLevel = this.voiceLevels[gk];
          domVoice = gk;
        }
      }
      if (domVoice === 'EXT_COLUMNS') {
        const colSteps = [1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 0];
        if (colSteps[stepIdx]) this.triggerVoiceStep('EXT_COLUMNS', stepIdx, domLevel, false, when);
      } else if (domVoice === 'ENTRANCE_GLASS') {
        if (stepIdx % 4 === 0) this.triggerVoiceStep('ENTRANCE_GLASS', stepIdx, domLevel, false, when);
      } else if (domVoice === 'FOYER_FRAMES') {
        const frameSteps = [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0];
        if (frameSteps[stepIdx]) this.triggerVoiceStep('FOYER_FRAMES', stepIdx, domLevel, false, when);
      } else if (domVoice === 'INT_STAIR_DOWN') {
        if (stepIdx % 2 === 0) this.triggerVoiceStep('INT_STAIR_DOWN', stepIdx, domLevel, false, when);
      } else if (domVoice === 'SKYLIGHT_ROOF') {
        if (stepIdx % 4 === 2) this.triggerVoiceStep('SKYLIGHT_ROOF', stepIdx, domLevel, false, when);
      }

      if (this.voiceLevels.FOYER_VOID > 0.15 && stepIdx === 0) {
        this.triggerVoiceStep('FOYER_VOID', stepIdx, this.voiceLevels.FOYER_VOID, false, when);
      }
    }
  }

  startSequencerLoop() {
    if (!this.audioCtx || this.schedulerTimerId) return;
    this.schedulerStep = 0;
    this.nextStepTime = this.audioCtx.currentTime + 0.04;
    this.lastStepTime = this.audioCtx.currentTime;
    this.nextStepExpectedTime = this.nextStepTime;

    this.schedulerTimerId = setInterval(() => {
      if (!this.isRunning || !this.audioCtx) return;
      if (this.nextStepTime < this.audioCtx.currentTime - 0.15) {
        this.nextStepTime = this.audioCtx.currentTime + 0.02;
      }
      const stepDurSec = 60.0 / this.currentBpm / 4.0;
      while (this.nextStepTime < this.audioCtx.currentTime + 0.1) {
        this.scheduleStepEvents(this.schedulerStep, this.nextStepTime);
        this.uiStepQueue.push({ step: this.schedulerStep, time: this.nextStepTime, stepDur: stepDurSec });
        this.nextStepTime += stepDurSec;
        this.schedulerStep = (this.schedulerStep + 1) % 16;
      }
    }, 25);
  }

  pollVisualClock() {
    if (!this.audioCtx) return;
    const now = this.audioCtx.currentTime;
    while (this.uiStepQueue.length > 0 && this.uiStepQueue[0].time <= now) {
      const ev = this.uiStepQueue.shift();
      this.currentStep = ev.step;
      this.lastStepTime = ev.time;
      this.nextStepExpectedTime = ev.time + ev.stepDur;

      if (this.onStepCallback) {
        this.onStepCallback(this.currentStep, this.sequencerSteps[this.currentStep]);
      }
    }
  }

  toggleStep(stepIdx, voiceKey, point = null, elementData = null) {
    const list = this.sequencerSteps[stepIdx];
    const existingIdx = list.findIndex((item) => item.voice === voiceKey);
    let added = false;
    if (existingIdx >= 0) {
      list.splice(existingIdx, 1);
    } else {
      list.push({ voice: voiceKey, point, elementData });
      added = true;
    }
    return added;
  }

  setStep(stepIdx, voiceKey, enabled, point = null, elementData = null) {
    const list = this.sequencerSteps[stepIdx];
    const existingIdx = list.findIndex((item) => item.voice === voiceKey);
    if (enabled && existingIdx < 0) {
      list.push({ voice: voiceKey, point, elementData });
    } else if (!enabled && existingIdx >= 0) {
      list.splice(existingIdx, 1);
    }
  }

  getVoicePatternString(voiceKey) {
    return this.sequencerSteps.map((list) => (list.some((i) => i.voice === voiceKey) ? '1' : '0')).join('');
  }

  applyPatternString(voiceKey, bitMask, elementData = null, point = null) {
    const clean = String(bitMask || '').padEnd(16, '0').slice(0, 16);
    for (let i = 0; i < 16; i++) {
      this.setStep(i, voiceKey, clean[i] === '1', point, elementData);
    }
  }

  clearVoiceLayer(voiceKey) {
    for (let i = 0; i < 16; i++) {
      this.sequencerSteps[i] = this.sequencerSteps[i].filter((item) => item.voice !== voiceKey);
    }
  }

  clearAllSteps() {
    this.sequencerSteps = Array.from({ length: 16 }, () => []);
  }

  encodeAudioBufferToWav(audioBuffer) {
    const numChannels = Math.min(2, audioBuffer.numberOfChannels);
    const sampleRate = audioBuffer.sampleRate;
    const numFrames = audioBuffer.length;
    const channels = [];
    let maxPeak = 0;

    for (let ch = 0; ch < numChannels; ch++) {
      const data = audioBuffer.getChannelData(ch);
      channels.push(data);
      for (let i = 0; i < numFrames; i++) {
        const absVal = Math.abs(data[i]);
        if (absVal > maxPeak) maxPeak = absVal;
      }
    }

    const gainScale = maxPeak > 0.98 ? 0.98 / maxPeak : 1.0;
    const bytesPerSample = 2;
    const dataByteLength = numFrames * numChannels * bytesPerSample;
    const buffer = new ArrayBuffer(44 + dataByteLength);
    const view = new DataView(buffer);

    const writeAscii = (offset, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };

    writeAscii(0, 'RIFF');
    view.setUint32(4, 36 + dataByteLength, true);
    writeAscii(8, 'WAVE');
    writeAscii(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
    view.setUint16(32, numChannels * bytesPerSample, true);
    view.setUint16(34, 16, true);
    writeAscii(36, 'data');
    view.setUint32(40, dataByteLength, true);

    let writePos = 44;
    for (let i = 0; i < numFrames; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        const s = Math.max(-1, Math.min(1, channels[ch][i] * gainScale));
        view.setInt16(writePos, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        writePos += 2;
      }
    }

    return new Blob([buffer], { type: 'audio/wav' });
  }

  async exportSequencerWav(loopCount = 2) {
    const hasAnyStep = this.sequencerSteps.some((list) => list.length > 0);
    if (!hasAnyStep) return null;

    this.init();
    if (this.stemLoadPromise) await this.stemLoadPromise;

    const firstStem = Object.values(this.stemBuffers)[0];
    const sampleRate = firstStem ? firstStem.sampleRate : this.audioCtx?.sampleRate || 44100;
    const stepSec = 60.0 / this.currentBpm / 4.0;
    const musicDur = loopCount * 16 * stepSec;
    const tailSec = 2.0;
    const totalFrames = Math.ceil((musicDur + tailSec) * sampleRate);

    const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const offlineCtx = new OfflineCtx(2, totalFrames, sampleRate);
    const graph = this.buildMasterAudioGraph(
      offlineCtx,
      this.masterMix.volume,
      this.masterMix.djFilter,
      this.masterMix.reverb,
      this.masterMix.delay,
      false
    );
    const offlineActiveMap = {};
    const targets = {
      master: graph.masterGain,
      reverb: graph.reverbSendGain,
      delay: graph.delaySendGain,
      activeMap: offlineActiveMap,
    };

    for (let loop = 0; loop < loopCount; loop++) {
      for (let step = 0; step < 16; step++) {
        const events = this.sequencerSteps[step];
        if (!events || events.length === 0) continue;
        const when = (loop * 16 + step) * stepSec;
        events.forEach((ev) => {
          this.scheduleVoiceStep(offlineCtx, targets, ev.voice, step, when, 0.85, true, ev.elementData || null);
        });
      }
    }

    const renderedBuffer = await offlineCtx.startRendering();
    return this.encodeAudioBufferToWav(renderedBuffer);
  }

  toggleLiveRecording(onFinishBlob) {
    this.init();
    if (!this.isLiveRecording) {
      if (!this.mediaStreamDest || typeof MediaRecorder === 'undefined') {
        return { supported: false, recording: false };
      }
      const mimeTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
      const mime = mimeTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';
      this.liveRecChunks = [];
      this.liveRecorder = mime
        ? new MediaRecorder(this.mediaStreamDest.stream, { mimeType: mime })
        : new MediaRecorder(this.mediaStreamDest.stream);
      this.liveRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) this.liveRecChunks.push(e.data);
      };
      this.liveRecorder.onstop = () => {
        const blobType = (this.liveRecChunks[0] && this.liveRecChunks[0].type) || 'audio/webm';
        const ext = blobType.includes('ogg') ? 'ogg' : 'webm';
        const blob = new Blob(this.liveRecChunks, { type: blobType });
        if (onFinishBlob) onFinishBlob(blob, ext);
      };
      this.liveRecorder.start();
      this.isLiveRecording = true;
      return { supported: true, recording: true };
    }

    if (this.liveRecorder && this.liveRecorder.state !== 'inactive') {
      this.liveRecorder.stop();
    }
    this.isLiveRecording = false;
    return { supported: true, recording: false };
  }
}
