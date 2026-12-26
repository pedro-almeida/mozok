<!--
[PT-BR] Inventário de licenças e proveniência (Fase 1, fatia 1A). Somente documentação; não alterar renderização 3D, atlas 45/45, 7 patologias ou comportamento pt-BR.
[EN-GB] License and provenance inventory (Phase 1, slice 1A). Documentation only; do not alter 3D rendering, 45/45 atlas, 7 pathologies, or pt-BR behavior.
[AI-CTX] @llm-context Phase 1A license and provenance inventory for meshes, textures/icons, datasets, audio, vendor JS, and reference files.
@llm-invariant Every item without verifiable primary license evidence in the repository MUST be marked UNVERIFIED.
Inputs: Repository files, LICENSE, ARCHITECTURE.md, docs/04-biological-provenance.md, docs/AGENT_CONTEXT.md/AGENT_CONTEXT.md.
Outputs: Structured inventory table with explicit status (VERIFIED or UNVERIFIED).
Tests: Doc-only; checked via git status/diff.
-->

# Phase 1A: License and Provenance Inventory

> Branch: `chore/mozok-phase1a-license-inventory`
> Repository license (`LICENSE`): Apache License 2.0 (Copyright 2026 MOZOK Contributors)
> Status legend:
> - `VERIFIED`: primary license file or explicit source notice confirmed in the repository.
> - `UNVERIFIED`: no verifiable upstream license text, DOI attestation, or origin proof present in the repository.

## 1. 3D Meshes (`web/data/`)

| Path | Size | Claimed origin in repo | License status | Notes |
| --- | --- | --- | --- | --- |
| `web/data/brain-mesh-full.verts.bin.gz` | 547K | McGill BrainBrowser MNI152 cortical surface (81,924 vertices) per `ARCHITECTURE.md` and `web/js/cns-anatomy-3d.js` | `UNVERIFIED` | No upstream BrainBrowser/MNI152 license file, checksum, or extraction script/DOI attestation stored in repo. |
| `web/data/brain-mesh-full.indices.bin.gz` | 590K | McGill BrainBrowser MNI152 cortical surface (163,840 triangles) per `ARCHITECTURE.md` and `web/js/cns-anatomy-3d.js` | `UNVERIFIED` | Same as above. |
| `web/data/brain-mesh-lod0.bin.gz` | 92K | Progressive LOD0 cortical mesh per `web/js/cns-anatomy-3d.js` | `UNVERIFIED` | Derivation pipeline and upstream license notice not recorded in repo. |
| `models/.gitkeep` | 0B | Placeholder directory | `VERIFIED` | Empty placeholder; no model files present. |

## 2. Textures, Icons, and Images (`assets/`, `web/assets/`, `web/`)

| Path | Size | Description | License status | Notes |
| --- | --- | --- | --- | --- |
| `assets/icon.svg` | 969B | Vector app icon | `UNVERIFIED` | No authorship or license header embedded. |
| `assets/icon.png` | 364K | Raster app icon | `UNVERIFIED` | No generation script or license record in repo (`tools/install_mozok_icons.py` installs/copies icons). |
| `assets/icon.ico` | 140K | Windows desktop icon | `UNVERIFIED` | Derived asset; source provenance not formally attested. |
| `web/assets/icon-192.png` | 56K | PWA icon 192x192 | `UNVERIFIED` | Derived asset; no provenance metadata. |
| `web/assets/icon-512.png` | 364K | PWA icon 512x512 | `UNVERIFIED` | Derived asset; no provenance metadata. |
| `web/assets/apple-touch-icon.png` | 49K | iOS touch icon | `UNVERIFIED` | Derived asset; no provenance metadata. |
| `web/assets/social-preview.png` | 508K | Social preview image | `UNVERIFIED` | No provenance or license metadata in repo. |
| `web/favicon.ico` | 11K | Favicon | `UNVERIFIED` | Derived asset; no provenance metadata. |
| Procedural GLSL / Canvas materials | N/A | Cortical SSS, meninges, pial microvasculature in `web/js/cns-anatomy-3d.js` and `web/js/neural-microcosmos-3d.js` | `VERIFIED` | Original repository code covered by root `LICENSE` (Apache-2.0). |

## 3. Datasets and Localization Packs (`datasets/`, `web/assets/i18n/`, `web/`)

| Path | Size / Count | Description | License status | Notes |
| --- | --- | --- | --- | --- |
| `datasets/.gitkeep` | 0B | Placeholder directory | `VERIFIED` | Empty placeholder; no external datasets present. |
| `web/assets/i18n/en-GB.json` | 1 file | English (UK) locale pack | `VERIFIED` | Repository source under Apache-2.0 (`LICENSE`). |
| `web/assets/i18n/es-ES.json` | 1 file | Spanish (ES) locale pack | `VERIFIED` | Repository source under Apache-2.0 (`LICENSE`). |
| `web/assets/i18n/it-IT.json` | 1 file | Italian (IT) locale pack | `VERIFIED` | Repository source under Apache-2.0 (`LICENSE`). |
| `web/assets/i18n/uk-UA.json` | 1 file | Ukrainian (UA) locale pack | `VERIFIED` | Repository source under Apache-2.0 (`LICENSE`); native medical terminology review still pending per `docs/AGENT_CONTEXT.md/AGENT_CONTEXT.md`. |
| `web/version.json` | 1 file | Build/version metadata | `VERIFIED` | Repository file under Apache-2.0 (`LICENSE`). |
| `web/manifest.json` | 1 file | PWA web manifest | `VERIFIED` | Repository file under Apache-2.0 (`LICENSE`). |
| `web/assets/audio_cache/.key_rotation_state.json` | 1 file | Tooling cache state | `UNVERIFIED` | Internal tooling state file; should be reviewed for whether it belongs in git. |

## 4. Audio Assets (`web/assets/audio/`)

| Path | File count | Description | License status | Notes |
| --- | --- | --- | --- | --- |
| `web/assets/audio/pt-BR/` | 67 files | Portuguese (BR) narration clips | `UNVERIFIED` | Generated via `tools/gemini_tts_bridge.py` / `tools/generate_audio_mp3_cache.py`; TTS voice terms of use and redistribution license are not documented in repo. |
| `web/assets/audio/en-GB/` | 62 files | English (UK) narration clips | `UNVERIFIED` | Same as above. |
| `web/assets/audio/es-ES/` | 62 files | Spanish (ES) narration clips | `UNVERIFIED` | Same as above. |
| `web/assets/audio/it-IT/` | 62 files | Italian (IT) narration clips | `UNVERIFIED` | Same as above. |
| `web/assets/audio/uk-UA/` | 62 files | Ukrainian (UA) narration clips | `UNVERIFIED` | Same as above. |

Total static audio files counted: 315 (`67 + 62 + 62 + 62 + 62`).

## 5. Vendored Third-Party JavaScript (`web/js/vendor/`)

| Path | Description | License status | Notes |
| --- | --- | --- | --- |
| `web/js/vendor/three.min.js` | Minified Three.js bundle | `UNVERIFIED` | Exact version and bundled MIT license text not verified in this slice; add `THIRD_PARTY_NOTICES` or LICENSE file. |
| `web/js/vendor/OrbitControls.js` | Three.js OrbitControls | `UNVERIFIED` | No license header at top of file (starts directly with `( function () {`); confirm exact Three.js version and license. |

## 6. Reference, Documentation, and Binary Files

| Path | Description | License status | Notes |
| --- | --- | --- | --- |
| `LICENSE` | Apache License 2.0 | `VERIFIED` | Root repository license. |
| `AGENTS.md`, `ARCHITECTURE.md`, `docs/*.md` | Project specs and agent context | `VERIFIED` | Original repo documentation under Apache-2.0 (`LICENSE`). |
| `docs/04-biological-provenance.md` | Scientific provenance RFC (mentions `doi:10.1038/s41586-021-03950-0` as schema example) | `UNVERIFIED` | Example schema only; individual 3D structures in code are not yet bound to verified provenance records. |
| `web/js/neural-microcosmos-3d.js` inline citation | References Südhof, T. C., *Neuron* 80, 675-690 (2013) | `UNVERIFIED` | Citation text present, not independently verified against DOI/publisher record in this slice. |
| `mozok-native.exe` | Prebuilt Windows binary (750,592 bytes) | `UNVERIFIED` | Compiled artifact checked into repo; dependency license bundle / SBOM not present (also flagged for removal in `docs/AGENT_CONTEXT.md/AGENT_CONTEXT.md` audit item 8). |

## Appendix A (Slice 1A3): Path Cross-Check and DOI Gaps

- Path verification:
  - `docs/PHASE1A_LICENSE_INVENTORY.md`: 39/39 referenced repository paths exist (`missing=0`).
  - `docs/PHASE1A_CONTRACTS_DRAFT.md`: 1/1 referenced repository path exists (`missing=0`).
- DOI cross-check (static grep in `docs/` and `web/js/`):
  - `web/js/mozok-ontology.js` and `web/js/mozok-app.js` already embed DOIs (e.g., `10.1016/j.neuroimage.2009.04.041`, `10.1038/nrdp.2017.13`, `10.1016/S0140-6736(20)32205-4`, `10.1038/s41586-023-05964-2`). None of these DOIs were externally fetched or verified in this slice (`UNVERIFIED` for publisher match).
  - Missing DOI or upstream license proof remains for:
    - 3D meshes (`web/data/brain-mesh-full.verts.bin.gz`, `web/data/brain-mesh-full.indices.bin.gz`, `web/data/brain-mesh-lod0.bin.gz`).
    - All icons and images (`assets/icon.*`, `web/assets/*.png`, `web/favicon.ico`).
    - Static TTS audio (`web/assets/audio/*`, 315 files) and `web/assets/audio_cache/.key_rotation_state.json`.
    - Vendored JS (`web/js/vendor/three.min.js`, `web/js/vendor/OrbitControls.js`).
    - Inline Südhof (2013) citation in `web/js/neural-microcosmos-3d.js` (no DOI string verified in-line).
    - Prebuilt binary `mozok-native.exe` (no SBOM or bundled license notices).
