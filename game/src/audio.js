// Tiny synthesized sound effects for the Timberfall Yard sandbox.
// One clear job: short WebAudio blips for clicks, thuds and snaps. No audio
// files, no network — everything is an oscillator started on a player gesture.

export class SoundBank {
  constructor() {
    this.ctx = null;
  }

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  blip(freq, duration, type = 'sine', gain = 0.08) {
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  click() {
    this.blip(660, 0.06, 'triangle', 0.05);
  }

  thud(strength) {
    const clamped = Math.min(1, strength / 14);
    if (clamped < 0.25) return;
    this.blip(90 + clamped * 60, 0.12, 'sine', 0.05 + clamped * 0.09);
  }

  snap() {
    this.blip(190, 0.09, 'square', 0.06);
    this.blip(120, 0.14, 'sawtooth', 0.04);
  }

  win() {
    this.blip(523, 0.14, 'triangle', 0.07);
    setTimeout(() => this.blip(659, 0.14, 'triangle', 0.07), 120);
    setTimeout(() => this.blip(784, 0.22, 'triangle', 0.08), 240);
  }
}
