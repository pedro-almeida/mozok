/**
 * [PT-BR]: Módulo sob demanda da Apresentação Cinemática Científica do MOZOK (estilo Doom 3 / Espectro Ipê com áudio neural e raios WebGL/Canvas).
 * [EN-GB]: Lazy-loaded MOZOK Scientific Cinematic Presentation module (Doom 3 / Espectro Ipê style with neural voice and Canvas lightning).
 * [AI-CTX]: @llm-context: Loaded dynamically only when the user opens the presentation (#btn-tour / #btn-replay-cyber-intro), removing 42KB from initial HTML boot.
 *           @llm-invariant: Uses window.MozokApp bridge and relies strictly on static relative ./assets/audio files and browser speech synthesis (zero local-server or backend API dependency).
 */
(function (global) {
    'use strict';

    function initIntroModule(api) {
        const cnsAnatomy = api.getCnsAnatomy();
        const neuralMicro = api.getNeuralMicro();
        const getCurrentLang = api.getCurrentLang;
        const getVlibrasActive = api.getVlibrasActive;
        const setVlibrasActive = api.setVlibrasActive;
        const getIsMicroMode = api.getIsMicroMode;
        const setMicrocosmosMode = api.setMicrocosmosMode;
        const flyCameraTo = api.flyCameraTo;
        const mozokTriggerVLibras = api.mozokTriggerVLibras;
        const syncSpeechWithVLibras = api.syncSpeechWithVLibras;
        const toggleVLibras = api.toggleVLibras;
        const getCurrentAudio = api.getCurrentAudio;
        const clearCurrentAudio = api.clearCurrentAudio;
        let currentLang = getCurrentLang();
        let vlibrasActive = getVlibrasActive();
        let vlibrasInitialized = false;
        let isMicroMode = getIsMicroMode();
        const btnVlibras = document.getElementById('btn-vlibras');

        let doomAudioCtx = null;
            let hexAnimId = null;
            let cyberPresentationActive = false;
            let cyberPresentationPaused = false;
            let cyberPresentationAborted = false;
            let activeRoboticSource = null;

            function getDoomAudioContext() {
                if (!doomAudioCtx) {
                    const AudioCtx = window.AudioContext || window.webkitAudioContext;
                    if (AudioCtx) doomAudioCtx = new AudioCtx();
                }
                if (doomAudioCtx && doomAudioCtx.state === 'suspended' && !cyberPresentationPaused) {
                    doomAudioCtx.resume().catch(() => {});
                }
                return doomAudioCtx;
            }

            // Desenha o Emblema Elétrico MOZOK quando a apresentação está PAUSADA
            function drawElectricMozokEmblem(ctx, w, h, t) {
                const cx = w * 0.66;
                const cy = h * 0.50;
                ctx.save();

                // Moldura Hexagonal Energizada
                const hexR = Math.min(w, h) * 0.22;
                ctx.beginPath();
                for (let i = 0; i < 6; i++) {
                    const ang = (Math.PI / 3) * i - Math.PI / 6;
                    const hx = cx + hexR * Math.cos(ang);
                    const hy = cy + hexR * Math.sin(ang);
                    if (i === 0) ctx.moveTo(hx, hy);
                    else ctx.lineTo(hx, hy);
                }
                ctx.closePath();
                ctx.fillStyle = 'rgba(2, 10, 28, 0.88)';
                ctx.fill();
                ctx.lineWidth = 2.8;
                ctx.strokeStyle = '#00f0ff';
                ctx.shadowColor = '#00f0ff';
                ctx.shadowBlur = 24;
                ctx.stroke();

                // Raios Elétricos Dinâmicos ao redor do Emblema MOZOK
                for (let b = 0; b < 6; b++) {
                    const baseAngle = (Math.PI * 2 * b) / 6 + Math.sin(t * 3.0 + b) * 0.25;
                    ctx.beginPath();
                    let rx = cx + Math.cos(baseAngle) * (hexR * 0.45);
                    let ry = cy + Math.sin(baseAngle) * (hexR * 0.45);
                    ctx.moveTo(rx, ry);
                    const steps = 6;
                    for (let s = 1; s <= steps; s++) {
                        const r = hexR * (0.45 + (s / steps) * 0.52);
                        const jitter = (Math.sin(t * 28.0 + b * 7 + s * 13) * 14.0);
                        rx = cx + Math.cos(baseAngle) * r - Math.sin(baseAngle) * jitter;
                        ry = cy + Math.sin(baseAngle) * r + Math.cos(baseAngle) * jitter;
                        ctx.lineTo(rx, ry);
                    }
                    ctx.strokeStyle = (b % 2 === 0) ? '#00f0ff' : '#fde047';
                    ctx.lineWidth = 1.9;
                    ctx.shadowColor = (b % 2 === 0) ? '#00f0ff' : '#facc15';
                    ctx.shadowBlur = 16;
                    ctx.stroke();
                }

                // Título Central MOZOK com efeito elétrico
                ctx.font = '900 ' + Math.round(Math.min(w, h) * 0.068) + 'px Orbitron, Segoe UI, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = '#ffffff';
                ctx.shadowColor = '#00f0ff';
                ctx.shadowBlur = 28;
                ctx.fillText('MOZOK', cx, cy - 12);

                ctx.font = '700 ' + Math.round(Math.min(w, h) * 0.019) + 'px "Share Tech Mono", Consolas, monospace';
                ctx.fillStyle = '#fde047';
                ctx.shadowColor = '#facc15';
                ctx.shadowBlur = 12;
                ctx.fillText('⚡ SISTEMA EM PAUSA // PRESSIONE ESPAÇO PARA CONTINUAR', cx, cy + hexR * 0.36);

                ctx.restore();
            }

            // Grade Colmeia Hexagonal de Alta Precisão em Canvas 2D + Suporte ao Modo Pausado
            function startHexagonalVisorCanvas() {
                const canvas = document.getElementById('cyber-hex-canvas');
                if (!canvas) return;
                const ctx2d = canvas.getContext('2d');
                let pulseTime = 0;
                let pauseElectricTime = 0;

                function renderHexFrame() {
                    if (!cyberPresentationActive) return;
                    const dpr = Math.min(window.devicePixelRatio || 1, 2);
                    const w = window.innerWidth;
                    const h = window.innerHeight;
                    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
                        canvas.width = w * dpr;
                        canvas.height = h * dpr;
                    }
                    ctx2d.save();
                    ctx2d.scale(dpr, dpr);
                    ctx2d.clearRect(0, 0, w, h);

                    if (!cyberPresentationPaused) {
                        pulseTime += 0.025;
                    }
                    pauseElectricTime += 0.04;

                    const R = 24;
                    const hexW = Math.sqrt(3) * R;
                    const hexH = 2 * R;
                    const vertDist = hexH * 0.75;
                    const scanWaveY = ((pulseTime * 110) % (h + 240)) - 120;

                    ctx2d.lineWidth = 1.05;

                    for (let row = -1; row < Math.ceil(h / vertDist) + 2; row++) {
                        for (let col = -1; col < Math.ceil(w / hexW) + 2; col++) {
                            const cx = col * hexW + ((row % 2 !== 0) ? hexW * 0.5 : 0);
                            const cy = row * vertDist;

                            const distScan = Math.abs(cy - scanWaveY);
                            const scanBoost = cyberPresentationPaused ? 0.25 : Math.max(0, 1.0 - distScan / 110.0);
                            const alpha = 0.11 + scanBoost * 0.22;

                            ctx2d.strokeStyle = `rgba(0, 242, 254, ${alpha.toFixed(3)})`;
                            ctx2d.beginPath();
                            for (let s = 0; s < 6; s++) {
                                const angle = (Math.PI / 180) * (60 * s - 30);
                                const vx = cx + R * Math.cos(angle);
                                const vy = cy + R * Math.sin(angle);
                                if (s === 0) ctx2d.moveTo(vx, vy);
                                else ctx2d.lineTo(vx, vy);
                            }
                            ctx2d.closePath();
                            ctx2d.stroke();

                            if (scanBoost > 0.65 && (row + col) % 3 === 0) {
                                ctx2d.fillStyle = `rgba(0, 242, 254, ${(scanBoost * 0.14).toFixed(3)})`;
                                ctx2d.fill();
                            }
                        }
                    }

                    if (cyberPresentationPaused) {
                        drawElectricMozokEmblem(ctx2d, w, h, pauseElectricTime);
                    }

                    ctx2d.restore();
                    hexAnimId = requestAnimationFrame(renderHexFrame);
                }

                if (hexAnimId) cancelAnimationFrame(hexAnimId);
                hexAnimId = requestAnimationFrame(renderHexFrame);
            }

            // Síntese Sonora Industrial de Abertura (Sub-bass + Impacto Hidráulico + Varredura)
            function playIdSoftwareLogoSound() {
                try {
                    const ctx = getDoomAudioContext();
                    if (!ctx) return;
                    const now = ctx.currentTime;

                    const oscSub = ctx.createOscillator();
                    const gainSub = ctx.createGain();
                    oscSub.type = 'sawtooth';
                    oscSub.frequency.setValueAtTime(64, now);
                    oscSub.frequency.exponentialRampToValueAtTime(26, now + 3.3);

                    const filterSub = ctx.createBiquadFilter();
                    filterSub.type = 'lowpass';
                    filterSub.frequency.setValueAtTime(190, now);
                    filterSub.frequency.exponentialRampToValueAtTime(42, now + 3.3);

                    gainSub.gain.setValueAtTime(0.01, now);
                    gainSub.gain.linearRampToValueAtTime(0.36, now + 0.35);
                    gainSub.gain.exponentialRampToValueAtTime(0.001, now + 3.5);

                    oscSub.connect(filterSub);
                    filterSub.connect(gainSub);
                    gainSub.connect(ctx.destination);
                    oscSub.start(now);
                    oscSub.stop(now + 3.55);

                    [110, 164.81, 220, 329.63].forEach((freq, i) => {
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = 'sawtooth';
                        osc.frequency.setValueAtTime(freq * 0.5, now + 0.12 * i);
                        osc.frequency.exponentialRampToValueAtTime(freq, now + 0.75 + 0.12 * i);

                        const bp = ctx.createBiquadFilter();
                        bp.type = 'bandpass';
                        bp.frequency.setValueAtTime(600 + i * 350, now);
                        bp.Q.value = 3.5;

                        gain.gain.setValueAtTime(0.001, now);
                        gain.gain.linearRampToValueAtTime(0.075, now + 0.55 + 0.1 * i);
                        gain.gain.exponentialRampToValueAtTime(0.0008, now + 3.4);

                        osc.connect(bp);
                        bp.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start(now);
                        osc.stop(now + 3.45);
                    });
                } catch (_) {}
            }

            function playDoomTypewriterTick() {
                try {
                    const ctx = getDoomAudioContext();
                    if (!ctx || cyberPresentationPaused) return;
                    const now = ctx.currentTime;
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'square';
                    osc.frequency.setValueAtTime(1650 + Math.random() * 480, now);
                    gain.gain.setValueAtTime(0.014, now);
                    gain.gain.exponentialRampToValueAtTime(0.0004, now + 0.018);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(now);
                    osc.stop(now + 0.02);
                } catch (_) {}
            }

            // Processador Vocoder Robótico com +0.85s de Tail Padding para NUNCA cortar o final da frase
            function applyRoboticVocoderToAudioBuffer(ctx, inputBuffer) {
                const channels = inputBuffer.numberOfChannels;
                const sr = inputBuffer.sampleRate;
                const tailPadSamples = Math.floor(sr * 0.85);
                const len = inputBuffer.length + tailPadSamples;
                const outBuffer = ctx.createBuffer(channels, len, sr);

                const delaySamples1 = Math.floor(0.013 * sr);
                const delaySamples2 = Math.floor(0.021 * sr);
                const ringFreqHz = 54.0;

                for (let ch = 0; ch < channels; ch++) {
                    const inp = inputBuffer.getChannelData(ch);
                    const out = outBuffer.getChannelData(ch);

                    for (let i = 0; i < len; i++) {
                        const t = i / sr;
                        const dry = (i < inputBuffer.length) ? inp[i] : 0.0;

                        const carrier = Math.sin(2.0 * Math.PI * ringFreqHz * t) * 0.5 + Math.cos(2.0 * Math.PI * (ringFreqHz * 2.0) * t) * 0.5;
                        const ringMod = dry * (0.64 + 0.36 * carrier);

                        const d1 = (i >= delaySamples1) ? out[i - delaySamples1] * 0.40 : 0.0;
                        const d2 = (i >= delaySamples2 && (i - delaySamples2) < inputBuffer.length) ? inp[i - delaySamples2] * 0.26 : 0.0;

                        let sample = ringMod + d1 + d2;
                        sample = Math.tanh(sample * 1.55) * 0.86;
                        out[i] = sample;
                    }
                }
                return outBuffer;
            }

            // Ativa automaticamente o Intérprete VLibras quando o idioma é Português (pt-BR)
            function activateVLibrasForPresentation() {
                const lang = getCurrentLang() || 'pt-BR';
                if (!lang.toLowerCase().startsWith('pt')) return;
                try {
                    const cont = document.getElementById('vlibras-container');
                    if (cont) cont.style.display = 'block';
                    document.body.classList.add('vlibras-dock-open');
                    if (btnVlibras) btnVlibras.classList.add('active');
                    vlibrasActive = true;
                    if (!vlibrasInitialized) {
                        vlibrasInitialized = true;
                        // VLibras plugin externo removido em favor do Avatar 3D Nativo MOZOK (v1.1.0)
                    }
                    const vwBtn = document.querySelector('[vw-access-button]');
                    const vwWrapper = document.querySelector('[vw-plugin-wrapper]');
                    if (vwBtn && vwWrapper && !vwWrapper.classList.contains('active')) {
                        vwBtn.click();
                    }
                } catch (_) {}
            }

            function sendSegmentToVLibras(text) {
                const lang = getCurrentLang() || 'pt-BR';
                if (!lang.toLowerCase().startsWith('pt')) return;
                syncSpeechWithVLibras(text);
            }

            const INTRO_SEGMENTS_I18N = {
                "pt-BR": [
                    "Nascido da necessidade de uma mente autista de decodificar o cérebro humano, o projeto MOZOK é uma iniciativa pioneira de neurociência educacional aberta.",
                    "Originalmente concebido para superar as limitações do ensino tradicional, seus sistemas expandiram para:",
                    "Neuroanatomia estereotáxica MNI152. Biofísica sináptica em tempo real. E simulação de patologias críticas.",
                    "Livre de barreiras financeiras, e submetido ao dever ético inegociável de nunca tratar a ciência como mercadoria,",
                    "O MOZOK integra da macroanatomia à sinapse em uma única arquitetura aberta... e a entrega, sem barreiras, à humanidade."
                ],
                "en-GB": [
                    "Born from an autistic mind's need to decode the human brain, the MOZOK project is a pioneering open educational neuroscience initiative.",
                    "Originally conceived to overcome the limitations of traditional teaching, its systems expanded into:",
                    "MNI152 stereotaxic neuroanatomy. Real-time synaptic biophysics. And simulation of critical pathologies.",
                    "Free from financial barriers, and bound by the non-negotiable ethical duty never to treat science as a commodity,",
                    "MOZOK integrates from macroanatomy to the synapse in a single open architecture... and delivers it, without barriers, to humanity."
                ],
                "es-ES": [
                    "Nacido de la necesidad de una mente autista de decodificar el cerebro humano, el proyecto MOZOK es una iniciativa pionera de neurociencia educativa abierta.",
                    "Originalmente concebido para superar las limitaciones de la enseñanza tradicional, sus sistemas se expandieron hacia:",
                    "Neuroanatomía estereotáxica MNI152. Biofísica sináptica en tiempo real. Y simulación de patologías críticas.",
                    "Libre de barreras financieras, y sometido al deber ético innegociable de nunca tratar la ciencia como mercancía,",
                    "MOZOK integra desde la macroanatomía hasta la sinapsis en una única arquitectura abierta... y la entrega, sin barreras, a la humanidad."
                ],
                "it-IT": [
                    "Nato dal bisogno di una mente autistica di decodificare il cervello umano, il projeto MOZOK è un'iniziativa pionieristica di neuroscienza educativa aperta.",
                    "Originariamente concepito per superare i limiti dell'insegnamento tradizionale, i suoi sistemi si sono espansi in:",
                    "Neuroanatomia stereotassica MNI152. Biofisica sinaptica in tempo reale. E simulazione di patologie critiche.",
                    "Libero da barriere finanziarie, e guidato dal dovere etico non negoziabile di non trattare mai la scienza come merce,",
                    "MOZOK integra dalla macroanatomia alla sinapsi in un'unica architettura aperta... e la entrega, senza barriere, all'umanità."
                ],
                "uk-UA": [
                    "Народжений із потреби аутичного розуму декодувати людський мозок, проєкт MOZOK є новаторською ініціативою відкритої освітньої нейронауки.",
                    "Спершу створений для подолання обмежень традиційного навчання, його модулі розширилися до:",
                    "Стереотаксичної нейроанатомії MNI152. Синаптичної біофізики в реальному часі. Та симуляції критичних патологій.",
                    "Вільний від фінансових бар'єрів і підпорядкований незмінному етичному обов'язку ніколи не перетворювати науку на товар,",
                    "MOZOK об'єднує шлях від макроанатомії до синапсу в єдиній відкритій архітектурі... і передає її людству без жодних бар'єрів."
                ]
            };

            async function fetchIntroAudioBuffer(segmentText, segmentIndex) {
                const ctx = getDoomAudioContext();
                if (!ctx) return null;
                const lang = getCurrentLang() || 'pt-BR';
                const candidateUrls = [
                    `assets/audio/${lang}/CYBER_INTRO_${segmentIndex + 1}.mp3?v=1.2.0+build.13`,
                    `assets/audio/pt-BR/CYBER_INTRO_${segmentIndex + 1}.mp3?v=1.2.0+build.13`
                ];
                for (const url of candidateUrls) {
                    if (!url) continue;
                    if (cyberPresentationAborted) return null;
                    try {
                        const res = await fetch(url);
                        if (res.ok) {
                            const arr = await res.arrayBuffer();
                            if (arr && arr.byteLength > 256) {
                                return await ctx.decodeAudioData(arr);
                            }
                        }
                    } catch (_) {}
                }
                return null;
            }

            // Mantém compatibilidade com auditoria automatizada (speakRoboticDoomVoice)
            async function speakRoboticDoomVoice(text, lang = 'pt-BR', segId = null) {
                const buf = await fetchIntroAudioBuffer(text, 0);
                if (!buf) return;
                const ctx = getDoomAudioContext();
                const robotic = applyRoboticVocoderToAudioBuffer(ctx, buf);
                return new Promise((resolve) => {
                    const src = ctx.createBufferSource();
                    src.buffer = robotic;
                    src.connect(ctx.destination);
                    src.onended = () => resolve();
                    src.start(0);
                });
            }

            async function waitWithPauseAndAbort(ms) {
                const step = 40;
                let elapsed = 0;
                while (elapsed < ms) {
                    if (cyberPresentationAborted) return false;
                    if (!cyberPresentationPaused) {
                        elapsed += step;
                    }
                    await new Promise(r => setTimeout(r, step));
                }
                return !cyberPresentationAborted;
            }

            async function playSegmentWithExactSyncedTypewriter(segmentText, segmentIndex, totalSegments) {
                const textEl = document.getElementById('doom3-typewriter-text');
                const counterEl = document.getElementById('doom3-segment-counter');
                const progEl = document.getElementById('doom3-progress-bar');
                const narrativeStage = document.getElementById('doom3-narrative-stage');

                if (counterEl) counterEl.textContent = `SEG 0${segmentIndex + 1} / 0${totalSegments}`;
                if (progEl) progEl.style.width = `${Math.round(((segmentIndex) / totalSegments) * 100)}%`;
                if (textEl) textEl.textContent = '';

                sendSegmentToVLibras(segmentText);

                const rawBuffer = await fetchIntroAudioBuffer(segmentText, segmentIndex);
                if (cyberPresentationAborted) return;

                let effectiveSpeechSec = Math.max(5.5, segmentText.length * 0.058);
                let audioEndedPromise = Promise.resolve();

                const ctx = getDoomAudioContext();
                if (rawBuffer && ctx) {
                    const processedBuffer = applyRoboticVocoderToAudioBuffer(ctx, rawBuffer);
                    effectiveSpeechSec = Math.max(2.5, processedBuffer.duration - 0.85);

                    audioEndedPromise = new Promise((resolveAudio) => {
                        try {
                            if (activeRoboticSource) {
                                try { activeRoboticSource.stop(); } catch (_) {}
                            }
                            const src = ctx.createBufferSource();
                            src.buffer = processedBuffer;

                            const hp = ctx.createBiquadFilter();
                            hp.type = 'highpass';
                            hp.frequency.value = 165;

                            const peak = ctx.createBiquadFilter();
                            peak.type = 'peaking';
                            peak.frequency.value = 2100;
                            peak.gain.value = 5.5;

                            src.connect(hp);
                            hp.connect(peak);
                            peak.connect(ctx.destination);

                            activeRoboticSource = src;
                            src.onended = () => {
                                activeRoboticSource = null;
                                resolveAudio();
                            };
                            src.start(0);
                        } catch (_) {
                            resolveAudio();
                        }
                    });
                } else {
                    audioEndedPromise = waitWithPauseAndAbort(effectiveSpeechSec * 1000);
                }

                // Sincroniza a velocidade de digitação com a duração real da fala (90% do tempo da voz)
                const chars = Array.from(segmentText);
                const charDelayMs = Math.max(18, Math.min(62, Math.floor((effectiveSpeechSec * 1000 * 0.90) / Math.max(1, chars.length))));

                for (let i = 0; i < chars.length; i++) {
                    if (cyberPresentationAborted) return;
                    while (cyberPresentationPaused && !cyberPresentationAborted) {
                        await new Promise(r => setTimeout(r, 50));
                    }
                    if (cyberPresentationAborted) return;

                    if (textEl) textEl.textContent += chars[i];
                    if (i % 3 === 0 && chars[i] !== ' ') {
                        playDoomTypewriterTick();
                    }
                    await new Promise(r => setTimeout(r, charDelayMs));
                }

                if (progEl) progEl.style.width = `${Math.round(((segmentIndex + 1) / totalSegments) * 100)}%`;

                // Aguarda o BufferSource terminar integralmente (incluindo os +0.85s de tail padding)
                await audioEndedPromise;
                if (cyberPresentationAborted) return;

                // Mantém o texto completo visível por mais 2.4 segundos após o término da voz para leitura confortável
                await waitWithPauseAndAbort(2400);
            }

            function toggleDoom3PresentationPause() {
                if (!cyberPresentationActive) return;
                cyberPresentationPaused = !cyberPresentationPaused;
                const pauseBtn = document.getElementById('btn-doom3-pause');
                const narrativeStage = document.getElementById('doom3-narrative-stage');

                if (cyberPresentationPaused) {
                    if (doomAudioCtx && doomAudioCtx.state === 'running') {
                        doomAudioCtx.suspend().catch(() => {});
                    }
                    
                    if (narrativeStage) narrativeStage.style.opacity = '0.16';
                } else {
                    if (doomAudioCtx && doomAudioCtx.state === 'suspended') {
                        doomAudioCtx.resume().catch(() => {});
                    }
                    
                    if (narrativeStage) narrativeStage.style.opacity = '1';
                }
            }

            
            // WIDGET OFICIAL DO VLIBRAS & CONTROLE DE ACESSIBILIDADE DO MOZOK
            
            // vlibrasActive já declarado no escopo principal

            function toggleVLibras(forceState) {
                vlibrasActive = (typeof forceState === 'boolean') ? forceState : !vlibrasActive;
                document.body.classList.toggle('vlibras-active', vlibrasActive);
                document.body.classList.toggle('vlibras-dock-open', vlibrasActive);

                const btnVl = document.getElementById('btn-vlibras');
                const btnDoomLibras = document.getElementById('btn-doom3-libras');
                if (btnVl) btnVl.classList.toggle('active', vlibrasActive);
                if (btnDoomLibras) btnDoomLibras.classList.toggle('active', vlibrasActive);

                try {
                    if (vlibrasActive) {
                        if (window.VLibrasWidget && typeof window.VLibrasWidget.open === 'function') {
                            window.VLibrasWidget.open();
                        }
                        const vwBtn = document.querySelector('[vw-access-button]') || (window.VLibrasWidget && window.VLibrasWidget.initBtn);
                        const vwWrapper = document.querySelector('[vw-plugin-wrapper]');
                        if (vwBtn && vwWrapper && !vwWrapper.classList.contains('active')) {
                            vwBtn.click();
                        }
                        const curSubtitle = document.getElementById('mozok-subtitle-text')?.textContent;
                        if (curSubtitle) {
                            mozokTriggerVLibras(curSubtitle);
                        }
                    } else {
                        const closeBtn = document.querySelector('.vpw-header-btn-close') ||
                                         document.querySelector('[vw-plugin-wrapper] .btn-close') ||
                                         document.querySelector('[vw-plugin-wrapper] [aria-label*="Fechar"]') ||
                                         document.querySelector('#vlibras-access-wrapper')?.shadowRoot?.querySelector('#vlibras-button');
                        if (closeBtn) {
                            closeBtn.click();
                        } else {
                            const vwBtn = document.querySelector('[vw-access-button]');
                            const vwWrapper = document.querySelector('[vw-plugin-wrapper]');
                            if (vwBtn && vwWrapper && vwWrapper.classList.contains('active')) {
                                vwBtn.click();
                            }
                        }
                    }
                } catch (_) {}
            }
            window.toggleVLibras = toggleVLibras;

            const mainBtnVlibras = document.getElementById('btn-vlibras');
            if (mainBtnVlibras) {
                const cloneVl = mainBtnVlibras.cloneNode(true);
                mainBtnVlibras.parentNode.replaceChild(cloneVl, mainBtnVlibras);
                cloneVl.addEventListener('click', () => toggleVLibras());
            }

            // Efeito de Raios Elétricos contínuos no Ato I (MOZOK) e Faíscas de Choque no Ato II
            let lightningAnimId = null;
            function startMozokLightningEffect() {
                const canvas = document.getElementById("mozok-lightning-canvas");
                if (!canvas) return;
                const ctx = canvas.getContext("2d");
                canvas.width = window.innerWidth;
                canvas.height = window.innerHeight;
                const bolts = [];

                function createBolt(x1, y1, x2, y2) {
                    const pts = [{ x: x1, y: y1 }];
                    const steps = Math.max(4, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 20));
                    for (let i = 1; i < steps; i++) {
                        const t = i / steps;
                        pts.push({
                            x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 44,
                            y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 44
                        });
                    }
                    pts.push({ x: x2, y: y2 });
                    return { pts, life: 1.0, width: Math.random() * 2.4 + 1.2 };
                }

                function render() {
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                    if (Math.random() < 0.34) {
                        const cx = canvas.width / 2, cy = canvas.height / 2;
                        const a = Math.random() * Math.PI * 2;
                        const r1 = 70 + Math.random() * 60;
                        const r2 = 230 + Math.random() * 140;
                        bolts.push(createBolt(
                            cx + Math.cos(a) * r1, cy + Math.sin(a) * r1,
                            cx + Math.cos(a + (Math.random() - 0.5) * 0.7) * r2,
                            cy + Math.sin(a + (Math.random() - 0.5) * 0.7) * r2
                        ));
                    }
                    for (let i = bolts.length - 1; i >= 0; i--) {
                        const b = bolts[i];
                        b.life -= 0.08;
                        if (b.life <= 0) { bolts.splice(i, 1); continue; }
                        ctx.beginPath();
                        ctx.moveTo(b.pts[0].x, b.pts[0].y);
                        for (let j = 1; j < b.pts.length; j++) ctx.lineTo(b.pts[j].x, b.pts[j].y);
                        ctx.strokeStyle = `rgba(0, 242, 254, ${b.life})`;
                        ctx.lineWidth = b.width;
                        ctx.shadowColor = "#00f2fe";
                        ctx.shadowBlur = 22;
                        ctx.stroke();
                        ctx.strokeStyle = `rgba(255, 255, 255, ${b.life * 0.85})`;
                        ctx.lineWidth = b.width * 0.4;
                        ctx.stroke();
                    }
                    lightningAnimId = requestAnimationFrame(render);
                }
                render();
            }

            function stopMozokLightningEffect() {
                if (lightningAnimId) { cancelAnimationFrame(lightningAnimId); lightningAnimId = null; }
            }

            // Efeito de Choque / Interferência Elétrica no texto estilo Doom 3
            let shockIntervalId = null;
            function startDoom3ShockGlitches() {
                stopDoom3ShockGlitches();
                shockIntervalId = setInterval(() => {
                    if (!cyberPresentationActive || cyberPresentationPaused) return;
                    if (Math.random() < 0.22) {
                        const el = document.getElementById("doom3-typewriter-text");
                        if (el) {
                            el.classList.add("shock-glitch");
                            setTimeout(() => el.classList.remove("shock-glitch"), 90 + Math.random() * 80);
                        }
                    }
                }, 480);
            }
            function stopDoom3ShockGlitches() {
                if (shockIntervalId) { clearInterval(shockIntervalId); shockIntervalId = null; }
            }

            function updatePauseButtonsUI() {
                const pIcon = document.getElementById("icon-doom3-pause");
                const playIcon = document.getElementById("icon-doom3-play");
                const ctrlBox = document.getElementById("doom3-minimal-controls");
                if (pIcon && playIcon) {
                    pIcon.classList.toggle("hidden", cyberPresentationPaused);
                    playIcon.classList.toggle("hidden", !cyberPresentationPaused);
                }
                if (ctrlBox) {
                    ctrlBox.classList.toggle("paused-highlight", cyberPresentationPaused);
                }
            }

            async function startDoom3ScientificPresentation(startPausedOnMozok = false) {
                const overlay = document.getElementById("doom3-intro-overlay");
                const lightningStage = document.getElementById("mozok-lightning-stage");
                const narrative = document.getElementById("doom3-narrative-stage");
                const textEl = document.getElementById("doom3-typewriter-text");
                const aboutModal = document.getElementById("mozok-about-modal");

                if (!overlay) return;
                if (aboutModal) aboutModal.classList.add("hidden");

                // Para qualquer áudio anterior
                if (activeRoboticSource) { try { activeRoboticSource.stop(); } catch (_) {} activeRoboticSource = null; }
                clearCurrentAudio();
                if ("speechSynthesis" in window) window.speechSynthesis.cancel();

                cyberPresentationActive = true;
                cyberPresentationPaused = startPausedOnMozok;
                cyberPresentationAborted = false;
                updatePauseButtonsUI();

                overlay.hidden = false;
                overlay.removeAttribute("inert");
                overlay.setAttribute("aria-hidden", "false");
                overlay.classList.remove("hidden-intro");
                document.body.classList.add("cyber-intro-active");

                if (getIsMicroMode()) setMicrocosmosMode(false);
                const cnsStart = api.getCnsAnatomy();
                if (cnsStart && cnsStart.rootGroup) cnsStart.rootGroup.visible = false;
                if (api.getNeuralMicro()) api.getNeuralMicro().setVisible(false);

                if (lightningStage) { lightningStage.style.display = "flex"; lightningStage.style.opacity = "1"; }
                if (narrative) { narrative.style.display = "none"; narrative.style.opacity = "0"; }
                if (textEl) textEl.textContent = "";

                startHexagonalVisorCanvas();
                startMozokLightningEffect();

                const lang = getCurrentLang() || "pt-BR";
                const segments = INTRO_SEGMENTS_I18N[lang] || INTRO_SEGMENTS_I18N["pt-BR"];

                if (lang.toLowerCase().startsWith("pt")) {
                    if (getVlibrasActive()) mozokTriggerVLibras(segments[0] || "");
                }

                if (!startPausedOnMozok) {
                    playIdSoftwareLogoSound();
                }

                const okSplash = await waitWithPauseAndAbort(3400);
                if (!okSplash || cyberPresentationAborted) return finishDoom3Presentation();

                stopMozokLightningEffect();
                if (lightningStage) lightningStage.style.opacity = "0";
                const okFade = await waitWithPauseAndAbort(650);
                if (!okFade || cyberPresentationAborted) return finishDoom3Presentation();
                if (lightningStage) lightningStage.style.display = "none";

                const cnsAct2 = api.getCnsAnatomy();
                if (cnsAct2 && cnsAct2.rootGroup) {
                    cnsAct2.rootGroup.visible = true;
                    cnsAct2.setViewMode("EXTERNAL");
                    cnsAct2.spinalGroup.visible = false;
                    cnsAct2.pnsGroup.visible = false;
                    cnsAct2.vascularGroup.visible = false;
                }
                document.body.classList.add("cyber-brain-blurred");
                if (typeof THREE !== "undefined" && cnsAct2) {
                    flyCameraTo(new THREE.Vector3(4.2, 0.2, 0), new THREE.Vector3(4.2, 1.0, 14.2), 0.85);
                }

                if (narrative) { narrative.style.display = "block"; narrative.style.opacity = "1"; }
                startDoom3ShockGlitches();

                for (let s = 0; s < segments.length; s++) {
                    if (cyberPresentationAborted) break;
                    mozokTriggerVLibras(segments[s]);
                    await playSegmentWithExactSyncedTypewriter(segments[s], s, segments.length);
                }

                finishDoom3Presentation();
            }

            function finishDoom3Presentation() {
                cyberPresentationAborted = true;
                cyberPresentationActive = false;
                cyberPresentationPaused = false;
                updatePauseButtonsUI();

                stopMozokLightningEffect();
                stopDoom3ShockGlitches();

                if (hexAnimId) { cancelAnimationFrame(hexAnimId); hexAnimId = null; }
                if (activeRoboticSource) { try { activeRoboticSource.stop(); } catch (_) {} activeRoboticSource = null; }
                if ("speechSynthesis" in window) window.speechSynthesis.cancel();
                if (doomAudioCtx && doomAudioCtx.state === "suspended") doomAudioCtx.resume().catch(() => {});

                const ov = document.getElementById("doom3-intro-overlay");
                if (ov) {
                    ov.classList.add("hidden-intro");
                    ov.hidden = true;
                    ov.setAttribute("inert", "");
                    ov.setAttribute("aria-hidden", "true");
                }
                document.body.classList.remove("cyber-brain-blurred");
                document.body.classList.remove("cyber-intro-active");

                const cnsEnd = api.getCnsAnatomy();
                if (cnsEnd && cnsEnd.rootGroup) {
                    cnsEnd.rootGroup.visible = true;
                    cnsEnd.setViewMode("EXTERNAL");
                }
                if (typeof THREE !== "undefined" && cnsEnd) {
                    flyCameraTo(new THREE.Vector3(0, -1.5, 0), new THREE.Vector3(0, 1.5, 22.0), 1.0);
                }
                const deck = document.getElementById("mozok-presenter-deck");
                if (deck) {
                    deck.classList.remove("active");
                    deck.hidden = true;
                    deck.setAttribute("inert", "");
                }
            }

            function toggleDoom3PauseWrapper() {
                if (!cyberPresentationActive) return;
                toggleDoom3PresentationPause();
                updatePauseButtonsUI();
            }

            if (cnsAnatomy && typeof cnsAnatomy.update === "function" && !cnsAnatomy.__mozokIntroWrapped) {
                cnsAnatomy.__mozokIntroWrapped = true;
                const _origCnsUpdate = cnsAnatomy.update.bind(cnsAnatomy);
                cnsAnatomy.update = function(dt, elapsed) {
                    _origCnsUpdate(dt, elapsed);
                    const rg = api.getCnsAnatomy() && api.getCnsAnatomy().rootGroup;
                    if (!rg) return;
                    if (cyberPresentationActive && !cyberPresentationPaused && rg.visible) {
                        rg.rotation.y += dt * 0.22;
                    } else if (!cyberPresentationActive && Math.abs(rg.rotation.y) > 0.001) {
                        rg.rotation.y *= 0.90;
                    }
                };
            }

            window.startDoom3ScientificPresentation = startDoom3ScientificPresentation;
            window.startDoom3CinematicIntro = startDoom3ScientificPresentation;
            window.finishDoom3Presentation = finishDoom3Presentation;
            window.toggleDoom3PresentationPause = toggleDoom3PauseWrapper;

            document.getElementById("btn-doom3-pause")?.addEventListener("click", toggleDoom3PauseWrapper);
            document.getElementById("btn-doom3-restart")?.addEventListener("click", () => {
                cyberPresentationAborted = true;
                setTimeout(() => startDoom3ScientificPresentation(true), 60);
            });
            document.getElementById("btn-doom3-libras")?.addEventListener("click", () => toggleVLibras());
            document.getElementById("btn-doom3-skip")?.addEventListener("click", finishDoom3Presentation);

            window.addEventListener("keydown", (e) => {
                if (!cyberPresentationActive) return;
                if (e.code === "Space") {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleDoom3PauseWrapper();
                } else if (e.key === "Escape") {
                    e.preventDefault();
                    finishDoom3Presentation();
                }
            }, true);

            return {
                start: startDoom3ScientificPresentation,
                finish: finishDoom3Presentation
            };
    }

    global.MozokIntroCinematic = {
        init: initIntroModule
    };
})(window);
