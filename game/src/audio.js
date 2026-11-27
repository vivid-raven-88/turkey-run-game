// Tiny WebAudio sound effects for Turkey Trot. No audio files: every sound
// is an oscillator blip built at run time, so the game stays offline and
// self-contained. The context is created on the first key or pointer press
// (browsers block audio before a gesture), and every call is guarded so a
// headless run without audio never throws.
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // Call from a user gesture: unlock the audio context.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch (_err) {
      this.ctx = null;
    }
  }

  // One short tone: frequency slide from `from` to `to` over `seconds`.
  blip(from, to, seconds, type, volume) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(from, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + seconds);
      gain.gain.setValueAtTime(volume || 0.12, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + seconds + 0.02);
    } catch (_err) {
      // Sound is garnish: never let it break the game.
    }
  }

  // Corn picked up: a bright rising chirp.
  pickup() {
    this.blip(660, 990, 0.12, 'sine', 0.12);
  }

  // Dash: a quick airy whoosh downwards.
  dash() {
    this.blip(320, 140, 0.16, 'triangle', 0.1);
  }

  // Farmer spots the turkey: two sharp alarm notes.
  spotted() {
    this.blip(520, 520, 0.09, 'square', 0.07);
    setTimeout(() => this.blip(520, 520, 0.09, 'square', 0.07), 110);
  }

  // Turkey takes a hit: a low thud.
  hit() {
    this.blip(180, 60, 0.25, 'sawtooth', 0.14);
  }

  // Escaped: a little four-note fanfare.
  win() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => setTimeout(() => this.blip(n, n, 0.18, 'triangle', 0.12), i * 130));
  }

  // Caught: a short falling phrase.
  lose() {
    const notes = [392, 330, 262, 196];
    notes.forEach((n, i) => setTimeout(() => this.blip(n, n * 0.9, 0.2, 'sawtooth', 0.1), i * 150));
  }
}
