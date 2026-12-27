/**
 * [PT-BR]: Contrato isolado de perfil da Fase 1A (nao carregado pela UI). Valida e normaliza especie, sexo biologico, idade em meses, estado patologico e narracao padrao desativada.
 * [EN-GB]: Isolated Phase 1A profile contract module (not loaded by UI). Validates and normalizes species, biological sex, age in months, pathology state, and default-off narration.
 * [AI-CTX]: @llm-context: Pure validation/normalization module for mozok.profile.v1 contract. NOT wired into web/index.html or UI.
 *           @llm-invariant: Enforces species==='human', biological_sex in ['male','female'], integer age_months in [-9, 1200], narration_default===false; rejects prenatal, veterinary, multi-organ, and Trypanosoma cruzi modes.
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.MozokProfileContract = factory();
    }
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
    'use strict';

    const ALLOWED_SPECIES = 'human';
    const ALLOWED_SEXES = Object.freeze(['male', 'female']);
    const AGE_MONTHS_MIN = -9;
    const AGE_MONTHS_MAX = 1200;
    const FORBIDDEN_MODES = Object.freeze([
        'prenatal',
        'veterinary',
        'multi-organ',
        'multi_organ',
        'trypanosoma cruzi',
        'trypanosoma_cruzi'
    ]);

    function hasForbiddenToken(value) {
        if (typeof value !== 'string') {
            return false;
        }
        const normalized = value.trim().toLowerCase();
        return FORBIDDEN_MODES.some((token) => normalized === token || normalized.includes(token));
    }

    function validateProfileContract(input) {
        const errors = [];
        if (!input || typeof input !== 'object' || Array.isArray(input)) {
            return { valid: false, normalized: null, errors: ['profile_must_be_object'] };
        }

        const species = typeof input.species === 'string' ? input.species.trim().toLowerCase() : input.species;
        if (species !== ALLOWED_SPECIES) {
            errors.push('invalid_species');
        }
        if (hasForbiddenToken(species)) {
            errors.push('forbidden_mode_in_species');
        }

        const biologicalSex = typeof input.biological_sex === 'string'
            ? input.biological_sex.trim().toLowerCase()
            : input.biological_sex;
        if (!ALLOWED_SEXES.includes(biologicalSex)) {
            errors.push('invalid_biological_sex');
        }

        const ageMonths = input.age_months;
        if (typeof ageMonths !== 'number' || !Number.isInteger(ageMonths) || ageMonths < AGE_MONTHS_MIN || ageMonths > AGE_MONTHS_MAX) {
            errors.push('invalid_age_months');
        }

        const pathologyState = input.pathology_state;
        let normalizedPathology = null;
        if (!pathologyState || typeof pathologyState !== 'object' || Array.isArray(pathologyState)) {
            errors.push('invalid_pathology_state');
        } else {
            const mode = typeof pathologyState.mode === 'string' ? pathologyState.mode.trim() : pathologyState.mode;
            const stage = pathologyState.stage === undefined ? null : pathologyState.stage;
            if (typeof mode !== 'string' || mode.length === 0) {
                errors.push('invalid_pathology_mode');
            } else if (hasForbiddenToken(mode)) {
                errors.push('forbidden_mode_in_pathology');
            }
            if (stage !== null && (typeof stage !== 'number' || !Number.isInteger(stage) || stage < 0)) {
                errors.push('invalid_pathology_stage');
            }
            normalizedPathology = { mode, stage };
        }

        const narrationDefault = input.narration_default === undefined ? false : input.narration_default;
        if (narrationDefault !== false) {
            errors.push('narration_default_must_be_false');
        }

        if (errors.length > 0) {
            return { valid: false, normalized: null, errors };
        }

        return {
            valid: true,
            normalized: Object.freeze({
                species: ALLOWED_SPECIES,
                biological_sex: biologicalSex,
                age_months: ageMonths,
                pathology_state: Object.freeze(normalizedPathology),
                narration_default: false
            }),
            errors: []
        };
    }

    function normalizeProfileContract(input) {
        const result = validateProfileContract(input);
        if (!result.valid) {
            throw new TypeError('Invalid Mozok profile contract: ' + result.errors.join(', '));
        }
        return result.normalized;
    }

    return Object.freeze({
        ALLOWED_SPECIES,
        ALLOWED_SEXES,
        AGE_MONTHS_MIN,
        AGE_MONTHS_MAX,
        FORBIDDEN_MODES,
        validateProfileContract,
        normalizeProfileContract
    });
});
