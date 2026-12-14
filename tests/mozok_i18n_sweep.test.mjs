/**
 * [PT-BR]: Varredura automatizada de tradução (i18n) do MOZOK nos 5 idiomas (pt-BR, en-GB, es-ES, it-IT, uk-UA) com allowlist estrita de termos anatômicos latinos e DOIs, além de validação ortográfica de uk-UA.
 * [EN-GB]: Automated 5-locale translation sweep for MOZOK (pt-BR, en-GB, es-ES, it-IT, uk-UA) against the strict Latin anatomical terms & DOI allowlist, plus uk-UA standardisation checks.
 * [AI-CTX]: @llm-context: Verifies Bugs 2 and 10 across UI_I18N, PATHOLOGY_I18N, web/index.html attributes, and all four web/assets/i18n/*.json packs.
 *           @llm-invariant: Zero Portuguese leaks in non-Portuguese locales outside documented Latin anatomical terms and DOIs; Ukrainian code is standardized to 'uk-UA' with U+2019 typographic apostrophes.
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
const MozokI18n = require(path.join(WEB_DIR, 'js', 'mozok-i18n.js'));

const LOCALES = ['pt-BR', 'en-GB', 'es-ES', 'it-IT', 'uk-UA'];
const NON_PT_LOCALES = ['en-GB', 'es-ES', 'it-IT', 'uk-UA'];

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

// Strip allowlisted Latin anatomical terms and DOI strings before checking for residual Portuguese.
function stripAllowlistedTokens(text) {
    let clean = String(text || '');
    clean = clean.replace(/https?:\/\/doi\.org\/10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+/gi, ' ');
    clean = clean.replace(/DOI:\s*10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+/gi, ' ');
    for (const latin of MozokI18n.I18N_ALLOWLIST.latinAnatomicalTerms) {
        if (latin && clean.includes(latin)) {
            clean = clean.split(latin).join(' ');
        }
    }
    return clean;
}

// Portuguese-specific words/fragments that must NEVER leak into en-GB, es-ES, it-IT, or uk-UA.
const PORTUGUESE_LEAK_PATTERNS = [
    /\bFerramentas\b/i,
    /\bEscala\b/i, // note: allowed in es-ES ("Escala:"), checked per-locale below
    /\bAusentes\b/i, // note: allowed in es-ES ("Ausentes"), checked per-locale below
    /\bSaudável\b/i,
    /\bRestaurar\s+Tecido\b/i,
    /\bIsolar\s+Peça\b/i,
    /\bCentralizar\b/i,
    /\bApresentação\b/i,
    /\bCorrelação\b/i,
    /\bNeurotransmissores\b/i,
    /\bSíntese\b/i,
    /\bFunções\b/i,
    /\bCórtex\b/i,
    /\bNeurônios?\b/i,
    /\bAxônio\b/i,
    /\bNúcleo\b/i, // allowed in es-ES, checked per-locale below
    /\bMedula\s+Espinhal\b/i,
    /\bTronco\s+Encefálico\b/i,
    /\bLobo\s+Frontal\b/i,
    /\bDoença\s+de\b/i,
    /\bEsclerose\b/i,
    /\bDesmielinização\b/i,
    /\bBiomarcadores\b/i, // allowed in es-ES, checked per-locale below
    /\bTela\s+Cheia\b/i,
    /\bFechar\b/i,
    /\bBuscar\b/i, // allowed in es-ES, checked per-locale below
    /\bSelecionar\b/i,
    /\bNenhuma\s+estrutura\b/i,
    /\bTroclear\b/i, // allowed in es-ES, checked per-locale below
    /\bCrânio\b/i,
    /\bPés\b/i,
    /\bEncéfalo\b/i // allowed in es-ES, checked per-locale below
];

// Per-locale forbidden Portuguese leaks (accounting for genuine Spanish/Italian cognates)
const STRICT_LEAKS_BY_LOCALE = {
    'en-GB': [
        /\bFerramentas\b/i, /\bEscala\b/i, /\bAusentes\b/i, /\bSaudável\b/i, /\bRestaurar\b/i,
        /\bIsolar\b/i, /\bCentralizar\b/i, /\bApresentação\b/i, /\bCorrelação\b/i, /\bNeurotransmissores\b/i,
        /\bSíntese\b/i, /\bFunções\b/i, /\bCórtex\b/i, /\bNeurônios?\b/i, /\bAxônio\b/i, /\bNúcleo\b/i,
        /\bDoença\b/i, /\bEsclerose\b/i, /\bDesmielinização\b/i, /\bBiomarcadores\b/i, /\bTela\s+Cheia\b/i,
        /\bFechar\b/i, /\bBuscar\b/i, /\bSelecionar\b/i, /\bTroclear\b/i, /\bCrânio\b/i, /\bEncéfalo\b/i,
        /\bSNP\b/, /\bACM\b/, /\bFisiológico\b/i, /\bCâmera\b/i, /\bIdioma\b/i
    ],
    'es-ES': [
        /\bFerramentas\b/i, /\bSaudável\b/i, /\bPeça\b/i, /\bApresentação\b/i, /\bCorrelação\b/i,
        /\bNeurotransmissores\b/i, /\bSíntese\b/i, /\bFunções\b/i, /\bNeurônios?\b/i, /\bAxônio\b/i,
        /\bDoença\b/i, /\bEsclerose\b/i, /\bDesmielinização\b/i, /\bTela\s+Cheia\b/i, /\bFechar\b/i,
        /\bSelecionar\b/i, /\bNenhuma\b/i, /\bCrânio\b/i, /\bCâmera\b/i, /\bCérebro\b/i, /\bEspinhal\b/i
    ],
    'it-IT': [
        /\bFerramentas\b/i, /\bEscala\b/i, /\bAusentes\b/i, /\bSaudável\b/i, /\bRestaurar\b/i,
        /\bIsolar\b/i, /\bCentralizar\b/i, /\bApresentação\b/i, /\bCorrelação\b/i, /\bNeurotransmissores\b/i,
        /\bSíntese\b/i, /\bFunções\b/i, /\bCórtex\b/i, /\bNeurônios?\b/i, /\bAxônio\b/i, /\bNúcleo\b/i,
        /\bDoença\b/i, /\bEsclerose\b/i, /\bDesmielinização\b/i, /\bTela\s+Cheia\b/i, /\bFechar\b/i,
        /\bBuscar\b/i, /\bSelecionar\b/i, /\bNenhuma\b/i, /\bTroclear\b/i, /\bCrânio\b/i, /\bCâmera\b/i,
        /\bprojeto\b/i, /\bentrega\b/i
    ],
    'uk-UA': [
        /\bFerramentas\b/i, /\bEscala\b/i, /\bAusentes\b/i, /\bSaudável\b/i, /\bRestaurar\b/i,
        /\bIsolar\b/i, /\bCentralizar\b/i, /\bApresentação\b/i, /\bCorrelação\b/i, /\bNeurotransmissores\b/i,
        /\bSíntese\b/i, /\bFunções\b/i, /\bCórtex\b/i, /\bNeurônios?\b/i, /\bAxônio\b/i, /\bNúcleo\b/i,
        /\bDoença\b/i, /\bEsclerose\b/i, /\bDesmielinização\b/i, /\bTela\s+Cheia\b/i, /\bFechar\b/i,
        /\bBuscar\b/i, /\bSelecionar\b/i, /\bNenhuma\b/i, /\bTroclear\b/i, /\bCrânio\b/i, /\bCâmera\b/i,
        /\bSNP\b/, /\bLCR\b/, /\bACM\b/, /ентрено/i, /гліфатич/i, /мозокового\s+тіла/i
    ]
};

test('I18N_ALLOWLIST strictly contains Terminologia Anatomica Latin terms and valid DOI matcher', () => {
    const allow = MozokI18n.I18N_ALLOWLIST;
    assert.ok(allow && allow.doiPattern instanceof RegExp);
    assert.ok(Array.isArray(allow.latinAnatomicalTerms) && allow.latinAnatomicalTerms.length >= 100);
    assert.equal(allow.doiPattern.test('https://doi.org/10.1016/j.neuroimage.2009.04.041'), true);
    assert.equal(allow.doiPattern.test('DOI: 10.1016/S0140-6736(20)32205-4 ↗'), true);
    assert.equal(allow.doiPattern.test('Ferramentas'), false);
});

test('All data-i18n* keys in web/index.html exist and are non-empty across all 5 locales', () => {
    const html = fs.readFileSync(path.join(WEB_DIR, 'index.html'), 'utf8');
    const attrRe = /data-i18n(?:-(?:html|aria|title))?=["']([a-z0-9_]+)["']/gi;
    const keys = new Set();
    let match;
    while ((match = attrRe.exec(html)) !== null) {
        keys.add(match[1]);
    }
    assert.ok(keys.size >= 80, `Expected at least 80 i18n attributes in index.html, found ${keys.size}`);

    const ptKeys = Object.keys(MozokI18n.UI_I18N['pt-BR']);
    for (const lang of LOCALES) {
        const dict = MozokI18n.UI_I18N[lang];
        assert.ok(dict, `Missing UI_I18N dictionary for ${lang}`);
        for (const k of keys) {
            assert.ok(typeof dict[k] === 'string' && dict[k].trim().length > 0, `Missing/empty HTML key "${k}" in ${lang}`);
        }
        for (const k of ptKeys) {
            assert.ok(typeof dict[k] === 'string' && dict[k].trim().length > 0, `Missing/empty UI_I18N key "${k}" in ${lang}`);
        }
    }
});

test('UI_I18N and PATHOLOGY_I18N have zero residual Portuguese leaks across non-PT locales', () => {
    const leaks = [];
    for (const lang of NON_PT_LOCALES) {
        const patterns = STRICT_LEAKS_BY_LOCALE[lang];
        const uiDict = MozokI18n.UI_I18N[lang];
        for (const [key, val] of Object.entries(uiDict)) {
            // about_intro_html mentions Ukrainian etymology and Kant motto; skip HTML tags
            const textOnly = stripAllowlistedTokens(String(val).replace(/<[^>]+>/g, ' '));
            for (const rx of patterns) {
                if (rx.test(textOnly)) {
                    leaks.push(`UI_I18N[${lang}].${key} matched ${rx}: "${val}"`);
                }
            }
        }
        const pathDict = MozokI18n.PATHOLOGY_I18N[lang];
        assert.ok(pathDict, `Missing PATHOLOGY_I18N for ${lang}`);
        for (const diseaseKey of Object.keys(MozokI18n.PATHOLOGY_I18N['pt-BR'])) {
            const entry = pathDict[diseaseKey];
            assert.ok(entry && entry.stage && entry.note && entry.abetaTau && entry.nflPrion && entry.ocb,
                `Incomplete PATHOLOGY_I18N[${lang}].${diseaseKey}`);
            for (const [field, val] of Object.entries(entry)) {
                const clean = stripAllowlistedTokens(val);
                for (const rx of patterns) {
                    if (rx.test(clean)) {
                        leaks.push(`PATHOLOGY_I18N[${lang}].${diseaseKey}.${field} matched ${rx}: "${val}"`);
                    }
                }
            }
        }
    }
    assert.deepEqual(leaks, [], `Portuguese leaks detected:\n${leaks.join('\n')}`);
});

test('All 4 JSON packs cover all 45 macro + 9 neuron entries with localized neurotransmitters and zero leaks', () => {
    const dataApi = loadOntologyData();
    const expectedIds = [
        ...dataApi.MOZOK_ONTOLOGY.map((i) => i.id),
        ...Object.keys(dataApi.NEURON_PARTS_META)
    ];

    const leaks = [];
    for (const lang of NON_PT_LOCALES) {
        const packPath = path.join(WEB_DIR, 'assets', 'i18n', `${lang}.json`);
        const pack = JSON.parse(fs.readFileSync(packPath, 'utf8'));
        const patterns = STRICT_LEAKS_BY_LOCALE[lang];

        for (const id of expectedIds) {
            const entry = pack[id];
            assert.ok(entry, `Missing entry ${id} in ${lang}.json`);
            assert.ok(entry.name && entry.badge && entry.summary && entry.clinical, `Incomplete fields for ${id} in ${lang}.json`);
            assert.ok(Array.isArray(entry.functions) && entry.functions.length > 0, `Missing functions for ${id} in ${lang}.json`);
            assert.ok(Array.isArray(entry.neurotransmitters) && entry.neurotransmitters.length > 0, `Missing neurotransmitters for ${id} in ${lang}.json`);

            const fields = [
                ['name', entry.name],
                ['badge', entry.badge],
                ['summary', entry.summary],
                ['clinical', entry.clinical],
                ...entry.functions.map((f, idx) => [`functions[${idx}]`, f]),
                ...entry.neurotransmitters.map((n, idx) => [`neurotransmitters[${idx}]`, n])
            ];
            for (const [fieldName, value] of fields) {
                const clean = stripAllowlistedTokens(value);
                for (const rx of patterns) {
                    if (rx.test(clean)) {
                        leaks.push(`${lang}.json[${id}].${fieldName} matched ${rx}: "${value}"`);
                    }
                }
            }
        }
    }
    assert.deepEqual(leaks, [], `JSON pack leaks detected:\n${leaks.join('\n')}`);
});

test('Ukrainian (uk-UA) BCP-47 code standardization and apostrophe normalization (U+2019)', () => {
    const html = fs.readFileSync(path.join(WEB_DIR, 'index.html'), 'utf8');
    // Language selector must use standardized uk-UA, never uppercase UK-UA
    assert.match(html, /value=["']uk-UA["'][^>]*>[^<]*uk-UA/, 'Expected uk-UA label on #lang-select option');
    assert.doesNotMatch(html, />\s*[^<]*\bUK-UA\b/, 'Found non-standard uppercase UK-UA in index.html');

    // Zero straight apostrophes (') inside Ukrainian words across UI_I18N, PATHOLOGY_I18N, uk-UA.json, and intro script
    const straightAposInCyrillic = /[\u0400-\u04FF]'[\u0400-\u04FF]/;
    const ukPackText = fs.readFileSync(path.join(WEB_DIR, 'assets', 'i18n', 'uk-UA.json'), 'utf8');
    assert.doesNotMatch(ukPackText, straightAposInCyrillic, 'Found straight apostrophe in Ukrainian word inside uk-UA.json');

    for (const [k, v] of Object.entries(MozokI18n.UI_I18N['uk-UA'])) {
        assert.doesNotMatch(String(v), straightAposInCyrillic, `Straight apostrophe in UI_I18N['uk-UA'].${k}`);
    }
    for (const [k, obj] of Object.entries(MozokI18n.PATHOLOGY_I18N['uk-UA'])) {
        for (const [f, v] of Object.entries(obj)) {
            assert.doesNotMatch(String(v), straightAposInCyrillic, `Straight apostrophe in PATHOLOGY_I18N['uk-UA'].${k}.${f}`);
        }
    }
    const introJs = fs.readFileSync(path.join(WEB_DIR, 'js', 'mozok-intro-cinematic.js'), 'utf8');
    assert.doesNotMatch(introJs, straightAposInCyrillic, 'Straight apostrophe in Ukrainian string inside mozok-intro-cinematic.js');
});
