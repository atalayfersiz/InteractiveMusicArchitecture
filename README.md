# Interactive Music Architecture — Project Hub

Digital prototype workspace for the **Interactive Music Architecture (James-Simon-Galerie)** audiovisual sequencer.

---

## Workspace Structure

```
d:\CODING\InteractiveMusicArchitecture\
├── open_lmms_soundlab.bat              <-- [1] Launch LMMS with all 7 architectural tracks
├── export_audio_from_lmms.bat          <-- [2] Headless LMMS render -> stem slice -> web sync
├── lmms\
│   ├── InteractiveMusicArchitecture_SoundLab.mmp   <-- Single-file 7-track LMMS project
│   ├── export_and_sync_lmms.py                     <-- CLI render + beat-accurate stem slicer
│   ├── build_lmms_project.py                       <-- Generator / reset script for .mmp
│   └── voices.wav                                  <-- Rendered 28-bar master WAV (44.1 kHz)
├── web_prototype\
│   ├── index.html                      <-- Playable 3D architectural sequencer
│   ├── audio\                          <-- Sliced 7 architectural stem loops (*.wav)
│   ├── jsg_audio_data.js               <-- Base64 WAV stems embedded for zero-CORS playback
│   └── jsg_model_data.js               <-- Exported architectural geometry
├── rhino_assets\
│   ├── InteractiveMusicArchitecture_Master.3dm
│   └── sync_rhino_to_web.py            <-- Syncs Rhino 3D geometry to web_prototype
├── osc_server\
│   └── osc_bridge.py                   <-- Python OSC UDP bridge
└── ue5_specs\
    └── UE5_SEQUENCER_SPEC.md           <-- Native Unreal Engine 5.8 Blueprint & Niagara spec
```

---

## Sound Editing Workflow (LMMS)
1. Double-click **`open_lmms_soundlab.bat`** to open `lmms\InteractiveMusicArchitecture_SoundLab.mmp` in LMMS.
2. Edit any synth patch, effects, or MIDI notes across the 7 tracks (`01_EXT_STAIR` through `07_SKYLIGHT_ROOF`), then save (`Ctrl+S`).
3. Double-click **`export_audio_from_lmms.bat`** to headlessly render `lmms\voices.wav`, slice all 7 loops at exact 16-beat boundaries (`116 BPM`), and update `web_prototype\audio\` and `jsg_audio_data.js`.
4. Reload `web_prototype\index.html` (or push for GitHub Pages) to hear your new sounds immediately.

---

## v2 Direct IFC Studio (`bim_v2/` & Live `/v2/`)

A building-agnostic **Direct IFC4 / IFC2x3** spatial-music studio that reads architectural BIM models directly in the browser via `web-ifc` (WebAssembly) and supports BIM round-trip authoring — without intermediate conversions.

### Live Project Websites (GitHub Pages)
- **BIM v2 — Direct IFC Studio:** https://atalayfersiz.github.io/InteractiveMusicArchitecture/v2/
- **v1 Rhino Spatial Sequencer (Root):** https://atalayfersiz.github.io/InteractiveMusicArchitecture/
- **v1 Rhino Archive Snapshot:** https://atalayfersiz.github.io/InteractiveMusicArchitecture/web_prototype/

> **v1 Archive Backup:** The original Rhino-based James-Simon-Galerie prototype (`web_prototype/`, `lmms/`, `rhino_assets/`, `osc_server/`, `ue5_specs/`) remains untouched on `main` and is archived at Git tag `v1-rhino-prototype` and branch `archive/v1-rhino`.

### Key Capabilities
- **Load Any `.ifc` Client-Side:** Drag-and-drop or browse local `.ifc` files from ArchiCAD, Revit, or Rhino.Inside.Revit, or test immediately with the bundled `bim_v2/public/models/sample_pavilion.ifc` ("Resonance Pavilion").
- **In-App Visibility & Context Filtering:** Hide unwanted surrounding city/site context or specific elements inline using **CAD Layers (`IfcPresentationLayerAssignment`)**, **IFC Classes**, **Storey Tree**, **3D Context Crop (`XZ` radius & `Y` elevation bounds)**, or one-click **Hide Context** (`H` Hide, `I` Isolate, `Alt+H` Show All).
- **Navigation & Visual Styles:** Switch **Orbit**, **Walk** (`TAB`), and **Fly** (`F`) modes across **Hybrid**, **LiDAR** point-cloud (with interactive wave ripples), and **Architectural** shaders (`V`).
- **Modular Web Audio & Sequencer:** Includes the 5 acoustic soundpacks, 7-voice 16-step spatial sequencer (`E`), rotary Sound Shaper, live `.webm` recording, and offline stereo `.wav` stem rendering.
- **BIM Round-Trip PropertySets (`Save Updated .ifc`):** Reads, live-edits, and writes back custom property sets — `IMA_Music`, `IMA_Acoustics`, and `IMA_Interaction` — directly into standard `.ifc` files plus companion `_IMA_BIM.json` analytics snapshots.

### Running Locally (`bim_v2/`)
1. **Windows Quick Launch:** Double-click `bim_v2\start_bim_v2.bat` (auto-installs dependencies on first run and opens `http://localhost:5173`).
2. **CLI / Cross-Platform:**
   ```bash
   cd bim_v2
   npm install
   npm run dev -- --port 5173
   ```
3. **Round-Trip Verification & GitHub Pages Build:**
   ```bash
   npm run verify:ifc   # Runs IFC4 read/write/re-parse check in Node
   npm run build        # Outputs static dist/ bundle
   npm run build:pages  # Rebuilds root v2/ static bundle for GitHub Pages
   ```


