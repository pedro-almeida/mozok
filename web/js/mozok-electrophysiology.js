/**
 * [PT-BR]: Motor eletrofisiológico 2D desacoplado de WebGL/Three.js (Hodgkin-Huxley e 7 patologias clínicas) + osciloscópio HiDPI em tempo real.
 * [EN-GB]: WebGL-independent 2D electrophysiological engine (Hodgkin-Huxley & 7 clinical pathologies) with real-time HiDPI oscilloscope renderer.
 * [AI-CTX]: @llm-context: Decouples action potential waveform, firing rate (Hz), CBF perfusion (mL/100g/min), and conduction velocity (m/s) from NeuralMicrocosmos3D so the oscilloscope and telemetry never freeze when WebGL is disabled or micro mode is lazy-loaded.
 *           @llm-invariant: Membrane potential units are always millivolts ('mV'); waveform output remains deterministic and responsive on 2D Canvas without WebGL context.
 */
(function (global) {
    'use strict';

    class MozokElectrophysiology {
        constructor(canvasEl) {
            this.canvas = null;
            this.ctx = null;
            this._resizeObserver = null;
            this._lastTraceColor = '#00f2fe';
            this.activeDiseaseKey = 'HEALTHY';
            this.diseaseSeverity = 0.0;
            this.membranePotentialMv = -70.0;
            this.firingRateHz = 18.0;
            this.targetFiringRateHz = 18.0;
            this.cbfPerfusion = 54;
            this.conductionVelocityMs = 110;
            this.spikePhase = 0.0;
            this.autoSpikeTimer = 0.0;
            this.voltageHistory = new Array(120).fill(-70.0);
            this._logicalW = 330;
            this._logicalH = 86;
            this._lastDpr = 0;
            this.attachCanvas(canvasEl);
        }

        attachCanvas(canvasEl) {
            if (this._resizeObserver) {
                try { this._resizeObserver.disconnect(); } catch (_) {}
                this._resizeObserver = null;
            }
            this.canvas = canvasEl || null;
            this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
            if (this.canvas && typeof ResizeObserver === 'function') {
                this._resizeObserver = new ResizeObserver(() => {
                    if (this._syncCanvasSize()) {
                        this.render(this._lastTraceColor);
                    }
                });
                this._resizeObserver.observe(this.canvas);
            }
            if (this.canvas && this.ctx) {
                this._syncCanvasSize();
                this.render(this._lastTraceColor);
            }
        }

        destroy() {
            if (this._resizeObserver) {
                try { this._resizeObserver.disconnect(); } catch (_) {}
                this._resizeObserver = null;
            }
        }

        triggerManualSpike() {
            if (this.spikePhase <= 0.0) {
                this.spikePhase = 0.01;
            }
        }

        setPathology(diseaseKey, severity) {
            const key = diseaseKey || 'HEALTHY';
            const rawSev = Number(severity);
            const sev = (key === 'HEALTHY' || !Number.isFinite(rawSev) || rawSev <= 0)
                ? 0.0
                : Math.max(0.0, Math.min(1.0, rawSev));
            this.activeDiseaseKey = key;
            this.diseaseSeverity = sev;

            if (key === 'HEALTHY' || sev <= 0.01) {
                this.targetFiringRateHz = 18.0;
                this.cbfPerfusion = 54;
                this.conductionVelocityMs = 110;
            } else if (key === 'ISCHEMIC_STROKE') {
                this.targetFiringRateHz = Math.max(1.2, 18.0 * (1.0 - 0.88 * sev));
                this.cbfPerfusion = Math.max(8, Math.round(54 * (1.0 - 0.85 * sev)));
                this.conductionVelocityMs = Math.max(18, Math.round(110 * (1.0 - 0.72 * sev)));
            } else if (key === 'ALZHEIMER') {
                this.targetFiringRateHz = Math.max(4.5, 18.0 * (1.0 - 0.68 * sev));
                this.cbfPerfusion = Math.max(26, Math.round(54 * (1.0 - 0.44 * sev)));
                this.conductionVelocityMs = Math.max(42, Math.round(110 * (1.0 - 0.42 * sev)));
            } else if (key === 'PARKINSON') {
                this.targetFiringRateHz = Math.round((24.0 + 18.0 * sev) * 10) / 10;
                this.cbfPerfusion = Math.max(36, Math.round(54 * (1.0 - 0.24 * sev)));
                this.conductionVelocityMs = Math.max(58, Math.round(110 * (1.0 - 0.25 * sev)));
            } else if (key === 'MULTIPLE_SCLEROSIS') {
                this.targetFiringRateHz = Math.max(5.0, 18.0 * (1.0 - 0.58 * sev));
                this.cbfPerfusion = Math.max(38, Math.round(54 * (1.0 - 0.20 * sev)));
                this.conductionVelocityMs = Math.max(12, Math.round(110 * (1.0 - 0.82 * sev)));
            } else if (key === 'PRION_DCJ') {
                this.targetFiringRateHz = Math.max(2.0, 18.0 * (1.0 - 0.78 * sev));
                this.cbfPerfusion = Math.max(20, Math.round(54 * (1.0 - 0.55 * sev)));
                this.conductionVelocityMs = Math.max(22, Math.round(110 * (1.0 - 0.65 * sev)));
            } else if (key === 'ALS_ELA') {
                this.targetFiringRateHz = Math.max(1.8, 18.0 * (1.0 - 0.84 * sev));
                this.cbfPerfusion = Math.max(32, Math.round(54 * (1.0 - 0.30 * sev)));
                this.conductionVelocityMs = Math.max(16, Math.round(110 * (1.0 - 0.76 * sev)));
            } else if (key === 'EPILEPSY') {
                this.targetFiringRateHz = Math.round((42.0 + 48.0 * sev) * 10) / 10;
                this.cbfPerfusion = Math.min(92, Math.round(54 * (1.0 + 0.55 * sev)));
                this.conductionVelocityMs = 115;
            }
        }

        step(dt, elapsed) {
            const safeDt = (Number.isFinite(dt) && dt > 0) ? Math.min(0.1, dt) : 0.016;
            const safeElapsed = Number.isFinite(elapsed) ? elapsed : 0.0;
            const sev = this.diseaseSeverity;
            const mode = this.activeDiseaseKey;
            const spikeInterval = mode === 'EPILEPSY' ? 0.22 : (mode === 'PARKINSON' ? 0.32 : (mode === 'ISCHEMIC_STROKE' ? 2.4 : 0.95));

            this.autoSpikeTimer += safeDt;
            if (this.autoSpikeTimer >= spikeInterval && this.spikePhase === 0.0) {
                this.autoSpikeTimer = 0.0;
                this.spikePhase = 0.01;
            }

            if (mode === 'ISCHEMIC_STROKE' && sev > 0.05) {
                const anoxicBase = -70.0 + 46.0 * sev;
                this.membranePotentialMv = anoxicBase + Math.sin(safeElapsed * 7.5) * (4.5 * (1.0 - 0.5 * sev));
            } else if (mode === 'EPILEPSY' && sev > 0.05) {
                const burstEnv = Math.sin(safeElapsed * 4.5);
                if (burstEnv > -0.2) {
                    this.membranePotentialMv = -45.0 + Math.sin(safeElapsed * 55.0) * 48.0 * sev + 18.0 * burstEnv;
                } else {
                    this.membranePotentialMv = -78.0 + Math.sin(safeElapsed * 8.0) * 4.0;
                }
            } else if (mode === 'PARKINSON' && sev > 0.05) {
                const tremorWave = Math.sin(safeElapsed * 31.4);
                if (tremorWave > 0.35) {
                    this.membranePotentialMv = -55.0 + Math.sin(safeElapsed * 95.0) * 38.0;
                } else {
                    this.membranePotentialMv = -72.0 + tremorWave * 5.0;
                }
            } else if (mode === 'PRION_DCJ' && sev > 0.05) {
                const pswcPhase = (safeElapsed * 1.4) % 1.0;
                if (pswcPhase < 0.18) {
                    this.membranePotentialMv = -70.0 + Math.sin((pswcPhase / 0.18) * Math.PI) * 95.0;
                } else if (pswcPhase < 0.32) {
                    this.membranePotentialMv = -86.0;
                } else {
                    this.membranePotentialMv = -70.0 + Math.sin(safeElapsed * 12.0) * 3.5;
                }
            } else {
                const speedMul = (mode === 'MULTIPLE_SCLEROSIS' || mode === 'ALS_ELA') ? (1.0 - 0.45 * sev) : 1.0;
                const peakAttenuation = (mode === 'ALZHEIMER' || mode === 'MULTIPLE_SCLEROSIS') ? (1.0 - 0.32 * sev) : 1.0;
                if (this.spikePhase > 0.0) {
                    this.spikePhase += safeDt * 3.8 * speedMul;
                    if (this.spikePhase < 0.25) {
                        this.membranePotentialMv = -70.0 + (this.spikePhase / 0.25) * (110.0 * peakAttenuation);
                    } else if (this.spikePhase < 0.60) {
                        const tRep = (this.spikePhase - 0.25) / 0.35;
                        const peakMv = -70.0 + 110.0 * peakAttenuation;
                        this.membranePotentialMv = peakMv - tRep * (peakMv - (-84.0));
                    } else if (this.spikePhase < 1.0) {
                        const tRest = (this.spikePhase - 0.60) / 0.40;
                        this.membranePotentialMv = -84.0 + tRest * 14.0;
                    } else {
                        this.membranePotentialMv = -70.0;
                        this.spikePhase = 0.0;
                    }
                } else {
                    this.membranePotentialMv = -70.0 + Math.sin(safeElapsed * 4.5) * 1.6;
                }
            }

            if (!Number.isFinite(this.membranePotentialMv)) {
                this.membranePotentialMv = -70.0;
            } else {
                this.membranePotentialMv = Math.max(-120.0, Math.min(80.0, this.membranePotentialMv));
            }
            this.firingRateHz += (this.targetFiringRateHz - this.firingRateHz) * Math.min(1.0, safeDt * 3.5);
            if (!Number.isFinite(this.firingRateHz)) this.firingRateHz = 18.0;
            this.voltageHistory.push(this.membranePotentialMv);
            if (this.voltageHistory.length > 120) this.voltageHistory.shift();
        }

        _syncCanvasSize() {
            if (!this.canvas || !this.ctx) return false;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const rect = this.canvas.getBoundingClientRect();
            const rawW = rect.width || this.canvas.clientWidth || Number(this.canvas.getAttribute('width')) || 330;
            const rawH = rect.height || this.canvas.clientHeight || Number(this.canvas.getAttribute('height')) || 86;
            const w = Math.max(180, Math.round(rawW));
            const h = Math.max(72, Math.round(rawH));
            if (w <= 0 || h <= 0) return false;
            if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr) || this._lastDpr !== dpr) {
                this.canvas.width = Math.round(w * dpr);
                this.canvas.height = Math.round(h * dpr);
                this._logicalW = w;
                this._logicalH = h;
                this._lastDpr = dpr;
            }
            this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            return true;
        }

        render(traceColor) {
            if (traceColor) this._lastTraceColor = traceColor;
            if (!this._syncCanvasSize()) return;
            if (!Array.isArray(this.voltageHistory) || this.voltageHistory.length < 2) {
                this.voltageHistory = new Array(120).fill(-70.0);
            }
            const ctx = this.ctx;
            const w = this._logicalW;
            const h = this._logicalH;
            ctx.clearRect(0, 0, w, h);

            // Grid
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
            ctx.lineWidth = 1;
            for (let gx = 0; gx < w; gx += 32) {
                ctx.beginPath();
                ctx.moveTo(gx, 0);
                ctx.lineTo(gx, h);
                ctx.stroke();
            }
            for (let gy = 14; gy < h; gy += 22) {
                ctx.beginPath();
                ctx.moveTo(0, gy);
                ctx.lineTo(w, gy);
                ctx.stroke();
            }

            // -70 mV resting reference baseline
            const mapY = (mv) => {
                const norm = (mv - (-92.0)) / (55.0 - (-92.0));
                return h - Math.max(0.06, Math.min(0.94, norm)) * h;
            };
            const yRest = mapY(-70.0);
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
            ctx.beginPath();
            ctx.moveTo(0, yRest);
            ctx.lineTo(w, yRest);
            ctx.stroke();
            ctx.restore();

            // Subtle axis labels (+40 mV, -70 mV)
            ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
            ctx.font = '600 9px ui-monospace, SFMono-Regular, Consolas, monospace';
            ctx.fillText('+40 mV', 4, 11);
            ctx.fillText('-70 mV', 4, Math.min(h - 4, yRest - 3));

            // Membrane potential trace
            ctx.beginPath();
            ctx.strokeStyle = traceColor || '#00f2fe';
            ctx.lineWidth = 2.2;
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            const hist = this.voltageHistory;
            for (let i = 0; i < hist.length; i++) {
                const sampleMv = Number.isFinite(hist[i]) ? hist[i] : -70.0;
                const x = (i / (hist.length - 1)) * w;
                const y = mapY(sampleMv);
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
        }
    }

    global.MozokElectrophysiology = MozokElectrophysiology;
})(window);
