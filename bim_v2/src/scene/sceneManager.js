import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { VOICE_CONFIG, WALKABLE_IFC_TYPES } from '../ifc/ifcSchema.js';

const MAX_RIPPLES = 10;
const MAX_LIDAR_POINTS = 125000;

export class BimSceneManager {
  constructor(containerEl, callbacks = {}) {
    this.container = containerEl;
    this.callbacks = callbacks; // { onSelectElement, onHoverElement, onVisibilityChanged, onNavModeChanged, onPointerLockChanged }

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050609);
    this.scene.fog = new THREE.FogExp2(0x050609, 0.0045);

    this.camera = new THREE.PerspectiveCamera(
      60,
      Math.max(1, containerEl.clientWidth) / Math.max(1, containerEl.clientHeight),
      0.1,
      500
    );
    this.camera.rotation.order = 'YXZ';

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(containerEl.clientWidth, containerEl.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.container.appendChild(this.renderer.domElement);

    // Studio & Atmospheric Lighting
    this.ambientLight = new THREE.AmbientLight(0xe4ecff, 0.72);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xdce8ff, 0x262933, 0.55);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4e0, 1.05);
    this.sunLight.position.set(60, 95, 45);
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0x8ab4f8, 0.42);
    this.fillLight.position.set(-55, 40, -40);
    this.scene.add(this.fillLight);

    this.foyerLight = new THREE.PointLight(0xe5c378, 0.85, 65);
    this.foyerLight.position.set(0, 5, 0);
    this.scene.add(this.foyerLight);

    this.gridHelper = new THREE.GridHelper(160, 40, 0x2c3444, 0x171b24);
    this.gridHelper.position.y = -0.02;
    this.gridHelper.material.transparent = true;
    this.gridHelper.material.opacity = 0.45;
    this.scene.add(this.gridHelper);

    // OrbitControls
    this.orbitControls = new OrbitControls(this.camera, this.renderer.domElement);
    this.orbitControls.enableDamping = true;
    this.orbitControls.dampingFactor = 0.08;
    this.orbitControls.maxDistance = 320;
    this.orbitControls.minDistance = 0.8;

    // Model state
    this.modelRoot = new THREE.Group();
    this.scene.add(this.modelRoot);

    this.modelMeta = null;
    this.elementGroups = new Map(); // expressID -> { group, shadedMeshes, occluderMeshes, edgeLines, baseMats, voiceMats }
    this.pickableMeshes = [];
    this.walkableMeshes = [];
    this.colliderMeshes = [];

    this.visualStyle = 'HYBRID'; // 'ARCHITECTURAL' | 'HYBRID' | 'LIDAR'
    this.navMode = 'ORBIT'; // 'ORBIT' | 'WALK' | 'FLY'

    this.selectedElementId = null;
    this.hoveredElementId = null;

    // Selection highlight box helper
    this.selectionBoxHelper = null;

    // LiDAR Point Cloud + Wave Ripples
    this.lidarPoints = null;
    this.lidarRebuildTimer = null;
    this.rippleCenters = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector3(0, -999, 0));
    this.rippleRadii = new Float32Array(MAX_RIPPLES).fill(-1.0);
    this.rippleColors = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector3(0.3, 0.65, 1.0));
    this.activeRipples = [];

    // Full Visibility & Context Filtering State
    this.visibility = {
      hiddenElements: new Set(),
      hiddenLayers: new Set(),
      hiddenCategories: new Set(),
      hiddenStoreys: new Set(),
      isolatedElements: null,
      hideSpaces: true,
      cropConfig: {
        enabled: false,
        centerX: 0,
        centerZ: 0,
        radius: 36,
        minY: -20,
        maxY: 40,
        minRadius: 5,
        maxRadius: 150,
        maxBoundY: 50,
      },
    };

    // Walk / Fly controls state
    this.eyeHeight = 1.72;
    this.playerFootPos = new THREE.Vector3(0, 0, 0);
    this.cameraYaw = 0;
    this.cameraPitch = 0;
    this.moveKeys = { w: false, a: false, s: false, d: false, up: false, down: false };
    this.isPointerLocked = false;
    this.isRightDragging = false;
    this.lastMousePos = { x: 0, y: 0 };
    this.mouseNDC = new THREE.Vector2(0, 0);
    this.pointerDownPos = { x: 0, y: 0, time: 0 };

    this.raycaster = new THREE.Raycaster();
    this.downRaycaster = new THREE.Raycaster();
    this.horzRaycaster = new THREE.Raycaster();
    this.tempVec = new THREE.Vector3();

    this.darkOccluderMat = new THREE.MeshBasicMaterial({
      color: 0x050609,
      transparent: false,
      depthWrite: true,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 2,
    });

    this.bindEvents();
  }

  bindEvents() {
    this._onResize = () => {
      if (!this.container) return;
      const w = Math.max(1, this.container.clientWidth);
      const h = Math.max(1, this.container.clientHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', this._onResize);

    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY, time: performance.now() };
      if (e.button === 2 && this.navMode !== 'ORBIT') {
        this.isRightDragging = true;
        this.lastMousePos = { x: e.clientX, y: e.clientY };
      }
    });

    dom.addEventListener('contextmenu', (e) => {
      if (this.navMode !== 'ORBIT') e.preventDefault();
    });

    window.addEventListener('pointermove', (e) => {
      const rect = dom.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        this.mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      }

      if (this.isPointerLocked && this.navMode !== 'ORBIT') {
        this.cameraYaw -= e.movementX * 0.0022;
        this.cameraPitch = Math.max(-1.42, Math.min(1.42, this.cameraPitch - e.movementY * 0.0022));
      } else if (this.isRightDragging && this.navMode !== 'ORBIT') {
        const dx = e.clientX - this.lastMousePos.x;
        const dy = e.clientY - this.lastMousePos.y;
        this.lastMousePos = { x: e.clientX, y: e.clientY };
        this.cameraYaw -= dx * 0.0035;
        this.cameraPitch = Math.max(-1.42, Math.min(1.42, this.cameraPitch - dy * 0.0035));
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (e.button === 2) this.isRightDragging = false;
      if (e.target !== dom) return;
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist < 5 && e.button === 0) {
        this.handleCanvasClick(e);
      }
    });

    dom.addEventListener('dblclick', (e) => {
      if (this.navMode === 'ORBIT') {
        const hit = this.pickAtNDC(this.mouseNDC);
        if (hit) {
          this.focusElement(hit.element.expressID);
        }
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.isPointerLocked = document.pointerLockElement === dom;
      if (this.callbacks.onPointerLockChanged) {
        this.callbacks.onPointerLockChanged(this.isPointerLocked);
      }
    });
  }

  handleCanvasClick() {
    if (this.navMode !== 'ORBIT' && !this.isPointerLocked) {
      // Allow clicking elements while cursor is free, OR request pointer lock when clicking empty sky
      const hit = this.pickAtNDC(this.mouseNDC);
      if (hit) {
        this.selectElement(hit.element.expressID, hit.point, true);
      } else {
        this.requestPointerLock();
      }
      return;
    }

    const aim = this.isPointerLocked ? new THREE.Vector2(0, 0) : this.mouseNDC;
    const hit = this.pickAtNDC(aim);
    if (hit) {
      this.selectElement(hit.element.expressID, hit.point, true);
    } else if (this.navMode === 'ORBIT') {
      this.selectElement(null, null, false);
    }
  }

  requestPointerLock() {
    if (this.navMode === 'ORBIT') return;
    try {
      const p = this.renderer.domElement.requestPointerLock();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {
      // ignore
    }
  }

  exitPointerLock() {
    if (document.pointerLockElement === this.renderer.domElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
  }

  applySoundpackAtmosphere(pack) {
    if (!pack) return;
    this.scene.background.setHex(pack.bgHex);
    if (this.scene.fog) this.scene.fog.color.setHex(pack.fogHex);
    this.darkOccluderMat.color.setHex(pack.bgHex);
    this.foyerLight.color.setHex(pack.foyerLightHex);
    this.fillLight.color.setHex(pack.fillLightHex);
  }

  spawnRipple(pointVec3, hexColor) {
    if (!pointVec3) return;
    const col = new THREE.Color(hexColor || 0xe5c378);
    this.activeRipples.push({
      center: pointVec3.clone(),
      radius: 0.12,
      color: new THREE.Vector3(col.r, col.g, col.b),
    });
    if (this.activeRipples.length > MAX_RIPPLES) this.activeRipples.shift();
  }

  clearModel() {
    if (this.selectionBoxHelper) {
      this.scene.remove(this.selectionBoxHelper);
      this.selectionBoxHelper.geometry?.dispose();
      this.selectionBoxHelper.material?.dispose();
      this.selectionBoxHelper = null;
    }
    if (this.lidarPoints) {
      this.scene.remove(this.lidarPoints);
      this.lidarPoints.geometry?.dispose();
      this.lidarPoints.material?.dispose();
      this.lidarPoints = null;
    }

    for (const entry of this.elementGroups.values()) {
      entry.disposables.forEach((d) => d.dispose?.());
      this.modelRoot.remove(entry.group);
    }
    this.elementGroups.clear();
    this.pickableMeshes = [];
    this.walkableMeshes = [];
    this.colliderMeshes = [];
    this.selectedElementId = null;
    this.hoveredElementId = null;
    this.modelMeta = null;
  }

  loadModel(modelMeta) {
    this.clearModel();
    this.modelMeta = modelMeta;

    // Reset visibility state and honor any IMA_Music.Hidden flags saved in the IFC
    this.visibility.hiddenElements.clear();
    this.visibility.hiddenLayers.clear();
    this.visibility.hiddenCategories.clear();
    this.visibility.hiddenStoreys.clear();
    this.visibility.isolatedElements = null;
    this.visibility.hideSpaces = true;

    const fb = modelMeta.focusBounds;
    const fullB = modelMeta.fullBounds;
    const focusCenterX = (fb.min[0] + fb.max[0]) * 0.5 || 0;
    const focusCenterZ = (fb.min[2] + fb.max[2]) * 0.5 || 0;
    const focusSpanX = Math.max(10, fb.max[0] - fb.min[0]);
    const focusSpanZ = Math.max(10, fb.max[2] - fb.min[2]);
    const fullSpan = Math.max(
      focusSpanX,
      focusSpanZ,
      (fullB.max[0] - fullB.min[0]) || 20,
      (fullB.max[2] - fullB.min[2]) || 20
    );

    const defaultRadius = Math.max(12, Math.round(Math.max(focusSpanX, focusSpanZ) * 0.72));
    const minY = Number.isFinite(fullB.min[1]) ? Math.floor(fullB.min[1] - 2) : -20;
    const maxY = Number.isFinite(fullB.max[1]) ? Math.ceil(fullB.max[1] + 5) : 40;

    this.visibility.cropConfig = {
      enabled: false,
      centerX: focusCenterX,
      centerZ: focusCenterZ,
      radius: defaultRadius,
      minY,
      maxY,
      minRadius: 5,
      maxRadius: Math.max(60, Math.ceil(fullSpan * 0.75)),
      minBoundY: minY - 5,
      maxBoundY: maxY,
    };

    // Build Three.js meshes per IFC element
    for (const el of modelMeta.elementsMap.values()) {
      if (el.imaMusic.Hidden) {
        this.visibility.hiddenElements.add(el.expressID);
      }

      const group = new THREE.Group();
      group.userData = { expressID: el.expressID };

      const shadedMeshes = [];
      const occluderMeshes = [];
      const edgeLines = [];
      const disposables = [];

      const voiceCfg = VOICE_CONFIG[el.imaMusic.VoiceId] || VOICE_CONFIG.FOYER_VOID;
      const voiceColor = new THREE.Color(el.imaMusic.ColorHex || voiceCfg.colorHex);

      for (const sm of el.subMeshes) {
        const geom = new THREE.BufferGeometry();
        geom.setAttribute('position', new THREE.BufferAttribute(sm.positions, 3));
        geom.setAttribute('normal', new THREE.BufferAttribute(sm.normals, 3));
        geom.setIndex(new THREE.BufferAttribute(sm.indices, 1));
        geom.computeBoundingSphere();
        disposables.push(geom);

        const isGlass =
          sm.color.a < 0.96 ||
          el.ifcType === 'IFCCURTAINWALL' ||
          el.ifcType === 'IFCWINDOW' ||
          el.imaMusic.VoiceId === 'ENTRANCE_GLASS';

        const archColor = sm.hasColor
          ? new THREE.Color(sm.color.r, sm.color.g, sm.color.b)
          : new THREE.Color(0xa6b0be);

        const archMat = new THREE.MeshStandardMaterial({
          color: archColor,
          roughness: isGlass ? 0.14 : 0.72,
          metalness: el.ifcType === 'IFCMEMBER' || el.ifcType === 'IFCRAILING' ? 0.55 : 0.08,
          transparent: isGlass || el.isSpace,
          opacity: el.isSpace ? 0.16 : isGlass ? Math.min(0.45, Math.max(0.22, sm.color.a)) : 1.0,
          side: THREE.DoubleSide,
          depthWrite: !(isGlass || el.isSpace),
        });

        const hybridMat = new THREE.MeshStandardMaterial({
          color: el.isContextCandidate ? new THREE.Color(0x465060) : voiceColor,
          roughness: isGlass ? 0.16 : 0.68,
          metalness: el.ifcType === 'IFCMEMBER' || el.ifcType === 'IFCRAILING' ? 0.55 : 0.1,
          transparent: isGlass || el.isSpace,
          opacity: el.isSpace ? 0.18 : isGlass ? 0.28 : el.isContextCandidate ? 0.55 : 0.92,
          emissive: voiceColor,
          emissiveIntensity: el.isContextCandidate ? 0.0 : 0.06,
          side: THREE.DoubleSide,
          depthWrite: !(isGlass || el.isSpace),
        });

        disposables.push(archMat, hybridMat);

        const mesh = new THREE.Mesh(geom, hybridMat);
        mesh.userData = {
          expressID: el.expressID,
          element: el,
          archMat,
          hybridMat,
        };
        group.add(mesh);
        shadedMeshes.push(mesh);

        if (!el.isSpace) {
          this.pickableMeshes.push(mesh);
          if (WALKABLE_IFC_TYPES.has(el.ifcType)) {
            this.walkableMeshes.push(mesh);
          }
          if (!el.imaMusic.PassThrough && !isGlass && el.ifcType !== 'IFCROOF') {
            this.colliderMeshes.push(mesh);
          }
        }

        if (!isGlass && !el.isSpace) {
          const occ = new THREE.Mesh(geom, this.darkOccluderMat);
          occ.visible = false;
          group.add(occ);
          occluderMeshes.push(occ);
        }

        // Crisp crease edges (skip huge curved meshes > 12k tris to stay fast)
        if (sm.indices.length / 3 < 12000) {
          const edgesGeom = new THREE.EdgesGeometry(geom, 24);
          const edgeMat = new THREE.LineBasicMaterial({
            color: 0x181c26,
            transparent: true,
            opacity: 0.42,
          });
          const wire = new THREE.LineSegments(edgesGeom, edgeMat);
          wire.userData = { archColor: 0x181c26, hybridColor: 0x0d1017 };
          group.add(wire);
          edgeLines.push(wire);
          disposables.push(edgesGeom, edgeMat);
        }
      }

      this.modelRoot.add(group);
      this.elementGroups.set(el.expressID, {
        element: el,
        group,
        shadedMeshes,
        occluderMeshes,
        edgeLines,
        disposables,
      });
    }

    this.foyerLight.position.set(focusCenterX, (fb.min[1] + fb.max[1]) * 0.5 + 3.0, focusCenterZ);
    if (Number.isFinite(fullB.min[1])) {
      this.gridHelper.position.y = fullB.min[1] - 0.03;
    }

    this.applyVisualStyle(this.visualStyle);
    this.applyVisibility({ rebuildLidarNow: true });
    this.frameVisibleBuilding();
    this.resetWalkPositionToBuilding();
  }

  refreshElementVoiceMaterial(expressID) {
    const entry = this.elementGroups.get(expressID);
    if (!entry) return;
    const el = entry.element;
    const cfg = VOICE_CONFIG[el.imaMusic.VoiceId] || VOICE_CONFIG.FOYER_VOID;
    const col = new THREE.Color(el.imaMusic.ColorHex || cfg.colorHex);
    for (const m of entry.shadedMeshes) {
      const hMat = m.userData.hybridMat;
      if (hMat) {
        hMat.color.copy(el.isContextCandidate && el.imaMusic.VoiceId === 'CONTEXT_MASS' ? new THREE.Color(0x465060) : col);
        hMat.emissive.copy(col);
      }
    }
    this.scheduleLidarRebuild();
  }

  applyVisualStyle(style) {
    this.visualStyle = style;
    const isLidar = style === 'LIDAR';
    const isHybrid = style === 'HYBRID';
    const isArch = style === 'ARCHITECTURAL';

    for (const entry of this.elementGroups.values()) {
      for (const m of entry.shadedMeshes) {
        m.visible = !isLidar;
        m.material = isArch ? m.userData.archMat : m.userData.hybridMat;
      }
      for (const occ of entry.occluderMeshes) {
        occ.visible = isLidar;
      }
      for (const wire of entry.edgeLines) {
        wire.visible = isArch || isHybrid;
      }
    }

    if (this.lidarPoints) {
      this.lidarPoints.visible = isLidar || isHybrid;
    }
    this.gridHelper.visible = !isLidar;
  }

  isElementVisible(el) {
    const v = this.visibility;
    if (el.isSpace && v.hideSpaces) return false;
    if (v.isolatedElements && !v.isolatedElements.has(el.expressID)) return false;
    if (v.hiddenElements.has(el.expressID)) return false;
    if (v.hiddenLayers.has(el.layer)) return false;
    if (v.hiddenCategories.has(el.ifcType)) return false;
    if (el.storeyId !== null && v.hiddenStoreys.has(el.storeyId)) return false;

    if (v.cropConfig.enabled && Number.isFinite(el.center[0])) {
      const dx = el.center[0] - v.cropConfig.centerX;
      const dz = el.center[2] - v.cropConfig.centerZ;
      const distXZ = Math.hypot(dx, dz);
      const spanXZ = Math.max(el.dimensions[0] || 0, el.dimensions[2] || 0);
      if (distXZ > v.cropConfig.radius || spanXZ > v.cropConfig.radius * 2.75) {
        return false;
      }
      if (el.bbox.min[1] > v.cropConfig.maxY) {
        return false;
      }
      if (v.cropConfig.minY !== undefined && el.bbox.max[1] < v.cropConfig.minY) {
        return false;
      }
    }
    return true;
  }

  applyVisibility({ rebuildLidarNow = false } = {}) {
    if (!this.modelMeta) return { visibleCount: 0, totalCount: 0 };
    let visibleCount = 0;

    for (const [eid, entry] of this.elementGroups.entries()) {
      const vis = this.isElementVisible(entry.element);
      entry.group.visible = vis;
      if (vis) visibleCount++;
      if (!vis && this.selectedElementId === eid) {
        this.updateSelectionHelper(null);
      }
    }

    if (rebuildLidarNow) {
      this.rebuildLidarPointCloud();
    } else {
      this.scheduleLidarRebuild();
    }

    const counts = { visibleCount, totalCount: this.elementGroups.size };
    if (this.callbacks.onVisibilityChanged) {
      this.callbacks.onVisibilityChanged(counts);
    }
    return counts;
  }

  hideElement(expressID) {
    const el = this.modelMeta?.elementsMap.get(expressID);
    if (!el) return;
    this.visibility.hiddenElements.add(expressID);
    el.imaMusic.Hidden = true;
    el.dirty = true;
    this.applyVisibility();
  }

  setElementHidden(expressID, hidden) {
    const el = this.modelMeta?.elementsMap.get(expressID);
    if (!el) return;
    if (hidden) this.visibility.hiddenElements.add(expressID);
    else this.visibility.hiddenElements.delete(expressID);
    el.imaMusic.Hidden = Boolean(hidden);
    el.dirty = true;
    this.applyVisibility();
  }

  toggleLayer(layerName, visible) {
    if (visible) this.visibility.hiddenLayers.delete(layerName);
    else this.visibility.hiddenLayers.add(layerName);
    if (this.modelMeta) {
      for (const el of this.modelMeta.elementsMap.values()) {
        if (el.layer === layerName) {
          el.imaMusic.Hidden = !visible;
          el.dirty = true;
        }
      }
    }
    this.applyVisibility();
  }

  isolateLayer(layerName) {
    if (!this.modelMeta) return;
    this.visibility.hiddenLayers.clear();
    for (const l of this.modelMeta.layers) {
      if (l.name !== layerName) this.visibility.hiddenLayers.add(l.name);
    }
    this.applyVisibility();
  }

  toggleCategory(ifcType, visible) {
    if (ifcType === 'IFCSPACE') {
      this.visibility.hideSpaces = !visible;
    }
    if (visible) this.visibility.hiddenCategories.delete(ifcType);
    else this.visibility.hiddenCategories.add(ifcType);
    this.applyVisibility();
  }

  toggleStorey(storeyId, visible) {
    if (visible) this.visibility.hiddenStoreys.delete(storeyId);
    else this.visibility.hiddenStoreys.add(storeyId);
    this.applyVisibility();
  }

  isolateElement(expressID) {
    this.visibility.isolatedElements = new Set([expressID]);
    this.applyVisibility();
  }

  hideLikelyContext() {
    if (!this.modelMeta) return 0;
    let count = 0;
    for (const el of this.modelMeta.elementsMap.values()) {
      if (el.isContextCandidate) {
        this.visibility.hiddenElements.add(el.expressID);
        if (/(context|site|city|urban|surround|umgebung)/i.test(el.layer)) {
          this.visibility.hiddenLayers.add(el.layer);
        }
        el.imaMusic.Hidden = true;
        el.dirty = true;
        count++;
      }
    }
    this.applyVisibility();
    this.frameVisibleBuilding();
    return count;
  }

  showAll() {
    this.visibility.hiddenElements.clear();
    this.visibility.hiddenLayers.clear();
    this.visibility.hiddenCategories.clear();
    this.visibility.hiddenStoreys.clear();
    this.visibility.isolatedElements = null;
    this.visibility.cropConfig.enabled = false;
    if (this.modelMeta) {
      for (const el of this.modelMeta.elementsMap.values()) {
        if (el.imaMusic.Hidden) {
          el.imaMusic.Hidden = false;
          el.dirty = true;
        }
      }
    }
    this.applyVisibility();
  }

  setCropConfig(patch) {
    Object.assign(this.visibility.cropConfig, patch);
    this.applyVisibility();
  }

  setCropCenterFromSelected() {
    const el = this.modelMeta?.elementsMap.get(this.selectedElementId);
    if (!el || !Number.isFinite(el.center[0])) return false;
    this.visibility.cropConfig.centerX = el.center[0];
    this.visibility.cropConfig.centerZ = el.center[2];
    this.visibility.cropConfig.enabled = true;
    this.applyVisibility();
    return true;
  }

  scheduleLidarRebuild() {
    if (this.lidarRebuildTimer) clearTimeout(this.lidarRebuildTimer);
    this.lidarRebuildTimer = setTimeout(() => {
      this.rebuildLidarPointCloud();
    }, 90);
  }

  rebuildLidarPointCloud() {
    if (this.lidarPoints) {
      this.scene.remove(this.lidarPoints);
      this.lidarPoints.geometry?.dispose();
      this.lidarPoints.material?.dispose();
      this.lidarPoints = null;
    }
    if (!this.modelMeta) return;

    // Estimate total visible surface area so we stay under MAX_LIDAR_POINTS gracefully
    let totalArea = 0;
    const visibleEntries = [];
    for (const entry of this.elementGroups.values()) {
      if (!entry.group.visible || entry.element.isSpace) continue;
      const d = entry.element.dimensions;
      const approxArea = Math.max(0.5, 2 * (d[0] * d[1] + d[1] * d[2] + d[0] * d[2]));
      totalArea += approxArea;
      visibleEntries.push(entry);
    }
    if (visibleEntries.length === 0) return;

    const targetDensity = Math.min(14.0, Math.max(2.0, (MAX_LIDAR_POINTS * 0.65) / Math.max(1, totalArea)));
    const positions = [];
    const colors = [];

    for (const entry of visibleEntries) {
      if (positions.length / 3 >= MAX_LIDAR_POINTS) break;
      const el = entry.element;
      const voiceCfg = VOICE_CONFIG[el.imaMusic.VoiceId] || VOICE_CONFIG.FOYER_VOID;
      const baseCol = new THREE.Color(el.imaMusic.ColorHex || voiceCfg.colorHex);
      if (el.isContextCandidate && el.imaMusic.VoiceId === 'CONTEXT_MASS') {
        baseCol.setHex(0x6c7a89);
      }

      // Sample wireframe edges for crisp architectural silhouette
      for (const wire of entry.edgeLines) {
        if (positions.length / 3 >= MAX_LIDAR_POINTS) break;
        const posAttr = wire.geometry.getAttribute('position');
        if (!posAttr) continue;
        const arr = posAttr.array;
        const spacing = el.isContextCandidate ? 0.65 : 0.22;
        for (let i = 0; i < arr.length; i += 6) {
          const x0 = arr[i], y0 = arr[i + 1], z0 = arr[i + 2];
          const x1 = arr[i + 3], y1 = arr[i + 4], z1 = arr[i + 5];
          const segLen = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
          const steps = Math.min(48, Math.max(2, Math.ceil(segLen / spacing)));
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            positions.push(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t);
            const b = 1.05 + Math.random() * 0.15;
            colors.push(Math.min(1, baseCol.r * b), Math.min(1, baseCol.g * b), Math.min(1, baseCol.b * b));
          }
        }
      }

      // Sample triangle faces
      for (const sm of el.subMeshes) {
        if (positions.length / 3 >= MAX_LIDAR_POINTS) break;
        const vArr = sm.positions;
        const idxArr = sm.indices;
        for (let f = 0; f < idxArr.length; f += 3) {
          if (positions.length / 3 >= MAX_LIDAR_POINTS) break;
          const i0 = idxArr[f] * 3;
          const i1 = idxArr[f + 1] * 3;
          const i2 = idxArr[f + 2] * 3;

          const ax = vArr[i0], ay = vArr[i0 + 1], az = vArr[i0 + 2];
          const bx = vArr[i1], by = vArr[i1 + 1], bz = vArr[i1 + 2];
          const cx = vArr[i2], cy = vArr[i2 + 1], cz = vArr[i2 + 2];

          const ux = bx - ax, uy = by - ay, uz = bz - az;
          const vx = cx - ax, vy = cy - ay, vz = cz - az;
          const triArea =
            0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);

          const nSamples = Math.min(60, Math.floor(triArea * targetDensity));
          for (let s = 0; s < nSamples; s++) {
            let r1 = Math.random();
            let r2 = Math.random();
            if (r1 + r2 > 1.0) {
              r1 = 1.0 - r1;
              r2 = 1.0 - r2;
            }
            const r3 = 1.0 - r1 - r2;
            const px = ax * r1 + bx * r2 + cx * r3;
            const py = ay * r1 + by * r2 + cy * r3;
            const pz = az * r1 + bz * r2 + cz * r3;
            positions.push(px, py, pz);
            const hShade = 0.74 + 0.26 * Math.min(1.0, Math.max(0.0, (py + 1.0) / 12.0));
            const jit = (0.84 + Math.random() * 0.2) * hShade;
            colors.push(baseCol.r * jit, baseCol.g * jit, baseCol.b * jit);
          }
        }
      }
    }

    if (positions.length === 0) return;

    const ptGeom = new THREE.BufferGeometry();
    ptGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    ptGeom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const ptMat = new THREE.ShaderMaterial({
      uniforms: {
        uGazePoint: { value: new THREE.Vector3(0, -999, 0) },
        uGazeColor: { value: new THREE.Vector3(0.31, 0.66, 1.0) },
        uGazeActive: { value: 0.0 },
        uRippleCenters: { value: this.rippleCenters },
        uRippleRadii: { value: this.rippleRadii },
        uRippleColors: { value: this.rippleColors },
      },
      vertexShader: `
        attribute vec3 color;
        varying vec3 vColor;
        varying float vAlpha;
        uniform vec3 uGazePoint;
        uniform vec3 uGazeColor;
        uniform float uGazeActive;
        uniform vec3 uRippleCenters[${MAX_RIPPLES}];
        uniform float uRippleRadii[${MAX_RIPPLES}];
        uniform vec3 uRippleColors[${MAX_RIPPLES}];

        void main() {
          vec3 pos = position;
          vec3 finalColor = color;
          float extraSize = 0.0;

          if (uGazeActive > 0.01) {
            float dGaze = distance(pos, uGazePoint);
            if (dGaze < 5.5) {
              float gFactor = pow(1.0 - dGaze / 5.5, 2.0) * uGazeActive;
              finalColor = mix(finalColor, uGazeColor * 1.45, gFactor);
              extraSize += gFactor * 2.6;
            }
          }

          for (int i = 0; i < ${MAX_RIPPLES}; i++) {
            float r = uRippleRadii[i];
            if (r > 0.0) {
              float dist = distance(pos, uRippleCenters[i]);
              float band = abs(dist - r);
              if (band < 1.5) {
                float wave = (1.0 - band / 1.5) * max(0.0, 1.0 - r / 28.0);
                finalColor = mix(finalColor, uRippleColors[i] * 1.65, wave);
                extraSize += wave * 3.2;
              }
            }
          }

          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          float distCam = max(1.0, -mvPosition.z);
          gl_PointSize = clamp((24.0 + extraSize * 5.0) / pow(distCam, 0.72), 1.8, 6.2);
          vColor = finalColor;
          vAlpha = clamp(1.0 - (distCam / 170.0), 0.25, 0.96);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.12, d);
          gl_FragColor = vec4(vColor, vAlpha * core);
        }
      `,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    this.lidarPoints = new THREE.Points(ptGeom, ptMat);
    this.lidarPoints.visible = this.visualStyle === 'LIDAR' || this.visualStyle === 'HYBRID';
    this.scene.add(this.lidarPoints);
  }

  frameVisibleBuilding() {
    if (!this.modelMeta) return;
    const box = new THREE.Box3();
    let any = false;
    for (const entry of this.elementGroups.values()) {
      if (!entry.group.visible || entry.element.isSpace || entry.element.isContextCandidate) continue;
      const b = entry.element.bbox;
      if (!Number.isFinite(b.min[0])) continue;
      box.expandByPoint(new THREE.Vector3(b.min[0], b.min[1], b.min[2]));
      box.expandByPoint(new THREE.Vector3(b.max[0], b.max[1], b.max[2]));
      any = true;
    }
    if (!any) {
      const fb = this.modelMeta.focusBounds;
      if (Number.isFinite(fb.min[0])) {
        box.set(new THREE.Vector3(...fb.min), new THREE.Vector3(...fb.max));
      } else {
        box.set(new THREE.Vector3(-10, 0, -10), new THREE.Vector3(10, 6, 10));
      }
    }

    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    const radius = Math.max(8, size.length() * 0.55);

    this.orbitControls.target.copy(center);
    this.camera.position.set(center.x - radius * 0.85, center.y + radius * 0.55, center.z + radius * 0.85);
    this.orbitControls.update();
  }

  focusElement(expressID) {
    const el = this.modelMeta?.elementsMap.get(expressID);
    if (!el || !Number.isFinite(el.bbox.min[0])) return;
    const box = new THREE.Box3(new THREE.Vector3(...el.bbox.min), new THREE.Vector3(...el.bbox.max));
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    const dist = Math.max(4.5, size.length() * 1.45);

    if (this.navMode === 'ORBIT') {
      this.orbitControls.target.copy(center);
      const dir = this.camera.position.clone().sub(this.orbitControls.target);
      if (dir.lengthSq() < 0.01) dir.set(1, 0.7, 1);
      dir.normalize().multiplyScalar(dist);
      this.camera.position.copy(center).add(dir);
      this.orbitControls.update();
    } else {
      this.camera.lookAt(center);
      this.cameraYaw = this.camera.rotation.y;
      this.cameraPitch = this.camera.rotation.x;
    }
  }

  resetWalkPositionToBuilding() {
    if (!this.modelMeta) return;
    const fb = this.modelMeta.focusBounds;
    const cx = Number.isFinite(fb.min[0]) ? (fb.min[0] + fb.max[0]) * 0.5 : 0;
    const cz = Number.isFinite(fb.min[2]) ? (fb.min[2] + fb.max[2]) * 0.5 : 0;
    const startX = Number.isFinite(fb.min[0]) ? fb.min[0] - 2.5 : -12;
    const baseY = Number.isFinite(fb.min[1]) ? fb.min[1] + 0.1 : 0;

    this.playerFootPos.set(startX, baseY, cz);
    const floorY = this.solveFloorElevation(this.playerFootPos.x, this.playerFootPos.z, baseY);
    if (floorY !== null) this.playerFootPos.y = floorY;

    this.camera.position.set(this.playerFootPos.x, this.playerFootPos.y + this.eyeHeight, this.playerFootPos.z);
    this.camera.lookAt(cx, this.playerFootPos.y + 2.6, cz);
    this.cameraYaw = this.camera.rotation.y;
    this.cameraPitch = this.camera.rotation.x;
  }

  setNavMode(mode) {
    if (!['ORBIT', 'WALK', 'FLY'].includes(mode)) return;
    const prevMode = this.navMode;
    this.navMode = mode;

    if (mode === 'ORBIT') {
      this.exitPointerLock();
      this.orbitControls.enabled = true;
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
      this.orbitControls.target.copy(this.camera.position).addScaledVector(forward, 10);
      this.orbitControls.update();
    } else {
      this.orbitControls.enabled = false;
      if (prevMode === 'ORBIT') {
        this.cameraYaw = this.camera.rotation.y;
        this.cameraPitch = Math.max(-1.4, Math.min(1.4, this.camera.rotation.x));
        this.playerFootPos.set(
          this.camera.position.x,
          this.camera.position.y - this.eyeHeight,
          this.camera.position.z
        );
        if (mode === 'WALK') {
          const floorY = this.solveFloorElevation(this.playerFootPos.x, this.playerFootPos.z, this.playerFootPos.y);
          if (floorY !== null) {
            this.playerFootPos.y = floorY;
          } else {
            this.resetWalkPositionToBuilding();
          }
        }
      }
    }

    if (this.callbacks.onNavModeChanged) {
      this.callbacks.onNavModeChanged(mode);
    }
  }

  selectElement(expressID, hitPoint = null, triggerAudio = false) {
    this.selectedElementId = expressID;
    const el = expressID ? this.modelMeta?.elementsMap.get(expressID) : null;
    this.updateSelectionHelper(el);
    if (this.callbacks.onSelectElement) {
      this.callbacks.onSelectElement(el || null, hitPoint, triggerAudio);
    }
  }

  updateSelectionHelper(el) {
    if (this.selectionBoxHelper) {
      this.scene.remove(this.selectionBoxHelper);
      this.selectionBoxHelper.geometry?.dispose();
      this.selectionBoxHelper.material?.dispose();
      this.selectionBoxHelper = null;
    }
    if (!el || !Number.isFinite(el.bbox.min[0])) return;
    const box = new THREE.Box3(
      new THREE.Vector3(el.bbox.min[0] - 0.04, el.bbox.min[1] - 0.04, el.bbox.min[2] - 0.04),
      new THREE.Vector3(el.bbox.max[0] + 0.04, el.bbox.max[1] + 0.04, el.bbox.max[2] + 0.04)
    );
    const col = new THREE.Color(el.imaMusic.ColorHex || '#e5c378');
    this.selectionBoxHelper = new THREE.Box3Helper(box, col);
    this.scene.add(this.selectionBoxHelper);
  }

  pickAtNDC(ndcVec2) {
    if (!this.modelMeta) return null;
    const visibleMeshes = this.pickableMeshes.filter((m) => {
      const grp = this.elementGroups.get(m.userData.expressID)?.group;
      return grp && grp.visible;
    });
    if (visibleMeshes.length === 0) return null;

    this.raycaster.setFromCamera(ndcVec2, this.camera);
    const hits = this.raycaster.intersectObjects(visibleMeshes, false);
    if (hits.length === 0) return null;
    const first = hits[0];
    return {
      element: first.object.userData.element,
      distance: first.distance,
      point: first.point,
    };
  }

  solveFloorElevation(x, z, currentFootY) {
    const visibleWalk = this.walkableMeshes.filter((m) => {
      const grp = this.elementGroups.get(m.userData.expressID)?.group;
      return grp && grp.visible;
    });
    if (visibleWalk.length === 0) return null;

    this.downRaycaster.set(new THREE.Vector3(x, currentFootY + 1.4, z), new THREE.Vector3(0, -1, 0));
    this.downRaycaster.far = 6.0;
    const hits = this.downRaycaster.intersectObjects(visibleWalk, false);
    for (const h of hits) {
      if (h.point.y <= currentFootY + 0.72) {
        return h.point.y;
      }
    }
    return null;
  }

  checkHorizontalCollision(nextX, nextZ, footY) {
    const visibleColliders = this.colliderMeshes.filter((m) => {
      const grp = this.elementGroups.get(m.userData.expressID)?.group;
      if (!grp || !grp.visible) return false;
      const el = m.userData.element;
      return !el.imaMusic.PassThrough;
    });
    if (visibleColliders.length === 0) return false;

    const dir = new THREE.Vector3(nextX - this.playerFootPos.x, 0, nextZ - this.playerFootPos.z);
    const dist = dir.length();
    if (dist < 1e-5) return false;
    dir.normalize();

    for (const checkH of [0.55, 1.4]) {
      this.horzRaycaster.set(new THREE.Vector3(this.playerFootPos.x, footY + checkH, this.playerFootPos.z), dir);
      this.horzRaycaster.far = dist + 0.36;
      const hits = this.horzRaycaster.intersectObjects(visibleColliders, false);
      if (hits.length > 0) return true;
    }
    return false;
  }

  detectActiveSpace() {
    if (!this.modelMeta || this.modelMeta.spacesList.length === 0) return null;
    const p = this.camera.position;
    for (const sp of this.modelMeta.spacesList) {
      const b = sp.bbox;
      if (!Number.isFinite(b.min[0])) continue;
      if (p.x >= b.min[0] && p.x <= b.max[0] && p.y >= b.min[1] && p.y <= b.max[1] && p.z >= b.min[2] && p.z <= b.max[2]) {
        return sp;
      }
    }
    return null;
  }

  update(dt, walkSpeed) {
    // 1. Update Navigation
    if (this.navMode === 'ORBIT') {
      this.orbitControls.update();
    } else if (this.navMode === 'FLY') {
      this.camera.rotation.set(this.cameraPitch, this.cameraYaw, 0, 'YXZ');
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
      const delta = new THREE.Vector3();
      if (this.moveKeys.w) delta.add(forward);
      if (this.moveKeys.s) delta.sub(forward);
      if (this.moveKeys.d) delta.add(right);
      if (this.moveKeys.a) delta.sub(right);
      if (this.moveKeys.up) delta.y += 1;
      if (this.moveKeys.down) delta.y -= 1;
      if (delta.lengthSq() > 0) {
        delta.normalize().multiplyScalar(walkSpeed * 2.2 * dt);
        this.camera.position.add(delta);
      }
    } else if (this.navMode === 'WALK') {
      this.camera.rotation.set(this.cameraPitch, this.cameraYaw, 0, 'YXZ');
      const fwdXZ = new THREE.Vector3(-Math.sin(this.cameraYaw), 0, -Math.cos(this.cameraYaw));
      const rightXZ = new THREE.Vector3(Math.cos(this.cameraYaw), 0, -Math.sin(this.cameraYaw));
      const move = new THREE.Vector3();
      if (this.moveKeys.w) move.add(fwdXZ);
      if (this.moveKeys.s) move.sub(fwdXZ);
      if (this.moveKeys.d) move.add(rightXZ);
      if (this.moveKeys.a) move.sub(rightXZ);

      if (move.lengthSq() > 0) {
        move.normalize().multiplyScalar(walkSpeed * dt);
        const candX = this.playerFootPos.x + move.x;
        const candZ = this.playerFootPos.z + move.z;
        if (!this.checkHorizontalCollision(candX, this.playerFootPos.z, this.playerFootPos.y)) {
          this.playerFootPos.x = candX;
        }
        if (!this.checkHorizontalCollision(this.playerFootPos.x, candZ, this.playerFootPos.y)) {
          this.playerFootPos.z = candZ;
        }
        const floorY = this.solveFloorElevation(this.playerFootPos.x, this.playerFootPos.z, this.playerFootPos.y);
        if (floorY !== null) {
          this.playerFootPos.y += (floorY - this.playerFootPos.y) * Math.min(1, dt * 14);
        }
      }
      this.camera.position.set(
        this.playerFootPos.x,
        this.playerFootPos.y + this.eyeHeight,
        this.playerFootPos.z
      );
    }

    // 2. Update Wave Ripples in LiDAR shader
    for (let i = 0; i < MAX_RIPPLES; i++) {
      if (i < this.activeRipples.length) {
        this.activeRipples[i].radius += dt * 9.5;
        this.rippleCenters[i].copy(this.activeRipples[i].center);
        this.rippleRadii[i] = this.activeRipples[i].radius;
        this.rippleColors[i].copy(this.activeRipples[i].color);
      } else {
        this.rippleRadii[i] = -1.0;
      }
    }
    this.activeRipples = this.activeRipples.filter((r) => r.radius < 28.0);

    // 3. Gaze Raycast + Active Space Detection
    const aim = this.isPointerLocked ? new THREE.Vector2(0, 0) : this.mouseNDC;
    const gazeHit = this.pickAtNDC(aim);
    this.hoveredElementId = gazeHit ? gazeHit.element.expressID : null;

    if (this.lidarPoints) {
      const uniforms = this.lidarPoints.material.uniforms;
      if (gazeHit && gazeHit.distance <= (gazeHit.element.imaMusic.MaxDist || 55)) {
        const col = new THREE.Color(gazeHit.element.imaMusic.ColorHex || '#4ea8ff');
        uniforms.uGazePoint.value.copy(gazeHit.point);
        uniforms.uGazeColor.value.set(col.r, col.g, col.b);
        uniforms.uGazeActive.value = 1.0;
      } else {
        uniforms.uGazeActive.value = 0.0;
      }
    }

    const activeSpace = this.detectActiveSpace();

    if (this.callbacks.onHoverElement) {
      this.callbacks.onHoverElement(gazeHit, activeSpace, dt);
    }

    this.renderer.render(this.scene, this.camera);
  }
}
