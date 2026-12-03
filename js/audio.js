// Small synthesised sound set (no audio files): taps, a soft click for parts, a warm hum when a bulb lights.
export class Sound {
  constructor() { this.ctx = null; this.on = true; }
  unlock() { if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = 0.5; this.master.connect(this.ctx.destination); }
  tone(f, dur, type = 'sine', vol = 0.15, when = 0, attack = 0.005) {
    if (!this.ctx || !this.on) return; const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  tap() { this.tone(880, 0.06, 'triangle', 0.07); }
  clack() { this.tone(180, 0.08, 'square', 0.05); this.tone(1400, 0.03, 'triangle', 0.04, 0.01); }
  on_() { [660, 990].forEach((f, i) => this.tone(f, 0.5, 'sine', 0.07, i * 0.06, 0.01)); }
  off() { this.tone(330, 0.25, 'sine', 0.05); }
  right() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.6, 'sine', 0.07, i * 0.09, 0.01)); }
  wrong() { this.tone(300, 0.3, 'triangle', 0.06); this.tone(240, 0.35, 'triangle', 0.05, 0.12); }
  win() { [523, 659, 784, 1046].forEach((f, i) => { this.tone(f, 2.2, 'sine', 0.08, i * 0.14, 0.02); this.tone(f * 2, 1.2, 'sine', 0.02, i * 0.14); }); }
}
