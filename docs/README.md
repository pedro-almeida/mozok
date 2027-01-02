# MOZOK Documentation Index

This directory contains in-depth scientific, technical, and engineering specifications for **MOZOK**.

### Foundation & Ethics
- [MANIFESTO.md](../MANIFESTO.md): The official MOZOK Manifesto (Kant's Deontology, Ukrainian Cultural Tribute, Public Good).
- [ETHICS_AND_PHILOSOPHY.md](ETHICS_AND_PHILOSOPHY.md): Kantian Categorical Imperative, Good Will, and the ethics of modest hardware.

### Technical RFCs
- [01-coordinate-systems.md](01-coordinate-systems.md): Neuroimaging coordinate systems (MNI, Talairach, CCF) and 64-bit floating origin transformations.
- [02-streaming-and-lod.md](02-streaming-and-lod.md): Out-of-core spatial Octrees, screen-space error bounds, and memory budget governors.
- [03-ontology-hierarchy.md](03-ontology-hierarchy.md): Brain structure hierarchical models, DAG ontologies, and search indexing.
- [04-biological-provenance.md](04-biological-provenance.md): Scientific citations, DOI attribution, data licensing, and peer-review workflows.
- [05-provenance-and-licenses-inventory.md](05-provenance-and-licenses-inventory.md): Phase 1 documentary inventory of meshes, icons, audio, vendor JS, individual DOIs, and provenance/licensing gaps (Issue #5).
- [06-mesh-provenance-checklist.md](06-mesh-provenance-checklist.md): Documentary checklist to close Gap #1 (`web/data/*.bin.gz` 3D meshes) from PR #6 / Issue #5.
- [07-icon-provenance-checklist.md](07-icon-provenance-checklist.md): Documentary checklist to close Gap #2 (raster icons in `assets/`, `web/assets/`, `web/favicon.ico`) from Issue #8 / PR #6.
- [11-rust-license-metadata-checklist.md](11-rust-license-metadata-checklist.md): Documentary checklist to close Gap #6 (hardcoded license metadata in `rust/mozok-atlas/src/ontology.rs`) from Issue #5 / PR #6.
