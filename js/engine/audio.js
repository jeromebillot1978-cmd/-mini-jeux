// Sons synthétisés (WebAudio) + musique d'ambiance générative. Aucun fichier à charger.
export class Audio {
  constructor() { this.ctx = null; this.music = true; this.sfxOn = true; this.musicGain = null; this.step = 0; this.mood = 0; }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.8;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp).connect(c.destination);
    this.sfxGain = c.createGain(); this.sfxGain.gain.value = 0.55; this.sfxGain.connect(this.master);
    this.musicGain = c.createGain(); this.musicGain.gain.value = this.music ? 0.22 : 0; this.musicGain.connect(this.master);
    // réverbération courte pour donner de l'espace
    const conv = c.createConvolver(), len = c.sampleRate * 1.6, buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
    conv.buffer = buf; this.verb = c.createGain(); this.verb.gain.value = 0.25; this.verb.connect(conv).connect(this.master);
    this.nextNote = c.currentTime + 0.1;
    this._tick = setInterval(() => this.schedule(), 60);
  }
  setMusic(on) { this.music = on; if (this.musicGain) this.musicGain.gain.setTargetAtTime(on ? 0.22 : 0, this.ctx.currentTime, 0.3); }
  setSfx(on) { this.sfxOn = on; }
  setMood(m) { this.mood = m; } // 0 menu, 1 jeu, 2 tension

  tone(freq, dur, { type = 'sine', vol = 0.3, slide = 0, attack = 0.005, at = 0, dest, verb = 0.2 } = {}) {
    const c = this.ctx; if (!c || !Number.isFinite(freq)) return;
    const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest || this.sfxGain);
    if (verb && this.verb) { const v = c.createGain(); v.gain.value = verb; g.connect(v).connect(this.verb); }
    o.start(t); o.stop(t + dur + 0.05);
  }
  noise(dur, { vol = 0.3, freq = 1200, q = 1, type = 'bandpass', at = 0, slide = 0 } = {}) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + at, n = c.sampleRate * dur, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = b;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (slide) f.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.sfxGain); s.start(t);
  }
  play(name, p = 0) {
    if (!this.ctx || !this.sfxOn) return;
    if (!Number.isFinite(p)) p = 0;
    const T = this.tone.bind(this), N = this.noise.bind(this);
    switch (name) {
      case 'click': T(880, 0.06, { type: 'triangle', vol: 0.18 }); break;
      case 'hover': T(1320, 0.03, { type: 'sine', vol: 0.06 }); break;
      case 'coin': { const b = 988 * 2 ** (Math.min(p, 12) / 12); T(b, 0.08, { type: 'square', vol: 0.09 }); T(b * 1.5, 0.22, { type: 'square', vol: 0.09, at: 0.06 }); break; }
      case 'gem': T(1568, 0.3, { type: 'sine', vol: 0.2 }); T(2093, 0.4, { type: 'sine', vol: 0.15, at: 0.05 }); T(2637, 0.5, { type: 'triangle', vol: 0.1, at: 0.1 }); break;
      case 'jump': T(320, 0.18, { type: 'square', vol: 0.08, slide: 2.4, verb: 0 }); break;
      case 'land': N(0.08, { vol: 0.15, freq: 300, type: 'lowpass' }); break;
      case 'hit': T(160, 0.3, { type: 'sawtooth', vol: 0.22, slide: 0.4 }); N(0.25, { vol: 0.3, freq: 900, slide: 0.3 }); break;
      case 'boom': T(90, 0.6, { type: 'sine', vol: 0.5, slide: 0.3 }); N(0.5, { vol: 0.4, freq: 600, type: 'lowpass', slide: 0.2 }); break;
      case 'pop': T(600 + p * 40, 0.12, { type: 'sine', vol: 0.25, slide: 1.8 }); N(0.05, { vol: 0.12, freq: 3000 }); break;
      case 'zap': T(1200, 0.15, { type: 'sawtooth', vol: 0.08, slide: 0.25 }); break;
      case 'good': [0, 4, 7].forEach((s, i) => T(660 * 2 ** (s / 12), 0.18, { type: 'triangle', vol: 0.14, at: i * 0.05 })); break;
      case 'bad': T(220, 0.25, { type: 'square', vol: 0.1, slide: 0.7 }); T(207, 0.3, { type: 'square', vol: 0.1, at: 0.1, slide: 0.7 }); break;
      case 'tick': T(1000, 0.04, { type: 'square', vol: 0.06, verb: 0 }); break;
      case 'go': T(523, 0.12, { type: 'square', vol: 0.12 }); T(1046, 0.35, { type: 'square', vol: 0.12, at: 0.1 }); break;
      case 'count': T(523, 0.12, { type: 'square', vol: 0.1 }); break;
      case 'combo': T(440 * 2 ** (Math.min(p, 16) / 12), 0.14, { type: 'triangle', vol: 0.15 }); T(880 * 2 ** (Math.min(p, 16) / 12), 0.2, { type: 'sine', vol: 0.1, at: 0.04 }); break;
      case 'pad': T([262, 330, 392, 523, 659, 784][p % 6], 0.4, { type: 'triangle', vol: 0.22 }); break;
      case 'whoosh': N(0.35, { vol: 0.18, freq: 400, slide: 6, q: 2 }); break;
      case 'win': [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => T(523 * 2 ** (s / 12), 0.35, { type: 'triangle', vol: 0.13, at: i * 0.08 })); break;
      case 'lose': [0, -3, -6, -12].forEach((s, i) => T(392 * 2 ** (s / 12), 0.35, { type: 'square', vol: 0.08, at: i * 0.15 })); break;
      case 'star': T(1318 * 2 ** (p * 4 / 12), 0.5, { type: 'sine', vol: 0.2 }); T(2637 * 2 ** (p * 4 / 12), 0.4, { type: 'sine', vol: 0.06, at: 0.02 }); break;
      case 'shoot': T(900, 0.12, { type: 'square', vol: 0.07, slide: 0.3, verb: 0 }); N(0.06, { vol: 0.08, freq: 2500 }); break;
      case 'laser': T(2400, 0.25, { type: 'sawtooth', vol: 0.05, slide: 0.5 }); break;
      case 'mine': N(0.06, { vol: 0.18, freq: 2500 + p * 300, q: 6 }); T(1800 + p * 100, 0.05, { type: 'square', vol: 0.04 }); break;
      case 'power': T(220, 0.6, { type: 'sawtooth', vol: 0.12, slide: 4 }); break;
    }
  }
  // Musique : basse + accords + arpège en boucle, rythme selon l'humeur.
  schedule() {
    const c = this.ctx; if (!c || !this.music) { if (c) this.nextNote = c.currentTime + 0.1; return; }
    const bpm = this.mood === 0 ? 100 : this.mood === 1 ? 128 : 140, sp = 60 / bpm / 2;
    const prog = [[57, 60, 64], [57, 60, 64], [53, 57, 60], [52, 56, 59]]; // Am Am F E — synthwave sombre
    while (this.nextNote < c.currentTime + 0.25) {
      const s = this.step, bar = Math.floor(s / 8) % 4, ch = prog[bar], t = this.nextNote - c.currentTime;
      const m = (n) => 440 * 2 ** ((n - 69) / 12);
      if (s % 8 === 0) ch.forEach((n) => this.tone(m(n), sp * 7.5, { type: 'triangle', vol: 0.05, attack: 0.25, at: t, dest: this.musicGain, verb: 0.5 }));
      this.tone(m(ch[0] - 24), sp * 0.8, { type: 'sine', vol: 0.2, at: t, dest: this.musicGain, verb: 0 });
      this.tone(m(ch[0] - 12), sp * 0.6, { type: 'sawtooth', vol: 0.025, at: t, dest: this.musicGain, verb: 0 });
      if (this.mood > 0 || s % 2 === 1) { const n = ch[[0, 1, 2, 1, 2, 0, 2, 1][s % 8]] + 12 + (s % 16 > 11 ? 12 : 0); this.tone(m(n), sp * 0.9, { type: 'square', vol: 0.025, at: t, dest: this.musicGain, verb: 0.4 }); }
      if (this.mood > 0) {
        if (s % 2 === 0) this.tone(150, 0.18, { type: 'sine', vol: 0.32, slide: 0.3, at: t, dest: this.musicGain, verb: 0 });
        if (s % 2 === 1) this.noise(0.06, { vol: 0.045, freq: 8000, type: 'highpass', at: t });
        if (s % 8 === 4) this.noise(0.18, { vol: 0.09, freq: 1800, q: 0.7, at: t });
      }
      this.step++; this.nextNote += sp;
    }
  }
}
