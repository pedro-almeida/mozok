/**
 * [PT-BR]: Visualizador anatômico 2D interativo de contingência (SVG/HTML) quando WebGL está indisponível ou perde o contexto.
 * [EN-GB]: Interactive 2D fallback anatomical viewer (SVG/HTML) when WebGL is unavailable or loses GPU context.
 * [AI-CTX]: @llm-context: Renders a clean sagittal/lateral CNS & PNS schematic with clickable/keyboard-focusable markers for all anatomical territories, pathology lesion overlays, and pan/zoom transform synchronization.
 *           @llm-invariant: Zero WebGL dependencies; guarantees complete clinical/educational usability on constrained or WebGL-disabled environments.
 */
(function (global) {
    'use strict';

    const FALLBACK_COORDS_2D = {
        'MENINGES_DURA_ARACHNOID_PIA': { x: 250, y: 120, r: 16, group: 'cortex', label: 'Meninges' },
        'FRONTAL_LOBE': { x: 168, y: 158, r: 24, group: 'cortex', label: 'Lobo Frontal' },
        'PARIETAL_LOBE': { x: 265, y: 145, r: 22, group: 'cortex', label: 'Lobo Parietal' },
        'TEMPORAL_LOBE': { x: 242, y: 215, r: 20, group: 'cortex', label: 'Lobo Temporal' },
        'OCCIPITAL_LOBE': { x: 342, y: 188, r: 20, group: 'cortex', label: 'Lobo Occipital' },
        'INSULAR_CORTEX': { x: 225, y: 185, r: 14, group: 'deep', label: 'Ínsula' },
        'CEREBELLUM': { x: 318, y: 248, r: 22, group: 'cerebellum', label: 'Cerebelo' },
        'CORPUS_CALLOSUM': { x: 248, y: 165, r: 15, group: 'deep', label: 'Corpo Caloso' },
        'THALAMUS': { x: 246, y: 196, r: 14, group: 'deep', label: 'Tálamo' },
        'HYPOTHALAMUS': { x: 228, y: 212, r: 11, group: 'deep', label: 'Hipotálamo' },
        'HIPPOCAMPUS': { x: 266, y: 214, r: 13, group: 'deep', label: 'Hipocampo' },
        'AMYGDALA': { x: 215, y: 224, r: 11, group: 'deep', label: 'Amígdala' },
        'BASAL_GANGLIA': { x: 230, y: 182, r: 14, group: 'deep', label: 'Núcleos da Base' },
        'MIDBRAIN': { x: 260, y: 232, r: 12, group: 'stem', label: 'Mesencéfalo' },
        'PONS': { x: 256, y: 256, r: 14, group: 'stem', label: 'Ponte' },
        'MEDULLA_OBLONGATA': { x: 260, y: 282, r: 13, group: 'stem', label: 'Bulbo' },
        'SPINAL_CORD': { x: 262, y: 365, r: 16, group: 'spinal', label: 'Medula Espinhal' },
        'OLFACTORY_NERVE_CN1': { x: 160, y: 212, r: 9, group: 'cranial', label: 'CN I' },
        'OPTIC_NERVE_CN2': { x: 184, y: 218, r: 9, group: 'cranial', label: 'CN II' },
        'OCULOMOTOR_NERVES_CN3_4_6': { x: 212, y: 232, r: 9, group: 'cranial', label: 'CN III/IV/VI' },
        'TRIGEMINAL_NERVE_CN5': { x: 232, y: 254, r: 10, group: 'cranial', label: 'CN V' },
        'FACIAL_VESTIBULOCOCHLEAR_CN7_8': { x: 278, y: 258, r: 10, group: 'cranial', label: 'CN VII/VIII' },
        'VAGUS_NERVE_CN10': { x: 242, y: 300, r: 10, group: 'cranial', label: 'CN X (Vago)' },
        'GLOSSOPHARYNGEAL_ACCESSORY_HYPOGLOSSAL_CN9_11_12': { x: 278, y: 288, r: 10, group: 'cranial', label: 'CN IX/XI/XII' },
        'CERVICAL_PLEXUS_PHRENIC': { x: 232, y: 318, r: 11, group: 'pns', label: 'Plexo Cervical' },
        'BRACHIAL_PLEXUS': { x: 205, y: 342, r: 12, group: 'pns', label: 'Plexo Braquial' },
        'MEDIAN_ULNAR_RADIAL_NERVES': { x: 162, y: 376, r: 11, group: 'pns', label: 'Mediano/Ulnar/Radial' },
        'INTERCOSTAL_SYMPATHETIC_CHAIN': { x: 286, y: 360, r: 11, group: 'pns', label: 'Cadeia Simpática' },
        'LUMBOSACRAL_PLEXUS': { x: 262, y: 416, r: 12, group: 'pns', label: 'Plexo Lombossacral' },
        'SCIATIC_TIBIAL_FIBULAR_NERVES': { x: 236, y: 452, r: 12, group: 'pns', label: 'Nervo Ciático' },
        'INTERNAL_CAROTID_ARTERIES': { x: 216, y: 250, r: 10, group: 'vascular', label: 'Carótida Interna' },
        'VERTEBRAL_BASILAR_ARTERIES': { x: 252, y: 246, r: 10, group: 'vascular', label: 'Basilar' },
        'CIRCLE_OF_WILLIS': { x: 232, y: 224, r: 12, group: 'vascular', label: 'Polígono de Willis' },
        'MIDDLE_CEREBRAL_ARTERY': { x: 205, y: 186, r: 13, group: 'vascular', label: 'ACM (MCA)' },
        'DURAL_VENOUS_SINUSES': { x: 272, y: 124, r: 11, group: 'vascular', label: 'Seios Venosos' },
        'LATERAL_VENTRICLES': { x: 244, y: 174, r: 12, group: 'vascular', label: 'Ventrículos Laterais' },
        'THIRD_FOURTH_VENTRICLES': { x: 274, y: 236, r: 11, group: 'vascular', label: '3º/4º Ventrículo' },
        'BROCA_AREA_BA44_45': { x: 185, y: 188, r: 12, group: 'brodmann', label: 'Broca (BA44/45)' },
        'WERNICKE_AREA_BA22': { x: 278, y: 196, r: 12, group: 'brodmann', label: 'Wernicke (BA22)' },
        'ARCUATE_FASCICULUS_BA39_40': { x: 280, y: 164, r: 12, group: 'brodmann', label: 'F. Arqueado' },
        'PREFRONTAL_DLPFC_BA9_46': { x: 145, y: 158, r: 13, group: 'brodmann', label: 'DLPFC (BA9/46)' },
        'PRIMARY_MOTOR_M1_BA4': { x: 225, y: 132, r: 12, group: 'brodmann', label: 'M1 (BA4)' },
        'PRIMARY_SOMATOSENSORY_S1_BA312': { x: 248, y: 132, r: 12, group: 'brodmann', label: 'S1 (BA3,1,2)' },
        'PRIMARY_AUDITORY_A1_BA41_42': { x: 252, y: 202, r: 11, group: 'brodmann', label: 'A1 (BA41/42)' },
        'PRIMARY_VISUAL_V1_BA17': { x: 355, y: 196, r: 12, group: 'brodmann', label: 'V1 (BA17)' }
    };

    class MozokFallback2D {
        constructor(stageEl, options = {}) {
            this.stageEl = stageEl;
            this.onSelectStructure = options.onSelectStructure || function () {};
            this.onRetryWebGL = options.onRetryWebGL || function () {};
            this.selectedId = 'FRONTAL_LOBE';
            this.diseaseKey = 'HEALTHY';
            this.severity = 0.0;
            this.panX = 0;
            this.panY = 0;
            this.zoom = 1.0;
            this.active = false;
            this.svgGroup = null;
            this.markers = new Map();
            this.pathologyLayer = null;
            this.statusBanner = null;
            this.currentLang = 'pt-BR';
            this.retryBtn = null;
            this.svgEl = null;
        }

        _getDict() {
            const i18n = global.MozokI18n;
            if (i18n && i18n.UI_I18N) {
                return i18n.UI_I18N[this.currentLang] || i18n.UI_I18N['pt-BR'] || {};
            }
            return {};
        }

        _getStructureLabel(id) {
            const i18n = global.MozokI18n;
            const pack = (this.currentLang !== 'pt-BR' && i18n && typeof i18n.getPack === 'function') ? i18n.getPack(this.currentLang) : null;
            if (pack && pack[id] && pack[id].name) {
                return pack[id].name.split('(')[0].trim();
            }
            const entry = FALLBACK_COORDS_2D[id];
            return entry ? entry.label : id;
        }

        setLocale(lang) {
            this.currentLang = lang || 'pt-BR';
            const dict = this._getDict();
            if (this.retryBtn && dict.fallback_2d_retry) {
                this.retryBtn.textContent = dict.fallback_2d_retry;
            }
            if (this.svgEl && dict.fallback_2d_aria) {
                this.svgEl.setAttribute('aria-label', dict.fallback_2d_aria);
            }
            const prefix = dict.fallback_2d_select_prefix || 'Selecionar';
            this.markers.forEach((entry, id) => {
                const lbl = this._getStructureLabel(id);
                entry.group.setAttribute('aria-label', `${prefix} ${lbl}`);
                const titleEl = entry.group.querySelector('title');
                if (titleEl) titleEl.textContent = lbl;
            });
            this.updateView();
        }

        mount(reasonText) {
            if (!this.stageEl) return;
            this.active = true;
            this.stageEl.hidden = false;
            this.stageEl.removeAttribute('inert');
            this.stageEl.setAttribute('aria-hidden', 'false');

            if (!this.stageEl.dataset.initialized) {
                this._renderDOM(reasonText);
                this.stageEl.dataset.initialized = '1';
            } else if (this.statusBanner && reasonText) {
                const msg = this.statusBanner.querySelector('.fb2d-msg');
                if (msg) msg.textContent = reasonText;
            }
            this.setLocale(this.currentLang);
        }

        unmount() {
            this.active = false;
            if (!this.stageEl) return;
            this.stageEl.hidden = true;
            this.stageEl.setAttribute('inert', '');
            this.stageEl.setAttribute('aria-hidden', 'true');
        }

        _renderDOM(reasonText) {
            this.stageEl.innerHTML = '';
            const dict = this._getDict();

            const banner = document.createElement('div');
            banner.className = 'fallback-2d-banner';
            banner.setAttribute('role', 'status');

            const msg = document.createElement('span');
            msg.className = 'fb2d-msg';
            msg.textContent = reasonText || dict.fallback_2d_msg || 'WebGL indisponível neste navegador — Modo Anatômico 2D ativo.';

            const retryBtn = document.createElement('button');
            retryBtn.type = 'button';
            retryBtn.className = 'hud-btn';
            retryBtn.textContent = dict.fallback_2d_retry || '🔄 Tentar WebGL 3D';
            retryBtn.addEventListener('click', () => this.onRetryWebGL());
            this.retryBtn = retryBtn;

            banner.appendChild(msg);
            banner.appendChild(retryBtn);
            this.statusBanner = banner;
            this.stageEl.appendChild(banner);

            const svgNS = 'http://www.w3.org/2000/svg';
            const svg = document.createElementNS(svgNS, 'svg');
            svg.setAttribute('viewBox', '0 0 500 500');
            svg.setAttribute('class', 'fallback-2d-svg');
            svg.setAttribute('role', 'img');
            svg.setAttribute('aria-label', dict.fallback_2d_aria || 'Diagrama anatômico interativo 2D do Sistema Nervoso Central e Periférico');
            this.svgEl = svg;

            const defs = document.createElementNS(svgNS, 'defs');
            defs.innerHTML = `
                <radialGradient id="fbBrainGrad" cx="45%" cy="40%" r="60%">
                    <stop offset="0%" stop-color="#e2b5a8" stop-opacity="0.35"/>
                    <stop offset="65%" stop-color="#38bdf8" stop-opacity="0.18"/>
                    <stop offset="100%" stop-color="#0f172a" stop-opacity="0.9"/>
                </radialGradient>
                <filter id="fbGlow">
                    <feGaussianBlur stdDeviation="3.5" result="blur"/>
                    <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
                </filter>
            `;
            svg.appendChild(defs);

            const rootG = document.createElementNS(svgNS, 'g');
            this.svgGroup = rootG;
            svg.appendChild(rootG);

            // Stylized CNS + PNS Anatomical Silhouette (Sagittal Lateral MNI schematic)
            const anatomyPaths = document.createElementNS(svgNS, 'g');
            anatomyPaths.innerHTML = `
                <!-- Cortex envelope -->
                <path d="M 132 198 C 122 142, 165 98, 245 96 C 325 94, 378 138, 372 198 C 368 228, 336 238, 304 232 C 282 228, 266 238, 250 236 C 216 236, 170 226, 132 198 Z"
                      fill="url(#fbBrainGrad)" stroke="#38bdf8" stroke-width="2.2" />
                <!-- Gyri sulci contours -->
                <path d="M 162 152 Q 198 134 226 146 T 292 142 T 346 164 M 154 182 Q 204 166 244 176 T 318 182"
                      fill="none" stroke="rgba(148, 163, 184, 0.45)" stroke-width="1.4" stroke-linecap="round"/>
                <!-- Corpus callosum -->
                <path d="M 205 174 C 222 148, 280 148, 294 172" fill="none" stroke="#facc15" stroke-width="3.2" stroke-opacity="0.7" stroke-linecap="round"/>
                <!-- Cerebellum -->
                <ellipse cx="318" cy="248" rx="34" ry="22" fill="rgba(192, 132, 252, 0.16)" stroke="#c084fc" stroke-width="1.8"/>
                <path d="M 290 248 Q 318 238 346 248 M 294 256 Q 318 248 342 256" fill="none" stroke="rgba(192, 132, 252, 0.55)" stroke-width="1.1"/>
                <!-- Brainstem & Spinal Cord -->
                <path d="M 254 225 C 244 252, 252 280, 260 302 L 262 435" fill="none" stroke="#38bdf8" stroke-width="10" stroke-opacity="0.28" stroke-linecap="round"/>
                <path d="M 254 225 C 244 252, 252 280, 260 302 L 262 435" fill="none" stroke="#67e8f9" stroke-width="2" stroke-linecap="round"/>
                <!-- Peripheral plexuses -->
                <path d="M 260 326 C 228 332, 195 348, 154 384 M 262 414 C 245 430, 238 450, 234 472 M 262 414 C 282 430, 290 450, 294 472"
                      fill="none" stroke="#facc15" stroke-width="1.6" stroke-opacity="0.65" stroke-dasharray="4 3"/>
            `;
            rootG.appendChild(anatomyPaths);

            const pathLayer = document.createElementNS(svgNS, 'g');
            this.pathologyLayer = pathLayer;
            rootG.appendChild(pathLayer);

            const markersLayer = document.createElementNS(svgNS, 'g');
            const selectPrefix = dict.fallback_2d_select_prefix || 'Selecionar';
            Object.keys(FALLBACK_COORDS_2D).forEach((id) => {
                const pos = FALLBACK_COORDS_2D[id];
                const lbl = this._getStructureLabel(id);
                const g = document.createElementNS(svgNS, 'g');
                g.setAttribute('class', 'fb2d-node');
                g.setAttribute('data-structure-id', id);
                g.setAttribute('tabindex', '0');
                g.setAttribute('role', 'button');
                g.setAttribute('aria-label', `${selectPrefix} ${lbl}`);

                const circle = document.createElementNS(svgNS, 'circle');
                circle.setAttribute('cx', String(pos.x));
                circle.setAttribute('cy', String(pos.y));
                circle.setAttribute('r', String(Math.max(6, Math.round(pos.r * 0.42))));
                circle.setAttribute('class', 'fb2d-dot');

                const title = document.createElementNS(svgNS, 'title');
                title.textContent = lbl;
                g.appendChild(title);
                g.appendChild(circle);

                const activate = () => this.onSelectStructure(id);
                g.addEventListener('click', activate);
                g.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        activate();
                    }
                });

                markersLayer.appendChild(g);
                this.markers.set(id, { group: g, circle, pos });
            });
            rootG.appendChild(markersLayer);

            // Selected structure floating label inside SVG
            const lbl = document.createElementNS(svgNS, 'text');
            lbl.setAttribute('class', 'fb2d-active-label');
            lbl.setAttribute('x', '250');
            lbl.setAttribute('y', '48');
            lbl.setAttribute('text-anchor', 'middle');
            rootG.appendChild(lbl);
            this.activeLabelEl = lbl;

            this.stageEl.appendChild(svg);
        }

        setSelectedStructure(id) {
            this.selectedId = id || 'FRONTAL_LOBE';
            this.updateView();
        }

        setPathology(diseaseKey, severity) {
            this.diseaseKey = diseaseKey || 'HEALTHY';
            this.severity = this.diseaseKey === 'HEALTHY' ? 0.0 : (Number(severity) || 0.75);
            this.updateView();
        }

        setTransform(panX, panY, zoomScale) {
            this.panX = Number(panX) || 0;
            this.panY = Number(panY) || 0;
            this.zoom = Math.max(0.65, Math.min(2.2, Number(zoomScale) || 1.0));
            this.updateView();
        }

        updateView() {
            if (!this.active || !this.svgGroup) return;

            const tx = 250 - this.panX * 12;
            const ty = 250 + (this.panY + 1.0) * 6.5;
            this.svgGroup.setAttribute(
                'transform',
                `translate(${tx}, ${ty}) scale(${this.zoom.toFixed(3)}) translate(-250, -250)`
            );

            const dict = this._getDict();
            const viewSuffix = dict.fallback_2d_view || 'Vista 2D';
            this.markers.forEach((entry, id) => {
                const isSel = id === this.selectedId;
                entry.group.classList.toggle('active', isSel);
                entry.circle.setAttribute('r', isSel ? '10' : String(Math.max(5.5, Math.round(entry.pos.r * 0.36))));
                if (isSel && this.activeLabelEl) {
                    this.activeLabelEl.textContent = `${this._getStructureLabel(id)} • ${viewSuffix}`;
                }
            });

            if (this.pathologyLayer) {
                this.pathologyLayer.innerHTML = '';
                const sev = this.severity;
                if (this.diseaseKey !== 'HEALTHY' && sev > 0.02) {
                    const svgNS = 'http://www.w3.org/2000/svg';
                    const addSpot = (cx, cy, r, fill, stroke) => {
                        const c = document.createElementNS(svgNS, 'circle');
                        c.setAttribute('cx', String(cx));
                        c.setAttribute('cy', String(cy));
                        c.setAttribute('r', String(r));
                        c.setAttribute('fill', fill);
                        if (stroke) {
                            c.setAttribute('stroke', stroke);
                            c.setAttribute('stroke-width', '1.8');
                        }
                        this.pathologyLayer.appendChild(c);
                    };
                    if (this.diseaseKey === 'ISCHEMIC_STROKE') {
                        addSpot(198, 182, 16 + 22 * sev, `rgba(244, 63, 94, ${0.32 * sev})`, '#f43f5e');
                        addSpot(198, 182, 7 + 8 * sev, `rgba(17, 24, 39, ${0.85 * sev})`, '#fb7185');
                    } else if (this.diseaseKey === 'ALZHEIMER') {
                        addSpot(266, 214, 14 + 10 * sev, `rgba(245, 158, 11, ${0.42 * sev})`, '#f59e0b');
                        addSpot(220, 155, 8 + 6 * sev, `rgba(192, 132, 252, ${0.38 * sev})`, '#c084fc');
                    } else if (this.diseaseKey === 'PARKINSON') {
                        addSpot(260, 232, 12 + 8 * sev, `rgba(251, 146, 60, ${0.5 * sev})`, '#fb923c');
                        addSpot(230, 182, 12 + 8 * sev, `rgba(244, 63, 94, ${0.42 * sev})`, '#f43f5e');
                    } else if (this.diseaseKey === 'MULTIPLE_SCLEROSIS') {
                        [[248, 165], [220, 174], [272, 172], [262, 340], [262, 378]].forEach(([x, y]) => {
                            addSpot(x, y, 6 + 6 * sev, `rgba(56, 189, 248, ${0.48 * sev})`, '#ec4899');
                        });
                    } else if (this.diseaseKey === 'PRION_DCJ') {
                        [[190, 146], [268, 142], [318, 248], [246, 196]].forEach(([x, y]) => {
                            addSpot(x, y, 8 + 7 * sev, `rgba(232, 121, 249, ${0.46 * sev})`, '#e879f9');
                        });
                    } else if (this.diseaseKey === 'ALS_ELA') {
                        addSpot(225, 132, 10 + 7 * sev, `rgba(249, 115, 22, ${0.55 * sev})`, '#f97316');
                        addSpot(262, 365, 10 + 10 * sev, `rgba(249, 115, 22, ${0.45 * sev})`, '#dc2626');
                    } else if (this.diseaseKey === 'EPILEPSY') {
                        addSpot(242, 215, 18 + 18 * sev, `rgba(250, 204, 21, ${0.32 * sev})`, '#facc15');
                        addSpot(266, 214, 10 + 10 * sev, `rgba(0, 242, 254, ${0.42 * sev})`, '#00f2fe');
                    }
                }
            }
        }
    }

    global.MozokFallback2D = MozokFallback2D;
    global.MOZOK_FALLBACK_COORDS_2D = FALLBACK_COORDS_2D;
})(window);
