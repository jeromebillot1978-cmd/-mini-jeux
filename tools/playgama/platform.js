// Plateforme Playgama : tout passe par le Bridge (sauvegarde, langue, pubs, pause, son). Bridge déjà initialisé par boot.js.
const b = window.bridge, KEY = 'nova_party', A = () => b.advertisement;
let dirty = null, tm = 0, sent = '';
const put = () => { clearTimeout(tm); tm = 0; if (!dirty) return; const s = JSON.stringify(dirty); dirty = null; if (s === sent) return; sent = s; b.storage.set([KEY], [s]).catch(() => { sent = ''; }); };
const once = (ev, start, on, ms) => { let done = false, opened = false; const h = (s) => { if (done) return; if (s === 'opened') opened = true; if (on(s)) { done = true; clearTimeout(t); try { A().off?.(ev, h); } catch { /* ancienne version */ } } }; const t = setTimeout(() => { if (!opened) h('failed'); }, ms); A().on(ev, h); try { start(); } catch { h('failed'); } };
// Bandeau : en bas des menus, des grilles de logique, des pauses et des fins de partie. Jamais pendant l'action.
// La place est réservée dès le chargement (classe « ad »), et rendue si aucune pub n'arrive.
const BAN = { want: false, live: false, on: false, last: -1e9 };
const banOK = () => { try { return !!A().isAdvancedBannersSupported && innerHeight >= 520; } catch { return false; } };
const banSet = (v) => { BAN.on = v; document.body.classList.toggle('ad', v); };
const banner = () => { if (!BAN.live) return; const w = BAN.want && banOK(); if (w && !BAN.on) { const n = performance.now(); if (n - BAN.last < 90000) return; BAN.last = n; banSet(true); try { A().showAdvancedBanners('menu'); } catch { banSet(false); } } else if (!w && BAN.on) { banSet(false); try { A().hideAdvancedBanners(); } catch { /* déjà caché */ } } };
try { A().on('advanced_banners_state_changed', (s) => { if (s === 'failed') banSet(false); else if (s === 'shown' && !BAN.on) { if (BAN.want && banOK()) banSet(true); else A().hideAdvancedBanners(); } }); } catch { /* bandeaux absents */ }
addEventListener('resize', () => { clearTimeout(BAN.t); BAN.t = setTimeout(() => { if (BAN.on && !banOK()) banner(); }, 250); });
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
  banner(v) { BAN.want = v; banner(); }, get ad() { return BAN.on; },
  ready() { document.getElementById('boot')?.remove(); requestAnimationFrame(() => requestAnimationFrame(() => b.platform.sendMessage('game_ready'))); setTimeout(() => { BAN.live = true; banner(); }, 600); },
};
addEventListener('visibilitychange', () => { if (document.hidden) put(); });
