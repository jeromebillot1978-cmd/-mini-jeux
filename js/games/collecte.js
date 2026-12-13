// COLLECTE : Pièces, Gemmes, Cristaux
import { THREE, V3, TAU, arenaCam, pool, dist2, randInDisk, groundRing, groundDisc, makeArena, makeCoin, makeGem, GEM_COLORS, makeCrystal, makeArrow, makeEnemy, glowSprite, mat, mesh } from './kit.js';

function makeSaw() {
  const g = new THREE.Group(), m = mat(0xd8dde6, { metal: 1, rough: 0.2 });
  const d = mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.12, 24), m); g.add(d);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, t = mesh(new THREE.ConeGeometry(0.16, 0.4, 4), m); t.position.set(Math.cos(a) * 0.98, 0, Math.sin(a) * 0.98); t.rotation.set(0, -a, -Math.PI / 2); g.add(t); }
  const hub = mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.2, 16), mat(0xff3d6e, { emissive: 0xff3d6e, ei: 1.5 })); g.add(hub);
  g.add(glowSprite(0xff3d6e, 2.6, 0.35)); return g;
}

// ---------------------------------------------------------------- PIÈCES
export const coins = {
  id: 'coins', name: 'Rush de crédits', cat: 'collecte', icon: '🪙', desc: 'Enchaîne les crédits pour faire grimper le multiplicateur. Saute par-dessus les scies circulaires.',
  controls: 'move+action', action: 'SAUT', themes: ['meadow', 'desert', 'candy', 'neon'], time: 40, timeout: 'score', lives: 3, par: 3200, goal: 'Ramasse un maximum de crédits',
  setup(ctx) {
    const { rng, diff, fx } = ctx, R = 13;
    ctx.add(makeArena(ctx.theme, R + 0.6));
    const p = ctx.player({ bounds: { r: R - 0.3 }, speed: 8, jump: 10.5 });
    const cam = arenaCam(ctx, p.pos, { h: 14, d: 12 });
    const cs = pool(makeCoin, 40, ctx);
    const saws = Array.from({ length: 2 + Math.round(diff * 2) }, () => { const s = makeSaw(); ctx.add(s); const [x, z] = randInDisk(rng, R - 3, 5); s.position.set(x, 0.55, z); const a = rng() * TAU; s.userData.v = V3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(3 + diff * 2.5); return s; });
    const mag = makeGem(0x22e1ff, 0.45); mag.visible = false; ctx.add(mag);
    let chain = 0, magnet = 0, magT = 10;
    const pattern = () => {
      const [cx, cz] = randInDisk(rng, R - 3.5); const k = rng.int(0, 3), out = [];
      if (k === 0) { const a = rng() * TAU; for (let i = 0; i < 7; i++) out.push([cx + Math.cos(a) * (i - 3) * 1.3, cz + Math.sin(a) * (i - 3) * 1.3]); }
      else if (k === 1) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; out.push([cx + Math.cos(a) * 2.2, cz + Math.sin(a) * 2.2]); }
      else if (k === 2) for (let i = 0; i < 9; i++) { const a = i * 0.8, r = 0.4 + i * 0.3; out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
      else for (let i = 0; i < 6; i++) out.push([cx + (i % 3 - 1) * 1.5, cz + (Math.floor(i / 3) - 0.5) * 1.5]);
      out.forEach(([x, z], i) => { const l = Math.hypot(x, z); if (l > R - 1) { x *= (R - 1) / l; z *= (R - 1) / l; } const c = cs.get(); if (!c) return;
        const big = rng.chance(0.06); c.position.set(x, 1, z); c.userData.big = big; c.userData.pop = -i * 0.06; c.scale.setScalar(0.001); c.userData.s = big ? 1.6 : 1; });
    };
    pattern(); pattern();
    return {
      update(dt) {
        cam(); p.update(dt);
        if (cs.count() < 10) pattern();
        if (chain > 0) { chain -= dt; if (chain <= 0) ctx.breakCombo(); }
        magT -= dt; if (!mag.visible && magT < 0) { const [x, z] = randInDisk(rng, R - 2); mag.position.set(x, 1, z); mag.visible = true; }
        if (mag.visible) { mag.rotation.y += dt * 3; if (dist2(mag.position, p.pos) < 1.2) { mag.visible = false; magT = 12; magnet = 5; ctx.sfx('power'); ctx.msg('AIMANT', true); fx.emit('bonus', p.pos, 0x22e1ff); } }
        if (magnet > 0) { magnet -= dt; if (Math.random() < 0.5) fx.emit('trail', p.pos.clone().setY(1.2), 0x22e1ff); }
        cs.each((c) => {
          const u = c.userData; if (u.pop < 1) { u.pop += dt * 4; c.scale.setScalar(Math.max(0.001, Math.min(1, u.pop)) * u.s); }
          c.rotation.y += dt * 4; c.position.y = 1 + Math.sin(ctx.time * 3 + c.position.x) * 0.15;
          const d = c.position.distanceTo(p.pos.clone().setY(p.pos.y + 0.8));
          if (magnet > 0 && d < 6) c.position.lerp(p.pos.clone().setY(1), Math.min(1, dt * 6));
          if (d < 1.1 * u.s) { cs.free(c); chain = 1.6; ctx.combo(c.position); ctx.score(u.big ? 100 : 20, c.position, { quiet: !u.big }); ctx.sfx('coin', ctx.comboN % 14); fx.emit('sparks', c.position, 0xffd23f, u.big ? 1 : 0.35); }
        });
        for (const s of saws) {
          s.position.addScaledVector(s.userData.v, dt); s.rotation.y += dt * 12;
          const l = Math.hypot(s.position.x, s.position.z); if (l > R - 1) { const n = V3(s.position.x / l, 0, s.position.z / l); s.userData.v.reflect(n); s.position.x = n.x * (R - 1.05); s.position.z = n.z * (R - 1.05); fx.emit('sparks', s.position, 0xffd23f, 0.4); ctx.sfx('zap'); }
          if (Math.random() < 0.3) fx.emit('trail', s.position, 0xffa040);
          if (dist2(s.position, p.pos) < 1.2 && p.pos.y < 0.8 && p.inv <= 0) { p.knock(p.pos.x - s.position.x, p.pos.z - s.position.z, 9, 6); p.inv = 1.3; ctx.hurt(p.pos.clone().setY(1)); }
        }
      },
    };
  },
};

// ---------------------------------------------------------------- GEMMES
export const gems = {
  id: 'gems', name: 'Chasse aux gemmes', cat: 'collecte', icon: '💎', desc: 'Des gemmes tombent du ciel : intercepte-les avant l\'impact. Trois de la même couleur d\'affilée = bonus.',
  controls: 'move+action', action: 'SAUT', themes: ['ice', 'candy', 'space', 'meadow', 'neon'], time: 40, timeout: 'score', lives: 3, par: 2600, goal: 'Attrape un maximum de gemmes',
  setup(ctx) {
    const { rng, diff, fx } = ctx, R = 11;
    ctx.add(makeArena(ctx.theme, R + 0.6));
    const p = ctx.player({ bounds: { r: R - 0.3 }, speed: 8.2, jump: 10 });
    const cam = arenaCam(ctx, p.pos, { h: 15, d: 11, f: 0.4 });
    const gs = pool(() => { const g = new THREE.Group(); const gem = makeGem(GEM_COLORS[0], 0.5); g.add(gem); const sh = groundDisc(0xffffff, 1, 0.3); g.userData.sh = sh; g.userData.gem = gem; ctx.add(sh); sh.visible = false; return g; }, 14, ctx);
    const rocks = pool(() => { const g = makeEnemy(0x3a2a2a, true); const tel = groundRing(0xff2040, 1.2, 0.2); ctx.add(tel); tel.visible = false; g.userData.tel = tel; return g; }, 5, ctx);
    let spawnT = 0.5, rockT = 4, last = -1, streak = 0;
    const spawn = () => {
      const g = gs.get(); if (!g) return; const [x, z] = randInDisk(rng, R - 1.5); const ci = rng.int(0, 4), u = g.userData;
      u.ci = ci; u.vy = -(5 + diff * 3 + ctx.time / 15) * rng.range(0.85, 1.15); g.position.set(x, 14, z);
      u.gem.children[0].material = mat(GEM_COLORS[ci], { rough: 0.05, clearcoat: 1, iri: 0.7, emissive: GEM_COLORS[ci], ei: 0.35, flat: true }); u.gem.children[1].material.color.set(GEM_COLORS[ci]);
      u.sh.visible = true; u.sh.position.set(x, 0.03, z); u.sh.material.color.set(GEM_COLORS[ci]);
    };
    return {
      update(dt) {
        cam(); p.update(dt);
        spawnT -= dt; if (spawnT < 0) { spawn(); spawnT = rng.range(0.55, 0.95) * (1 - diff * 0.3) * Math.max(0.55, 1 - ctx.time / 80); }
        rockT -= dt; if (rockT < 0) { rockT = rng.range(2.2, 4) - diff; const r = rocks.get(); if (r) { const ang = rng() * TAU, d = rng.range(0, 3); r.position.set(p.pos.x + Math.cos(ang) * d, 16, p.pos.z + Math.sin(ang) * d); const l = Math.hypot(r.position.x, r.position.z); if (l > R - 1) r.position.multiplyScalar((R - 1) / l).setY(16); r.userData.vy = -12; r.userData.tel.visible = true; r.userData.tel.position.set(r.position.x, 0.04, r.position.z); } }
        gs.each((g) => {
          const u = g.userData; g.position.y += u.vy * dt; g.rotation.y += dt * 3;
          const k = 1 - g.position.y / 14; u.sh.scale.setScalar(0.3 + k * 0.8); u.sh.material.opacity = 0.15 + k * 0.4;
          if (g.position.y < 2.4 && dist2(g.position, p.pos) < 1.2 && Math.abs(g.position.y - (p.pos.y + 1)) < 1.6) {
            gs.free(g); u.sh.visible = false; ctx.combo(g.position); ctx.score(40, g.position); ctx.sfx('gem'); fx.emit('burst', g.position, GEM_COLORS[u.ci], 0.4);
            if (u.ci === last) { streak++; if (streak >= 3) { streak = 0; last = -1; ctx.score(150, g.position.clone().setY(3)); ctx.float('TRIPLÉ !', g.position.clone().setY(4), '#ff8ae6', 26); fx.emit('bonus', p.pos, GEM_COLORS[u.ci]); } } else { last = u.ci; streak = 1; }
            return;
          }
          if (g.position.y < 0.4) { gs.free(g); u.sh.visible = false; fx.emit('shatter', g.position, GEM_COLORS[u.ci], 0.8); ctx.sfx('pop', 1); ctx.breakCombo(); }
        });
        rocks.each((r) => {
          const u = r.userData; u.vy -= 10 * dt; r.position.y += u.vy * dt; r.rotation.x += dt * 4; fx.emit('trail', r.position.clone().setY(r.position.y + 0.6), 0xff6a20);
          u.tel.scale.setScalar(1 + Math.sin(ctx.time * 20) * 0.08);
          if (r.position.y <= 0.2) { rocks.free(r); u.tel.visible = false; ctx.boom(r.position.clone().setY(0.5), 0xff6a20, 0.8);
            if (dist2(r.position, p.pos) < 1.6 && p.inv <= 0) { p.knock(p.pos.x - r.position.x, p.pos.z - r.position.z, 8, 6); p.inv = 1.2; ctx.hurt(p.pos.clone().setY(1)); } }
        });
      },
    };
  },
};

// ---------------------------------------------------------------- CRISTAUX
export const crystals = {
  id: 'crystals', name: 'Mine de cristaux', cat: 'collecte', icon: '🔮', desc: 'Explore la caverne obscure avec ta lampe. Maintiens le bouton près d\'un cristal pour le miner.',
  controls: 'move+action', action: 'MINER', themes: ['neon', 'lava', 'space'], time: 60, timeout: 'score', lives: 3, par: 2000, goal: 'Mine tous les cristaux',
  setup(ctx) {
    const { rng, diff, fx, e } = ctx, R = 14;
    ctx.add(makeArena(ctx.theme, R + 0.6));
    e.hemi.intensity *= 0.3; e.key.intensity *= 0.35; e.amb.intensity = 0.05; e.fill1.intensity *= 0.4; e.fill2.intensity *= 0.4;
    const pillars = []; for (let i = 0; i < 8; i++) { const [x, z] = randInDisk(rng, R - 3, 4); const r = rng.range(0.7, 1.3); const m = mesh(new THREE.CylinderGeometry(r * 0.6, r, 6, 7), mat(ctx.theme.rock, { flat: true, rough: 0.9 })); m.position.set(x, 3, z); ctx.add(m); pillars.push({ x, z, r }); }
    const p = ctx.player({ bounds: { r: R - 0.3 }, speed: 7, canJump: false });
    const lamp = new THREE.PointLight(0xffe6c0, 45, 13, 1.5); lamp.castShadow = false; ctx.add(lamp);
    const cam = arenaCam(ctx, p.pos, { h: 12, d: 9, f: 0.7 });
    const N = Math.round(6 + diff * 3), cr = [];
    const cols = [0x9b6bff, 0x22e1ff, 0xff4fd8, 0x3dffa8];
    for (let i = 0; i < N; i++) { let x, z, ok, tries = 0; do { [x, z] = randInDisk(rng, R - 1.5, 4); ok = !cr.some((c) => Math.hypot(c.x - x, c.z - z) < 4) && !pillars.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 1.5); } while (!ok && ++tries < 40);
      const c = cols[i % cols.length], g = makeCrystal(c, rng); g.position.set(x, 0, z); g.scale.setScalar(1.3); ctx.add(g);
      const ring = groundRing(c, 1.6, 0.16); ring.position.set(x, 0.04, z); ring.scale.setScalar(0.001); ctx.add(ring);
      const pl = e.mobile ? { intensity: 0 } : new THREE.PointLight(c, 6, 6); if (pl.isLight) { pl.position.set(x, 1.5, z); ctx.add(pl); }
      cr.push({ x, z, g, ring, pl, prog: 0, done: false, c }); }
    const arrow = makeArrow(0xffd23f); ctx.add(arrow);
    const rocks = pool(() => { const g = mesh(new THREE.ConeGeometry(0.5, 1.6, 6), mat(ctx.theme.rock, { flat: true })); g.rotation.x = Math.PI; const t = groundRing(0xff2040, 1.1, 0.18); ctx.add(t); t.visible = false; g.userData.tel = t; return g; }, 4, ctx);
    let mined = 0, rockT = 3, tick = 0, startT = 0;
    return {
      start() { startT = ctx.time; },
      update(dt) {
        cam(); p.update(dt); lamp.position.set(p.pos.x, 2.6, p.pos.z);
        for (const q of pillars) { const dx = p.pos.x - q.x, dz = p.pos.z - q.z, l = Math.hypot(dx, dz); if (l < q.r + 0.45) { p.pos.x = q.x + dx / l * (q.r + 0.45); p.pos.z = q.z + dz / l * (q.r + 0.45); } }
        let near = null, nd = 1e9;
        for (const c of cr) { if (c.done) continue; const d = Math.hypot(c.x - p.pos.x, c.z - p.pos.z);
          if (d < nd) { nd = d; near = c; }
          c.g.rotation.y += dt * 0.3; c.pl.intensity = 4 + Math.sin(ctx.time * 3 + c.x) * 2;
          if (d < 1.9 && ctx.input.action) { c.prog += dt / (1.1 + diff * 0.4); tick -= dt; if (tick < 0) { tick = 0.1; ctx.sfx('mine', Math.floor(c.prog * 8)); fx.emit('sparks', c.g.position.clone().setY(0.8), c.c, 0.25); c.g.position.x = c.x + (Math.random() - 0.5) * 0.08; ctx.vibrate(8); } }
          else c.prog = Math.max(0, c.prog - dt * 0.3);
          c.ring.scale.setScalar(Math.max(0.001, c.prog)); c.ring.material.opacity = 0.5 + c.prog * 0.5;
          if (c.prog >= 1) { c.done = true; mined++; c.g.visible = false; c.ring.visible = false; c.pl.intensity = 0;
            const pos = V3(c.x, 1, c.z); fx.emit('shatter', pos, c.c, 1.5); fx.emit('burst', pos, c.c, 0.8); ctx.sfx('gem'); ctx.cam.shake(0.15);
            const fast = Math.max(0, 12 - (ctx.time - startT)); startT = ctx.time; ctx.combo(pos); ctx.score(150 + Math.round(fast * 10), pos.clone().setY(2.5));
            if (fast <= 0) ctx.breakCombo();
            if (mined === N) { ctx.score(Math.round(ctx.left * 15), pos.clone().setY(3.5), { noMult: true }); ctx.end(true); } }
        }
        if (near) { arrow.visible = nd > 2.5; arrow.position.set(p.pos.x, 2.6, p.pos.z); arrow.lookAt(near.x, 2.6, near.z); arrow.rotateY(Math.PI); arrow.position.add(V3(near.x - p.pos.x, 0, near.z - p.pos.z).normalize().multiplyScalar(1.1)); }
        rockT -= dt; if (rockT < 0) { rockT = rng.range(2, 3.4) - diff * 0.8; const r = rocks.get(); if (r) { r.position.set(p.pos.x + rng.range(-1.5, 1.5), 12, p.pos.z + rng.range(-1.5, 1.5)); r.userData.vy = 0; r.userData.wait = 0.9; r.userData.tel.visible = true; r.userData.tel.position.set(r.position.x, 0.05, r.position.z); } }
        rocks.each((r) => { const u = r.userData; if (u.wait > 0) { u.wait -= dt; u.tel.material.opacity = Math.sin(ctx.time * 25) > 0 ? 1 : 0.3; return; }
          u.vy -= 30 * dt; r.position.y += u.vy * dt;
          if (r.position.y < 0.8) { rocks.free(r); u.tel.visible = false; ctx.boom(r.position.clone().setY(0.4), 0xaa8866, 0.6); if (dist2(r.position, p.pos) < 1.2) { p.inv = 1; ctx.hurt(p.pos.clone().setY(1)); } } });
        ctx.progress(`🔮 ${mined} / ${N}`);
      },
    };
  },
};
