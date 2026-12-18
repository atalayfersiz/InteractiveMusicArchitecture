import * as WebIFC from 'web-ifc';
import { IMA_PSET_NAMES } from './ifcSchema.js';

function createTypedPropValue(api, modelID, value, kind = 'auto') {
  if (kind === 'bool' || (kind === 'auto' && typeof value === 'boolean')) {
    return api.CreateIfcType(modelID, WebIFC.IFCBOOLEAN, Boolean(value));
  }
  if (kind === 'int') {
    return api.CreateIfcType(modelID, WebIFC.IFCINTEGER, Math.round(Number(value) || 0));
  }
  if (kind === 'real') {
    return api.CreateIfcType(modelID, WebIFC.IFCREAL, Number(value) || 0);
  }
  if (kind === 'auto' && typeof value === 'number' && Number.isFinite(value)) {
    return Number.isInteger(value)
      ? api.CreateIfcType(modelID, WebIFC.IFCINTEGER, value)
      : api.CreateIfcType(modelID, WebIFC.IFCREAL, value);
  }
  const str = String(value ?? '');
  if (str.length > 250) {
    return api.CreateIfcType(modelID, WebIFC.IFCTEXT, str);
  }
  return api.CreateIfcType(modelID, WebIFC.IFCLABEL, str);
}

function makePropDefsForElement(el) {
  return [
    {
      psetName: IMA_PSET_NAMES.MUSIC,
      entries: [
        ['VoiceId', String(el.imaMusic.VoiceId || 'FOYER_VOID'), 'label'],
        ['ScaleLevel', String(el.imaMusic.ScaleLevel || 'Meso'), 'label'],
        ['TriggerMode', String(el.imaMusic.TriggerMode || 'Gaze'), 'label'],
        ['PitchOffset', Math.round(Number(el.imaMusic.PitchOffset) || 0), 'int'],
        ['Gain', Number(Number(el.imaMusic.Gain ?? 1.0).toFixed(3)), 'real'],
        ['FilterCutoff', Number(Number(el.imaMusic.FilterCutoff ?? 1.0).toFixed(3)), 'real'],
        ['MaxDist', Number(Number(el.imaMusic.MaxDist ?? 48.0).toFixed(2)), 'real'],
        ['PassThrough', Boolean(el.imaMusic.PassThrough), 'bool'],
        ['Hidden', Boolean(el.imaMusic.Hidden), 'bool'],
        ['ColorHex', String(el.imaMusic.ColorHex || '#e5c378'), 'label'],
      ],
    },
    {
      psetName: IMA_PSET_NAMES.ACOUSTICS,
      entries: [
        ['MaterialClass', String(el.imaAcoustics.MaterialClass || 'Generic'), 'label'],
        ['AbsorptionCoeff', Number(Number(el.imaAcoustics.AbsorptionCoeff ?? 0.1).toFixed(3)), 'real'],
        ['ReverbDecay', Number(Number(el.imaAcoustics.ReverbDecay ?? 2.4).toFixed(2)), 'real'],
        ['ReverbSend', Number(Number(el.imaAcoustics.ReverbSend ?? 0.4).toFixed(3)), 'real'],
        ['DelaySend', Number(Number(el.imaAcoustics.DelaySend ?? 0.2).toFixed(3)), 'real'],
        ['AcousticZone', String(el.imaAcoustics.AcousticZone || el.storeyName || 'Default Zone'), 'label'],
      ],
    },
    {
      psetName: IMA_PSET_NAMES.INTERACTION,
      entries: [
        ['SequencerPattern', String(el.imaInteraction.SequencerPattern || '0000000000000000'), 'label'],
        ['GazeSeconds', Number(Number(el.imaInteraction.GazeSeconds ?? 0).toFixed(2)), 'real'],
        ['TriggerCount', Math.round(Number(el.imaInteraction.TriggerCount) || 0), 'int'],
        ['LastModified', String(el.imaInteraction.LastModified || new Date().toISOString()), 'label'],
      ],
    },
  ];
}

function findSingleRelForPset(api, modelID, psetId) {
  const relIds = api.GetLineIDsWithType(modelID, WebIFC.IFCRELDEFINESBYPROPERTIES);
  const len = relIds.size();
  let match = null;
  for (let i = 0; i < len; i++) {
    const rid = relIds.get(i);
    const rel = api.GetLine(modelID, rid, false, false);
    if (rel?.RelatingPropertyDefinition?.value === psetId) {
      match = rel;
      break;
    }
  }
  if (typeof relIds.delete === 'function') relIds.delete();
  return match;
}

function upsertPropertySetForElement(api, modelID, ownerHistoryId, element, psetName, entries) {
  const ownerHandle = ownerHistoryId ? { type: 5, value: ownerHistoryId } : null;
  let existingPsetId = element.imaPsetIds?.[psetName] || null;

  // If the pset is shared across multiple elements, detach this element and allocate a dedicated pset
  if (existingPsetId) {
    const rel = findSingleRelForPset(api, modelID, existingPsetId);
    if (rel && Array.isArray(rel.RelatedObjects) && rel.RelatedObjects.length > 1) {
      const remaining = rel.RelatedObjects
        .filter((r) => r?.value !== element.expressID)
        .map((r) => ({ type: 5, value: r.value }));
      api.WriteRawLineData(modelID, {
        ID: rel.expressID,
        type: WebIFC.IFCRELDEFINESBYPROPERTIES,
        arguments: [
          rel.GlobalId,
          rel.OwnerHistory ? { type: 5, value: rel.OwnerHistory.value } : null,
          rel.Name || null,
          rel.Description || null,
          remaining,
          { type: 5, value: existingPsetId },
        ],
      });
      existingPsetId = null;
    }
  }

  if (existingPsetId) {
    const psetLine = api.GetLine(modelID, existingPsetId, false, false);
    if (psetLine) {
      const existingByName = new Map();
      const propHandles = Array.isArray(psetLine.HasProperties) ? psetLine.HasProperties : [];
      for (const ref of propHandles) {
        if (!ref?.value) continue;
        const propLine = api.GetLine(modelID, ref.value, false, false);
        const nameStr = propLine?.Name?.value;
        if (nameStr) existingByName.set(String(nameStr), propLine);
      }

      const nextHandles = propHandles.map((ref) => ({ type: 5, value: ref.value }));
      for (const [key, val, kind] of entries) {
        const nominal = createTypedPropValue(api, modelID, val, kind);
        const existingProp = existingByName.get(key);
        if (existingProp) {
          existingProp.NominalValue = nominal;
          api.WriteLine(modelID, existingProp);
        } else {
          const newProp = api.CreateIfcEntity(
            modelID,
            WebIFC.IFCPROPERTYSINGLEVALUE,
            api.CreateIfcType(modelID, WebIFC.IFCIDENTIFIER, key),
            null,
            nominal,
            null
          );
          api.WriteLine(modelID, newProp);
          nextHandles.push({ type: 5, value: newProp.expressID });
        }
      }
      psetLine.HasProperties = nextHandles;
      api.WriteLine(modelID, psetLine);
      return;
    }
  }

  // Create fresh PropertySingleValues -> IfcPropertySet -> IfcRelDefinesByProperties
  const propHandles = [];
  for (const [key, val, kind] of entries) {
    const nominal = createTypedPropValue(api, modelID, val, kind);
    const propEntity = api.CreateIfcEntity(
      modelID,
      WebIFC.IFCPROPERTYSINGLEVALUE,
      api.CreateIfcType(modelID, WebIFC.IFCIDENTIFIER, key),
      null,
      nominal,
      null
    );
    api.WriteLine(modelID, propEntity);
    propHandles.push({ type: 5, value: propEntity.expressID });
  }

  const psetEntity = api.CreateIfcEntity(
    modelID,
    WebIFC.IFCPROPERTYSET,
    api.CreateIFCGloballyUniqueId(modelID),
    ownerHandle,
    api.CreateIfcType(modelID, WebIFC.IFCLABEL, psetName),
    null,
    propHandles
  );
  api.WriteLine(modelID, psetEntity);

  const relExpressId = api.GetMaxExpressID(modelID) + 1;
  api.WriteRawLineData(modelID, {
    ID: relExpressId,
    type: WebIFC.IFCRELDEFINESBYPROPERTIES,
    arguments: [
      api.CreateIFCGloballyUniqueId(modelID),
      ownerHandle,
      null,
      null,
      [{ type: 5, value: element.expressID }],
      { type: 5, value: psetEntity.expressID },
    ],
  });

  if (!element.imaPsetIds) element.imaPsetIds = {};
  element.imaPsetIds[psetName] = psetEntity.expressID;
}

export function exportModifiedIfc(api, modelMeta, { includeUntouched = false } = {}) {
  const { modelID, ownerHistoryId, elementsMap } = modelMeta;
  if (modelID < 0 || !api.IsModelOpen(modelID)) {
    throw new Error('No open IFC model available for export.');
  }

  // Ensure an OwnerHistory exists for IFC2X3 strict schemas
  let effectiveOwnerId = ownerHistoryId;
  if (!effectiveOwnerId) {
    const existing = api.GetLineIDsWithType(modelID, WebIFC.IFCOWNERHISTORY);
    if (existing.size() > 0) {
      effectiveOwnerId = existing.get(0);
    }
    if (typeof existing.delete === 'function') existing.delete();
  }

  let updatedCount = 0;
  for (const el of elementsMap.values()) {
    const shouldWrite =
      includeUntouched ||
      el.dirty ||
      el.hasStoredImaPsets ||
      el.imaMusic.Hidden ||
      el.imaInteraction.TriggerCount > 0 ||
      el.imaInteraction.GazeSeconds >= 0.5 ||
      (el.imaInteraction.SequencerPattern && el.imaInteraction.SequencerPattern.includes('1'));

    if (!shouldWrite) continue;

    el.imaInteraction.LastModified = new Date().toISOString();
    const defs = makePropDefsForElement(el);
    for (const def of defs) {
      upsertPropertySetForElement(api, modelID, effectiveOwnerId, el, def.psetName, def.entries);
    }
    el.hasStoredImaPsets = true;
    el.dirty = false;
    updatedCount++;
  }

  const bytes = api.SaveModel(modelID);
  return { bytes, updatedCount };
}

export function exportBimAnalyticsJson(modelMeta, sequencerState = null) {
  const records = [];
  for (const el of modelMeta.elementsMap.values()) {
    if (
      !el.dirty &&
      !el.hasStoredImaPsets &&
      !el.imaMusic.Hidden &&
      el.imaInteraction.TriggerCount === 0 &&
      el.imaInteraction.GazeSeconds < 0.25 &&
      !el.isSpace
    ) {
      continue;
    }
    records.push({
      globalId: el.globalId,
      expressID: el.expressID,
      name: el.name,
      ifcType: el.ifcType,
      layer: el.layer,
      storey: el.storeyName,
      material: el.materialName,
      dimensionsM: el.dimensions,
      IMA_Music: el.imaMusic,
      IMA_Acoustics: el.imaAcoustics,
      IMA_Interaction: el.imaInteraction,
    });
  }

  const payload = {
    exportedAt: new Date().toISOString(),
    sourceFile: modelMeta.fileName,
    buildingName: modelMeta.buildingName,
    ifcSchema: modelMeta.schema,
    elementCount: modelMeta.elementsMap.size,
    taggedElementCount: records.length,
    sequencer: sequencerState,
    elements: records,
  };

  return JSON.stringify(payload, null, 2);
}
