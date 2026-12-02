// audio.js — the garden's small sounds, all synthesised with WebAudio
// oscillators: no audio files, nothing to load. The context opens on the
// first pointer press, as browsers require, and every call is safe before
// and after that.

export const Sound = {
  ctx: null,

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    } catch (err) {
      this.ctx = null;
    }
  },

  tone(freq, dur, type = 'sine', gain = 0.07, delay = 0, slideTo = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  },

  plant() {
    this.tone(280, 0.12, 'triangle', 0.09, 0, 190);
  },

  buy() {
    this.tone(520, 0.07, 'square', 0.04);
    this.tone(780, 0.09, 'square', 0.04, 0.06);
  },

  water() {
    this.tone(900, 0.16, 'sine', 0.05, 0, 320);
    this.tone(1150, 0.14, 'sine', 0.035, 0.05, 420);
  },

  refill() {
    this.tone(420, 0.12, 'sine', 0.05, 0, 760);
    this.tone(420, 0.12, 'sine', 0.05, 0.1, 880);
  },

  harvest() {
    this.tone(523, 0.1, 'triangle', 0.08);
    this.tone(659, 0.1, 'triangle', 0.08, 0.07);
    this.tone(784, 0.16, 'triangle', 0.09, 0.14);
  },

  coin() {
    this.tone(988, 0.07, 'square', 0.045);
    this.tone(1319, 0.14, 'square', 0.045, 0.06);
  },

  flick() {
    this.tone(180, 0.09, 'square', 0.07, 0, 60);
  },

  cover() {
    this.tone(340, 0.1, 'triangle', 0.06, 0, 260);
  },

  chime() {
    this.tone(660, 0.14, 'sine', 0.06);
    this.tone(880, 0.2, 'sine', 0.05, 0.1);
  },

  frost() {
    this.tone(1240, 0.3, 'sine', 0.05, 0, 620);
    this.tone(1560, 0.34, 'sine', 0.04, 0.08, 700);
  },

  win() {
    const notes = [523, 659, 784, 1047, 784, 1047];
    notes.forEach((n, i) => this.tone(n, 0.22, 'triangle', 0.08, i * 0.13));
  },

  lose() {
    const notes = [392, 370, 349, 311];
    notes.forEach((n, i) => this.tone(n, 0.3, 'triangle', 0.07, i * 0.18));
  },
};
