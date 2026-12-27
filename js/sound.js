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
