import { ALL_VOICE_KEYS, VOICE_CONFIG } from '../ifc/ifcSchema.js';

export class BimPanels {
  constructor(sceneManager, audioEngine, callbacks = {}) {
    this.scene = sceneManager;
    this.audio = audioEngine;
    this.callbacks = callbacks; // { onAuditionElement, onRequestExportIfc, onRequestExportJson, onSequencerPatternSynced, onToast }

    this.searchQuery = '';
    this.activeTab = 'layers';
    this.selectedElement = null;
    this.expandedTreeCount = new Map(); // storeyKey -> showLimit
  }

  toast(msg) {
    if (this.callbacks.onToast) this.callbacks.onToast(msg);
  }

  init() {
    this.populateVoiceSelect();
    this.bindLeftDrawerControls();
    this.bindInspectorControls();
  }

  populateVoiceSelect() {
    const sel = document.getElementById('insp-voice-id');
    if (!sel) return;
    sel.innerHTML = '';
    ALL_VOICE_KEYS.forEach((vk) => {
      const cfg = VOICE_CONFIG[vk];
      const opt = document.createElement('option');
      opt.value = vk;
      opt.textContent = `${cfg.shortName} — ${cfg.label}`;
      sel.appendChild(opt);
    });
  }

  bindLeftDrawerControls() {
    const searchEl = document.getElementById('layers-search');
    if (searchEl) {
      searchEl.addEventListener('input', () => {
        this.searchQuery = searchEl.value.trim().toLowerCase();
        this.renderAllLists();
      });
    }

    document.querySelectorAll('.drawer-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.tab;
        this.activeTab = target;
        document.querySelectorAll('.drawer-tab').forEach((t) => {
          const active = t.dataset.tab === target;
          t.classList.toggle('active', active);
          t.setAttribute('aria-selected', String(active));
        });
        document.querySelectorAll('.tab-panel').forEach((p) => {
          p.classList.toggle('active', p.id === `tab-panel-${target}`);
        });
      });
    });

    const hideCtxBtn = document.getElementById('btn-hide-context');
    const showAllBtn = document.getElementById('btn-show-all');
    const frameBtn = document.getElementById('btn-frame-building');

    if (hideCtxBtn) {
      hideCtxBtn.addEventListener('click', () => {
        const hiddenCount = this.scene.hideLikelyContext();
        this.syncCropUiFromState();
        this.renderAllLists();
        this.refreshDirtyCount();
        this.toast(
          hiddenCount > 0
            ? `Context filter hid ${hiddenCount} surrounding elements and re-framed building.`
            : 'No automatic site/context layers detected — use Crop or Layers to filter.'
        );
      });
    }

    if (showAllBtn) {
      showAllBtn.addEventListener('click', () => {
        this.scene.showAll();
        this.syncCropUiFromState();
        this.renderAllLists();
        this.refreshDirtyCount();
        this.toast('Restored all layers, categories, and elements.');
      });
    }

    if (frameBtn) {
      frameBtn.addEventListener('click', () => {
        this.scene.frameVisibleBuilding();
      });
    }

    // Crop controls
    const cropEnabled = document.getElementById('crop-enabled');
    const cropRadius = document.getElementById('crop-radius');
    const cropMinY = document.getElementById('crop-miny');
    const cropMaxY = document.getElementById('crop-maxy');
    const hideSpaces = document.getElementById('toggle-hide-spaces');
    const cropSelectedBtn = document.getElementById('btn-crop-selected');
    const resetCropBtn = document.getElementById('btn-reset-crop');

    if (cropEnabled) {
      cropEnabled.addEventListener('change', () => {
        this.scene.setCropConfig({ enabled: cropEnabled.checked });
        this.renderAllLists();
      });
    }

    if (cropRadius) {
      cropRadius.addEventListener('input', () => {
        const v = Number(cropRadius.value);
        const lbl = document.getElementById('crop-radius-val');
        if (lbl) lbl.textContent = `${v.toFixed(0)} m`;
        this.scene.setCropConfig({ radius: v, enabled: true });
        if (cropEnabled) cropEnabled.checked = true;
      });
    }

    if (cropMinY) {
      cropMinY.addEventListener('input', () => {
        const v = Number(cropMinY.value);
        const lbl = document.getElementById('crop-miny-val');
        if (lbl) lbl.textContent = `${v.toFixed(1)} m`;
        this.scene.setCropConfig({ minY: v, enabled: true });
        if (cropEnabled) cropEnabled.checked = true;
      });
    }

    if (cropMaxY) {
      cropMaxY.addEventListener('input', () => {
        const v = Number(cropMaxY.value);
        const lbl = document.getElementById('crop-maxy-val');
        if (lbl) lbl.textContent = `${v.toFixed(1)} m`;
        this.scene.setCropConfig({ maxY: v, enabled: true });
        if (cropEnabled) cropEnabled.checked = true;
      });
    }

    if (hideSpaces) {
      hideSpaces.checked = this.scene.visibility.hideSpaces;
      hideSpaces.addEventListener('change', () => {
        this.scene.visibility.hideSpaces = hideSpaces.checked;
        this.scene.applyVisibility();
        this.renderAllLists();
      });
    }

    if (cropSelectedBtn) {
      cropSelectedBtn.addEventListener('click', () => {
        if (!this.scene.setCropCenterFromSelected()) {
          this.toast('Select a building element first to center the crop box on it.');
          return;
        }
        this.syncCropUiFromState();
        this.toast('3D context crop centered on selected element.');
      });
    }

    if (resetCropBtn) {
      resetCropBtn.addEventListener('click', () => {
        const c = this.scene.visibility.cropConfig;
        this.scene.setCropConfig({
          enabled: false,
          radius: c.maxRadius ? Math.min(c.maxRadius, Math.max(25, c.maxRadius * 0.45)) : 36,
          maxY: c.maxBoundY || 50,
        });
        this.syncCropUiFromState();
        this.toast('3D crop disabled.');
      });
    }
  }

  bindInspectorControls() {
    const getSelected = () => this.selectedElement;
    const markDirty = (el) => {
      el.dirty = true;
      el.imaInteraction.LastModified = new Date().toISOString();
      this.refreshLiveInteractionMetrics();
      const dot = document.getElementById('insp-dirty-dot');
      if (dot) dot.classList.remove('hidden');
    };

    const voiceEl = document.getElementById('insp-voice-id');
    const trigEl = document.getElementById('insp-trigger-mode');
    const scaleEl = document.getElementById('insp-scale-level');
    const pitchEl = document.getElementById('insp-pitch-offset');
    const gainEl = document.getElementById('insp-gain');
    const filterEl = document.getElementById('insp-filter');
    const maxDistEl = document.getElementById('insp-max-dist');
    const colorEl = document.getElementById('insp-color');
    const passEl = document.getElementById('insp-pass-through');

    if (voiceEl) {
      voiceEl.addEventListener('change', () => {
        const el = getSelected();
        if (!el) return;
        const vk = voiceEl.value;
        const cfg = VOICE_CONFIG[vk] || VOICE_CONFIG.FOYER_VOID;
        el.imaMusic.VoiceId = vk;
        el.imaMusic.ColorHex = cfg.colorCss;
        el.imaMusic.ScaleLevel = cfg.scaleLevel;
        el.imaMusic.TriggerMode = cfg.triggerMode;
        if (colorEl) colorEl.value = cfg.colorCss;
        if (scaleEl) scaleEl.value = cfg.scaleLevel;
        if (trigEl) trigEl.value = cfg.triggerMode;
        markDirty(el);
        this.scene.refreshElementVoiceMaterial(el.expressID);
        this.renderAllLists();
      });
    }

    if (trigEl) {
      trigEl.addEventListener('change', () => {
        const el = getSelected();
        if (!el) return;
        el.imaMusic.TriggerMode = trigEl.value;
        markDirty(el);
      });
    }

    if (scaleEl) {
      scaleEl.addEventListener('change', () => {
        const el = getSelected();
        if (!el) return;
        el.imaMusic.ScaleLevel = scaleEl.value;
        markDirty(el);
      });
    }

    if (pitchEl) {
      pitchEl.addEventListener('input', () => {
        const el = getSelected();
        if (!el) return;
        const v = parseInt(pitchEl.value, 10) || 0;
        el.imaMusic.PitchOffset = v;
        const lbl = document.getElementById('insp-pitch-val');
        if (lbl) lbl.textContent = `${v > 0 ? '+' : ''}${v} st`;
        markDirty(el);
      });
    }

    if (gainEl) {
      gainEl.addEventListener('input', () => {
        const el = getSelected();
        if (!el) return;
        const v = parseFloat(gainEl.value) || 0;
        el.imaMusic.Gain = v;
        const lbl = document.getElementById('insp-gain-val');
        if (lbl) lbl.textContent = v.toFixed(2);
        markDirty(el);
      });
    }

    if (filterEl) {
      filterEl.addEventListener('input', () => {
        const el = getSelected();
        if (!el) return;
        const v = parseFloat(filterEl.value) || 1;
        el.imaMusic.FilterCutoff = v;
        const lbl = document.getElementById('insp-filter-val');
        if (lbl) lbl.textContent = v.toFixed(2);
        markDirty(el);
      });
    }

    if (maxDistEl) {
      maxDistEl.addEventListener('change', () => {
        const el = getSelected();
        if (!el) return;
        el.imaMusic.MaxDist = Math.max(2, Number(maxDistEl.value) || 45);
        markDirty(el);
      });
    }

    if (colorEl) {
      colorEl.addEventListener('input', () => {
        const el = getSelected();
        if (!el) return;
        el.imaMusic.ColorHex = colorEl.value;
        markDirty(el);
        this.scene.refreshElementVoiceMaterial(el.expressID);
      });
    }

    if (passEl) {
      passEl.addEventListener('change', () => {
        const el = getSelected();
        if (!el) return;
        el.imaMusic.PassThrough = Boolean(passEl.checked);
        markDirty(el);
      });
    }

    // IMA_Acoustics
    const matClassEl = document.getElementById('insp-material-class');
    const zoneEl = document.getElementById('insp-acoustic-zone');
    const absEl = document.getElementById('insp-absorption');
    const decayEl = document.getElementById('insp-reverb-decay');
    const revSendEl = document.getElementById('insp-reverb-send');
    const dlySendEl = document.getElementById('insp-delay-send');

    if (matClassEl) {
      matClassEl.addEventListener('change', () => {
        const el = getSelected();
        if (!el) return;
        el.imaAcoustics.MaterialClass = matClassEl.value;
        markDirty(el);
      });
    }

    if (zoneEl) {
      zoneEl.addEventListener('input', () => {
        const el = getSelected();
        if (!el) return;
        el.imaAcoustics.AcousticZone = zoneEl.value;
        markDirty(el);
      });
    }

    if (absEl) {
      absEl.addEventListener('input', () => {
        const el = getSelected();
        if (!el) return;
        const v = parseFloat(absEl.value) || 0;
        el.imaAcoustics.AbsorptionCoeff = v;
        const lbl = document.getElementById('insp-absorption-val');
        if (lbl) lbl.textContent = v.toFixed(2);
        markDirty(el);
      });
    }

    if (decayEl) {
      decayEl.addEventListener('input', () => {
        const el = getSelected();
        if (!el) return;
        const v = parseFloat(decayEl.value) || 1;
        el.imaAcoustics.ReverbDecay = v;
        const lbl = document.getElementById('insp-reverb-decay-val');
        if (lbl) lbl.textContent = `${v.toFixed(1)} s`;
        markDirty(el);
      });
    }

    if (revSendEl) {
      revSendEl.addEventListener('input', () => {
        const el = getSelected();
        if (!el) return;
        const v = parseFloat(revSendEl.value) || 0;
        el.imaAcoustics.ReverbSend = v;
        const lbl = document.getElementById('insp-reverb-send-val');
        if (lbl) lbl.textContent = v.toFixed(2);
        markDirty(el);
      });
    }

    if (dlySendEl) {
      dlySendEl.addEventListener('input', () => {
        const el = getSelected();
        if (!el) return;
        const v = parseFloat(dlySendEl.value) || 0;
        el.imaAcoustics.DelaySend = v;
        const lbl = document.getElementById('insp-delay-send-val');
        if (lbl) lbl.textContent = v.toFixed(2);
        markDirty(el);
      });
    }

    // Pattern apply
    const patInput = document.getElementById('insp-seq-pattern');
    const patApplyBtn = document.getElementById('btn-apply-pattern');
    if (patApplyBtn && patInput) {
      patApplyBtn.addEventListener('click', () => {
        const el = getSelected();
        if (!el) return;
        const cleaned = patInput.value.replace(/[^01]/g, '0').padEnd(16, '0').slice(0, 16);
        patInput.value = cleaned;
        el.imaInteraction.SequencerPattern = cleaned;
        markDirty(el);
        const vk = el.imaMusic.VoiceId;
        if (vk && vk !== 'CONTEXT_MASS') {
          this.audio.init();
          this.audio.startSequencerLoop();
          this.audio.applyPatternString(vk, cleaned, el, el.center);
          if (this.callbacks.onSequencerPatternSynced) {
            this.callbacks.onSequencerPatternSynced(vk);
          }
          this.toast(`Synced 16-step pattern to ${VOICE_CONFIG[vk]?.shortName || vk}`);
        }
      });
    }

    // Quick element action buttons
    const copyGuidBtn = document.getElementById('btn-copy-guid');
    if (copyGuidBtn) {
      copyGuidBtn.addEventListener('click', () => {
        const el = getSelected();
        if (!el) return;
        navigator.clipboard?.writeText(el.globalId || '').catch(() => {});
        this.toast(`Copied GlobalId: ${el.globalId}`);
      });
    }

    const audBtn = document.getElementById('btn-el-audition');
    if (audBtn) {
      audBtn.addEventListener('click', () => {
        const el = getSelected();
        if (el && this.callbacks.onAuditionElement) this.callbacks.onAuditionElement(el);
      });
    }

    const hideBtn = document.getElementById('btn-el-hide');
    if (hideBtn) {
      hideBtn.addEventListener('click', () => {
        const el = getSelected();
        if (!el) return;
        this.scene.hideElement(el.expressID);
        this.renderAllLists();
        this.refreshDirtyCount();
        this.toast(`Hidden "${el.name}"`);
      });
    }

    const isoBtn = document.getElementById('btn-el-isolate');
    if (isoBtn) {
      isoBtn.addEventListener('click', () => {
        const el = getSelected();
        if (!el) return;
        this.scene.isolateElement(el.expressID);
        this.toast(`Isolated "${el.name}" (Alt+H to restore all)`);
      });
    }

    const focusBtn = document.getElementById('btn-el-focus');
    if (focusBtn) {
      focusBtn.addEventListener('click', () => {
        const el = getSelected();
        if (el) this.scene.focusElement(el.expressID);
      });
    }

    // Batch actions
    const batchLayerBtn = document.getElementById('btn-batch-layer');
    const batchTypeBtn = document.getElementById('btn-batch-type');

    if (batchLayerBtn) {
      batchLayerBtn.addEventListener('click', () => {
        const src = getSelected();
        if (!src || !this.scene.modelMeta) return;
        let count = 0;
        for (const el of this.scene.modelMeta.elementsMap.values()) {
          if (el.layer === src.layer) {
            Object.assign(el.imaMusic, { ...src.imaMusic });
            Object.assign(el.imaAcoustics, { ...src.imaAcoustics });
            el.dirty = true;
            this.scene.refreshElementVoiceMaterial(el.expressID);
            count++;
          }
        }
        this.refreshDirtyCount();
        this.renderAllLists();
        this.toast(`Applied Voice & Acoustics to ${count} elements on layer "${src.layer}".`);
      });
    }

    if (batchTypeBtn) {
      batchTypeBtn.addEventListener('click', () => {
        const src = getSelected();
        if (!src || !this.scene.modelMeta) return;
        let count = 0;
        for (const el of this.scene.modelMeta.elementsMap.values()) {
          if (el.ifcType === src.ifcType) {
            Object.assign(el.imaMusic, { ...src.imaMusic });
            Object.assign(el.imaAcoustics, { ...src.imaAcoustics });
            el.dirty = true;
            this.scene.refreshElementVoiceMaterial(el.expressID);
            count++;
          }
        }
        this.refreshDirtyCount();
        this.renderAllLists();
        this.toast(`Applied Voice & Acoustics to ${count} "${src.ifcType}" elements.`);
      });
    }

    const expIfcBtn = document.getElementById('btn-export-ifc');
    const expJsonBtn = document.getElementById('btn-export-json');
    if (expIfcBtn) {
      expIfcBtn.addEventListener('click', () => {
        if (this.callbacks.onRequestExportIfc) this.callbacks.onRequestExportIfc();
      });
    }
    if (expJsonBtn) {
      expJsonBtn.addEventListener('click', () => {
        if (this.callbacks.onRequestExportJson) this.callbacks.onRequestExportJson();
      });
    }
  }

  onModelLoaded(modelMeta) {
    const nameEl = document.getElementById('model-name');
    const schemaEl = document.getElementById('model-schema');
    const saveBtn = document.getElementById('btn-save-ifc');

    if (nameEl) nameEl.textContent = modelMeta.buildingName || modelMeta.fileName;
    if (schemaEl) schemaEl.textContent = modelMeta.schema || 'IFC4';
    if (saveBtn) saveBtn.disabled = false;

    const statsEl = document.getElementById('model-summary-stats');
    if (statsEl) {
      statsEl.innerHTML = `
        <div class="stat-card"><span class="meta-lbl">Elements</span><span class="stat-num">${modelMeta.elementsMap.size}</span></div>
        <div class="stat-card"><span class="meta-lbl">CAD Layers</span><span class="stat-num">${modelMeta.layers.length}</span></div>
        <div class="stat-card"><span class="meta-lbl">Storeys</span><span class="stat-num">${modelMeta.storeys.length}</span></div>
        <div class="stat-card"><span class="meta-lbl">IfcSpaces</span><span class="stat-num">${modelMeta.spacesList.length}</span></div>
      `;
    }

    this.selectedElement = null;
    document.getElementById('inspector-empty')?.classList.remove('hidden');
    document.getElementById('inspector-content')?.classList.add('hidden');

    this.syncCropUiFromState();
    this.renderAllLists();
    this.refreshDirtyCount();
  }

  syncCropUiFromState() {
    const c = this.scene.visibility.cropConfig;
    const cropEnabled = document.getElementById('crop-enabled');
    const cropRadius = document.getElementById('crop-radius');
    const cropRadiusVal = document.getElementById('crop-radius-val');
    const cropMinY = document.getElementById('crop-miny');
    const cropMinYVal = document.getElementById('crop-miny-val');
    const cropMaxY = document.getElementById('crop-maxy');
    const cropMaxYVal = document.getElementById('crop-maxy-val');
    const hideSpaces = document.getElementById('toggle-hide-spaces');

    if (cropEnabled) cropEnabled.checked = Boolean(c.enabled);
    if (cropRadius) {
      cropRadius.min = String(c.minRadius || 5);
      cropRadius.max = String(Math.ceil(c.maxRadius || 200));
      cropRadius.value = String(Math.round(c.radius || 36));
    }
    if (cropRadiusVal) cropRadiusVal.textContent = `${Math.round(c.radius || 36)} m`;

    if (cropMinY) {
      cropMinY.min = String(Math.floor(c.minBoundY ?? -40));
      cropMinY.max = String(Math.ceil(c.maxBoundY ?? 60));
      cropMinY.value = String(Number(c.minY ?? -20).toFixed(1));
    }
    if (cropMinYVal) cropMinYVal.textContent = `${Number(c.minY ?? -20).toFixed(1)} m`;

    if (cropMaxY) {
      cropMaxY.min = String(Math.floor(c.minBoundY ?? -40));
      cropMaxY.max = String(Math.ceil(c.maxBoundY ?? 60));
      cropMaxY.value = String(Number(c.maxY ?? 40).toFixed(1));
    }
    if (cropMaxYVal) cropMaxYVal.textContent = `${Number(c.maxY ?? 40).toFixed(1)} m`;
    if (hideSpaces) hideSpaces.checked = Boolean(this.scene.visibility.hideSpaces);
  }

  updateCounts(visibleCount, totalCount) {
    const el = document.getElementById('model-count');
    if (el) el.textContent = `${visibleCount} / ${totalCount} visible`;
    this.refreshDirtyCount();
  }

  refreshDirtyCount() {
    const meta = this.scene.modelMeta;
    let dirty = 0;
    if (meta) {
      for (const el of meta.elementsMap.values()) {
        if (el.dirty || el.hasStoredImaPsets) dirty++;
      }
    }
    const badge = document.getElementById('dirty-badge');
    if (badge) {
      let modifiedOnly = 0;
      if (meta) {
        for (const el of meta.elementsMap.values()) {
          if (el.dirty) modifiedOnly++;
        }
      }
      badge.textContent = String(modifiedOnly);
      badge.classList.toggle('hidden', modifiedOnly === 0);
    }
    return dirty;
  }

  renderAllLists() {
    if (!this.scene.modelMeta) return;
    this.renderLayersList();
    this.renderCategoriesList();
    this.renderTreeList();
  }

  renderLayersList() {
    const list = document.getElementById('layers-list');
    const meta = this.scene.modelMeta;
    if (!list || !meta) return;

    list.innerHTML = '';
    const q = this.searchQuery;
    const layers = meta.layers.filter((l) => !q || l.name.toLowerCase().includes(q));

    if (layers.length === 0) {
      list.innerHTML = '<div class="empty-note">No matching CAD layers.</div>';
      return;
    }

    layers.forEach((layerObj) => {
      const isHidden = this.scene.visibility.hiddenLayers.has(layerObj.name);
      const isContextLike = /(context|site|city|urban|surround|umgebung|terrain|tree|veg)/i.test(layerObj.name);

      const row = document.createElement('div');
      row.className = `filter-row${isHidden ? ' is-hidden-row' : ''}`;

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !isHidden;
      cb.title = `Show / Hide layer "${layerObj.name}"`;
      cb.addEventListener('change', () => {
        this.scene.toggleLayer(layerObj.name, cb.checked);
        this.renderAllLists();
        this.refreshDirtyCount();
      });

      const main = document.createElement('div');
      main.className = 'filter-row-main';
      main.innerHTML = `
        <span class="filter-row-name" title="${layerObj.name}">${layerObj.name}</span>
        ${isContextLike ? '<span class="context-tag">CTX</span>' : ''}
        <span class="filter-row-count">${layerObj.count}</span>
      `;
      main.addEventListener('click', () => {
        cb.checked = !cb.checked;
        this.scene.toggleLayer(layerObj.name, cb.checked);
        this.renderAllLists();
        this.refreshDirtyCount();
      });

      const iso = document.createElement('button');
      iso.type = 'button';
      iso.className = 'row-iso-btn';
      iso.textContent = 'Iso';
      iso.title = `Isolate layer "${layerObj.name}"`;
      iso.addEventListener('click', () => {
        this.scene.isolateLayer(layerObj.name);
        this.renderAllLists();
        this.toast(`Isolated layer "${layerObj.name}"`);
      });

      row.appendChild(cb);
      row.appendChild(main);
      row.appendChild(iso);
      list.appendChild(row);
    });
  }

  renderCategoriesList() {
    const list = document.getElementById('categories-list');
    const meta = this.scene.modelMeta;
    if (!list || !meta) return;

    list.innerHTML = '';
    const q = this.searchQuery;
    const cats = meta.categories.filter((c) => !q || c.name.toLowerCase().includes(q));

    if (cats.length === 0) {
      list.innerHTML = '<div class="empty-note">No matching IFC classes.</div>';
      return;
    }

    cats.forEach((cat) => {
      const isHidden =
        this.scene.visibility.hiddenCategories.has(cat.name) ||
        (cat.name === 'IFCSPACE' && this.scene.visibility.hideSpaces);

      const row = document.createElement('div');
      row.className = `filter-row${isHidden ? ' is-hidden-row' : ''}`;

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !isHidden;
      cb.addEventListener('change', () => {
        this.scene.toggleCategory(cat.name, cb.checked);
        this.syncCropUiFromState();
        this.renderAllLists();
      });

      const main = document.createElement('div');
      main.className = 'filter-row-main';
      main.innerHTML = `
        <span class="filter-row-name">${cat.name}</span>
        <span class="filter-row-count">${cat.count}</span>
      `;
      main.addEventListener('click', () => {
        cb.checked = !cb.checked;
        this.scene.toggleCategory(cat.name, cb.checked);
        this.syncCropUiFromState();
        this.renderAllLists();
      });

      row.appendChild(cb);
      row.appendChild(main);
      list.appendChild(row);
    });
  }

  renderTreeList() {
    const list = document.getElementById('tree-list');
    const meta = this.scene.modelMeta;
    if (!list || !meta) return;

    list.innerHTML = '';
    const q = this.searchQuery;

    // Group elements by storey
    const groups = new Map();
    meta.storeys.forEach((st) => {
      groups.set(st.id, { storeyId: st.id, title: st.name, items: [] });
    });
    const unassignedKey = '__UNASSIGNED__';
    groups.set(unassignedKey, { storeyId: null, title: 'Site / Unassigned', items: [] });

    for (const el of meta.elementsMap.values()) {
      if (q) {
        const hay = `${el.name} ${el.ifcType} ${el.layer} ${el.materialName}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      const key = el.storeyId !== null && groups.has(el.storeyId) ? el.storeyId : unassignedKey;
      groups.get(key).items.push(el);
    }

    let renderedAny = false;
    for (const [key, grp] of groups.entries()) {
      if (grp.items.length === 0) continue;
      renderedAny = true;

      const wrap = document.createElement('div');
      wrap.className = 'storey-group';

      const head = document.createElement('div');
      head.className = 'storey-group-head';

      if (grp.storeyId !== null) {
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = !this.scene.visibility.hiddenStoreys.has(grp.storeyId);
        cb.title = `Show / Hide storey "${grp.title}"`;
        cb.addEventListener('change', () => {
          this.scene.toggleStorey(grp.storeyId, cb.checked);
          this.renderAllLists();
        });
        head.appendChild(cb);
      }

      const title = document.createElement('span');
      title.className = 'storey-group-title';
      title.textContent = grp.title;

      const countSpan = document.createElement('span');
      countSpan.className = 'filter-row-count';
      countSpan.textContent = String(grp.items.length);

      head.appendChild(title);
      head.appendChild(countSpan);
      wrap.appendChild(head);

      const children = document.createElement('div');
      children.className = 'storey-children';

      const limit = q ? grp.items.length : this.expandedTreeCount.get(key) || 140;
      const visibleSlice = grp.items.slice(0, limit);

      visibleSlice.forEach((el) => {
        const isVis = this.scene.isElementVisible(el);
        const row = document.createElement('div');
        row.className = `tree-el-row${!isVis ? ' is-hidden-row' : ''}${
          this.scene.selectedElementId === el.expressID ? ' selected' : ''
        }`;

        const eye = document.createElement('input');
        eye.type = 'checkbox';
        eye.checked = !this.scene.visibility.hiddenElements.has(el.expressID) && isVis;
        eye.addEventListener('click', (e) => e.stopPropagation());
        eye.addEventListener('change', () => {
          this.scene.setElementHidden(el.expressID, !eye.checked);
          this.renderAllLists();
          this.refreshDirtyCount();
        });

        const dot = document.createElement('span');
        dot.className = 'tree-el-dot';
        dot.style.background = el.imaMusic.ColorHex || '#e5c378';

        const lbl = document.createElement('span');
        lbl.className = 'tree-el-label';
        lbl.textContent = el.name;
        lbl.title = `${el.name} (${el.ifcType})`;

        const typeTag = document.createElement('span');
        typeTag.className = 'tree-el-type';
        typeTag.textContent = el.ifcType.replace(/^IFC/, '');

        row.appendChild(eye);
        row.appendChild(dot);
        row.appendChild(lbl);
        row.appendChild(typeTag);

        row.addEventListener('click', () => {
          this.scene.selectElement(el.expressID, null, true);
          this.scene.focusElement(el.expressID);
        });

        children.appendChild(row);
      });

      if (grp.items.length > visibleSlice.length) {
        const moreBtn = document.createElement('button');
        moreBtn.type = 'button';
        moreBtn.className = 'mini-btn';
        moreBtn.textContent = `Show more (${grp.items.length - visibleSlice.length} remaining)`;
        moreBtn.addEventListener('click', () => {
          this.expandedTreeCount.set(key, limit + 250);
          this.renderTreeList();
        });
        children.appendChild(moreBtn);
      }

      wrap.appendChild(children);
      list.appendChild(wrap);
    }

    if (!renderedAny) {
      list.innerHTML = '<div class="empty-note">No elements match filter.</div>';
    }
  }

  selectElement(el) {
    this.selectedElement = el || null;
    const emptyEl = document.getElementById('inspector-empty');
    const contentEl = document.getElementById('inspector-content');

    if (!el) {
      emptyEl?.classList.remove('hidden');
      contentEl?.classList.add('hidden');
      return;
    }

    emptyEl?.classList.add('hidden');
    contentEl?.classList.remove('hidden');

    const setText = (id, txt) => {
      const node = document.getElementById(id);
      if (node) node.textContent = txt;
    };
    const setVal = (id, val) => {
      const node = document.getElementById(id);
      if (node) node.value = String(val);
    };

    setText('insp-name', el.name || `Element #${el.expressID}`);
    setText('insp-type', el.ifcType || 'IFCELEMENT');
    setText('insp-layer', el.layer || 'Unassigned');
    setText('insp-storey', el.storeyName || 'Site / Default');
    setText('insp-material', el.materialName || 'Default');
    setText(
      'insp-dims',
      el.dimensions
        ? `${el.dimensions[0].toFixed(1)} × ${el.dimensions[1].toFixed(1)} × ${el.dimensions[2].toFixed(1)} m`
        : '—'
    );
    setText('insp-guid', el.globalId || '—');

    document.getElementById('insp-dirty-dot')?.classList.toggle('hidden', !el.dirty);

    // IMA_Music
    setVal('insp-voice-id', el.imaMusic.VoiceId || 'FOYER_VOID');
    setVal('insp-trigger-mode', el.imaMusic.TriggerMode || 'Gaze');
    setVal('insp-scale-level', el.imaMusic.ScaleLevel || 'Meso');
    setVal('insp-pitch-offset', el.imaMusic.PitchOffset ?? 0);
    const pVal = Number(el.imaMusic.PitchOffset || 0);
    setText('insp-pitch-val', `${pVal > 0 ? '+' : ''}${pVal} st`);

    setVal('insp-gain', el.imaMusic.Gain ?? 1.0);
    setText('insp-gain-val', Number(el.imaMusic.Gain ?? 1.0).toFixed(2));

    setVal('insp-filter', el.imaMusic.FilterCutoff ?? 1.0);
    setText('insp-filter-val', Number(el.imaMusic.FilterCutoff ?? 1.0).toFixed(2));

    setVal('insp-max-dist', Math.round(el.imaMusic.MaxDist ?? 48));
    setVal('insp-color', el.imaMusic.ColorHex || '#e5c378');
    const passEl = document.getElementById('insp-pass-through');
    if (passEl) passEl.checked = Boolean(el.imaMusic.PassThrough);

    // IMA_Acoustics
    setVal('insp-material-class', el.imaAcoustics.MaterialClass || 'Generic');
    setVal('insp-acoustic-zone', el.imaAcoustics.AcousticZone || el.storeyName || '');
    setVal('insp-absorption', el.imaAcoustics.AbsorptionCoeff ?? 0.1);
    setText('insp-absorption-val', Number(el.imaAcoustics.AbsorptionCoeff ?? 0.1).toFixed(2));
    setVal('insp-reverb-decay', el.imaAcoustics.ReverbDecay ?? 2.4);
    setText('insp-reverb-decay-val', `${Number(el.imaAcoustics.ReverbDecay ?? 2.4).toFixed(1)} s`);
    setVal('insp-reverb-send', el.imaAcoustics.ReverbSend ?? 0.4);
    setText('insp-reverb-send-val', Number(el.imaAcoustics.ReverbSend ?? 0.4).toFixed(2));
    setVal('insp-delay-send', el.imaAcoustics.DelaySend ?? 0.2);
    setText('insp-delay-send-val', Number(el.imaAcoustics.DelaySend ?? 0.2).toFixed(2));

    // IMA_Interaction
    setVal('insp-seq-pattern', el.imaInteraction.SequencerPattern || '0000000000000000');
    this.refreshLiveInteractionMetrics();

    // Native Psets
    const nativeEl = document.getElementById('insp-native-psets');
    if (nativeEl) {
      nativeEl.innerHTML = '';
      const entries = Object.entries(el.nativePsets || {});
      if (entries.length === 0) {
        nativeEl.innerHTML = '<div class="empty-note">No additional native PropertySets attached.</div>';
      } else {
        entries.forEach(([psetName, props]) => {
          const card = document.createElement('div');
          card.className = 'native-pset-card';
          const title = document.createElement('div');
          title.className = 'native-pset-title';
          title.textContent = psetName;
          card.appendChild(title);

          Object.entries(props || {}).forEach(([k, v]) => {
            const r = document.createElement('div');
            r.className = 'native-prop-row';
            r.innerHTML = `<span class="native-prop-key">${k}</span><span class="native-prop-val">${String(v)}</span>`;
            card.appendChild(r);
          });
          nativeEl.appendChild(card);
        });
      }
    }

    // Highlight in Tree tab if visible
    this.renderTreeList();
  }

  refreshLiveInteractionMetrics() {
    const el = this.selectedElement;
    if (el) {
      const g = document.getElementById('insp-gaze-seconds');
      const t = document.getElementById('insp-trigger-count');
      const m = document.getElementById('insp-last-modified');
      if (g) g.textContent = `${Number(el.imaInteraction.GazeSeconds || 0).toFixed(1)} s`;
      if (t) t.textContent = String(el.imaInteraction.TriggerCount || 0);
      if (m) m.textContent = el.imaInteraction.LastModified || '—';
      document.getElementById('insp-dirty-dot')?.classList.toggle('hidden', !el.dirty);
    }
    this.refreshDirtyCount();
  }
}
