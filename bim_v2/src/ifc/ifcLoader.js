import * as WebIFC from 'web-ifc';
import {
  createDefaultImaAcoustics,
  createDefaultImaInteraction,
  createDefaultImaMusic,
  IMA_PSET_NAMES,
  isLikelyContext,
  VOICE_CONFIG,
} from './ifcSchema.js';

function unwrapValue(prop) {
  if (prop === null || prop === undefined) return null;
  if (typeof prop !== 'object') return prop;
  if ('value' in prop) {
    if (prop.value === 'T' || prop.value === '.T.') return true;
    if (prop.value === 'F' || prop.value === '.F.') return false;
    if (prop.type === 3 || typeof prop.value === 'boolean') return prop.value;
    return prop.value;
  }
  return null;
}

function normalizeBool(val, fallback = false) {
  if (typeof val === 'boolean') return val;
  if (val === 'T' || val === '.T.' || val === 'true' || val === 1) return true;
  if (val === 'F' || val === '.F.' || val === 'false' || val === 0) return false;
  return fallback;
}

function normalizeNum(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function vecToArray(vec) {
  if (!vec) return [];
  const arr = [];
  const len = typeof vec.size === 'function' ? vec.size() : vec.length || 0;
  for (let i = 0; i < len; i++) {
    arr.push(typeof vec.get === 'function' ? vec.get(i) : vec[i]);
  }
  if (typeof vec.delete === 'function') vec.delete();
  return arr;
}

function safeGetLine(api, modelID, id) {
  if (!id || id <= 0) return null;
  try {
    return api.GetLine(modelID, id, false, false);
  } catch {
    return null;
  }
}

export class DirectIfcLoader {
  constructor() {
    this.api = new WebIFC.IfcAPI();
    this.initialized = false;
    this.modelID = -1;
    this.rawBytes = null;
  }

  async init(wasmBasePath = null) {
    if (this.initialized) return;
    if (wasmBasePath) {
      this.api.SetWasmPath(wasmBasePath, true);
    } else if (typeof window !== 'undefined') {
      const wasmUrl = new URL('./wasm/', window.location.href).href;
      this.api.SetWasmPath(wasmUrl, true);
    }
    await this.api.Init(undefined, true);
    this.api.SetLogLevel(WebIFC.LogLevel.LOG_LEVEL_OFF);
    this.initialized = true;
  }

  closeCurrentModel() {
    if (this.modelID >= 0 && this.api.IsModelOpen(this.modelID)) {
      this.api.CloseModel(this.modelID);
    }
    this.modelID = -1;
  }

  async loadFromUint8Array(bytes, fileName = 'model.ifc', onProgress = null) {
    if (!this.initialized) await this.init();
    this.closeCurrentModel();

    if (onProgress) onProgress('Opening IFC model in WebAssembly...', 0.1);
    const copyBytes = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    this.rawBytes = copyBytes;

    const modelID = this.api.OpenModel(copyBytes, {
      COORDINATE_TO_ORIGIN: true,
      USE_FAST_BOOLS: true,
      CIRCLE_SEGMENTS: 18,
    });
    if (modelID < 0) {
      throw new Error(`Failed to open IFC file "${fileName}". Ensure it is a valid IFC2X3, IFC4, or IFC4X3 STEP file.`);
    }
    this.modelID = modelID;

    const schema = this.api.GetModelSchema(modelID) || 'IFC4';

    // Find OwnerHistory (required when writing IFC2X3/IFC4 entities later)
    const ownerHistoryIds = vecToArray(this.api.GetLineIDsWithType(modelID, WebIFC.IFCOWNERHISTORY));
    const ownerHistoryId = ownerHistoryIds.length > 0 ? ownerHistoryIds[0] : null;

    if (onProgress) onProgress('Reading spatial hierarchy & BIM layers...', 0.28);

    // 1. Spatial hierarchy (Project -> Site -> Building -> Storeys -> Spaces / Elements)
    const storeyMap = new Map(); // storeyId -> { id, name, elevation }
    const elementToStorey = new Map(); // expressId -> storeyId
    const spacesList = [];

    const storeyIds = vecToArray(this.api.GetLineIDsWithType(modelID, WebIFC.IFCBUILDINGSTOREY));
    for (const sid of storeyIds) {
      const line = safeGetLine(this.api, modelID, sid);
      if (!line) continue;
      storeyMap.set(sid, {
        id: sid,
        globalId: unwrapValue(line.GlobalId) || '',
        name: unwrapValue(line.Name) || unwrapValue(line.LongName) || `Storey #${sid}`,
        elevation: normalizeNum(unwrapValue(line.Elevation), 0),
      });
    }

    // Read IfcRelContainedInSpatialStructure
    const relContainIds = vecToArray(this.api.GetLineIDsWithType(modelID, WebIFC.IFCRELCONTAINEDINSPATIALSTRUCTURE));
    for (const rid of relContainIds) {
      const rel = safeGetLine(this.api, modelID, rid);
      if (!rel || !rel.RelatingStructure) continue;
      const parentId = rel.RelatingStructure.value;
      if (storeyMap.has(parentId) && Array.isArray(rel.RelatedElements)) {
        for (const ref of rel.RelatedElements) {
          if (ref && ref.value) elementToStorey.set(ref.value, parentId);
        }
      }
    }

    // Read IfcRelAggregates (spaces under storeys, parts under stairs/curtain walls)
    const parentAggregates = new Map(); // childId -> parentId
    const relAggIds = vecToArray(this.api.GetLineIDsWithType(modelID, WebIFC.IFCRELAGGREGATES));
    for (const rid of relAggIds) {
      const rel = safeGetLine(this.api, modelID, rid);
      if (!rel || !rel.RelatingObject || !Array.isArray(rel.RelatedObjects)) continue;
      const pId = rel.RelatingObject.value;
      for (const ref of rel.RelatedObjects) {
        if (ref && ref.value) {
          parentAggregates.set(ref.value, pId);
          if (storeyMap.has(pId) && !elementToStorey.has(ref.value)) {
            elementToStorey.set(ref.value, pId);
          }
        }
      }
    }

    // Resolve child assemblies (e.g. IfcStairFlight -> IfcStair) to their storey
    for (const [childId, parentId] of parentAggregates.entries()) {
      if (!elementToStorey.has(childId) && elementToStorey.has(parentId)) {
        elementToStorey.set(childId, elementToStorey.get(parentId));
      }
    }

    // Building & Project metadata
    let buildingName = fileName.replace(/\.ifc$/i, '');
    const bldgIds = vecToArray(this.api.GetLineIDsWithType(modelID, WebIFC.IFCBUILDING));
    if (bldgIds.length > 0) {
      const bl = safeGetLine(this.api, modelID, bldgIds[0]);
      const bn = unwrapValue(bl?.Name) || unwrapValue(bl?.LongName);
      if (bn) buildingName = String(bn);
    }

    // 2. Map ShapeRepresentations & Geometry Items -> Product ExpressID (for Presentation Layers)
    const repItemToProduct = new Map();
    const allLineIds = vecToArray(this.api.GetAllLines(modelID));
    const productCache = new Map(); // expressID -> basic line object

    for (const eid of allLineIds) {
      const typeCode = this.api.GetLineType(modelID, eid);
      if (!this.api.IsIfcElement(typeCode) && typeCode !== WebIFC.IFCSPACE && typeCode !== WebIFC.IFCSITE) {
        continue;
      }
      const line = safeGetLine(this.api, modelID, eid);
      if (!line) continue;
      productCache.set(eid, { typeCode, line });

      const repDefId = line.Representation?.value;
      if (repDefId) {
        const repDef = safeGetLine(this.api, modelID, repDefId);
        if (repDef && Array.isArray(repDef.Representations)) {
          for (const repRef of repDef.Representations) {
            if (!repRef?.value) continue;
            repItemToProduct.set(repRef.value, eid);
            const shapeRep = safeGetLine(this.api, modelID, repRef.value);
            if (shapeRep && Array.isArray(shapeRep.Items)) {
              for (const itemRef of shapeRep.Items) {
                if (itemRef?.value) repItemToProduct.set(itemRef.value, eid);
              }
            }
          }
        }
      }
    }

    // 3. Presentation Layers (IfcPresentationLayerAssignment & IfcPresentationLayerWithStyle)
    const elementToLayer = new Map();
    const layerEntityIds = [
      ...vecToArray(this.api.GetLineIDsWithType(modelID, WebIFC.IFCPRESENTATIONLAYERASSIGNMENT)),
      ...vecToArray(this.api.GetLineIDsWithType(modelID, WebIFC.IFCPRESENTATIONLAYERWITHSTYLE)),
    ];
    for (const lid of layerEntityIds) {
      const layerLine = safeGetLine(this.api, modelID, lid);
      if (!layerLine) continue;
      const layerName = String(unwrapValue(layerLine.Name) || `Layer_${lid}`);
      if (Array.isArray(layerLine.AssignedItems)) {
        for (const itemRef of layerLine.AssignedItems) {
          const itemId = itemRef?.value;
          if (!itemId) continue;
          const prodId = repItemToProduct.get(itemId);
          if (prodId && !elementToLayer.has(prodId)) {
            elementToLayer.set(prodId, layerName);
          }
        }
      }
    }

    if (onProgress) onProgress('Reading BIM materials & property sets...', 0.45);

    // 4. Materials (IfcRelAssociatesMaterial)
    const elementToMaterial = new Map();
    const relMatIds = vecToArray(this.api.GetLineIDsWithType(modelID, WebIFC.IFCRELASSOCIATESMATERIAL));
    const resolveMaterialName = (matRefId) => {
      if (!matRefId) return '';
      const m = safeGetLine(this.api, modelID, matRefId);
      if (!m) return '';
      const tName = (this.api.GetNameFromTypeCode(m.type) || '').toUpperCase();
      if (tName === 'IFCMATERIAL') return String(unwrapValue(m.Name) || '');
      if (tName === 'IFCMATERIALLAYERSETUSAGE' && m.ForLayerSet?.value) {
        return resolveMaterialName(m.ForLayerSet.value);
      }
      if (tName === 'IFCMATERIALLAYERSET') {
        const setName = unwrapValue(m.LayerSetName);
        if (setName) return String(setName);
        if (Array.isArray(m.MaterialLayers) && m.MaterialLayers[0]?.value) {
          const layerObj = safeGetLine(this.api, modelID, m.MaterialLayers[0].value);
          if (layerObj?.Material?.value) return resolveMaterialName(layerObj.Material.value);
        }
      }
      if (tName === 'IFCMATERIALLIST' && Array.isArray(m.Materials) && m.Materials[0]?.value) {
        return resolveMaterialName(m.Materials[0].value);
      }
      if (tName === 'IFCMATERIALCONSTITUENTSET') {
        const cName = unwrapValue(m.Name);
        if (cName) return String(cName);
        if (Array.isArray(m.MaterialConstituents) && m.MaterialConstituents[0]?.value) {
          const cObj = safeGetLine(this.api, modelID, m.MaterialConstituents[0].value);
          if (cObj?.Material?.value) return resolveMaterialName(cObj.Material.value);
        }
      }
      if (tName === 'IFCMATERIALPROFILESETUSAGE' && m.ForProfileSet?.value) {
        const ps = safeGetLine(this.api, modelID, m.ForProfileSet.value);
        const pName = unwrapValue(ps?.Name);
        if (pName) return String(pName);
      }
      return '';
    };

    for (const rmid of relMatIds) {
      const rel = safeGetLine(this.api, modelID, rmid);
      if (!rel || !rel.RelatingMaterial?.value || !Array.isArray(rel.RelatedObjects)) continue;
      const matName = resolveMaterialName(rel.RelatingMaterial.value);
      if (!matName) continue;
      for (const objRef of rel.RelatedObjects) {
        if (objRef?.value && !elementToMaterial.has(objRef.value)) {
          elementToMaterial.set(objRef.value, matName);
        }
      }
    }

    // 5. Property Sets (IfcRelDefinesByProperties -> IfcPropertySet)
    const elementPsets = new Map(); // expressID -> { psetName: { key: value } }
    const elementImaPsetIds = new Map(); // expressID -> { psetName: psetExpressId }
    const relPropIds = vecToArray(this.api.GetLineIDsWithType(modelID, WebIFC.IFCRELDEFINESBYPROPERTIES));

    for (const rpid of relPropIds) {
      const rel = safeGetLine(this.api, modelID, rpid);
      if (!rel || !rel.RelatingPropertyDefinition?.value || !Array.isArray(rel.RelatedObjects)) continue;
      const psetLine = safeGetLine(this.api, modelID, rel.RelatingPropertyDefinition.value);
      if (!psetLine) continue;
      const psetTypeName = (this.api.GetNameFromTypeCode(psetLine.type) || '').toUpperCase();
      const psetName = String(unwrapValue(psetLine.Name) || `PSet_${psetLine.expressID}`);

      const propsObj = {};
      if (psetTypeName === 'IFCPROPERTYSET' && Array.isArray(psetLine.HasProperties)) {
        for (const propRef of psetLine.HasProperties) {
          const pLine = safeGetLine(this.api, modelID, propRef?.value);
          if (!pLine) continue;
          const pKey = String(unwrapValue(pLine.Name) || '');
          if (!pKey) continue;
          if ('NominalValue' in pLine) {
            propsObj[pKey] = unwrapValue(pLine.NominalValue);
          } else if (Array.isArray(pLine.EnumerationValues)) {
            propsObj[pKey] = pLine.EnumerationValues.map(unwrapValue).join(', ');
          } else if (Array.isArray(pLine.ListValues)) {
            propsObj[pKey] = pLine.ListValues.map(unwrapValue).join(', ');
          }
        }
      } else if (psetTypeName === 'IFCELEMENTQUANTITY' && Array.isArray(psetLine.Quantities)) {
        for (const qRef of psetLine.Quantities) {
          const qLine = safeGetLine(this.api, modelID, qRef?.value);
          if (!qLine) continue;
          const qKey = String(unwrapValue(qLine.Name) || '');
          const qVal =
            unwrapValue(qLine.LengthValue) ??
            unwrapValue(qLine.AreaValue) ??
            unwrapValue(qLine.VolumeValue) ??
            unwrapValue(qLine.CountValue) ??
            unwrapValue(qLine.WeightValue);
          if (qKey && qVal !== null) propsObj[qKey] = qVal;
        }
      } else {
        continue;
      }

      for (const objRef of rel.RelatedObjects) {
        const eid = objRef?.value;
        if (!eid) continue;
        if (!elementPsets.has(eid)) elementPsets.set(eid, {});
        elementPsets.get(eid)[psetName] = { ...(elementPsets.get(eid)[psetName] || {}), ...propsObj };

        if (
          psetTypeName === 'IFCPROPERTYSET' &&
          (psetName === IMA_PSET_NAMES.MUSIC ||
            psetName === IMA_PSET_NAMES.ACOUSTICS ||
            psetName === IMA_PSET_NAMES.INTERACTION)
        ) {
          if (!elementImaPsetIds.has(eid)) elementImaPsetIds.set(eid, {});
          elementImaPsetIds.get(eid)[psetName] = psetLine.expressID;
        }
      }
    }

    if (onProgress) onProgress('Meshing IFC 3D geometry in WebAssembly...', 0.65);

    // 6. Stream all 3D geometry meshes
    const elementsMap = new Map();

    const ensureElementRecord = (eid) => {
      if (elementsMap.has(eid)) return elementsMap.get(eid);

      const cached = productCache.get(eid);
      const line = cached ? cached.line : safeGetLine(this.api, modelID, eid);
      const typeCode = cached ? cached.typeCode : this.api.GetLineType(modelID, eid);
      const ifcType = (this.api.GetNameFromTypeCode(typeCode) || 'IFCBUILDINGELEMENT').toUpperCase();
      const name = String(unwrapValue(line?.Name) || unwrapValue(line?.LongName) || `${ifcType}_${eid}`);
      const globalId = String(unwrapValue(line?.GlobalId) || '');
      const objectType = String(unwrapValue(line?.ObjectType) || '');
      const tag = String(unwrapValue(line?.Tag) || '');

      // Check element or parent aggregate for layer & storey
      const parentId = parentAggregates.get(eid);
      const layer =
        elementToLayer.get(eid) ||
        (parentId ? elementToLayer.get(parentId) : null) ||
        `Class · ${ifcType}`;
      const storeyId = elementToStorey.get(eid) ?? (parentId ? elementToStorey.get(parentId) : null) ?? null;
      const storeyInfo = storeyId !== null ? storeyMap.get(storeyId) : null;
      const storeyName = storeyInfo ? storeyInfo.name : 'Unassigned';
      const materialName =
        elementToMaterial.get(eid) ||
        (parentId ? elementToMaterial.get(parentId) : '') ||
        '';

      const allPsets = elementPsets.get(eid) || {};
      const nativePsets = {};
      for (const [pn, pv] of Object.entries(allPsets)) {
        if (
          pn !== IMA_PSET_NAMES.MUSIC &&
          pn !== IMA_PSET_NAMES.ACOUSTICS &&
          pn !== IMA_PSET_NAMES.INTERACTION
        ) {
          nativePsets[pn] = pv;
        }
      }

      const defaultMusic = createDefaultImaMusic(ifcType, name, layer, materialName);
      const storedMusic = allPsets[IMA_PSET_NAMES.MUSIC];
      const imaMusic = storedMusic
        ? {
            VoiceId: VOICE_CONFIG[storedMusic.VoiceId] ? storedMusic.VoiceId : defaultMusic.VoiceId,
            ScaleLevel: String(storedMusic.ScaleLevel || defaultMusic.ScaleLevel),
            TriggerMode: String(storedMusic.TriggerMode || defaultMusic.TriggerMode),
            PitchOffset: normalizeNum(storedMusic.PitchOffset, defaultMusic.PitchOffset),
            Gain: normalizeNum(storedMusic.Gain, defaultMusic.Gain),
            FilterCutoff: normalizeNum(storedMusic.FilterCutoff, defaultMusic.FilterCutoff),
            MaxDist: normalizeNum(storedMusic.MaxDist, defaultMusic.MaxDist),
            PassThrough: normalizeBool(storedMusic.PassThrough, defaultMusic.PassThrough),
            Hidden: normalizeBool(storedMusic.Hidden, defaultMusic.Hidden),
            ColorHex: String(storedMusic.ColorHex || defaultMusic.ColorHex),
          }
        : defaultMusic;

      const defaultAcoustics = createDefaultImaAcoustics(materialName, ifcType, storeyName);
      const storedAcoustics = allPsets[IMA_PSET_NAMES.ACOUSTICS];
      const imaAcoustics = storedAcoustics
        ? {
            MaterialClass: String(storedAcoustics.MaterialClass || defaultAcoustics.MaterialClass),
            AbsorptionCoeff: normalizeNum(storedAcoustics.AbsorptionCoeff, defaultAcoustics.AbsorptionCoeff),
            ReverbDecay: normalizeNum(storedAcoustics.ReverbDecay, defaultAcoustics.ReverbDecay),
            ReverbSend: normalizeNum(storedAcoustics.ReverbSend, defaultAcoustics.ReverbSend),
            DelaySend: normalizeNum(storedAcoustics.DelaySend, defaultAcoustics.DelaySend),
            AcousticZone: String(storedAcoustics.AcousticZone || defaultAcoustics.AcousticZone),
          }
        : defaultAcoustics;

      const defaultInteraction = createDefaultImaInteraction();
      const storedInteraction = allPsets[IMA_PSET_NAMES.INTERACTION];
      const imaInteraction = storedInteraction
        ? {
            SequencerPattern: String(storedInteraction.SequencerPattern || defaultInteraction.SequencerPattern),
            GazeSeconds: normalizeNum(storedInteraction.GazeSeconds, 0),
            TriggerCount: Math.round(normalizeNum(storedInteraction.TriggerCount, 0)),
            LastModified: String(storedInteraction.LastModified || ''),
          }
        : defaultInteraction;

      const rec = {
        expressID: eid,
        globalId,
        ifcType,
        name,
        objectType,
        tag,
        layer,
        storeyId,
        storeyName,
        materialName,
        nativePsets,
        imaMusic,
        imaAcoustics,
        imaInteraction,
        imaPsetIds: elementImaPsetIds.get(eid) || {},
        hasStoredImaPsets: Boolean(storedMusic || storedAcoustics || storedInteraction),
        dirty: false,
        isSpace: ifcType === 'IFCSPACE',
        isContextCandidate: isLikelyContext(ifcType, name, layer, objectType),
        subMeshes: [],
        bbox: {
          min: [Infinity, Infinity, Infinity],
          max: [-Infinity, -Infinity, -Infinity],
        },
        center: [0, 0, 0],
        dimensions: [0, 0, 0],
      };

      elementsMap.set(eid, rec);
      return rec;
    };

    const appendFlatMesh = (flatMesh) => {
      const eid = flatMesh.expressID;
      const geomCount = flatMesh.geometries.size();
      if (geomCount === 0) return;

      const rec = ensureElementRecord(eid);

      for (let i = 0; i < geomCount; i++) {
        const pg = flatMesh.geometries.get(i);
        if (pg.geomType !== WebIFC.GEOM_TRIANGLES) continue;
        const ifcGeom = this.api.GetGeometry(modelID, pg.geometryExpressID);
        const vertsView = this.api.GetVertexArray(ifcGeom.GetVertexData(), ifcGeom.GetVertexDataSize());
        const idxView = this.api.GetIndexArray(ifcGeom.GetIndexData(), ifcGeom.GetIndexDataSize());

        if (vertsView.length >= 18 && idxView.length >= 3) {
          const vertCount = vertsView.length / 6;
          const positions = new Float32Array(vertCount * 3);
          const normals = new Float32Array(vertCount * 3);
          const m = pg.flatTransformation;

          for (let v = 0; v < vertCount; v++) {
            const src = v * 6;
            const px = vertsView[src];
            const py = vertsView[src + 1];
            const pz = vertsView[src + 2];
            const nx = vertsView[src + 3];
            const ny = vertsView[src + 4];
            const nz = vertsView[src + 5];

            const wx = m[0] * px + m[4] * py + m[8] * pz + m[12];
            const wy = m[1] * px + m[5] * py + m[9] * pz + m[13];
            const wz = m[2] * px + m[6] * py + m[10] * pz + m[14];

            const dst = v * 3;
            positions[dst] = wx;
            positions[dst + 1] = wy;
            positions[dst + 2] = wz;

            // Transform normal (upper 3x3) and normalize
            let wnx = m[0] * nx + m[4] * ny + m[8] * nz;
            let wny = m[1] * nx + m[5] * ny + m[9] * nz;
            let wnz = m[2] * nx + m[6] * ny + m[10] * nz;
            const nLen = Math.hypot(wnx, wny, wnz) || 1;
            normals[dst] = wnx / nLen;
            normals[dst + 1] = wny / nLen;
            normals[dst + 2] = wnz / nLen;

            if (wx < rec.bbox.min[0]) rec.bbox.min[0] = wx;
            if (wy < rec.bbox.min[1]) rec.bbox.min[1] = wy;
            if (wz < rec.bbox.min[2]) rec.bbox.min[2] = wz;
            if (wx > rec.bbox.max[0]) rec.bbox.max[0] = wx;
            if (wy > rec.bbox.max[1]) rec.bbox.max[1] = wy;
            if (wz > rec.bbox.max[2]) rec.bbox.max[2] = wz;
          }

          const indices = new Uint32Array(idxView);
          rec.subMeshes.push({
            positions,
            normals,
            indices,
            color: {
              r: pg.color.x,
              g: pg.color.y,
              b: pg.color.z,
              a: pg.color.w,
            },
            hasColor: Boolean(pg.hasColor),
          });
        }
        ifcGeom.delete();
      }
    };

    this.api.StreamAllMeshes(modelID, (flatMesh) => {
      appendFlatMesh(flatMesh);
      if (typeof flatMesh.delete === 'function') flatMesh.delete();
    });

    // Ensure all IfcSpace entities are registered even if not returned in StreamAllMeshes
    const spaceIds = vecToArray(this.api.GetLineIDsWithType(modelID, WebIFC.IFCSPACE));
    for (const spId of spaceIds) {
      if (!elementsMap.has(spId)) {
        try {
          const fm = this.api.GetFlatMesh(modelID, spId);
          if (fm) {
            appendFlatMesh(fm);
            if (typeof fm.delete === 'function') fm.delete();
          }
        } catch {
          // Ignore if no geometry representation
        }
      }
      const spRec = ensureElementRecord(spId);
      spRec.isSpace = true;
      spacesList.push(spRec);
    }

    // Remove empty non-space entries with 0 geometry
    for (const [eid, rec] of elementsMap.entries()) {
      if (!rec.isSpace && rec.subMeshes.length === 0) {
        elementsMap.delete(eid);
        continue;
      }
      if (Number.isFinite(rec.bbox.min[0])) {
        rec.center = [
          (rec.bbox.min[0] + rec.bbox.max[0]) * 0.5,
          (rec.bbox.min[1] + rec.bbox.max[1]) * 0.5,
          (rec.bbox.min[2] + rec.bbox.max[2]) * 0.5,
        ];
        rec.dimensions = [
          Math.max(0, rec.bbox.max[0] - rec.bbox.min[0]),
          Math.max(0, rec.bbox.max[1] - rec.bbox.min[1]),
          Math.max(0, rec.bbox.max[2] - rec.bbox.min[2]),
        ];
      }
    }

    // Compute overall bounds & building focus bounds (excluding context massing)
    const fullBounds = {
      min: [Infinity, Infinity, Infinity],
      max: [-Infinity, -Infinity, -Infinity],
    };
    const focusBounds = {
      min: [Infinity, Infinity, Infinity],
      max: [-Infinity, -Infinity, -Infinity],
    };

    const layerCounts = new Map();
    const categoryCounts = new Map();

    for (const rec of elementsMap.values()) {
      layerCounts.set(rec.layer, (layerCounts.get(rec.layer) || 0) + 1);
      categoryCounts.set(rec.ifcType, (categoryCounts.get(rec.ifcType) || 0) + 1);

      if (!Number.isFinite(rec.bbox.min[0])) continue;
      for (let a = 0; a < 3; a++) {
        if (rec.bbox.min[a] < fullBounds.min[a]) fullBounds.min[a] = rec.bbox.min[a];
        if (rec.bbox.max[a] > fullBounds.max[a]) fullBounds.max[a] = rec.bbox.max[a];
      }
      if (!rec.isContextCandidate && !rec.isSpace) {
        for (let a = 0; a < 3; a++) {
          if (rec.bbox.min[a] < focusBounds.min[a]) focusBounds.min[a] = rec.bbox.min[a];
          if (rec.bbox.max[a] > focusBounds.max[a]) focusBounds.max[a] = rec.bbox.max[a];
        }
      }
    }

    const activeFocusBounds = Number.isFinite(focusBounds.min[0]) ? focusBounds : fullBounds;
    const storeys = Array.from(storeyMap.values()).sort((a, b) => a.elevation - b.elevation);

    if (onProgress) onProgress('BIM model ready', 1.0);

    return {
      modelID,
      fileName,
      buildingName,
      schema,
      ownerHistoryId,
      elementsMap,
      spacesList,
      storeys,
      layers: Array.from(layerCounts.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      categories: Array.from(categoryCounts.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      fullBounds,
      focusBounds: activeFocusBounds,
    };
  }
}
