// Sons courts synthétisés (aucun fichier audio)
let ac, on = true;
const tone = (f, t = 0, d = 0.09, v = 0.12, type = 'triangle', to) => { const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, a); if (to) o.frequency.exponentialRampToValueAtTime(to, a + d); g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(v, a + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, a + d); o.connect(g).connect(ac.destination); o.start(a); o.stop(a + d + 0.02); };
const S = {
  tick: (p) => tone(520 * p, 0, 0.05, 0.05), put: (p) => { tone(392 * p, 0, 0.09, 0.11); tone(587 * p, 0.045, 0.12, 0.08); },
  good: (p) => { tone(523 * p, 0, 0.12, 0.1); tone(784 * p, 0.07, 0.2, 0.1); }, bad: () => tone(190, 0, 0.2, 0.12, 'square', 110),
  pour: () => { for (let i = 0; i < 4; i++) tone(260 + i * 70, i * 0.055, 0.09, 0.07, 'sine', 330 + i * 80); }, slide: () => tone(150, 0, 0.14, 0.14, 'triangle', 220),
  win: () => [523, 659, 784, 1047].forEach((f, i) => { tone(f, i * 0.11, 0.35, 0.11); tone(f / 2, i * 0.11, 0.35, 0.05, 'sine'); }), hint: () => { tone(880, 0, 0.12, 0.07, 'sine'); tone(1175, 0.09, 0.22, 0.07, 'sine'); },
};
export const setSound = (v) => { on = v; };
export function play(n, p = 1) { if (!on) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); S[n]?.(p); } catch { /* audio indisponible */ } }

// ---------- bruits des jeux d'action ----------
let nb; const last = {};
const noise = (d, v, f0, f1, t = 0, type = 'lowpass') => { if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(), a = ac.currentTime + t; s.buffer = nb; f.type = type; f.frequency.setValueAtTime(f0, a); f.frequency.exponentialRampToValueAtTime(f1, a + d); g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(0.0001, a + d); s.connect(f).connect(g).connect(ac.destination); s.start(a, Math.random() * 0.5, d); };
Object.assign(S, {
  shot: () => { noise(0.09, 0.13, 5200, 500); tone(300, 0, 0.07, 0.07, 'square', 90); }, gun: () => { noise(0.28, 0.32, 6500, 220); tone(170, 0, 0.16, 0.2, 'square', 45); }, pew: () => tone(880, 0, 0.07, 0.035, 'square', 330),
  boom: () => { noise(0.5, 0.4, 1600, 60); tone(110, 0, 0.4, 0.26, 'sine', 32); }, pop2: () => { noise(0.14, 0.15, 2600, 200); tone(230, 0, 0.12, 0.08, 'square', 70); },
  punch: (p) => { noise(0.09, 0.3, 1900 * p, 160); tone(170 * p, 0, 0.11, 0.26, 'sine', 55); }, whiff: () => noise(0.12, 0.07, 700, 2400, 0, 'bandpass'), block: () => { tone(320, 0, 0.07, 0.12, 'square', 190); noise(0.05, 0.1, 3000, 900); },
  hurt: () => { tone(210, 0, 0.2, 0.16, 'sawtooth', 75); noise(0.12, 0.14, 1100, 200); }, clink: () => tone(1900, 0, 0.05, 0.05, 'triangle', 1300), reload: () => { tone(700, 0, 0.03, 0.08, 'square'); tone(1000, 0.1, 0.03, 0.08, 'square'); }, up: () => { tone(440, 0, 0.1, 0.1); tone(660, 0.08, 0.1, 0.1); tone(880, 0.16, 0.2, 0.1); }, bell: () => { for (const f of [1320, 1980, 2640]) tone(f, 0, 0.9, 0.07, 'sine'); }, lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.3, 0.12)),
});
export function hit(n, p, gap = 45) { const t = performance.now(); if (t - (last[n] || 0) < gap) return; last[n] = t; play(n, p); }
