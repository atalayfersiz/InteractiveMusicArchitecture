import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(__dirname, '../public/models/sample_pavilion.ifc');

// Deterministic 22-char IFC Base64 GUID generator
const IFC_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$';
let guidCounter = 1;
function nextGuid() {
  let n = guidCounter++;
  // Build deterministic 22-char valid IFC GUID
  let out = '';
  let seed = (n * 2654435761) >>> 0;
  for (let i = 0; i < 22; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const idx = i === 0 ? (seed % 4) : (seed % 64);
    out += IFC_CHARS[idx];
  }
  return out;
}

function f(n) {
  const s = Number(n).toFixed(4);
  return s.replace(/\.?0+$/, (m) => (m.startsWith('.') ? '.0' : m)) || '0.0';
}

function str(s) {
  return `'${String(s).replace(/'/g, "''")}'`;
}

class StepBuilder {
  constructor() {
    this.lines = [];
    this.nextId = 1;
    this.layers = new Map(); // layerName -> Set<repId>
    this.materials = new Map(); // materialName -> { id, relatedIds: [] }
  }

  add(stmt) {
    const id = this.nextId++;
    this.lines.push(`#${id}=${stmt};`);
    return id;
  }

  pt3(x, y, z) {
    return this.add(`IFCCARTESIANPOINT((${f(x)},${f(y)},${f(z)}))`);
  }

  pt2(x, y) {
    return this.add(`IFCCARTESIANPOINT((${f(x)},${f(y)}))`);
  }

  dir3(x, y, z) {
    return this.add(`IFCDIRECTION((${f(x)},${f(y)},${f(z)}))`);
  }

  placement3d(x = 0, y = 0, z = 0, relTo = '$') {
    const pt = this.pt3(x, y, z);
    const axis = this.add(`IFCAXIS2PLACEMENT3D(#${pt},$,$)`);
    return this.add(`IFCLOCALPLACEMENT(${relTo === '$' ? '$' : '#' + relTo},#${axis})`);
  }

  createStyle(name, r, g, b, transparency = 0.0) {
    const col = this.add(`IFCCOLOURRGB($,${f(r)},${f(g)},${f(b)})`);
    const render = this.add(
      `IFCSURFACESTYLERENDERING(#${col},${f(transparency)},$,$,$,$,$,$,.NOTDEFINED.)`
    );
    const surf = this.add(`IFCSURFACESTYLE(${str(name)},.BOTH.,(#${render}))`);
    return surf;
  }

  createBoxItem(cx, cy, cz, sx, sy, sz, styleId = null) {
    const rectPos = this.pt2(0, 0);
    const axis2 = this.add(`IFCAXIS2PLACEMENT2D(#${rectPos},$)`);
    const profile = this.add(`IFCRECTANGLEPROFILEDEF(.AREA.,$,#${axis2},${f(sx)},${f(sy)})`);
    const basePt = this.pt3(cx, cy, cz);
    const axis3 = this.add(`IFCAXIS2PLACEMENT3D(#${basePt},$,$)`);
    const zDir = this.dir3(0, 0, 1);
    const solid = this.add(`IFCEXTRUDEDAREASOLID(#${profile},#${axis3},#${zDir},${f(sz)})`);
    if (styleId) {
      this.add(`IFCSTYLEDITEM(#${solid},(#${styleId}),$)`);
    }
    return solid;
  }

  createCylinderItem(cx, cy, cz, radius, height, styleId = null) {
    const pos2 = this.pt2(0, 0);
    const axis2 = this.add(`IFCAXIS2PLACEMENT2D(#${pos2},$)`);
    const profile = this.add(`IFCCIRCLEPROFILEDEF(.AREA.,$,#${axis2},${f(radius)})`);
    const basePt = this.pt3(cx, cy, cz);
    const axis3 = this.add(`IFCAXIS2PLACEMENT3D(#${basePt},$,$)`);
    const zDir = this.dir3(0, 0, 1);
    const solid = this.add(`IFCEXTRUDEDAREASOLID(#${profile},#${axis3},#${zDir},${f(height)})`);
    if (styleId) {
      this.add(`IFCSTYLEDITEM(#${solid},(#${styleId}),$)`);
    }
    return solid;
  }

  makeShapeRep(contextId, items, layerName) {
    const refs = items.map((id) => `#${id}`).join(',');
    const repId = this.add(`IFCSHAPEREPRESENTATION(#${contextId},'Body','SweptSolid',(${refs}))`);
    if (layerName) {
      if (!this.layers.has(layerName)) this.layers.set(layerName, new Set());
      this.layers.get(layerName).add(repId);
    }
    return this.add(`IFCPRODUCTDEFINITIONSHAPE($,$,(#${repId}))`);
  }

  assignMaterial(productId, matName) {
    if (!this.materials.has(matName)) {
      const matId = this.add(`IFCMATERIAL(${str(matName)},$,$)`);
      this.materials.set(matName, { id: matId, relatedIds: [] });
    }
    this.materials.get(matName).relatedIds.push(productId);
  }

  attachPset(ownerHistoryId, productId, psetName, props) {
    const propIds = [];
    for (const [key, spec] of Object.entries(props)) {
      let valLit = '$';
      if (spec.kind === 'label') valLit = `IFCLABEL(${str(spec.value)})`;
      else if (spec.kind === 'text') valLit = `IFCTEXT(${str(spec.value)})`;
      else if (spec.kind === 'real') valLit = `IFCREAL(${f(spec.value)})`;
      else if (spec.kind === 'int') valLit = `IFCINTEGER(${Math.round(spec.value)})`;
      else if (spec.kind === 'bool') valLit = `IFCBOOLEAN(${spec.value ? '.T.' : '.F.'})`;
      propIds.push(this.add(`IFCPROPERTYSINGLEVALUE(${str(key)},$,${valLit},$)`));
    }
    const psetId = this.add(
      `IFCPROPERTYSET(${str(nextGuid())},#${ownerHistoryId},${str(psetName)},$,(${propIds.map((i) => `#${i}`).join(',')}))`
    );
    this.add(
      `IFCRELDEFINESBYPROPERTIES(${str(nextGuid())},#${ownerHistoryId},$,$,(#${productId}),#${psetId})`
    );
  }
}

function buildPavilionIfc() {
  const b = new StepBuilder();

  // Header entities
  const person = b.add(`IFCPERSON($,'Fersiz','Atalay',$,$,$,$,$)`);
  const org = b.add(`IFCORGANIZATION($,'Interactive Music Architecture Lab','TU Berlin Thesis',$,$)`);
  const personOrg = b.add(`IFCPERSONANDORGANIZATION(#${person},#${org},$)`);
  const app = b.add(`IFCAPPLICATION(#${org},'2.0','IMA BIM Studio','IMA_STUDIO')`);
  const ownerHistory = b.add(
    `IFCOWNERHISTORY(#${personOrg},#${app},$,.NOCHANGE.,$,#${personOrg},#${app},1734520000)`
  );

  // Units (Metres)
  const uLen = b.add(`IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.)`);
  const uArea = b.add(`IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.)`);
  const uVol = b.add(`IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_METRE.)`);
  const uAng = b.add(`IFCSIUNIT(*,.PLANEANGLEUNIT.,$,.RADIAN.)`);
  const unitAssign = b.add(`IFCUNITASSIGNMENT((#${uLen},#${uArea},#${uVol},#${uAng}))`);

  // Geometric Context
  const worldOrigin = b.pt3(0, 0, 0);
  const worldAxis = b.add(`IFCAXIS2PLACEMENT3D(#${worldOrigin},$,$)`);
  const northDir = b.add(`IFCDIRECTION((0.0,1.0))`);
  const geomCtx = b.add(`IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-5,#${worldAxis},#${northDir})`);
  const bodyCtx = b.add(
    `IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Body','Model',*,*,*,*,#${geomCtx},$,.MODEL_VIEW.,$)`
  );

  // Spatial hierarchy
  const project = b.add(
    `IFCPROJECT(${str(nextGuid())},#${ownerHistory},'Resonance Pavilion BIM','Interactive Music Architecture Demo IFC4',$,$,$,(#${geomCtx}),#${unitAssign})`
  );

  const sitePlace = b.placement3d(0, 0, 0, '$');
  const site = b.add(
    `IFCSITE(${str(nextGuid())},#${ownerHistory},'Urban Cultural Plaza',$,$,#${sitePlace},$,$,.ELEMENT.,$,$,$,$,$)`
  );

  const bldgPlace = b.placement3d(0, 0, 0, sitePlace);
  const building = b.add(
    `IFCBUILDING(${str(nextGuid())},#${ownerHistory},'Resonance Pavilion',$,$,#${bldgPlace},$,$,.ELEMENT.,$,$,$)`
  );

  const storey0Place = b.placement3d(0, 0, 0, bldgPlace);
  const storey0 = b.add(
    `IFCBUILDINGSTOREY(${str(nextGuid())},#${ownerHistory},'Level 0 - Plaza & Exhibition Hall',$,$,#${storey0Place},$,$,.ELEMENT.,0.0)`
  );

  const storey1Place = b.placement3d(0, 0, 4.2, bldgPlace);
  const storey1 = b.add(
    `IFCBUILDINGSTOREY(${str(nextGuid())},#${ownerHistory},'Level 1 - Mezzanine & Skylight',$,$,#${storey1Place},$,$,.ELEMENT.,4.2)`
  );

  b.add(`IFCRELAGGREGATES(${str(nextGuid())},#${ownerHistory},$,$,#${project},(#${site}))`);
  b.add(`IFCRELAGGREGATES(${str(nextGuid())},#${ownerHistory},$,$,#${site},(#${building}))`);
  b.add(`IFCRELAGGREGATES(${str(nextGuid())},#${ownerHistory},$,$,#${building},(#${storey0},#${storey1}))`);

  // Architectural surface styles
  const stTravertine = b.createStyle('Travertine Stone', 0.80, 0.75, 0.65, 0.0);
  const stConcrete = b.createStyle('Architectural Concrete', 0.54, 0.57, 0.62, 0.0);
  const stColGold = b.createStyle('Sandblasted Limestone', 0.88, 0.79, 0.55, 0.0);
  const stGlass = b.createStyle('Low-Iron Glass', 0.44, 0.91, 0.86, 0.72);
  const stSteel = b.createStyle('Brushed Bronze Steel', 0.86, 0.58, 0.34, 0.0);
  const stTimber = b.createStyle('Acoustic Oak Timber', 0.62, 0.47, 0.31, 0.0);
  const stSkylight = b.createStyle('Skylight Glass', 0.50, 0.96, 0.88, 0.68);
  const stContext = b.createStyle('Urban Context Mass', 0.28, 0.31, 0.37, 0.0);
  const stSpace = b.createStyle('Space Envelope', 0.35, 0.55, 0.80, 0.85);

  const storey0Elements = [];
  const storey1Elements = [];
  const storey0Spaces = [];
  const storey1Spaces = [];

  // ---------------------------------------------------------------------------
  // LEVEL 0: PLAZA, STAIR, COLONNADE, GLASS FACADE, EXHIBITION WALLS
  // ---------------------------------------------------------------------------

  // 1. Main Plinth / Arrival Plaza Slab (X: -16..18, Y: -11..11, Z: -0.5..0.0)
  {
    const item = b.createBoxItem(1.0, 0.0, -0.5, 34.0, 22.0, 0.5, stTravertine);
    const shape = b.makeShapeRep(bodyCtx, [item], 'A-SLAB');
    const p = b.placement3d(0, 0, 0, storey0Place);
    const slab = b.add(
      `IFCSLAB(${str(nextGuid())},#${ownerHistory},'Plinth_Arrival_Plaza',$,'Stone Plaza',#${p},#${shape},$,.FLOOR.)`
    );
    b.assignMaterial(slab, 'Travertine Stone');
    storey0Elements.push(slab);
  }

  // 2. Grand Exterior Stair (X: -15..-6, Y: -3.6..3.6, rising 0.0 -> 4.2m in 14 broad steps)
  {
    const steps = 14;
    const xStart = -15.0;
    const xEnd = -6.0;
    const totalRise = 4.2;
    const runPerStep = (xEnd - xStart) / steps;
    const risePerStep = totalRise / steps;
    const items = [];
    for (let i = 0; i < steps; i++) {
      const h = (i + 1) * risePerStep;
      const cx = xStart + (i + 0.5) * runPerStep;
      items.push(b.createBoxItem(cx, 0.0, 0.0, runPerStep + 0.04, 7.2, h, stTravertine));
    }
    const shape = b.makeShapeRep(bodyCtx, items, 'A-STAIR');
    const p = b.placement3d(0, 0, 0, storey0Place);
    const stair = b.add(
      `IFCSTAIR(${str(nextGuid())},#${ownerHistory},'Grand_Exterior_Stair',$,'Monumental Stair',#${p},#${shape},$,.STRAIGHT_RUN_STAIR.)`
    );
    b.assignMaterial(stair, 'Travertine Stone');
    b.attachPset(ownerHistory, stair, 'IMA_Music', {
      VoiceId: { kind: 'label', value: 'EXT_STAIR' },
      ScaleLevel: { kind: 'label', value: 'Macro' },
      TriggerMode: { kind: 'label', value: 'Step' },
      PitchOffset: { kind: 'int', value: 0 },
      Gain: { kind: 'real', value: 1.0 },
      FilterCutoff: { kind: 'real', value: 1.0 },
      MaxDist: { kind: 'real', value: 45.0 },
      PassThrough: { kind: 'bool', value: false },
      Hidden: { kind: 'bool', value: false },
      ColorHex: { kind: 'label', value: '#d8c39e' },
    });
    b.attachPset(ownerHistory, stair, 'IMA_Acoustics', {
      MaterialClass: { kind: 'label', value: 'Stone' },
      AbsorptionCoeff: { kind: 'real', value: 0.05 },
      ReverbDecay: { kind: 'real', value: 2.8 },
      ReverbSend: { kind: 'real', value: 0.25 },
      DelaySend: { kind: 'real', value: 0.0 },
      AcousticZone: { kind: 'label', value: 'Arrival Plaza' },
    });
    b.attachPset(ownerHistory, stair, 'IMA_Interaction', {
      SequencerPattern: { kind: 'label', value: '1000100010001000' },
      GazeSeconds: { kind: 'real', value: 0.0 },
      TriggerCount: { kind: 'int', value: 0 },
      LastModified: { kind: 'label', value: '2026-12-18T11:00:00Z' },
    });
    storey0Elements.push(stair);
  }

  // 3. Lower & Upper Colonnade Columns (12 rhythmic columns framing the pavilion promenade)
  const colPositions = [
    [-5.2, -7.2], [0.0, -7.2], [5.2, -7.2], [10.4, -7.2], [15.2, -7.2],
    [-5.2, 7.2], [0.0, 7.2], [5.2, 7.2], [10.4, 7.2], [15.2, 7.2],
  ];
  colPositions.forEach(([cx, cy], idx) => {
    const item = b.createCylinderItem(cx, cy, 0.0, 0.34, 8.2, stColGold);
    const shape = b.makeShapeRep(bodyCtx, [item], 'A-COLUMN');
    const p = b.placement3d(0, 0, 0, storey0Place);
    const col = b.add(
      `IFCCOLUMN(${str(nextGuid())},#${ownerHistory},${str(`Colonnade_Column_${String(idx + 1).padStart(2, '0')}`)},$,'Fluted Column',#${p},#${shape},$,.COLUMN.)`
    );
    b.assignMaterial(col, 'Sandblasted Limestone');
    if (idx === 0) {
      b.attachPset(ownerHistory, col, 'IMA_Music', {
        VoiceId: { kind: 'label', value: 'EXT_COLUMNS' },
        ScaleLevel: { kind: 'label', value: 'Meso' },
        TriggerMode: { kind: 'label', value: 'Gaze' },
        PitchOffset: { kind: 'int', value: 0 },
        Gain: { kind: 'real', value: 0.95 },
        FilterCutoff: { kind: 'real', value: 0.92 },
        MaxDist: { kind: 'real', value: 55.0 },
        PassThrough: { kind: 'bool', value: false },
        Hidden: { kind: 'bool', value: false },
        ColorHex: { kind: 'label', value: '#f0cf85' },
      });
    }
    storey0Elements.push(col);
  });

  // 4. Main Exhibition Hall Concrete Walls (North backdrop & acoustic side baffles)
  const wallSpecs = [
    { name: 'Hall_Wall_North_Core', cx: 15.2, cy: 0.0, cz: 0.0, sx: 0.45, sy: 13.4, sz: 8.2 },
    { name: 'Hall_Wall_South_Baffle_West', cx: -2.0, cy: -5.4, cz: 0.0, sx: 7.2, sy: 0.35, sz: 4.1 },
    { name: 'Hall_Wall_South_Baffle_East', cx: 8.2, cy: 5.4, cz: 0.0, sx: 7.2, sy: 0.35, sz: 4.1 },
    { name: 'Hall_Acoustic_Fin_Center', cx: 5.0, cy: -1.6, cz: 0.0, sx: 4.6, sy: 0.30, sz: 3.8 },
  ];
  wallSpecs.forEach((w) => {
    const item = b.createBoxItem(w.cx, w.cy, w.cz, w.sx, w.sy, w.sz, stConcrete);
    const shape = b.makeShapeRep(bodyCtx, [item], 'A-WALL');
    const p = b.placement3d(0, 0, 0, storey0Place);
    const wall = b.add(
      `IFCWALL(${str(nextGuid())},#${ownerHistory},${str(w.name)},$,'Exhibition Concrete Wall',#${p},#${shape},$,.SOLIDWALL.)`
    );
    b.assignMaterial(wall, 'Architectural Concrete');
    storey0Elements.push(wall);
  });

  // 5. Entrance Curtain Wall Glass + Portal Door (walk-through)
  {
    const glassPanels = [
      { name: 'CurtainWall_Glass_West', cx: -5.2, cy: -4.2, cz: 0.0, sx: 0.12, sy: 4.6, sz: 8.1 },
      { name: 'CurtainWall_Glass_East', cx: -5.2, cy: 4.2, cz: 0.0, sx: 0.12, sy: 4.6, sz: 8.1 },
      { name: 'CurtainWall_Transom_Glass', cx: -5.2, cy: 0.0, cz: 4.2, sx: 0.12, sy: 3.8, sz: 3.9 },
    ];
    glassPanels.forEach((gp) => {
      const item = b.createBoxItem(gp.cx, gp.cy, gp.cz, gp.sx, gp.sy, gp.sz, stGlass);
      const shape = b.makeShapeRep(bodyCtx, [item], 'A-GLAZING');
      const p = b.placement3d(0, 0, 0, storey0Place);
      const cw = b.add(
        `IFCCURTAINWALL(${str(nextGuid())},#${ownerHistory},${str(gp.name)},$,'Low-Iron Glazing',#${p},#${shape},$,.NOTDEFINED.)`
      );
      b.assignMaterial(cw, 'Low-Iron Glass');
      storey0Elements.push(cw);
    });

    const doorItem = b.createBoxItem(-5.2, 0.0, 0.0, 0.10, 3.6, 3.9, stGlass);
    const doorShape = b.makeShapeRep(bodyCtx, [doorItem], 'A-GLAZING');
    const dp = b.placement3d(0, 0, 0, storey0Place);
    const door = b.add(
      `IFCDOOR(${str(nextGuid())},#${ownerHistory},'Entrance_Glass_Portal',$,'Double Glass Door',#${dp},#${doorShape},$,3.9,3.6,.DOOR.,.DOUBLE_DOOR_SWING.)`
    );
    b.assignMaterial(door, 'Low-Iron Glass');
    storey0Elements.push(door);
  }

  // 6. Facade Steel Mullions & Framing Rhythm (FOYER_FRAMES)
  for (let i = -3; i <= 3; i++) {
    const my = i * 2.15;
    const item = b.createBoxItem(-5.2, my, 0.0, 0.22, 0.14, 8.2, stSteel);
    const shape = b.makeShapeRep(bodyCtx, [item], 'A-FRAME');
    const p = b.placement3d(0, 0, 0, storey0Place);
    const member = b.add(
      `IFCMEMBER(${str(nextGuid())},#${ownerHistory},${str(`Facade_Mullion_${i + 4}`)},$,'Steel Mullion',#${p},#${shape},$,.MULLION.)`
    );
    b.assignMaterial(member, 'Brushed Bronze Steel');
    storey0Elements.push(member);
  }

  // ---------------------------------------------------------------------------
  // LEVEL 1: UPPER MEZZANINE SLAB, DESCENDING STAIR, RAILINGS, SKYLIGHT ROOF
  // ---------------------------------------------------------------------------

  // 7. Upper Mezzanine Gallery Slab (relative to storey1 z=4.2: local Z = -0.30..0.0)
  {
    const item = b.createBoxItem(-0.5, 0.0, -0.30, 11.2, 13.4, 0.30, stTravertine);
    const shape = b.makeShapeRep(bodyCtx, [item], 'A-SLAB');
    const p = b.placement3d(0, 0, 0, storey1Place);
    const slab1 = b.add(
      `IFCSLAB(${str(nextGuid())},#${ownerHistory},'Upper_Gallery_Mezzanine_Slab',$,'Mezzanine Deck',#${p},#${shape},$,.FLOOR.)`
    );
    b.assignMaterial(slab1, 'Travertine Stone');
    storey1Elements.push(slab1);
  }

  // 8. Interior Descending Stair (X: 5.0..13.2, Y: 2.2..5.0, Z: 4.2 down to 0.0)
  {
    const steps = 14;
    const xStart = 5.1;
    const xEnd = 13.1;
    const run = (xEnd - xStart) / steps;
    const rise = 4.2 / steps;
    const items = [];
    for (let i = 0; i < steps; i++) {
      const h = (steps - i) * rise;
      const cx = xStart + (i + 0.5) * run;
      items.push(b.createBoxItem(cx, 3.6, 0.0, run + 0.03, 2.6, h, stTimber));
    }
    const shape = b.makeShapeRep(bodyCtx, items, 'A-STAIR');
    const p = b.placement3d(0, 0, 0, storey0Place);
    const intStair = b.add(
      `IFCSTAIR(${str(nextGuid())},#${ownerHistory},'Interior_Descending_Stair',$,'Oak Promenade Stair',#${p},#${shape},$,.STRAIGHT_RUN_STAIR.)`
    );
    b.assignMaterial(intStair, 'Acoustic Oak Timber');
    b.attachPset(ownerHistory, intStair, 'IMA_Music', {
      VoiceId: { kind: 'label', value: 'INT_STAIR_DOWN' },
      ScaleLevel: { kind: 'label', value: 'Meso' },
      TriggerMode: { kind: 'label', value: 'Gaze' },
      PitchOffset: { kind: 'int', value: 0 },
      Gain: { kind: 'real', value: 0.9 },
      FilterCutoff: { kind: 'real', value: 0.88 },
      MaxDist: { kind: 'real', value: 45.0 },
      PassThrough: { kind: 'bool', value: false },
      Hidden: { kind: 'bool', value: false },
      ColorHex: { kind: 'label', value: '#64dfdf' },
    });
    storey0Elements.push(intStair);
  }

  // 9. Upper Mezzanine Railing / Balustrade (overlooking double-height hall at X = 5.0)
  {
    const item = b.createBoxItem(5.05, -2.5, 0.0, 0.10, 8.2, 1.05, stSteel);
    const shape = b.makeShapeRep(bodyCtx, [item], 'A-FRAME');
    const p = b.placement3d(0, 0, 0, storey1Place);
    const rail = b.add(
      `IFCRAILING(${str(nextGuid())},#${ownerHistory},'Mezzanine_Overlook_Railing',$,'Bronze Balustrade',#${p},#${shape},$,.BALUSTRADE.)`
    );
    b.assignMaterial(rail, 'Brushed Bronze Steel');
    storey1Elements.push(rail);
  }

  // 10. Cantilevered Skylight Roof & Acoustic Timber Louver Fins (local Z = 4.0 -> world 8.2m)
  {
    const roofPlate = b.createBoxItem(4.5, 0.0, 4.0, 22.8, 16.4, 0.24, stSkylight);
    const items = [roofPlate];
    for (let i = -4; i <= 4; i++) {
      items.push(b.createBoxItem(4.5 + i * 2.2, 0.0, 3.65, 0.16, 15.6, 0.35, stTimber));
    }
    const shape = b.makeShapeRep(bodyCtx, items, 'A-ROOF');
    const p = b.placement3d(0, 0, 0, storey1Place);
    const roof = b.add(
      `IFCROOF(${str(nextGuid())},#${ownerHistory},'Skylight_Coffer_Canopy',$,'Glazed Skylight Roof',#${p},#${shape},$,.FLAT_ROOF.)`
    );
    b.assignMaterial(roof, 'Oak Timber');
    storey1Elements.push(roof);
  }

  // ---------------------------------------------------------------------------
  // IFCSPACE ROOMS (Acoustic Zones)
  // ---------------------------------------------------------------------------
  const addSpace = (name, longName, cx, cy, cz, sx, sy, sz, targetList, parentPlace, decaySec, reverbSend) => {
    const item = b.createBoxItem(cx, cy, cz, sx, sy, sz, stSpace);
    const shape = b.makeShapeRep(bodyCtx, [item], 'A-SPACE');
    const p = b.placement3d(0, 0, 0, parentPlace);
    const sp = b.add(
      `IFCSPACE(${str(nextGuid())},#${ownerHistory},${str(name)},$,$,#${p},#${shape},${str(longName)},.ELEMENT.,.INTERNAL.,$)`
    );
    b.attachPset(ownerHistory, sp, 'IMA_Acoustics', {
      MaterialClass: { kind: 'label', value: 'Space' },
      AbsorptionCoeff: { kind: 'real', value: 0.22 },
      ReverbDecay: { kind: 'real', value: decaySec },
      ReverbSend: { kind: 'real', value: reverbSend },
      DelaySend: { kind: 'real', value: 0.25 },
      AcousticZone: { kind: 'label', value: longName },
    });
    targetList.push(sp);
  };

  addSpace('Zone_01_Plaza', 'South Arrival Plaza', -11.0, 0.0, 0.0, 10.0, 16.0, 4.0, storey0Spaces, storey0Place, 1.4, 0.25);
  addSpace('Zone_02_Hall', 'Main Exhibition Hall', 5.0, 0.0, 0.0, 19.5, 13.4, 4.0, storey0Spaces, storey0Place, 3.6, 0.65);
  addSpace('Zone_03_Gallery', 'Upper Skylight Gallery', -0.5, 0.0, 0.0, 10.8, 13.0, 3.9, storey1Spaces, storey1Place, 2.9, 0.52);

  // ---------------------------------------------------------------------------
  // SURROUNDING URBAN CONTEXT MASSING (Layer: A-SITE-CONTEXT -> 1-click hide!)
  // ---------------------------------------------------------------------------
  const contextBlocks = [
    { name: 'CityContext_Block_NorthEast', cx: 34.0, cy: 22.0, cz: -0.5, sx: 14.0, sy: 16.0, sz: 14.5 },
    { name: 'CityContext_Block_NorthWest', cx: 32.0, cy: -24.0, cz: -0.5, sx: 16.0, sy: 14.0, sz: 11.0 },
    { name: 'CityContext_Block_SouthWest', cx: -28.0, cy: -23.0, cz: -0.5, sx: 12.0, sy: 14.0, sz: 12.5 },
    { name: 'CityContext_Block_SouthEast', cx: -26.0, cy: 24.0, cz: -0.5, sx: 14.0, sy: 12.0, sz: 9.8 },
    { name: 'CityContext_Bridge_West', cx: 4.0, cy: -29.0, cz: -0.5, sx: 22.0, sy: 10.0, sz: 8.4 },
    { name: 'CityContext_MuseumWing_East', cx: 4.0, cy: 29.0, cz: -0.5, sx: 24.0, sy: 11.0, sz: 13.2 },
    { name: 'CityContext_UrbanGroundPad', cx: 2.0, cy: 0.0, cz: -0.95, sx: 110.0, sy: 92.0, sz: 0.42 },
  ];
  contextBlocks.forEach((cb) => {
    const item = b.createBoxItem(cb.cx, cb.cy, cb.cz, cb.sx, cb.sy, cb.sz, stContext);
    const shape = b.makeShapeRep(bodyCtx, [item], 'A-SITE-CONTEXT');
    const p = b.placement3d(0, 0, 0, storey0Place);
    const proxy = b.add(
      `IFCBUILDINGELEMENTPROXY(${str(nextGuid())},#${ownerHistory},${str(cb.name)},$,'Urban Context Volume',#${p},#${shape},$,.NOTDEFINED.)`
    );
    b.assignMaterial(proxy, 'Urban Context Mass');
    storey0Elements.push(proxy);
  });

  // Containment relations
  b.add(
    `IFCRELCONTAINEDINSPATIALSTRUCTURE(${str(nextGuid())},#${ownerHistory},'Storey0Elements',$,(${storey0Elements
      .map((i) => `#${i}`)
      .join(',')}),#${storey0})`
  );
  b.add(
    `IFCRELCONTAINEDINSPATIALSTRUCTURE(${str(nextGuid())},#${ownerHistory},'Storey1Elements',$,(${storey1Elements
      .map((i) => `#${i}`)
      .join(',')}),#${storey1})`
  );
  if (storey0Spaces.length) {
    b.add(
      `IFCRELAGGREGATES(${str(nextGuid())},#${ownerHistory},'Storey0Spaces',$,#${storey0},(${storey0Spaces
        .map((i) => `#${i}`)
        .join(',')}))`
    );
  }
  if (storey1Spaces.length) {
    b.add(
      `IFCRELAGGREGATES(${str(nextGuid())},#${ownerHistory},'Storey1Spaces',$,#${storey1},(${storey1Spaces
        .map((i) => `#${i}`)
        .join(',')}))`
    );
  }

  // Presentation Layer Assignments
  for (const [layerName, repIds] of b.layers.entries()) {
    const list = Array.from(repIds).map((id) => `#${id}`).join(',');
    b.add(`IFCPRESENTATIONLAYERASSIGNMENT(${str(layerName)},$,(${list}),$)`);
  }

  // Material Associations
  for (const [matName, info] of b.materials.entries()) {
    const relList = info.relatedIds.map((id) => `#${id}`).join(',');
    b.add(`IFCRELASSOCIATESMATERIAL(${str(nextGuid())},#${ownerHistory},${str(matName)},$,(${relList}),#${info.id})`);
  }

  const header = [
    'ISO-10303-21;',
    'HEADER;',
    "FILE_DESCRIPTION(('ViewDefinition [CoordinationView_V2.0]'),'2;1');",
    "FILE_NAME('sample_pavilion.ifc','2026-12-18T11:00:00',('Atalay Fersiz'),('Interactive Music Architecture'),'IMA BIM Generator 2.0','IMA Studio','');",
    "FILE_SCHEMA(('IFC4'));",
    'ENDSEC;',
    'DATA;',
  ].join('\n');

  const footer = '\nENDSEC;\nEND-ISO-10303-21;\n';
  return `${header}\n${b.lines.join('\n')}${footer}`;
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
const content = buildPavilionIfc();
fs.writeFileSync(outPath, content, 'utf8');
console.log(`[generate_sample_ifc] Wrote ${outPath} (${(content.length / 1024).toFixed(1)} KB)`);
