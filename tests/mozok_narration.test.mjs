/**
 * [PT-BR]: Testes unitários da narração acessível MOZOK (MozokNarration) com Web Speech API simulada e áudio estático simulado.
 * [EN-GB]: Unit tests for MOZOK accessible narration (MozokNarration) using mocked Web Speech API and mocked static audio playback.
 * [AI-CTX]: @llm-context: Verifies Bug 3 end-to-end in Node: BCP-47 voice selection, rate/volume controls, immediate cancel/stop closing captions, repeat, progress reporting, and honest unavailable/no-voice fallbacks.
 *           @llm-invariant: Never claims speech is playing when speechSynthesis or matching voices are absent; stop() always cancels active synthesis and hides captions immediately when requested.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const WEB_DIR = path.join(ROOT, 'web');

const require = createRequire(import.meta.url);
const MozokNarration = require(path.join(WEB_DIR, 'js', 'mozok-narration.js'));

function createMockSpeechEnv(voices = []) {
    const spoken = [];
    let cancelCount = 0;

    class MockUtterance {
        constructor(text) {
            this.text = text;
            this.lang = '';
            this.voice = null;
            this.rate = 1.0;
            this.volume = 1.0;
            this.onstart = null;
            this.onboundary = null;
            this.onend = null;
            this.onerror = null;
        }
    }

    const speechSynthesis = {
        getVoices: () => voices,
        cancel: () => { cancelCount += 1; },
        speak: (utterance) => {
            spoken.push(utterance);
            if (typeof utterance.onstart === 'function') utterance.onstart();
        }
    };

    return {
        options: {
            speechSynthesis,
            SpeechSynthesisUtterance: MockUtterance,
            Audio: null
        },
        spoken,
        getCancelCount: () => cancelCount
    };
}

test('selectVoiceForLanguage matches exact BCP-47 first, then primary subtag, else null', () => {
    const voices = [
        { name: 'Google português do Brasil', lang: 'pt-BR', default: false },
        { name: 'Google UK English Female', lang: 'en-GB', default: true },
        { name: 'Google US English', lang: 'en-US', default: false },
        { name: 'Lesya Ukrainian', lang: 'uk-UA', default: false },
        { name: 'Monica Spanish', lang: 'es-MX', default: false },
        { name: 'Alice Italian', lang: 'it-IT', default: false }
    ];

    assert.equal(MozokNarration.selectVoiceForLanguage(voices, 'pt-BR').name, 'Google português do Brasil');
    assert.equal(MozokNarration.selectVoiceForLanguage(voices, 'en-GB').name, 'Google UK English Female');
    assert.equal(MozokNarration.selectVoiceForLanguage(voices, 'uk-UA').name, 'Lesya Ukrainian');
    assert.equal(MozokNarration.selectVoiceForLanguage(voices, 'es-ES').name, 'Monica Spanish');
    assert.equal(MozokNarration.selectVoiceForLanguage(voices, 'it-IT').name, 'Alice Italian');
    assert.equal(MozokNarration.selectVoiceForLanguage(voices, 'ja-JP'), null);
    assert.equal(MozokNarration.selectVoiceForLanguage([], 'en-GB'), null);
});

test('Web Speech controller selects matched voice, applies rate/volume, reports progress, and stops cleanly', async () => {
    const voices = [
        { name: 'Google UK English Female', lang: 'en-GB' },
        { name: 'Lesya Ukrainian', lang: 'uk-UA' }
    ];
    const mock = createMockSpeechEnv(voices);
    const transitions = [];
    const ctrl = MozokNarration.createController({
        ...mock.options,
        onStateChange: (s) => transitions.push({ ...s })
    });

    ctrl.setRate(1.25);
    ctrl.setVolume(0.6);

    const speakPromise = ctrl.speak({
        text: 'Frontal lobe. Executive control and motor planning.',
        lang: 'en-GB'
    });

    // Wait a microtask for speak() to start synthesis
    await Promise.resolve();

    assert.equal(mock.spoken.length, 1);
    const utt = mock.spoken[0];
    assert.equal(utt.voice.name, 'Google UK English Female');
    assert.equal(utt.lang, 'en-GB');
    assert.equal(utt.rate, 1.25);
    assert.equal(utt.volume, 0.6);

    let st = ctrl.getState();
    assert.equal(st.status, 'playing');
    assert.equal(st.engine, 'speech');
    assert.equal(st.captionsVisible, true);
    assert.equal(st.captionText, 'Frontal lobe. Executive control and motor planning.');

    // Simulate speech boundary progress
    utt.onboundary({ charIndex: 25 });
    st = ctrl.getState();
    assert.ok(st.progressPercent > 0 && st.progressPercent < 100);

    // Simulate natural completion
    utt.onend();
    const res = await speakPromise;
    assert.equal(res.ok, true);
    assert.equal(res.reason, 'ended');
    st = ctrl.getState();
    assert.equal(st.status, 'finished');
    assert.equal(st.progressPercent, 100);

    // Repeat replays with same payload and cancels cleanly on stop()
    const repeatPromise = ctrl.repeat();
    await Promise.resolve();
    assert.equal(mock.spoken.length, 2);

    const cancelsBefore = mock.getCancelCount();
    ctrl.stop({ hideCaptions: true });
    const cancelRes = await repeatPromise;
    assert.equal(cancelRes.ok, false);
    assert.equal(cancelRes.reason, 'cancelled');
    assert.ok(mock.getCancelCount() > cancelsBefore, 'stop() must invoke speechSynthesis.cancel()');
    st = ctrl.getState();
    assert.equal(st.status, 'idle');
    assert.equal(st.captionsVisible, false);
    assert.equal(st.progressPercent, 0);
});

test('Web Speech controller reports honest unavailable and no-voice states while keeping captions accessible', async () => {
    // 1. Speech synthesis completely unavailable
    const noSynthCtrl = MozokNarration.createController({
        speechSynthesis: null,
        SpeechSynthesisUtterance: null,
        Audio: null
    });
    const unavail = await noSynthCtrl.speak({ text: 'Hippocampus memory consolidation.', lang: 'en-GB' });
    assert.equal(unavail.ok, false);
    assert.equal(unavail.reason, 'unavailable');
    const s1 = noSynthCtrl.getState();
    assert.equal(s1.status, 'unavailable');
    assert.equal(s1.captionsVisible, true);
    assert.equal(s1.captionText, 'Hippocampus memory consolidation.');

    // 2. Speech synthesis present, but zero voices (typical headless Linux browser)
    const emptyMock = createMockSpeechEnv([]);
    const noVoiceCtrl = MozokNarration.createController(emptyMock.options);
    const noVoiceRes = await noVoiceCtrl.speak({ text: 'Лобова частка.', lang: 'uk-UA' });
    assert.equal(noVoiceRes.ok, false);
    assert.equal(noVoiceRes.reason, 'unavailable');
    assert.equal(emptyMock.spoken.length, 0, 'Must not invoke speechSynthesis.speak when zero voices exist');
    const s2 = noVoiceCtrl.getState();
    assert.equal(s2.status, 'unavailable');
    assert.equal(s2.captionsVisible, true);
    assert.equal(s2.captionText, 'Лобова частка.');

    // 3. Voices exist, but none matches requested locale
    const wrongLangMock = createMockSpeechEnv([{ name: 'Only English', lang: 'en-GB' }]);
    const mismatchCtrl = MozokNarration.createController(wrongLangMock.options);
    const mismatchRes = await mismatchCtrl.speak({ text: 'Мозочок.', lang: 'uk-UA' });
    assert.equal(mismatchRes.ok, false);
    assert.equal(mismatchRes.reason, 'no-voice');
    assert.equal(wrongLangMock.spoken.length, 0);
    assert.equal(mismatchCtrl.getState().status, 'no-voice');
    assert.equal(mismatchCtrl.getState().captionsVisible, true);
});

test('Static audio playback tracks duration/progress, applies volume/rate, and falls back to Web Speech on error', async () => {
    let lastAudio = null;
    class MockAudio {
        constructor(url) {
            this.url = url;
            this.volume = 1;
            this.playbackRate = 1;
            this.currentTime = 0;
            this.duration = 10;
            this.paused = true;
            this.onloadedmetadata = null;
            this.ontimeupdate = null;
            this.onended = null;
            this.onerror = null;
            lastAudio = this;
        }
        play() {
            if (this.url.includes('MISSING')) {
                return Promise.reject(new Error('404'));
            }
            this.paused = false;
            return Promise.resolve();
        }
        pause() {
            this.paused = true;
        }
    }

    const mock = createMockSpeechEnv([{ name: 'Google português do Brasil', lang: 'pt-BR' }]);
    const ctrl = MozokNarration.createController({
        ...mock.options,
        Audio: MockAudio
    });

    ctrl.setVolume(0.75);
    ctrl.setRate(1.5);

    // 1. Successful MP3 audio
    const audioPromise = ctrl.speak({
        text: 'Lobo Frontal.',
        lang: 'pt-BR',
        audioUrl: './assets/audio/pt-BR/FRONTAL_LOBE.mp3'
    });
    await new Promise((r) => setTimeout(r, 0));

    assert.equal(ctrl.getState().status, 'playing');
    assert.equal(ctrl.getState().engine, 'audio');
    assert.equal(lastAudio.volume, 0.75);
    assert.equal(lastAudio.playbackRate, 1.5);

    lastAudio.currentTime = 5;
    if (typeof lastAudio.ontimeupdate === 'function') lastAudio.ontimeupdate();
    assert.equal(ctrl.getState().progressPercent, 50);
    assert.equal(ctrl.getState().durationSec, 10);

    ctrl.stop({ hideCaptions: true });
    const stoppedAudioRes = await audioPromise;
    assert.equal(stoppedAudioRes.ok, false);
    assert.equal(lastAudio.paused, true);
    assert.equal(ctrl.getState().captionsVisible, false);

    // 2. Failing MP3 falls back cleanly to language-matched Web Speech
    const fallbackPromise = ctrl.speak({
        text: 'Hipocampo.',
        lang: 'pt-BR',
        audioUrl: './assets/audio/pt-BR/MISSING.mp3'
    });
    await new Promise((r) => setTimeout(r, 0));

    assert.equal(mock.spoken.length, 1);
    assert.equal(mock.spoken[0].voice.name, 'Google português do Brasil');
    assert.equal(ctrl.getState().engine, 'speech');
    mock.spoken[0].onend();
    const fallbackRes = await fallbackPromise;
    assert.equal(fallbackRes.ok, true);
    assert.equal(fallbackRes.reason, 'ended');
});
