<!--
[PT-BR] Contexto fixo para agentes: leia primeiro, execute sem redecidir, pare em contradição.
[EN-GB] Fixed agent context: read first, execute without re-deciding, stop on contradiction.
[AI-CTX] @llm-context Fixed context for Mozok agents. Read docs/AGENT_CONTEXT.md before any edit. Do not reopen closed decisions. On contradiction with the codebase, STOP that item, log it here, and report.
@llm-invariant Single source of truth for agent decisions, tests, quota rule, and real pending items.
-->

# AGENT CONTEXT — MOZOK

> Last updated: 2026-12-14 | Version: `v1.2.1+build.14` (accepted) | Main: merge commits `beff9df` (PR #3) and `a1a427f` (PR #4)
> READ THIS FILE FIRST before any edit. Antigravity executes; it does not re-decide architecture or reopen closed decisions. On contradiction, STOP and report.

## 1. Purpose of this file
- Single fixed context location for agents, versioned with the code at `docs/AGENT_CONTEXT.md`.
- Keep prompts short: "Read docs/AGENT_CONTEXT.md first, execute exactly this task, run these tests, update this file with what changed, and report in the format below."
- If an equivalent context file exists elsewhere, migrate its content here and leave a single pointer line at the old path. Never duplicate context.

## 2. What Mozok is
- `pedro-almeida/mozok`: interactive 3D neuroanatomy atlas (whole brain → neurons/synapses/diseases) across Web, Android, and Desktop.
- Current accepted version: `v1.2.1+build.14`.

## 3. Main file map
- `web/index.html` — main UI shell, panels/modals/topbar.
- `web/css/mozok.css` — global styles, responsive layout, accessibility focus states.
- `web/js/mozok-app.js` — monolithic controller (~2,540 lines): UI wiring, 3D, narration, presentation, pathology. Slicing pending (audit item 4).
- `web/js/mozok-view-state.js` — deterministic view-mode vs layer state machine; `resetHome()`.
- `web/js/mozok-narration.js` — Web Speech + static audio narration, BCP-47 voice selection.
- `web/js/mozok-i18n.js` — 5-locale dictionaries (`pt-BR`, `en-GB`, `es-ES`, `it-IT`, `uk-UA`) + `I18N_ALLOWLIST` (Latin anatomical terms & DOIs only).
- `web/js/mozok-ontology.js` — pathology profiles & stage descriptors (Poewe 2017 / Scheltens 2021).
- `web/js/mozok-severity.js` — severity tiers/labels/colors per locale.
- `web/js/mozok-intro-cinematic.js` — cinematic intro (lazy-loaded).
- `web/js/mozok-fallback-2d.js` — 2D fallback UI (reference header template).
- `web/js/mozok-research-eval.js` — 10-question academic exam (PRESERVED).
- `web/sw.js` — Service Worker + `CORE_ASSETS` cache list.
- `web/assets/i18n/*.json` — locale packs (`en-GB`, `es-ES`, `it-IT`, `uk-UA`).
- `rust/mozok-native/` — Desktop native app.
- `tests/*.mjs` — Node test suite. `tools/night_auditor_buttons.py` — Night Auditor & SemVer/Budget gate.
- `.github/workflows/release-windows-signed.yml` — Windows signed release workflow.
- Candidate dead-code dirs (audit item 8, verify before deleting): `core/`, `datasets/`, `models/`, `plugins/`, `ui/`. Versioned binary `mozok-native.exe` pending removal (audit item 8).

## 4. Closed decisions — DO NOT REOPEN
- CONCIC module REMOVED and merged: PR #4, merge commit `a1a427f` on `main` (`web/js/mozok-concic-deck.js` deleted; zero `concic` references). Do not restore.
- 10-question academic exam (`mozok-research-eval.js`) PRESERVED intact. Do not remove.
- Windows signing workflow: NO `secrets.*` in any `if:` condition. Secrets bound only in step `env:`; in-script guard skips signing cleanly (`exit 0`) when unset; temp `.pfx` cleaned in `try/finally`. Never print secret values.
- Comments: every new/changed comment in THREE formats combined — `[PT-BR]`, `[EN-GB]`, `[AI-CTX]` (`@llm-context` / `@llm-invariant`). File headers state: what NOT to change, inputs, outputs, tests.
- Version `v1.2.1+build.14` accepted by Pedro. Do not revert or re-ask.
- Old branch `antigravity/mozok-ui-audit-20261214` preserved. Do not delete branches.
- UI audit fixes (13 issues) merged via PR #3, merge commit `beff9df` (contains `2283927` + workflow fix `e37c256`).

## 5. Real pending items (do NOT decide alone)
- Clinical decision by Pedro: Braak staging vs Poewe 2017 / Scheltens 2021 descriptors in `mozok-ontology.js` / `mozok-i18n.js`.
- Native Ukrainian medical terminology review (`uk-UA` choices flagged by the agent).
- Real Authenticode signing validation on `windows-latest` (needs Pedro-triggered release/tag or `workflow_dispatch`; with and without secrets).
- `cargo test --workspace` offline blocked (uncached `image` crate); `cargo fmt --all -- --check` only.

## 6. Audit 2026-12-14 (score 6/10) — grouped corrections NOT executed (quota)
Verdict: median comments, good trilingual headers enforced by test, irregular body. Strengths: pure testable modules, accessibility, serious i18n, error handling, 2D fallback. NOT executed yet — do not redo CONCIC verification; execute this grouped list in ONE robust pass when quota allows:
1. Finish CONCIC removal confirmation (done, merged) + align README/version (`README` says v2.0 vs code `v1.2.1+build.14`).
2. Complete headers of all owned files (NOT-change/inputs/outputs/tests, like `mozok-fallback-2d.js`) + extend header test to require those items.
3. Trilingual internal comments on key uncommented functions, incl. `mozok-view-state.js` and English-only section of `mozok-i18n.js`.
4. Slice `mozok-app.js` without behavior change (extract camera, narration, pathology), tests green after each extraction; stop rule applies.
5. Replace data `innerHTML` with safe text/DOM creation; keep clearing uses (`innerHTML = ''`). Risk to eliminate, not confirmed vulnerability.
6. Name magic constants; move presentation data out of executable JS if any remains.
7. Fix version test to read the real version source (it read missing `web/package.json` on `main`); run full suite; add minimal mesh-loader and extracted-function tests.
8. Remove versioned `mozok-native.exe`; decide fate of `core/`, `datasets/`, `models/`, `plugins/`, `ui/` by proven references only, recording the decision here.

## 7. Quota rule (mandatory)
- Measure visible quota BEFORE and AFTER every Antigravity execution; report consumption to Pedro.
- ONE robust grouped prompt per execution: full context (this file), exact scope, files/references, acceptance tests, stop conditions, error handling, final report format. No small continuation prompts that restart context.
- Prefer the smallest model/effort that solves safely, per Gemini informed of current quota. Reserve strong models for hard decisions.
- If one execution consumes >10 percentage points of weekly Gemini quota, STOP, report consumption, and continue only with a more robust grouped prompt.
- Do not interrupt a running step if interrupting wastes quota.

## 8. Known commands & acceptance tests
- Text search: `grep -ri concic` (excluding `.git`) = 0 in product code, UI, SW, tests, docs.
- Syntax: `node --check` on every `web/js/*.js`, `web/sw.js`, `tests/*.mjs`.
- JSON: validate every `web/**/*.json` parses.
- Node suite: `node --test tests/*.mjs` (last verified: 21/21).
- Night Auditor: `python3 tools/night_auditor_buttons.py` (last verified: 31/31 buttons, 38/38 checks, HTML 53,967/61,440 bytes, SemVer aligned).
- Playwright E2E desktop (1366×768) + mobile (390×844) when executable (last verified: 18/18, exam 10/10 + 40/40, Atlas 45/45, 0px mobile overflow).
- NEVER run `cargo test` (offline blocked). `cargo fmt --all -- --check` only.

## 9. Final report format (Brazilian Portuguese)
1. Context created/updated: exact path and any migration.
2. Grouped items 1–8, one by one: `feito` or `pendente` with objective reason.
3. Files removed/created/changed: objective list.
4. Tests executed: command/suite and exact numbers (X/Y).
5. New HEAD: full hash on the working branch.
6. Quota consumption: measured externally before/after (agent does not measure it).
