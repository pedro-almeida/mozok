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

    function getUiDict(lang) {
        const i18n = global.MozokI18n;
        if (i18n && i18n.UI_I18N) {
            return i18n.UI_I18N[lang] || i18n.UI_I18N['pt-BR'] || {};
        }
        return {};
    }

    function panYValueText(sliderVal, lang = 'pt-BR') {
        const dict = getUiDict(lang);
        const v = Number(sliderVal) || 0;
        if (Math.abs(v) <= 8) return dict.pan_y_center || 'Encéfalo (centro)';
        if (v > 8) return (dict.pan_y_cranial || 'Polo craniano (+{val}%)').replace('{val}', String(v));
        return (dict.pan_y_caudal || 'Medula e SNP ({val}%)').replace('{val}', String(v));
    }

    function formatDoiLinkElement(linkEl, doi, doiUrl) {
        if (!linkEl) return;
        linkEl.href = doiUrl;
        linkEl.textContent = '';
        const cleanDoi = String(doi || '').trim();
        linkEl.appendChild(document.createTextNode('DOI: '));
        const parts = cleanDoi.split('/');
        parts.forEach((part, idx) => {
            if (idx > 0) {
                linkEl.appendChild(document.createTextNode('/'));
                linkEl.appendChild(document.createElement('wbr'));
            }
            linkEl.appendChild(document.createTextNode(part));
        });
        linkEl.appendChild(document.createTextNode(' ↗'));
    }

    document.addEventListener('DOMContentLoaded', () => {
        const dataApi = global.MozokData;
        const i18nApi = global.MozokI18n;
        const viewStateApi = global.MozokViewState;
        const narrationApi = global.MozokNarration;
        if (!dataApi || !i18nApi) return;

        const {
            MOZOK_ONTOLOGY,
            ontologyMap,
            MOZOK_SCIENTIFIC_DOIS,
            MOZOK_PATHOLOGY_DOIS,
            PATHOLOGY_PROFILES,
            NEURON_PARTS_META
        } = dataApi;
        const { UI_I18N, loadLanguagePack, getPathologyStrings } = i18nApi;

        // DOM References
        const webglContainer = document.getElementById('webgl-container');
        const fallbackStageEl = document.getElementById('fallback-2d-stage');
        const viewportOverlayEl = document.getElementById('viewport-status-overlay');
        const viewportStatusMsgEl = document.getElementById('viewport-status-message');
        const meshProgressPillEl = document.getElementById('mesh-progress-pill');
        const statusToastEl = document.getElementById('mozok-status-toast');
        const statusToastTextEl = document.getElementById('mozok-status-toast-text');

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

        const subtitleBarEl = document.getElementById('mozok-subtitle-bar');
        const subtitleTextEl = document.getElementById('mozok-subtitle-text');
        const narrationStatusBadgeEl = document.getElementById('narration-status-badge');
        const narrationTimeReadoutEl = document.getElementById('narration-time-readout');
        const narrationProgressBarEl = document.getElementById('narration-progress-bar');
        const narrationRateSelect = document.getElementById('narration-rate-select');
        const narrationVolumeSlider = document.getElementById('narration-volume-slider');

        // App State
        let currentLang = 'pt-BR';
        const translationCache = new Map();
        const translatedListNames = {};
        let viewState = viewStateApi ? viewStateApi.createInitialState() : {
            viewMode: 'EXTERNAL',
            layers: { meninges: false, bodyShell: false },
            isolatedId: null
        };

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
        let currentSeverityTraceColor = '#34d399';
        let statusToastTimer = null;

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
            onSelectStructure: (id) => selectMacroStructure(id, true, global.innerWidth <= 1180),
            onRetryWebGL: () => initWebGLEngine()
        });

        // Lazy module instances
        let introModuleApi = null;
        let concicModuleApi = null;
        let researchModuleApi = null;

        function dictNow() {
            return UI_I18N[currentLang] || UI_I18N['pt-BR'];
        }

        function showStatusToast(message, durationMs = 5500) {
            if (!statusToastEl || !statusToastTextEl || !message) return;
            statusToastTextEl.textContent = message;
            statusToastEl.hidden = false;
            clearTimeout(statusToastTimer);
            if (durationMs > 0) {
                statusToastTimer = setTimeout(() => {
                    statusToastEl.hidden = true;
                }, durationMs);
            }
        }

        document.getElementById('btn-close-status-toast')?.addEventListener('click', () => {
            clearTimeout(statusToastTimer);
            if (statusToastEl) statusToastEl.hidden = true;
        });

        function resetRightPanelScroll() {
            if (!rightDrawer) return;
            rightDrawer.scrollTop = 0;
            if (typeof rightDrawer.scrollTo === 'function') {
                try { rightDrawer.scrollTo({ top: 0, behavior: 'auto' }); } catch (_) {}
            }
        }

        // =====================================================================
        // HELPERS DE ACESSIBILIDADE PARA OVERLAYS E GAVETAS
        // =====================================================================
        function setPopupHiddenState(visible) {
            // On desktop (>1180px), the right panel is permanently docked as the unified inspector;
            // keep floating popup hidden on desktop to prevent duplication & 3D/scale overlap.
            const effectiveVisible = Boolean(visible) && global.innerWidth <= 1180;
            popupVisible = effectiveVisible;
            if (!popupEl) return;
            if (effectiveVisible) {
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

        function positionTopbarMoreMenu() {
            if (!moreMenu || moreMenu.hidden) return;
            const topbarEl = document.querySelector('.topbar');
            const topbarRect = topbarEl ? topbarEl.getBoundingClientRect() : null;
            const topOffset = topbarRect ? Math.ceil(topbarRect.bottom + 8) : 72;
            moreMenu.style.top = `${topOffset}px`;
            if (global.innerWidth > 1180 && rightDrawer) {
                const rightRect = rightDrawer.getBoundingClientRect();
                const rightClearance = Math.max(16, Math.ceil(global.innerWidth - rightRect.left + 12));
                moreMenu.style.right = `${rightClearance}px`;
            } else {
                moreMenu.style.right = '8px';
            }
        }

        function setTopbarMenuOpen(open) {
            if (!moreBtn || !moreMenu) return;
            moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
            moreMenu.hidden = !open;
            if (open) {
                if (global.innerWidth <= 1180) closeMobileDrawers();
                moreMenu.removeAttribute('inert');
                moreMenu.classList.add('open');
                positionTopbarMoreMenu();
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
                document.body.classList.toggle('pan-hud-mobile-open', isMobileDrawerMode && navPanHud.classList.contains('mobile-visible'));
            }
            if (!isMobileDrawerMode && popupVisible) {
                setPopupHiddenState(false);
            }
            if (moreMenu && !moreMenu.hidden) {
                positionTopbarMoreMenu();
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
        let camAnimToken = 0;

        function cancelCameraFlight() {
            camAnimToken += 1;
            if (camAnimId) {
                cancelAnimationFrame(camAnimId);
                camAnimId = null;
            }
        }

        function flyCameraTo(targetLookAt, targetCamPos, durationSec = 0.72) {
            if (!camera || !controls || !global.THREE) return;
            cancelCameraFlight();
            const myToken = camAnimToken;
            const startTarget = controls.target.clone();
            const startPos = camera.position.clone();
            const t0 = performance.now();

            function step(now) {
                if (myToken !== camAnimToken) return;
                const t = Math.min(1.0, (now - t0) / (durationSec * 1000));
                const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
                controls.target.lerpVectors(startTarget, targetLookAt, ease);
                camera.position.lerpVectors(startPos, targetCamPos, ease);
                controls.update();
                syncPanSlidersFromWorld(controls.target.x, controls.target.y);
                evaluateContinuousMultiscaleZoom();
                if (t < 1.0 && myToken === camAnimToken) {
                    camAnimId = requestAnimationFrame(step);
                } else {
                    camAnimId = null;
                }
            }
            camAnimId = requestAnimationFrame(step);
        }

        function syncPanSlidersFromWorld(worldX, worldY) {
            const dict = dictNow();
            lastPanX = Math.max(-8, Math.min(8, Number(worldX) || 0));
            lastWorldPanY = Math.max(-24, Math.min(6, Number(worldY) || -1.0));
            if (sliderPanX) {
                sliderPanX.value = lastPanX.toFixed(1);
                const xValTxt = Math.abs(lastPanX) < 0.05
                    ? (dict.pan_center || 'Centro')
                    : (dict.pan_x_valuetext || 'Eixo X {val}').replace('{val}', lastPanX.toFixed(1));
                sliderPanX.setAttribute('aria-valuetext', xValTxt);
            }
            if (sliderPanY) {
                const sVal = worldYToPanSlider(lastWorldPanY);
                sliderPanY.value = String(sVal);
                sliderPanY.setAttribute('aria-valuetext', panYValueText(sVal, currentLang));
                if (panYReadoutEl) {
                    panYReadoutEl.textContent = sVal === 0 ? (dict.pan_center || 'Centro') : (sVal > 0 ? `+${sVal}%` : `${sVal}%`);
                }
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
        // VLIBRAS + LEGENDAS + NARRAÇÃO ACESSÍVEL (WEB SPEECH + ÁUDIO ESTÁTICO)
        // =====================================================================
        function syncNarrationTriggerButtons(isPlaying) {
            const dict = dictNow();
            const btnPop = document.getElementById('btn-popup-narrate');
            const btnCard = document.getElementById('btn-narrate-card');
            const stopLabel = dict.btn_stop_narration || '⏹ Parar';
            if (btnPop) btnPop.textContent = isPlaying ? stopLabel : (dict.btn_narrate || '🔊 Narrar');
            if (btnCard) btnCard.textContent = isPlaying ? stopLabel : (dict.btn_narrate_card || '🔊 Narrar Ficha');
        }

        function renderNarrationUI(nState) {
            const dict = dictNow();
            const isPlaying = nState.status === 'playing';
            syncNarrationTriggerButtons(isPlaying);

            if (!subtitleBarEl) return;
            if (!nState.captionsVisible || !nState.captionText) {
                subtitleBarEl.classList.remove('visible');
                subtitleBarEl.hidden = true;
                return;
            }

            subtitleBarEl.hidden = false;
            subtitleBarEl.classList.add('visible');

            if (subtitleTextEl) {
                subtitleTextEl.textContent = nState.captionText;
            }

            if (narrationStatusBadgeEl) {
                narrationStatusBadgeEl.dataset.status = nState.status;
                let statusText = dict.narration_status_stopped || 'Interrompido';
                if (nState.status === 'playing') {
                    statusText = nState.voiceName
                        ? `${dict.narration_status_playing || 'Reproduzindo'} (${nState.voiceName})`
                        : (dict.narration_status_playing || 'Reproduzindo');
                } else if (nState.status === 'finished') {
                    statusText = dict.narration_status_finished || 'Concluído';
                } else if (nState.status === 'unavailable') {
                    statusText = dict.narration_status_unavailable || 'Síntese de voz indisponível neste navegador — legendas acessíveis ativas.';
                } else if (nState.status === 'no-voice') {
                    statusText = dict.narration_status_no_voice || 'Nenhuma voz compatível com este idioma no sistema — legendas acessíveis ativas.';
                }
                narrationStatusBadgeEl.textContent = statusText;
            }

            if (narrationTimeReadoutEl && narrationApi) {
                if (nState.engine === 'audio' && Number.isFinite(nState.durationSec)) {
                    narrationTimeReadoutEl.textContent = `${narrationApi.formatTimeSec(nState.currentTimeSec || 0)} / ${narrationApi.formatTimeSec(nState.durationSec)}`;
                } else if (nState.engine === 'speech' && nState.status === 'playing') {
                    narrationTimeReadoutEl.textContent = `${dict.narration_duration_synth || 'Síntese ao vivo'} • ${nState.progressPercent}%`;
                } else if (nState.status === 'finished') {
                    narrationTimeReadoutEl.textContent = '100%';
                } else {
                    narrationTimeReadoutEl.textContent = '';
                }
            }

            if (narrationProgressBarEl) {
                narrationProgressBarEl.value = Math.max(0, Math.min(100, Number(nState.progressPercent) || 0));
            }
        }

        const narration = narrationApi
            ? narrationApi.createController({ onStateChange: renderNarrationUI })
            : null;
        global.MozokNarrationController = narration;

        function stopAllNarration(opts = { hideCaptions: true }) {
            clearTimeout(global._subTimeout);
            if (narration) {
                narration.stop(opts);
            } else {
                if ('speechSynthesis' in global) {
                    try { global.speechSynthesis.cancel(); } catch (_) {}
                }
                if (opts.hideCaptions !== false && subtitleBarEl) {
                    subtitleBarEl.classList.remove('visible');
                    subtitleBarEl.hidden = true;
                }
                syncNarrationTriggerButtons(false);
            }
        }

        function mozokTriggerVLibras(text) {
            if (!text) return;
            const cleanText = narrationApi ? narrationApi.sanitizeSpeechText(text) : String(text).replace(/<[^>]*>/g, '').trim();
            if (!cleanText) return;

            if (!narration || !narration.getState().captionsVisible) {
                if (subtitleBarEl && subtitleTextEl) {
                    subtitleTextEl.textContent = cleanText;
                    subtitleBarEl.hidden = false;
                    subtitleBarEl.classList.add('visible');
                }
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
                showStatusToast(dictNow().vlibras_offline_msg || 'VLibras externo indisponível offline. Legendas acessíveis ativas.');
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
                    const curSubtitle = subtitleTextEl ? subtitleTextEl.textContent : '';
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
                    functions: (cached.functions && cached.functions.length) ? cached.functions : (meta.functions || []),
                    neurotransmitters: (cached.neurotransmitters && cached.neurotransmitters.length) ? cached.neurotransmitters : (meta.neurotransmitters || [])
                };
                translationCache.set(cacheKey, tr);
                return tr;
            }
            return meta;
        }

        async function speakText(text, lang = currentLang, itemId = null) {
            if (!text) return false;
            const cleanText = narrationApi ? narrationApi.sanitizeSpeechText(text) : String(text).trim();
            if (!cleanText) return false;

            if (vlibrasActive) mozokTriggerVLibras(cleanText);

            const skipStaticIds = new Set(['HIPPOCAMPUS', 'NEURON_SYNAPSE']);
            const staticMp3Url = (itemId && !skipStaticIds.has(itemId))
                ? `./assets/audio/${encodeURIComponent(lang)}/${encodeURIComponent(itemId)}.mp3`
                : null;

            if (narration) {
                const result = await narration.speak({
                    text: cleanText,
                    lang,
                    audioUrl: staticMp3Url
                });
                return Boolean(result && result.ok);
            }
            return false;
        }

        async function narrateCurrentSelection() {
            const rawMeta = isMicroMode
                ? (neuralMicro ? neuralMicro.getPartMetadata(selectedNeuronPartId) : NEURON_PARTS_META[selectedNeuronPartId])
                : (ontologyMap.get(selectedStructureId) || MOZOK_ONTOLOGY[0]);
            if (!rawMeta) return false;
            const meta = (currentLang !== 'pt-BR') ? await getTranslatedMetadata(rawMeta, currentLang) : rawMeta;
            const clinicalPrefix = dictNow().clinical_prefix || 'Correlação clínica: ';
            return await speakText(`${meta.name}. ${meta.summary} ${clinicalPrefix}${meta.clinical}`, currentLang, rawMeta.id);
        }

        async function toggleNarrateCurrentSelection() {
            if (narration && narration.isActive()) {
                stopAllNarration({ hideCaptions: true });
                return;
            }
            await narrateCurrentSelection();
        }

        global.narrateAboutModal = function () {
            const dict = dictNow();
            const narrationText = dict.about_tts_narration || UI_I18N['pt-BR'].about_tts_narration;
            speakText(narrationText, currentLang, 'ABOUT_MOZOK');
        };

        document.getElementById('btn-narrate-about')?.addEventListener('click', () => {
            global.narrateAboutModal();
        });

        document.getElementById('mozok-subtitle-close')?.addEventListener('click', () => {
            voiceEnabled = false;
            const btnVoice = document.getElementById('btn-voice');
            if (btnVoice) {
                btnVoice.classList.remove('active');
                btnVoice.setAttribute('aria-pressed', 'false');
            }
            stopAllNarration({ hideCaptions: true });
        });

        document.getElementById('btn-narration-stop')?.addEventListener('click', () => {
            voiceEnabled = false;
            const btnVoice = document.getElementById('btn-voice');
            if (btnVoice) {
                btnVoice.classList.remove('active');
                btnVoice.setAttribute('aria-pressed', 'false');
            }
            stopAllNarration({ hideCaptions: true });
        });

        document.getElementById('btn-narration-repeat')?.addEventListener('click', () => {
            if (narration && narration.getState().lastPayload) {
                narration.repeat();
            } else {
                narrateCurrentSelection();
            }
        });

        if (narrationRateSelect) {
            narrationRateSelect.addEventListener('change', (e) => {
                if (narration) narration.setRate(parseFloat(e.target.value) || 1.0);
            });
        }

        if (narrationVolumeSlider) {
            narrationVolumeSlider.addEventListener('input', (e) => {
                const v = parseFloat(e.target.value);
                if (narration) narration.setVolume(Number.isFinite(v) ? v : 1.0);
                narrationVolumeSlider.setAttribute('aria-valuetext', `${Math.round((Number.isFinite(v) ? v : 1) * 100)}%`);
            });
        }

        // =====================================================================
        // UNIFIED VIEW MODEL + HUD CLÍNICO + LISTA ONTOLÓGICA (45/45)
        // =====================================================================
        function buildSelectionViewModel(meta) {
            const doiInfo = (meta.doi && meta.citation)
                ? { doi: meta.doi, citation: meta.citation }
                : (MOZOK_SCIENTIFIC_DOIS[meta.id] || { doi: '10.1016/j.neuroimage.2009.04.041', citation: 'Fonov, V. et al. NeuroImage 54, 313–327 (2011).' });
            return {
                id: meta.id,
                badge: meta.badge || meta.category,
                name: meta.name,
                latin: meta.latin,
                summary: meta.summary,
                clinical: meta.clinical,
                functions: meta.functions || [],
                neurotransmitters: meta.neurotransmitters || [],
                doi: doiInfo.doi,
                doiUrl: `https://doi.org/${doiInfo.doi}`,
                citation: doiInfo.citation
            };
        }

        function syncIsolateAndDiveButtons() {
            const dict = dictNow();
            const isoBtn = document.getElementById('btn-isolate-piece');
            const diveBtn = document.getElementById('btn-card-dive');
            if (isMicroMode) {
                const fireText = dict.btn_fire_pulse || '⚡ Disparar Pulso';
                const backText = dict.btn_back_cns || '🧠 Voltar ao SNC';
                if (btnPopupIsolate) btnPopupIsolate.textContent = fireText;
                if (isoBtn) {
                    isoBtn.textContent = dict.btn_isolate_piece || '🧩 Isolar Peça 3D';
                    isoBtn.classList.remove('active');
                    isoBtn.setAttribute('aria-pressed', 'false');
                }
                if (btnPopupMicro) btnPopupMicro.textContent = backText;
                if (diveBtn) diveBtn.textContent = backText;
            } else {
                const isIso = Boolean(viewState.isolatedId && viewState.isolatedId === selectedStructureId);
                const showAllText = dict.btn_show_all || '🔄 Mostrar Tudo';
                const isolateText = dict.btn_isolate_piece || '🧩 Isolar Peça 3D';
                if (btnPopupIsolate) btnPopupIsolate.textContent = isIso ? showAllText : isolateText;
                if (isoBtn) {
                    isoBtn.textContent = isIso ? showAllText : isolateText;
                    isoBtn.classList.toggle('active', isIso);
                    isoBtn.setAttribute('aria-pressed', isIso ? 'true' : 'false');
                }
                const diveText = dict.btn_card_dive || '🔬 Ver Neurônios';
                if (btnPopupMicro) btnPopupMicro.textContent = diveText;
                if (diveBtn) diveBtn.textContent = diveText;
            }
        }

        function renderHUDFields(meta, showFloatingPopup = false) {
            if (!meta) return;
            const vm = buildSelectionViewModel(meta);

            document.getElementById('card-category-badge').textContent = vm.badge;
            document.getElementById('card-title').textContent = vm.name;
            document.getElementById('card-latin').textContent = vm.latin;
            document.getElementById('card-summary').textContent = vm.summary;
            document.getElementById('card-clinical').textContent = vm.clinical;

            // Single source of truth for Structure DOI in BOTH Right Panel and Popup
            formatDoiLinkElement(document.getElementById('card-doi-link'), vm.doi, vm.doiUrl);
            const cardDoiCit = document.getElementById('card-doi-citation');
            if (cardDoiCit) cardDoiCit.textContent = vm.citation;

            formatDoiLinkElement(document.getElementById('popup-doi-link'), vm.doi, vm.doiUrl);
            const popupDoiCit = document.getElementById('popup-doi-citation');
            if (popupDoiCit) popupDoiCit.textContent = vm.citation;

            const fnList = document.getElementById('card-functions');
            fnList.innerHTML = '';
            vm.functions.forEach((fn) => {
                const li = document.createElement('li');
                li.textContent = fn;
                fnList.appendChild(li);
            });

            const ntRow = document.getElementById('card-neurotransmitters');
            ntRow.innerHTML = '';
            vm.neurotransmitters.forEach((nt) => {
                const chip = document.createElement('span');
                chip.className = 'nt-chip';
                chip.textContent = nt;
                ntRow.appendChild(chip);
            });

            popupBadgeEl.textContent = vm.badge;
            popupTitleEl.textContent = vm.name;
            popupLatinEl.textContent = vm.latin;
            popupSummaryEl.textContent = vm.summary;

            popupTagsEl.innerHTML = '';
            vm.neurotransmitters.slice(0, 3).forEach((nt) => {
                const tag = document.createElement('span');
                tag.className = 'popup-tag';
                tag.textContent = nt;
                popupTagsEl.appendChild(tag);
            });

            syncIsolateAndDiveButtons();
            setPopupHiddenState(showFloatingPopup);
        }

        async function updateHUDAndPopup(rawMeta, showFloatingPopup = false) {
            if (!rawMeta) return;
            const trMeta = (currentLang !== 'pt-BR') ? await getTranslatedMetadata(rawMeta, currentLang) : rawMeta;
            renderHUDFields(trMeta, showFloatingPopup);
        }

        function renderStructureList() {
            const listEl = document.getElementById('structure-list');
            const searchInput = document.getElementById('search-input');
            const searchVal = (searchInput ? searchInput.value : '').trim().toLowerCase();
            listEl.innerHTML = '';
            const langMap = (currentLang !== 'pt-BR' && translatedListNames[currentLang]) ? translatedListNames[currentLang] : null;

            const filtered = MOZOK_ONTOLOGY.filter((item) => {
                const catOk = (activeCategory === 'ALL') || (item.category === activeCategory);
                if (!searchVal) return catOk;
                const trItem = langMap && langMap[item.id];
                const searchOk =
                    item.name.toLowerCase().includes(searchVal) ||
                    item.latin.toLowerCase().includes(searchVal) ||
                    item.summary.toLowerCase().includes(searchVal) ||
                    item.clinical.toLowerCase().includes(searchVal) ||
                    (trItem && (
                        (trItem.name && trItem.name.toLowerCase().includes(searchVal)) ||
                        (trItem.summary && trItem.summary.toLowerCase().includes(searchVal)) ||
                        (trItem.clinical && trItem.clinical.toLowerCase().includes(searchVal))
                    ));
                return catOk && searchOk;
            });

            document.getElementById('structure-count-pill').textContent = `${filtered.length} / ${MOZOK_ONTOLOGY.length}`;

            if (filtered.length === 0) {
                const emptyState = document.createElement('div');
                emptyState.className = 'atlas-empty-state';
                emptyState.textContent = dictNow().atlas_empty_state || 'Nenhuma estrutura encontrada para este filtro ou busca.';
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
                    // On desktop right panel is always visible; keep floating popup hidden to avoid overlap/duplication.
                    selectMacroStructure(item.id, true, false);
                    if (global.innerWidth <= 1180) closeMobileDrawers();
                });
                listEl.appendChild(card);
            });
        }

        function syncViewAndLayerUI() {
            if (!viewStateApi) return;
            const states = viewStateApi.getButtonStates(viewState);
            Object.keys(states).forEach((id) => {
                const el = document.getElementById(id);
                if (!el) return;
                el.classList.toggle('active', states[id].active);
                el.setAttribute('aria-pressed', states[id].ariaPressed);
            });
            if (mobBtnNeurons) {
                const isMicro = viewState.viewMode === 'MICROCOSMOS';
                mobBtnNeurons.classList.toggle('active', isMicro);
                mobBtnNeurons.setAttribute('aria-pressed', isMicro ? 'true' : 'false');
            }
            syncIsolateAndDiveButtons();
        }

        function selectMacroStructure(structureId, focusCamera = true, showFloatingPopup = false) {
            userWheelZoomActive = false;
            const meta = ontologyMap.get(structureId);
            if (!meta) return;
            selectedStructureId = structureId;

            if (isMicroMode) {
                setMicrocosmosMode(false, { skipCameraFly: true });
            }

            if (cnsAnatomy) {
                cnsAnatomy.selectStructure(structureId);
                if (viewStateApi && cnsAnatomy.meningesVisible !== viewState.layers.meninges) {
                    viewState = viewStateApi.toggleLayer(viewState, 'meninges', Boolean(cnsAnatomy.meningesVisible));
                }
            }
            if (runtime.fallback2dActive) {
                fallback2D.setSelectedStructure(structureId);
            }

            syncViewAndLayerUI();
            resetRightPanelScroll();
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
            } else {
                stopAllNarration({ hideCaptions: true });
                if (vlibrasActive) {
                    mozokTriggerVLibras(`${meta.name}. ${meta.summary}`);
                }
            }
        }

        function selectNeuronSubPart(partId, focusCamera = true, showFloatingPopup = false) {
            selectedNeuronPartId = partId;
            if (neuralMicro) neuralMicro.selectedPartId = partId;
            const meta = (neuralMicro && typeof neuralMicro.getPartMetadata === 'function')
                ? neuralMicro.getPartMetadata(partId)
                : (NEURON_PARTS_META[partId] || NEURON_PARTS_META['NEURON_SOMA']);
            resetRightPanelScroll();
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
            } else {
                stopAllNarration({ hideCaptions: true });
                if (vlibrasActive && meta) {
                    mozokTriggerVLibras(`${meta.name}. ${meta.summary}`);
                }
            }
        }

        async function ensureNeuralMicroLoaded() {
            if (neuralMicro) return neuralMicro;
            if (!renderer || !scene || !global.THREE) return null;
            if (neuralMicroLoading) return neuralMicroLoading;

            neuralMicroLoading = (async () => {
                if (meshProgressPillEl) {
                    meshProgressPillEl.textContent = dictNow().status_micro_loading || '🔬 Carregando conectoma neural Camada V...';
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
                    isUnit,
                    currentLang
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
                    barColor: '#34d399',
                    traceColor: '#34d399',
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
            const color = tier === 'critical' ? '#fb7185' : (tier === 'warning' ? '#facc15' : '#34d399');
            return {
                diseaseKey: key,
                percent: pct,
                normalized: Number((pct / 100).toFixed(4)),
                tier,
                badgeLabel,
                severityText: `${pct}%`,
                color,
                barColor: color,
                traceColor: color,
                isHealthy: false,
                sliderDisabled: false,
                restoreDisabled: false
            };
        }

        async function setMicrocosmosMode(enable, opts = {}) {
            const wantEnable = !!enable;
            const targetMacroMode = opts.targetMacroMode || 'EXTERNAL';
            const skipCameraFly = Boolean(opts.skipCameraFly);

            if (viewStateApi) {
                viewState = viewStateApi.setViewMode(viewState, wantEnable ? 'MICROCOSMOS' : targetMacroMode);
            }
            isMicroMode = wantEnable;
            syncViewAndLayerUI();

            if (wantEnable && renderer) {
                await ensureNeuralMicroLoaded();
                // Abort if user switched back to a macro mode while loading
                if (!isMicroMode) return;
            }

            if (cnsAnatomy) {
                cnsAnatomy.rootGroup.visible = !wantEnable;
                if (wantEnable) {
                    cnsAnatomy.setMeningesVisible(false);
                    if (typeof cnsAnatomy.setBodyShellVisible === 'function') {
                        cnsAnatomy.setBodyShellVisible(false);
                    }
                }
            }
            if (neuralMicro) neuralMicro.setVisible(wantEnable, selectedStructureId);

            const neuronBar = document.getElementById('neuron-parts-bar');
            if (neuronBar) neuronBar.classList.toggle('visible', wantEnable);

            const curDisease = pathologySelect ? pathologySelect.value : 'HEALTHY';
            const curSev = resolvePathologySeverityState(curDisease, pathologySeveritySlider ? pathologySeveritySlider.value : 75).normalized;

            if (wantEnable) {
                selectNeuronSubPart(selectedNeuronPartId || 'NEURON_SOMA', false, false);
                if (neuralMicro) neuralMicro.setPathologySimulation(curDisease, curSev);
                if (!skipCameraFly && camera && controls && global.THREE) {
                    flyCameraTo(new global.THREE.Vector3(0.0, 0.5, 0.0), new global.THREE.Vector3(0.0, 1.5, 22.5), 0.75);
                }
            } else {
                const macroMode = viewState.viewMode === 'MICROCOSMOS' ? 'EXTERNAL' : viewState.viewMode;
                if (cnsAnatomy) {
                    cnsAnatomy.setViewMode(macroMode);
                    cnsAnatomy.setMeningesVisible(Boolean(viewState.layers && viewState.layers.meninges));
                    if (typeof cnsAnatomy.setBodyShellVisible === 'function') {
                        cnsAnatomy.setBodyShellVisible(Boolean(viewState.layers && viewState.layers.bodyShell));
                    }
                    cnsAnatomy.setPathologySimulation(curDisease, curSev);
                }
                const meta = ontologyMap.get(selectedStructureId) || MOZOK_ONTOLOGY[0];
                resetRightPanelScroll();
                updateHUDAndPopup(meta, false);
                if (!skipCameraFly && camera && controls && global.THREE) {
                    flyCameraTo(new global.THREE.Vector3(0, -1.0, 0), new global.THREE.Vector3(0, 1.5, getDefaultCameraZ()), 0.75);
                }
            }

            syncViewAndLayerUI();
            if (camera && controls) {
                evaluateContinuousMultiscaleZoom();
            } else if (scaleTierLabel) {
                scaleTierLabel.textContent = wantEnable
                    ? (dictNow().scale_tier_neuron || '15 µm • Neurônio Camada V')
                    : (dictNow().scale_tier_macro || '15 cm • Macro SNC');
            }
        }

        async function applyViewMode(mode) {
            const normalized = String(mode || 'EXTERNAL').toUpperCase();
            if (normalized === 'MICROCOSMOS') {
                await setMicrocosmosMode(true);
                return;
            }
            if (isMicroMode) {
                await setMicrocosmosMode(false, { targetMacroMode: normalized });
                return;
            }
            if (viewStateApi) {
                viewState = viewStateApi.setViewMode(viewState, normalized);
            }
            if (cnsAnatomy) {
                cnsAnatomy.setViewMode(normalized);
                cnsAnatomy.setMeningesVisible(Boolean(viewState.layers && viewState.layers.meninges));
                if (typeof cnsAnatomy.setBodyShellVisible === 'function') {
                    cnsAnatomy.setBodyShellVisible(Boolean(viewState.layers && viewState.layers.bodyShell));
                }
            }
            syncViewAndLayerUI();
        }

        async function toggleAnatomicalLayer(layerKey, forceValue) {
            if (!viewStateApi) return;
            const preview = viewStateApi.toggleLayer(viewState, layerKey, forceValue);
            const desired = Boolean(preview.layers[layerKey]);

            if (isMicroMode && desired) {
                await setMicrocosmosMode(false, { targetMacroMode: 'EXTERNAL', skipCameraFly: true });
            }

            viewState = viewStateApi.toggleLayer(viewState, layerKey, desired);

            if (cnsAnatomy) {
                if (layerKey === 'meninges') {
                    cnsAnatomy.setMeningesVisible(viewState.layers.meninges);
                } else if (layerKey === 'bodyShell' && typeof cnsAnatomy.setBodyShellVisible === 'function') {
                    cnsAnatomy.setBodyShellVisible(viewState.layers.bodyShell);
                }
            }

            syncViewAndLayerUI();

            if (layerKey === 'meninges' && viewState.layers.meninges) {
                selectMacroStructure('MENINGES_DURA_ARACHNOID_PIA', true, false);
            }
        }

        function resetHomeView() {
            cancelCameraFlight();
            userWheelZoomActive = false;
            setPopupHiddenState(false);

            viewState = viewStateApi ? viewStateApi.resetHome() : {
                viewMode: 'EXTERNAL',
                layers: { meninges: false, bodyShell: false },
                isolatedId: null
            };

            const wasMicro = isMicroMode;
            isMicroMode = false;

            if (neuralMicro) neuralMicro.setVisible(false);
            const neuronBar = document.getElementById('neuron-parts-bar');
            if (neuronBar) neuronBar.classList.remove('visible');

            if (cnsAnatomy) {
                cnsAnatomy.rootGroup.visible = true;
                cnsAnatomy.setViewMode('EXTERNAL');
                cnsAnatomy.setMeningesVisible(false);
                if (typeof cnsAnatomy.setBodyShellVisible === 'function') {
                    cnsAnatomy.setBodyShellVisible(false);
                }
                cnsAnatomy.setPathologySimulation(currentDiseaseKey, currentSeverity);
            }

            if (wasMicro) {
                const meta = ontologyMap.get(selectedStructureId) || MOZOK_ONTOLOGY[0];
                resetRightPanelScroll();
                updateHUDAndPopup(meta, false);
            }

            syncViewAndLayerUI();

            if (scaleSlider) {
                scaleSlider.value = '18';
                scaleSlider.setAttribute('aria-valuetext', '18%');
            }
            if (scaleTierLabel) {
                scaleTierLabel.textContent = dictNow().scale_tier_macro || '15 cm • Macro SNC';
            }

            syncPanSlidersFromWorld(0.0, -1.0);

            if (runtime.fallback2dActive) {
                fallback2D.setTransform(0, -1.0, scaleSliderToZoom(18));
            } else if (camera && controls && global.THREE) {
                const defaultZ = getDefaultCameraZ();
                controls.target.set(0, -1.0, 0);
                camera.position.set(0, 1.5, defaultZ);
                controls.update();
                evaluateContinuousMultiscaleZoom();
                if (renderer && scene) renderer.render(scene, camera);
            }
        }

        // =====================================================================
        // MÁQUINA DE ESTADOS CLÍNICOS (7 PATOLOGIAS + ESTADO SAUDÁVEL COERENTE)
        // =====================================================================
        function applyPathologySelection(diseaseKey, severityVal, focusCameraOnDiseaseChange = false) {
            const key = PATHOLOGY_PROFILES[diseaseKey] ? diseaseKey : 'HEALTHY';
            const profile = PATHOLOGY_PROFILES[key];
            const pStrings = typeof getPathologyStrings === 'function' ? getPathologyStrings(key, currentLang) : null;
            const sevState = resolvePathologySeverityState(key, severityVal);
            const isHealthy = sevState.isHealthy;
            const sev = sevState.normalized;

            currentDiseaseKey = key;
            currentSeverity = sev;
            currentSeverityTraceColor = sevState.traceColor || sevState.color || '#34d399';
            isStrokeActive = (key === 'ISCHEMIC_STROKE' && sev > 0.01);
            hypoxiaProgress = isStrokeActive ? sev : 0.0;

            if (pathologySelect) {
                if (pathologySelect.value !== key) {
                    pathologySelect.value = key;
                }
                const selectedOpt = pathologySelect.selectedOptions && pathologySelect.selectedOptions[0];
                if (selectedOpt) pathologySelect.title = selectedOpt.text;
            }

            if (pathologySeveritySlider) {
                pathologySeveritySlider.disabled = sevState.sliderDisabled;
                if (sevState.sliderDisabled) {
                    pathologySeveritySlider.setAttribute('aria-disabled', 'true');
                } else {
                    pathologySeveritySlider.removeAttribute('aria-disabled');
                }
                pathologySeveritySlider.value = String(sevState.percent);
                pathologySeveritySlider.dataset.severityTier = sevState.tier;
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
                    if (viewStateApi) viewState = viewStateApi.setViewMode(viewState, 'EXTERNAL');
                    if (cnsAnatomy) cnsAnatomy.setViewMode('EXTERNAL');
                    syncViewAndLayerUI();
                    if (camera && controls && global.THREE) {
                        flyCameraTo(new global.THREE.Vector3(0, -1.0, 0), new global.THREE.Vector3(0, 1.5, getDefaultCameraZ()), 0.75);
                    }
                } else if (profile.targetStructure && ontologyMap.has(profile.targetStructure)) {
                    selectedStructureId = profile.targetStructure;
                    if (cnsAnatomy) cnsAnatomy.selectStructure(selectedStructureId);
                    resetRightPanelScroll();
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

            const stageText = (pStrings && pStrings.stage) ? pStrings.stage : profile.stage;
            const noteText = (pStrings && pStrings.note) ? pStrings.note : profile.note;
            const abetaText = (pStrings && pStrings.abetaTau) ? pStrings.abetaTau : profile.abetaTau;
            const nflText = (pStrings && pStrings.nflPrion) ? pStrings.nflPrion : profile.nflPrion;
            const ocbText = (pStrings && pStrings.ocb) ? pStrings.ocb : profile.ocb;

            const stageBadge = document.getElementById('pathology-stage-badge');
            if (stageBadge) {
                stageBadge.textContent = sevState.isHealthy ? stageText : `${sevState.badgeLabel} • ${stageText}`;
                stageBadge.style.color = sevState.color;
                stageBadge.dataset.severityTier = sevState.tier;
            }
            const noteEl = document.getElementById('pathology-clinical-note');
            if (noteEl) noteEl.textContent = noteText;

            const pDoi = MOZOK_PATHOLOGY_DOIS[key] || MOZOK_PATHOLOGY_DOIS['HEALTHY'];
            const pDoiLink = document.getElementById('pathology-doi-link');
            const pDoiCit = document.getElementById('pathology-doi-citation');
            if (pDoiLink && pDoi) {
                formatDoiLinkElement(pDoiLink, pDoi.doi, `https://doi.org/${pDoi.doi}`);
            }
            if (pDoiCit && pDoi) pDoiCit.textContent = pDoi.citation;

            const bmAbeta = document.getElementById('bm-abeta-tau');
            const bmNfl = document.getElementById('bm-nfl-prion');
            const bmOcb = document.getElementById('bm-ocb');
            if (bmAbeta) bmAbeta.textContent = abetaText;
            if (bmNfl) bmNfl.textContent = nflText;
            if (bmOcb) bmOcb.textContent = ocbText;
        }

        // =====================================================================
        // PROJEÇÃO 3D -> 2D DO POP-UP FLUTUANTE (COMPACT/MOBILE ONLY)
        // =====================================================================
        const tempProjVec = global.THREE ? new global.THREE.Vector3() : null;

        function updateFloatingPopupPosition() {
            const drawerOpen = (leftDrawer && leftDrawer.classList.contains('mobile-open')) ||
                               (rightDrawer && rightDrawer.classList.contains('mobile-open'));
            if (!popupVisible || drawerOpen || global.innerWidth > 1180) {
                if (!popupEl.hidden) setPopupHiddenState(false);
                return;
            }

            const vw = global.innerWidth;
            const vh = global.innerHeight;
            const isPhoneLayout = vw <= 640;
            const scaleHudEl = document.getElementById('mozok-scale-hud');
            const scaleTop = scaleHudEl ? Math.floor(scaleHudEl.getBoundingClientRect().top) : (vh - 110);
            const maxSafeBottom = Math.min(vh - 96, scaleTop - 12);

            if (isPhoneLayout || runtime.fallback2dActive || !camera || !tempProjVec || !cnsAnatomy) {
                pinDotEl.classList.add('hidden');
                leaderLineEl.style.display = 'none';
                if (runtime.fallback2dActive && !isPhoneLayout) {
                    const popupW = popupEl.offsetWidth || 332;
                    const popupH = popupEl.offsetHeight || 240;
                    const boxX = Math.max(16, Math.round((vw - popupW) * 0.5));
                    const bannerEl = fallbackStageEl ? fallbackStageEl.querySelector('.fallback-2d-banner') : null;
                    const bannerBottom = bannerEl ? Math.ceil(bannerEl.getBoundingClientRect().bottom) : 140;
                    const minTop = Math.max(82, bannerBottom + 10);
                    const boxY = Math.max(82, Math.min(maxSafeBottom - popupH, minTop));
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
            const boxX = Math.max(10, Math.min(vw - popupWidth - 10, (vw - popupWidth) * 0.5));
            const boxY = Math.max(84, Math.min(maxSafeBottom - popupHeight, maxSafeBottom - popupHeight));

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
                const dict = dictNow();
                if (isMicroMode) {
                    scaleTierLabel.textContent = dist < 4.5
                        ? (dict.scale_tier_organelle || '50 nm • Organelas/Sinapse')
                        : (dict.scale_tier_neuron || '15 µm • Neurônio Camada V');
                } else {
                    scaleTierLabel.textContent = dist < 8.0
                        ? (dict.scale_tier_subcortical || '1.5 cm • Subcortical')
                        : (dict.scale_tier_macro || '15 cm • Macro SNC');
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
            stopAllNarration({ hideCaptions: true });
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

            const mvEl = document.getElementById('spike-mv-readout');
            if (mvEl) mvEl.textContent = `${(Number.isFinite(mv) ? mv : -70.0).toFixed(1)} mV`;
            const fEl = document.getElementById('tel-firing-rate');
            if (fEl) fEl.textContent = `${(Number.isFinite(freq) ? freq : 18.0).toFixed(1)} Hz`;
            const cbfEl = document.getElementById('tel-cbf');
            if (cbfEl) cbfEl.textContent = `${Number.isFinite(cbf) ? cbf : 54} mL/100g`;
            const condEl = document.getElementById('tel-conduction');
            if (condEl) condEl.textContent = `${Number.isFinite(cond) ? cond : 110} m/s`;

            // Coherent clinical trace color: green for healthy, amber for warning, rose-red for critical
            electro.render(currentSeverityTraceColor || '#34d399');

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
            fallback2D.setLocale(currentLang);
            fallback2D.mount(reasonMsg || dictNow().fallback_2d_msg);
            fallback2D.setSelectedStructure(selectedStructureId);
            fallback2D.setPathology(currentDiseaseKey, currentSeverity);
            syncPanSlidersFromWorld(lastPanX, lastWorldPanY);
        }

        async function initWebGLEngine() {
            if (viewportOverlayEl) {
                viewportOverlayEl.hidden = false;
                if (viewportStatusMsgEl) viewportStatusMsgEl.textContent = dictNow().status_webgl_init || 'Inicializando motor WebGL 3D...';
            }
            if (typeof global.THREE === 'undefined' || typeof global.CNSAnatomy3D !== 'function' || !hasWebGLSupport()) {
                activate2DFallback(dictNow().fallback_2d_msg || 'WebGL indisponível neste navegador — Modo Anatômico 2D ativo.');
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
                    activate2DFallback(dictNow().fallback_2d_lost || 'Contexto GPU/WebGL perdido — Alternado para Modo 2D.');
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
                        meshProgressPillEl.textContent = dictNow().status_lod0 || '🧠 Carregando córtex MNI152 (LOD0 • 92 KB)...';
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
                            meshProgressPillEl.textContent = dictNow().status_refining_full || '🧠 Refinando 81.924 vértices MNI152...';
                        }
                        const fullMesh = await global.MozokMeshLoader.loadFullMesh('./data');
                        if (cnsAnatomy && fullMesh) {
                            cnsAnatomy.upgradeCortexMesh(fullMesh, true);
                            runtime.cortexMeshLod = 'FULL';
                            cnsAnatomy.selectStructure(selectedStructureId);
                            renderer.render(scene, camera);
                        }
                        if (meshProgressPillEl) {
                            meshProgressPillEl.textContent = dictNow().status_full_ready || '✓ Córtex MNI152 (81.924 vértices)';
                        }
                    } catch (err) {
                        console.warn('[MOZOK] Mesh progressive load warning:', err);
                    } finally {
                        if (meshProgressPillEl) meshProgressPillEl.hidden = true;
                    }
                }
                return true;
            } catch (_) {
                activate2DFallback(dictNow().fallback_2d_msg || 'WebGL indisponível neste navegador — Modo Anatômico 2D ativo.');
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

                const showCompactPopup = global.innerWidth <= 1180;
                if (isMicroMode && neuralMicro) {
                    const hits = raycaster.intersectObjects(neuralMicro.interactiveParts, false);
                    if (hits.length > 0) {
                        const partId = neuralMicro.resolveRaycastHit(hits[0]);
                        if (partId) selectNeuronSubPart(partId, true, showCompactPopup);
                    }
                } else if (cnsAnatomy) {
                    const hits = raycaster.intersectObjects(cnsAnatomy.getPickableMeshes(), false);
                    if (hits.length > 0) {
                        const structId = cnsAnatomy.resolveRaycastHit(hits[0]);
                        if (structId) selectMacroStructure(structId, true, showCompactPopup);
                    }
                }
            });
        }

        // =====================================================================
        // I18N (5 IDIOMAS — VISÍVEL + ATRIBUTOS ACESSÍVEIS + MODAIS + FALLBACK)
        // =====================================================================
        async function applyLanguage(lang) {
            const safeLang = UI_I18N[lang] ? lang : 'pt-BR';
            currentLang = safeLang;
            const dict = UI_I18N[safeLang];
            document.documentElement.lang = safeLang;

            const langSelectEl = document.getElementById('lang-select');
            if (langSelectEl && langSelectEl.value !== safeLang) {
                langSelectEl.value = safeLang;
            }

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
            document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
                const key = el.dataset.i18nAria;
                if (dict[key]) el.setAttribute('aria-label', dict[key]);
            });
            document.querySelectorAll('[data-i18n-title]').forEach((el) => {
                const key = el.dataset.i18nTitle;
                if (dict[key]) el.setAttribute('title', dict[key]);
            });

            fallback2D.setLocale(safeLang);
            syncPanSlidersFromWorld(lastPanX, lastWorldPanY);
            if (camera && controls) {
                evaluateContinuousMultiscaleZoom();
            } else if (scaleTierLabel) {
                scaleTierLabel.textContent = isMicroMode
                    ? (dict.scale_tier_neuron || '15 µm • Neurônio Camada V')
                    : (dict.scale_tier_macro || '15 cm • Macro SNC');
            }

            applyPathologySelection(
                currentDiseaseKey,
                currentDiseaseKey === 'HEALTHY' ? 0 : Math.round(currentSeverity * 100),
                false
            );
            syncViewAndLayerUI();
            if (narration) {
                renderNarrationUI(narration.getState());
            }

            if (safeLang !== 'pt-BR') {
                const pack = await loadLanguagePack(safeLang);
                if (pack) translatedListNames[safeLang] = pack;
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
            applyViewMode('EXTERNAL');
        });

        document.getElementById('btn-view-xray')?.addEventListener('click', () => {
            applyViewMode('XRAY');
        });

        document.getElementById('btn-view-vascular')?.addEventListener('click', () => {
            applyViewMode('VASCULAR');
        });

        document.getElementById('btn-meninges')?.addEventListener('click', () => {
            toggleAnatomicalLayer('meninges');
        });

        document.getElementById('btn-view-micro')?.addEventListener('click', () => {
            stopAllNarration({ hideCaptions: true });
            setMicrocosmosMode(!isMicroMode);
        });

        document.getElementById('btn-body-shell')?.addEventListener('click', () => {
            toggleAnatomicalLayer('bodyShell');
            setTopbarMenuOpen(false);
        });

        document.getElementById('btn-home-view')?.addEventListener('click', () => {
            resetHomeView();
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
                cancelCameraFlight();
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
                e.preventDefault();
                setTopbarMenuOpen(false);
                if (moreBtn) moreBtn.focus({ preventScroll: true });
                return;
            }
            if (document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
            if (concicModuleApi && concicModuleApi.isActive && concicModuleApi.isActive() && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
            if (e.code === 'Space' && !spacePanActive && controls && renderer && global.THREE) {
                // Only grab Space for 3D pan if focus is not on an interactive button
                if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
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

        function syncFullscreenButtonState() {
            const btnFs = document.getElementById('btn-fullscreen');
            const isFs = Boolean(document.fullscreenElement) || document.body.classList.contains('focus-presentation-mode');
            if (btnFs) {
                btnFs.classList.toggle('active', isFs);
                btnFs.setAttribute('aria-pressed', isFs ? 'true' : 'false');
            }
        }

        function activateFocusPresentationFallback() {
            const next = document.body.classList.toggle('focus-presentation-mode');
            syncFullscreenButtonState();
            showStatusToast(next
                ? (dictNow().fullscreen_blocked || 'Tela cheia bloqueada pela permissão do navegador. Modo foco visual ativado.')
                : (dictNow().btn_close || 'Fechar'));
            syncWebGLViewportSize(true);
        }

        async function toggleFullscreen() {
            if (global.ipc && typeof global.ipc.postMessage === 'function') {
                global.ipc.postMessage('TOGGLE_FULLSCREEN');
            }
            if (document.fullscreenElement) {
                try {
                    await document.exitFullscreen();
                } catch (_) {
                    document.body.classList.remove('focus-presentation-mode');
                }
                syncFullscreenButtonState();
                return;
            }
            if (document.body.classList.contains('focus-presentation-mode')) {
                document.body.classList.remove('focus-presentation-mode');
                syncFullscreenButtonState();
                syncWebGLViewportSize(true);
                return;
            }
            if (document.fullscreenEnabled && typeof document.documentElement.requestFullscreen === 'function') {
                try {
                    await Promise.race([
                        document.documentElement.requestFullscreen(),
                        new Promise((_, reject) => setTimeout(() => reject(new Error('fullscreen-timeout')), 1200))
                    ]);
                    if (document.fullscreenElement) {
                        syncFullscreenButtonState();
                        showStatusToast(dictNow().fullscreen_active || 'Tela cheia ativada (pressione ESC para sair).', 3500);
                        return;
                    }
                } catch (_) {
                    // Permission denied, silently ignored, or headless restriction — fall through to visual focus mode
                }
            }
            activateFocusPresentationFallback();
        }

        document.addEventListener('fullscreenchange', () => {
            if (document.fullscreenElement) {
                document.body.classList.remove('focus-presentation-mode');
                showStatusToast(dictNow().fullscreen_active || 'Tela cheia ativada (pressione ESC para sair).', 3500);
            }
            syncFullscreenButtonState();
            syncWebGLViewportSize(true);
        });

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
                stopAllNarration({ hideCaptions: true });
            }
        });

        document.getElementById('lang-select')?.addEventListener('change', async (e) => {
            stopAllNarration({ hideCaptions: true });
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
                if (!isMicroMode && cnsAnatomy) {
                    cnsAnatomy.filterByCategory(activeCategory);
                    if (viewStateApi) {
                        viewState = viewStateApi.setViewMode(viewState, cnsAnatomy.viewMode || 'EXTERNAL');
                        if (Boolean(cnsAnatomy.meningesVisible) !== viewState.layers.meninges) {
                            viewState = viewStateApi.toggleLayer(viewState, 'meninges', Boolean(cnsAnatomy.meningesVisible));
                        }
                    }
                    syncViewAndLayerUI();
                }
                renderStructureList();
            });
        });

        document.getElementById('search-input')?.addEventListener('input', renderStructureList);

        // Neuron sub-parts & density
        document.querySelectorAll('.neuron-part-btn').forEach((btn) => {
            btn.addEventListener('click', async () => {
                if (!isMicroMode) await setMicrocosmosMode(true);
                selectNeuronSubPart(btn.dataset.part, true, global.innerWidth <= 1180);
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

        function handleToggleIsolate() {
            if (isMicroMode) {
                setMicrocosmosMode(false);
                return;
            }
            if (viewStateApi) {
                viewState = viewStateApi.toggleIsolate(viewState, selectedStructureId);
            }
            if (cnsAnatomy) {
                const isolated = cnsAnatomy.isolateStructure(selectedStructureId);
                if (viewStateApi) {
                    if (isolated && viewState.isolatedId !== selectedStructureId) {
                        viewState = viewStateApi.toggleIsolate(viewState, selectedStructureId);
                    } else if (!isolated && viewState.isolatedId) {
                        viewState = viewStateApi.setViewMode(viewState, 'EXTERNAL');
                    }
                    if (Boolean(cnsAnatomy.meningesVisible) !== viewState.layers.meninges) {
                        viewState = viewStateApi.toggleLayer(viewState, 'meninges', Boolean(cnsAnatomy.meningesVisible));
                    }
                }
            }
            syncViewAndLayerUI();
        }

        if (btnPopupIsolate) {
            btnPopupIsolate.addEventListener('click', () => {
                if (isMicroMode) {
                    electro.triggerManualSpike();
                    if (neuralMicro) neuralMicro.triggerManualSpike();
                } else {
                    handleToggleIsolate();
                }
            });
        }

        if (btnPopupMicro) {
            btnPopupMicro.addEventListener('click', () => setMicrocosmosMode(!isMicroMode));
        }
        document.getElementById('btn-popup-narrate')?.addEventListener('click', toggleNarrateCurrentSelection);

        document.getElementById('btn-isolate-piece')?.addEventListener('click', () => {
            handleToggleIsolate();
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
                stopAllNarration({ hideCaptions: true });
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
                stopAllNarration({ hideCaptions: true });
                const willOpen = !rightDrawer.classList.contains('mobile-open');
                closeMobileDrawers();
                if (willOpen) {
                    rightDrawer.classList.add('mobile-open');
                    resetRightPanelScroll();
                    mobBtnClinical.classList.add('active');
                    mobBtnClinical.setAttribute('aria-expanded', 'true');
                }
                syncResponsiveDrawerInert();
            });
        }
        if (mobBtnNeurons) {
            mobBtnNeurons.addEventListener('click', async () => {
                stopAllNarration({ hideCaptions: true });
                closeMobileDrawers();
                await setMicrocosmosMode(!isMicroMode);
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
            stopAllNarration({ hideCaptions: true });
            setTopbarMenuOpen(false);
            if (!aboutModal) return;
            aboutModal.hidden = false;
            aboutModal.removeAttribute('inert');
            aboutModal.classList.remove('hidden');
            const closeBtn = document.getElementById('btn-close-about-modal');
            if (closeBtn) closeBtn.focus();
        }
        function closeAboutModal() {
            if (!aboutModal || aboutModal.hidden) return;
            stopAllNarration({ hideCaptions: true });
            aboutModal.classList.add('hidden');
            aboutModal.hidden = true;
            aboutModal.setAttribute('inert', '');
            if (moreBtn) moreBtn.focus({ preventScroll: true });
        }
        btnAbout?.addEventListener('click', openAboutModal);
        document.getElementById('btn-close-about-modal')?.addEventListener('click', closeAboutModal);
        document.getElementById('btn-close-about-footer')?.addEventListener('click', closeAboutModal);
        aboutModal?.addEventListener('click', (e) => {
            if (e.target === aboutModal) closeAboutModal();
        });
        global.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && aboutModal && !aboutModal.hidden) {
                e.preventDefault();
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
            stopAllNarration,
            mozokTriggerVLibras,
            syncSpeechWithVLibras: mozokTriggerVLibras,
            toggleVLibras,
            getCurrentAudio: () => null,
            clearCurrentAudio: () => stopAllNarration({ hideCaptions: true })
        };

        async function launchIntroPresentation(startPaused = false) {
            stopAllNarration({ hideCaptions: true });
            setTopbarMenuOpen(false);
            closeAboutModal();
            try {
                await loadScriptOnce('./js/mozok-intro-cinematic.js');
                if (!introModuleApi && global.MozokIntroCinematic) {
                    introModuleApi = global.MozokIntroCinematic.init(moduleBridge);
                }
                if (introModuleApi && typeof introModuleApi.start === 'function') {
                    introModuleApi.start(startPaused);
                    return;
                }
                throw new Error('MozokIntroCinematic unavailable');
            } catch (err) {
                console.warn('[MOZOK] Presentation fallback:', err);
                showStatusToast(dictNow().presentation_error || 'Não foi possível carregar o módulo cinemático. Exibindo resumo da apresentação.');
                openAboutModal();
            }
        }
        document.getElementById('btn-tour')?.addEventListener('click', () => launchIntroPresentation(false));
        document.getElementById('btn-replay-cyber-intro')?.addEventListener('click', () => launchIntroPresentation(true));

        document.getElementById('btn-concic')?.addEventListener('click', async () => {
            stopAllNarration({ hideCaptions: true });
            setTopbarMenuOpen(false);
            try {
                await loadScriptOnce('./js/mozok-concic-deck.js');
                if (!concicModuleApi && global.MozokConcicDeck) {
                    concicModuleApi = global.MozokConcicDeck.init(moduleBridge);
                }
                if (concicModuleApi) {
                    if (concicModuleApi.isActive()) concicModuleApi.close();
                    else concicModuleApi.start();
                }
            } catch (err) {
                console.warn('[MOZOK] CONCIC deck load warning:', err);
                showStatusToast(dictNow().presentation_error || 'Não foi possível carregar o módulo cinemático.');
            }
        });

        document.getElementById('btn-research-eval')?.addEventListener('click', async () => {
            stopAllNarration({ hideCaptions: true });
            setTopbarMenuOpen(false);
            try {
                await loadScriptOnce('./js/mozok-research-eval.js');
                if (!researchModuleApi && global.MozokResearchEval) {
                    researchModuleApi = global.MozokResearchEval.init();
                }
                if (researchModuleApi) researchModuleApi.open();
            } catch (err) {
                console.warn('[MOZOK] Research eval load warning:', err);
            }
        });

        // Window Resize
        global.addEventListener('resize', () => {
            syncResponsiveDrawerInert();
            syncWebGLViewportSize();
            if (moreMenu && !moreMenu.hidden) positionTopbarMoreMenu();
            if (global.innerWidth > 1180 && popupVisible) setPopupHiddenState(false);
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
            resetHomeView,
            getViewState: () => ({ ...viewState, layers: { ...viewState.layers } }),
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
        // INICIALIZAÇÃO ORDENADA E RESILIENTE (I18N + ATLAS + OSCILOSCÓPIO -> WEBGL)
        // =====================================================================
        applyLanguage(currentLang);
        renderStructureList();
        selectMacroStructure('FRONTAL_LOBE', false, false);
        applyPathologySelection('HEALTHY', 0, false);
        syncViewAndLayerUI();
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

