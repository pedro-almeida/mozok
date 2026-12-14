#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
[PT-BR]: Auditor Noturno do MOZOK — Verifica integridade de botões, módulos JS, SemVer 2.0.0 unificado, caminhos relativos /mozok/, SEO e malhas compactadas.
[EN-GB]: MOZOK Night Auditor — Verifies interactive button IDs, JS modules, unified SemVer 2.0.0, /mozok/ relative paths, SEO files, and compressed meshes.
[AI-CTX]: @llm-context: CI & local integrity gate checking DOM button IDs, modular JS features, SemVer consistency across 7 files, and GitHub Pages readiness.
          @llm-invariant: Enforces SemVer 2.0.0+build.<N> parity, HTML shell < 60 KB, zero root-absolute asset URLs in web/index.html, and all 31 REQUIRED_BUTTON_IDS.
"""

import json
import re
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent.parent
WEB_DIR = ROOT / "web"
INDEX_HTML = WEB_DIR / "index.html"
MICRO_JS = WEB_DIR / "js" / "neural-microcosmos-3d.js"
CNS_JS = WEB_DIR / "js" / "cns-anatomy-3d.js"
SW_JS = WEB_DIR / "sw.js"
MANIFEST_JSON = WEB_DIR / "manifest.json"
VERSION_JSON = WEB_DIR / "version.json"
VERSION_FILE = ROOT / "VERSION"
CARGO_TOML = ROOT / "Cargo.toml"
RUN_BAT = ROOT / "run.bat"

REQUIRED_BUTTON_IDS = [
    "btn-close-popup",
    "btn-popup-isolate",
    "btn-popup-micro",
    "btn-popup-narrate",
    "btn-view-external",
    "btn-view-xray",
    "btn-view-vascular",
    "btn-meninges",
    "btn-view-micro",
    "btn-body-shell",
    "btn-home-view",
    "btn-tour",
    "btn-voice",
    "btn-vlibras",
    "btn-fullscreen",
    "btn-research-eval",
    "btn-about",
    "btn-pan-left",
    "btn-pan-up",
    "btn-pan-down",
    "btn-pan-right",
    "btn-pan-reset",
    "btn-isolate-piece",
    "btn-card-dive",
    "btn-narrate-card",
    "btn-stimulate-neuron",
    "btn-trigger-stroke-card",
    "btn-restore-tissue-card",
    "btn-doom3-skip",
    "btn-export-research-csv",
    "btn-export-research-json",
]


def run_audit() -> int:
    html = INDEX_HTML.read_text(encoding="utf-8")
    html_bytes = INDEX_HTML.stat().st_size
    micro = MICRO_JS.read_text(encoding="utf-8")
    _cns = CNS_JS.read_text(encoding="utf-8")
    sw_text = SW_JS.read_text(encoding="utf-8")
    manifest = json.loads(MANIFEST_JSON.read_text(encoding="utf-8"))
    version_json = json.loads(VERSION_JSON.read_text(encoding="utf-8"))
    version_str = VERSION_FILE.read_text(encoding="utf-8").strip() if VERSION_FILE.exists() else "MISSING"
    cargo_str = CARGO_TOML.read_text(encoding="utf-8")
    run_bat_str = RUN_BAT.read_text(encoding="utf-8", errors="replace")

    all_web_js = "\n".join(
        p.read_text(encoding="utf-8") for p in sorted((WEB_DIR / "js").glob("*.js"))
    )

    errors = []
    print(f"=== MOZOK NIGHT AUDITOR • VERSION {version_str} ===")

    # [PT-BR]: 1. Todos os 31 IDs interativos obrigatórios no DOM.
    # [EN-GB]: 1. All 31 required interactive IDs in the DOM.
    # [AI-CTX]: @llm-invariant: Ensures every active HUD, modal, and export action button remains mounted in web/index.html.
    for bid in REQUIRED_BUTTON_IDS:
        if f'id="{bid}"' not in html and f"id='{bid}'" not in html:
            errors.append(f"Missing required button ID in DOM: #{bid}")
        else:
            print(f"  [PASS] Button verified: #{bid}")

    # 2. 6-level biological multiscale helpers
    for feature in ["buildIntracellularOrganelles3D", "buildAtomicQuantumLattice3D", "setMultiscaleDepth"]:
        if feature not in micro:
            errors.append(f"Missing multiscale feature in neural-microcosmos-3d.js: {feature}")
        else:
            print(f"  [PASS] Multiscale engine: {feature}")

    # 3. Doom 3 cinematic intro functions (across modular JS + HTML)
    web_corpus = html + "\n" + all_web_js
    for doom_feat in ["startDoom3CinematicIntro", "speakRoboticDoomVoice", "playIdSoftwareLogoSound"]:
        if doom_feat not in web_corpus:
            errors.append(f"Missing Doom 3 module symbol across web/index.html + web/js/*.js: {doom_feat}")
        else:
            print(f"  [PASS] Doom 3 / Carmack homage module: {doom_feat}")

    # 4. Unified SemVer 2.0.0+build.N check across 7 manifests
    semver_re = re.match(r"^(\d+\.\d+\.\d+)\+build\.(\d+)$", version_str)
    if not semver_re:
        errors.append(f"VERSION does not match SemVer MAJOR.MINOR.PATCH+build.N: {version_str}")
        short_ver = version_str
    else:
        short_ver = semver_re.group(1)

    if f'version = "{version_str}"' not in cargo_str:
        errors.append(f"Cargo.toml workspace version mismatch (expected {version_str})")
    if version_json.get("version") != version_str:
        errors.append(f"web/version.json mismatch: {version_json.get('version')} != {version_str}")
    if manifest.get("version_name") != version_str or f"v{short_ver}" not in manifest.get("name", ""):
        errors.append(f"web/manifest.json version mismatch (expected v{short_ver} / {version_str})")
    expected_sw_cache = f"mozok-v{version_str.replace('+', '-')}"
    if expected_sw_cache not in sw_text:
        errors.append(f"web/sw.js cache version mismatch (expected {expected_sw_cache})")
    if version_str not in html:
        errors.append(f"web/index.html missing unified version string {version_str}")
    if f"MOZOK v{version_str}" not in run_bat_str or "v7.1" in run_bat_str:
        errors.append(f"run.bat version mismatch or stale v7.1 found (expected MOZOK v{version_str})")

    # 5. HTML budget, headings, relative /mozok/ paths & SEO/mesh artifacts
    if html_bytes >= 60 * 1024:
        errors.append(f"web/index.html exceeds 60 KB budget: {html_bytes} bytes")
    else:
        print(f"  [PASS] HTML shell weight budget: {html_bytes} bytes (< 61440)")

    html_no_comments = re.sub(r"<!--.*?-->", "", html, flags=re.DOTALL)
    h1_count = len(re.findall(r"<h1[\s>]", html_no_comments, flags=re.IGNORECASE))
    if h1_count != 1:
        errors.append(f"Expected exactly 1 <h1> in web/index.html, found {h1_count}")

    root_abs = re.findall(r'(?:src|href)=["\']/(?!/)[^"\']*["\']', html_no_comments)
    if root_abs:
        errors.append(f"Root-absolute asset paths break GitHub Pages /mozok/: {root_abs}")

    for req_file in [
        WEB_DIR / ".nojekyll",
        WEB_DIR / "robots.txt",
        WEB_DIR / "sitemap.xml",
        WEB_DIR / "css" / "mozok.css",
        WEB_DIR / "js" / "mozok-severity.js",
        WEB_DIR / "data" / "brain-mesh-lod0.bin.gz",
        WEB_DIR / "data" / "brain-mesh-full.verts.bin.gz",
        WEB_DIR / "data" / "brain-mesh-full.indices.bin.gz",
    ]:
        if not req_file.exists():
            errors.append(f"Required asset missing: {req_file.relative_to(ROOT)}")

    # 6. Zero localhost/127.0.0.1/:8090/backend /api/ refs in non-vendor web assets
    forbidden_re = re.compile(r"127\.0\.0\.1|localhost|:8090|/api/", re.IGNORECASE)
    for web_file in sorted(WEB_DIR.rglob("*")):
        if not web_file.is_file():
            continue
        rel_str = web_file.relative_to(ROOT).as_posix()
        if rel_str.startswith("web/js/vendor/") or rel_str.startswith("web/assets/audio/"):
            continue
        if web_file.suffix.lower() not in {".html", ".js", ".css", ".json", ".xml", ".txt"}:
            continue
        if forbidden_re.search(web_file.read_text(encoding="utf-8")):
            errors.append(f"Forbidden local/backend reference found in {rel_str}")

    # 7. Popup hidden/inert/aria-hidden/tabindex invariants & progressive disclosure
    popup_match = re.search(r'<[a-zA-Z0-9-]+\b[^>]*\bid=["\']anatomical-popup-3d["\'][^>]*>', html_no_comments, flags=re.IGNORECASE)
    if not popup_match:
        errors.append("Missing #anatomical-popup-3d dialog element")
    else:
        popup_tag = popup_match.group(0)
        for attr in ["hidden", "inert", 'aria-hidden="true"', 'tabindex="-1"']:
            if attr not in popup_tag:
                errors.append(f"#anatomical-popup-3d missing required attribute: {attr}")

    # 8. Trilingual [PT-BR]/[EN-GB]/[AI-CTX] headers on owned web/CI/test files
    header_files = [
        INDEX_HTML,
        SW_JS,
        WEB_DIR / "css" / "mozok.css",
        *sorted((WEB_DIR / "js").glob("*.js")),
        ROOT / "tools" / "night_auditor_buttons.py",
        ROOT / ".github" / "workflows" / "web-pages.yml",
        ROOT / "tests" / "mozok_assertions.mjs",
        ROOT / "rust" / "mozok-native" / "src" / "main.rs",
    ]
    for hf in header_files:
        if not hf.exists():
            errors.append(f"Header check file missing: {hf.relative_to(ROOT)}")
            continue
        head40 = "\n".join(hf.read_text(encoding="utf-8").splitlines()[:40])
        for tok in ["[PT-BR]", "[EN-GB]", "[AI-CTX]", "@llm-context", "@llm-invariant"]:
            if tok not in head40:
                errors.append(f"{hf.relative_to(ROOT)} missing trilingual header token: {tok}")

    if errors:
        print("\n[FAIL] Errors found by MOZOK Night Auditor:")
        for e in errors:
            print("  -", e)
        return 1

    print(
        f"\n[SUCCESS] All {len(REQUIRED_BUTTON_IDS)} buttons, 6 multiscale levels, "
        f"GitHub Pages /mozok/ assets, and unified SemVer {version_str} passed!"
    )
    return 0


if __name__ == "__main__":
    sys.exit(run_audit())
