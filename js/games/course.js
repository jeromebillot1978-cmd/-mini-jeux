// COURSE : Sprint, Course d'obstacles, Checkpoints
import { THREE, V3, TAU, pool, dist2, randInDisk, makeArena, makeBlock, makeCoin, makeArrow, groundDisc, glowSprite, mat, mesh } from './kit.js';

const stripeMat = (() => { let m; return () => { if (m) return m;
  const c = document.createElement('canvas'); c.width = 128; c.height = 32; const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffd23f' : '#1a1a2a'; x.beginPath(); x.moveTo(i * 20 - 10, 32); x.lineTo(i * 20 + 6, 0); x.lineTo(i * 20 + 26, 0); x.lineTo(i * 20 + 10, 32); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.userData.shared = true;
  m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, emissive: 0x332200, emissiveIntensity: 0.4 }); m.userData.shared = true; return m; }; })();

// ---------------------------------------------------------------- SPRINT
export const sprint = {
  id: 'sprint', name: 'Sprint', cat: 'course', icon: '🏃', desc: 'Course infinie sur 3 couloirs : change de voie, saute les barrières, ramasse les pièces !',
  controls: 'move+action', action: 'SAUT', themes: ['meadow', 'candy', 'neon', 'desert', 'space'], time: 0, lives: 3, par: 1400, goal: 'Atteins la ligne d\'arrivée',
  world: () => ({ low: true, clear: 30 }),
  setup(ctx) {
    const { rng, diff, fx } = ctx, LANES = [-2.6, 0, 2.6], SEG = 12, GOAL = Math.round(380 + diff * 260);
    let lane = 1, held = false, run = 0, dist = 0, slow = 0, nextZ = -30, metT = 0;
    const p = ctx.player({ speed: 0, acc: 14, drive: () => ({ x: (LANES[lane] - p.pos.x) * 9, z: -p.pos.z * 5 }), face: Math.PI, lean: true, animSpeed: () => 6 + run * 0.35, jump: 10 });
    ctx.cam.follow(p.mesh, V3(0, 4.4, 8.6), V3(0, 1.2, -7), { k: 6, fov: 58, cut: true }); ctx.focus = p.pos;
    const segs = pool(() => { const g = makeBlock(ctx.theme, 9, 1.2, SEG, { accent: true });
      [-1, 1].forEach((s) => { const post = mesh(new THREE.BoxGeometry(0.3, 1.6, 0.3), mat(0xf4f4ff, { rough: 0.3 })); post.position.set(s * 4.7, 0.8, -SEG / 2 + 0.3); g.add(post);
        const l = glowSprite(ctx.theme.accents[s > 0 ? 1 : 0], 1.6, 0.9); l.position.set(s * 4.7, 1.8, -SEG / 2 + 0.3); g.add(l); }); return g; }, 11, ctx);
    for (let i = 0; i < 10; i++) { const s = segs.get(); s.position.set(0, 0, 8 - i * SEG); }
    const walls = pool(() => { const g = new THREE.Group(); const b = mesh(new THREE.BoxGeometry(2.4, 2.3, 0.7), mat(ctx.theme.floorSide, { rough: 0.5, clearcoat: 1 })); b.position.y = 1.15; g.add(b);
      const e = mesh(new THREE.BoxGeometry(2.45, 0.15, 0.75), mat(0xff3d6e, { emissive: 0xff3d6e, ei: 2.5 }), { cast: false }); e.position.y = 2.2; g.add(e); g.userData.kind = 'wall'; return g; }, 16, ctx);
    const bars = pool(() => { const g = new THREE.Group(); const b = mesh(new THREE.BoxGeometry(2.4, 0.5, 0.3), stripeMat()); b.position.y = 0.55; g.add(b);
      [-1, 1].forEach((s) => { const l = mesh(new THREE.BoxGeometry(0.15, 0.6, 0.15), mat(0x333344)); l.position.set(s * 1.05, 0.3, 0); g.add(l); }); g.userData.kind = 'bar'; return g; }, 16, ctx);
    const coins = pool(makeCoin, 50, ctx);
    const finish = new THREE.Group(); ctx.add(finish);
    [-1, 1].forEach((s) => { const pl = mesh(new THREE.CylinderGeometry(0.35, 0.35, 5, 12), mat(0xffffff, { rough: 0.3, clearcoat: 1 })); pl.position.set(s * 4.8, 2.5, 0); finish.add(pl); });
    const top = mesh(new THREE.BoxGeometry(10, 0.8, 0.6), mat(ctx.theme.accents[0], { emissive: ctx.theme.accents[0], ei: 2 })); top.position.y = 5; finish.add(top);
    finish.position.z = -999;
    const row = (z) => {
      const r = rng(), free = rng.int(0, 2);
      if (r < 0.3) { LANES.forEach((x, i) => { if (i !== free) { const w = walls.get(); if (w) w.position.set(x, 0, z); } }); }
      else if (r < 0.5) { LANES.forEach((x) => { const b = bars.get(); if (b) b.position.set(x, 0, z); }); }
      else if (r < 0.75) { const w = (rng.chance(0.5) ? walls : bars).get(); if (w) w.position.set(LANES[rng.int(0, 2)], 0, z); const b2 = bars.get(); if (b2 && rng.chance(diff)) b2.position.set(LANES[free], 0, z - 4); }
      const cl = rng.int(0, 2), jumpC = r >= 0.3 && r < 0.5;
      for (let i = 0; i < 5; i++) { const c = coins.get(); if (!c) break; const zz = z + 3 + i * 1.6; c.position.set(LANES[r < 0.3 ? free : cl], jumpC ? 1.2 + Math.sin((i / 4) * Math.PI) * 1.4 : 1, zz - (jumpC ? 4 : 0)); }
    };
    return {
      start() { run = 11 + diff * 4; },
      update(dt) {
        const mx = ctx.input.move.x;
        if (!held && Math.abs(mx) > 0.5) { held = true; const nl = Math.max(0, Math.min(2, lane + Math.sign(mx))); if (nl !== lane) { lane = nl; ctx.sfx('whoosh'); } }
        if (Math.abs(mx) < 0.3) held = false;
        run = Math.min(22, run + dt * (0.18 + diff * 0.1)); slow = Math.max(0, slow - dt);
        const v = run * (slow > 0 ? 0.55 : 1), dz = v * dt; dist += dz;
        p.update(dt); ctx.light(0, -6);
        const mv = (o) => { o.position.z += dz; };
        segs.each(mv); walls.each(mv); bars.each(mv); coins.each(mv); finish.position.z += dz;
        segs.each((s) => { if (s.position.z > SEG + 6) { let minZ = 0; segs.each((o) => (minZ = Math.min(minZ, o.position.z))); s.position.z = minZ - SEG; } });
        nextZ += dz;
        while (nextZ > -90 && dist + 90 < GOAL) { row(nextZ); nextZ -= rng.range(11, 16) * (1 - diff * 0.25); }
        if (finish.position.z < -500 && dist + 90 >= GOAL) finish.position.z = -(GOAL - dist);
        const hit = (o) => { const dzp = o.position.z - p.pos.z; if (Math.abs(dzp) > 0.6 || Math.abs(o.position.x - p.pos.x) > 1.3) return;
          const k = o.userData.kind; if (k === 'bar' && p.pos.y > 0.75) return;
          if (p.inv > 0) return; p.inv = 1.4; slow = 1; fx.emit('burst', o.position.clone().setY(1), 0xff3d6e, 0.8); (k === 'wall' ? walls : bars).free(o); ctx.hurt(p.pos.clone().setY(1.5)); };
        walls.each(hit); bars.each(hit);
        coins.each((c) => { c.rotation.y += dt * 5; if (c.position.z > 12) { coins.free(c); return; }
          if (Math.abs(c.position.z - p.pos.z) < 0.8 && Math.abs(c.position.x - p.pos.x) < 1 && Math.abs(c.position.y - (p.pos.y + 0.8)) < 1.3) {
            coins.free(c); ctx.combo(c.position); ctx.score(10, c.position, { quiet: true }); fx.emit('sparks', c.position, 0xffd23f, 0.4); ctx.sfx('coin', ctx.comboN % 12); } });
        const cl = (pl) => pl.each((o) => { if (o.position.z > 12) pl.free(o); }); cl(walls); cl(bars);
        metT += dz; if (metT > 10) { metT = 0; ctx.score(5); }
        ctx.progress(`${Math.min(GOAL, Math.round(dist))} / ${GOAL} m`);
        if (Math.random() < 0.12) fx.emit('trail', p.pos.clone().add(V3(0, 0.3, 0.8)), p.robot.accent);
        if (dist >= GOAL) { ctx.score(300, p.pos.clone().setY(2)); ctx.end(true); }
      },
    };
  },
};

// ---------------------------------------------------------------- COURSE D'OBSTACLES
export const obstacles = {
  id: 'obstacles', name: 'Course d\'obstacles', cat: 'course', icon: '🏁', desc: 'Balanciers, barres tournantes et murs mobiles : atteins l\'arrivée sans tomber !',
  controls: 'move+action', action: 'SAUT', themes: ['candy', 'meadow', 'ice', 'neon'], time: 70, timeout: 'lose', lives: 3, par: 1500, goal: 'Franchis la ligne d\'arrivée',
  world: () => ({ low: true, clear: 40, center: [0, -60] }),
  setup(ctx) {
    const { rng, diff, fx } = ctx, W = 8, L = Math.round(110 + diff * 40);
    const gaps = [], sweepers = [], hammers = [], movers = [], bumpers = [];
    const groundAt = (x, z) => { if (Math.abs(x) > W / 2 + 0.2 || z > 6 || z < -L - 8) return null; for (const g of gaps) if (z < g[0] && z > g[1]) return null; return 0; };
    let z = -14;
    const types = rng.shuffle(['sweep', 'hammer', 'mover', 'gap', 'bump', 'sweep', 'hammer', 'mover', 'gap', 'bump', 'sweep', 'hammer']);
    for (const t of types) { if (z < -L + 8) break;
      if (t === 'gap') { const len = 2.4 + diff * 1; gaps.push([z, z - len]); z -= len + 9; continue; }
      if (t === 'sweep') sweepers.push({ z, a: rng() * TAU, w: (1.6 + diff * 1.2) * rng.sign() });
      if (t === 'hammer') hammers.push({ z, ph: rng() * TAU, w: 1.7 + diff * 0.8 });
      if (t === 'mover') movers.push({ z, ph: rng() * TAU, w: 1.2 + diff * 0.8 });
      if (t === 'bump') for (let i = 0; i < 3; i++) bumpers.push({ x: rng.range(-2.8, 2.8), z: z - i * 2.5 + rng.range(-0.5, 0.5) });
      z -= rng.range(11, 14);
    }
    // piste
    let segZ = 6; const cuts = [...gaps].sort((a, b) => b[0] - a[0]);
    const build = (z0, z1) => { const len = z0 - z1; if (len <= 0) return; const b = makeBlock(ctx.theme, W, 1.2, len); b.position.set(0, 0, (z0 + z1) / 2); ctx.add(b); };
    for (const g of cuts) { build(segZ, g[0]); segZ = g[1]; } build(segZ, -L - 8);
    // arrivée
    const fin = new THREE.Group(); fin.position.z = -L; ctx.add(fin);
    [-1, 1].forEach((s) => { const pl = mesh(new THREE.CylinderGeometry(0.35, 0.35, 5, 12), mat(0xffffff, { clearcoat: 1, rough: 0.3 })); pl.position.set(s * (W / 2 + 0.3), 2.5, 0); fin.add(pl); });
    const banner = mesh(new THREE.BoxGeometry(W + 1, 1, 0.4), mat(ctx.theme.accents[0], { emissive: ctx.theme.accents[0], ei: 1.8 })); banner.position.y = 5; fin.add(banner);
    // obstacles
    const sMat = stripeMat();
    sweepers.forEach((s) => { const g = new THREE.Group(); g.position.set(0, 0, s.z); const hub = mesh(new THREE.CylinderGeometry(0.5, 0.6, 1, 16), mat(0x333344, { metal: 0.6, rough: 0.3 })); hub.position.y = 0.5; g.add(hub);
      const bar = mesh(new THREE.BoxGeometry(W + 1, 0.45, 0.45), sMat); bar.position.y = 0.5; g.add(bar); s.g = g; ctx.add(g); });
    hammers.forEach((h) => { const g = new THREE.Group(); g.position.set(0, 7, h.z); const arm = mesh(new THREE.CylinderGeometry(0.08, 0.08, 5.5, 8), mat(0xcccccc, { metal: 1, rough: 0.3 })); arm.position.y = -2.75; g.add(arm);
      const head = mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.6, 20), mat(0xff3d6e, { rough: 0.3, clearcoat: 1 })); head.rotation.x = Math.PI / 2; head.position.y = -5.6; g.add(head);
      const top = mesh(new THREE.BoxGeometry(W + 1, 0.4, 0.4), mat(0x444455)); g.add(top); h.g = g; h.head = head; ctx.add(g); });
    movers.forEach((m) => { m.blocks = [-1, 1].map((s) => { const b = mesh(new THREE.BoxGeometry(3.2, 1.8, 1), mat(ctx.theme.accents[1], { rough: 0.3, clearcoat: 1, emissive: ctx.theme.accents[1], ei: 0.25 })); b.position.set(s * 2.5, 0.9, m.z); ctx.add(b); return b; }); });
    bumpers.forEach((b) => { const g = mesh(new THREE.CylinderGeometry(0.7, 0.8, 1.2, 20), mat(0x22e1ff, { emissive: 0x22e1ff, ei: 0.6, clearcoat: 1, rough: 0.2 })); g.position.set(b.x, 0.6, b.z); ctx.add(g); b.m = g; });
    const coins = pool(makeCoin, 30, ctx);
    for (let i = 0; i < 24; i++) { const c = coins.get(); const cz = -6 - (i / 24) * (L - 10); if (groundAt(0, cz) === null) { coins.free(c); continue; } c.position.set(rng.range(-3, 3), 1, cz); }
    let check = V3(0, 0, 2);
    const flags = [-L * 0.33, -L * 0.66].map((fz) => { let zz = fz; while (groundAt(0, zz) === null) zz += 1; const f = glowSprite(0x3dffa8, 2, 0.8); f.position.set(-W / 2 + 0.3, 1.5, zz); ctx.add(f); return { z: zz, f, on: false }; });
    const p = ctx.player({ start: V3(0, 0, 2), speed: 7.5, ground: groundAt, jump: 10.5,
      onFall: () => { ctx.hurt(null); if (ctx.lives > 0) ctx.after(0.4, () => { p.pos.copy(check).setY(3); p.vel.set(0, 0, 0); p.fell = false; p.inv = 1.5; }); } });
    ctx.cam.follow(p.mesh, V3(0, 6.5, 9.5), V3(0, 1, -5), { k: 4, fov: 55, cut: true }); ctx.focus = p.pos;
    return {
      update(dt) {
        p.update(dt); ctx.light(0, p.pos.z - 4);
        const t = ctx.time;
        for (const s of sweepers) { s.a += s.w * dt; s.g.rotation.y = s.a;
          const dz = p.pos.z - s.z, dx = p.pos.x, pr = Math.hypot(dx, dz), ang = Math.atan2(dz, dx), d = Math.abs(Math.sin(ang + s.a)) * pr;
          if (pr < W / 2 + 0.5 && d < 0.55 && p.pos.y < 0.85 && p.inv <= 0) { p.knock(0, 1, 11, 7); p.inv = 0.6; ctx.cam.shake(0.3); ctx.sfx('hit'); fx.emit('sparks', p.pos.clone().setY(0.8), 0xffd23f); ctx.breakCombo(); } }
        for (const h of hammers) { const th = Math.sin(t * h.w + h.ph) * 1.1; h.g.rotation.z = th; const hp = V3(Math.sin(th) * 5.6, 7 - Math.cos(th) * 5.6, h.z);
          if (Math.hypot(p.pos.x - hp.x, p.pos.y + 0.8 - hp.y, p.pos.z - hp.z) < 1.4 && p.inv <= 0) { p.knock(Math.cos(th) * Math.sign(-th || 1) * 0 + Math.sign(p.pos.x - hp.x || 1), 0, 13, 7); p.inv = 0.6; ctx.cam.shake(0.4); ctx.sfx('boom'); fx.emit('burst', hp, 0xff3d6e, 0.6); ctx.breakCombo(); } }
        for (const m of movers) { const o = (Math.sin(t * m.w + m.ph) * 0.5 + 0.5) * 2.2;
          m.blocks[0].position.x = -2.6 - o + 1.1; m.blocks[1].position.x = 2.6 + o - 1.1;
          for (const b of m.blocks) if (Math.abs(p.pos.x - b.position.x) < 2.0 && Math.abs(p.pos.z - b.position.z) < 0.95 && p.pos.y < 1.8) { p.pos.z = b.position.z + 0.96 * Math.sign(p.pos.z - b.position.z || 1); p.vel.z = 0; } }
        for (const b of bumpers) { b.m.scale.setScalar(1 + Math.max(0, (b.hit || 0)) * 0.6); b.hit = Math.max(0, (b.hit || 0) - dt * 4);
          if (dist2(p.pos, b.m.position) < 1.2 && p.pos.y < 1.2) { p.knock(p.pos.x - b.x, p.pos.z - b.z, 12, 4); b.hit = 1; ctx.sfx('pop', 2); fx.emit('ring', b.m.position, 0x22e1ff, 0.3); } }
        coins.each((c) => { c.rotation.y += dt * 4; if (p.pos.distanceTo(c.position) < 1.4) { coins.free(c); ctx.combo(c.position); ctx.score(20, c.position, { quiet: true }); ctx.sfx('coin', ctx.comboN % 12); fx.emit('sparks', c.position, 0xffd23f, 0.4); } });
        for (const f of flags) if (!f.on && p.pos.z < f.z) { f.on = true; check = V3(0, 0, f.z - 1); ctx.msg('CHECKPOINT', true, 1); ctx.sfx('good'); fx.emit('bonus', p.pos, 0x3dffa8); f.f.material.color.set(0xffd23f); }
        ctx.progress(`${Math.max(0, Math.round((-p.pos.z / L) * 100))} %`);
        if (p.pos.z < -L && p.onGround) { const b = Math.round(ctx.left * 15); ctx.score(300 + b, p.pos.clone().setY(2), { noMult: true }); ctx.end(true); }
      },
    };
  },
};

// ---------------------------------------------------------------- CHECKPOINTS
export const checkpoints = {
  id: 'checkpoints', name: 'Checkpoints', cat: 'course', icon: '🚩', desc: 'Fonce d\'anneau en anneau ! Chaque passage rajoute du temps. Utilise les accélérateurs.',
  controls: 'move+action', action: 'SAUT', themes: ['meadow', 'desert', 'ice', 'candy', 'space'], time: 20, timeout: 'score', lives: 0, par: 2200, goal: 'Passe un maximum d\'anneaux',
  world: () => ({ clear: 34 }),
  setup(ctx) {
    const { rng, diff, fx } = ctx, R = 28;
    ctx.add(makeArena(ctx.theme, R + 0.6));
    const rocks = []; for (let i = 0; i < 9; i++) { const [x, z] = randInDisk(rng, R - 4, 6); const r = rng.range(1, 2); const m = mesh(new THREE.DodecahedronGeometry(r, 0), mat(ctx.theme.rock, { flat: true, rough: 0.9 })); m.position.set(x, r * 0.5, z); m.rotation.set(rng(), rng(), rng()); ctx.add(m); rocks.push({ x, z, r }); }
    const pads = []; for (let i = 0; i < 6; i++) { const [x, z] = randInDisk(rng, R - 3, 4); const g = new THREE.Group(); g.position.set(x, 0.03, z); g.rotation.y = rng() * TAU;
      const d = groundDisc(0x22e1ff, 1.3, 0.45); d.position.y = 0; g.add(d); for (let k = 0; k < 3; k++) { const a = makeArrow(0x22e1ff); a.scale.setScalar(0.8); a.position.set(0, 0.06, 0.6 - k * 0.6); g.add(a); } ctx.add(g); pads.push(g); }
    const p = ctx.player({ bounds: { r: R - 0.3 }, speed: 8.5, jump: 11 });
    ctx.cam.follow(p.mesh, V3(0, 9, 10), V3(0, 0.5, -1), { k: 4, fov: 55, cut: true }); ctx.focus = p.pos;
    const mkRing = (c) => { const g = new THREE.Group(); const t = mesh(new THREE.TorusGeometry(1.7, 0.16, 12, 48), mat(c, { emissive: c, ei: 2.2, rough: 0.2 }), { cast: true }); g.add(t);
      const s = glowSprite(c, 5, 0.35); g.add(s); ctx.add(g); return g; };
    const ring = mkRing(0x3dffa8), ghost = mkRing(0xffffff); ghost.scale.setScalar(0.5); ghost.children[1].material.opacity = 0.15;
    const arrow = makeArrow(0x3dffa8); ctx.add(arrow);
    let next = V3(), after = V3(), lastT = 0, n = 0, boost = 0;
    const pick = (from) => { for (let i = 0; i < 30; i++) { const [x, z] = randInDisk(rng, R - 3); const v = V3(x, 0, z); if (v.distanceTo(from) > 9 && v.distanceTo(from) < 22 && !rocks.some((r) => Math.hypot(r.x - x, r.z - z) < r.r + 2)) return v; } const [fx2, fz2] = randInDisk(rng, R - 4); return V3(fx2, 0, fz2); };
    next = pick(p.pos); after = pick(next); next.y = 1.7; after.y = 1.7;
    const place = () => { ring.position.copy(next); ghost.position.copy(after); ring.lookAt(after.x, next.y, after.z); ghost.rotation.copy(ring.rotation); };
    place();
    return {
      update(dt) {
        p.update(dt); ctx.light(p.pos.x, p.pos.z);
        for (const r of rocks) { const dx = p.pos.x - r.x, dz = p.pos.z - r.z, l = Math.hypot(dx, dz); if (l < r.r + 0.4 && p.pos.y < r.r) { p.pos.x = r.x + dx / l * (r.r + 0.4); p.pos.z = r.z + dz / l * (r.r + 0.4); } }
        for (const pd of pads) if (dist2(pd.position, p.pos) < 1.4 && boost < 1.6) { if (boost <= 0) { ctx.sfx('power'); ctx.float('TURBO !', p.pos.clone().setY(2.5), '#22e1ff', 22); } boost = 2; }
        if (boost > 0) { boost -= dt; p.speedMul = 1.7; fx.emit('trail', p.pos.clone().setY(0.6), 0x22e1ff); ctx.e.rig.fov = 62; } else { p.speedMul = 1; ctx.e.rig.fov = 55; }
        ring.rotation.z += dt * 0.5; ring.children[1].material.opacity = 0.3 + Math.sin(ctx.time * 6) * 0.1;
        arrow.position.set(p.pos.x, p.pos.y + 2.8, p.pos.z); arrow.lookAt(next.x, p.pos.y + 2.8, next.z); arrow.rotateY(Math.PI);
        arrow.scale.setScalar(1 + Math.sin(ctx.time * 8) * 0.1);
        if (Math.hypot(p.pos.x - next.x, p.pos.z - next.z) < 1.7) {
          n++; const fast = Math.max(0, 3.5 - (ctx.time - lastT)); lastT = ctx.time;
          ctx.combo(next); ctx.score(100 + Math.round(fast * 40), next.clone().setY(3)); ctx.addTime(n < 6 ? 3 : n < 12 ? 2.5 : 2, next.clone().setY(4));
          fx.emit('burst', next, 0x3dffa8, 0.8); ctx.sfx('good');
          next = after; after = pick(next); after.y = 1.7; place();
          if (fast < 0.5) ctx.breakCombo();
        }
        ctx.progress(`Anneaux : ${n}`);
      },
    };
  },
};
