/**
 * [PT-BR]: Máquina de estados determinística dos modos de visualização exclusivos e camadas anatômicas alternáveis do MOZOK (v1.2.1+build.14).
 * [EN-GB]: Deterministic state machine separating mutually exclusive view modes from toggleable anatomical layers for MOZOK (v1.2.1+build.14).
 * [AI-CTX]: @llm-context: Centralizes viewMode ('EXTERNAL' | 'XRAY' | 'VASCULAR' | 'MICROCOSMOS'), anatomical layers (meninges, bodyShell), isolation, and Center/Home reset into pure transitions testable in Node and browser.
 *           @llm-invariant: Exactly one viewMode button is active/aria-pressed="true" at any time; entering MICROCOSMOS clears macro layers; resetHome() restores EXTERNAL, layers=false, isolatedId=null.
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.MozokViewState = factory();
    }
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
    'use strict';

    const VIEW_MODES = Object.freeze(['EXTERNAL', 'XRAY', 'VASCULAR', 'MICROCOSMOS']);
    const LAYER_KEYS = Object.freeze(['meninges', 'bodyShell']);

    function createInitialState() {
        return {
            viewMode: 'EXTERNAL',
            layers: {
                meninges: false,
                bodyShell: false
            },
            isolatedId: null
        };
    }

    function cloneState(state) {
        const base = state || createInitialState();
        const mode = VIEW_MODES.includes(base.viewMode) ? base.viewMode : 'EXTERNAL';
        return {
            viewMode: mode,
            layers: {
                meninges: Boolean(base.layers && base.layers.meninges),
                bodyShell: Boolean(base.layers && base.layers.bodyShell)
            },
            isolatedId: base.isolatedId ? String(base.isolatedId) : null
        };
    }

    function setViewMode(state, mode) {
        const next = cloneState(state);
        const normalized = String(mode || 'EXTERNAL').toUpperCase();
        next.viewMode = VIEW_MODES.includes(normalized) ? normalized : 'EXTERNAL';
        next.isolatedId = null;
        if (next.viewMode === 'MICROCOSMOS') {
            next.layers.meninges = false;
            next.layers.bodyShell = false;
        }
        return next;
    }

    function toggleLayer(state, layerKey, forceValue) {
        const next = cloneState(state);
        if (!LAYER_KEYS.includes(layerKey)) return next;
        const desired = (typeof forceValue === 'boolean') ? forceValue : !next.layers[layerKey];
        if (desired && next.viewMode === 'MICROCOSMOS') {
            next.viewMode = 'EXTERNAL';
            next.isolatedId = null;
        }
        next.layers[layerKey] = desired;
        return next;
    }

    function toggleIsolate(state, structureId) {
        const next = cloneState(state);
        if (!structureId) {
            next.isolatedId = null;
            if (next.viewMode === 'MICROCOSMOS') next.viewMode = 'EXTERNAL';
            return next;
        }
        if (next.viewMode === 'MICROCOSMOS') {
            next.viewMode = 'EXTERNAL';
        }
        if (next.isolatedId === structureId) {
            next.isolatedId = null;
            next.viewMode = 'EXTERNAL';
        } else {
            next.isolatedId = String(structureId);
            if (next.isolatedId === 'MENINGES_DURA_ARACHNOID_PIA') {
                next.layers.meninges = true;
            }
        }
        return next;
    }

    function resetHome() {
        return createInitialState();
    }

    function getButtonStates(state) {
        const s = cloneState(state);
        const isMicro = s.viewMode === 'MICROCOSMOS';
        const meningesActive = !isMicro && s.layers.meninges;
        const bodyShellActive = !isMicro && s.layers.bodyShell;
        const isolateActive = !isMicro && Boolean(s.isolatedId);

        return {
            'btn-view-external': { active: s.viewMode === 'EXTERNAL', ariaPressed: s.viewMode === 'EXTERNAL' ? 'true' : 'false' },
            'btn-view-xray': { active: s.viewMode === 'XRAY', ariaPressed: s.viewMode === 'XRAY' ? 'true' : 'false' },
            'btn-view-vascular': { active: s.viewMode === 'VASCULAR', ariaPressed: s.viewMode === 'VASCULAR' ? 'true' : 'false' },
            'btn-view-micro': { active: isMicro, ariaPressed: isMicro ? 'true' : 'false' },
            'btn-meninges': { active: meningesActive, ariaPressed: meningesActive ? 'true' : 'false' },
            'btn-body-shell': { active: bodyShellActive, ariaPressed: bodyShellActive ? 'true' : 'false' },
            'btn-isolate-piece': { active: isolateActive, ariaPressed: isolateActive ? 'true' : 'false' }
        };
    }

    return {
        VIEW_MODES,
        LAYER_KEYS,
        createInitialState,
        cloneState,
        setViewMode,
        toggleLayer,
        toggleIsolate,
        resetHome,
        getButtonStates
    };
});
