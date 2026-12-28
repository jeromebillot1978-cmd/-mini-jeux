// Plateforme : ce fichier sert au site web. La version Playgama le remplace par tools/playgama/platform.js.
const KEY = 'nova-logique-1';
export const plat = {
  id: 'web', culture: true, canReward: false,
  touch: !matchMedia('(hover:hover) and (pointer:fine)').matches,
  async load() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } },
  save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* stockage bloqué : la partie continue sans sauvegarde */ } },
  flush() {}, msg() {}, inter(done) { done(); }, reward(place, ok, no) { no?.(); }, onPause() {}, onAudio() {}, ready() {}, banner() {}, ad: false,
};
