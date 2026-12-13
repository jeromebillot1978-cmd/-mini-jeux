// NOVA PARTY — application : écran de démarrage, menu 3D, hub, campagne, garage, réglages, résultats.
import * as THREE from 'three';
import { Engine } from './engine/engine.js';
import { Particles } from './engine/particles.js';
import { Audio } from './engine/audio.js';
import { Input } from './engine/input.js';
import { HUD, toast, screenFlash } from './engine/ui.js';
import { Save, makeRng, fmt, easeOutCubic } from './engine/util.js';
import { GameRun } from './engine/runtime.js';
import { THEMES, buildWorld, variantTheme } from './engine/world.js';
import { makeRobot, makeArena, makeGem, makeTarget, makeCoin, GEM_COLORS, SKINS, disposeTree } from './engine/models.js';
import { GAMES, CATS, byId } from './games/index.js';

const $ = (id) => document.getElementById(id);
const $$ = (sel) => [...document.querySelectorAll(sel)];

export const RANK = (st, played = true) => (played ? ['C', 'B', 'A', 'S'][st] : '—');
const PERKS = [
  { id: 'heart', icon: '❤️', name: '+1 vie de campagne', desc: 'Une épreuve ratée de plus autorisée', apply: (c) => { c.hearts++; } },
  { id: 'mult', icon: '✖️', name: 'Score x1,25', desc: 'Tous tes points sont multipliés', apply: (c) => { c.perks.mult = +(c.perks.mult * 1.25).toFixed(3); } },
  { id: 'time', icon: '⏱️', name: '+5 secondes', desc: 'Sur toutes les épreuves chronométrées', apply: (c) => { c.perks.time += 5; } },
  { id: 'shield', icon: '🛡️', name: 'Bouclier', desc: 'Absorbe un coup à chaque manche', apply: (c) => { c.perks.shield++; } },
  { id: 'lives', icon: '🔋', name: '+1 cellule', desc: 'Une cellule d\'énergie de plus par épreuve', apply: (c) => { c.perks.lives++; } },
  { id: 'combo', icon: '🔥', name: 'Combo express', desc: 'Le multiplicateur démarre plus haut', apply: (c) => { c.perks.combo += 4; } },
  { id: 'coins', icon: '🪙', name: '+150 crédits', desc: 'Versés immédiatement', apply: (c, app) => { app.addCoins(150); } },
];
const TROPHIES = [
  { id: 'first', icon: '🎉', name: 'Première partie', ok: (d) => d.totalGames >= 1 },
  { id: 'perfect', icon: '🌟', name: 'Premier rang S', ok: (d) => Object.values(d.stars).some((s) => s >= 3) },
  { id: 'explorer', icon: '🧭', name: 'Toutes les épreuves jouées', ok: (d) => GAMES.every((g) => d.played[g.id]) },
  { id: 's30', icon: '⭐', name: 'Maîtrise 30', ok: () => Save.starsTotal() >= 30 },
  { id: 's60', icon: '💫', name: 'Maîtrise 60', ok: () => Save.starsTotal() >= 60 },
  { id: 's75', icon: '👑', name: 'Légende : rang S partout', ok: (d) => GAMES.every((g) => (d.stars[g.id] || 0) >= 3) },
  { id: 'champ', icon: '🏆', name: 'Champion de campagne', ok: (d) => d.campaignWins >= 1 },
  { id: 'combo', icon: '🔥', name: 'Combo x20', ok: (d) => (d.bestCombo || 0) >= 20 },
  { id: 'rich', icon: '💰', name: '2 000 crédits gagnés', ok: (d) => (d.earned || 0) >= 2000 },
  { id: 'collector', icon: '🤖', name: 'Collectionneur : 5 androïdes', ok: (d) => d.skins.length >= 5 },
  { id: 'marathon', icon: '🏃', name: 'Marathon : 50 parties', ok: (d) => d.totalGames >= 50 },
];

class App {
  constructor() {
    this.save = Save; Save.load();
    const d = Save.d;
    this.engine = new Engine($('gl'));
    this.engine.particles = new Particles(this.engine);
    this.audio = new Audio(); this.audio.music = d.opts.music; this.audio.sfxOn = d.opts.sfx;
    this.input = new Input($('gl')); this.input.vibe = d.opts.vibe;
    this.hud = new HUD(this.engine);
    this.applyQuality(d.opts.quality);
    this.run = null; this.mode = null; this.campaign = null; this.games = byId;
    this.engine.add((dt) => { this.input.update(); if (this.run) this.run.update(dt); this.input.endFrame(); });
    this.bindUI();
    this.buildShowcase();
    this.refreshWallet();
    this.loaderAnim();
    addEventListener('resize', () => { if (this.showcase) this.showcase.focus(this.showcase.mode); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.run?.state === 'play' && !this.engine.paused) this.pause(); });
  }
  // ---------- qualité ----------
  applyQuality(q) {
    const e = this.engine;
    if (q === 'auto') e.setQuality(e.mobile ? 1 : 2, true); else e.setQuality(+q, false);
    $$('#opt-quality button').forEach((b) => b.classList.toggle('on', b.dataset.q === String(q)));
  }
  loaderAnim() {
    const bar = $('loader').firstElementChild; let k = 0;
    const step = () => { k = Math.min(1, k + 0.08); bar.style.width = `${easeOutCubic(k) * 100}%`; if (k < 1) requestAnimationFrame(step); else $('loader').style.opacity = 0; };
    step();
  }
  // ---------- écrans ----------
  show(id, keep = []) {
    $$('.screen').forEach((s) => { if (s.id !== id && !keep.includes(s.id)) s.classList.remove('show'); });
    $(id).classList.add('show');
  }
  bindUI() {
    const click = (el, fn) => el.addEventListener('click', (e) => { this.audio.play('click'); fn(e); });
    click($('btn-start'), () => { this.audio.ensure(); this.audio.setMood(0); this.audio.play('whoosh'); screenFlash('#fff', 0.5); this.toMenu(); });
    $$('[data-act]').forEach((b) => click(b, () => this.act(b.dataset.act)));
    $$('.btn').forEach((b) => b.addEventListener('pointerenter', () => this.audio.play('hover')));
    click($('btn-go'), () => this.go());
    click($('btn-pause'), () => this.pause());
    click($('btn-resume'), () => this.resume());
    click($('btn-restart'), () => { const r = this.run; this.engine.paused = false; this.stopRun(); this.startGame(r.def, r.opt); });
    click($('btn-quit'), () => { this.engine.paused = false; this.stopRun(); this.campaign = null; this.toMenu(); });
    click($('sum-again'), () => this.startCampaign());
    click($('sum-menu'), () => this.toMenu());
    const o = Save.d.opts;
    $('opt-music').checked = o.music; $('opt-sfx').checked = o.sfx; $('opt-vibe').checked = o.vibe;
    $('opt-music').onchange = (e) => { o.music = e.target.checked; this.audio.setMusic(o.music); Save.save(); };
    $('opt-sfx').onchange = (e) => { o.sfx = e.target.checked; this.audio.setSfx(o.sfx); Save.save(); };
    $('opt-vibe').onchange = (e) => { o.vibe = e.target.checked; this.input.vibe = o.vibe; Save.save(); };
    $$('#opt-quality button').forEach((b) => click(b, () => { o.quality = b.dataset.q; this.applyQuality(o.quality); Save.save(); }));
    let armed = false;
    click($('btn-reset'), (e) => { if (!armed) { armed = true; e.target.textContent = 'Confirmer l\'effacement ?'; setTimeout(() => { armed = false; e.target.textContent = 'Effacer la progression'; }, 3000); return; }
      Save.reset(); this.applyQuality('auto'); this.refreshWallet(); toast('Progression effacée'); armed = false; e.target.textContent = 'Effacer la progression'; this.showcase?.setSkin('nova'); });
    this.engine.onQuality = (t) => { $('fps-info').textContent = `Qualité active : ${['Éco', 'Haute', 'Ultra'][t]}`; };
    setInterval(() => { if ($('settings').classList.contains('show')) $('fps-info').textContent = `Qualité active : ${['Éco', 'Haute', 'Ultra'][this.engine.tier]} · ${Math.round(this.engine.fpsAvg)} i/s`; }, 500);
    // filtres du hub
    const f = $('filters'); f.innerHTML = `<button class="on" data-c="all">Tous</button>` + Object.entries(CATS).map(([k, c]) => `<button data-c="${k}">${c.name}</button>`).join('');
    f.querySelectorAll('button').forEach((b) => click(b, () => { f.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); this.renderHub(b.dataset.c); }));
  }
  act(a) {
    if (a === 'campaign') this.startCampaign();
    else if (a === 'quick') this.quick();
    else if (a === 'hub') { this.renderHub('all'); this.show('hub'); this.showcase?.focus('hub'); }
    else if (a === 'garage') { this.renderGarage(); this.show('garage'); this.showcase?.focus('garage'); }
    else if (a === 'settings') { this.show('settings', ['menu']); }
    else if (a === 'back') this.toMenu();
  }
  toMenu() {
    this.stopRun(); this.input.configure('none'); this.input.enabled = false; this.hud.pill('');
    if (!this.showcase) this.buildShowcase();
    this.showcase.focus('menu'); this.audio.setMood(0);
    this.refreshWallet(); this.show('menu');
    const b = Save.d.campaignBest; $('best-campaign').textContent = b ? `Record de campagne : ${fmt(b)} pts` : '';
  }
  refreshWallet() {
    const d = Save.d; $$('#coins,.coins').forEach((e) => (e.textContent = fmt(d.coins)));
    const st = Save.starsTotal(); $$('#stars-total,.stars-total').forEach((e) => (e.textContent = st)); $$('.stars-max').forEach((e) => (e.textContent = GAMES.length * 3));
  }
  addCoins(n) { Save.d.coins += n; Save.d.earned = (Save.d.earned || 0) + Math.max(0, n); Save.save(); this.refreshWallet(); $$('.chip.coin').forEach((c) => { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }); }

  // ---------- vitrine 3D du menu ----------
  buildShowcase() {
    const e = this.engine, rng = makeRng(), th = variantTheme(THEMES[rng.pick(['neon', 'candy', 'space', 'meadow', 'ice'])], rng);
    const root = new THREE.Group(); e.scene.add(root);
    const world = buildWorld(e, th, rng, { clear: 18 }); root.add(world.group);
    root.add(makeArena(th, 7));
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 0.5, 40), new THREE.MeshPhysicalMaterial({ color: th.accents[0], roughness: 0.25, metalness: 0.2, clearcoat: 1 })); ped.position.y = 0.25; ped.castShadow = ped.receiveShadow = true; root.add(ped);
    let robot = makeRobot(Save.d.skin); robot.group.position.y = 0.5; robot.group.scale.setScalar(1.25); root.add(robot.group);
    const orbit = new THREE.Group(); root.add(orbit);
    GEM_COLORS.forEach((c, i) => { const g = makeGem(c, 0.35); const a = (i / 5) * Math.PI * 2; g.position.set(Math.cos(a) * 3.2, 2 + Math.sin(i) * 0.4, Math.sin(a) * 3.2); orbit.add(g); });
    for (let i = 0; i < 6; i++) { const c = makeCoin(); const a = (i / 6) * Math.PI * 2 + 0.3; c.position.set(Math.cos(a) * 5, 1, Math.sin(a) * 5); c.scale.setScalar(0.8); orbit.add(c); }
    const tgt = makeTarget(0.9); tgt.position.set(-4.5, 3.6, -3.5); root.add(tgt);
    const cubes = [0xff4fd8, 0x22e1ff, 0xffd23f].map((c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 0.3, clearcoat: 1, roughness: 0.2 })); m.position.set(4 + i * 0.6, 2.5 + i, -3 + i); m.castShadow = true; root.add(m); return m; });
    let fw = 1.5, t = 0, hop = 0, mode = 'menu';
    const upd = e.add((dt) => {
      t += dt; for (const f of world.anim) f(dt, t);
      orbit.rotation.y += dt * 0.35; orbit.children.forEach((o, i) => { o.rotation.y += dt * 2; o.position.y = (i < 5 ? 2 : 1) + Math.sin(t * 2 + i) * 0.25; });
      tgt.rotation.y = Math.sin(t) * 0.4; tgt.position.y = 3.6 + Math.sin(t * 1.4) * 0.3; tgt.userData.parts.neon.rotation.z += dt * 2; tgt.userData.parts.halo.material.opacity = 0.4 + Math.sin(t * 5) * 0.2;
      cubes.forEach((c, i) => { c.rotation.x += dt * (0.6 + i * 0.3); c.rotation.y += dt * 0.8; c.position.y = 2.5 + i + Math.sin(t * 1.5 + i) * 0.4; });
      hop -= dt; let vy = 0; if (hop < 0) { hop = 2.6; }
      const ph = Math.max(0, hop - 2.1) / 0.5; robot.group.position.y = 0.5 + Math.sin(ph * Math.PI) * 0.9; vy = ph > 0 ? Math.cos(ph * Math.PI) * 6 : 0;
      robot.group.rotation.y = mode === 'garage' ? t * 0.8 : Math.sin(t * 0.6) * 0.6;
      robot.anim(dt, mode === 'garage' ? 0 : 2.5, ph <= 0, vy);
      fw -= dt; if (fw < 0) { fw = 2.2 + Math.random() * 1.5; const a = Math.random() * Math.PI * 2; e.particles.emit('victory', new THREE.Vector3(Math.cos(a) * 9, 3, Math.sin(a) * 9 - 4), 0xffffff, 0.35); }
    });
    e.camOrbit(new THREE.Vector3(0, 1.8, 0), 14, 4.5, 0.12, 48);
    e.rig.curPos.set(0, 30, 40); e.rig.curFov = 70;
    e.setLightCenter(0, 0); e.measuring = false;
    const sc = this.showcase = {
      setSkin: (id) => { root.remove(robot.group); robot = makeRobot(id); robot.group.position.y = 0.5; robot.group.scale.setScalar(1.25); root.add(robot.group); e.particles.emit('bonus', new THREE.Vector3(0, 1.5, 0), robot.accent, 1.2); },
      get mode() { return mode; },
      focus: (m) => { mode = m; const wide = innerWidth > innerHeight * 1.15;
        if (m === 'garage') e.camOrbit(new THREE.Vector3(0, 1.6, 0), 7.5, 2.2, 0.05, 45); else e.camOrbit(new THREE.Vector3(0, 1.8, 0), wide ? 13 : 17, 4.5, 0.12, 48);
        const port = innerHeight > innerWidth;
        this.viewOffset(m === 'menu' && wide ? -0.16 : m === 'garage' ? (port ? 0 : 0.24) : 0, m === 'garage' && port ? 0.24 : 0); },
      dispose: () => { upd(); e.scene.remove(root); disposeTree(root); e.particles.clear(); e.particles.ambient(null); this.showcase = null; this.viewOffset(0); },
    };
    return sc;
  }
  viewOffset(kx, ky = 0) { const c = this.engine.camera, w = innerWidth, h = innerHeight; if (kx || ky) c.setViewOffset(w, h, kx * w, ky * h, w, h); else c.clearViewOffset(); }

  // ---------- hub ----------
  renderHub(cat) {
    const d = Save.d, g = $('grid');
    g.innerHTML = GAMES.filter((x) => cat === 'all' || x.cat === cat).map((x, i) => {
      const s = d.stars[x.id] || 0, b = d.best[x.id], rk = RANK(s, !!d.played[x.id]);
      return `<button class="card" data-id="${x.id}" style="--c1:${CATS[x.cat].color};animation-delay:${i * 0.025}s">${d.played[x.id] ? '' : '<span class="new">NOUVEAU</span>'}
        <span class="ic">${x.icon}</span><small>${CATS[x.cat].name}</small><b>${x.name}</b>
        <span class="st"><span class="rk ${rk}">${rk}</span><span>${b ? fmt(b) : '—'}</span></span></button>`;
    }).join('');
    g.querySelectorAll('.card').forEach((c) => c.addEventListener('click', () => { this.audio.play('click'); const def = byId[c.dataset.id], s = d.stars[def.id] || 0; this.mode = 'single'; this.startGame(def, { difficulty: Math.min(1, 0.45 + s * 0.15 + Math.random() * 0.1) }); }));
  }
  // ---------- garage ----------
  renderGarage() {
    const d = Save.d;
    $('skins').innerHTML = SKINS.map((s) => { const own = d.skins.includes(s.id), on = d.skin === s.id, hex = (c) => '#' + c.toString(16).padStart(6, '0');
      return `<button class="skin ${on ? 'on' : ''} ${own ? '' : 'locked'}" data-id="${s.id}"><span class="sw" style="background:radial-gradient(circle at 35% 30%,#fff,${hex(s.color)} 45%,${hex(s.accent)})"></span>
        <b>${s.name}</b><small>${on ? 'Équipé' : own ? 'Équiper' : `🪙 ${fmt(s.price)}`}</small></button>`; }).join('');
    $('skins').querySelectorAll('.skin').forEach((b) => b.addEventListener('click', () => {
      const s = SKINS.find((x) => x.id === b.dataset.id);
      if (!d.skins.includes(s.id)) { if (d.coins < s.price) { this.audio.play('bad'); toast(`Il te manque ${fmt(s.price - d.coins)} crédits`); return; }
        this.addCoins(-s.price); d.skins.push(s.id); this.audio.play('win'); toast(`${s.name} débloqué !`); }
      else this.audio.play('click');
      d.skin = s.id; Save.save(); this.showcase?.setSkin(s.id); this.renderGarage(); this.checkTrophies();
    }));
    $('trophies').innerHTML = TROPHIES.map((t) => `<div class="trophy ${d.trophies.includes(t.id) ? 'on' : ''}"><i>${t.icon}</i><span>${t.name}</span></div>`).join('');
  }
  checkTrophies() {
    const d = Save.d; for (const t of TROPHIES) if (!d.trophies.includes(t.id) && t.ok(d)) { d.trophies.push(t.id); toast(`${t.icon} Trophée : ${t.name}`); this.audio.play('star', 2); }
    Save.save();
  }

  // ---------- parties ----------
  quick() {
    this.mode = 'quick'; const d = Save.d, last = this.lastQuick;
    const pool = GAMES.filter((g) => g.id !== last).map((g) => ({ g, w: 1 / (1 + (d.played[g.id] || 0)) }));
    let r = Math.random() * pool.reduce((a, b) => a + b.w, 0); let def = pool[0].g; for (const p of pool) { r -= p.w; if (r <= 0) { def = p.g; break; } }
    this.lastQuick = def.id; this.startGame(def, { difficulty: 0.4 + Math.random() * 0.4 });
  }
  startCampaign() {
    const rng = makeRng();
    this.mode = 'campaign';
    this.campaign = { round: 0, total: 8, hearts: 3, score: 0, list: [], perks: { mult: 1, time: 0, shield: 0, lives: 0, combo: 0 }, order: rng.shuffle(GAMES.slice()) };
    this.nextRound();
  }
  nextRound() {
    const c = this.campaign;
    if (c.hearts <= 0 || c.round >= c.total) { this.summary(); return; }
    const def = c.order[c.round], diff = 0.3 + (c.round / (c.total - 1)) * 0.7;
    this.startGame(def, { difficulty: diff, perks: { ...c.perks } });
  }
  startGame(def, opt = {}) {
    if (this.showcase) this.showcase.dispose();
    this.stopRun();
    this.engine.paused = false;
    const run = this.run = new GameRun(this, def, { ...opt, seed: (Math.random() * 2 ** 32) >>> 0, onEnd: (r) => this.onEnd(r) });
    this.input.configure(def.controls, def.action || 'ACTION'); this.input.enabled = false; this.input.clear();
    // carte d'introduction
    const cat = CATS[def.cat];
    $('intro-cat').textContent = cat.name.toUpperCase(); $('intro').style.setProperty('--c1', cat.color);
    $('intro-icon').textContent = def.icon; $('intro-name').textContent = def.name; $('intro-desc').textContent = def.desc;
    const touch = this.input.touchUI, ctl = def.hint ? [...def.hint] : [];
    if (def.controls.includes('move')) ctl.push(touch ? '🕹️ Joystick : se déplacer' : '⌨️ ZQSD / WASD / flèches');
    if (def.controls.includes('action')) ctl.push(touch ? `🔘 Bouton : ${(def.action || 'action').toLowerCase()}` : `␣ Espace : ${(def.action || 'action').toLowerCase()}`);
    if (def.controls.includes('tap') && !def.hint) ctl.push(touch ? '👆 Touche l\'écran' : '🖱️ Clic' + (def.id === 'rotate' ? ' ou flèches' : '') + (['align', 'reaction', 'stack'].includes(def.id) ? ' ou Espace' : ''));
    $('intro-ctrl').innerHTML = ctl.map((x) => `<li>${x}</li>`).join('');
    const extra = [def.time ? `${def.time + (opt.perks?.time || 0)} s` : '', run.maxLives ? `${run.maxLives} vie${run.maxLives > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ');
    $('intro-goal').textContent = `Objectif : ${def.goal}${extra ? ' · ' + extra : ''}`;
    $('btn-restart').style.display = this.mode === 'campaign' ? 'none' : '';
    this.show('intro', ['hud']); $('hud').classList.add('show');
    if (this.mode === 'campaign') { const c = this.campaign; this.hud.pill(`Manche ${c.round + 1}/${c.total} · Vies ${'▮'.repeat(c.hearts)} · ${fmt(c.score)} pts${c.perks.mult > 1 ? ` · x${c.perks.mult}` : ''}`); } else this.hud.pill('');
    this.audio.setMood(1); this.audio.play('whoosh');
  }
  go() {
    this.audio.ensure();
    $('intro').classList.remove('show');
    this.input.clear(); this.input.enabled = true; this.engine.measuring = true;
    this.run.begin();
  }
  pause() { if (!this.run || this.run.state === 'end') return; this.engine.paused = true; this.input.clear(); this.show('pause', ['hud']); }
  resume() { this.engine.paused = false; this.engine.clock.getDelta(); $('pause').classList.remove('show'); this.input.clear(); }
  stopRun() { if (this.run) { this.run.dispose(); this.run = null; } this.engine.measuring = false; $('touch').classList.remove('show'); }
  onEnd(r) {
    if (!this.run || this.run.result !== r) return;
    this.input.enabled = false; this.input.configure('none'); this.engine.measuring = false;
    const d = Save.d, def = this.run.def;
    d.totalGames++; d.played[def.id] = (d.played[def.id] || 0) + 1;
    const isRec = r.score > (d.best[def.id] || 0); if (isRec) d.best[def.id] = r.score;
    const newStars = Math.max(0, r.stars - (d.stars[def.id] || 0)); d.stars[def.id] = Math.max(d.stars[def.id] || 0, r.stars);
    d.bestCombo = Math.max(d.bestCombo || 0, r.bestCombo);
    const coins = Math.round(r.score / 10) + r.stars * 15 + newStars * 25;
    this.addCoins(coins);
    // panneau de résultat
    $('res-title').textContent = r.ok ? (r.stars === 3 ? 'Rang S · Parfait' : 'Mission accomplie') : 'Mission échouée';
    const rk = RANK(r.ok ? r.stars : 0), re = $('res-rank'); re.className = `res-rank ${rk}`; re.textContent = rk;
    setTimeout(() => { re.classList.add('on'); this.audio.play('star', r.stars); if (r.ok) screenFlash(rk === 'S' ? '#ffd23f' : '#22e1ff', 0.18); }, 500);
    const el = $('res-score'); let t0 = performance.now();
    const count = () => { const k = Math.min(1, (performance.now() - t0) / 900); el.textContent = fmt(r.score * easeOutCubic(k)); if (k < 1) requestAnimationFrame(count); }; count();
    $('res-best').textContent = isRec ? '🏅 Nouveau record !' : `Record : ${fmt(d.best[def.id] || 0)}`; $('res-best').classList.toggle('rec', isRec);
    const rw = [`🪙 +${coins} crédits`]; if (r.bestCombo >= 3) rw.push(`🔥 Combo max ${r.bestCombo}`); if (newStars) rw.push(`◆ +${newStars} maîtrise`);
    $('res-rewards').innerHTML = rw.map((x, i) => `<span style="animation-delay:${0.9 + i * 0.12}s">${x}</span>`).join('');
    const btns = $('res-btns'); btns.innerHTML = '';
    const add = (txt, cls, fn) => { const b = document.createElement('button'); b.className = `btn ${cls}`; b.textContent = txt; b.onclick = () => { this.audio.play('click'); fn(); }; btns.appendChild(b); };
    if (this.mode === 'campaign') {
      const c = this.campaign; c.score += r.score; c.list.push({ def, r }); if (!r.ok) c.hearts--; c.round++;
      const done = c.hearts <= 0 || c.round >= c.total;
      if (!r.ok) rw.push(c.hearts > 0 ? `Il reste ${c.hearts} vie${c.hearts > 1 ? 's' : ''}` : 'Plus aucune vie');
      $('res-rewards').innerHTML = rw.map((x, i) => `<span style="animation-delay:${0.9 + i * 0.12}s">${x}</span>`).join('');
      add(done ? 'Voir le bilan' : 'Manche suivante', 'btn-lg btn-primary pulse', () => { if (!done && c.round % 2 === 0) this.perks(); else this.nextRound(); });
      add('Abandonner', 'btn-md btn-glass', () => { this.campaign = null; this.toMenu(); });
    } else {
      if (this.mode === 'quick') { add('Épreuve suivante', 'btn-lg btn-primary pulse', () => this.quick()); add('Rejouer', 'btn-md btn-glass', () => this.startGame(def, this.run.opt)); }
      else { add('Rejouer', 'btn-lg btn-primary pulse', () => this.startGame(def, { difficulty: Math.min(1, 0.45 + (d.stars[def.id] || 0) * 0.15 + Math.random() * 0.1) })); add('Épreuve au hasard', 'btn-md btn-glass', () => this.quick()); }
      add('Menu', 'btn-md btn-glass', () => this.toMenu());
    }
    Save.save(); this.checkTrophies();
    this.show('result', ['hud']);
  }
  perks() {
    const c = this.campaign, rng = makeRng(), opts = rng.shuffle(PERKS.slice()).slice(0, 3);
    $('perks-sub').textContent = `Manche ${c.round + 1}/${c.total} à venir · Vies ${'▮'.repeat(c.hearts)} · ${fmt(c.score)} pts`;
    $('perk-list').innerHTML = opts.map((p) => `<button class="perk" data-id="${p.id}"><i>${p.icon}</i><b>${p.name}</b><small>${p.desc}</small></button>`).join('');
    $('perk-list').querySelectorAll('.perk').forEach((b) => b.addEventListener('click', () => {
      const p = PERKS.find((x) => x.id === b.dataset.id); p.apply(c, this); this.audio.play('power'); screenFlash('#ffd23f', 0.3); toast(`${p.icon} ${p.name}`);
      setTimeout(() => this.nextRound(), 250);
    }));
    this.show('perks', ['hud']);
  }
  summary() {
    const c = this.campaign, d = Save.d, win = c.hearts > 0;
    const total = Math.round(c.score), rec = total > d.campaignBest; if (rec) d.campaignBest = total; if (win) d.campaignWins++;
    const coins = Math.round(total / 6) + (win ? 300 : 0); this.addCoins(coins);
    $('sum-title').textContent = win ? 'Campagne réussie' : 'Campagne terminée';
    let t0 = performance.now(); const el = $('sum-score');
    const count = () => { const k = Math.min(1, (performance.now() - t0) / 1200); el.textContent = fmt(total * easeOutCubic(k)); if (k < 1) requestAnimationFrame(count); }; count();
    $('sum-best').textContent = rec ? '🏅 Nouveau record de campagne !' : `Record : ${fmt(d.campaignBest)}`;
    $('sum-list').innerHTML = c.list.map(({ def, r }) => `<li>${def.name} · rang ${RANK(r.ok ? r.stars : 0)}<em>${fmt(r.score)}</em></li>`).join('');
    $('sum-rewards').innerHTML = [`🪙 +${coins} crédits`, win ? 'Victoire' : `Manches jouées : ${c.list.length}`].map((x) => `<span>${x}</span>`).join('');
    Save.save(); this.checkTrophies();
    if (win) { this.audio.play('win'); this.engine.particles.emit('victory', this.engine.rig.curLook.clone(), 0xffffff, 1.5); }
    this.hud.pill(''); this.show('summary', ['hud']);
    this.campaign = null; this.mode = null;
  }
}

try { window.app = new App(); }
catch (err) {
  console.error(err);
  document.body.insertAdjacentHTML('beforeend', `<div style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:30px;text-align:center;font-family:sans-serif;color:#fff;background:#0b0820;z-index:99">Impossible de démarrer la 3D sur cet appareil (WebGL indisponible).<br>Essaie avec un navigateur récent.</div>`);
}
