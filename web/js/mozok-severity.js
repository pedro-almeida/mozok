/**
 * [PT-BR]: Helper centralizado e determinístico de severidade clínica e triagem neurológica do MOZOK (v1.2.0+build.13).
 * [EN-GB]: Centralised deterministic clinical severity helper and neurological triage classifier for MOZOK (v1.2.0+build.13).
 * [AI-CTX]: @llm-context: Single source of truth mapping disease keys and 0-100 severity percentages into coherent clinical tiers (>=70 critical, 40-69 warning, <40 healthy) and control states.
 *           @llm-invariant: HEALTHY state strictly forces 0% (Basal) with disabled severity slider and Restore button; never marks a state healthy at 75% severity.
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.MozokSeverity = factory();
    }
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
    'use strict';

    function clampNumber(value, min, max) {
        const num = Number(value);
        if (!Number.isFinite(num)) return min;
        return Math.min(max, Math.max(min, num));
    }

    function fromUnit(val01) {
        return Math.round(clampNumber(val01, 0, 1) * 100);
    }

    function normalizeSeverityPercent(rawValue) {
        const num = Number(rawValue);
        if (!Number.isFinite(num) || num <= 0) return 0;
        // Treat fractional 0 < x <= 1.0 (legacy unit scale, e.g. 0.75, 0.85, 1.0) ONLY when explicitly fractional or <= 1 unless integer 1..100 intended;
        // for unit values prefer fromUnit(), while values in (0, 1] with decimals or === 1 convert to 0..100 cleanly.
        if (num > 0 && num < 1) {
            return Math.round(num * 100);
        }
        return Math.round(clampNumber(num, 0, 100));
    }

    function classifySeverity(severityInput, diseaseKey = 'CUSTOM', isUnitFraction = false) {
        const key = String(diseaseKey || 'HEALTHY').toUpperCase();
        if (key === 'HEALTHY') {
            return {
                diseaseKey: 'HEALTHY',
                percent: 0,
                normalized: 0.0,
                tier: 'healthy',
                badgeLabel: 'FISIOLÓGICO',
                severityText: '0% (Basal)',
                color: '#34d399',
                isHealthy: true,
                sliderDisabled: true,
                restoreDisabled: true
            };
        }

        const pct = isUnitFraction
            ? fromUnit(severityInput)
            : Math.round(clampNumber(severityInput, 0, 100));

        let tier = 'healthy';
        let badgeLabel = 'LEVE / ESTÁVEL';
        let color = '#34d399';

        if (pct >= 70) {
            tier = 'critical';
            badgeLabel = 'CRÍTICO';
            color = '#fb7185';
        } else if (pct >= 40) {
            tier = 'warning';
            badgeLabel = 'ALERTA';
            color = '#fde047';
        }

        return {
            diseaseKey: key,
            percent: pct,
            normalized: Number((pct / 100).toFixed(4)),
            tier,
            badgeLabel,
            severityText: `${pct}%`,
            color,
            isHealthy: false,
            sliderDisabled: false,
            restoreDisabled: false
        };
    }

    return {
        clampNumber,
        fromUnit,
        normalizeSeverityPercent,
        classifySeverity
    };
});
