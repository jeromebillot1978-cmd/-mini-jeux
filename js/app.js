// NOVA PARTY — accueil, niveaux, partie, défi du jour, sauvegarde.
import { LEVELS } from '../data/levels.js';
import { GAMES, byId } from './games/index.js';
import { Stage, UI, thumb } from './board.js';
import { icon } from './icons.js';
import { play, setSound } from './sound.js';
import { ACTION, actionById } from './action/index.js';
import { SIM } from './sim/index.js';
import { Action } from './action/engine.js';
import { CULTURE, cultureById, startCulture, stopCulture } from './culture/index.js';

const $ = (s) => document.querySelector(s), KEY = 'nova-logique-1', N = 60;
// ---------- sauvegarde ----------
const blank = () => ({ g: {}, cur: {}, hints: 10, wins: 0, day: { last: -1, streak: 0, done: {} }, sound: true, seen: {}, act: {}, cul: {}, qs: [], sim: {} });
let D = blank(); try { D = Object.assign(D, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* sauvegarde illisible : on repart à zéro */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { /* stockage bloqué : la partie continue sans sauvegarde */ } };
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
let P = null; // partie en cours
const cv = $('#board');
const stage = new Stage(cv, { begin() { P.before = JSON.stringify(P.S); }, end() { commit(); } });
function commit() {
  if (!P) return; const now = JSON.stringify(P.S);
  if (P.before !== undefined && now !== P.before) { P.hist.push(P.before); if (P.hist.length > 400) P.hist.shift(); }
  P.before = undefined; bar(); store(); if (!P.ui.won && P.g.done(P.L, P.S)) win();
}
function store() { if (P.ui.won) return; D.cur[P.key] = { n: P.idx, S: P.S, t: Math.round(P.t), a: P.aid, d: P.dayN }; save(); }
let sayT; const say = (t) => { const e = $('#say'); e.textContent = t; e.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => e.classList.remove('on'), 3200); };

function open(g, idx, day) {
  const L = LEVELS[g.id][idx], dayN = day === undefined ? undefined : today(), key = day === undefined ? g.id : `jour${day + 1}`, old = D.cur[key];
  const ui = new UI({ redraw: () => stage.draw(), snd: play, say, miss: (t) => { P.aid++; play('bad'); say(t); } });
  P = { g, idx, L, key, day, dayN, ui, S: g.start(L), t: 0, aid: 0, hist: [] };
  if (old && old.n === idx && old.d === dayN) { P.S = old.S; P.t = old.t; P.aid = old.a; }
  ui.tool = g.tools?.[0][0] || null;
  $('#play').style.setProperty('--c', g.color); $('#p-name').textContent = g.name; $('#p-lv').textContent = day === undefined ? `Niveau ${idx + 1}` : `Défi du jour, grille ${day + 1} sur 3`;
  $('#p-rules').innerHTML = g.rules.map((r) => `<li>${r}</li>`).join('');
  $('#tools').innerHTML = (g.tools || []).map(([k, t]) => `<button data-tool="${k}">${t}</button>`).join(''); $('#tools').hidden = !g.tools;
  $('#say').classList.remove('on'); $('#win').hidden = true; show('play'); stage.open(g, L, P.S, ui); bar();
  if (!D.seen[g.id]) rules(true);
}
function bar() {
  if (!P) return; $('#b-undo').disabled = !P.hist.length || !!P.ui.won; $('#b-redo').disabled = !!P.ui.won; $('#b-hint').disabled = !!P.ui.won; $('#h-n').textContent = D.hints; $('#p-info').textContent = P.g.info?.(P.L, P.S) || ''; $('#p-time').textContent = mmss(P.t);
  document.querySelectorAll('#tools button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tool === P.ui.tool));
}
function undo() { if (!P?.hist.length || P.ui.won) return; P.S = JSON.parse(P.hist.pop()); P.ui.tmp = { s: P.g.id === 'sudoku' ? P.ui.tmp.s : undefined }; stage.S = P.S; play('tick', 0.8); P.ui.touch(); bar(); store(); }
function restart() { if (!P || P.ui.won) return; P.hist.push(JSON.stringify(P.S)); P.S = P.g.start(P.L); P.ui.tmp = {}; stage.S = P.S; play('slide'); P.ui.touch(); bar(); store(); say('Grille remise à zéro. Annuler la rétablit.'); }
function hint() {
  if (!P || P.ui.won) return; if (D.hints < 1) { say('Plus d\'indices. Tu en gagnes un tous les deux niveaux réussis, et trois avec le défi du jour complet.'); play('bad'); return; }
  P.before = JSON.stringify(P.S); const m = P.g.hint(P.L, P.S, P.ui); if (!m) { P.before = undefined; return; }
  D.hints--; P.aid++; play('hint'); say(m); commit();
}
function win() {
  const p = P; p.ui.won = p.ui.now; stage.draw(); play('win'); bar(); $('#say').classList.remove('on'); delete D.cur[p.key]; D.wins++;
  const s = p.aid === 0 ? 3 : p.aid <= 2 ? 2 : 1, t = Math.round(p.t); let gain = 0, first = false, note = '';
  if (p.day === undefined) { const g = lv(p.g.id), o = g[p.idx + 1]; first = !o; g[p.idx + 1] = [Math.max(s, o?.[0] || 0), Math.min(t, o?.[1] || 1e9)]; if (first && count(p.g.id) % 2 === 0) gain = 1; note = o && t < o[1] ? 'Nouveau meilleur temps' : ''; }
  else { const d = p.dayN, a = dayDone(d).slice(); a[p.day] = s; const was = dayDone(d).filter(Boolean).length; D.day.done = { [d]: a }; if (D.day.last !== d) { D.day.streak = D.day.last === d - 1 ? D.day.streak + 1 : 1; D.day.last = d; } if (was < 3 && a.filter(Boolean).length === 3) gain = 3; note = `Série : ${D.day.streak} jour${D.day.streak > 1 ? 's' : ''}`; }
  D.hints += gain; save();
  setTimeout(() => { if (P !== p) return; const last = p.day === undefined && p.idx >= N - 1; const nx = p.day === undefined ? null : [0, 1, 2].find((i) => !dayDone(today())[i]);
    $('#w-stars').innerHTML = stars(s); $('#w-t').textContent = p.day === undefined ? `Niveau ${p.idx + 1} résolu` : 'Grille du jour résolue';
    $('#w-d').innerHTML = [p.g.reward?.(p.L, p.S), `Temps : ${mmss(t)}`, note, s < 3 ? `${p.aid} aide${p.aid > 1 ? 's' : ''} ou erreur${p.aid > 1 ? 's' : ''}` : 'Sans aide ni erreur', gain ? `+${gain} indice${gain > 1 ? 's' : ''}` : ''].filter(Boolean).map((x) => `<li>${x}</li>`).join('');
    const b = $('#w-next'); if (p.day === undefined) { b.textContent = last ? 'Voir les niveaux' : 'Niveau suivant'; b.onclick = () => go(last ? p.g.id : `${p.g.id}/${p.idx + 2}`); } else { b.textContent = nx === undefined ? 'Retour à l\'accueil' : 'Grille suivante'; b.onclick = () => go(nx === undefined ? '' : `jour/${nx + 1}`); }
    $('#w-list').hidden = p.day !== undefined; $('#win').hidden = false; b.focus({ preventScroll: true }); }, 1250);
}
let lastT = performance.now();
setInterval(() => { const n = performance.now(), dt = Math.min(1.5, (n - lastT) / 1000); lastT = n; if (P && !P.ui.won && !document.hidden && !$('#rules').open) { P.t += dt; $('#p-time').textContent = mmss(P.t); } }, 500);
addEventListener('pagehide', () => { if (P) store(); arena.g?.save?.(); });

// ---------- règles ----------
function rules(first) { const g = P.g; $('#r-name').textContent = g.name; $('#r-list').innerHTML = g.rules.map((r) => `<li>${r}</li>`).join(''); $('#r-ok').textContent = first ? 'Commencer' : 'Reprendre'; $('#rules').style.setProperty('--c', g.color); D.seen[g.id] = 1; save(); $('#rules').showModal(); }

// ---------- jeux d'action ----------
for (const g of SIM) actionById[g.id] = g;
const dlg = $('#a-dlg'); dlg.addEventListener('cancel', (e) => e.preventDefault());
const arena = new Action($('#arena'), {
  hud(h, score) { const l = h.l || '', r = h.r || '', n = Math.round(score).toLocaleString('fr-FR'); if ($('#a-l').textContent !== l) $('#a-l').textContent = l; if ($('#a-r').textContent !== r) $('#a-r').textContent = r; if ($('#a-s').textContent !== n) $('#a-s').textContent = n; const f = arena.g?.p?.en >= 100; $('#pads').classList.toggle('full', !!f); },
  pause: () => pauseA(),
  choose(t, sub, o) { arena.paused = true; arena.free(); panel(`<h2>${t}</h2><p>${sub}</p><div class="picks">${o.map((x, i) => `<button data-k="${i}"><b>${x.t}</b><span>${x.d}</span><small>${x.n}</small></button>`).join('')}</div>`, (i) => { o[i].fn(); arena.paused = false; }); },
  load: (k) => (D.sim[k] ? JSON.parse(JSON.stringify(D.sim[k])) : null), store: (k, v) => { D.sim[k] = v; save(); },
  record(m, score) { const g = arena.d, r = actOf(g); if (score <= r.b) return; r.b = score; r.u = m; r.s = g.stars.filter((x) => m >= x).length; save(); },
  reach(l) { const g = arena.d, r = actOf(g); r.l = Math.min(g.levels, Math.max(r.l || 1, l + 1)); r.u = Math.max(r.u || 0, l); r.s = g.stars.filter((x) => r.u >= x).length; save(); },
  end(win, l, score) { const g = arena.d, r = actOf(g), rec = score > r.b; if (!g.levels) r.u = Math.max(r.u || 0, l); r.b = Math.max(r.b, score); r.s = g.stars.filter((x) => (r.u || 0) >= x).length; save(); arena.paused = true; const nx = g.stars.find((x) => (r.u || 0) < x);
    panel(`<div class="big">${stars(r.s)}</div><h2>${win ? 'Victoire !' : 'Partie terminée'}</h2><p class="pts">${score.toLocaleString('fr-FR')}</p><p>${rec && score ? 'Nouveau record !' : `Record : ${r.b.toLocaleString('fr-FR')}`}<br>${g.unit} ${l}${nx ? `. Prochaine étoile : ${g.unit.toLowerCase()} ${nx}` : ''}</p><button class="btn" data-k="0">${g.levels && !win && l > 1 ? `Reprendre : ${g.unit.toLowerCase()} ${l}` : 'Rejouer'}</button><button class="lnk" data-k="1">Retour à l'accueil</button>`, (i) => (i ? go('') : arena.start(g, g.levels && !win ? l : 1))); },
});
const startA = async (g, k) => { if (g.load && !g.create) { panel('<h2>Chargement…</h2><p>Préparation du décor 3D</p>', () => {}); try { g.create = (await g.load()).create; } catch { panel('<h2>Oups</h2><p>Le jeu n\'a pas pu se charger. Vérifie ta connexion.</p><button class="btn" data-k="0">Retour à l\'accueil</button>', () => go('')); return; } if ($('#arcade').hidden || location.hash.slice(1) !== g.id) return; dlg.close(); } try { arena.start(g, k); } catch (e) { console.error(e); arena.stop(); panel('<h2>3D indisponible</h2><p>Ce jeu a besoin de la 3D, et ton navigateur ne peut pas l\'afficher.</p><button class="btn" data-k="0">Retour à l\'accueil</button>', () => go('')); } };
const actOf = (g) => D.act[g.id] || (D.act[g.id] = { b: 0, s: 0, u: 0, l: 1 });
function panel(html, fn) { dlg.innerHTML = html; dlg.onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; dlg.close(); play('put'); fn(+b.dataset.k); }; if (!dlg.open) dlg.showModal(); }
function arcade(g) { show('arcade'); document.title = `${g.name} — Nova Party`; $('#arcade').style.setProperty('--c', g.color); $('#pads').hidden = g.ctrl !== 'fight'; $('#pads [data-b=guard]').textContent = g.guard || ''; $('#a-l').textContent = g.name; $('#a-r').textContent = ''; $('#a-s').textContent = '0'; const c = $('#arena'); c.width = c.width || 1; const l = g.save ? 1 : D.act[g.id]?.l || 1;
  panel(`<img src="img/${g.id}.webp" alt="" width="560" height="350"><h2>${g.name}</h2><ul class="rules">${g.rules.map((r) => `<li>${r}</li>`).join('')}</ul>${g.save && D.sim[g.id] ? '<button class="btn" data-k="1">Continuer ma ville</button><button class="lnk" data-k="2">Nouvelle ville</button>' : l > 1 ? `<button class="btn" data-k="${l}">Continuer : ${g.unit.toLowerCase()} ${l}</button><button class="lnk" data-k="1">Recommencer au début</button>` : '<button class="btn" data-k="1">Jouer</button>'}<button class="lnk" data-k="0">Retour à l'accueil</button>`, (k) => { if (g.save && k === 2 && D.sim[g.id]) { panel('<h2>Raser cette ville ?</h2><p>Ta ville actuelle sera remplacée.</p><button class="btn" data-k="1">Garder ma ville</button><button class="lnk" data-k="2">Repartir de zéro</button>', (q) => { if (q === 2) { delete D.sim[g.id]; save(); } startA(g, 1); }); return; } if (k) startA(g, k); else go(''); }); }
function pauseA() { if (!arena.on || arena.paused || arena.over) return; arena.paused = true; arena.free(); arena.g.save?.(); panel(`<h2>Pause</h2><button class="btn" data-k="0">Reprendre</button>${arena.d.save ? '' : '<button class="lnk" data-k="1">Recommencer</button>'}<button class="lnk" data-k="2">Retour à l'accueil</button>`, (k) => { if (k === 0) { arena.paused = false; arena.lastT = performance.now(); } else if (k === 1) arena.start(arena.d, arena.d.levels ? arena.g.lvl : 1); else go(''); }); }
$('#a-pause').onclick = pauseA; document.addEventListener('visibilitychange', () => { if (document.hidden) pauseA(); }); addEventListener('blur', pauseA);
document.querySelectorAll('#pads button').forEach((b) => { const k = b.dataset.b, off = () => { b.classList.remove('on'); arena.pad(k, false); }; b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('on'); arena.mouse = false; arena.pad(k, true); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, off); b.addEventListener('contextmenu', (e) => e.preventDefault()); });

// ---------- culture générale ----------
let quizG = null;
const cHooks = {
  seen: () => D.qs, see: (a) => { D.qs.push(...a); save(); }, forget: (p) => { const s = new Set(p); D.qs = D.qs.filter((i) => !s.has(i)); save(); },
  toast: (t) => { const e = $('#c-toast'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); },
  end(g, o) { const r = D.cul[g.id] || (D.cul[g.id] = { b: 0, s: 0 }), rec = o.score > r.b, s = g.stars.filter((x) => o.metric >= x).length; r.b = Math.max(r.b, o.score); r.s = Math.max(r.s, s); save(); play(s ? 'win' : 'lose'); const opt = quizG?.opt;
    panel(`<div class="big">${stars(s)}</div><h2>${o.title}</h2><p class="pts">${o.score.toLocaleString('fr-FR')}</p><p>${o.stat}<br>${rec && o.score ? 'Nouveau record !' : `Record : ${r.b.toLocaleString('fr-FR')}`}</p>${o.miss.length ? `<details class="miss"><summary>À revoir (${o.miss.length})</summary><ul>${o.miss.map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join('')}</ul></details>` : ''}<button class="btn" data-k="0">Rejouer</button>${g.choices ? '<button class="lnk" data-k="2">Changer de choix</button>' : ''}<button class="lnk" data-k="1">Retour à l'accueil</button>`, (i) => (i === 1 ? go('') : i === 2 ? culture(g) : goQuiz(g, opt))); },
};
const goQuiz = (g, opt) => { quizG = startCulture($('#culture'), g, opt, cHooks); };
function culture(g) { show('culture'); document.title = `${g.name} — Nova Party`; $('#culture').style.setProperty('--c', g.color); $('#c-name').textContent = g.name; $('#c-l').textContent = ''; $('#c-r').textContent = ''; $('#c-body').innerHTML = ''; $('#c-body').className = '';
  panel(`<img src="img/${g.id}.webp" alt="" width="560" height="350"><h2>${g.name}</h2><ul class="rules">${g.rules.map((r) => `<li>${r}</li>`).join('')}</ul>${g.choices ? `<div class="chips">${g.choices.map((c, i) => `<button data-k="${i}">${c[1]}</button>`).join('')}</div>` : '<button class="btn" data-k="0">Jouer</button>'}<button class="lnk" data-k="99">Retour à l'accueil</button>`, (k) => (k === 99 ? go('') : goQuiz(g, g.choices?.[k][0]))); }
$('#c-back').onclick = () => go('');

// ---------- écrans ----------
function show(id) { for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id; if (id !== 'play') { stage.close(); P = null; } if (id !== 'arcade') { arena.g?.save?.(); arena.stop(); } stopCulture(); if (dlg.open) dlg.close(); scrollTo(0, 0); }
const sample = (g, idx, demo) => { const L = LEVELS[g.id][idx], S = g.start(L); if (!demo) return [L, S]; const ui = new UI({ still: true }); const r = Math.random; let k = 7; Math.random = () => ((k = (k * 16807) % 2147483647) / 2147483647); try { const n = g.demo < 1 && g.demo > 0 ? Math.round(L.h * g.demo) : g.demo; for (let i = 0; i < n && !g.done(L, S); i++) g.hint(L, S, ui); } finally { Math.random = r; } return [L, S]; };
function thumbs(root) { requestAnimationFrame(() => root.querySelectorAll('canvas[data-g]').forEach((c) => { const g = byId[c.dataset.g]; thumb(c, g, ...sample(g, +c.dataset.l, c.dataset.demo)); })); }

function home() {
  show('home'); document.title = 'Nova Party — action, simulation, culture et logique'; const d = today(), dn = dayDone(d), s = streak(); $('#hints').textContent = D.hints; $('#total').textContent = `${GAMES.reduce((a, g) => a + count(g.id), 0)} / ${N * GAMES.length}`;
  $('#day-date').textContent = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  $('#day-streak').innerHTML = s ? `${icon('fire')} ${s} jour${s > 1 ? 's' : ''} de suite` : 'Résous une grille par jour pour lancer ta série.';
  $('#day-list').innerHTML = daily(d).map(([g, l], i) => `<a href="#jour/${i + 1}" class="dg${dn[i] ? ' ok' : ''}" style="--c:${g.color}"><canvas data-g="${g.id}" data-l="${l}"></canvas><span><b>${g.name}</b>${dn[i] ? stars(dn[i]) : '<em>À résoudre</em>'}</span></a>`).join('');
  for (const [id, list] of [['#action', ACTION], ['#sim', SIM]]) $(id).innerHTML = list.map((g) => { const r = D.act[g.id]; return `<a href="#${g.id}" class="card act" style="--c:${g.color}"><img src="img/${g.id}.webp" alt="" width="560" height="350" loading="lazy"><div><h3>${g.name}</h3><p>${g.tag}</p><small>${r ? `${stars(r.s)} Record : ${r.b.toLocaleString('fr-FR')}` : `<b>${g.genre}</b>`}</small></div></a>`; }).join('');
  $('#culture-list').innerHTML = CULTURE.map((g) => { const r = D.cul[g.id]; return `<a href="#${g.id}" class="card act" style="--c:${g.color}"><img src="img/${g.id}.webp" alt="" width="560" height="350" loading="lazy"><div><h3>${g.name}</h3><p>${g.tag}</p><small>${r ? `${stars(r.s)} Record : ${r.b.toLocaleString('fr-FR')}` : '<b>À découvrir</b>'}</small></div></a>`; }).join('');
  $('#games').innerHTML = GAMES.map((g) => { const c = count(g.id), cur = D.cur[g.id]; return `<a href="#${g.id}" class="card" style="--c:${g.color}"><canvas data-g="${g.id}" data-l="${g.lv}" data-demo="1"></canvas><div><h3>${g.name}</h3><p>${g.tag}</p><div class="prog"><i style="width:${c / N * 100}%"></i></div><small>${cur ? `Niveau ${cur.n + 1} en cours` : c ? `${c} niveau${c > 1 ? 'x' : ''} sur ${N}` : `${N} niveaux`}</small></div></a>`; }).join('');
  thumbs($('#home'));
}
function levels(g) {
  show('levels'); document.title = `${g.name} — Nova Party`; const cur = D.cur[g.id], n = cur ? cur.n + 1 : nextOf(g.id), st = Object.values(D.g[g.id] || {}).reduce((a, x) => a + x[0], 0);
  $('#levels').style.setProperty('--c', g.color); $('#l-name').textContent = g.name; $('#l-tag').textContent = g.tag; $('#l-count').textContent = `${count(g.id)} niveaux sur ${N}, ${st} étoiles sur ${N * 3}`;
  $('#l-go').href = `#${g.id}/${n}`; $('#l-go').textContent = cur ? `Reprendre le niveau ${n}` : `Jouer le niveau ${n}`;
  $('#l-pic').innerHTML = `<canvas data-g="${g.id}" data-l="${n - 1}"></canvas>`; $('#l-grid').innerHTML = Array.from({ length: N }, (_, i) => { const k = i + 1, r = D.g[g.id]?.[k]; return isOpen(g.id, k) ? `<a href="#${g.id}/${k}" class="${r ? 'done' : ''}${k === n ? ' next' : ''}"><b>${k}</b>${r ? stars(r[0]) : ''}</a>` : `<span aria-label="Niveau ${k} verrouillé"><b>${k}</b>${icon('lock')}</span>`; }).join('');
  thumbs($('#levels'));
}
const go = (h) => { if (location.hash.slice(1) === h) route(); else location.hash = h; };
function route() {
  if ($('#rules').open) $('#rules').close(); const [a, b] = location.hash.slice(1).split('/'), k = parseInt(b, 10);
  if (a === 'jour' && k >= 1 && k <= 3) { const [g, l] = daily(today())[k - 1]; open(g, l, k - 1); document.title = 'Défi du jour — Nova Party'; return; }
  if (actionById[a]) return arcade(actionById[a]); if (cultureById[a]) return culture(cultureById[a]); const g = byId[a]; if (!g) return home(); if (k >= 1 && k <= N && isOpen(a, k)) { open(g, k - 1); document.title = `${g.name} ${k} — Nova Party`; } else levels(g);
}
addEventListener('hashchange', route);

// ---------- commandes ----------
document.querySelectorAll('[data-i]').forEach((e) => e.insertAdjacentHTML('afterbegin', icon(e.dataset.i)));
const sound = () => { $('#b-snd').innerHTML = icon(D.sound ? 'snd' : 'mute'); $('#b-snd').setAttribute('aria-label', D.sound ? 'Couper le son' : 'Activer le son'); }; sound();
$('#b-snd').onclick = () => { D.sound = !D.sound; setSound(D.sound); save(); sound(); play('put'); };
$('#p-back').onclick = () => { const p = P; go(p.day === undefined ? p.g.id : ''); };
$('#b-undo').onclick = undo; $('#b-redo').onclick = restart; $('#b-hint').onclick = hint; $('#b-help').onclick = () => rules(false);
$('#r-ok').onclick = () => { $('#rules').close(); play('put'); }; $('#w-list').onclick = () => go(P.day === undefined ? P.g.id : '');
$('#tools').onclick = (e) => { const b = e.target.closest('[data-tool]'); if (b && P) { P.ui.tool = b.dataset.tool; play('tick'); P.ui.touch(); bar(); } };
addEventListener('keydown', (e) => { if (!P || $('#rules').open || e.ctrlKey && e.key !== 'z' || e.metaKey) return; if (e.key === 'z' || e.key === 'u') { e.preventDefault(); return undo(); } if (P.ui.won || !P.g.key) return; P.before = JSON.stringify(P.S); if (P.g.key(e.key, P.L, P.S, P.ui)) { e.preventDefault(); P.ui.touch(); commit(); } else P.before = undefined; });
document.querySelectorAll('.jump a').forEach((a) => { a.onclick = (e) => { e.preventDefault(); document.getElementById(a.dataset.to).scrollIntoView({ behavior: 'smooth' }); }; });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (!P) thumbs(document); }, 150); });
if (new URLSearchParams(location.search).has('test')) window.__nova = { get Q() { return quizG; }, arena, get P() { return P; }, GAMES, LEVELS, stage, D, commit };
(document.fonts?.load ? Promise.all([document.fonts.load('700 40px Bricolage'), document.fonts.load('500 16px Instrument')]).catch(() => {}) : Promise.resolve()).then(route);
