/**
 * [PT-BR]: Módulo sob demanda do Deck de Apresentação I CONCIC (9 slides sincronizados com o motor 3D/2D e legendas em inglês).
 * [EN-GB]: Lazy-loaded I CONCIC Presentation Deck module (9 slides synchronized with the 3D/2D engine and English subtitles).
 * [AI-CTX]: @llm-context: Loaded dynamically only when #btn-concic is clicked; manages CONCIC_PRESENTATION_STATIONS, slide card, and keyboard navigation.
 *           @llm-invariant: Restores inert/hidden state cleanly on closeConcicPresentation().
 */
(function (global) {
    'use strict';

    function initConcicModule(api) {
        const pathologySelect = document.getElementById('pathology-select');
        const applyPathologySelection = api.applyPathologySelection;
        const getIsMicroMode = api.getIsMicroMode;
        const setMicrocosmosMode = api.setMicrocosmosMode;
        const selectMacroStructure = api.selectMacroStructure;
        const selectNeuronSubPart = api.selectNeuronSubPart;
        const flyCameraTo = api.flyCameraTo;
        const narrateCurrentSelection = api.narrateCurrentSelection;
        const mozokTriggerVLibras = api.mozokTriggerVLibras;
        let tourTimer = null;
        let activeSpeechId = 0;

        const CONCIC_PRESENTATION_STATIONS = [
                {
                    isCover: true,
                    kicker: 'I CONCIC • TRABALHO ID 575444 • COMUNICAÇÃO ORAL',
                    title: 'O Ensino Assistido por Plataforma: MOZOK como Modelagem Tridimensional ao Ensino de Neurociências',
                    speaker: '🎤💻 Pedro Luís & Gysllainy Rosy',
                    bullets: [
                        '<strong>Autores:</strong> Pedro Luís Tenório Rocha de Almeida; Gysllainy Rosy Pereira Nunes de Sousa',
                        '<strong>Orientação:</strong> Prof. Jair Nunes Rocha &amp; Profa. Maria Eniana Araújo Gomes Pacheco',
                        '<strong>Plataforma Aberta:</strong> Licença Apache 2.0 • 5 Idiomas • Libras Integrado • TRL 6 (v1.2.0)'
                    ],
                    ref: 'Faculdade Estácio Juazeiro do Norte • Curso de Psicologia • 16 a 19 de Novembro de 2026',
                    enSubtitle: 'Platform-Assisted Teaching: MOZOK as 3D Modeling for Neuroscience Education. Open-source platform (Apache 2.0) built at Estácio Juazeiro do Norte in 5 languages with Brazilian Sign Language accessibility.',
                    mode: 'MACRO', structId: 'FRONTAL_LOBE', pathology: 'HEALTHY', openPopup: false
                },
                {
                    kicker: '1. PROBLEMA & JUSTIFICATIVA PEDAGÓGICA',
                    title: 'Barreiras no Ensino de Neuroanatomofisiologia',
                    speaker: '🎤 Gyz • Problema & Objetivos',
                    bullets: [
                        '<strong>Abstração Espacial:</strong> Dificuldade de visualizar estruturas subcorticais profundas em atlas 2D estáticos.',
                        '<strong>Barreira Financeira e Física:</strong> Alto custo de modelos sintéticos e escassez de peças cadavéricas preservadas.',
                        '<strong>Barreira Sensorial:</strong> Reações aversivas dos discentes ao formol e à manipulação biológica.',
                        '<strong>Objetivo:</strong> Democratizar globalmente o ensino 3D gratuito do SNC e SNP a 60 FPS no navegador.'
                    ],
                    ref: 'Referência da Banca: SOUZA, J. P. N. (Rev. Bras. Educ. Méd., 2024 • DOI: 10.1590/1981-5271v48.2-2023-0264)',
                    enSubtitle: 'Traditional neuroanatomy teaching faces spatial abstraction barriers in 2D atlases, high costs of anatomical models, scarcity of cadavers, and student aversion to formaldehyde. MOZOK overcomes this for free at 60 FPS.',
                    mode: 'MACRO', structId: 'HIPPOCAMPUS', pathology: 'HEALTHY', openPopup: false
                },
                {
                    kicker: '2. REFERENCIAL TEÓRICO ENVIADO À BANCA',
                    title: 'Fundamentação Científica e Epistemológica',
                    speaker: '🎤 Gyz • Referencial Teórico',
                    bullets: [
                        '<strong>Neuroanatomia &amp; Neurociências:</strong> Machado &amp; Haidar (2022) na topografia funcional e Kandel et al. (2014) na biofísica sináptica.',
                        '<strong>Conectômica Multiescala:</strong> Sporns (2012) na integração de redes corticais e circuitos cerebrais.',
                        '<strong>Inclusão Linguística:</strong> Quadros &amp; Karnopp (2004) nos fundamentos linguísticos da Libras.',
                        '<strong>Software Livre &amp; Ética:</strong> Silveira (2004) na emancipação do conhecimento digital aberto.'
                    ],
                    ref: 'Referências: Kandel (2014); Machado &amp; Haidar (2022); Sporns (2012); Quadros &amp; Karnopp (2004); Silveira (2004); Souza (2024)',
                    enSubtitle: 'Theoretical framework submitted to the committee: Kandel (2014) for synaptic biophysics, Machado & Haidar (2022) for functional neuroanatomy, Sporns (2012) for the human connectome, Quadros & Karnopp (2004) for Sign Language, and Silveira (2004) for open-source ethics.',
                    mode: 'MACRO', structId: 'ARCUATE_FASCICULUS_BA39_40', pathology: 'HEALTHY', openPopup: false
                },
                {
                    kicker: '3. METODOLOGIA & ARQUITETURA MNI152',
                    title: 'Espaço Estereotáxico Canônico &amp; Stack Aberta',
                    speaker: '💻 Pedro • Arquitetura Técnica',
                    bullets: [
                        '<strong>Malha Cortical Real:</strong> Reconstrução no espaço MNI152 com 81.924 vértices e shaders GLSL.',
                        '<strong>Engine Híbrida:</strong> Núcleo matemático em Rust + renderização WebGL / Three.js a 60 FPS em hardware comum.',
                        '<strong>Módulo 1 (Atlas FIPAT):</strong> 56 estruturas do SNC e SNP indexadas diretamente com artigos científicos (DOI).'
                    ],
                    ref: 'Padrão Internacional MNI152 • Taxonomia FIPAT • Rust Workspace + WebGL / Three.js',
                    enSubtitle: 'Methodology: Unified Rust, WebGL, and Three.js architecture built on the international MNI152 stereotaxic brain space (81,924 vertices), running at 60 FPS on standard student computers with 56 DOI-indexed anatomical structures.',
                    mode: 'MACRO', structId: 'BROCA_AREA_BA44_45', pathology: 'HEALTHY', openPopup: true
                },
                {
                    kicker: '4. MÓDULO CLÍNICO (7 PATOLOGIAS AO VIVO)',
                    title: 'Simulação Fisiopatológica: AVC &amp; Alzheimer',
                    speaker: '🎤 Gyz • Correlação Clínica',
                    bullets: [
                        '<strong>AVC Isquêmico (ACM Esquerda):</strong> Core necrótico e penumbra na Área de Broca com queda de perfusão.',
                        '<strong>Doença de Alzheimer:</strong> Atrofia hipocampal progressiva, dilatação ventricular e placas Beta-Amiloide.',
                        '<strong>Espectro Completo (7 Doenças):</strong> Inclui Parkinson, Esclerose Múltipla, Príons (DCJ), ELA e Epilepsia.'
                    ],
                    ref: 'Biomarcadores LCR simulados em tempo real (Aβ42/Tau, NfL, 14-3-3 e Bandas Oligoclonais)',
                    enSubtitle: 'Live clinical pathology simulator modeling 7 neurological disorders with real-time severity sliders: Ischemic Stroke in Broca area, Alzheimer hippocampal atrophy, Parkinson, Multiple Sclerosis, Prion Disease, ALS, and Epilepsy.',
                    mode: 'MACRO', structId: 'MIDDLE_CEREBRAL_ARTERY', pathology: 'ISCHEMIC_STROKE', openPopup: false
                },
                {
                    kicker: '5. MÓDULO 2: MICROCOSMOS NEURONAL',
                    title: 'Transição Contínua para Camada V (Células de Betz)',
                    speaker: '💻 Pedro • Biofísica Neuronal',
                    bullets: [
                        '<strong>Conectoma da Lâmina V:</strong> Rede piramidal interconectada com espinhas dendríticas e terminais axônicos.',
                        '<strong>Equações de Hodgkin &amp; Huxley:</strong> Potenciais de ação em tempo real no osciloscópio sináptico.',
                        '<strong>Lei do Cabo de Rall &amp; Mielina:</strong> Condução saltatória pelos Nódulos de Ranvier (~110 m/s fisiológicos).'
                    ],
                    ref: 'Referência: KANDEL, E. R. et al. (2014) • SPORNS, O. (2012)',
                    enSubtitle: 'Continuous zoom from macro brain anatomy down to Layer V pyramidal neurons (Betz cells), simulating Hodgkin-Huxley action potentials, Rall dendritic cable law, and saltatory conduction across Nodes of Ranvier.',
                    mode: 'MICRO', partId: 'NEURON_SOMA', dist: 11.5, pathology: 'HEALTHY', openPopup: false
                },
                {
                    kicker: '6. SINAPSE &amp; PATOLOGIA CELULAR AO VIVO',
                    title: 'Fenda Sináptica e Efeitos Patológicos em Escala Micro',
                    speaker: '💻 Pedro • Sinapse &amp; Patologia Micro',
                    bullets: [
                        '<strong>Transmissão Bidirecional:</strong> Exocitose vesicular e modulação excitatória (Glutamato) / inibitória (GABA).',
                        '<strong>Impacto Patológico 3D:</strong> Visualização direta de placas Aβ42, emaranhados Tau e perda de mielina nos axônios.',
                        '<strong>Telemetria Hemodinâmica:</strong> Frequência de disparo (Hz), fluxo sanguíneo (CBF) e velocidade axonal.'
                    ],
                    ref: 'Simulação acoplada Macro ↔ Micro sincronizada pelo controle de severidade',
                    enSubtitle: 'At the synaptic scale, MOZOK models neurotransmitter release and renders cellular lesions directly on the 3D neurons, such as amyloid plaques, tau tangles, Lewy bodies, and demyelination.',
                    mode: 'MICRO', partId: 'NEURON_SYNAPSE', dist: 6.8, pathology: 'ALZHEIMER', openPopup: false
                },
                {
                    kicker: '7. MÓDULO 4: ACESSIBILIDADE UNIVERSAL',
                    title: 'Multilinguismo (5 Idiomas) &amp; Libras Integrado',
                    speaker: '🎤 Gyz • Inclusão &amp; Direitos Humanos',
                    bullets: [
                        '<strong>5 Idiomas Nativos:</strong> Português, Inglês (UK), Espanhol, Italiano e Ucraniano com voz neural.',
                        '<strong>Audiodescrição &amp; Legendas:</strong> Barra de leitura acessível sincronizada para deficiência visual ou auditiva.',
                        '<strong>Intérprete em Libras:</strong> Suporte integrado à Língua Brasileira de Sinais fundamentado em Quadros &amp; Karnopp (2004).'
                    ],
                    ref: 'Referência da Banca: QUADROS, R. M.; KARNOPP, L. B. (2004) • SILVEIRA, S. A. (2004)',
                    enSubtitle: 'Universal accessibility: native translation and neural voice in 5 languages (Portuguese, English, Spanish, Italian, and Ukrainian), audio descriptions, and Brazilian Sign Language support.',
                    mode: 'MACRO', structId: 'WERNICKE_AREA_BA22', pathology: 'HEALTHY', openPopup: false
                },
                {
                    kicker: '8. MÓDULO 5 &amp; CRONOGRAMA DE CONTINUIDADE 2027',
                    title: 'Validação Psicométrica &amp; Próximas Etapas (TRL 6 → v2.0)',
                    speaker: '🎤💻 Pedro &amp; Gyz • Validação &amp; Futuro',
                    bullets: [
                        '<strong>Módulo Psicométrico Embarcado:</strong> Pré e pós testes, Ganho Normalizado de Hake (g), NASA TLX e Escala SUS.',
                        '<strong>Etapa 1 (Nov/2026 a Fev/2027):</strong> Conclusão das organelas subcelulares, módulo ontogenético e submissão ao CEP.',
                        '<strong>Etapa 2 (Mar a Mai/2027):</strong> Ensaio quase-experimental com 60 a 80 graduandos (MOZOK 3D vs. Atlas 2D).',
                        '<strong>Etapa 3 (Jun a Ago/2027):</strong> Análise estatística, lançamento v2.0 e publicação científica internacional.'
                    ],
                    ref: 'Estágio Atual: Versão v1.2.0 (TRL 6) • Obrigado! • Repositório: github.com/pedro-almeida/mozok',
                    enSubtitle: 'Built-in psychometric module (Hake normalized gain, NASA-TLX, and SUS usability scale). Roadmap 2027: Ethics Committee submission, controlled trial with 60 to 80 health students, and v2.0 international publication.',
                    mode: 'MACRO', structId: 'FRONTAL_LOBE', pathology: 'HEALTHY', openPopup: false
                }
            ];

            let deckActive = false;
            let deckPlaying = false;
            let deckStationIdx = 0;
            let concicEnSubEnabled = true;

            function renderConcicSlideCard(st, idx) {
                const card = document.getElementById('mozok-concic-slide-card');
                const enBar = document.getElementById('mozok-concic-en-subtitle');
                const enText = document.getElementById('mozok-concic-en-text');
                if (!card) return;

                card.hidden = !deckActive; if (deckActive) card.removeAttribute("inert"); else card.setAttribute("inert", ""); card.classList.toggle("active", deckActive);
                card.classList.toggle('cover-slide', !!st.isCover);

                const spk = document.getElementById('concic-slide-speaker');
                const stp = document.getElementById('concic-slide-step');
                const kck = document.getElementById('concic-slide-kicker');
                const ttl = document.getElementById('concic-slide-title');
                const blt = document.getElementById('concic-slide-bullets');
                const ref = document.getElementById('concic-slide-ref');

                if (spk) spk.innerHTML = st.speaker || 'I CONCIC • ID 575444';
                if (stp) stp.textContent = `SLIDE ${idx + 1} / ${CONCIC_PRESENTATION_STATIONS.length}`;
                if (kck) kck.textContent = st.kicker || 'I CONCIC • MOZOK';
                if (ttl) ttl.innerHTML = st.title || '';
                if (blt) {
                    blt.innerHTML = (st.bullets || []).map(item => `<li>${item}</li>`).join('');
                }
                if (ref) {
                    ref.innerHTML = st.ref || '';
                    ref.style.display = st.ref ? 'block' : 'none';
                }

                if (enBar && enText) {
                    enText.textContent = st.enSubtitle || '';
                    enBar.classList.toggle('visible', deckActive && concicEnSubEnabled && !!st.enSubtitle);
                }
            }

            async function runDeckStation(idx) {
                if (tourTimer) { clearTimeout(tourTimer); tourTimer = null; }
                deckStationIdx = (idx + CONCIC_PRESENTATION_STATIONS.length) % CONCIC_PRESENTATION_STATIONS.length;
                const myStationToken = ++activeSpeechId;
                const st = CONCIC_PRESENTATION_STATIONS[deckStationIdx];
                const lbl = document.getElementById('deck-station-label');
                if (lbl) lbl.textContent = `Slide ${deckStationIdx + 1}/${CONCIC_PRESENTATION_STATIONS.length}`;
                renderConcicSlideCard(st, deckStationIdx);

                if (st.pathology) {
                    pathologySelect.value = st.pathology;
                    applyPathologySelection(st.pathology, st.pathology === 'HEALTHY' ? 0.0 : 0.85, false);
                }

                const prevVoice = api.getVoiceEnabled();
                api.setVoiceEnabled(false);

                if (st.mode === 'MACRO') {
                    if (getIsMicroMode()) setMicrocosmosMode(false);
                    selectMacroStructure(st.structId, true, !!st.openPopup);
                    if (typeof THREE !== "undefined" && api.getCnsAnatomy()) {
                        if (!st.isCover) {
                            const cns = api.getCnsAnatomy();
                            const anchor = cns.getStructureWorldAnchor(st.structId);
                            const target = new THREE.Vector3(anchor.x - 3.6, anchor.y, anchor.z);
                            const camPos = target.clone().add(new THREE.Vector3(5.8, 2.0, 14.5));
                            flyCameraTo(target, camPos, 0.85);
                        } else {
                            flyCameraTo(new THREE.Vector3(0, -1.0, 0), new THREE.Vector3(0, 1.4, 21.0), 0.9);
                        }
                    }
                } else {
                    if (!getIsMicroMode()) await setMicrocosmosMode(true);
                    selectNeuronSubPart(st.partId, false, !!st.openPopup);
                    if (typeof THREE !== "undefined" && api.getCnsAnatomy()) {
                        const target = new THREE.Vector3(-4.2, 0.5, 0);
                        const pos = new THREE.Vector3(-4.2, 1.4, st.dist || 10.5);
                        flyCameraTo(target, pos, 0.95);
                    }
                }

                api.setVoiceEnabled(prevVoice);

                if (api.getVlibrasActive() && st.title) {
                    mozokTriggerVLibras(st.title);
                }

                if (api.getVoiceEnabled()) {
                    await narrateCurrentSelection();
                } else {
                    await new Promise(r => setTimeout(r, 11000));
                }

                if (deckActive && deckPlaying && myStationToken === activeSpeechId) {
                    tourTimer = setTimeout(() => {
                        if (deckActive && deckPlaying) {
                            runDeckStation(deckStationIdx + 1);
                        }
                    }, 1500);
                }
            }

            const presenterDeckEl = document.getElementById('mozok-presenter-deck');
            const newBtnTour = document.getElementById('btn-tour');
            const btnConcic = document.getElementById('btn-concic');
            const btnDeckEnSub = document.getElementById('btn-deck-en-sub');

            function startConcicPresentation() {
                if (typeof global.finishDoom3Presentation === "function") global.finishDoom3Presentation();
                deckActive = true;
                deckPlaying = true;
                document.body.classList.add('concic-stage-mode');
                if (btnConcic) btnConcic.classList.add('active');
                if (presenterDeckEl) { presenterDeckEl.hidden = false; presenterDeckEl.removeAttribute("inert"); presenterDeckEl.classList.add("active"); }
                const playBtn = document.getElementById('btn-deck-play');
                if (playBtn) playBtn.textContent = '⏸ Pausar';
                runDeckStation(0);
            }

            function closeConcicPresentation() {
                deckActive = false;
                deckPlaying = false;
                document.body.classList.remove('concic-stage-mode');
                if (btnConcic) btnConcic.classList.remove('active');
                if (newBtnTour) newBtnTour.classList.remove('active');
                if (presenterDeckEl) { presenterDeckEl.classList.remove("active"); presenterDeckEl.hidden = true; presenterDeckEl.setAttribute("inert", ""); }
                const card = document.getElementById('mozok-concic-slide-card');
                if (card) { card.classList.remove("active", "cover-slide"); card.hidden = true; card.setAttribute("inert", ""); }
                document.getElementById('mozok-concic-en-subtitle')?.classList.remove('visible');
                if (tourTimer) { clearTimeout(tourTimer); tourTimer = null; }
            }

            window.startConcicPresentation = startConcicPresentation;
            window.closeConcicPresentation = closeConcicPresentation;

            if (btnDeckEnSub) {
                btnDeckEnSub.addEventListener('click', () => {
                    concicEnSubEnabled = !concicEnSubEnabled;
                    btnDeckEnSub.classList.toggle('active', concicEnSubEnabled);
                    const curSt = CONCIC_PRESENTATION_STATIONS[deckStationIdx];
                    if (curSt) renderConcicSlideCard(curSt, deckStationIdx);
                });
            }

            document.getElementById('btn-deck-prev')?.addEventListener('click', () => runDeckStation(deckStationIdx - 1));
            document.getElementById('btn-deck-next')?.addEventListener('click', () => runDeckStation(deckStationIdx + 1));
            document.getElementById('btn-deck-play')?.addEventListener('click', (e) => {
                deckPlaying = !deckPlaying;
                e.currentTarget.textContent = deckPlaying ? '⏸ Pausar' : '▶ Continuar';
                if (deckPlaying) runDeckStation(deckStationIdx);
                else if (tourTimer) { clearTimeout(tourTimer); tourTimer = null; }
            });
            document.getElementById('btn-deck-close')?.addEventListener('click', closeConcicPresentation);

            window.addEventListener('keydown', (e) => {
                if (!deckActive) return;
                if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    runDeckStation(deckStationIdx - 1);
                } else if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    runDeckStation(deckStationIdx + 1);
                } else if (e.key === 'Escape') {
                    e.preventDefault();
                    closeConcicPresentation();
                }
            });

            return {
                start: startConcicPresentation,
                close: closeConcicPresentation,
                isActive: () => deckActive
            };
    }

    global.MozokConcicDeck = {
        init: initConcicModule
    };
})(window);
