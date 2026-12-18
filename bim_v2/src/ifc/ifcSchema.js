// Architectural Voice Configuration, IFC Class Mapping, Acoustic Material Library & IMA BIM Schema

export const ACTIVE_VOICE_KEYS = [
  'EXT_STAIR',
  'EXT_COLUMNS',
  'ENTRANCE_GLASS',
  'FOYER_VOID',
  'FOYER_FRAMES',
  'INT_STAIR_DOWN',
  'SKYLIGHT_ROOF',
];

export const ALL_VOICE_KEYS = [...ACTIVE_VOICE_KEYS, 'CONTEXT_MASS'];

export const IMA_PSET_NAMES = {
  MUSIC: 'IMA_Music',
  ACOUSTICS: 'IMA_Acoustics',
  INTERACTION: 'IMA_Interaction',
};

export const VOICE_CONFIG = {
  EXT_STAIR: {
    key: 'EXT_STAIR',
    shortName: 'STAIR',
    label: 'Exterior Stairs · Deep Electronic Pulse',
    scaleLevel: 'Macro',
    triggerMode: 'Step',
    colorHex: 0xd8c39e,
    colorCss: '#d8c39e',
    maxDist: 45.0,
    stemFile: './audio/ext_stair.wav',
  },
  EXT_COLUMNS: {
    key: 'EXT_COLUMNS',
    shortName: 'COL',
    label: 'Columns & Structure · Warm Synth Arpeggio',
    scaleLevel: 'Meso',
    triggerMode: 'Gaze',
    colorHex: 0xf0cf85,
    colorCss: '#f0cf85',
    maxDist: 65.0,
    stemFile: './audio/ext_columns.wav',
  },
  ENTRANCE_GLASS: {
    key: 'ENTRANCE_GLASS',
    shortName: 'GLASS',
    label: 'Glazing & Portals · Lush C-Minor9 Pad',
    scaleLevel: 'Micro',
    triggerMode: 'Gaze',
    colorHex: 0x72efdd,
    colorCss: '#72efdd',
    maxDist: 50.0,
    stemFile: './audio/entrance_glass.wav',
  },
  FOYER_VOID: {
    key: 'FOYER_VOID',
    shortName: 'VOID',
    label: 'Spatial Mass & Walls · Deep Architectural Void',
    scaleLevel: 'Macro',
    triggerMode: 'Proximity',
    colorHex: 0xb8b2d8,
    colorCss: '#b8b2d8',
    maxDist: 50.0,
    stemFile: './audio/foyer_void.wav',
  },
  FOYER_FRAMES: {
    key: 'FOYER_FRAMES',
    shortName: 'FRAME',
    label: 'Mullions, Railings & Furnishings · Plucked Rhythm',
    scaleLevel: 'Meso',
    triggerMode: 'Gaze',
    colorHex: 0xf4a261,
    colorCss: '#f4a261',
    maxDist: 48.0,
    stemFile: './audio/foyer_frames.wav',
  },
  INT_STAIR_DOWN: {
    key: 'INT_STAIR_DOWN',
    shortName: 'DOWN',
    label: 'Interior Circulation · Cascading Analog Scale',
    scaleLevel: 'Meso',
    triggerMode: 'Gaze',
    colorHex: 0x64dfdf,
    colorCss: '#64dfdf',
    maxDist: 45.0,
    stemFile: './audio/int_stair_down.wav',
  },
  SKYLIGHT_ROOF: {
    key: 'SKYLIGHT_ROOF',
    shortName: 'ROOF',
    label: 'Roof & Skylight Canopy · High Shimmer Chord',
    scaleLevel: 'Micro',
    triggerMode: 'Gaze',
    colorHex: 0x80ffdb,
    colorCss: '#80ffdb',
    maxDist: 52.0,
    stemFile: './audio/skylight_roof.wav',
  },
  CONTEXT_MASS: {
    key: 'CONTEXT_MASS',
    shortName: 'CTXT',
    label: 'Context & Site Mass (Muted / Environment)',
    scaleLevel: 'Macro',
    triggerMode: 'Muted',
    colorHex: 0x6c7a89,
    colorCss: '#6c7a89',
    maxDist: 38.0,
    stemFile: null,
  },
};

export const DEFAULT_IFC_TYPE_TO_VOICE = {
  IFCSTAIR: 'EXT_STAIR',
  IFCSTAIRFLIGHT: 'EXT_STAIR',
  IFCRAMP: 'EXT_STAIR',
  IFCRAMPFLIGHT: 'EXT_STAIR',
  IFCCOLUMN: 'EXT_COLUMNS',
  IFCBEAM: 'EXT_COLUMNS',
  IFCSTRUCTURALCURVEMEMBER: 'EXT_COLUMNS',
  IFCWINDOW: 'ENTRANCE_GLASS',
  IFCCURTAINWALL: 'ENTRANCE_GLASS',
  IFCPLATE: 'ENTRANCE_GLASS',
  IFCDOOR: 'ENTRANCE_GLASS',
  IFCWALL: 'FOYER_VOID',
  IFCWALLSTANDARDCASE: 'FOYER_VOID',
  IFCWALLELEMENTEDCASE: 'FOYER_VOID',
  IFCSLAB: 'FOYER_VOID',
  IFCSPACE: 'FOYER_VOID',
  IFCRAILING: 'FOYER_FRAMES',
  IFCMEMBER: 'FOYER_FRAMES',
  IFCFURNISHINGELEMENT: 'FOYER_FRAMES',
  IFCFURNITURE: 'FOYER_FRAMES',
  IFCSHADINGDEVICE: 'FOYER_FRAMES',
  IFCCOVERING: 'INT_STAIR_DOWN',
  IFCTRANSPORTELEMENT: 'INT_STAIR_DOWN',
  IFCROOF: 'SKYLIGHT_ROOF',
  IFCSITE: 'CONTEXT_MASS',
  IFCBUILDINGELEMENTPROXY: 'CONTEXT_MASS',
  IFCGEOGRAPHICELEMENT: 'CONTEXT_MASS',
  IFCCIVILELEMENT: 'CONTEXT_MASS',
  IFCFOOTING: 'CONTEXT_MASS',
};

export const CONTEXT_LAYER_REGEX =
  /(context|site|city|urban|surround|umgebung|nachbar|neighbor|neighbour|entorno|terrain|topo|topograph|tree|veg|plant|landscape|landschaft|road|street|strasse|car|vehicle|people|person|entourage|ground_pad|terrain)/i;

export const CONTEXT_NAME_REGEX =
  /(citycontext|urban\s*context|surrounding|neighbor|neighbour|umgebung|terrain|topography|tree|shrub|bush|foliage|vehicle|car_|person_|entourage)/i;

export const WALKABLE_IFC_TYPES = new Set([
  'IFCSLAB',
  'IFCSTAIR',
  'IFCSTAIRFLIGHT',
  'IFCRAMP',
  'IFCRAMPFLIGHT',
  'IFCCOVERING',
]);

export const PASSTHROUGH_IFC_TYPES = new Set([
  'IFCDOOR',
  'IFCSPACE',
  'IFCOPENINGELEMENT',
]);

export const MATERIAL_ACOUSTICS = [
  { match: /glass|glaz|glas|vitre/i, materialClass: 'Glass', absorptionCoeff: 0.04, reverbDecay: 3.4, reverbSend: 0.65, delaySend: 0.35 },
  { match: /stone|travertine|marble|limestone|granite|sandstein|stein/i, materialClass: 'Stone', absorptionCoeff: 0.05, reverbDecay: 3.2, reverbSend: 0.55, delaySend: 0.15 },
  { match: /concrete|beton|cement|masonry|brick|ziegel/i, materialClass: 'Concrete', absorptionCoeff: 0.06, reverbDecay: 3.0, reverbSend: 0.50, delaySend: 0.12 },
  { match: /wood|timber|oak|holz|pine|birch|bamboo/i, materialClass: 'Timber', absorptionCoeff: 0.16, reverbDecay: 1.9, reverbSend: 0.38, delaySend: 0.25 },
  { match: /steel|metal|alum|bronze|brass|iron|copper|stahl|metall/i, materialClass: 'Metal', absorptionCoeff: 0.04, reverbDecay: 2.6, reverbSend: 0.45, delaySend: 0.42 },
  { match: /water|pool|wasser/i, materialClass: 'Water', absorptionCoeff: 0.02, reverbDecay: 3.8, reverbSend: 0.72, delaySend: 0.45 },
  { match: /carpet|fabric|acoustic|felt|wool|textile|plaster|gypsum/i, materialClass: 'Acoustic Finish', absorptionCoeff: 0.42, reverbDecay: 1.1, reverbSend: 0.22, delaySend: 0.15 },
];

export function inferMaterialAcoustics(materialName = '', ifcType = '') {
  const matStr = String(materialName || '');
  for (const entry of MATERIAL_ACOUSTICS) {
    if (entry.match.test(matStr)) {
      return {
        materialClass: entry.materialClass,
        absorptionCoeff: entry.absorptionCoeff,
        reverbDecay: entry.reverbDecay,
        reverbSend: entry.reverbSend,
        delaySend: entry.delaySend,
      };
    }
  }
  if (ifcType === 'IFCWINDOW' || ifcType === 'IFCCURTAINWALL' || ifcType === 'IFCDOOR') {
    return { materialClass: 'Glass', absorptionCoeff: 0.04, reverbDecay: 3.4, reverbSend: 0.65, delaySend: 0.35 };
  }
  if (ifcType === 'IFCMEMBER' || ifcType === 'IFCRAILING') {
    return { materialClass: 'Metal', absorptionCoeff: 0.04, reverbDecay: 2.5, reverbSend: 0.42, delaySend: 0.40 };
  }
  return { materialClass: 'Generic', absorptionCoeff: 0.10, reverbDecay: 2.4, reverbSend: 0.40, delaySend: 0.20 };
}

export function isLikelyContext(ifcType, name, layer, objectType = '') {
  const t = String(ifcType || '').toUpperCase();
  if (t === 'IFCSITE' || t === 'IFCGEOGRAPHICELEMENT') return true;
  if (CONTEXT_LAYER_REGEX.test(layer || '')) return true;
  if (CONTEXT_NAME_REGEX.test(name || '') || CONTEXT_NAME_REGEX.test(objectType || '')) return true;
  if (t === 'IFCBUILDINGELEMENTPROXY' && /(context|site|city|block|mass|surround|urban|tree|car)/i.test(`${name} ${layer}`)) {
    return true;
  }
  return false;
}

export function inferDefaultVoice(ifcType, name = '', layer = '', materialName = '') {
  const t = String(ifcType || '').toUpperCase();
  const n = String(name || '');
  const l = String(layer || '');

  if (isLikelyContext(t, n, l)) return 'CONTEXT_MASS';

  // Smart name/layer hints before generic IFC type lookup
  if (/interior.*stair|descend.*stair|stair.*down|treppe.*innen/i.test(`${n} ${l}`)) return 'INT_STAIR_DOWN';
  if (/skylight|oberlicht|lantern|coffer.*fin|canopy/i.test(`${n} ${l}`)) return 'SKYLIGHT_ROOF';
  if (/mullion|transom|railing|balustrade|frame|louv/i.test(`${n} ${l}`)) return 'FOYER_FRAMES';
  if (/glass|glaz|curtain|window|door|portal|vestibule/i.test(`${n} ${materialName}`)) return 'ENTRANCE_GLASS';

  return DEFAULT_IFC_TYPE_TO_VOICE[t] || 'FOYER_VOID';
}

export function createDefaultImaMusic(ifcType, name, layer, materialName) {
  const voiceId = inferDefaultVoice(ifcType, name, layer, materialName);
  const cfg = VOICE_CONFIG[voiceId] || VOICE_CONFIG.FOYER_VOID;
  return {
    VoiceId: voiceId,
    ScaleLevel: cfg.scaleLevel,
    TriggerMode: cfg.triggerMode,
    PitchOffset: 0,
    Gain: 1.0,
    FilterCutoff: 1.0,
    MaxDist: cfg.maxDist,
    PassThrough: PASSTHROUGH_IFC_TYPES.has(String(ifcType || '').toUpperCase()),
    Hidden: false,
    ColorHex: cfg.colorCss,
  };
}

export function createDefaultImaAcoustics(materialName, ifcType, storeyName = '') {
  const inf = inferMaterialAcoustics(materialName, ifcType);
  return {
    MaterialClass: inf.materialClass,
    AbsorptionCoeff: inf.absorptionCoeff,
    ReverbDecay: inf.reverbDecay,
    ReverbSend: inf.reverbSend,
    DelaySend: inf.delaySend,
    AcousticZone: storeyName || 'Default Zone',
  };
}

export function createDefaultImaInteraction() {
  return {
    SequencerPattern: '0000000000000000',
    GazeSeconds: 0.0,
    TriggerCount: 0,
    LastModified: '',
  };
}
