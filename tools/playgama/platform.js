// Plateforme Playgama : tout passe par le Bridge (sauvegarde, langue, pubs, pause, son). Bridge déjà initialisé par boot.js.
const b = window.bridge, KEY = 'nova_party', A = () => b.advertisement;
let dirty = null, tm = 0, sent = '';
const put = () => { clearTimeout(tm); tm = 0; if (!dirty) return; const s = JSON.stringify(dirty); dirty = null; if (s === sent) return; sent = s; b.storage.set([KEY], [s]).catch(() => { sent = ''; }); };
const once = (ev, start, on, ms) => { let done = false, opened = false; const h = (s) => { if (done) return; if (s === 'opened') opened = true; if (on(s)) { done = true; clearTimeout(t); try { A().off?.(ev, h); } catch { /* ancienne version */ } } }; const t = setTimeout(() => { if (!opened) h('failed'); }, ms); A().on(ev, h); try { start(); } catch { h('failed'); } };
export const plat = {
  id: 'playgama', culture: false, touch: ['mobile', 'tablet'].includes(b.device?.type), get canReward() { try { return !!A().isRewardedSupported; } catch { return false; } },
  async load() { try { const [v] = await b.storage.get([KEY]); return v ? (typeof v === 'string' ? JSON.parse(v) : v) : null; } catch { return null; } },
  // regroupe les écritures : une seule toutes les 8 secondes, ou tout de suite en fin de partie
  save(d) { dirty = d; tm ||= setTimeout(put, 8000); }, flush: put,
  msg(n, world, level) { try { b.platform.sendMessage(n, { world: String(world), level: String(level) }); } catch { /* message facultatif */ } },
  inter(done) { try { if (!A().isInterstitialSupported) return done(); } catch { return done(); } once(b.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, () => A().showInterstitial('level_completed'), (s) => (s === 'closed' || s === 'failed' ? (done(), true) : false), 4000); },
  reward(place, ok, no) { let won = false; once(b.EVENT_NAME.REWARDED_STATE_CHANGED, () => A().showRewarded(place), (s) => { if (s === 'rewarded') won = true; if (s === 'closed' || s === 'failed') { if (won) ok(); else no?.(); return true; } return false; }, 9000); },
  onPause(f) { b.platform.on(b.EVENT_NAME.PAUSE_STATE_CHANGED, f); },
  onAudio(f) { b.platform.on(b.EVENT_NAME.AUDIO_STATE_CHANGED, f); f(b.platform.isAudioEnabled !== false); },
  ready() { document.getElementById('boot')?.remove(); requestAnimationFrame(() => requestAnimationFrame(() => b.platform.sendMessage('game_ready'))); },
};
addEventListener('visibilitychange', () => { if (document.hidden) put(); });
