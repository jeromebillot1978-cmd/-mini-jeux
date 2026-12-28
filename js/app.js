// NOVA PARTY — accueil, niveaux, partie, défi du jour, sauvegarde.
import { LEVELS } from '../data/levels.js';
import { GAMES, byId } from './games/index.js';
import { Stage, UI, load3 } from './board.js';
import { icon } from './icons.js';
import { play, setSound, silence, music, soundState } from './sound.js';
import { plat } from './platform.js';
import * as M from './meta.js';
import { ACTION, actionById } from './action/index.js';
import { SIM } from './sim/index.js';
import { HITS } from './hits/index.js';
import { Action } from './action/engine.js';
import { CULTURE, cultureById, startCulture, stopCulture } from './culture/index.js';

const $ = (s) => document.querySelector(s), N = 60;
// ---------- sauvegarde ----------
const blank = () => ({ g: {}, cur: {}, hints: 10, wins: 0, day: { last: -1, streak: 0, done: {} }, sound: true, seen: {}, act: {}, cul: {}, qs: [], sim: {}, m: M.fresh() });
const D = Object.assign(blank(), await plat.load()); D.m = Object.assign(M.fresh(), D.m); M.dress(D.m);
const save = () => plat.save(D);
setSound(D.sound);
const lv = (id) => D.g[id] || (D.g[id] = {});
const count = (id) => Object.keys(D.g[id] || {}).length;
const nextOf = (id) => { for (let i = 1; i <= N; i++) if (!D.g[id]?.[i]) return i; return N; };
const isOpen = (id, n) => n <= count(id) + 3 || !!D.g[id]?.[n]; // trois niveaux d'avance pour ne jamais rester bloqué
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const stars = (n) => `<span class="stars" role="img" aria-label="${n} étoile${n > 1 ? 's' : ''} sur 3">${[1, 2, 3].map((k) => `<i class="${k <= n ? 'on' : ''}">${icon('star')}</i>`).join('')}</span>`;

// ---------- défi du jour : 3 grilles, les mêmes pour tout le monde ----------
const today = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) - 20454; };
const daily = (d) => { const p = ((d % 160) + 160) % 160; return [0, 4, 8].map((o) => [GAMES[(p * 5 + o) % 12], N + Math.floor(p / 4)]); };
const dayDone = (d) => D.day.done[d] || [];
const streak = () => (D.day.last >= today() - 1 ? D.day.streak : 0);

// ---------- moteur de partie ----------
let P = null, held = false, shop = null; // partie en cours ; mise en pause par la plateforme ; aperçu de la boutique
const coin = `<i class="co">${icon('coin')}</i>`, adBtn = (t, k, stay) => `<button class="adb" data-k="${k}"${stay ? ' data-stay="1"' : ''}>${icon('video')}<span>${t}</span></button>`;
// ne garde que les consignes de l'appareil utilisé
const rulesOf = (g) => g.rules.map((s) => { const i = s.search(/(Téléphone|Ordinateur|Phone|Computer) ?:/); if (i < 0) return s; const k = s.slice(i).split(/(?=(?:Téléphone|Ordinateur|Phone|Computer) ?:)/).find((p) => /^(Téléphone|Phone)/.test(p) === plat.touch); return (s.slice(0, i) + (k ? k.replace(/^[^:]+: ?/, '').replace(/^./, (c) => c.toUpperCase()) : '')).trim(); }).filter(Boolean);
const ad = (fn) => { if (D.m.runs < 2) fn(); else plat.inter(fn); }; // pub entre deux parties, jamais pendant les deux premières
// récompense de fin de partie : renvoie les lignes à afficher (niveau gagné, missions remplies)
function reward(c, game, ev) { const m = D.m, d = today(), out = []; m.runs++; for (const [k, n, g] of [['run', 1, game], ['coin', c], ...ev]) for (const t of M.note(m, d, k, n, g)) out.push(`Mission : ${t} ${coin}+60`); const up = M.gain(m, c, Math.round(c * 0.8) + 10); if (up) { D.hints += up; out.push(`Niveau ${m.l} ! ${coin}+${50 * up}, +${up} indice${up > 1 ? 's' : ''}`); setTimeout(() => play('level'), 900); } return out; }
const pay = (c, more) => `<div class="pay"><b>${coin}<span id="pay-n">+${c}</span></b>${plat.canReward ? adBtn('Doubler avec une pub', 9, true) : ''}</div>${more.map((x) => `<p class="got">${x}</p>`).join('')}`;
const twice = (b, c) => { b.disabled = true; plat.reward('double_coins', () => { D.m.c += c; save(); plat.flush(); const e = $('#pay-n'); if (e) e.textContent = `+${c * 2}`; b.remove(); play('cash'); }, () => { b.querySelector('span').textContent = 'Pub indisponible'; }); };
const stageUp = (n) => { D.m.st = n + 1; const r = M.note(D.m, today(), 'stage'); return [n % 10 === 9 ? 'Chapitre terminé !' : '', ...r.map((t) => `Mission : ${t}`)].filter(Boolean).join(' '); };
const cv = $('#board');
const stage = new Stage(cv, { begin() { P.before = JSON.stringify(P.S); }, end() { commit(); } });
function commit() {
  if (!P) return; const now = JSON.stringify(P.S), moved = P.before !== undefined && now !== P.before;
  if (P.before !== undefined && now !== P.before) { P.hist.push(P.before); if (P.hist.length > 400) P.hist.shift(); }
  P.before = undefined; bar(); store(); if (moved) { if (P.guide) P.guide--; guide(); } if (!P.ui.won && P.g.done(P.L, P.S)) win();
}
function store() { if (P.ui.won) return; D.cur[P.key] = { g: P.g.id, n: P.idx, S: P.S, t: Math.round(P.t), a: P.aid, d: P.dayN }; save(); }
let sayT; const say = (t) => { const e = $('#say'); e.textContent = t; e.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => e.classList.remove('on'), 3200); };

function open(g, idx, day, tour) {
  const L = LEVELS[g.id][idx], dayN = day === undefined ? undefined : today(), key = tour ? 'tour' : day === undefined ? g.id : `jour${day + 1}`, old = D.cur[key];
  const ui = new UI({ redraw: () => stage.draw(), snd: play, say, miss: (t) => { P.aid++; play('bad'); say(t); } });
  P = { g, idx, L, key, day, tour, dayN, ui, S: g.start(L), t: 0, aid: 0, hist: [] };
  if (old && old.n === idx && old.d === dayN && (!tour || old.g === g.id)) { P.S = old.S; P.t = old.t; P.aid = old.a; }
  ui.tool = g.tools?.[0][0] || null;
  $('#play').style.setProperty('--c', g.color); $('#p-name').textContent = g.name; $('#p-lv').textContent = tour ? `Le Tour, étape ${tour.n + 1}` : day === undefined ? `Niveau ${idx + 1}` : `Défi du jour, grille ${day + 1} sur 3`;
  $('#p-rules').innerHTML = rulesOf(g).map((r) => `<li>${r}</li>`).join('');
  $('#tools').innerHTML = (g.tools || []).map(([k, t]) => `<button data-tool="${k}">${t}</button>`).join(''); $('#tools').hidden = !g.tools;
  $('#say').classList.remove('on'); $('#win').hidden = true; show('play'); stage.open(g, L, P.S, ui); bar();
  plat.msg('level_started', g.id, idx + 1); if (count(g.id) < 2 && day === undefined && idx < 3) P.guide = 4; if (!D.seen[g.id]) rules(true); else guide();
}
// premiers niveaux : on montre la prochaine case à jouer au lieu d'un long texte
function guide() { if (!P) return; if (!P.guide || P.ui.won) { P.ui.guide = null; P.ui.touch(); return; } const m = [], u = { tmp: {}, tool: P.ui.tool, pop() {}, mark: (...a) => m.push(a), say() {}, snd() {}, miss() {} }; try { P.g.hint(P.L, JSON.parse(JSON.stringify(P.S)), u); } catch { return; } P.ui.guide = m; P.ui.touch(); if (P.guide === 4) say(M.GUIDE[P.g.id]); }
function bar() {
  if (!P) return; $('#b-undo').disabled = !P.hist.length || !!P.ui.won; $('#b-redo').disabled = !!P.ui.won; $('#b-hint').disabled = !!P.ui.won; $('#h-n').textContent = D.hints; $('#p-info').textContent = P.g.info?.(P.L, P.S) || ''; $('#p-time').textContent = mmss(P.t);
  document.querySelectorAll('#tools button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tool === P.ui.tool));
}
function undo() { if (!P?.hist.length || P.ui.won) return; P.S = JSON.parse(P.hist.pop()); P.ui.tmp = { s: P.g.id === 'sudoku' ? P.ui.tmp.s : undefined }; stage.S = P.S; play('tick', 0.8); P.ui.touch(); bar(); store(); }
function restart() { if (!P || P.ui.won) return; P.hist.push(JSON.stringify(P.S)); P.S = P.g.start(P.L); P.ui.tmp = {}; stage.S = P.S; play('slide'); P.ui.touch(); bar(); store(); say('Grille remise à zéro. Annuler la rétablit.'); }
function hint() {
  if (!P || P.ui.won) return; if (D.hints < 1) { play('bad'); if (plat.canReward) { panel('<h2>Plus d\'indices</h2><p>Tu en gagnes un tous les deux niveaux réussis.</p>' + adBtn('Regarder une pub : +3 indices', 1) + '<button class="lnk" data-k="0">Continuer sans indice</button>', (k) => { if (k) plat.reward('hints', () => { D.hints += 3; save(); bar(); play('up'); }, () => say('Pub indisponible pour le moment.')); }); } else say('Plus d\'indices. Tu en gagnes un tous les deux niveaux réussis, et trois avec le défi du jour complet.'); return; }
  P.before = JSON.stringify(P.S); const m = P.g.hint(P.L, P.S, P.ui); if (!m) { P.before = undefined; return; }
  D.hints--; P.aid++; play('hint'); say(m); commit();
}
function win() {
  const p = P; p.guide = 0; p.ui.guide = null; p.ui.won = p.ui.now; stage.draw(); play('win'); bar(); $('#say').classList.remove('on'); delete D.cur[p.key]; D.wins++;
  const s = p.aid === 0 ? 3 : p.aid <= 2 ? 2 : 1, t = Math.round(p.t); let gain = 0, first = false, note = ''; plat.msg('level_completed', p.g.id, p.idx + 1);
  if (p.tour) note = stageUp(p.tour.n); else if (p.day === undefined) { const g = lv(p.g.id), o = g[p.idx + 1]; first = !o; g[p.idx + 1] = [Math.max(s, o?.[0] || 0), Math.min(t, o?.[1] || 1e9)]; if (first && count(p.g.id) % 2 === 0) gain = 1; note = o && t < o[1] ? 'Nouveau meilleur temps' : ''; }
  else { const d = p.dayN, a = dayDone(d).slice(); a[p.day] = s; const was = dayDone(d).filter(Boolean).length; D.day.done = { [d]: a }; if (D.day.last !== d) { D.day.streak = D.day.last === d - 1 ? D.day.streak + 1 : 1; D.day.last = d; } if (was < 3 && a.filter(Boolean).length === 3) gain = 3; note = `Série : ${D.day.streak} jour${D.day.streak > 1 ? 's' : ''}`; }
  const got = p.tour ? M.stagePay(p.tour.n) : p.day !== undefined ? 40 : first ? 15 + s * 5 : 5, more = reward(got, p.g.id, [['logic'], ...(p.aid ? [] : [['clean']])]); D.hints += gain; save(); plat.flush();
  setTimeout(() => { if (P !== p) return; const last = p.day === undefined && !p.tour && p.idx >= N - 1; const nx = p.day === undefined ? null : [0, 1, 2].find((i) => !dayDone(today())[i]);
    $('#w-stars').innerHTML = stars(s); $('#w-t').textContent = p.tour ? `Étape ${p.tour.n + 1} réussie` : p.day === undefined ? `Niveau ${p.idx + 1} résolu` : 'Grille du jour résolue';
    $('#w-d').innerHTML = [p.g.reward?.(p.L, p.S), `Temps : ${mmss(t)}`, note, s < 3 ? `${p.aid} aide${p.aid > 1 ? 's' : ''} ou erreur${p.aid > 1 ? 's' : ''}` : 'Sans aide ni erreur', gain ? `+${gain} indice${gain > 1 ? 's' : ''}` : '', `${coin}+${got}`, ...more].filter(Boolean).map((x) => `<li>${x}</li>`).join('');
    const b = $('#w-next'); if (p.tour) { b.textContent = 'Étape suivante'; b.onclick = () => ad(() => go('etape')); } else if (p.day === undefined) { b.textContent = last ? 'Voir les niveaux' : 'Niveau suivant'; b.onclick = () => ad(() => go(last ? p.g.id : `${p.g.id}/${p.idx + 2}`)); } else { b.textContent = nx === undefined ? 'Retour à l\'accueil' : 'Grille suivante'; b.onclick = () => ad(() => go(nx === undefined ? '' : `jour/${nx + 1}`)); }
    $('#w-list').textContent = p.tour ? 'Retour à l\'accueil' : 'Retour aux niveaux'; $('#w-list').hidden = p.day !== undefined; $('#win').hidden = false; b.focus({ preventScroll: true }); }, 1250);
}
let lastT = performance.now();
setInterval(() => { const n = performance.now(), dt = Math.min(1.5, (n - lastT) / 1000); lastT = n; if (P && !P.ui.won && !document.hidden && !held && !$('#rules').open && !dlg.open) { P.t += dt; $('#p-time').textContent = mmss(P.t); } }, 500);
addEventListener('pagehide', () => { if (P) store(); arena.g?.save?.(); plat.flush(); });

// ---------- règles ----------
function rules(first) { const g = P.g; $('#r-name').textContent = g.name; $('#r-list').innerHTML = rulesOf(g).map((r) => `<li>${r}</li>`).join(''); $('#r-ok').textContent = first ? 'Commencer' : 'Reprendre'; $('#rules').style.setProperty('--c', g.color); D.seen[g.id] = 1; save(); openD($('#rules')); }

// ---------- jeux d'action ----------
for (const g of [...SIM, ...HITS]) actionById[g.id] = g;
const dlg = $('#a-dlg'), shade = $('#shade');
// bandeau de pub : partout sauf pendant l'action ; les fenêtres s'ouvrent alors au-dessus de lui, sans le recouvrir
const ads = () => plat.banner($('#arcade').hidden || !dlg.querySelector('.picks'));
const openD = (d) => { if (plat.ad) { shade.hidden = false; d.show(); } else d.showModal(); };
for (const d of [dlg, $('#rules')]) d.addEventListener('close', () => { if (!dlg.open && !$('#rules').open) { shade.hidden = true; if (!$('#arcade').hidden) plat.banner(false); } });
 dlg.addEventListener('cancel', (e) => e.preventDefault());
const arena = new Action($('#arena'), {
  hud(h, score) { const T = arena.tour, l = h.l || '', r = h.r || '', n = Math.round(score).toLocaleString('fr-FR') + (T ? ` / ${T.goal.toLocaleString('fr-FR')}` : ''); if (T && !arena.over && score >= T.goal) { arena.fx.a.length = 0; arena.say('Objectif atteint !', '', 1.4); arena.end(true, 1); } if ($('#a-l').textContent !== l) $('#a-l').textContent = l; if ($('#a-r').textContent !== r) $('#a-r').textContent = r; if ($('#a-s').textContent !== n) $('#a-s').textContent = n; const f = arena.g?.p?.en >= 100; $('#pads').classList.toggle('full', !!f); },
  pause: () => pauseA(),
  choose(t, sub, o) { arena.paused = true; arena.free(); panel(`<h2>${t}</h2><p>${sub}</p><div class="picks">${o.map((x, i) => `<button data-k="${i}"><b>${x.t}</b><span>${x.d}</span><small>${x.n}</small></button>`).join('')}</div>`, (i) => { o[i].fn(); arena.paused = false; }); },
  load: (k) => (D.sim[k] ? JSON.parse(JSON.stringify(D.sim[k])) : null), store: (k, v) => { D.sim[k] = v; save(); },
  record(m, score) { if (arena.tour) return; const g = arena.d, r = actOf(g); if (score <= r.b) return; r.b = score; r.u = m; r.s = g.stars.filter((x) => m >= x).length; save(); },
  reach(l) { if (arena.tour) return; const g = arena.d, r = actOf(g); r.l = Math.min(g.levels, Math.max(r.l || 1, l + 1)); r.u = Math.max(r.u || 0, l); r.s = g.stars.filter((x) => r.u >= x).length; save(); },
  end(win, l, score) { if (arena.tour) return stageEnd(win, score); const g = arena.d, r = actOf(g), rec = score > r.b; if (!g.levels) r.u = Math.max(r.u || 0, l); r.b = Math.max(r.b, score); r.s = g.stars.filter((x) => (r.u || 0) >= x).length; arena.paused = true; const got = Math.min(80, 8 + Math.round(arena.t / 5)) + (rec && score ? 15 : 0), more = reward(got, g.id, [['act'], ...(rec && score ? [['rec']] : [])]); save(); plat.flush(); plat.msg(win ? 'level_completed' : 'level_failed', g.id, l); const nx = g.stars.find((x) => (r.u || 0) < x);
    panel(`<div class="big">${stars(r.s)}</div><h2>${win ? 'Victoire !' : 'Partie terminée'}</h2><p class="pts">${score.toLocaleString('fr-FR')}</p><p>${rec && score ? 'Nouveau record !' : `Record : ${r.b.toLocaleString('fr-FR')}`}<br>${g.unit} ${l}${nx ? `. Prochaine étoile : ${g.unit.toLowerCase()} ${nx}` : ''}</p>${pay(got, more)}<button class="btn" data-k="0">${g.levels && !win && l > 1 ? `Reprendre : ${g.unit.toLowerCase()} ${l}` : 'Rejouer'}</button><button class="lnk" data-k="1">Retour à l'accueil</button>`, (i, b) => (i === 9 ? twice(b, got) : ad(() => (i ? go('') : begin(g, g.levels && !win ? l : 1))))); },
});
const startA = async (g, k) => { if (g.load && !g.create) { panel('<h2>Chargement…</h2><p>Préparation du décor 3D</p>', () => {}); try { g.create = (await g.load()).create; } catch { panel('<h2>Oups</h2><p>Le jeu n\'a pas pu se charger. Vérifie ta connexion.</p><button class="btn" data-k="0">Retour à l\'accueil</button>', () => go('')); return; } if ($('#arcade').hidden || !['etape', g.id].includes(location.hash.slice(1))) return; dlg.close(); } try { begin(g, k); } catch (e) { console.error(e); arena.stop(); panel('<h2>3D indisponible</h2><p>Ce jeu a besoin de la 3D, et ton navigateur ne peut pas l\'afficher.</p><button class="btn" data-k="0">Retour à l\'accueil</button>', () => go('')); } };
let tipT;
function begin(g, k) { const T = arena.tour; music(g.mus || (ACTION.includes(g) ? 'action' : 'sim')); arena.start(g, k); arena.halt = held; plat.msg('level_started', g.id, k); const r = D.act[g.id] || {}, n = (D.seen['t-' + g.id] = (D.seen['t-' + g.id] || 0) + 1), e = $('#tip'); clearTimeout(tipT); e.hidden = true; if (n <= 2 && M.TIP[g.id]) { e.innerHTML = `${icon('hand')}<span>${M.TIP[g.id][plat.touch ? 0 : 1]}</span>`; e.classList.toggle('low', !['fight', 'twin', 'drive'].includes(g.ctrl)); e.hidden = false; tipT = setTimeout(() => { e.hidden = true; }, 7000); } if (T) arena.say(g.name, `Objectif : ${T.goal.toLocaleString('fr-FR')} points`, 2); }
// ---------- le Tour ----------
function tour(now) { const T = M.stage(D.m.st), g = T.logic ? byId[T.g] : actionById[T.g], [cn, cc] = M.chapter(T.n); const run = () => { if (T.logic) open(g, T.idx, undefined, T); else { stagePlay(g); arena.tour = T; startA(g, T.lvl); } }; document.title = 'Le Tour — Nova Party'; if (now || (T.n === 0 && !D.m.runs)) return run(); if ($('#home').hidden) home(); dlg.style.setProperty('--c', cc);
  panel(`<img src="img/${g.id}.webp" alt="" width="560" height="350"><p class="chap" style="color:${cc}">${cn}, étape ${T.k + 1} sur 10</p><h2>${g.name}</h2><p>${T.logic ? 'Résous cette grille.' : `Marque ${T.goal.toLocaleString('fr-FR')} points.`}</p><p class="got">Récompense : ${coin}+${M.stagePay(T.n)}</p><button class="btn" data-k="1">C'est parti</button><button class="lnk" data-k="0">Retour à l'accueil</button>`, (k) => (k ? run() : go(''))); }
function stageEnd(win, score) { const T = arena.tour, g = arena.d; arena.paused = true; win = win && score >= T.goal; plat.msg(win ? 'level_completed' : 'level_failed', 'tour', T.n + 1); const c = win ? M.stagePay(T.n) : 5 + Math.round(15 * Math.min(1, score / T.goal)), up = win ? stageUp(T.n) : '', more = reward(c, g.id, [['act']]); if (up) more.unshift(up); save(); plat.flush();
  panel(`<div class="big">${stars(win ? 3 : 0)}</div><h2>${win ? `Étape ${T.n + 1} réussie` : 'Presque !'}</h2><p class="pts">${score.toLocaleString('fr-FR')} / ${T.goal.toLocaleString('fr-FR')}</p>${pay(c, more)}<button class="btn" data-k="0">${win ? 'Étape suivante' : 'Réessayer'}</button><button class="lnk" data-k="1">Retour à l'accueil</button>`, (i, b) => (i === 9 ? twice(b, c) : ad(() => { if (i) go(''); else tour(!win); }))); }
// ---------- boutique ----------
async function style() { show('shop'); document.title = 'Boutique — Nova Party'; shopList(); const id = (style.n = (style.n || 0) + 1); try { const { Preview } = await import('./shop.js'); if (style.n === id && !$('#shop').hidden && !shop) shop = new Preview($('#shop-v')); } catch (e) { console.error(e); $('#shop-v').hidden = true; } }
function shopList() { const m = D.m; $('#shop-c').innerHTML = `${coin}${m.c.toLocaleString('fr-FR')}`; const row = (l, k, cur, col) => l.map((o) => { const own = m.own.includes(k + '-' + o.id), on = cur === o.id; return `<button class="it${on ? ' on' : ''}" data-it="${k}-${o.id}" aria-pressed="${on}"><i style="background:${col(o)}"></i><b>${o.n}</b><small>${on ? 'Porté' : own ? 'À toi' : `${coin}${o.p.toLocaleString('fr-FR')}`}</small></button>`; }).join(''); $('#shop-o').innerHTML = row(M.OUTFITS, 'o', m.look, (o) => `linear-gradient(135deg,${o.look.top || '#e4502f'} 50%,${o.look.glove || '#ffd35a'} 50%)`); $('#shop-p').innerHTML = row(M.PAINTS, 'p', m.paint, (o) => o.c || 'linear-gradient(135deg,#e4502f 50%,#ffbf2b 50%)'); $('#shop-ad').hidden = !plat.canReward; }
$('#shop').addEventListener('click', (e) => { const b = e.target.closest('[data-it]'); if (!b) return; const m = D.m, id = b.dataset.it, o = (id[0] === 'o' ? M.OUTFITS : M.PAINTS).find((x) => x.id === id.slice(2)); if (!m.own.includes(id)) { if (m.c < o.p) { play('bad'); shopSay(`Il te manque ${(o.p - m.c).toLocaleString('fr-FR')} pièces. Le Tour en rapporte beaucoup.`); return; } m.c -= o.p; m.own.push(id); play('cash'); shopSay(`${o.n} : c'est à toi !`); } else play('put'); if (id[0] === 'o') m.look = o.id; else m.paint = o.id; M.dress(m); save(); plat.flush(); shop?.dress(id[0] === 'o'); shopList(); });
const shopSay = (t) => { $('#shop-s').textContent = t; };
$('#shop-ad').onclick = () => plat.reward('shop_coins', () => { D.m.c += 60; save(); plat.flush(); play('cash'); shopList(); }, () => shopSay('Pub indisponible pour le moment.'));
const actOf = (g) => D.act[g.id] || (D.act[g.id] = { b: 0, s: 0, u: 0, l: 1 });
function panel(html, fn) { dlg.innerHTML = html; dlg.onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; play('put'); if (b.dataset.stay) { fn(+b.dataset.k, b); return; } dlg.close(); fn(+b.dataset.k, b); }; ads(); if (!dlg.open) openD(dlg); }
function stagePlay(g) { show('arcade'); arena.tour = null; document.title = `${g.name} — Nova Party`; $('#arcade').style.setProperty('--c', g.color); $('#pads').hidden = g.ctrl !== 'fight'; $('#pads [data-b=guard]').textContent = g.guard || ''; }
function arcade(g) { show('arcade'); arena.tour = null; document.title = `${g.name} — Nova Party`; $('#arcade').style.setProperty('--c', g.color); $('#pads').hidden = g.ctrl !== 'fight'; $('#pads [data-b=guard]').textContent = g.guard || ''; $('#a-l').textContent = g.name; $('#a-r').textContent = ''; $('#a-s').textContent = '0'; const c = $('#arena'); c.width = c.width || 1; const l = g.save ? 1 : D.act[g.id]?.l || 1;
  panel(`<img src="img/${g.id}.webp" alt="" width="560" height="350"><h2>${g.name}</h2><ul class="rules">${rulesOf(g).map((r) => `<li>${r}</li>`).join('')}</ul>${g.save && D.sim[g.id] ? '<button class="btn" data-k="1">Continuer ma ville</button><button class="lnk" data-k="2">Nouvelle ville</button>' : l > 1 ? `<button class="btn" data-k="${l}">Continuer : ${g.unit.toLowerCase()} ${l}</button><button class="lnk" data-k="1">Recommencer au début</button>` : '<button class="btn" data-k="1">Jouer</button>'}<button class="lnk" data-k="0">Retour à l'accueil</button>`, (k) => { if (g.save && k === 2 && D.sim[g.id]) { panel('<h2>Raser cette ville ?</h2><p>Ta ville actuelle sera remplacée.</p><button class="btn" data-k="1">Garder ma ville</button><button class="lnk" data-k="2">Repartir de zéro</button>', (q) => { if (q === 2) { delete D.sim[g.id]; save(); } startA(g, 1); }); return; } if (k) startA(g, k); else go(''); }); }
function pauseA() { if (!arena.on || arena.paused || arena.over) return; arena.paused = true; arena.free(); arena.g.save?.(); panel(`<h2>Pause</h2><button class="btn" data-k="0">Reprendre</button>${arena.d.save ? '' : '<button class="lnk" data-k="1">Recommencer</button>'}<button class="lnk" data-k="2">Retour à l'accueil</button>`, (k) => { if (k === 0) { arena.paused = false; arena.lastT = performance.now(); } else if (k === 1) begin(arena.d, arena.tour ? arena.tour.lvl : arena.d.levels ? arena.g.lvl : 1); else go(''); }); }
$('#arena').addEventListener('pointerdown', () => { const e = $('#tip'); if (!e.hidden) { clearTimeout(tipT); tipT = setTimeout(() => { e.hidden = true; }, 1500); } }); // la consigne s'efface dès qu'on joue
$('#a-pause').onclick = pauseA; document.addEventListener('visibilitychange', () => { if (document.hidden) pauseA(); }); addEventListener('blur', pauseA);
document.querySelectorAll('#pads button').forEach((b) => { const k = b.dataset.b, off = () => { b.classList.remove('on'); arena.pad(k, false); }; b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('on'); arena.mouse = false; arena.pad(k, true); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, off); b.addEventListener('contextmenu', (e) => e.preventDefault()); });

// ---------- culture générale ----------
let quizG = null;
const cHooks = {
  seen: () => D.qs, see: (a) => { D.qs.push(...a); save(); }, forget: (p) => { const s = new Set(p); D.qs = D.qs.filter((i) => !s.has(i)); save(); },
  toast: (t) => { const e = $('#c-toast'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); },
  end(g, o) { const r = D.cul[g.id] || (D.cul[g.id] = { b: 0, s: 0 }), rec = o.score > r.b, s = g.stars.filter((x) => o.metric >= x).length; r.b = Math.max(r.b, o.score); r.s = Math.max(r.s, s); const got = 20 + s * 10, more = reward(got, g.id, rec && o.score ? [['rec']] : []); save(); play(s ? 'win' : 'lose'); const opt = quizG?.opt;
    panel(`<div class="big">${stars(s)}</div><h2>${o.title}</h2><p class="pts">${o.score.toLocaleString('fr-FR')}</p><p>${o.stat}<br>${rec && o.score ? 'Nouveau record !' : `Record : ${r.b.toLocaleString('fr-FR')}`}</p>${o.miss.length ? `<details class="miss"><summary>À revoir (${o.miss.length})</summary><ul>${o.miss.map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join('')}</ul></details>` : ''}${pay(got, more)}<button class="btn" data-k="0">Rejouer</button>${g.choices ? '<button class="lnk" data-k="2">Changer de choix</button>' : ''}<button class="lnk" data-k="1">Retour à l'accueil</button>`, (i, b) => (i === 9 ? twice(b, got) : ad(() => (i === 1 ? go('') : i === 2 ? culture(g) : goQuiz(g, opt))))); },
};
const goQuiz = (g, opt) => { quizG = startCulture($('#culture'), g, opt, cHooks); };
function culture(g) { show('culture'); document.title = `${g.name} — Nova Party`; $('#culture').style.setProperty('--c', g.color); $('#c-name').textContent = g.name; $('#c-l').textContent = ''; $('#c-r').textContent = ''; $('#c-body').innerHTML = ''; $('#c-body').className = '';
  panel(`<img src="img/${g.id}.webp" alt="" width="560" height="350"><h2>${g.name}</h2><ul class="rules">${g.rules.map((r) => `<li>${r}</li>`).join('')}</ul>${g.choices ? `<div class="chips">${g.choices.map((c, i) => `<button data-k="${i}">${c[1]}</button>`).join('')}</div>` : '<button class="btn" data-k="0">Jouer</button>'}<button class="lnk" data-k="99">Retour à l'accueil</button>`, (k) => (k === 99 ? go('') : goQuiz(g, g.choices?.[k][0]))); }
$('#c-back').onclick = () => go('');

// ---------- écrans ----------
function show(id) { for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id; if (id !== 'play') { stage.close(); P = null; } if (id !== 'arcade') { arena.g?.save?.(); arena.stop(); } stopCulture(); if (id !== 'shop') { shop?.free(); shop = null; } if (dlg.open) dlg.close(); $('#' + id).scrollTop = 0; $('#tip').hidden = true; if (id !== 'arcade') { music(id === 'play' ? 'logic' : 'menu'); plat.banner(true); } }

// ---------- haut de l'accueil : Tour, missions, cadeau ----------
function hub() { const m = D.m, d = today(), T = M.stage(m.st), g = T.logic ? byId[T.g] : actionById[T.g], [cn, cc] = M.chapter(T.n), q = M.quests(m, d), rd = M.giftReady(m, d), gd = M.giftDay(m, d); $('#h-coin').innerHTML = `${coin}${m.c.toLocaleString('fr-FR')}`; $('#h-lvl').innerHTML = `<b>${m.l}</b><i><u style="width:${m.x / M.need(m.l) * 100}%"></u></i>`; $('#h-lvl').title = `Niveau ${m.l}`;
  $('#tour-c').style.setProperty('--c', cc); $('#tour-c').innerHTML = `<img src="img/${g.id}.webp" alt="" width="560" height="350"><div class="tc"><p class="chap">Le Tour : ${cn}</p><h2>${g.name}</h2><p>${T.logic ? 'Résous la grille pour avancer.' : `Marque ${T.goal.toLocaleString('fr-FR')} points pour avancer.`}</p><ol class="path" aria-label="Étape ${T.k + 1} sur 10">${Array.from({ length: 10 }, (_, i) => `<li class="${i < T.k ? 'ok' : i === T.k ? 'now' : ''}">${i < T.k ? icon('check') : i === 9 ? icon('crown') : i + 1}</li>`).join('')}</ol><button class="btn big" id="tour-go">${icon('play')}${m.st ? `Étape ${T.n + 1}` : 'Jouer'}</button></div>`; $('#tour-go').onclick = () => { play('open'); go('etape'); };
  $('#quests').innerHTML = `<h3>${icon('target')}Missions du jour</h3>${q.map((x) => `<div class="qu${x.ok ? ' ok' : ''}"><span>${x.t}</span><b>${x.ok ? icon('check') : `${x.p} / ${x.n}`}</b><i><u style="width:${x.p / x.n * 100}%"></u></i></div>`).join('')}`;
  $('#gift').innerHTML = `<h3>${icon('gift')}Cadeau du jour</h3><ol>${M.GIFT.map((v, i) => `<li class="${i < gd || (!rd && i === gd) ? 'ok' : i === gd ? 'now' : ''}">${i < gd || (!rd && i === gd) ? icon('check') : v}</li>`).join('')}</ol><button class="btn" ${rd ? '' : 'disabled'}>${rd ? `Prendre ${M.GIFT[gd]} pièces` : 'Reviens demain'}</button>`; $('#gift .btn').onclick = () => { const [c] = M.takeGift(m, d); save(); plat.flush(); play('coin'); hub(); $('#gift').classList.add('pop'); setTimeout(() => $('#gift').classList.remove('pop'), 500); void c; }; }

function home() {
  show('home'); document.title = 'Nova Party — jeux à succès, action, simulation et logique'; const d = today(), dn = dayDone(d), s = streak(); $('#hints').textContent = D.hints; hub(); $('#total').textContent = `${GAMES.reduce((a, g) => a + count(g.id), 0)} / ${N * GAMES.length}`;
  $('#day-date').textContent = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  $('#day-streak').innerHTML = s ? `${icon('fire')} ${s} jour${s > 1 ? 's' : ''} de suite` : 'Résous une grille par jour pour lancer ta série.';
  $('#day-list').innerHTML = daily(d).map(([g, l], i) => `<a href="#jour/${i + 1}" class="dg${dn[i] ? ' ok' : ''}" style="--c:${g.color}"><img src="img/${g.id}.webp" alt="" width="560" height="350" loading="lazy"><span><b>${g.name}</b>${dn[i] ? stars(dn[i]) : '<em>À résoudre</em>'}</span></a>`).join('');
  for (const [id, list] of [['#hits', HITS], ['#action', ACTION], ['#sim', SIM]]) $(id).innerHTML = list.map((g) => { const r = D.act[g.id]; return `<a href="#${g.id}" class="card act" style="--c:${g.color}"><img src="img/${g.id}.webp" alt="" width="560" height="350" loading="lazy"><div><h3>${g.name}</h3><p>${g.tag}</p><small>${r ? `${stars(r.s)} Record : ${r.b.toLocaleString('fr-FR')}` : `<b>${g.genre}</b>`}</small></div></a>`; }).join('');
  $('#culture-list').innerHTML = CULTURE.map((g) => { const r = D.cul[g.id]; return `<a href="#${g.id}" class="card act" style="--c:${g.color}"><img src="img/${g.id}.webp" alt="" width="560" height="350" loading="lazy"><div><h3>${g.name}</h3><p>${g.tag}</p><small>${r ? `${stars(r.s)} Record : ${r.b.toLocaleString('fr-FR')}` : '<b>À découvrir</b>'}</small></div></a>`; }).join('');
  $('#games').innerHTML = GAMES.map((g) => { const c = count(g.id), cur = D.cur[g.id]; return `<a href="#${g.id}" class="card act" style="--c:${g.color}"><img src="img/${g.id}.webp" alt="" width="560" height="350" loading="lazy"><div><h3>${g.name}</h3><p>${g.tag}</p><div class="prog"><i style="width:${c / N * 100}%"></i></div><small>${cur ? `Niveau ${cur.n + 1} en cours` : c ? `${c} niveau${c > 1 ? 'x' : ''} sur ${N}` : `${N} niveaux`}</small></div></a>`; }).join('');
}
function levels(g) {
  show('levels'); document.title = `${g.name} — Nova Party`; const cur = D.cur[g.id], n = cur ? cur.n + 1 : nextOf(g.id), st = Object.values(D.g[g.id] || {}).reduce((a, x) => a + x[0], 0);
  $('#levels').style.setProperty('--c', g.color); $('#l-name').textContent = g.name; $('#l-tag').textContent = g.tag; $('#l-count').textContent = `${count(g.id)} niveaux sur ${N}, ${st} étoiles sur ${N * 3}`;
  $('#l-go').href = `#${g.id}/${n}`; $('#l-go').textContent = cur ? `Reprendre le niveau ${n}` : `Jouer le niveau ${n}`;
  $('#l-pic').innerHTML = `<img src="img/${g.id}.webp" alt="" width="560" height="350">`; $('#l-grid').innerHTML = Array.from({ length: N }, (_, i) => { const k = i + 1, r = D.g[g.id]?.[k]; return isOpen(g.id, k) ? `<a href="#${g.id}/${k}" class="${r ? 'done' : ''}${k === n ? ' next' : ''}"><b>${k}</b>${r ? stars(r[0]) : ''}</a>` : `<span aria-label="Niveau ${k} verrouillé"><b>${k}</b>${icon('lock')}</span>`; }).join('');
  load3().catch(() => {}); // la 3D se prépare pendant qu'on choisit un niveau
}
const go = (h) => { if (location.hash.slice(1) === h) route(); else location.hash = h; };
function route() {
  if ($('#rules').open) $('#rules').close(); arena.tour = null; const [a, b] = location.hash.slice(1).split('/'), k = parseInt(b, 10);
  if (a === 'jour' && k >= 1 && k <= 3) { const [g, l] = daily(today())[k - 1]; open(g, l, k - 1); document.title = 'Défi du jour — Nova Party'; return; }
  if (a === 'etape') return tour(); if (a === 'boutique') return style();
  if (actionById[a]) return arcade(actionById[a]); if (cultureById[a]) return culture(cultureById[a]); const g = byId[a]; if (!g) return home(); if (k >= 1 && k <= N && isOpen(a, k)) { open(g, k - 1); document.title = `${g.name} ${k} — Nova Party`; } else levels(g);
}
addEventListener('hashchange', route);

// ---------- commandes ----------
document.querySelectorAll('[data-i]').forEach((e) => e.insertAdjacentHTML('afterbegin', icon(e.dataset.i)));
const sound = () => { $('#b-snd').innerHTML = icon(D.sound ? 'snd' : 'mute'); $('#b-snd').setAttribute('aria-label', D.sound ? 'Couper le son' : 'Activer le son'); }; sound();
$('#b-snd').onclick = () => { D.sound = !D.sound; setSound(D.sound); save(); sound(); play('put'); };
$('#p-back').onclick = () => { const p = P; go(p.day === undefined && !p.tour ? p.g.id : ''); };
$('#b-undo').onclick = undo; $('#b-redo').onclick = restart; $('#b-hint').onclick = hint; $('#b-help').onclick = () => rules(false);
$('#rules').addEventListener('cancel', (e) => e.preventDefault()); $('#r-ok').onclick = () => { $('#rules').close(); play('put'); guide(); }; $('#w-list').onclick = () => { const p = P; ad(() => go(p.day === undefined && !p.tour ? p.g.id : '')); };
$('#tools').onclick = (e) => { const b = e.target.closest('[data-tool]'); if (b && P) { P.ui.tool = b.dataset.tool; play('tick'); P.ui.touch(); bar(); } };
addEventListener('keydown', (e) => { if (!P || $('#rules').open || e.ctrlKey && e.key !== 'z' || e.metaKey) return; if (e.key === 'z' || e.key === 'u') { e.preventDefault(); return undo(); } if (P.ui.won || !P.g.key) return; P.before = JSON.stringify(P.S); if (P.g.key(e.key, P.L, P.S, P.ui)) { e.preventDefault(); P.ui.touch(); commit(); } else P.before = undefined; });
document.querySelectorAll('.jump [data-to]').forEach((a) => { a.onclick = (e) => { e.preventDefault(); document.getElementById(a.dataset.to).scrollIntoView({ behavior: 'smooth' }); }; });
if (new URLSearchParams(location.search).has('test')) window.__nova = { M, plat, soundState, home, get Q() { return quizG; }, arena, get P() { return P; }, GAMES, LEVELS, stage, D, commit };
(document.fonts?.load ? Promise.all([document.fonts.load('700 40px Bricolage'), document.fonts.load('500 16px Instrument')]).catch(() => {}) : Promise.resolve()).then(() => { document.body.dataset.dev = plat.touch ? 'touch' : 'desk'; $('#s-culture').hidden = $('.jump [data-to=s-culture]').hidden = !plat.culture; route(); plat.ready(); });
plat.onPause((v) => { held = v; arena.halt = v; silence('pause', v); if (!v) arena.lastT = performance.now(); });
plat.onAudio((v) => silence('plateforme', !v));
