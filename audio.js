// audio.js — Procedural Web Audio API Crystalline Synth for Foldlight
// Zero external audio assets required; runs 100% offline in any modern browser.

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = localStorage.getItem('foldlight_sound') !== 'off';
    // Pentatonic harmonic scale frequencies (C major / A minor crystalline palette)
    this.scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    localStorage.setItem('foldlight_sound', this.enabled ? 'on' : 'off');
    if (this.enabled) {
      this.init();
      this.playTone(523.25, 0.12, 'sine', 0.14);
      setTimeout(() => this.playTone(659.25, 0.16, 'triangle', 0.14), 55);
    }
    return this.enabled;
  }

  playTone(freq, duration = 0.25, type = 'sine', volume = 0.15, delay = 0, slideTo = null) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playHover() {
    this.playTone(680, 0.045, 'sine', 0.035, 0, 760);
  }

  playFold() {
    // Soft paper-glass whoosh + warm marimba tap
    this.playTone(190, 0.18, 'triangle', 0.12, 0, 310);
    this.playTone(392.00, 0.14, 'sine', 0.08, 0.04);
  }

  playInvalid() {
    this.playTone(180, 0.14, 'sawtooth', 0.07, 0, 130);
  }

  playFusion(count = 1) {
    const baseIdx = Math.min(3 + count, this.scale.length - 3);
    this.playTone(this.scale[baseIdx], 0.28, 'triangle', 0.15, 0);
    this.playTone(this.scale[baseIdx + 2], 0.34, 'sine', 0.13, 0.055);
  }

  playLaser() {
    this.playTone(440, 0.24, 'sawtooth', 0.07, 0, 880);
    this.playTone(880, 0.32, 'sine', 0.12, 0.03, 1320);
  }

  playSealShatter(combo = 1) {
    const offset = Math.min((combo - 1) * 2, 5);
    const notes = [this.scale[4 + offset] || 659.25, this.scale[6 + offset] || 783.99, this.scale[8 + offset] || 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.38, 'triangle', 0.16, idx * 0.055);
      this.playTone(n * 2, 0.22, 'sine', 0.06, idx * 0.055 + 0.02);
    });
  }

  playNova() {
    const chord = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50];
    chord.forEach((freq, i) => {
      this.playTone(freq, 0.65, 'triangle', 0.12, i * 0.04);
      this.playTone(freq * 1.5, 0.45, 'sine', 0.05, i * 0.04 + 0.03);
    });
  }

  playStageClear() {
    const fanfare = [392.00, 523.25, 659.25, 783.99, 1046.50];
    fanfare.forEach((f, i) => {
      this.playTone(f, 0.42, 'triangle', 0.15, i * 0.075);
    });
  }

  playGameOver() {
    const notes = [392.00, 349.23, 329.63, 261.63];
    notes.forEach((f, i) => {
      this.playTone(f, 0.36, 'sine', 0.13, i * 0.11);
    });
  }
}

window.soundEngine = new SoundEngine();
