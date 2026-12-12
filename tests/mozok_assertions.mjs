/**
 * [PT-BR]: Suíte automatizada de asserções do MOZOK (Atlas 45/45, MozokSeverity, acessibilidade, integridade Kantiana e zero dependências locais).
 * [EN-GB]: Automated MOZOK assertion suite (45/45 Atlas, MozokSeverity, accessibility, Kantian integrity, and zero local backend dependencies).
 * [AI-CTX]: @llm-context: Node 22 native test runner (node --test) gate validating web runtime invariants without browser overhead.
 *           @llm-invariant: Enforces 45/45 Atlas parity, >=70/40-69/<40 severity tiers, hidden+inert popup discipline, zero local loopback refs in web/, and unified SemVer 1.2.0+build.13.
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
const MozokSeverity = require(path.join(WEB_DIR, 'js', 'mozok-severity.js'));

function readUtf8(relPath) {
    return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function collectWebTextFiles() {
    const allowedExt = new Set(['.html', '.js', '.css', '.json', '.xml', '.txt']);
    const out = [];
    function walk(dir) {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name);
            const rel = path.relative(ROOT, full).replace(/\\/g, '/');
            if (rel === 'web/js/vendor' || rel === 'web/assets/audio') continue;
            if (entry.isDirectory()) {
                walk(full);
            } else if (entry.isFile() && allowedExt.has(path.extname(entry.name).toLowerCase())) {
                out.push({ rel, full });
            }
        }
    }
    walk(WEB_DIR);
    return out;
}

function extractOpeningTagById(html, id) {
    const escapedId = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`<([a-zA-Z0-9-]+)\\b[^>]*\\bid=["']${escapedId}["'][^>]*>`, 'i');
    const match = html.match(re);
    assert.ok(match, `Missing opening tag for #${id} in web/index.html`);
    return match[0];
}

function findDuplicateTopLevelSelectors(cssText) {
    const clean = cssText.replace(/\/\*[\s\S]*?\*\//g, '');
    const seen = new Set();
    const dupes = [];
    let depth = 0;
    let buf = '';
    for (let i = 0; i < clean.length; i++) {
        const ch = clean[i];
        if (ch === '{') {
            if (depth === 0) {
                const rawSel = buf.trim().replace(/\s+/g, ' ');
                if (rawSel && !rawSel.startsWith('@')) {
                    if (seen.has(rawSel)) {
                        dupes.push(rawSel);
                    } else {
                        seen.add(rawSel);
                    }
                }
            }
            depth += 1;
            buf = '';
        } else if (ch === '}') {
            depth = Math.max(0, depth - 1);
            buf = '';
        } else if (depth === 0) {
            buf += ch;
        }
    }
    return dupes;
}

test('Atlas 45/45 completeness and filter/search parity', () => {
    const ontologyCode = readUtf8('web/js/mozok-ontology.js');
    const sandbox = {
        console,
        Map,
        Set,
        Array,
        Object,
        String,
        Number,
        Math
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    sandbox.self = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(ontologyCode, sandbox, { filename: 'mozok-ontology.js' });

    const dataApi = sandbox.MozokData;
    assert.ok(dataApi, 'MozokData should be exported onto window');
    assert.equal(dataApi.MOZOK_ONTOLOGY.length, 45, 'MOZOK_ONTOLOGY must contain all 45 structures');
    assert.equal(dataApi.ontologyMap.size, 45, 'ontologyMap must index all 45 unique structures');

    const ids = new Set();
    for (const item of dataApi.MOZOK_ONTOLOGY) {
        assert.ok(item.id && typeof item.id === 'string', 'Every atlas item requires a string id');
        assert.ok(!ids.has(item.id), `Duplicate ontology id: ${item.id}`);
        ids.add(item.id);
        assert.ok(item.name && item.latin && item.category && item.summary && item.clinical, `Missing metadata fields on ${item.id}`);
    }

    const filterAtlas = (cat, query) => {
        const q = String(query || '').trim().toLowerCase();
        return dataApi.MOZOK_ONTOLOGY.filter((item) => {
            const catOk = cat === 'ALL' || item.category === cat;
            const searchOk = !q ||
                item.name.toLowerCase().includes(q) ||
                item.latin.toLowerCase().includes(q) ||
                item.summary.toLowerCase().includes(q) ||
                item.clinical.toLowerCase().includes(q);
            return catOk && searchOk;
        });
    };

    assert.equal(filterAtlas('ALL', '').length, 45);
    assert.ok(filterAtlas('CORTEX_CEREBELLUM', '').length > 0);
    const cerebelMatches = filterAtlas('ALL', 'cerebel');
    assert.ok(cerebelMatches.length >= 1 && cerebelMatches.length < 45);
    assert.ok(cerebelMatches.some((item) => item.id === 'CEREBELLUM'));
});

test('MozokSeverity enforces clinical thresholds (>=70, 40-69, <40) and Kantian healthy guard', () => {
    const healthyAt75 = MozokSeverity.classifySeverity(75, 'HEALTHY');
    assert.equal(healthyAt75.percent, 0);
    assert.equal(healthyAt75.normalized, 0);
    assert.equal(healthyAt75.tier, 'healthy');
    assert.equal(healthyAt75.isHealthy, true);
    assert.equal(healthyAt75.sliderDisabled, true);
    assert.equal(healthyAt75.restoreDisabled, true);
    assert.equal(healthyAt75.severityText, '0% (Basal)');

    for (const criticalPct of [70, 85, 100]) {
        const res = MozokSeverity.classifySeverity(criticalPct, 'ISCHEMIC_STROKE');
        assert.equal(res.tier, 'critical', `Expected critical tier at ${criticalPct}%`);
        assert.equal(res.badgeLabel, 'CRÍTICO');
        assert.equal(res.isHealthy, false);
        assert.equal(res.sliderDisabled, false);
        assert.equal(res.restoreDisabled, false);
    }

    for (const warnPct of [40, 55, 69]) {
        const res = MozokSeverity.classifySeverity(warnPct, 'ALZHEIMER');
        assert.equal(res.tier, 'warning', `Expected warning tier at ${warnPct}%`);
        assert.equal(res.badgeLabel, 'ALERTA');
        assert.equal(res.isHealthy, false);
    }

    for (const mildPct of [0, 25, 39]) {
        const res = MozokSeverity.classifySeverity(mildPct, 'PARKINSON');
        assert.equal(res.tier, 'healthy', `Expected healthy/mild tier at ${mildPct}%`);
        assert.equal(res.badgeLabel, 'LEVE / ESTÁVEL');
        assert.equal(res.isHealthy, false);
    }

    const fromUnit = MozokSeverity.classifySeverity(0.85, 'ISCHEMIC_STROKE', true);
    assert.equal(fromUnit.percent, 85);
    assert.equal(fromUnit.tier, 'critical');

    const clampedNaN = MozokSeverity.classifySeverity(Number.NaN, 'ALZHEIMER');
    assert.equal(clampedNaN.percent, 0);
    assert.equal(clampedNaN.tier, 'healthy');
});

test('Zero local loopback, port 8090, or backend API references in web/', () => {
    const forbidden = /127\.0\.0\.1|localhost|:8090|\/api\//i;
    const offending = [];
    for (const { rel, full } of collectWebTextFiles()) {
        const text = fs.readFileSync(full, 'utf8');
        if (forbidden.test(text)) {
            offending.push(rel);
        }
    }
    assert.deepEqual(offending, [], `Unexpected local/backend references found in: ${offending.join(', ')}`);
});

test('Popup accessibility, ARIA/landmarks, and progressive disclosure defaults in web/index.html', () => {
    const html = readUtf8('web/index.html');
    const noComments = html.replace(/<!--[\s\S]*?-->/g, '');

    const h1Count = (noComments.match(/<h1[\s>]/gi) || []).length;
    assert.equal(h1Count, 1, 'Expected exactly one <h1> in web/index.html');

    const popupTag = extractOpeningTagById(noComments, 'anatomical-popup-3d');
    assert.match(popupTag, /\bhidden\b/i);
    assert.match(popupTag, /\binert\b/i);
    assert.match(popupTag, /aria-hidden=["']true["']/i);
    assert.match(popupTag, /tabindex=["']-1["']/i);
    assert.match(popupTag, /role=["']dialog["']/i);

    const moreMenuTag = extractOpeningTagById(noComments, 'topbar-more-menu');
    assert.match(moreMenuTag, /\bhidden\b/i);
    assert.match(moreMenuTag, /\binert\b/i);

    const sliderTag = extractOpeningTagById(noComments, 'pathology-severity-slider');
    assert.match(sliderTag, /\bmin=["']0["']/i);
    assert.match(sliderTag, /\bmax=["']100["']/i);
    assert.match(sliderTag, /\bvalue=["']0["']/i);
    assert.match(sliderTag, /\bdisabled\b/i);

    const disclosures = [
        'pathology-evidence-details',
        'sec-summary-details',
        'sec-functions-details',
        'sec-neurotransmitters-details',
        'sec-clinical-details'
    ];
    for (const id of disclosures) {
        const tag = extractOpeningTagById(noComments, id);
        assert.match(tag, /^<details\b/i, `#${id} must use native <details>`);
        assert.doesNotMatch(tag, /\sopen(?:\s|=|>)/i, `#${id} must start collapsed`);
    }
});

test('Kantian deontology integrity (no fabricated scores, consent defaults, or placeholder IDs)', () => {
    const html = readUtf8('web/index.html');
    const evalJs = readUtf8('web/js/mozok-research-eval.js');

    assert.doesNotMatch(html, /ESTACIO-PSI-001/);
    assert.doesNotMatch(evalJs, /ESTACIO-PSI-001/);
    assert.doesNotMatch(html, /Pedro\s*&\s*Gyz/);
    assert.doesNotMatch(extractOpeningTagById(html, 'res-tcle-consent'), /\bchecked\b/i);
    assert.doesNotMatch(evalJs, /oIdx\s*===\s*item\.ans/);
});

test('Trilingual [PT-BR]/[EN-GB]/[AI-CTX] headers present across owned files', () => {
    const nonVendorJs = fs.readdirSync(path.join(WEB_DIR, 'js'))
        .filter((f) => f.endsWith('.js'))
        .map((f) => `web/js/${f}`);

    const files = [
        'web/index.html',
        'web/sw.js',
        'web/css/mozok.css',
        ...nonVendorJs,
        'tools/night_auditor_buttons.py',
        '.github/workflows/web-pages.yml',
        'rust/mozok-native/src/main.rs',
        'tests/mozok_assertions.mjs'
    ];

    const missing = [];
    for (const rel of files) {
        const head40 = readUtf8(rel).split(/\r?\n/).slice(0, 40).join('\n');
        const required = ['[PT-BR]', '[EN-GB]', '[AI-CTX]', '@llm-context', '@llm-invariant'];
        const lacks = required.filter((tok) => !head40.includes(tok));
        if (lacks.length > 0) {
            missing.push(`${rel} (missing: ${lacks.join(', ')})`);
        }
    }
    assert.deepEqual(missing, [], `Files missing trilingual headers:\n${missing.join('\n')}`);
});

test('CSS has zero duplicate top-level selectors and Service Worker cache policy is intentional', () => {
    const cssText = readUtf8('web/css/mozok.css');
    const dupes = findDuplicateTopLevelSelectors(cssText);
    assert.deepEqual(dupes, [], `Duplicate top-level CSS selectors: ${dupes.join(', ')}`);

    const swText = readUtf8('web/sw.js');
    assert.ok(swText.includes("k.startsWith('mozok-') && k !== CACHE_NAME"));
    assert.ok(swText.includes('./js/mozok-severity.js'));
    assert.doesNotMatch(swText, /no-store/i);
});

test('Unified SemVer 2.0.0+build.N coherence across manifests', () => {
    const version = readUtf8('VERSION').trim();
    const match = version.match(/^(\d+\.\d+\.\d+)\+build\.(\d+)$/);
    assert.ok(match, `Invalid SemVer in VERSION: ${version}`);
    const shortVer = match[1];
    const swCache = `mozok-v${version.replace('+', '-')}`;

    assert.ok(readUtf8('Cargo.toml').includes(`version = "${version}"`), 'Cargo.toml version mismatch');
    const verJson = JSON.parse(readUtf8('web/version.json'));
    assert.equal(verJson.version, version, 'web/version.json mismatch');
    const manifest = JSON.parse(readUtf8('web/manifest.json'));
    assert.equal(manifest.version_name, version, 'web/manifest.json version_name mismatch');
    assert.ok(manifest.name.includes(`v${shortVer}`), 'web/manifest.json short version mismatch');
    assert.ok(readUtf8('web/sw.js').includes(swCache), 'web/sw.js cache version mismatch');
    assert.ok(readUtf8('web/index.html').includes(version), 'web/index.html missing unified version');
    const runBat = readUtf8('run.bat');
    assert.ok(runBat.includes(`MOZOK v${version}`), 'run.bat missing unified version');
});
