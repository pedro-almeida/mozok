/**
 * [PT-BR]: Controlador principal do MOZOK (v1.2.0+build.13) — Atlas SNC/SNP 45/45, Eletrofisiologia 2D/3D, WebGL progressivo com fallback 2D e modo GitHub Pages offline.
 * [EN-GB]: Main MOZOK controller (v1.2.0+build.13) — 45/45 CNS/PNS Atlas, decoupled 2D/3D Electrophysiology, progressive WebGL with 2D fallback, and offline GitHub Pages mode.
 * [AI-CTX]: @llm-context: Boots the 45-item atlas, clinical cards, pathology state machine, and 2D oscilloscope synchronously before touching WebGL, then progressively loads LOD0 and full MNI152 meshes or mounts MozokFallback2D.
 *           @llm-invariant: Uses strictly relative paths ('./'), zero local loopback or backend API calls, hidden+inert discipline on closed overlays, and unified SemVer 1.2.0+build.13.
 */
(function (global) {
    'use strict';

    const APP_VERSION = '1.2.0+build.13';

    const runtime = {
        webglAvailable: false,
        webglContextLost: false,
        fallback2dActive: false,
        cortexMeshLod: 'PLACEHOLDER',
        version: APP_VERSION
    };
    global.MozokRuntime = runtime;

    // Lazy script loader deduplicated by src
    const loadedScripts = new Map();
    function loadScriptOnce(src) {
        if (loadedScripts.has(src)) return loadedScripts.get(src);
        const promise = new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = src;
            s.async = true;
            s.onload = () => resolve(true);
            s.onerror = () => {
                loadedScripts.delete(src);
                reject(new Error(`Failed to load ${src}`));
            };
            document.head.appendChild(s);
        });
        loadedScripts.set(src, promise);
        return promise;
    }

    function hasWebGLSupport() {
        try {
            const canvas = document.createElement('canvas');
            return !!(
                canvas.getContext('webgl2') ||
                canvas.getContext('webgl') ||
                canvas.getContext('experimental-webgl')
            );
        } catch (_) {
            return false;
        }
    }

    // Center-zero Pan Y mapping: slider [-100 .. 0 .. +100] <-> world Y [-24.0 .. -1.0 .. +6.0]
    function panSliderToWorldY(sliderVal) {
        const v = Math.max(-100, Math.min(100, Number(sliderVal) || 0));
        if (v >= 0) return -1.0 + (v / 100.0) * 7.0;
        return -1.0 + (v / 100.0) * 23.0;
    }

    function worldYToPanSlider(worldY) {
        const y = Math.max(-24.0, Math.min(6.0, Number(worldY) || -1.0));
        if (y >= -1.0) return Math.round(((y + 1.0) / 7.0) * 100);
        return Math.round(((y + 1.0) / 23.0) * 100);
    }

    function panYValueText(sliderVal) {
        const v = Number(sliderVal) || 0;
        if (Math.abs(v) <= 8) return 'Encéfalo (centro)';
        if (v > 8) return `Polo craniano (+${v}%)`;
        return `Medula e SNP (${v}%)`;
    }

    document.addEventListener('DOMContentLoaded', () => {
        const dataApi = global.MozokData;
        const i18nApi = global.MozokI18n;
        if (!dataApi || !i18nApi) return;

        const {
            MOZOK_ONTOLOGY,
            ontologyMap,
            MOZOK_SCIENTIFIC_DOIS,
            MOZOK_PATHOLOGY_DOIS,
            PATHOLOGY_PROFILES,
            NEURON_PARTS_META,
            resolveStructureId,
            resolvePathologyKey
        } = dataApi;
        const { UI_I18N, loadLanguagePack } = i18nApi;

        // DOM References
        const webglContainer = document.getElementById('webgl-container');
        const fallbackStageEl = document.getElementById('fallback-2d-stage');
        const viewportOverlayEl = document.getElementById('viewport-status-overlay');
        const viewportStatusMsgEl = document.getElementById('viewport-status-message');
        const meshProgressPillEl = document.getElementById('mesh-progress-pill');

        const popupEl = document.getElementById('anatomical-popup-3d');
        const pinDotEl = document.getElementById('popup-pin-dot');
        const leaderLineEl = document.getElementById('popup-leader-line');
        const popupBadgeEl = document.getElementById('popup-badge');
        const popupTitleEl = document.getElementById('popup-title');
        const popupLatinEl = document.getElementById('popup-latin');
        const popupSummaryEl = document.getElementById('popup-summary');
        const popupTagsEl = document.getElementById('popup-tags');
        const btnPopupIsolate = document.getElementById('btn-popup-isolate');
        const btnPopupMicro = document.getElementById('btn-popup-micro');

        const pathologySelect = document.getElementById('pathology-select');
        const pathologySeveritySlider = document.getElementById('pathology-severity-slider');
        const pathologySevLabel = document.getElementById('pathology-sev-label');
        const btnStrokeCard = document.getElementById('btn-trigger-stroke-card');
        const btnRestoreCard = document.getElementById('btn-restore-tissue-card');
        const sliderPanX = document.getElementById('slider-pan-x');
        const sliderPanY = document.getElementById('slider-pan-y');
        const panYReadoutEl = document.getElementById('pan-y-readout');
        const scaleSlider = document.getElementById('mozok-scale-slider');
        const scaleTierLabel = document.getElementById('scale-tier-label');

        const leftDrawer = document.getElementById('left-sidebar-drawer');
        const rightDrawer = document.getElementById('right-sidebar-drawer');
        const navPanHud = document.getElementById('nav-pan-hud');
        const mobBtnAtlas = document.getElementById('mob-btn-atlas');
        const mobBtnClinical = document.getElementById('mob-btn-clinical');
        const mobBtnNeurons = document.getElementById('mob-btn-neurons');
        const mobBtnPan = document.getElementById('mob-btn-pan');

        const moreBtn = document.getElementById('btn-topbar-more');
        const moreMenu = document.getElementById('topbar-more-menu');

        // App State
        let currentLang = 'pt-BR';
        const translationCache = new Map();
        const translatedListNames = {};
        let currentAudio = null;
        let activeSpeechId = 0;

        let isMicroMode = false;
        let activeCategory = 'ALL';
        let selectedStructureId = 'FRONTAL_LOBE';
        let selectedNeuronPartId = 'NEURON_SOMA';
        let popupVisible = false;
        let lastPopupTriggerEl = null;
        let voiceEnabled = false;
        let vlibrasActive = false;
        let vlibrasLoaded = false;
        let isStrokeActive = false;
        let hypoxiaProgress = 0.0;
        let currentDiseaseKey = 'HEALTHY';
        let currentSeverity = 0.0;
        let tourTimer = null;
        let tourIndex = 0;

        // 3D Engine Handles (nullable when WebGL disabled/lost)
        let scene = null;
        let camera = null;
        let renderer = null;
        let controls = null;
        let cnsAnatomy = null;
        let neuralMicro = null;
        let neuralMicroLoading = null;
        let camAnimId = null;
        let userWheelZoomActive = false;
        let lastPanX = 0.0;
        let lastWorldPanY = -1.0;

        // 2D Electrophysiology & Fallback 2D Viewer
        const oscCanvas = document.getElementById('oscilloscope-canvas');
        const electro = new global.MozokElectrophysiology(oscCanvas);
        const fallback2D = new global.MozokFallback2D(fallbackStageEl, {
            onSelectStructure: (id) => selectMacroStructure(id, true, true),
            onRetryWebGL: () => initWebGLEngine()
        });

        // Lazy module instances
        let introModuleApi = null;
        let concicModuleApi = null;
        let researchModuleApi = null;

        // =====================================================================
        // HELPERS DE ACESSIBILIDADE PARA OVERLAYS E GAVETAS
        // =====================================================================
        function setPopupHiddenState(visible) {
            popupVisible = !!visible;
            if (!popupEl) return;
            if (visible) {
                if (document.activeElement && document.activeElement !== document.body && !popupEl.contains(document.activeElement)) {
                    lastPopupTriggerEl = document.activeElement;
                }
                popupEl.hidden = false;
                popupEl.removeAttribute('inert');
                popupEl.setAttribute('aria-hidden', 'false');
                popupEl.classList.remove('hidden');
                document.body.classList.add('popup-open-mobile');
                updateFloatingPopupPosition();
                const focusTarget = document.getElementById('btn-close-popup') || popupEl;
                if (focusTarget && typeof focusTarget.focus === 'function') {
                    try { focusTarget.focus({ preventScroll: true }); } catch (_) {}
                }
            } else {
                const shouldRestoreFocus = !!(document.activeElement && popupEl.contains(document.activeElement));
                popupEl.classList.add('hidden');
                popupEl.hidden = true;
                popupEl.setAttribute('inert', '');
                popupEl.setAttribute('aria-hidden', 'true');
                document.body.classList.remove('popup-open-mobile');
                if (pinDotEl) pinDotEl.classList.add('hidden');
                if (leaderLineEl) leaderLineEl.style.display = 'none';
                if (shouldRestoreFocus) {
                    const restoreTarget = (lastPopupTriggerEl && lastPopupTriggerEl.isConnected)
                        ? lastPopupTriggerEl
                        : (document.querySelector(`.structure-item[data-id="${selectedStructureId}"]`) || document.getElementById('btn-view-external'));
                    lastPopupTriggerEl = null;
                    if (restoreTarget && typeof restoreTarget.focus === 'function') {
                        try { restoreTarget.focus({ preventScroll: true }); } catch (_) {}
                    }
                }
            }
        }

        function setTopbarMenuOpen(open) {
            if (!moreBtn || !moreMenu) return;
            moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
            moreMenu.hidden = !open;
            if (open) {
                moreMenu.removeAttribute('inert');
                moreMenu.classList.add('open');
            } else {
                moreMenu.classList.remove('open');
                moreMenu.setAttribute('inert', '');
            }
        }

        function syncResponsiveDrawerInert() {
            const isMobileDrawerMode = global.innerWidth <= 1180;
            [leftDrawer, rightDrawer].forEach((drawer) => {
                if (!drawer) return;
                if (!isMobileDrawerMode) {
                    drawer.removeAttribute('inert');
                    drawer.removeAttribute('aria-hidden');
                } else if (drawer.classList.contains('mobile-open')) {
                    drawer.removeAttribute('inert');
                    drawer.setAttribute('aria-hidden', 'false');
                } else {
                    drawer.setAttribute('inert', '');
                    drawer.setAttribute('aria-hidden', 'true');
                }
            });
            if (navPanHud) {
                if (!isMobileDrawerMode || navPanHud.classList.contains('mobile-visible')) {
                    navPanHud.removeAttribute('inert');
                } else {
                    navPanHud.setAttribute('inert', '');
                }
            }
        }

        function closeMobileDrawers() {
            if (leftDrawer) leftDrawer.classList.remove('mobile-open');
            if (rightDrawer) rightDrawer.classList.remove('mobile-open');
            if (mobBtnAtlas) { mobBtnAtlas.classList.remove('active'); mobBtnAtlas.setAttribute('aria-expanded', 'false'); }
            if (mobBtnClinical) { mobBtnClinical.classList.remove('active'); mobBtnClinical.setAttribute('aria-expanded', 'false'); }
            syncResponsiveDrawerInert();
        }

        // =====================================================================
        // CÂMERA & PAN (3D QUANDO ATIVO + ESPELHADO PARA 2D FALLBACK)
        // =====================================================================
        function flyCameraTo(targetLookAt, targetCamPos, durationSec = 0.72) {
            if (!camera || !controls || !global.THREE) return;
            if (camAnimId) cancelAnimationFrame(camAnimId);
            const startTarget = controls.target.clone();
            const startPos = camera.position.clone();
            const t0 = performance.now();

            function step(now) {
                const t = Math.min(1.0, (now - t0) / (durationSec * 1000));
                const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
                controls.target.lerpVectors(startTarget, targetLookAt, ease);
                camera.position.lerpVectors(startPos, targetCamPos, ease);
                controls.update();
                syncPanSlidersFromWorld(controls.target.x, controls.target.y);
                if (t < 1.0) {
                    camAnimId = requestAnimationFrame(step);
                } else {
                    camAnimId = null;
                }
            }
            camAnimId = requestAnimationFrame(step);
        }

        function syncPanSlidersFromWorld(worldX, worldY) {
            lastPanX = Math.max(-8, Math.min(8, Number(worldX) || 0));
            lastWorldPanY = Math.max(-24, Math.min(6, Number(worldY) || -1.0));
            if (sliderPanX) {
                sliderPanX.value = lastPanX.toFixed(1);
                sliderPanX.setAttribute('aria-valuetext', `Eixo X ${lastPanX.toFixed(1)}`);
            }
            if (sliderPanY) {
                const sVal = worldYToPanSlider(lastWorldPanY);
                sliderPanY.value = String(sVal);
                sliderPanY.setAttribute('aria-valuetext', panYValueText(sVal));
                if (panYReadoutEl) panYReadoutEl.textContent = sVal === 0 ? 'Centro' : (sVal > 0 ? `+${sVal}%` : `${sVal}%`);
            }
            if (runtime.fallback2dActive) {
                fallback2D.setTransform(lastPanX, lastWorldPanY, scaleSliderToZoom(scaleSlider ? scaleSlider.value : 18));
            }
        }

        function scaleSliderToZoom(pct) {
            return 0.7 + ((Number(pct) || 18) / 100) * 1.3;
        }

        function panCameraBy(dx, dy) {
            if (camAnimId) {
                cancelAnimationFrame(camAnimId);
                camAnimId = null;
            }
            const nextX = Math.max(-8.0, Math.min(8.0, (controls ? controls.target.x : lastPanX) + dx));
            const nextY = Math.max(-24.0, Math.min(6.0, (controls ? controls.target.y : lastWorldPanY) + dy));
            if (controls && camera) {
                camera.position.x += nextX - controls.target.x;
                camera.position.y += nextY - controls.target.y;
                controls.target.x = nextX;
                controls.target.y = nextY;
                controls.update();
            }
            syncPanSlidersFromWorld(nextX, nextY);
        }

        function setPanTargetXY(targetX, targetY) {
            if (camAnimId) {
                cancelAnimationFrame(camAnimId);
                camAnimId = null;
            }
            const nextX = Math.max(-8.0, Math.min(8.0, Number(targetX) || 0));
            const nextY = Math.max(-24.0, Math.min(6.0, Number(targetY) || -1.0));
            if (controls && camera) {
                camera.position.x += nextX - controls.target.x;
                camera.position.y += nextY - controls.target.y;
                controls.target.x = nextX;
                controls.target.y = nextY;
                controls.update();
            }
            syncPanSlidersFromWorld(nextX, nextY);
        }

        global.panCameraBy = panCameraBy;
        global.setPanTargetXY = setPanTargetXY;

        // =====================================================================
        // VLIBRAS + LEGENDAS + SÍNTESE DE VOZ (ZERO BLOQUEIO NO CARREGAMENTO)
        // =====================================================================
        function mozokTriggerVLibras(text) {
            if (!text) return;
            const cleanText = text
                .replace(/<[^>]*>/g, '')
                .replace(/^(Narrate|Narra|Narre)[^:]*:\s*/i, '')
                .trim();
            if (!cleanText) return;

            const subBar = document.getElementById('mozok-subtitle-bar');
            const subText = document.getElementById('mozok-subtitle-text');
            if (subBar && subText) {
                subText.textContent = cleanText;
                subBar.hidden = false;
                subBar.classList.add('visible');
                clearTimeout(global._subTimeout);
                global._subTimeout = setTimeout(() => {
                    subBar.classList.remove('visible');
                    subBar.hidden = true;
                }, Math.max(6000, cleanText.length * 65));
            }

            try {
                const bridge = document.getElementById('vlibras-speech-bridge');
                if (bridge) {
                    bridge.value = cleanText;
                    bridge.textContent = cleanText;
                    bridge.setAttribute('aria-label', cleanText);
                    bridge.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: global }));
                }
                if (global.plugin && typeof global.plugin.translate === 'function') {
                    global.plugin.translate(cleanText);
                } else if (global.VLibras && typeof global.VLibras.translate === 'function') {
                    global.VLibras.translate(cleanText);
                } else if (global._vlibrasWidget && typeof global._vlibrasWidget.translate === 'function') {
                    global._vlibrasWidget.translate(cleanText);
                }
            } catch (_) {}
        }
        global.mozokTriggerVLibras = mozokTriggerVLibras;

        async function ensureVLibrasLoadedOnDemand() {
            if (vlibrasLoaded) return true;
            try {
                await loadScriptOnce('https://vlibras.gov.br/app/vlibras-plugin.js');
                if (global.VLibras && typeof global.VLibras.Widget === 'function') {
                    new global.VLibras.Widget('https://vlibras.gov.br/app');
                    vlibrasLoaded = true;
                    return true;
                }
            } catch (_) {
                mozokTriggerVLibras('VLibras externo indisponível offline. Legendas acessíveis ativas.');
            }
            return false;
        }

        async function toggleVLibras(forceState) {
            vlibrasActive = (typeof forceState === 'boolean') ? forceState : !vlibrasActive;
            document.body.classList.toggle('vlibras-active', vlibrasActive);
            document.body.classList.toggle('vlibras-dock-open', vlibrasActive);

            const btnVl = document.getElementById('btn-vlibras');
            const btnDoomLibras = document.getElementById('btn-doom3-libras');
            if (btnVl) {
                btnVl.classList.toggle('active', vlibrasActive);
                btnVl.setAttribute('aria-pressed', vlibrasActive ? 'true' : 'false');
            }
            if (btnDoomLibras) btnDoomLibras.classList.toggle('active', vlibrasActive);

            if (vlibrasActive) {
                await ensureVLibrasLoadedOnDemand();
                try {
                    const vwBtn = document.querySelector('[vw-access-button]');
                    const vwWrapper = document.querySelector('[vw-plugin-wrapper]');
                    if (vwBtn && vwWrapper && !vwWrapper.classList.contains('active')) {
                        vwBtn.click();
                    }
                    const curSubtitle = document.getElementById('mozok-subtitle-text')?.textContent;
                    if (curSubtitle) mozokTriggerVLibras(curSubtitle);
                } catch (_) {}
            } else {
                try {
                    const closeBtn = document.querySelector('.vpw-header-btn-close') || document.querySelector('[vw-plugin-wrapper] .btn-close');
                    if (closeBtn) closeBtn.click();
                } catch (_) {}
            }
        }
        global.toggleVLibras = toggleVLibras;

        async function getTranslatedMetadata(meta, lang) {
            if (!meta || lang === 'pt-BR') return meta;
            const cacheKey = `${lang}_${meta.id}`;
            if (translationCache.has(cacheKey)) return translationCache.get(cacheKey);

            const pack = await loadLanguagePack(lang);
            if (pack && pack[meta.id]) {
                const cached = pack[meta.id];
                const tr = {
                    ...meta,
                    name: cached.name || meta.name,
                    badge: cached.badge || meta.badge,
                    summary: cached.summary || meta.summary,
                    clinical: cached.clinical || meta.clinical,
                    functions: (cached.functions && cached.functions.length) ? cached.functions : (meta.functions || [])
                };
                translationCache.set(cacheKey, tr);
                return tr;
            }
            return meta;
        }

        async function speakText(text, lang = currentLang, itemId = null) {
            if (!text) return false;
            const cleanText = text.replace(/^(Narrate|Narra|Narre)[^:]*:\s*/i, '').trim();
            const thisSpeechId = ++activeSpeechId;
            mozokTriggerVLibras(cleanText);

            if (currentAudio) {
                try { currentAudio.pause(); currentAudio.currentTime = 0; } catch (_) {}
                currentAudio = null;
            }
            if ('speechSynthesis' in global) {
                try { global.speechSynthesis.cancel(); } catch (_) {}
            }

            const playAndWait = (audioObj) => new Promise((resolve) => {
                let settled = false;
                const done = () => { if (!settled) { settled = true; resolve(true); } };
                audioObj.onended = done;
                audioObj.onerror = () => { if (!settled) { settled = true; resolve(false); } };
                audioObj.play().catch(() => { if (!settled) { settled = true; resolve(false); } });
            });

            const skipStaticIds = new Set(['HIPPOCAMPUS', 'NEURON_SYNAPSE']);
            if (itemId && !skipStaticIds.has(itemId)) {
                const staticMp3Url = `./assets/audio/${encodeURIComponent(lang)}/${encodeURIComponent(itemId)}.mp3`;
                const audio = new Audio(staticMp3Url);
                if (thisSpeechId !== activeSpeechId) return false;
                currentAudio = audio;
                const ok = await playAndWait(audio);
                if (ok) return true;
            }

            if (thisSpeechId === activeSpeechId && 'speechSynthesis' in global) {
                return new Promise((resolve) => {
                    try {
                        const utter = new SpeechSynthesisUtterance(cleanText);
                        utter.lang = lang;
                        utter.rate = 1.03;
                        utter.onend = () => resolve(true);
                        utter.onerror = () => resolve(false);
                        global.speechSynthesis.speak(utter);
                    } catch (_) {
                        resolve(false);
                    }
                });
            }
            return false;
        }

        async function narrateCurrentSelection() {
            const rawMeta = isMicroMode
                ? (neuralMicro ? neuralMicro.getPartMetadata(selectedNeuronPartId) : NEURON_PARTS_META[selectedNeuronPartId])
                : (ontologyMap.get(selectedStructureId) || MOZOK_ONTOLOGY[0]);
            if (!rawMeta) return false;
            const meta = (currentLang !== 'pt-BR') ? await getTranslatedMetadata(rawMeta, currentLang) : rawMeta;
            const clinicalPrefix = (currentLang === 'pt-BR') ? 'Correlação clínica: ' :
                (currentLang === 'es-ES') ? 'Correlación clínica: ' :
                (currentLang === 'it-IT') ? 'Correlazione clinica: ' :
                (currentLang === 'uk-UA') ? 'Клінічна кореляція: ' : 'Clinical correlation: ';
            return await speakText(`${meta.name}. ${meta.summary} ${clinicalPrefix}${meta.clinical}`, currentLang, rawMeta.id);
        }

        async function toggleNarrateCurrentSelection() {
            const btnPop = document.getElementById('btn-popup-narrate');
            const btnCard = document.getElementById('btn-narrate-card');
            if (currentAudio || ('speechSynthesis' in global && global.speechSynthesis.speaking)) {
                activeSpeechId++;
                if (currentAudio) {
                    try { currentAudio.pause(); currentAudio.currentTime = 0; } catch (_) {}
                    currentAudio = null;
                }
                if ('speechSynthesis' in global) global.speechSynthesis.cancel();
                const sb = document.getElementById('mozok-subtitle-bar');
                if (sb) { sb.classList.remove('visible'); sb.hidden = true; }
                const dict = UI_I18N[currentLang] || UI_I18N['pt-BR'];
                if (btnPop) btnPop.textContent = dict.btn_narrate || '🔊 Narrar';
                if (btnCard) btnCard.textContent = dict.btn_narrate_card || '🔊 Narrar Ficha';
                return;
            }
            if (btnPop) btnPop.textContent = '⏹ Parar';
            if (btnCard) btnCard.textContent = '⏹ Parar';
            try {
                await narrateCurrentSelection();
            } finally {
                const dict = UI_I18N[currentLang] || UI_I18N['pt-BR'];
                if (btnPop) btnPop.textContent = dict.btn_narrate || '🔊 Narrar';
                if (btnCard) btnCard.textContent = dict.btn_narrate_card || '🔊 Narrar Ficha';
            }
        }

        global.narrateAboutModal = function () {
            const dict = UI_I18N[currentLang] || UI_I18N['pt-BR'];
            const narration = dict.about_tts_narration || UI_I18N['pt-BR'].about_tts_narration;
            speakText(narration, currentLang, 'ABOUT_MOZOK');
        };

        // =====================================================================
        // HUD CLÍNICO, POP-UP FLUTUANTE E LISTA ONTOLÓGICA (45/45)
        // =====================================================================
        function renderHUDFields(meta, showFloatingPopup = false) {
            if (!meta) return;

            document.getElementById('card-category-badge').textContent = meta.badge || meta.category;
            document.getElementById('card-title').textContent = meta.name;
            document.getElementById('card-latin').textContent = meta.latin;
            document.getElementById('card-summary').textContent = meta.summary;
            document.getElementById('card-clinical').textContent = meta.clinical;

            const doiInfo = (meta.doi && meta.citation)
                ? { doi: meta.doi, citation: meta.citation }
                : (MOZOK_SCIENTIFIC_DOIS[meta.id] || { doi: '10.1016/j.neuroimage.2009.04.041', citation: 'Fonov, V. et al. NeuroImage 54, 313–327 (2011).' });
            const doiUrl = `https://doi.org/${doiInfo.doi}`;

            const cardDoiLink = document.getElementById('card-doi-link');
            const cardDoiCit = document.getElementById('card-doi-citation');
            if (cardDoiLink) {
                cardDoiLink.href = doiUrl;
                cardDoiLink.textContent = `DOI: ${doiInfo.doi} ↗`;
            }
            if (cardDoiCit) cardDoiCit.textContent = doiInfo.citation;

            const popupDoiLink = document.getElementById('popup-doi-link');
            const popupDoiCit = document.getElementById('popup-doi-citation');
            if (popupDoiLink) {
                popupDoiLink.href = doiUrl;
                popupDoiLink.textContent = `DOI: ${doiInfo.doi} ↗`;
            }
            if (popupDoiCit) popupDoiCit.textContent = doiInfo.citation;

            const fnList = document.getElementById('card-functions');
            fnList.innerHTML = '';
            (meta.functions || []).forEach((fn) => {
                const li = document.createElement('li');
                li.textContent = fn;
                fnList.appendChild(li);
            });

            const ntRow = document.getElementById('card-neurotransmitters');
            ntRow.innerHTML = '';
            (meta.neurotransmitters || []).forEach((nt) => {
                const chip = document.createElement('span');
                chip.className = 'nt-chip';
                chip.textContent = nt;
                ntRow.appendChild(chip);
            });

            popupBadgeEl.textContent = meta.badge || meta.category;
            popupTitleEl.textContent = meta.name;
            popupLatinEl.textContent = meta.latin;
            popupSummaryEl.textContent = meta.summary;

            popupTagsEl.innerHTML = '';
            (meta.neurotransmitters || []).slice(0, 3).forEach((nt) => {
                const tag = document.createElement('span');
                tag.className = 'popup-tag';
                tag.textContent = nt;
                popupTagsEl.appendChild(tag);
            });

            const hudDict = UI_I18N[currentLang] || UI_I18N['pt-BR'];
            if (isMicroMode) {
                btnPopupIsolate.textContent = (currentLang === 'pt-BR') ? '⚡ Disparar Pulso' : '⚡ Fire Pulse';
                const backText = (currentLang === 'pt-BR') ? '🧠 Voltar ao SNC' : '🧠 Back to CNS';
                btnPopupMicro.textContent = backText;
                document.getElementById('btn-card-dive').textContent = backText;
            } else {
                const isIso = cnsAnatomy && cnsAnatomy.isolatedId === selectedStructureId;
                const showAllText = (currentLang === 'pt-BR') ? '🔄 Mostrar Tudo' : '🔄 Show All';
                const isolateText = hudDict.btn_isolate || '🧩 Isolar Peça 3D';
                btnPopupIsolate.textContent = isIso ? showAllText : isolateText;
                document.getElementById('btn-isolate-piece').textContent = isIso ? showAllText : isolateText;
                const diveText = hudDict.btn_dive || '🔬 Ver Neurônios';
                btnPopupMicro.textContent = diveText;
                document.getElementById('btn-card-dive').textContent = diveText;
            }

            setPopupHiddenState(showFloatingPopup);
        }

        async function updateHUDAndPopup(rawMeta, showFloatingPopup = false) {
            if (!rawMeta) return;
            if (currentLang !== 'pt-BR') {
                const pack = await loadLanguagePack(currentLang);
                if (pack && pack[rawMeta.id]) {
                    const cached = pack[rawMeta.id];
                    const trMeta = {
                        ...rawMeta,
                        name: cached.name || rawMeta.name,
                        badge: cached.badge || rawMeta.badge,
                        summary: cached.summary || rawMeta.summary,
                        clinical: cached.clinical || rawMeta.clinical,
                        functions: (cached.functions && cached.functions.length) ? cached.functions : (rawMeta.functions || [])
                    };
                    renderHUDFields(trMeta, showFloatingPopup);
                    return;
                }
            }
            renderHUDFields(rawMeta, showFloatingPopup);
        }

        function renderStructureList() {
            const listEl = document.getElementById('structure-list');
            const searchInput = document.getElementById('search-input');
            const searchVal = (searchInput ? searchInput.value : '').trim().toLowerCase();
            listEl.innerHTML = '';

            const filtered = MOZOK_ONTOLOGY.filter((item) => {
                const catOk = (activeCategory === 'ALL') || (item.category === activeCategory);
                const searchOk = !searchVal ||
                    item.name.toLowerCase().includes(searchVal) ||
                    item.latin.toLowerCase().includes(searchVal) ||
                    item.summary.toLowerCase().includes(searchVal) ||
                    item.clinical.toLowerCase().includes(searchVal);
                return catOk && searchOk;
            });

            document.getElementById('structure-count-pill').textContent = `${filtered.length} / ${MOZOK_ONTOLOGY.length}`;
            const langMap = (currentLang !== 'pt-BR' && translatedListNames[currentLang]) ? translatedListNames[currentLang] : null;

            if (filtered.length === 0) {
                const emptyState = document.createElement('div');
                emptyState.className = 'atlas-empty-state';
                emptyState.textContent = 'Nenhuma estrutura encontrada para este filtro ou busca.';
                listEl.appendChild(emptyState);
                return;
            }

            filtered.forEach((item) => {
                const card = document.createElement('button');
                card.type = 'button';
                card.className = 'structure-item' + (item.id === selectedStructureId ? ' active' : '');
                card.dataset.id = item.id;
                card.setAttribute('aria-pressed', item.id === selectedStructureId ? 'true' : 'false');

                const trItem = langMap && langMap[item.id];
                const displayName = (trItem && trItem.name) ? trItem.name : item.name;
                const rawBadge = (trItem && trItem.badge) ? trItem.badge : item.badge;
                const displayBadge = rawBadge.split('•')[0].trim();

                const top = document.createElement('div');
                top.className = 'struct-item-top';

                const badgeSpan = document.createElement('span');
                badgeSpan.className = 'struct-item-badge';
                badgeSpan.textContent = displayBadge;

                const nameSpan = document.createElement('span');
                nameSpan.className = 'struct-item-name';
                nameSpan.textContent = displayName;

                top.appendChild(badgeSpan);
                top.appendChild(nameSpan);

                const latinDiv = document.createElement('div');
                latinDiv.className = 'struct-item-latin';
                latinDiv.textContent = item.latin;

                card.appendChild(top);
                card.appendChild(latinDiv);
                card.addEventListener('click', () => {
                    lastPopupTriggerEl = card;
                    selectMacroStructure(item.id, true, true);
                    if (global.innerWidth <= 1180) closeMobileDrawers();
                });
                listEl.appendChild(card);
            });
        }

        function setActiveTopViewBtn(activeBtnId) {
            const hudDict = UI_I18N[currentLang] || UI_I18N['pt-BR'];
            const isoTxt = hudDict.btn_isolate || '🧩 Isolar Peça 3D';
            const isoBtn = document.getElementById('btn-isolate-piece');
            if (isoBtn) {
                isoBtn.classList.remove('active');
                isoBtn.textContent = isoTxt;
            }
            if (!isMicroMode && btnPopupIsolate) {
                btnPopupIsolate.textContent = isoTxt;
            }
            ['btn-view-external', 'btn-view-xray', 'btn-view-vascular', 'btn-view-micro'].forEach((id) => {
                const el = document.getElementById(id);
                if (el) {
                    const active = id === activeBtnId;
                    el.classList.toggle('active', active);
                    el.setAttribute('aria-pressed', active ? 'true' : 'false');
                }
            });
        }

        function selectMacroStructure(structureId, focusCamera = true, showFloatingPopup = true) {
            userWheelZoomActive = false;
            const meta = ontologyMap.get(structureId);
            if (!meta) return;
            selectedStructureId = structureId;

            if (isMicroMode) {
                setMicrocosmosMode(false);
            }

            if (cnsAnatomy) {
                cnsAnatomy.selectStructure(structureId);
                const btnMeninges = document.getElementById('btn-meninges');
                if (btnMeninges) {
                    btnMeninges.classList.toggle('active', !!cnsAnatomy.meningesVisible);
                    btnMeninges.setAttribute('aria-pressed', cnsAnatomy.meningesVisible ? 'true' : 'false');
                }
            }
            if (runtime.fallback2dActive) {
                fallback2D.setSelectedStructure(structureId);
            }

            updateHUDAndPopup(meta, showFloatingPopup);

            document.querySelectorAll('.structure-item').forEach((el) => {
                const isActive = el.dataset.id === structureId;
                el.classList.toggle('active', isActive);
                el.setAttribute('aria-pressed', isActive ? 'true' : 'false');
                if (isActive && focusCamera) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
            });

            if (focusCamera && cnsAnatomy && global.THREE) {
                const anchor = cnsAnatomy.getStructureWorldAnchor(structureId);
                const sideX = Math.abs(anchor.x) > 0.6 ? Math.sign(anchor.x) * 7.5 : 4.2;
                const sideZ = anchor.z < -2.0 ? -11.5 : 11.5;
                const distScale = anchor.y < -10.0 ? 1.35 : 1.0;
                const camTarget = new global.THREE.Vector3(anchor.x * 0.45, anchor.y, anchor.z * 0.45);
                const camPos = camTarget.clone().add(new global.THREE.Vector3(sideX * distScale, 2.2, sideZ * distScale));
                flyCameraTo(camTarget, camPos, 0.72);
            }

            if (voiceEnabled) {
                narrateCurrentSelection();
            } else if (vlibrasActive) {
                mozokTriggerVLibras(`${meta.name}. ${meta.summary}`);
            }
        }

        function selectNeuronSubPart(partId, focusCamera = true, showFloatingPopup = true) {
            selectedNeuronPartId = partId;
            if (neuralMicro) neuralMicro.selectedPartId = partId;
            const meta = (neuralMicro && typeof neuralMicro.getPartMetadata === 'function')
                ? neuralMicro.getPartMetadata(partId)
                : (NEURON_PARTS_META[partId] || NEURON_PARTS_META['NEURON_SOMA']);
            updateHUDAndPopup(meta, showFloatingPopup);

            document.querySelectorAll('.neuron-part-btn').forEach((btn) => {
                const active = btn.dataset.part === partId;
                btn.classList.toggle('active', active);
                btn.setAttribute('aria-pressed', active ? 'true' : 'false');
            });

            if (focusCamera && neuralMicro && global.THREE) {
                const anchor = neuralMicro.getPartWorldAnchor(partId);
                const camTarget = anchor.clone();
                const camPos = anchor.clone().add(new global.THREE.Vector3(0.0, 1.4, 9.8));
                flyCameraTo(camTarget, camPos, 0.65);
            }

            if (voiceEnabled) {
                narrateCurrentSelection();
            } else if (vlibrasActive && meta) {
                mozokTriggerVLibras(`${meta.name}. ${meta.summary}`);
            }
        }

        async function ensureNeuralMicroLoaded() {
            if (neuralMicro) return neuralMicro;
            if (!renderer || !scene || !global.THREE) return null;
            if (neuralMicroLoading) return neuralMicroLoading;

            neuralMicroLoading = (async () => {
                if (meshProgressPillEl) {
                    meshProgressPillEl.textContent = '🔬 Carregando conectoma neural Camada V...';
                    meshProgressPillEl.hidden = false;
                }
                await loadScriptOnce('./js/neural-microcosmos-3d.js');
                neuralMicro = new global.NeuralMicrocosmos3D(scene, renderer);
                global.neuralMicro = neuralMicro;

                const neuronCountLabel = document.getElementById('neuron-count-label');
                const gpuTierPill = document.getElementById('gpu-tier-pill');
                if (neuralMicro.gpuTierInfo) {
                    if (neuronCountLabel) neuronCountLabel.textContent = String(neuralMicro.targetNeuronCount);
                    if (gpuTierPill) gpuTierPill.textContent = neuralMicro.gpuTierInfo.tier;
                    document.querySelectorAll('.neuron-density-btn').forEach((btn) => {
                        btn.classList.toggle('active', Number(btn.dataset.count) === neuralMicro.targetNeuronCount);
                    });
                }
                if (meshProgressPillEl) meshProgressPillEl.hidden = true;
                return neuralMicro;
            })();

            try {
                return await neuralMicroLoading;
            } catch (err) {
                neuralMicroLoading = null;
                if (meshProgressPillEl) meshProgressPillEl.hidden = true;
                return null;
            }
        }

        function resolvePathologySeverityState(diseaseKey, rawSeverity, explicitUnit = false) {
            const sevApi = global.MozokSeverity;
            const num = Number(rawSeverity);
            const sliderMax = pathologySeveritySlider ? Number(pathologySeveritySlider.max) : 100;
            const isUnit = explicitUnit || (Number.isFinite(num) && ((num > 0 && num < 1) || (num === 1 && sliderMax <= 1)));
            if (sevApi && typeof sevApi.classifySeverity === 'function') {
                return sevApi.classifySeverity(
                    Number.isFinite(num) ? rawSeverity : 75,
                    diseaseKey,
                    isUnit
                );
            }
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
            const pct = isUnit
                ? Math.round(Math.max(0, Math.min(1, num)) * 100)
                : Math.round(Math.max(0, Math.min(100, Number.isFinite(num) ? num : 75)));
            const tier = pct >= 70 ? 'critical' : (pct >= 40 ? 'warning' : 'healthy');
            const badgeLabel = tier === 'critical' ? 'CRÍTICO' : (tier === 'warning' ? 'ALERTA' : 'LEVE / ESTÁVEL');
            const color = tier === 'critical' ? '#fb7185' : (tier === 'warning' ? '#fde047' : '#34d399');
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

        async function setMicrocosmosMode(enable) {
            isMicroMode = !!enable;
            if (enable && renderer) {
                await ensureNeuralMicroLoaded();
            }

            if (cnsAnatomy) cnsAnatomy.rootGroup.visible = !enable;
            if (neuralMicro) neuralMicro.setVisible(enable, selectedStructureId);

            document.getElementById('neuron-parts-bar').classList.toggle('visible', enable);
            document.getElementById('btn-view-micro').classList.toggle('active', enable);
            document.getElementById('btn-view-micro').setAttribute('aria-pressed', enable ? 'true' : 'false');

            const curDisease = pathologySelect ? pathologySelect.value : 'HEALTHY';
            const curSev = resolvePathologySeverityState(curDisease, pathologySeveritySlider ? pathologySeveritySlider.value : 75).normalized;

            if (enable) {
                setActiveTopViewBtn('btn-view-micro');
                selectNeuronSubPart(selectedNeuronPartId || 'NEURON_SOMA', false, false);
                if (neuralMicro) neuralMicro.setPathologySimulation(curDisease, curSev);
                if (camera && controls && global.THREE) {
                    flyCameraTo(new global.THREE.Vector3(0.0, 0.5, 0.0), new global.THREE.Vector3(0.0, 1.5, 22.5), 0.75);
                }
            } else {
                setActiveTopViewBtn('btn-view-external');
                if (cnsAnatomy) {
                    cnsAnatomy.setViewMode('EXTERNAL');
                    cnsAnatomy.setPathologySimulation(curDisease, curSev);
                }
                const meta = ontologyMap.get(selectedStructureId) || MOZOK_ONTOLOGY[0];
                updateHUDAndPopup(meta, false);
                if (camera && controls && global.THREE) {
                    flyCameraTo(new global.THREE.Vector3(0, -1.0, 0), new global.THREE.Vector3(0, 1.5, getDefaultCameraZ()), 0.75);
                }
            }
        }

        // =====================================================================
        // MÁQUINA DE ESTADOS CLÍNICOS (7 PATOLOGIAS + ESTADO SAUDÁVEL COERENTE)
        // =====================================================================
        function applyPathologySelection(diseaseKey, severityVal, focusCameraOnDiseaseChange = false) {
            const key = PATHOLOGY_PROFILES[diseaseKey] ? diseaseKey : 'HEALTHY';
            const profile = PATHOLOGY_PROFILES[key];
            const sevState = resolvePathologySeverityState(key, severityVal);
            const isHealthy = sevState.isHealthy;
            const sev = sevState.normalized;

            currentDiseaseKey = key;
            currentSeverity = sev;
            isStrokeActive = (key === 'ISCHEMIC_STROKE' && sev > 0.01);
            hypoxiaProgress = isStrokeActive ? sev : 0.0;

            if (pathologySelect && pathologySelect.value !== key) {
                pathologySelect.value = key;
            }

            if (pathologySeveritySlider) {
                pathologySeveritySlider.disabled = sevState.sliderDisabled;
                if (sevState.sliderDisabled) {
                    pathologySeveritySlider.setAttribute('aria-disabled', 'true');
                } else {
                    pathologySeveritySlider.removeAttribute('aria-disabled');
                }
                pathologySeveritySlider.value = String(sevState.percent);
                pathologySeveritySlider.setAttribute('aria-valuetext', sevState.severityText);
            }

            if (pathologySevLabel) {
                pathologySevLabel.textContent = sevState.severityText;
                pathologySevLabel.style.color = sevState.color;
            }

            const simCard = document.querySelector('.pathology-sim-card');
            if (simCard) {
                simCard.dataset.severityTier = sevState.tier;
            }

            if (btnStrokeCard) {
                btnStrokeCard.classList.toggle('active', isStrokeActive);
                btnStrokeCard.setAttribute('aria-pressed', isStrokeActive ? 'true' : 'false');
                btnStrokeCard.disabled = isStrokeActive;
                btnStrokeCard.setAttribute('aria-disabled', isStrokeActive ? 'true' : 'false');
            }
            if (btnRestoreCard) {
                btnRestoreCard.disabled = sevState.restoreDisabled;
                btnRestoreCard.setAttribute('aria-disabled', sevState.restoreDisabled ? 'true' : 'false');
                if (isHealthy && focusCameraOnDiseaseChange) {
                    btnRestoreCard.classList.add('emerald-flash');
                    setTimeout(() => btnRestoreCard.classList.remove('emerald-flash'), 650);
                }
            }

            if (focusCameraOnDiseaseChange && !isMicroMode) {
                if (isHealthy) {
                    if (cnsAnatomy) cnsAnatomy.setViewMode('EXTERNAL');
                    if (camera && controls && global.THREE) {
                        flyCameraTo(new global.THREE.Vector3(0, -1.0, 0), new global.THREE.Vector3(0, 1.5, getDefaultCameraZ()), 0.75);
                    }
                } else if (profile.targetStructure && ontologyMap.has(profile.targetStructure)) {
                    selectedStructureId = profile.targetStructure;
                    if (cnsAnatomy) cnsAnatomy.selectStructure(selectedStructureId);
                    updateHUDAndPopup(ontologyMap.get(selectedStructureId), false);
                    document.querySelectorAll('.structure-item').forEach((el) => {
                        const isActive = el.dataset.id === selectedStructureId;
                        el.classList.toggle('active', isActive);
                        el.setAttribute('aria-pressed', isActive ? 'true' : 'false');
                    });
                    if (cnsAnatomy && camera && global.THREE) {
                        const anchor = cnsAnatomy.getStructureWorldAnchor(selectedStructureId);
                        const sideX = Math.abs(anchor.x) > 0.6 ? Math.sign(anchor.x) * 6.8 : 4.0;
                        const sideZ = anchor.z < -2.0 ? -10.5 : 10.5;
                        const distScale = anchor.y < -8.0 ? 1.28 : 0.95;
                        const camTarget = new global.THREE.Vector3(anchor.x * 0.45, anchor.y, anchor.z * 0.45);
                        const camPos = camTarget.clone().add(new global.THREE.Vector3(sideX * distScale, 2.0, sideZ * distScale));
                        flyCameraTo(camTarget, camPos, 0.72);
                    }
                }
            }

            if (cnsAnatomy) cnsAnatomy.setPathologySimulation(key, sev);
            if (neuralMicro) neuralMicro.setPathologySimulation(key, sev);
            electro.setPathology(key, sev);
            if (runtime.fallback2dActive) {
                fallback2D.setPathology(key, sev);
                fallback2D.setSelectedStructure(selectedStructureId);
            }

            const stageBadge = document.getElementById('pathology-stage-badge');
            if (stageBadge) {
                stageBadge.textContent = sevState.isHealthy ? profile.stage : `${sevState.badgeLabel} • ${profile.stage}`;
                stageBadge.style.color = sevState.color;
                stageBadge.dataset.severityTier = sevState.tier;
            }
            const noteEl = document.getElementById('pathology-clinical-note');
            if (noteEl) noteEl.textContent = profile.note;

            const pDoi = MOZOK_PATHOLOGY_DOIS[key] || MOZOK_PATHOLOGY_DOIS['HEALTHY'];
            const pDoiLink = document.getElementById('pathology-doi-link');
            const pDoiCit = document.getElementById('pathology-doi-citation');
            if (pDoiLink && pDoi) {
                pDoiLink.href = `https://doi.org/${pDoi.doi}`;
                pDoiLink.textContent = `DOI: ${pDoi.doi} ↗`;
            }
            if (pDoiCit && pDoi) pDoiCit.textContent = pDoi.citation;

            document.getElementById('bm-abeta-tau').textContent = profile.abetaTau;
            document.getElementById('bm-nfl-prion').textContent = profile.nflPrion;
            document.getElementById('bm-ocb').textContent = profile.ocb;
        }

        // =====================================================================
        // PROJEÇÃO 3D -> 2D DO POP-UP FLUTUANTE
        // =====================================================================
        const tempProjVec = global.THREE ? new global.THREE.Vector3() : null;

        function updateFloatingPopupPosition() {
            const drawerOpen = (leftDrawer && leftDrawer.classList.contains('mobile-open')) ||
                               (rightDrawer && rightDrawer.classList.contains('mobile-open'));
            if (!popupVisible || drawerOpen) {
                if (!popupEl.hidden) setPopupHiddenState(false);
                return;
            }

            const vw = global.innerWidth;
            const vh = global.innerHeight;
            const isPhoneLayout = vw <= 640;
            const isTabletOrCompact = vw <= 1180;

            if (isPhoneLayout || runtime.fallback2dActive || !camera || !tempProjVec || !cnsAnatomy) {
                pinDotEl.classList.add('hidden');
                leaderLineEl.style.display = 'none';
                if (runtime.fallback2dActive && !isPhoneLayout) {
                    const popupW = popupEl.offsetWidth || 332;
                    const popupH = popupEl.offsetHeight || 260;
                    const boxX = isTabletOrCompact
                        ? Math.max(16, Math.round((vw - popupW) * 0.5))
                        : (vw <= 1440 ? 298 : 368);
                    const bannerEl = fallbackStageEl ? fallbackStageEl.querySelector('.fallback-2d-banner') : null;
                    const bannerBottom = bannerEl ? Math.ceil(bannerEl.getBoundingClientRect().bottom) : 168;
                    const minTop = Math.max(88, bannerBottom + 12);
                    const boxY = Math.max(88, Math.min(vh - popupH - 80, minTop));
                    popupEl.style.left = `${Math.min(vw - popupW - 16, boxX)}px`;
                    popupEl.style.top = `${boxY}px`;
                } else {
                    popupEl.style.left = '';
                    popupEl.style.top = '';
                }
                return;
            }

            const anchorWorld = (isMicroMode && neuralMicro)
                ? neuralMicro.getPartWorldAnchor(selectedNeuronPartId)
                : cnsAnatomy.getStructureWorldAnchor(selectedStructureId);

            tempProjVec.copy(anchorWorld).project(camera);
            if (tempProjVec.z > 1.0) {
                pinDotEl.classList.add('hidden');
                leaderLineEl.style.display = 'none';
                return;
            }

            pinDotEl.classList.remove('hidden');
            leaderLineEl.style.display = 'block';

            const screenX = (tempProjVec.x * 0.5 + 0.5) * vw;
            const screenY = (-tempProjVec.y * 0.5 + 0.5) * vh;

            pinDotEl.style.left = `${screenX}px`;
            pinDotEl.style.top = `${screenY}px`;

            const popupWidth = popupEl.offsetWidth || 300;
            const popupHeight = popupEl.offsetHeight || 220;
            let boxX, boxY;

            if (isTabletOrCompact) {
                boxX = Math.max(10, Math.min(vw - popupWidth - 10, (vw - popupWidth) * 0.5));
                boxY = Math.max(92, Math.min(vh - popupHeight - 74, vh - popupHeight - 78));
            } else {
                const leftPad = vw <= 1440 ? 296 : 368;
                const rightPad = vw <= 1440 ? 326 : 392;
                const minX = leftPad;
                const maxX = Math.max(minX + 16, vw - rightPad - popupWidth - 12);
                boxX = screenX + 42;
                if (boxX > maxX) boxX = screenX - popupWidth - 42;
                boxX = Math.max(minX, Math.min(maxX, boxX));
                boxY = Math.max(82, Math.min(vh - popupHeight - 76, screenY - 90));
            }

            popupEl.style.left = `${boxX}px`;
            popupEl.style.top = `${boxY}px`;

            const attachX = (boxX > screenX) ? boxX : (boxX + popupWidth);
            const attachY = boxY + Math.min(42, popupHeight * 0.3);

            leaderLineEl.setAttribute('x1', String(screenX));
            leaderLineEl.setAttribute('y1', String(screenY));
            leaderLineEl.setAttribute('x2', String(attachX));
            leaderLineEl.setAttribute('y2', String(attachY));
        }

        // =====================================================================
        // LOOP CONTÍNUO DE ELETROFISIOLOGIA + RENDERIZAÇÃO 3D (INDEPENDENTE)
        // =====================================================================
        let lastFrameTs = performance.now();
        let elapsedSec = 0;

        function evaluateContinuousMultiscaleZoom() {
            if (!camera || !controls) return;
            const dist = camera.position.distanceTo(controls.target);
            const minD = 0.16, maxD = 45.0;
            const clampedD = Math.max(minD, Math.min(maxD, dist));
            const depthPct = Math.round((1.0 - (Math.log(clampedD) - Math.log(minD)) / (Math.log(maxD) - Math.log(minD))) * 100);
            if (scaleSlider && document.activeElement !== scaleSlider) {
                scaleSlider.value = String(Math.max(0, Math.min(100, depthPct)));
                scaleSlider.setAttribute('aria-valuetext', `${scaleSlider.value}%`);
            }
            if (scaleTierLabel) {
                if (isMicroMode) {
                    scaleTierLabel.textContent = dist < 4.5 ? '50 nm • Organelas/Sinapse' : '15 µm • Neurônio Camada V';
                } else {
                    scaleTierLabel.textContent = dist < 8.0 ? '1.5 cm • Núcleos Subcorticais' : '15 cm • Macro SNC';
                }
            }
            if (isMicroMode && neuralMicro && typeof neuralMicro.setMultiscaleDepth === 'function') {
                neuralMicro.setMultiscaleDepth(dist);
            }
        }

        let mainRafId = null;
        let webglResizeObserver = null;
        let lastViewportW = 0;
        let lastViewportH = 0;

        function getDefaultCameraZ() {
            const w = Math.max(1, webglContainer ? webglContainer.clientWidth : global.innerWidth);
            const h = Math.max(1, webglContainer ? webglContainer.clientHeight : global.innerHeight);
            return (w / h) < 0.75 ? 28.0 : 22.0;
        }

        function syncWebGLViewportSize(force = false) {
            if (!renderer || !camera) return false;
            const rectW = webglContainer ? webglContainer.clientWidth : 0;
            const rectH = webglContainer ? webglContainer.clientHeight : 0;
            const w = Math.max(0, Math.round(rectW || global.innerWidth || 0));
            const h = Math.max(0, Math.round(rectH || global.innerHeight || 0));
            if (w < 2 || h < 2) return false;
            const pr = Math.min(global.devicePixelRatio || 1, 2);
            if (!force && w === lastViewportW && h === lastViewportH && renderer.getPixelRatio() === pr) {
                return true;
            }
            lastViewportW = w;
            lastViewportH = h;
            renderer.setPixelRatio(pr);
            renderer.setSize(w, h, true);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            return true;
        }

        function scheduleMainLoop() {
            if (mainRafId !== null || document.hidden) return;
            lastFrameTs = performance.now();
            mainRafId = global.requestAnimationFrame(mainFrameLoop);
        }

        function stopMainLoop() {
            if (mainRafId !== null) {
                global.cancelAnimationFrame(mainRafId);
                mainRafId = null;
            }
        }

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                stopMainLoop();
            } else {
                scheduleMainLoop();
            }
        });

        global.addEventListener('pagehide', () => {
            stopMainLoop();
            if (camAnimId) {
                global.cancelAnimationFrame(camAnimId);
                camAnimId = null;
            }
            if (webglResizeObserver) {
                webglResizeObserver.disconnect();
                webglResizeObserver = null;
            }
        });

        function mainFrameLoop(now) {
            mainRafId = null;
            if (document.hidden) return;
            mainRafId = global.requestAnimationFrame(mainFrameLoop);
            const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTs) / 1000));
            lastFrameTs = now;
            elapsedSec += dt;

            // 1. Sempre atualiza eletrofisiologia 2D + osciloscópio (funciona mesmo sem WebGL!)
            electro.step(dt, elapsedSec);
            if (neuralMicro) {
                neuralMicro.update(dt, elapsedSec);
            }
            const mv = (isMicroMode && neuralMicro) ? neuralMicro.membranePotentialMv : electro.membranePotentialMv;
            const freq = (isMicroMode && neuralMicro) ? neuralMicro.firingRateHz : electro.firingRateHz;
            const cbf = (isMicroMode && neuralMicro) ? neuralMicro.cbfPerfusion : electro.cbfPerfusion;
            const cond = (isMicroMode && neuralMicro) ? neuralMicro.conductionVelocityMs : electro.conductionVelocityMs;

            const prof = PATHOLOGY_PROFILES[currentDiseaseKey] || PATHOLOGY_PROFILES['HEALTHY'];
            const mvEl = document.getElementById('spike-mv-readout');
            if (mvEl) mvEl.textContent = `${(Number.isFinite(mv) ? mv : -70.0).toFixed(1)} mV`;
            const fEl = document.getElementById('tel-firing-rate');
            if (fEl) fEl.textContent = `${(Number.isFinite(freq) ? freq : 18.0).toFixed(1)} Hz`;
            const cbfEl = document.getElementById('tel-cbf');
            if (cbfEl) cbfEl.textContent = `${Number.isFinite(cbf) ? cbf : 54} mL/100g`;
            const condEl = document.getElementById('tel-conduction');
            if (condEl) condEl.textContent = `${Number.isFinite(cond) ? cond : 110} m/s`;

            electro.render(currentDiseaseKey === 'HEALTHY' ? '#00f2fe' : prof.color);

            if (popupVisible) {
                updateFloatingPopupPosition();
            }

            // 2. Se WebGL ativo, atualiza controles e renderiza cena 3D
            if (renderer && scene && camera && controls && cnsAnatomy && !runtime.fallback2dActive && !runtime.webglContextLost) {
                if (!syncWebGLViewportSize()) return;
                if (isStrokeActive) {
                    hypoxiaProgress = Math.min(1.0, hypoxiaProgress + dt * 0.12);
                    cnsAnatomy.setStrokeState(true, hypoxiaProgress);
                }
                controls.update();
                evaluateContinuousMultiscaleZoom();
                cnsAnatomy.update(dt, elapsedSec);
                renderer.render(scene, camera);
            }
        }

        // =====================================================================
        // MOTOR WEBGL 3D COM LOADING PROGRESSIVO + FALLBACK 2D RESILIENTE
        // =====================================================================
        function activate2DFallback(reasonMsg) {
            runtime.webglAvailable = false;
            runtime.fallback2dActive = true;
            if (viewportOverlayEl) viewportOverlayEl.hidden = true;
            if (meshProgressPillEl) meshProgressPillEl.hidden = true;
            if (webglContainer) webglContainer.hidden = true;
            fallback2D.mount(reasonMsg);
            fallback2D.setSelectedStructure(selectedStructureId);
            fallback2D.setPathology(currentDiseaseKey, currentSeverity);
            syncPanSlidersFromWorld(lastPanX, lastWorldPanY);
        }

        async function initWebGLEngine() {
            if (viewportOverlayEl) {
                viewportOverlayEl.hidden = false;
                if (viewportStatusMsgEl) viewportStatusMsgEl.textContent = 'Inicializando motor WebGL 3D...';
            }
            if (typeof global.THREE === 'undefined' || typeof global.CNSAnatomy3D !== 'function' || !hasWebGLSupport()) {
                activate2DFallback('WebGL desativado ou sem suporte neste navegador — Modo Anatômico 2D ativo.');
                return false;
            }

            try {
                // Cleanup previous renderer if retrying
                if (renderer && renderer.domElement && renderer.domElement.parentNode) {
                    renderer.domElement.parentNode.removeChild(renderer.domElement);
                    renderer.dispose();
                }

                const initW = Math.max(2, Math.round((webglContainer && webglContainer.clientWidth) || global.innerWidth || 1280));
                const initH = Math.max(2, Math.round((webglContainer && webglContainer.clientHeight) || global.innerHeight || 720));

                scene = new global.THREE.Scene();
                camera = new global.THREE.PerspectiveCamera(42, initW / initH, 0.015, 500);
                camera.position.set(0, 1.5, getDefaultCameraZ());

                renderer = new global.THREE.WebGLRenderer({
                    antialias: true,
                    alpha: true,
                    powerPreference: 'high-performance'
                });
                renderer.toneMapping = global.THREE.ACESFilmicToneMapping;
                renderer.toneMappingExposure = 1.15;

                if (webglContainer) {
                    webglContainer.hidden = false;
                    webglContainer.appendChild(renderer.domElement);
                }
                syncWebGLViewportSize(true);

                if (typeof global.ResizeObserver === 'function' && webglContainer && !webglResizeObserver) {
                    webglResizeObserver = new global.ResizeObserver(() => {
                        syncResponsiveDrawerInert();
                        syncWebGLViewportSize();
                    });
                    webglResizeObserver.observe(webglContainer);
                }

                renderer.domElement.addEventListener('webglcontextlost', (e) => {
                    e.preventDefault();
                    runtime.webglContextLost = true;
                    activate2DFallback('Contexto GPU/WebGL perdido — Alternado automaticamente para Modo 2D.');
                });

                renderer.domElement.addEventListener('webglcontextrestored', () => {
                    runtime.webglContextLost = false;
                    initWebGLEngine();
                });

                controls = new global.THREE.OrbitControls(camera, renderer.domElement);
                controls.enableDamping = true;
                controls.dampingFactor = 0.065;
                controls.minDistance = 0.14;
                controls.maxDistance = 85.0;
                controls.target.set(0, -1.0, 0);

                cnsAnatomy = new global.CNSAnatomy3D(scene, camera, renderer);
                global.cnsAnatomy = cnsAnatomy;

                runtime.webglAvailable = true;
                runtime.fallback2dActive = false;
                runtime.webglContextLost = false;
                runtime.cortexMeshLod = 'PLACEHOLDER';
                fallback2D.unmount();

                // Bind 3D raycasting + wheel listeners on new canvas
                bindCanvasInteractions();

                // Sync current selection & pathology immediately
                cnsAnatomy.selectStructure(selectedStructureId);
                cnsAnatomy.setPathologySimulation(currentDiseaseKey, currentSeverity);
                renderer.render(scene, camera);

                if (viewportOverlayEl) viewportOverlayEl.hidden = true;

                // Progressive binary mesh loading (LOD0 -> Full 81,924 vertices)
                if (global.MozokMeshLoader) {
                    if (meshProgressPillEl) {
                        meshProgressPillEl.textContent = '🧠 Carregando córtex MNI152 (LOD0 • 92 KB)...';
                        meshProgressPillEl.hidden = false;
                    }
                    try {
                        const lod0 = await global.MozokMeshLoader.loadLod0Mesh('./data');
                        if (cnsAnatomy && lod0) {
                            cnsAnatomy.upgradeCortexMesh(lod0, false);
                            runtime.cortexMeshLod = 'LOD0';
                            renderer.render(scene, camera);
                        }
                        if (meshProgressPillEl) {
                            meshProgressPillEl.textContent = '🧠 Refinando 81.924 vértices MNI152...';
                        }
                        const fullMesh = await global.MozokMeshLoader.loadFullMesh('./data');
                        if (cnsAnatomy && fullMesh) {
                            cnsAnatomy.upgradeCortexMesh(fullMesh, true);
                            runtime.cortexMeshLod = 'FULL';
                            cnsAnatomy.selectStructure(selectedStructureId);
                            renderer.render(scene, camera);
                        }
                        if (meshProgressPillEl) {
                            meshProgressPillEl.textContent = '✓ Córtex MNI152 (81.924 vértices)';
                        }
                    } catch (err) {
                        console.warn('[MOZOK] Mesh progressive load warning:', err);
                    } finally {
                        if (meshProgressPillEl) meshProgressPillEl.hidden = true;
                    }
                }
                return true;
            } catch (_) {
                activate2DFallback('WebGL desativado ou sem suporte neste navegador — Modo Anatômico 2D ativo.');
                return false;
            }
        }

        function bindCanvasInteractions() {
            if (!renderer || !renderer.domElement || !global.THREE) return;
            const canvas = renderer.domElement;
            const raycaster = new global.THREE.Raycaster();
            const mouseNDC = new global.THREE.Vector2();
            let pointerDownXY = { x: 0, y: 0 };

            canvas.addEventListener('wheel', () => {
                if (camAnimId) {
                    cancelAnimationFrame(camAnimId);
                    camAnimId = null;
                }
                userWheelZoomActive = true;
            }, { passive: true });

            canvas.addEventListener('pointerdown', (e) => {
                pointerDownXY.x = e.clientX;
                pointerDownXY.y = e.clientY;
            });

            canvas.addEventListener('pointermove', (e) => {
                if (!cnsAnatomy || !camera) return;
                mouseNDC.x = (e.clientX / global.innerWidth) * 2 - 1;
                mouseNDC.y = -(e.clientY / global.innerHeight) * 2 + 1;
                raycaster.setFromCamera(mouseNDC, camera);

                if (!isMicroMode) {
                    const hits = raycaster.intersectObjects(cnsAnatomy.getPickableMeshes(), false);
                    if (hits.length > 0) {
                        const hoveredId = cnsAnatomy.resolveRaycastHit(hits[0]);
                        cnsAnatomy.setHoveredStructure(hoveredId);
                        canvas.style.cursor = 'pointer';
                    } else {
                        cnsAnatomy.setHoveredStructure(null);
                        canvas.style.cursor = 'grab';
                    }
                } else if (neuralMicro) {
                    const hits = raycaster.intersectObjects(neuralMicro.interactiveParts, false);
                    canvas.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
                }
            });

            canvas.addEventListener('pointerup', (e) => {
                const dist = Math.hypot(e.clientX - pointerDownXY.x, e.clientY - pointerDownXY.y);
                if (dist > 6 || !camera) return;

                mouseNDC.x = (e.clientX / global.innerWidth) * 2 - 1;
                mouseNDC.y = -(e.clientY / global.innerHeight) * 2 + 1;
                raycaster.setFromCamera(mouseNDC, camera);

                if (isMicroMode && neuralMicro) {
                    const hits = raycaster.intersectObjects(neuralMicro.interactiveParts, false);
                    if (hits.length > 0) {
                        const partId = neuralMicro.resolveRaycastHit(hits[0]);
                        if (partId) selectNeuronSubPart(partId, true, true);
                    }
                } else if (cnsAnatomy) {
                    const hits = raycaster.intersectObjects(cnsAnatomy.getPickableMeshes(), false);
                    if (hits.length > 0) {
                        const structId = cnsAnatomy.resolveRaycastHit(hits[0]);
                        if (structId) selectMacroStructure(structId, true, true);
                    }
                }
            });
        }

        // =====================================================================
        // I18N (5 IDIOMAS)
        // =====================================================================
        async function applyLanguage(lang) {
            currentLang = lang;
            const dict = UI_I18N[lang] || UI_I18N['pt-BR'];
            document.documentElement.lang = lang;

            document.querySelectorAll('[data-i18n]').forEach((el) => {
                const key = el.dataset.i18n;
                if (!dict[key]) return;
                if (el.tagName === 'INPUT') el.placeholder = dict[key];
                else if (el.tagName === 'OPTION') el.text = dict[key];
                else if (el.id === 'cat-chip-all') el.textContent = `${dict[key]} (${MOZOK_ONTOLOGY.length})`;
                else el.textContent = dict[key];
            });
            document.querySelectorAll('[data-i18n-html]').forEach((el) => {
                const key = el.dataset.i18nHtml;
                if (dict[key]) el.innerHTML = dict[key];
            });

            if (lang !== 'pt-BR') {
                const pack = await loadLanguagePack(lang);
                if (pack) translatedListNames[lang] = pack;
            }

            const meta = isMicroMode
                ? (neuralMicro ? neuralMicro.getPartMetadata(selectedNeuronPartId) : NEURON_PARTS_META[selectedNeuronPartId])
                : (ontologyMap.get(selectedStructureId) || MOZOK_ONTOLOGY[0]);
            if (meta) await updateHUDAndPopup(meta, popupVisible);
            renderStructureList();
        }

        // =====================================================================
        // BINDINGS DE CONTROLES, MENUS E MÓDULOS SOB DEMANDA
        // =====================================================================
        document.getElementById('btn-view-external')?.addEventListener('click', () => {
            if (isMicroMode) setMicrocosmosMode(false);
            setActiveTopViewBtn('btn-view-external');
            if (cnsAnatomy) cnsAnatomy.setViewMode('EXTERNAL');
        });

        document.getElementById('btn-view-xray')?.addEventListener('click', () => {
            if (isMicroMode) setMicrocosmosMode(false);
            setActiveTopViewBtn('btn-view-xray');
            if (cnsAnatomy) cnsAnatomy.setViewMode('XRAY');
        });

        document.getElementById('btn-view-vascular')?.addEventListener('click', () => {
            if (isMicroMode) setMicrocosmosMode(false);
            setActiveTopViewBtn('btn-view-vascular');
            if (cnsAnatomy) cnsAnatomy.setViewMode('VASCULAR');
        });

        document.getElementById('btn-meninges')?.addEventListener('click', (e) => {
            if (isMicroMode) setMicrocosmosMode(false);
            if (!cnsAnatomy) return;
            const nextState = !cnsAnatomy.meningesVisible;
            cnsAnatomy.setMeningesVisible(nextState);
            e.currentTarget.classList.toggle('active', nextState);
            e.currentTarget.setAttribute('aria-pressed', nextState ? 'true' : 'false');
            if (nextState) selectMacroStructure('MENINGES_DURA_ARACHNOID_PIA', true, false);
        });

        document.getElementById('btn-view-micro')?.addEventListener('click', () => {
            setMicrocosmosMode(!isMicroMode);
        });

        document.getElementById('btn-body-shell')?.addEventListener('click', (e) => {
            if (!cnsAnatomy || typeof cnsAnatomy.setBodyShellVisible !== 'function') return;
            const nextState = !cnsAnatomy.bodyShellVisible;
            cnsAnatomy.setBodyShellVisible(nextState);
            e.currentTarget.classList.toggle('active', nextState);
            setTopbarMenuOpen(false);
        });

        document.getElementById('btn-home-view')?.addEventListener('click', () => {
            if (runtime.fallback2dActive) {
                setPanTargetXY(0, -1.0);
                if (scaleSlider) scaleSlider.value = '18';
                fallback2D.setTransform(0, -1.0, scaleSliderToZoom(18));
                return;
            }
            if (isMicroMode) {
                flyCameraTo(new global.THREE.Vector3(0.0, 0.5, 0.0), new global.THREE.Vector3(0.0, 1.5, 22.5), 0.75);
            } else if (cnsAnatomy) {
                cnsAnatomy.setViewMode('EXTERNAL');
                setActiveTopViewBtn('btn-view-external');
                flyCameraTo(new global.THREE.Vector3(0, -6.5, 0), new global.THREE.Vector3(0, -2.0, 34.0), 0.85);
            }
        });

        if (moreBtn && moreMenu) {
            moreBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                setTopbarMenuOpen(moreMenu.hidden);
            });
            document.addEventListener('click', (e) => {
                if (!moreMenu.hidden && !moreMenu.contains(e.target) && e.target !== moreBtn) {
                    setTopbarMenuOpen(false);
                }
            });
            global.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && !moreMenu.hidden) {
                    setTopbarMenuOpen(false);
                    moreBtn.focus();
                }
            });
        }

        // Pan Controls & Keyboard
        document.getElementById('btn-pan-left')?.addEventListener('click', () => panCameraBy(-1.4, 0));
        document.getElementById('btn-pan-right')?.addEventListener('click', () => panCameraBy(1.4, 0));
        document.getElementById('btn-pan-up')?.addEventListener('click', () => panCameraBy(0, 1.8));
        document.getElementById('btn-pan-down')?.addEventListener('click', () => panCameraBy(0, -1.8));
        document.getElementById('btn-pan-reset')?.addEventListener('click', () => setPanTargetXY(0, -1.0));

        if (sliderPanX) {
            sliderPanX.addEventListener('input', (e) => {
                setPanTargetXY(parseFloat(e.target.value) || 0, controls ? controls.target.y : lastWorldPanY);
            });
        }
        if (sliderPanY) {
            sliderPanY.addEventListener('input', (e) => {
                const worldY = panSliderToWorldY(e.target.value);
                setPanTargetXY(controls ? controls.target.x : lastPanX, worldY);
            });
        }

        if (scaleSlider) {
            scaleSlider.addEventListener('input', (e) => {
                userWheelZoomActive = true;
                const pct = parseFloat(e.target.value) || 0;
                scaleSlider.setAttribute('aria-valuetext', `${Math.round(pct)}%`);
                if (runtime.fallback2dActive) {
                    fallback2D.setTransform(lastPanX, lastWorldPanY, scaleSliderToZoom(pct));
                    return;
                }
                if (!camera || !controls) return;
                const minD = 0.16, maxD = 45.0;
                const targetDist = Math.exp(Math.log(maxD) - (pct / 100.0) * (Math.log(maxD) - Math.log(minD)));
                const dir = camera.position.clone().sub(controls.target).normalize();
                if (dir.lengthSq() < 0.0001) dir.set(0, 0.08, 1).normalize();
                if (pct >= 58) controls.target.set(0, 0.5, 0);
                camera.position.copy(controls.target).addScaledVector(dir, targetDist);
                controls.update();
                evaluateContinuousMultiscaleZoom();
            });
        }

        let spacePanActive = false;
        global.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && popupVisible) {
                e.preventDefault();
                setPopupHiddenState(false);
                return;
            }
            if (e.key === 'Escape' && moreMenu && !moreMenu.hidden) {
                setTopbarMenuOpen(false);
                if (moreBtn) moreBtn.focus({ preventScroll: true });
                return;
            }
            if (document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
            if (concicModuleApi && concicModuleApi.isActive && concicModuleApi.isActive() && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
            if (e.code === 'Space' && !spacePanActive && controls && renderer && global.THREE) {
                spacePanActive = true;
                controls.mouseButtons.LEFT = global.THREE.MOUSE.PAN;
                renderer.domElement.style.cursor = 'move';
            } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
                panCameraBy(-1.1, 0);
            } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
                panCameraBy(1.1, 0);
            } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
                panCameraBy(0, 1.4);
            } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
                panCameraBy(0, -1.4);
            } else if (e.key === 'r' || e.key === 'R') {
                setPanTargetXY(0, -1.0);
            } else if (e.key === 'F11') {
                e.preventDefault();
                toggleFullscreen();
            }
        });

        global.addEventListener('keyup', (e) => {
            if (e.code === 'Space' && controls && renderer && global.THREE) {
                spacePanActive = false;
                controls.mouseButtons.LEFT = global.THREE.MOUSE.ROTATE;
                renderer.domElement.style.cursor = 'grab';
            }
        });

        function toggleFullscreen() {
            if (global.ipc && typeof global.ipc.postMessage === 'function') {
                global.ipc.postMessage('TOGGLE_FULLSCREEN');
            }
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(() => {});
            } else {
                document.exitFullscreen().catch(() => {});
            }
        }
        document.getElementById('btn-fullscreen')?.addEventListener('click', () => {
            setTopbarMenuOpen(false);
            toggleFullscreen();
        });

        // Voice & Language
        document.getElementById('btn-voice')?.addEventListener('click', (e) => {
            voiceEnabled = !voiceEnabled;
            e.currentTarget.classList.toggle('active', voiceEnabled);
            e.currentTarget.setAttribute('aria-pressed', voiceEnabled ? 'true' : 'false');
            if (voiceEnabled) {
                narrateCurrentSelection();
            } else {
                if (currentAudio) { currentAudio.pause(); currentAudio = null; }
                if ('speechSynthesis' in global) global.speechSynthesis.cancel();
            }
        });

        document.getElementById('lang-select')?.addEventListener('change', async (e) => {
            activeSpeechId++;
            if (currentAudio) {
                try { currentAudio.pause(); currentAudio.currentTime = 0; } catch (_) {}
                currentAudio = null;
            }
            if ('speechSynthesis' in global) {
                try { global.speechSynthesis.cancel(); } catch (_) {}
            }
            await applyLanguage(e.target.value);
            if (voiceEnabled) narrateCurrentSelection();
        });

        document.getElementById('btn-vlibras')?.addEventListener('click', () => {
            setTopbarMenuOpen(false);
            toggleVLibras();
        });

        // Categories & Search
        document.querySelectorAll('.cat-chip').forEach((chip) => {
            chip.addEventListener('click', () => {
                document.querySelectorAll('.cat-chip').forEach((c) => {
                    c.classList.remove('active');
                    c.setAttribute('aria-pressed', 'false');
                });
                chip.classList.add('active');
                chip.setAttribute('aria-pressed', 'true');
                activeCategory = chip.dataset.cat;
                if (!isMicroMode && cnsAnatomy) cnsAnatomy.filterByCategory(activeCategory);
                renderStructureList();
            });
        });

        document.getElementById('search-input')?.addEventListener('input', renderStructureList);

        // Neuron sub-parts & density
        document.querySelectorAll('.neuron-part-btn').forEach((btn) => {
            btn.addEventListener('click', async () => {
                if (!isMicroMode) await setMicrocosmosMode(true);
                selectNeuronSubPart(btn.dataset.part, true, true);
            });
        });

        document.querySelectorAll('.neuron-density-btn').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const micro = await ensureNeuralMicroLoaded();
                if (!micro) return;
                const newCount = micro.setNeuronCount(Number(btn.dataset.count));
                const lbl = document.getElementById('neuron-count-label');
                if (lbl) lbl.textContent = String(newCount);
                document.querySelectorAll('.neuron-density-btn').forEach((b) => {
                    b.classList.toggle('active', Number(b.dataset.count) === newCount);
                });
            });
        });

        // Popup & Card Action Buttons
        document.getElementById('btn-close-popup')?.addEventListener('click', () => setPopupHiddenState(false));

        if (btnPopupIsolate) {
            btnPopupIsolate.addEventListener('click', () => {
                if (isMicroMode) {
                    electro.triggerManualSpike();
                    if (neuralMicro) neuralMicro.triggerManualSpike();
                } else if (cnsAnatomy) {
                    const hudDict = UI_I18N[currentLang] || UI_I18N['pt-BR'];
                    const isolated = cnsAnatomy.isolateStructure(selectedStructureId);
                    const labelTxt = isolated ? (hudDict.btn_restore || '🔄 Mostrar Tudo') : (hudDict.btn_isolate || '🧩 Isolar Peça 3D');
                    btnPopupIsolate.textContent = labelTxt;
                    const rightIso = document.getElementById('btn-isolate-piece');
                    if (rightIso) {
                        rightIso.textContent = labelTxt;
                        rightIso.classList.toggle('active', isolated);
                    }
                }
            });
        }

        if (btnPopupMicro) {
            btnPopupMicro.addEventListener('click', () => setMicrocosmosMode(!isMicroMode));
        }
        document.getElementById('btn-popup-narrate')?.addEventListener('click', toggleNarrateCurrentSelection);

        document.getElementById('btn-isolate-piece')?.addEventListener('click', (e) => {
            if (isMicroMode) setMicrocosmosMode(false);
            if (!cnsAnatomy) return;
            const hudDict = UI_I18N[currentLang] || UI_I18N['pt-BR'];
            const isolated = cnsAnatomy.isolateStructure(selectedStructureId);
            const labelTxt = isolated ? (hudDict.btn_restore || '🔄 Mostrar Tudo') : (hudDict.btn_isolate || '🧩 Isolar Peça 3D');
            e.currentTarget.classList.toggle('active', isolated);
            e.currentTarget.textContent = labelTxt;
            if (btnPopupIsolate) btnPopupIsolate.textContent = labelTxt;
        });

        document.getElementById('btn-card-dive')?.addEventListener('click', () => setMicrocosmosMode(!isMicroMode));
        document.getElementById('btn-narrate-card')?.addEventListener('click', toggleNarrateCurrentSelection);
        document.getElementById('btn-stimulate-neuron')?.addEventListener('click', () => {
            electro.triggerManualSpike();
            if (neuralMicro) neuralMicro.triggerManualSpike();
        });

        // Pathology Event Listeners
        if (pathologySelect) {
            pathologySelect.addEventListener('change', () => {
                const key = pathologySelect.value;
                const curPct = pathologySeveritySlider ? parseFloat(pathologySeveritySlider.value) : NaN;
                const sev = key === 'HEALTHY' ? 0 : (currentDiseaseKey === 'HEALTHY' || !(curPct > 0) ? 75 : curPct);
                applyPathologySelection(key, sev, true);
            });
        }
        if (pathologySeveritySlider) {
            pathologySeveritySlider.addEventListener('input', () => {
                const key = pathologySelect ? pathologySelect.value : 'HEALTHY';
                if (key === 'HEALTHY') {
                    applyPathologySelection('HEALTHY', 0, false);
                    return;
                }
                const raw = parseFloat(pathologySeveritySlider.value);
                applyPathologySelection(key, Number.isFinite(raw) ? raw : 75, false);
            });
        }
        if (btnStrokeCard) {
            btnStrokeCard.addEventListener('click', () => {
                if (pathologySelect) pathologySelect.value = 'ISCHEMIC_STROKE';
                applyPathologySelection('ISCHEMIC_STROKE', 85, true);
            });
        }
        if (btnRestoreCard) {
            btnRestoreCard.addEventListener('click', () => {
                if (pathologySelect) pathologySelect.value = 'HEALTHY';
                applyPathologySelection('HEALTHY', 0, true);
            });
        }

        // Mobile Drawers
        if (mobBtnAtlas) {
            mobBtnAtlas.addEventListener('click', () => {
                const willOpen = !leftDrawer.classList.contains('mobile-open');
                closeMobileDrawers();
                if (willOpen) {
                    leftDrawer.classList.add('mobile-open');
                    mobBtnAtlas.classList.add('active');
                    mobBtnAtlas.setAttribute('aria-expanded', 'true');
                }
                syncResponsiveDrawerInert();
            });
        }
        if (mobBtnClinical) {
            mobBtnClinical.addEventListener('click', () => {
                const willOpen = !rightDrawer.classList.contains('mobile-open');
                closeMobileDrawers();
                if (willOpen) {
                    rightDrawer.classList.add('mobile-open');
                    mobBtnClinical.classList.add('active');
                    mobBtnClinical.setAttribute('aria-expanded', 'true');
                }
                syncResponsiveDrawerInert();
            });
        }
        if (mobBtnNeurons) {
            mobBtnNeurons.addEventListener('click', async () => {
                closeMobileDrawers();
                await setMicrocosmosMode(!isMicroMode);
                mobBtnNeurons.classList.toggle('active', isMicroMode);
            });
        }
        if (mobBtnPan) {
            mobBtnPan.addEventListener('click', () => {
                closeMobileDrawers();
                const vis = navPanHud.classList.toggle('mobile-visible');
                mobBtnPan.classList.toggle('active', vis);
                mobBtnPan.setAttribute('aria-expanded', vis ? 'true' : 'false');
                syncResponsiveDrawerInert();
            });
        }
        document.getElementById('btn-close-left-drawer')?.addEventListener('click', closeMobileDrawers);
        document.getElementById('btn-close-right-drawer')?.addEventListener('click', closeMobileDrawers);

        // About Modal (accessible hidden + inert + focus restoration)
        const aboutModal = document.getElementById('mozok-about-modal');
        const btnAbout = document.getElementById('btn-about');
        function openAboutModal() {
            setTopbarMenuOpen(false);
            if (!aboutModal) return;
            aboutModal.hidden = false;
            aboutModal.removeAttribute('inert');
            aboutModal.classList.remove('hidden');
            const closeBtn = document.getElementById('btn-close-about-modal');
            if (closeBtn) closeBtn.focus();
        }
        function closeAboutModal() {
            if (!aboutModal) return;
            aboutModal.classList.add('hidden');
            aboutModal.hidden = true;
            aboutModal.setAttribute('inert', '');
            if (btnAbout && !moreMenu.hidden) btnAbout.focus();
        }
        btnAbout?.addEventListener('click', openAboutModal);
        document.getElementById('btn-close-about-modal')?.addEventListener('click', closeAboutModal);
        document.getElementById('btn-close-about-footer')?.addEventListener('click', closeAboutModal);
        aboutModal?.addEventListener('click', (e) => {
            if (e.target === aboutModal) closeAboutModal();
        });
        global.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && aboutModal && !aboutModal.hidden) {
                closeAboutModal();
            }
        });

        // Lazy Module Bridges (Intro, CONCIC, Research)
        const moduleBridge = {
            getCnsAnatomy: () => cnsAnatomy,
            getNeuralMicro: () => neuralMicro,
            getCurrentLang: () => currentLang,
            getVlibrasActive: () => vlibrasActive,
            setVlibrasActive: (v) => { vlibrasActive = !!v; },
            getVoiceEnabled: () => voiceEnabled,
            setVoiceEnabled: (v) => { voiceEnabled = !!v; },
            getIsMicroMode: () => isMicroMode,
            setMicrocosmosMode,
            selectMacroStructure,
            selectNeuronSubPart,
            applyPathologySelection,
            flyCameraTo,
            narrateCurrentSelection,
            mozokTriggerVLibras,
            syncSpeechWithVLibras: mozokTriggerVLibras,
            toggleVLibras,
            getCurrentAudio: () => currentAudio,
            clearCurrentAudio: () => {
                if (currentAudio) {
                    try { currentAudio.pause(); } catch (_) {}
                    currentAudio = null;
                }
            }
        };

        async function launchIntroPresentation(startPaused = false) {
            setTopbarMenuOpen(false);
            closeAboutModal();
            await loadScriptOnce('./js/mozok-intro-cinematic.js');
            if (!introModuleApi && global.MozokIntroCinematic) {
                introModuleApi = global.MozokIntroCinematic.init(moduleBridge);
            }
            if (introModuleApi) introModuleApi.start(startPaused);
        }
        document.getElementById('btn-tour')?.addEventListener('click', () => launchIntroPresentation(false));
        document.getElementById('btn-replay-cyber-intro')?.addEventListener('click', () => launchIntroPresentation(true));

        document.getElementById('btn-concic')?.addEventListener('click', async () => {
            setTopbarMenuOpen(false);
            await loadScriptOnce('./js/mozok-concic-deck.js');
            if (!concicModuleApi && global.MozokConcicDeck) {
                concicModuleApi = global.MozokConcicDeck.init(moduleBridge);
            }
            if (concicModuleApi) {
                if (concicModuleApi.isActive()) concicModuleApi.close();
                else concicModuleApi.start();
            }
        });

        document.getElementById('btn-research-eval')?.addEventListener('click', async () => {
            setTopbarMenuOpen(false);
            await loadScriptOnce('./js/mozok-research-eval.js');
            if (!researchModuleApi && global.MozokResearchEval) {
                researchModuleApi = global.MozokResearchEval.init();
            }
            if (researchModuleApi) researchModuleApi.open();
        });

        // Window Resize
        global.addEventListener('resize', () => {
            syncResponsiveDrawerInert();
            syncWebGLViewportSize();
        });

        // Studio API backward compatibility
        function setCleanHUDMode(clean = true) {
            document.body.classList.toggle('clean-hud-mode', !!clean);
            if (clean) setPopupHiddenState(false);
        }
        const urlQuery = new URLSearchParams(global.location.search);
        if (urlQuery.get('clean_hud') === '1' || urlQuery.get('clean_hud') === 'true') {
            setCleanHUDMode(true);
        }

        global.MozokStudioAPI = {
            setCleanHUD: setCleanHUDMode,
            selectStructure: selectMacroStructure,
            applyPathology: applyPathologySelection,
            setPathologyState: applyPathologySelection,
            getOntology: () => MOZOK_ONTOLOGY,
            getPathologies: () => PATHOLOGY_PROFILES,
            captureFramePNG: (width = 1920, height = 1080) => {
                if (!renderer || !camera || !scene) return null;
                const prevAspect = camera.aspect;
                renderer.setSize(width, height, false);
                camera.aspect = width / height;
                camera.updateProjectionMatrix();
                renderer.render(scene, camera);
                const dataUrl = renderer.domElement.toDataURL('image/png');
                syncWebGLViewportSize(true);
                camera.aspect = prevAspect;
                camera.updateProjectionMatrix();
                return dataUrl;
            }
        };

        // =====================================================================
        // SERVICE WORKER OFFLINE VERSIONADO & CHECK DE VERSÃO SEGURO
        // =====================================================================
        function setupServiceWorkerAndVersionCheck() {
            if ('serviceWorker' in navigator && global.isSecureContext) {
                navigator.serviceWorker.register('./sw.js', { scope: './' }).then((reg) => {
                    reg.addEventListener('updatefound', () => {
                        const nw = reg.installing;
                        if (!nw) return;
                        nw.addEventListener('statechange', () => {
                            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
                                const toast = document.getElementById('mozok-update-toast');
                                if (toast) toast.hidden = false;
                            }
                        });
                    });
                }).catch(() => {});
            }

            async function checkVersionSoft() {
                if (!navigator.onLine) return;
                try {
                    const res = await fetch('./version.json', { cache: 'no-cache' });
                    if (!res.ok) return;
                    const vData = await res.json();
                    if (vData && vData.version && vData.version !== APP_VERSION) {
                        const toast = document.getElementById('mozok-update-toast');
                        if (toast) toast.hidden = false;
                    }
                } catch (_) {}
            }
            document.getElementById('btn-reload-update')?.addEventListener('click', () => global.location.reload());
            setTimeout(checkVersionSoft, 8000);
        }

        // =====================================================================
        // INICIALIZAÇÃO ORDENADA E RESILIENTE (ATLAS + OSCILOSCÓPIO -> WEBGL)
        // =====================================================================
        renderStructureList();
        selectMacroStructure('FRONTAL_LOBE', false, false);
        applyPathologySelection('HEALTHY', 0, false);
        syncPanSlidersFromWorld(0.0, -1.0);
        setPopupHiddenState(false);
        setTopbarMenuOpen(false);
        syncResponsiveDrawerInert();

        // Inicia loop contínuo imediatamente (osciloscópio funciona no instante 0!)
        scheduleMainLoop();

        // Inicializa motor WebGL com fallback 2D automático + SW offline versionado
        initWebGLEngine();
        setupServiceWorkerAndVersionCheck();
    });
})(window);
