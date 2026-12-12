'use strict';
/* Synthesized sound for The Clockwork Orchard: every effect and the soft
   music loop are WebAudio oscillators, so the game ships no audio files.
   Audio only starts after the first user gesture, per browser rules. */

const SoundBox = {
  ctx: null,
  muted: false,
  musicTimer: null,
  musicStep: 0,

  ensureContext: function () {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },

  tone: function (freq, dur, type, vol, slideTo, delay) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  },

  noiseBurst: function (dur, vol, filterFreq) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 900;
    const gain = ctx.createGain();
    gain.gain.value = vol || 0.15;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
  },

  playCard: function () { this.tone(520, 0.12, 'triangle', 0.1, 880); this.noiseBurst(0.06, 0.05, 2400); },
  hit: function (big) {
    this.noiseBurst(big ? 0.22 : 0.12, big ? 0.28 : 0.17, big ? 600 : 1000);
    this.tone(big ? 110 : 150, 0.16, 'square', 0.1, 55);
  },
  blocked: function () { this.tone(300, 0.14, 'triangle', 0.12, 210); this.noiseBurst(0.05, 0.06, 3000); },
  hurt: function () { this.tone(220, 0.2, 'sawtooth', 0.09, 110); },
  poisonTick: function () { this.tone(700, 0.18, 'sine', 0.07, 240); },
  buff: function () { this.tone(440, 0.12, 'triangle', 0.1); this.tone(660, 0.16, 'triangle', 0.1, null, 0.09); },
  coin: function () { this.tone(1180, 0.09, 'square', 0.05); this.tone(1560, 0.16, 'square', 0.05, null, 0.07); },
  heal: function () { this.tone(523, 0.16, 'sine', 0.1); this.tone(784, 0.22, 'sine', 0.1, null, 0.1); },
  click: function () { this.tone(700, 0.05, 'triangle', 0.06); },
  victory: function () {
    const notes = [523, 659, 784, 1046, 784, 1046];
    for (let i = 0; i < notes.length; i++) this.tone(notes[i], 0.28, 'triangle', 0.12, null, i * 0.14);
  },
  defeat: function () {
    const notes = [392, 370, 330, 262];
    for (let i = 0; i < notes.length; i++) this.tone(notes[i], 0.4, 'triangle', 0.11, null, i * 0.24);
  },

  startMusic: function () {
    if (this.musicTimer || this.muted) return;
    const scale = [262, 294, 330, 392, 440, 523, 440, 392, 330, 294];
    const self = this;
    this.musicTimer = setInterval(function () {
      if (self.muted) return;
      const note = scale[self.musicStep % scale.length];
      self.tone(note, 0.9, 'sine', 0.028);
      if (self.musicStep % 4 === 0) self.tone(note / 2, 1.6, 'triangle', 0.022);
      self.musicStep += 1;
    }, 620);
  },
  toggleMute: function () {
    this.muted = !this.muted;
    if (!this.muted) this.startMusic();
    return this.muted;
  },
};
