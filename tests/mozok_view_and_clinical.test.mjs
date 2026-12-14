/**
 * [PT-BR]: Testes unitários da máquina de estados de visualização/camadas (MozokViewState) e coerência clínica/severidade multilíngue (MozokSeverity + PATHOLOGY_PROFILES).
 * [EN-GB]: Unit tests for the exclusive view-mode & anatomical layer state machine (MozokViewState) and multilingual clinical/severity coherence (MozokSeverity + PATHOLOGY_PROFILES).
 * [AI-CTX]: @llm-context: Verifies Bugs 4, 8, 11, and 13 deterministically in Node without browser dependencies.
 *           @llm-invariant: Exactly one view mode is active/aria-pressed at any time; layers toggle orthogonally; resetHome restores EXTERNAL + layers off; ALS 75% uses coherent critical red; Parkinson's/Alzheimer's avoid unexplained Braak claims.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const WEB_DIR = path.join(ROOT, 'web');

const require = createRequire(import.meta.url);
const MozokViewState = require(path.join(WEB_DIR, 'js', 'mozok-view-state.js'));
const MozokSeverity = require(path.join(WEB_DIR, 'js', 'mozok-severity.js'));
const MozokI18n = require(path.join(WEB_DIR, 'js', 'mozok-i18n.js'));

function loadOntologyData() {
    const code = fs.readFileSync(path.join(WEB_DIR, 'js', 'mozok-ontology.js'), 'utf8');
    const sandbox = { console, Map, Set, Array, Object, String, Number, Math };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    sandbox.self = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(code, sandbox, { filename: 'mozok-ontology.js' });
    return sandbox.MozokData;
}

const MODE_BUTTON_IDS = ['btn-view-external', 'btn-view-xray', 'btn-view-vascular', 'btn-view-micro'];

function assertSingleActiveMode(state, expectedButtonId) {
    const states = MozokViewState.getButtonStates(state);
    const pressedModes = MODE_BUTTON_IDS.filter((id) => states[id].ariaPressed === 'true');
    const activeModes = MODE_BUTTON_IDS.filter((id) => states[id].active);
    assert.deepEqual(pressedModes, [expectedButtonId], `Expected only ${expectedButtonId} aria-pressed="true", got ${pressedModes.join(', ')}`);
    assert.deepEqual(activeModes, [expectedButtonId], `Expected only ${expectedButtonId} active, got ${activeModes.join(', ')}`);
}

test('MozokViewState enforces mutually exclusive view modes vs toggleable anatomical layers', () => {
    let state = MozokViewState.createInitialState();
    assertSingleActiveMode(state, 'btn-view-external');
    assert.equal(MozokViewState.getButtonStates(state)['btn-meninges'].ariaPressed, 'false');
    assert.equal(MozokViewState.getButtonStates(state)['btn-body-shell'].ariaPressed, 'false');

    // Switch through XRAY -> VASCULAR -> EXTERNAL
    state = MozokViewState.setViewMode(state, 'XRAY');
    assertSingleActiveMode(state, 'btn-view-xray');

    // Toggle Meninges ON while in XRAY: both XRAY mode and Meninges layer stay consistent
    state = MozokViewState.toggleLayer(state, 'meninges');
    assertSingleActiveMode(state, 'btn-view-xray');
    assert.equal(MozokViewState.getButtonStates(state)['btn-meninges'].ariaPressed, 'true');

    // Switch to VASCULAR: XRAY turns off, VASCULAR turns on, Meninges layer stays independent
    state = MozokViewState.setViewMode(state, 'VASCULAR');
    assertSingleActiveMode(state, 'btn-view-vascular');
    assert.equal(MozokViewState.getButtonStates(state)['btn-meninges'].ariaPressed, 'true');

    // Toggle Body Shell ON
    state = MozokViewState.toggleLayer(state, 'bodyShell');
    assert.equal(MozokViewState.getButtonStates(state)['btn-body-shell'].ariaPressed, 'true');

    // Enter MICROCOSMOS: clears macro layers so contradictory states never accumulate
    state = MozokViewState.setViewMode(state, 'MICROCOSMOS');
    assertSingleActiveMode(state, 'btn-view-micro');
    assert.equal(MozokViewState.getButtonStates(state)['btn-meninges'].ariaPressed, 'false');
    assert.equal(MozokViewState.getButtonStates(state)['btn-body-shell'].ariaPressed, 'false');

    // Enabling Meninges from MICROCOSMOS exits MICROCOSMOS back to EXTERNAL
    state = MozokViewState.toggleLayer(state, 'meninges', true);
    assertSingleActiveMode(state, 'btn-view-external');
    assert.equal(MozokViewState.getButtonStates(state)['btn-meninges'].ariaPressed, 'true');
});

test('MozokViewState.resetHome cleanly exits Microcosmos, Meninges, BodyShell, and Isolation', () => {
    let state = MozokViewState.createInitialState();
    state = MozokViewState.toggleLayer(state, 'meninges', true);
    state = MozokViewState.toggleLayer(state, 'bodyShell', true);
    state = MozokViewState.toggleIsolate(state, 'HIPPOCAMPUS');
    assert.equal(state.isolatedId, 'HIPPOCAMPUS');
    assert.equal(MozokViewState.getButtonStates(state)['btn-isolate-piece'].ariaPressed, 'true');

    // Also test resetHome directly from MICROCOSMOS
    const microState = MozokViewState.setViewMode(state, 'MICROCOSMOS');
    assertSingleActiveMode(microState, 'btn-view-micro');

    const home = MozokViewState.resetHome();
    assertSingleActiveMode(home, 'btn-view-external');
    const btns = MozokViewState.getButtonStates(home);
    assert.equal(btns['btn-meninges'].ariaPressed, 'false');
    assert.equal(btns['btn-body-shell'].ariaPressed, 'false');
    assert.equal(btns['btn-isolate-piece'].ariaPressed, 'false');
    assert.equal(home.isolatedId, null);
});

test('Isolate button uses dedicated btn_show_all label and never duplicates btn_restore', () => {
    const appJs = fs.readFileSync(path.join(WEB_DIR, 'js', 'mozok-app.js'), 'utf8');
    assert.doesNotMatch(appJs, /hudDict\.btn_restore/, 'Isolate handlers must not reuse btn_restore');
    for (const lang of ['pt-BR', 'en-GB', 'es-ES', 'it-IT', 'uk-UA']) {
        const dict = MozokI18n.UI_I18N[lang];
        assert.ok(dict.btn_show_all, `Missing btn_show_all in ${lang}`);
        assert.ok(dict.btn_restore, `Missing btn_restore in ${lang}`);
        assert.notEqual(dict.btn_show_all, dict.btn_restore, `btn_show_all must differ from btn_restore in ${lang}`);
    }
});

test('Clinical severity color/label coherence across 5 locales and grounded Parkinson/Alzheimer profiles', () => {
    const dataApi = loadOntologyData();

    // Healthy state renders emerald green
    const healthy = MozokSeverity.classifySeverity(0, 'HEALTHY', false, 'pt-BR');
    assert.equal(healthy.tier, 'healthy');
    assert.equal(healthy.color, '#34d399');
    assert.equal(healthy.barColor, '#34d399');
    assert.equal(healthy.traceColor, '#34d399');
    assert.equal(dataApi.PATHOLOGY_PROFILES.HEALTHY.color, '#34d399');

    // ALS/ELA at 75% uses coherent critical red (never mixed orange bar/trace with red text)
    const als75 = MozokSeverity.classifySeverity(75, 'ALS', false, 'pt-BR');
    assert.equal(als75.tier, 'critical');
    assert.equal(als75.badgeLabel, 'CRÍTICO');
    assert.equal(als75.color, '#fb7185');
    assert.equal(als75.barColor, '#f43f5e');
    assert.equal(als75.traceColor, '#fb7185');

    // Warning tier (55%) uses coherent amber/yellow across text/bar/trace
    const warn55 = MozokSeverity.classifySeverity(55, 'PARKINSON', false, 'en-GB');
    assert.equal(warn55.tier, 'warning');
    assert.equal(warn55.badgeLabel, 'WARNING');
    assert.equal(warn55.color, '#fde047');
    assert.equal(warn55.barColor, '#facc15');
    assert.equal(warn55.traceColor, '#facc15');

    // Multilingual severity labels verified for all 5 locales
    const expectedCritical = {
        'pt-BR': 'CRÍTICO',
        'en-GB': 'CRITICAL',
        'es-ES': 'CRÍTICO',
        'it-IT': 'CRITICO',
        'uk-UA': 'КРИТИЧНИЙ'
    };
    for (const [lang, expected] of Object.entries(expectedCritical)) {
        const res = MozokSeverity.classifySeverity(75, 'ALS', false, lang);
        assert.equal(res.badgeLabel, expected, `Unexpected critical label for ${lang}`);
        const basal = MozokSeverity.classifySeverity(0, 'HEALTHY', false, lang);
        assert.ok(basal.severityText.startsWith('0%'), `Expected 0% basal text for ${lang}`);
    }

    // Parkinson's and Alzheimer's stage strings must not present unexplained static Braak claims
    assert.doesNotMatch(dataApi.PATHOLOGY_PROFILES.PARKINSON.stage, /Braak/i);
    assert.doesNotMatch(dataApi.PATHOLOGY_PROFILES.ALZHEIMER.stage, /Braak/i);
    for (const lang of ['pt-BR', 'en-GB', 'es-ES', 'it-IT', 'uk-UA']) {
        const pd = MozokI18n.getPathologyStrings('PARKINSON', lang);
        const ad = MozokI18n.getPathologyStrings('ALZHEIMER', lang);
        assert.doesNotMatch(pd.stage, /Braak/i, `Unexplained Braak claim in PARKINSON (${lang})`);
        assert.doesNotMatch(ad.stage, /Braak/i, `Unexplained Braak claim in ALZHEIMER (${lang})`);
    }
});
