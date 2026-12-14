/**
 * [PT-BR]: Controlador acessível de narração por voz do MOZOK (Web Speech API + áudio estático opcional) com seleção de voz por idioma, cancelamento imediato, legendas completas e estado honesto de indisponibilidade.
 * [EN-GB]: Accessible MOZOK voice narration controller (Web Speech API + optional static audio) with language-matched voice selection, immediate cancellation, full captions, and honest unavailable state.
 * [AI-CTX]: @llm-context: Decoupled UMD narration state machine supporting rate, volume, repeat, real audio duration/progress or speech boundary progress, and deterministic mocking in Node tests.
 *           @llm-invariant: Must cancel speech/audio immediately on stop, toggle-off, panel switch, or language switch; never fabricates playing state when speechSynthesis or matching voices are unavailable.
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory(root);
    } else {
        root.MozokNarration = factory(root);
    }
})(typeof globalThis !== 'undefined' ? globalThis : window, function (global) {
    'use strict';

    function normalizeLangTag(tag) {
        return String(tag || 'pt-BR').trim().replace(/_/g, '-').toLowerCase();
    }

    function primarySubtag(tag) {
        return normalizeLangTag(tag).split('-')[0];
    }

    function selectVoiceForLanguage(voices, lang) {
        if (!Array.isArray(voices) || voices.length === 0) return null;
        const targetFull = normalizeLangTag(lang);
        const targetPrimary = primarySubtag(lang);

        const exactMatches = voices.filter((v) => v && normalizeLangTag(v.lang) === targetFull);
        if (exactMatches.length > 0) {
            return exactMatches.find((v) => v.localService) || exactMatches[0];
        }

        const primaryMatches = voices.filter((v) => v && primarySubtag(v.lang) === targetPrimary);
        if (primaryMatches.length > 0) {
            return primaryMatches.find((v) => v.localService) || primaryMatches[0];
        }

        return null;
    }

    function formatTimeSec(seconds) {
        if (!Number.isFinite(seconds) || seconds < 0) return '--:--';
        const total = Math.floor(seconds);
        const mins = Math.floor(total / 60);
        const secs = total % 60;
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    function sanitizeSpeechText(text) {
        return String(text || '')
            .replace(/<[^>]*>/g, '')
            .replace(/^(Narrate|Narra|Narre)[^:]*:\s*/i, '')
            .trim();
    }

    function createController(options = {}) {
        const speech = (options.speechSynthesis !== undefined)
            ? options.speechSynthesis
            : (global && 'speechSynthesis' in global ? global.speechSynthesis : null);
        const UtteranceCtor = (options.SpeechSynthesisUtterance !== undefined)
            ? options.SpeechSynthesisUtterance
            : (global && typeof global.SpeechSynthesisUtterance === 'function' ? global.SpeechSynthesisUtterance : null);
        const AudioCtor = (options.Audio !== undefined)
            ? options.Audio
            : (global && typeof global.Audio === 'function' ? global.Audio : null);
        const onStateChange = typeof options.onStateChange === 'function' ? options.onStateChange : function () {};

        const state = {
            status: 'idle', // 'idle' | 'playing' | 'stopped' | 'finished' | 'unavailable' | 'no-voice'
            engine: 'none', // 'none' | 'audio' | 'speech'
            captionText: '',
            captionsVisible: false,
            lang: 'pt-BR',
            voiceName: '',
            volume: 1.0,
            rate: 1.0,
            progressPercent: 0,
            currentTimeSec: null,
            durationSec: null,
            lastPayload: null
        };

        let activeSpeechId = 0;
        let currentAudio = null;
        let activeUtterance = null;
        let pendingCancelResolver = null;
        let voicesReady = [];

        function refreshVoices() {
            if (!speech || typeof speech.getVoices !== 'function') {
                voicesReady = [];
                return voicesReady;
            }
            try {
                const list = speech.getVoices();
                voicesReady = Array.isArray(list) ? list : [];
            } catch (_) {
                voicesReady = [];
            }
            return voicesReady;
        }

        if (speech) {
            refreshVoices();
            if (typeof speech.addEventListener === 'function') {
                try { speech.addEventListener('voiceschanged', refreshVoices); } catch (_) {}
            } else if ('onvoiceschanged' in speech) {
                const prev = speech.onvoiceschanged;
                speech.onvoiceschanged = function () {
                    refreshVoices();
                    if (typeof prev === 'function') prev.apply(this, arguments);
                };
            }
        }

        function emit() {
            onStateChange({ ...state });
        }

        function clampVolume(v) {
            const num = Number(v);
            if (!Number.isFinite(num)) return state.volume;
            return Math.max(0, Math.min(1, num));
        }

        function clampRate(r) {
            const num = Number(r);
            if (!Number.isFinite(num)) return state.rate;
            return Math.max(0.5, Math.min(2.0, num));
        }

        function setVolume(vol) {
            state.volume = clampVolume(vol);
            if (currentAudio) {
                try { currentAudio.volume = state.volume; } catch (_) {}
            }
            emit();
            return state.volume;
        }

        function setRate(rate) {
            state.rate = clampRate(rate);
            if (currentAudio) {
                try { currentAudio.playbackRate = state.rate; } catch (_) {}
            }
            emit();
            return state.rate;
        }

        function stop(opts = {}) {
            const hideCaptions = opts.hideCaptions !== false;
            activeSpeechId += 1;

            if (pendingCancelResolver) {
                const fn = pendingCancelResolver;
                pendingCancelResolver = null;
                try { fn(); } catch (_) {}
            }

            if (currentAudio) {
                try {
                    currentAudio.onended = null;
                    currentAudio.onerror = null;
                    currentAudio.ontimeupdate = null;
                    currentAudio.onloadedmetadata = null;
                    currentAudio.pause();
                    currentAudio.currentTime = 0;
                } catch (_) {}
                currentAudio = null;
            }

            if (activeUtterance) {
                try {
                    activeUtterance.onstart = null;
                    activeUtterance.onend = null;
                    activeUtterance.onerror = null;
                    activeUtterance.onboundary = null;
                } catch (_) {}
                activeUtterance = null;
            }

            if (speech && typeof speech.cancel === 'function') {
                try { speech.cancel(); } catch (_) {}
            }

            state.status = hideCaptions ? 'idle' : 'stopped';
            state.engine = 'none';
            state.progressPercent = 0;
            state.currentTimeSec = null;
            state.durationSec = null;
            if (hideCaptions) {
                state.captionsVisible = false;
                state.captionText = '';
            }
            emit();
        }

        function tryPlayStaticAudio(url, thisSpeechId) {
            if (!AudioCtor || !url) return Promise.resolve({ played: false, finished: false });
            return new Promise((resolve) => {
                let settled = false;
                let started = false;
                const finish = (res) => {
                    if (settled) return;
                    settled = true;
                    if (pendingCancelResolver === onCancel) pendingCancelResolver = null;
                    resolve(res);
                };
                const onCancel = () => finish({ played: started, finished: false });
                pendingCancelResolver = onCancel;
                try {
                    const audio = new AudioCtor(url);
                    audio.volume = state.volume;
                    audio.playbackRate = state.rate;
                    currentAudio = audio;

                    audio.onloadedmetadata = () => {
                        if (thisSpeechId !== activeSpeechId) return;
                        if (Number.isFinite(audio.duration) && audio.duration > 0) {
                            state.durationSec = audio.duration;
                            emit();
                        }
                    };

                    audio.ontimeupdate = () => {
                        if (thisSpeechId !== activeSpeechId) return;
                        state.currentTimeSec = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
                        if (Number.isFinite(audio.duration) && audio.duration > 0) {
                            state.durationSec = audio.duration;
                            state.progressPercent = Math.min(100, Math.round((audio.currentTime / audio.duration) * 100));
                        }
                        emit();
                    };

                    audio.onended = () => {
                        if (thisSpeechId !== activeSpeechId) {
                            finish({ played: started, finished: false });
                            return;
                        }
                        currentAudio = null;
                        state.status = 'finished';
                        state.progressPercent = 100;
                        if (state.durationSec !== null) state.currentTimeSec = state.durationSec;
                        emit();
                        finish({ played: true, finished: true });
                    };

                    audio.onerror = () => {
                        if (currentAudio === audio) currentAudio = null;
                        finish({ played: false, finished: false });
                    };

                    const playPromise = audio.play();
                    if (playPromise && typeof playPromise.then === 'function') {
                        playPromise.then(() => {
                            if (thisSpeechId !== activeSpeechId) {
                                try { audio.pause(); } catch (_) {}
                                finish({ played: false, finished: false });
                                return;
                            }
                            started = true;
                            state.status = 'playing';
                            state.engine = 'audio';
                            state.voiceName = '';
                            state.currentTimeSec = 0;
                            if (Number.isFinite(audio.duration) && audio.duration > 0) {
                                state.durationSec = audio.duration;
                            }
                            emit();
                        }).catch(() => {
                            if (currentAudio === audio) currentAudio = null;
                            finish({ played: false, finished: false });
                        });
                    } else {
                        started = true;
                        state.status = 'playing';
                        state.engine = 'audio';
                        emit();
                    }
                } catch (_) {
                    currentAudio = null;
                    finish({ played: false, finished: false });
                }
            });
        }

        function speakWithWebSpeech(cleanText, lang, thisSpeechId) {
            if (!speech || typeof speech.speak !== 'function' || !UtteranceCtor) {
                if (thisSpeechId === activeSpeechId) {
                    state.status = 'unavailable';
                    state.engine = 'none';
                    state.voiceName = '';
                    emit();
                }
                return Promise.resolve({ ok: false, reason: 'unavailable' });
            }

            const voices = refreshVoices();
            const matchedVoice = selectVoiceForLanguage(voices, lang);

            if (voices.length === 0) {
                if (thisSpeechId === activeSpeechId) {
                    state.status = 'unavailable';
                    state.engine = 'none';
                    state.voiceName = '';
                    emit();
                }
                return Promise.resolve({ ok: false, reason: 'unavailable' });
            }

            if (!matchedVoice) {
                if (thisSpeechId === activeSpeechId) {
                    state.status = 'no-voice';
                    state.engine = 'none';
                    state.voiceName = '';
                    emit();
                }
                return Promise.resolve({ ok: false, reason: 'no-voice' });
            }

            return new Promise((resolve) => {
                let settled = false;
                const done = (result) => {
                    if (settled) return;
                    settled = true;
                    if (pendingCancelResolver === onCancel) pendingCancelResolver = null;
                    resolve(result);
                };
                const onCancel = () => done({ ok: false, reason: 'cancelled' });
                pendingCancelResolver = onCancel;

                try {
                    const utter = new UtteranceCtor(cleanText);
                    utter.lang = matchedVoice.lang || lang;
                    utter.voice = matchedVoice;
                    utter.rate = state.rate;
                    utter.volume = state.volume;
                    activeUtterance = utter;

                    utter.onstart = () => {
                        if (thisSpeechId !== activeSpeechId) return;
                        state.status = 'playing';
                        state.engine = 'speech';
                        state.voiceName = matchedVoice.name || matchedVoice.lang || lang;
                        state.progressPercent = 0;
                        state.currentTimeSec = null;
                        state.durationSec = null;
                        emit();
                    };

                    utter.onboundary = (evt) => {
                        if (thisSpeechId !== activeSpeechId) return;
                        if (evt && typeof evt.charIndex === 'number' && cleanText.length > 0) {
                            state.progressPercent = Math.min(99, Math.round((evt.charIndex / cleanText.length) * 100));
                            emit();
                        }
                    };

                    utter.onend = () => {
                        if (activeUtterance === utter) activeUtterance = null;
                        if (thisSpeechId !== activeSpeechId) {
                            done({ ok: false, reason: 'cancelled' });
                            return;
                        }
                        state.status = 'finished';
                        state.progressPercent = 100;
                        emit();
                        done({ ok: true, reason: 'ended', voice: matchedVoice });
                    };

                    utter.onerror = () => {
                        if (activeUtterance === utter) activeUtterance = null;
                        if (thisSpeechId !== activeSpeechId) {
                            done({ ok: false, reason: 'cancelled' });
                            return;
                        }
                        state.status = 'unavailable';
                        state.engine = 'none';
                        emit();
                        done({ ok: false, reason: 'error' });
                    };

                    state.status = 'playing';
                    state.engine = 'speech';
                    state.voiceName = matchedVoice.name || matchedVoice.lang || lang;
                    emit();
                    speech.speak(utter);
                } catch (_) {
                    activeUtterance = null;
                    if (thisSpeechId === activeSpeechId) {
                        state.status = 'unavailable';
                        state.engine = 'none';
                        emit();
                    }
                    done({ ok: false, reason: 'unavailable' });
                }
            });
        }

        async function speak(payload) {
            const text = typeof payload === 'string' ? payload : (payload && payload.text);
            const lang = (typeof payload === 'object' && payload && payload.lang) ? payload.lang : state.lang;
            const audioUrl = (typeof payload === 'object' && payload && payload.audioUrl) ? payload.audioUrl : null;
            const preferWebSpeech = Boolean(typeof payload === 'object' && payload && payload.preferWebSpeech);

            const cleanText = sanitizeSpeechText(text);
            if (!cleanText) return { ok: false, reason: 'empty' };

            stop({ hideCaptions: false });
            const thisSpeechId = activeSpeechId;

            state.lang = lang;
            state.captionText = cleanText;
            state.captionsVisible = true;
            state.progressPercent = 0;
            state.currentTimeSec = null;
            state.durationSec = null;
            state.lastPayload = { text: cleanText, lang, audioUrl, preferWebSpeech };
            emit();

            if (!preferWebSpeech && audioUrl) {
                const audioRes = await tryPlayStaticAudio(audioUrl, thisSpeechId);
                if (thisSpeechId !== activeSpeechId) {
                    return { ok: false, reason: 'cancelled' };
                }
                if (audioRes.played) {
                    return { ok: true, reason: 'audio' };
                }
            }

            if (thisSpeechId !== activeSpeechId) {
                return { ok: false, reason: 'cancelled' };
            }

            return await speakWithWebSpeech(cleanText, lang, thisSpeechId);
        }

        async function repeat() {
            if (!state.lastPayload) return { ok: false, reason: 'empty' };
            return await speak(state.lastPayload);
        }

        function isActive() {
            return state.status === 'playing' || Boolean(currentAudio) || Boolean(speech && speech.speaking);
        }

        function getState() {
            return { ...state };
        }

        return {
            speak,
            stop,
            repeat,
            setVolume,
            setRate,
            isActive,
            getState,
            refreshVoices,
            selectVoiceForLanguage: (lang) => selectVoiceForLanguage(refreshVoices(), lang)
        };
    }

    return {
        normalizeLangTag,
        primarySubtag,
        selectVoiceForLanguage,
        formatTimeSec,
        sanitizeSpeechText,
        createController
    };
});
