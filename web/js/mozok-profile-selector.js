/**
 * [PT-BR]: Seletor isolado de perfil biologico (Masculino/Feminino) usando MozokProfileContract. Mantem estado por perfil sem vazamento de idade, patologia ou narracao.
 * [EN-GB]: Isolated biological profile selector (male/female) using MozokProfileContract. Keeps per-profile state isolated with zero leak of age, pathology, or narration.
 * [AI-CTX]: @llm-context: Pure profile store + minimal accessible DOM binder for #mozok-profile-selector.
 *           @llm-invariant: Switching biological_sex never leaks pathology_state, age_months, or narration_default between male and female profiles; species==='human' and narration_default===false always enforced.
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        const contract = require('./mozok-profile-contract.js');
        module.exports = factory(contract);
    } else {
        root.MozokProfileSelector = factory(root.MozokProfileContract);
    }
})(typeof globalThis !== 'undefined' ? globalThis : window, function (MozokProfileContract) {
    'use strict';

    const DEFAULT_AGE_MONTHS = 360;
    const SEX_LABELS_PT_BR = Object.freeze({
        male: 'Masculino',
        female: 'Feminino'
    });

    function createDefaultProfile(sex) {
        return MozokProfileContract.normalizeProfileContract({
            species: 'human',
            biological_sex: sex,
            age_months: DEFAULT_AGE_MONTHS,
            pathology_state: { mode: 'healthy', stage: null },
            narration_default: false
        });
    }

    function cloneProfile(profile) {
        return {
            species: profile.species,
            biological_sex: profile.biological_sex,
            age_months: profile.age_months,
            pathology_state: {
                mode: profile.pathology_state.mode,
                stage: profile.pathology_state.stage
            },
            narration_default: profile.narration_default
        };
    }

    function getBadgeLabel(sex) {
        const label = SEX_LABELS_PT_BR[sex] || SEX_LABELS_PT_BR.male;
        return 'Perfil: Humano · ' + label;
    }

    function createProfileStore(initialSex) {
        const startSex = initialSex === 'female' ? 'female' : 'male';
        const profiles = {
            male: createDefaultProfile('male'),
            female: createDefaultProfile('female')
        };
        let activeSex = startSex;

        function getActiveSex() {
            return activeSex;
        }

        function getProfile(sex) {
            const key = sex === 'female' ? 'female' : 'male';
            return cloneProfile(profiles[key]);
        }

        function getActiveProfile() {
            return getProfile(activeSex);
        }

        function selectSex(sex) {
            if (sex !== 'male' && sex !== 'female') {
                throw new TypeError('Invalid profile sex: ' + String(sex));
            }
            activeSex = sex;
            return getActiveProfile();
        }

        function updateActiveProfile(patch) {
            const current = profiles[activeSex];
            const next = {
                species: patch && patch.species !== undefined ? patch.species : current.species,
                biological_sex: activeSex,
                age_months: patch && patch.age_months !== undefined ? patch.age_months : current.age_months,
                pathology_state: patch && patch.pathology_state !== undefined
                    ? patch.pathology_state
                    : current.pathology_state,
                narration_default: patch && patch.narration_default !== undefined
                    ? patch.narration_default
                    : current.narration_default
            };
            const normalized = MozokProfileContract.normalizeProfileContract(next);
            profiles[activeSex] = normalized;
            return cloneProfile(normalized);
        }

        return Object.freeze({
            getActiveSex,
            getProfile,
            getActiveProfile,
            selectSex,
            updateActiveProfile,
            getBadgeLabel: () => getBadgeLabel(activeSex)
        });
    }

    function mountProfileSelector(doc) {
        if (!doc || !MozokProfileContract) return null;
        const container = doc.getElementById('mozok-profile-selector');
        if (!container) return null;

        const store = createProfileStore('male');
        const buttons = Array.from(container.querySelectorAll('button[data-profile-sex]'));
        const badge = doc.getElementById('mozok-profile-badge');

        function render() {
            const active = store.getActiveSex();
            buttons.forEach((btn) => {
                const isSelected = btn.getAttribute('data-profile-sex') === active;
                btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
                btn.classList.toggle('active', isSelected);
            });
            if (badge) {
                badge.textContent = store.getBadgeLabel();
            }
        }

        buttons.forEach((btn, idx) => {
            btn.addEventListener('click', () => {
                const sex = btn.getAttribute('data-profile-sex');
                store.selectSex(sex);
                render();
            });
            btn.addEventListener('keydown', (evt) => {
                if (evt.key === 'ArrowRight' || evt.key === 'ArrowLeft') {
                    evt.preventDefault();
                    const nextIdx = (idx + 1) % buttons.length;
                    buttons[nextIdx].focus();
                }
            });
        });

        render();
        return store;
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => mountProfileSelector(document), { once: true });
        } else {
            mountProfileSelector(document);
        }
    }

    return Object.freeze({
        DEFAULT_AGE_MONTHS,
        SEX_LABELS_PT_BR,
        getBadgeLabel,
        createProfileStore,
        mountProfileSelector
    });
});
