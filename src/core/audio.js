/**
 * Procedural Web Audio synthesizer for tactile sci-fi SFX and optional hull hum.
 * Generates all sound effects in real time with zero external audio assets.
 */

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientEnabled = false;
    this.ambientNodes = null;
    this.masterGain = null;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.45;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.45, this.ctx.currentTime, 0.04);
    }
    if (this.muted && this.ambientNodes) {
      this.stopAmbient();
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  toggleAmbient() {
    if (this.ambientEnabled) {
      this.stopAmbient();
      return false;
    }
    this.startAmbient();
    return this.ambientEnabled;
  }

  startAmbient() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || this.ambientNodes) return;

    const now = ctx.currentTime;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.001, now);
    bus.gain.exponentialRampToValueAtTime(0.11, now + 1.2);
    bus.connect(this.masterGain);

    const oscA = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscA.frequency.value = 54;

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.value = 81.2;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 145;
    filter.Q.value = 1.4;

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(bus);

    oscA.start(now);
    oscB.start(now);

    this.ambientNodes = { bus, oscA, oscB };
    this.ambientEnabled = true;
  }

  stopAmbient() {
    if (!this.ambientNodes || !this.ctx) {
      this.ambientEnabled = false;
      this.ambientNodes = null;
      return;
    }
    const { bus, oscA, oscB } = this.ambientNodes;
    const now = this.ctx.currentTime;
    try {
      bus.gain.setTargetAtTime(0.0001, now, 0.12);
      oscA.stop(now + 0.35);
      oscB.stop(now + 0.35);
    } catch {
      // Ignore already stopped oscillators
    }
    this.ambientNodes = null;
    this.ambientEnabled = false;
  }

  playTone(freq, duration = 0.08, type = 'sine', volume = 0.18, delay = 0) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  playClick() {
    this.playTone(620, 0.035, 'triangle', 0.14);
  }

  playKey(digitIdx = 0) {
    const scale = [523, 587, 659, 698, 784, 880, 932, 987, 1046, 440];
    this.playTone(scale[Math.abs(digitIdx) % scale.length], 0.06, 'sine', 0.15);
  }

  playSuccess() {
    this.playTone(523.25, 0.14, 'triangle', 0.2, 0);
    this.playTone(659.25, 0.16, 'triangle', 0.2, 0.09);
    this.playTone(783.99, 0.28, 'sine', 0.22, 0.18);
  }

  playError() {
    this.playTone(170, 0.14, 'sawtooth', 0.18, 0);
    this.playTone(138, 0.18, 'sawtooth', 0.18, 0.11);
  }

  playPing() {
    this.playTone(880, 0.1, 'sine', 0.18, 0);
    this.playTone(1318, 0.16, 'sine', 0.16, 0.11);
  }

  playAlarm() {
    this.playTone(440, 0.18, 'square', 0.14, 0);
    this.playTone(349, 0.18, 'square', 0.14, 0.2);
  }

  playLaunch() {
    this.playTone(110, 0.5, 'sawtooth', 0.22, 0);
    this.playTone(220, 0.45, 'triangle', 0.18, 0.1);
    this.playTone(523.25, 0.45, 'sine', 0.22, 0.22);
    this.playTone(783.99, 0.65, 'sine', 0.24, 0.34);
  }
}

export const audio = new AudioEngine();
