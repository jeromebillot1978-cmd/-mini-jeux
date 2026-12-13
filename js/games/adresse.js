// ADRESSE : Plateformes mouvantes, Sauts de précision, Parcours d'équilibre
import { THREE, V3, TAU, pool, makeBlock, makeCoin, makeGem, GEM_COLORS, makeRobot, groundDisc, groundRing, glowSprite, mat, mesh } from './kit.js';

// ---------------------------------------------------------------- PLATEFORMES MOUVANTES
export const platforms = {
  id: 'platforms', name: 'Plateformes mouvantes', cat: 'adresse', icon: '🪜', desc: 'Saute de plateforme en plateforme au-dessus du vide. Certaines bougent, d\'autres s\'effondrent !',
  controls: 'move+action', action: 'SAUT', themes: ['lava', 'candy', 'space', 'meadow'], time: 75, timeout: 'lose', lives: 3, par: 1600, goal: 'Atteins la plateforme d\'arrivée',
  world: () => ({ low: true, clear: 40, center: [0, -30] }),
  setup(ctx) {
    const { rng, diff, fx } = ctx;
    const TYPES = { static: 0xffffff, slide: 0x22e1ff, lift: 0x3dffa8, fwd: 0xb17cff, fall: 0xff7a3d, bounce: 0xff4fd8 };
    const plats = [];
    const add = (type, x, y, z, w, d) => {
      const g = makeBlock(ctx.theme, w, 0.7, d, { accent: false });
      if (type !== 'static') { const e = mesh(new THREE.BoxGeometry(w + 0.06, 0.12, d + 0.06), mat(TYPES[type], { emissive: TYPES[type], ei: 2 }), { cast: false }); e.position.y = -0.1; g.add(e); }
      if (type === 'bounce') { const pad = mesh(new THREE.CylinderGeometry(0.8, 0.9, 0.2, 20), mat(0xff4fd8, { emissive: 0xff4fd8, ei: 1, clearcoat: 1 })); pad.position.y = 0.1; g.add(pad); }
      g.position.set(x, y, z); ctx.add(g);
      const pl = { type, g, w, d, base: V3(x, y, z), prev: V3(x, y, z), ph: rng() * TAU, sp: rng.range(0.8, 1.3) * (1 + diff * 0.5), amp: rng.range(1.8, 3), t: 0, down: false };
      plats.push(pl); return pl;
    };
    const start = add('static', 0, 0, 0, 5, 5);
    let z = 0, x = 0, y = 0; const N = Math.round(9 + diff * 5);
    const pool2 = ['slide', 'lift', 'fwd', 'fall', 'bounce', 'static', 'slide', 'fall'];
    for (let i = 0; i < N; i++) {
      const type = i < 2 ? rng.pick(['static', 'slide']) : rng.pick(pool2);
      z -= rng.range(4.2, 5.2) + (type === 'fwd' ? 1.5 : 0); x = Math.max(-4, Math.min(4, x + rng.range(-2.5, 2.5))); y = Math.max(-1, Math.min(3, y + rng.range(-0.8, 1)));
      const s = type === 'fall' ? 2.6 : rng.range(2.4, 3.2) * (1 - diff * 0.15);
      add(type, x, y, z, s, s);
      if (type === 'bounce') { z -= 6.5; y += 2.5; add('static', x, y, z, 3, 3); }
    }
    const goal = add('static', 0, y, z - 6, 6, 6);
    const flag = new THREE.Group(); flag.position.set(0, y, z - 6); ctx.add(flag);
    const arch = mesh(new THREE.TorusGeometry(2.4, 0.2, 12, 40, Math.PI), mat(0xffd23f, { emissive: 0xffb000, ei: 1.5, metal: 0.6, rough: 0.2 })); flag.add(arch);
    flag.add(groundDisc(0xffd23f, 2.4, 0.3)); const gs = glowSprite(0xffd23f, 6, 0.4); gs.position.y = 1.5; flag.add(gs);
    const coins = pool(makeCoin, 20, ctx);
    plats.forEach((pl, i) => { if (i && pl !== goal && rng.chance(0.6)) { const c = coins.get(); if (c) { c.position.copy(pl.base).setY(pl.base.y + 1.2); c.userData.pl = pl; } } });
    let cur = start, safe = start;
    const groundAt = (px, pz, py) => { let best = null; for (const pl of plats) { if (pl.down) continue; const P = pl.g.position;
      if (Math.abs(px - P.x) < pl.w / 2 + 0.15 && Math.abs(pz - P.z) < pl.d / 2 + 0.15 && py >= P.y - 0.7 && (best === null || P.y > best)) { best = P.y; cur = pl; } } return best; };
    const p = ctx.player({ start: V3(0, 0, 0.5), speed: 6.5, jump: 10.8, ground: groundAt,
      onFall: () => { ctx.hurt(null); if (ctx.lives > 0) ctx.after(0.5, () => { p.pos.copy(safe.g.position).setY(safe.g.position.y + 2); p.vel.set(0, 0, 0); p.fell = false; p.inv = 1.2; }); } });
    ctx.cam.follow(p.mesh, V3(0, 7, 9.5), V3(0, 0.5, -5), { k: 4, fov: 55, cut: true }); ctx.focus = p.pos;
    let wasGround = true, landed = new Set([start]);
    return {
      update(dt) {
        const t = ctx.time;
        for (const pl of plats) {
          pl.prev.copy(pl.g.position); const P = pl.g.position, s = Math.sin(t * pl.sp + pl.ph);
          if (pl.type === 'slide') P.x = pl.base.x + s * pl.amp;
          else if (pl.type === 'lift') P.y = pl.base.y + (s * 0.5 + 0.5) * 2.2;
          else if (pl.type === 'fwd') P.z = pl.base.z + s * 1.6;
          else if (pl.type === 'fall' && pl.t > 0) { pl.t += dt; if (pl.t < 0.8) { P.x = pl.base.x + Math.sin(t * 60) * 0.06; } else { pl.down = true; P.y -= dt * 12; if (pl.t > 3.5) { pl.t = 0; pl.down = false; P.copy(pl.base); fx.emit('bonus', P, 0xff7a3d, 0.5); } } }
        }
        if (p.onGround && cur && !cur.down) p.pos.add(V3().subVectors(cur.g.position, cur.prev));
        p.update(dt); ctx.light(p.pos.x, p.pos.z);
        if (p.onGround && !wasGround && cur) {
          if (cur.type === 'bounce') { p.jump(17); fx.emit('ring', cur.g.position, 0xff4fd8, 0.4); ctx.sfx('power'); }
          if (cur.type === 'fall' && !cur.t) { cur.t = 0.001; ctx.sfx('zap'); }
          if (cur.type !== 'fall' && cur.type !== 'bounce') safe = cur;
          if (!landed.has(cur)) { landed.add(cur); ctx.combo(p.pos); ctx.score(30, p.pos.clone().setY(p.pos.y + 2)); }
        }
        wasGround = p.onGround;
        coins.each((c) => { const pl = c.userData.pl; c.position.set(pl.g.position.x, pl.g.position.y + 1.2 + Math.sin(t * 3) * 0.15, pl.g.position.z); c.rotation.y += dt * 4;
          if (p.pos.distanceTo(c.position) < 1.4) { coins.free(c); ctx.score(50, c.position, { quiet: true }); ctx.sfx('coin', 4); fx.emit('sparks', c.position, 0xffd23f, 0.5); } });
        arch.rotation.y = Math.sin(t) * 0.2;
        ctx.progress(`${landed.size - 1} / ${plats.length - 1}`);
        if (cur === goal && p.onGround) { ctx.score(400 + Math.round(ctx.left * 12), p.pos.clone().setY(p.pos.y + 2.5), { noMult: true }); ctx.end(true); }
      },
    };
  },
};

// ---------------------------------------------------------------- SAUTS DE PRÉCISION
export const precision = {
  id: 'precision', name: 'Sauts de précision', cat: 'adresse', icon: '🎚️', desc: 'Maintiens pour charger ton saut, relâche pour atterrir pile au centre du pilier suivant.',
  controls: 'action', action: 'MAINTIENS', themes: ['desert', 'neon', 'meadow', 'space', 'lava'], time: 0, lives: 3, par: 1600, goal: 'Franchis tous les piliers',
  world: () => ({ low: true, clear: 40, center: [0, -30] }),
  setup(ctx) {
    const { rng, diff, fx } = ctx;
    const N = 12, pil = []; let z = 0, y = 0;
    for (let i = 0; i < N; i++) {
      const r = i === 0 ? 1.6 : Math.max(0.6, 1.45 - i * 0.06 - diff * 0.3);
      if (i) { z -= rng.range(3, 5.2 + diff * 1.6); y = Math.max(-1.5, Math.min(2.5, y + rng.range(-1, 1))); }
      const g = new THREE.Group(); g.position.set(0, y, z);
      const col = mesh(new THREE.CylinderGeometry(r, r * 1.15, 30, 28), mat(ctx.theme.floorSide, { rough: 0.6 })); col.position.y = -15; g.add(col);
      const top = mesh(new THREE.CylinderGeometry(r, r, 0.12, 28), mat(ctx.theme.floor[0], { rough: 0.4 })); top.position.y = -0.06; g.add(top);
      const eye = groundDisc(0xffd23f, r * 0.3, 0.9); eye.position.y = 0.01; g.add(eye);
      const rim = groundRing(ctx.theme.accents[i % 2], r, 0.08); rim.position.y = 0.02; g.add(rim);
      ctx.add(g); pil.push({ g, r, done: i === 0 });
    }
    let idx = 0, charge = 0, dirC = 1, charging = false, vz = 0;
    const T = (2 * 9) / 28, MAXD = 9.5;
    const groundAt = (x, zz, yy) => { for (const p of pil) { const P = p.g.position; if (Math.hypot(x - P.x, zz - P.z) < p.r + 0.15 && yy >= P.y - 0.7) return P.y; } return null; };
    const p = ctx.player({ speed: 0, canJump: false, acc: 30, air: 1, ground: groundAt, drive: () => ({ x: -p.pos.x * 4, z: p.onGround ? 0 : vz }), face: Math.PI, animSpeed: () => 0,
      onFall: () => { ctx.hurt(null); ctx.breakCombo(); if (ctx.lives > 0) ctx.after(0.5, () => { const P = pil[idx].g.position; p.pos.copy(P).setY(P.y + 2); p.vel.set(0, 0, 0); vz = 0; p.fell = false; }); } });
    ctx.cam.follow(p.mesh, V3(7.5, 4.5, 1.5), V3(0, 0, -3.2), { k: 3.5, fov: 55, cut: true }); ctx.focus = p.pos;
    const marker = groundRing(0xffffff, 0.35, 0.1); ctx.add(marker);
    const bar = groundRing(0x22e1ff, 1.1, 0.14); ctx.add(bar);
    let wasG = true;
    return {
      update(dt) {
        const inp = ctx.input;
        if (p.onGround && inp.pressed) { charging = true; charge = 0; dirC = 1; }
        if (charging) {
          charge += dirC * dt / 1.05; if (charge > 1) { charge = 1; dirC = -1; } if (charge < 0.05) { charge = 0.05; dirC = 1; }
          p.robot.land(0.5 + charge * 2);
          const d = charge * MAXD; marker.visible = true; marker.position.set(0, pil[idx].g.position.y + 0.05, p.pos.z - d);
          bar.visible = true; bar.position.set(p.pos.x, p.pos.y + 0.05, p.pos.z); bar.scale.setScalar(0.5 + charge); bar.material.color.setHSL(0.55 - charge * 0.55, 1, 0.55);
          if (Math.random() < charge) fx.emit('trail', p.pos.clone().setY(p.pos.y + 0.3), 0x22e1ff);
          if (!inp.action) { charging = false; vz = -(charge * MAXD) / T; p.jump(9); marker.visible = bar.visible = false; ctx.sfx('jump'); }
        } else { marker.visible = bar.visible = false; }
        p.update(dt); ctx.light(0, p.pos.z - 2);
        if (p.onGround && !wasG) {
          vz = 0; p.vel.z = 0;
          const i = pil.findIndex((q) => Math.hypot(p.pos.x - q.g.position.x, p.pos.z - q.g.position.z) < q.r + 0.2);
          if (i > idx) {
            const q = pil[i], off = Math.abs(p.pos.z - q.g.position.z) / q.r, skip = i - idx - 1; idx = i;
            const perfect = off < 0.3;
            ctx.combo(p.pos); ctx.score((perfect ? 120 : 50) + skip * 150, p.pos.clone().setY(p.pos.y + 2));
            if (perfect) { ctx.float('PARFAIT !', p.pos.clone().setY(p.pos.y + 3), '#22e1ff', 24); fx.emit('ring', q.g.position, 0xffd23f, 0.3); ctx.sfx('good'); } else ctx.breakCombo();
            if (skip) ctx.float(`SAUT x${skip + 1} !`, p.pos.clone().setY(p.pos.y + 3.6), '#ff8ae6', 22);
            fx.emit('stars', p.pos, 0xffd23f);
            if (idx === N - 1) { ctx.score(400, p.pos.clone().setY(p.pos.y + 3), { noMult: true }); ctx.end(true); }
          }
        }
        wasG = p.onGround;
        ctx.progress(`Pilier ${idx + 1} / ${N}`);
      },
    };
  },
};

// ---------------------------------------------------------------- PARCOURS D'ÉQUILIBRE
export const balance = {
  id: 'balance', name: 'Parcours d\'équilibre', cat: 'adresse', icon: '⚖️', desc: 'Incline le plateau pour guider ta sphère de confinement et récupérer toutes les gemmes. Pas de rambarde.',
  controls: 'move', themes: ['candy', 'meadow', 'space', 'ice'], time: 50, timeout: 'score', lives: 3, par: 1500, goal: 'Récupère toutes les gemmes',
  world: () => ({ low: true, clear: 30 }),
  setup(ctx) {
    const { rng, diff, fx } = ctx, H = 7, G = 24, BR = 0.8;
    const tilt = new THREE.Group(); ctx.add(tilt);
    tilt.add(makeBlock(ctx.theme, H * 2, 0.8, H * 2));
    const bumpers = []; for (let i = 0; i < 3 + Math.round(diff * 2); i++) { const x = rng.range(-4.5, 4.5), z = rng.range(-4.5, 4.5); if (Math.hypot(x, z) < 2.5) continue;
      const m = mesh(new THREE.CylinderGeometry(0.7, 0.8, 1, 20), mat(0xff4fd8, { emissive: 0xff4fd8, ei: 0.5, clearcoat: 1, rough: 0.2 })); m.position.set(x, 0.5, z); tilt.add(m); bumpers.push({ x, z, m, hit: 0 }); }
    const ball = new THREE.Group(); tilt.add(ball);
    const glass = mesh(new THREE.SphereGeometry(BR, 32, 24), new THREE.MeshPhysicalMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.28, roughness: 0.05, clearcoat: 1, metalness: 0, depthWrite: false }));
    ball.add(glass); const bandM = mesh(new THREE.TorusGeometry(BR, 0.04, 8, 40), mat(ctx.theme.accents[1], { emissive: ctx.theme.accents[1], ei: 2 }), { cast: false }); glass.add(bandM);
    const rb = makeRobot(ctx.skin); rb.group.scale.setScalar(0.62); rb.group.position.y = -BR * 0.95; ball.add(rb.group);
    const gems = pool(() => makeGem(GEM_COLORS[0], 0.4), 12, ctx); gems.items.forEach((g) => { ctx.remove(g); tilt.add(g); });
    const NG = Math.round(6 + diff * 4); let got = 0;
    for (let i = 0; i < NG; i++) { const g = gems.get(); let x, z; do { x = rng.range(-H + 1, H - 1); z = rng.range(-H + 1, H - 1); } while (Math.hypot(x, z) < 2 || bumpers.some((b) => Math.hypot(b.x - x, b.z - z) < 1.6));
      g.position.set(x, 0.9, z); g.children[0].material = mat(GEM_COLORS[i % 5], { rough: 0.05, clearcoat: 1, iri: 0.7, emissive: GEM_COLORS[i % 5], ei: 0.35, flat: true }); g.children[1].material.color.set(GEM_COLORS[i % 5]); }
    let bx = 0, bz = 0, vx = 0, vz = 0, fall = 0, tx = 0, tz = 0, lastGem = 0;
    ball.position.set(0, BR, 0);
    ctx.cam.set(V3(0, 15, 13.5), V3(0, -0.5, 0.5), { cut: true, k: 3, fov: 50 }); ctx.light(0, 0); ctx.focus = ball.position;
    const q = new THREE.Quaternion(), ax = V3();
    return {
      update(dt) {
        const m = ctx.input.move;
        tx += (-m.x * 0.2 - tx) * Math.min(1, dt * 6); tz += (m.y * 0.2 - tz) * Math.min(1, dt * 6);
        tilt.rotation.z = tx; tilt.rotation.x = tz;
        if (fall > 0) { fall += dt; ball.position.y -= dt * 9 * fall; if (fall > 0.9) { fall = 0; bx = bz = vx = vz = 0; ball.position.set(0, BR + 3, 0); ctx.hurt(null); } return; }
        if (ball.position.y > BR) ball.position.y = Math.max(BR, ball.position.y - dt * 8);
        vx += -G * Math.sin(tx) * dt; vz += G * Math.sin(tz) * dt;
        vx *= Math.exp(-dt * 0.5); vz *= Math.exp(-dt * 0.5);
        bx += vx * dt; bz += vz * dt;
        for (const b of bumpers) { const dx = bx - b.x, dz = bz - b.z, l = Math.hypot(dx, dz); if (l < BR + 0.75) { const nx = dx / l, nz = dz / l, dot = vx * nx + vz * nz;
          if (dot < 0) { vx -= 2.3 * dot * nx; vz -= 2.3 * dot * nz; b.hit = 1; ctx.sfx('pop', 3); fx.emit('sparks', b.m.getWorldPosition(V3()), 0xff4fd8, 0.5); } bx = b.x + nx * (BR + 0.76); bz = b.z + nz * (BR + 0.76); } b.hit = Math.max(0, b.hit - dt * 4); b.m.scale.setScalar(1 + b.hit * 0.35); }
        ball.position.x = bx; ball.position.z = bz;
        const sp = Math.hypot(vx, vz);
        if (sp > 0.01) { ax.set(vz, 0, -vx).normalize(); q.setFromAxisAngle(ax, sp * dt / BR); glass.quaternion.premultiply(q); rb.group.rotation.y = Math.atan2(vx, vz); }
        rb.anim(dt, sp * 1.5, true, 0);
        if (Math.abs(bx) > H + 0.2 || Math.abs(bz) > H + 0.2) { fall = 0.001; ctx.sfx('whoosh'); ctx.breakCombo(); }
        gems.each((g) => { g.rotation.y += dt * 2; if (Math.hypot(g.position.x - bx, g.position.z - bz) < BR + 0.5) {
          const wp = g.getWorldPosition(V3()); gems.free(g); got++; if (ctx.time - lastGem > 5) ctx.breakCombo(); lastGem = ctx.time;
          ctx.combo(wp); ctx.score(100, wp); fx.emit('burst', wp, g.children[1].material.color.getHex(), 0.5); ctx.sfx('gem');
          if (got >= NG) { ctx.score(Math.round(ctx.left * 20), wp.clone().setY(wp.y + 2), { noMult: true }); ctx.end(true); } } });
        ctx.progress(`💎 ${got} / ${NG}`);
      },
    };
  },
};
