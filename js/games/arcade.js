// ARCADE : Éviter les pièges, Survivre aux vagues, Sumo Bonus, Empilement
import { THREE, V3, TAU, arenaCam, pool, dist2, randInDisk, groundRing, makeArena, makeBlock, makeGem, makeRobot, SKINS, glowSprite, mat, mesh } from './kit.js';

// ---------------------------------------------------------------- ÉVITER LES PIÈGES
export const traps = {
  id: 'traps', name: 'Sol piégé', cat: 'arcade', icon: '🔺', desc: 'Les dalles qui clignotent vont libérer des pics. Lis les motifs et reste sur les dalles sûres.',
  controls: 'move+action', action: 'SAUT', themes: ['desert', 'lava', 'candy', 'neon'], time: 40, timeout: 'win', lives: 3, par: 1300, goal: 'Survis 40 secondes',
  setup(ctx) {
    const { rng, diff, fx } = ctx, N = 7, S = 2.2, H = (N * S) / 2;
    const base = makeBlock(ctx.theme, N * S + 1, 1, N * S + 1); base.position.y = -0.2; ctx.add(base);
    const tiles = [], baseCol = new THREE.Color(ctx.theme.floor[0]);
    const spikeG = new THREE.ConeGeometry(0.28, 1.1, 6), spikes = new THREE.InstancedMesh(spikeG, mat(0xe8e8f4, { metal: 0.9, rough: 0.2 }), N * N * 5); spikes.castShadow = true; ctx.add(spikes);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const m = new THREE.MeshStandardMaterial({ color: (i + j) % 2 ? baseCol : baseCol.clone().offsetHSL(0, 0, -0.08), roughness: 0.45, emissive: 0x000000 });
      const t = mesh(new THREE.BoxGeometry(S - 0.1, 0.3, S - 0.1), m); t.position.set((i - (N - 1) / 2) * S, -0.15, (j - (N - 1) / 2) * S); ctx.add(t);
      tiles.push({ t, m, i, j, state: 0, timer: 0, h: 0, base: m.color.clone() });
    }
    const MX = new THREE.Matrix4(), offs = [[0, 0], [0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]];
    const setSpikes = (k) => { const T = tiles[k]; offs.forEach(([ox, oz], s) => { MX.compose(V3(T.t.position.x + ox, -0.55 + T.h * 1.1, T.t.position.z + oz), new THREE.Quaternion(), V3(1, Math.max(0.001, T.h), 1)); spikes.setMatrixAt(k * 5 + s, MX); }); spikes.instanceMatrix.needsUpdate = true; };
    tiles.forEach((_, k) => setSpikes(k));
    const p = ctx.player({ bounds: { minX: -H + 0.3, maxX: H - 0.3, minZ: -H + 0.3, maxZ: H - 0.3 }, speed: 7.5, jump: 10 });
    const cam = arenaCam(ctx, p.pos, { h: 15, d: 11, f: 0.3 });
    const star = new THREE.Group(); star.add(mesh(new THREE.OctahedronGeometry(0.45, 0), mat(0xffd23f, { emissive: 0xffc000, ei: 2, flat: true }))); star.add(glowSprite(0xffd23f, 2.4, 0.6)); star.visible = false; ctx.add(star);
    let waveT = 1.2, wave = 0, hitWave = false;
    const pats = [
      () => tiles.filter(() => rng.chance(0.3 + diff * 0.15)),
      () => { const r = rng.int(0, N - 1), r2 = rng.int(0, N - 1); return tiles.filter((t) => t.j === r || t.j === r2 || (wave > 4 && t.j === (r + 3) % N)); },
      () => { const c = rng.int(0, N - 1), c2 = rng.int(0, N - 1); return tiles.filter((t) => t.i === c || t.i === c2 || (wave > 4 && t.i === (c + 3) % N)); },
      () => { const par = rng.int(0, 1); return tiles.filter((t) => (t.i + t.j) % 2 === par); },
      () => { const cx = rng.int(1, N - 2), cz = rng.int(1, N - 2); return tiles.filter((t) => Math.abs(t.i - cx) > 1 || Math.abs(t.j - cz) > 1); },
      () => { const ci = Math.round(p.pos.x / S + (N - 1) / 2), cj = Math.round(p.pos.z / S + (N - 1) / 2); return tiles.filter((t) => Math.abs(t.i - ci) <= 1 && Math.abs(t.j - cj) <= 1 || t.i === ci || t.j === cj); },
      () => { const ring = rng.int(0, 3); return tiles.filter((t) => Math.max(Math.abs(t.i - 3), Math.abs(t.j - 3)) === ring || Math.max(Math.abs(t.i - 3), Math.abs(t.j - 3)) === ring + 2); },
    ];
    const launch = () => {
      wave++; hitWave = false; const list = rng.pick(pats)(); const warn = Math.max(0.65, 1.3 - wave * 0.04 - diff * 0.25);
      list.forEach((t) => { t.state = 1; t.timer = warn; });
      if (!star.visible && rng.chance(0.5)) { const safe = tiles.filter((t) => !t.state); if (safe.length) { const t = rng.pick(safe); star.position.set(t.t.position.x, 1, t.t.position.z); star.visible = true; } }
    };
    return {
      update(dt) {
        cam(); p.update(dt);
        waveT -= dt; if (waveT < 0) { launch(); waveT = Math.max(1.6, 2.6 - wave * 0.05 - diff * 0.5); }
        let any = false;
        tiles.forEach((T, k) => {
          if (T.state === 1) { any = true; T.timer -= dt; const f = Math.sin(ctx.time * (T.timer < 0.4 ? 40 : 18)) > 0; T.m.color.copy(f ? new THREE.Color(0xff7a1a) : T.base); T.m.emissive.set(f ? 0x802000 : 0x000000);
            if (T.timer <= 0) { T.state = 2; T.timer = 0.75; T.m.color.copy(T.base); T.m.emissive.set(0x000000); ctx.sfx('zap'); fx.emit('dust', T.t.position, 0xffffff, 0.3); } }
          else if (T.state === 2) { any = true; T.timer -= dt; T.h = Math.min(1, T.h + dt * 14); setSpikes(k);
            if (Math.abs(p.pos.x - T.t.position.x) < S / 2 && Math.abs(p.pos.z - T.t.position.z) < S / 2 && p.pos.y < 1 && p.inv <= 0) { p.inv = 1.3; p.jump(9); hitWave = true; ctx.hurt(p.pos.clone().setY(1)); }
            if (T.timer <= 0) T.state = 3; }
          else if (T.state === 3) { T.h = Math.max(0, T.h - dt * 5); setSpikes(k); if (T.h <= 0) T.state = 0; else any = true; }
        });
        if (!any && wave > 0 && !hitWave && waveT > 0) { hitWave = true; ctx.combo(p.pos); ctx.score(30 + wave * 3, p.pos.clone().setY(2.4)); }
        if (star.visible) { star.rotation.y += dt * 4; star.position.y = 1 + Math.sin(ctx.time * 4) * 0.2; if (dist2(star.position, p.pos) < 1.1) { star.visible = false; ctx.score(80, star.position); fx.emit('bonus', star.position, 0xffd23f); ctx.sfx('gem'); } }
        ctx.progress(`Vague ${wave}`);
      },
    };
  },
};

// ---------------------------------------------------------------- SURVIVRE AUX VAGUES (météores)
export const meteors = {
  id: 'meteors', name: 'Pluie de météores', cat: 'arcade', icon: '☄️', desc: 'Des vagues de météores s\'abattent sur l\'arène. Repère les cibles rouges et esquive !',
  controls: 'move+action', action: 'SAUT', themes: ['lava', 'space', 'desert', 'ice'], time: 0, lives: 3, par: 1800, goal: 'Survis à toutes les vagues',
  setup(ctx) {
    const { rng, diff, fx } = ctx, R = 12, WAVES = 5 + Math.round(diff * 2);
    ctx.add(makeArena(ctx.theme, R + 0.6));
    const p = ctx.player({ bounds: { r: R - 0.3 }, speed: 7.8 });
    const cam = arenaCam(ctx, p.pos, { h: 15, d: 12, f: 0.4 });
    const mets = pool(() => { const g = new THREE.Group(); const rock = mesh(new THREE.DodecahedronGeometry(0.8, 0), mat(0x3a2418, { emissive: 0xff4a00, ei: 0.8, flat: true })); g.add(rock); g.add(glowSprite(0xff7a20, 4, 0.8));
      const tel = groundRing(0xff2040, 1.9, 0.18); const fill = mesh(new THREE.CircleGeometry(1.9, 40), new THREE.MeshBasicMaterial({ color: 0xff2040, transparent: true, opacity: 0.2, depthWrite: false }), { cast: false });
      fill.rotation.x = -Math.PI / 2; ctx.add(tel); ctx.add(fill); tel.visible = fill.visible = false; g.userData.tel = tel; g.userData.fill = fill; g.userData.rock = rock; return g; }, 24, ctx);
    const craters = []; let wave = 0, queue = 0, spawnT = 0, pause = 1.5, hitW = false;
    const shield = new THREE.Group(); shield.add(makeGem(0x22e1ff, 0.5)); shield.visible = false; ctx.add(shield);
    const bubble = mesh(new THREE.SphereGeometry(1.3, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0x22e1ff, transparent: true, opacity: 0.25, roughness: 0.1, clearcoat: 1, emissive: 0x22e1ff, emissiveIntensity: 0.4, depthWrite: false }), { cast: false }); bubble.visible = false; ctx.add(bubble);
    let shielded = false;
    const drop = () => {
      const m = mets.get(); if (!m) return; const u = m.userData; let x, z;
      if (rng.chance(0.4)) { x = p.pos.x + rng.range(-1.5, 1.5); z = p.pos.z + rng.range(-1.5, 1.5); } else [x, z] = randInDisk(rng, R - 1);
      const l = Math.hypot(x, z); if (l > R - 1) { x *= (R - 1) / l; z *= (R - 1) / l; }
      u.tt = Math.max(0.9, 1.6 - wave * 0.08 - diff * 0.3); u.t = 0; u.tx = x; u.tz = z; u.sx = x + rng.range(-8, 8); u.sz = z - 10;
      u.tel.visible = u.fill.visible = true; u.tel.position.set(x, 0.04, z); u.fill.position.set(x, 0.035, z); m.position.set(u.sx, 25, u.sz);
    };
    return {
      update(dt) {
        cam(); p.update(dt);
        if (pause > 0) { pause -= dt; if (pause <= 0) {
          if (wave >= WAVES) { ctx.end(true); return; }
          wave++; queue = 3 + wave * 2 + Math.round(diff * 3); spawnT = 0; hitW = false; ctx.msg(`VAGUE ${wave}`, true, 1.1); ctx.sfx('power');
          if (rng.chance(0.5) && !shield.visible) { const [x, z] = randInDisk(rng, R - 2); shield.position.set(x, 1, z); shield.visible = true; } } }
        if (queue > 0) { spawnT -= dt; if (spawnT < 0) { drop(); queue--; spawnT = Math.max(0.12, 0.45 - wave * 0.04 - diff * 0.1); } }
        else if (pause <= 0 && mets.count() === 0) { pause = 2; if (!hitW) { ctx.combo(p.pos); ctx.score(150 * wave, p.pos.clone().setY(2.5)); ctx.float('VAGUE PARFAITE', p.pos.clone().setY(3.5), '#22e1ff', 22); } else ctx.score(60 * wave, p.pos.clone().setY(2.5)); }
        if (shield.visible) { shield.rotation.y += dt * 3; if (dist2(shield.position, p.pos) < 1.2) { shield.visible = false; shielded = true; bubble.visible = true; ctx.sfx('power'); fx.emit('bonus', p.pos, 0x22e1ff); } }
        if (bubble.visible) { bubble.position.set(p.pos.x, p.pos.y + 0.9, p.pos.z); bubble.scale.setScalar(1 + Math.sin(ctx.time * 6) * 0.04); }
        mets.each((m) => {
          const u = m.userData; u.t += dt; const k = Math.min(1, u.t / u.tt);
          m.position.set(u.sx + (u.tx - u.sx) * k, 25 * (1 - k * k), u.sz + (u.tz - u.sz) * k); u.rock.rotation.x += dt * 5; u.rock.rotation.y += dt * 3;
          fx.emit('trail', m.position, 0xff7a20); if (Math.random() < 0.4) fx.smoke.spawn(m.position.x, m.position.y, m.position.z, 0, 0.5, 0, 0.8, 0.6, 1.6, 0.35, 0.3, 0.3, { shape: 2, alpha: 0.4 });
          u.fill.scale.setScalar(k); u.tel.material.opacity = 0.5 + Math.sin(ctx.time * 20) * 0.4;
          if (k >= 1) {
            mets.free(m); u.tel.visible = u.fill.visible = false; const pos = V3(u.tx, 0.3, u.tz); ctx.boom(pos, 0xff6a20, 0.9);
            const c = groundRing(0x221510, 1.4, 1.3); c.position.set(u.tx, 0.025, u.tz); c.material.opacity = 0.6; ctx.add(c); craters.push({ c, t: 4 });
            const d = dist2(pos, p.pos);
            if (d < 1.9 && p.inv <= 0) { if (shielded) { shielded = false; bubble.visible = false; fx.emit('burst', p.pos.clone().setY(1), 0x22e1ff); ctx.sfx('pop', 4); p.inv = 0.8; } else { hitW = true; p.inv = 1.2; p.knock(p.pos.x - u.tx, p.pos.z - u.tz, 9, 7); ctx.hurt(p.pos.clone().setY(1)); } }
            else if (d < 3.4) { ctx.score(20, p.pos.clone().setY(2.2)); ctx.float('OUF !', p.pos.clone().setY(3), '#ffd23f', 18); }
          }
        });
        for (let i = craters.length - 1; i >= 0; i--) { const c = craters[i]; c.t -= dt; c.c.material.opacity = Math.min(0.6, c.t * 0.3); if (c.t <= 0) { ctx.remove(c.c); c.c.geometry.dispose(); c.c.material.dispose(); craters.splice(i, 1); } }
        ctx.progress(`Vague ${wave} / ${WAVES}`);
      },
    };
  },
};

// ---------------------------------------------------------------- SUMO BONUS (ramasser des bonus)
export const sumo = {
  id: 'sumo', name: 'Ring Clash', cat: 'arcade', icon: '💥', desc: 'Éjecte les androïdes adverses du ring. Les bonus donnent vitesse, force de frappe ou invulnérabilité.',
  controls: 'move+action', action: 'CHARGE', themes: ['candy', 'space', 'neon', 'ice'], time: 45, timeout: 'win', lives: 3, par: 1600, goal: 'Reste sur le ring 45 secondes',
  world: () => ({ low: true, clear: 26 }),
  setup(ctx) {
    const { rng, diff, fx } = ctx, R = 9;
    ctx.add(makeArena(ctx.theme, R));
    const mk = (skin, isP) => { const r = makeRobot(skin); ctx.add(r.group); return { r, pos: r.group.position, vel: V3(), face: 0, isP, cd: rng.range(1, 2), fall: 0, mass: 1, alive: true, spd: 1, pow: 1, shield: 0 }; };
    const me = mk(ctx.skin, true); me.pos.set(0, 0, 3);
    const others = SKINS.filter((s) => s.id !== ctx.skin).map((s) => s.id);
    const bots = Array.from({ length: 2 + Math.round(diff) }, (_, i) => { const b = mk(others[(i * 2 + 1) % others.length], false); const a = (i / 3) * TAU; b.pos.set(Math.cos(a) * 5, 0, Math.sin(a) * 5 - 1); return b; });
    const all = [me, ...bots];
    const proxy = { x: 0, z: 0 }; const cam = arenaCam(ctx, me.pos, { h: 13, d: 11, f: 0.3 }); void proxy;
    const BON = [{ k: 'speed', c: 0x3dffa8, t: '⚡ TURBO' }, { k: 'power', c: 0xff3d6e, t: '💪 SUPER FORCE' }, { k: 'star', c: 0xffd23f, t: '⭐ +100' }, { k: 'shield', c: 0x22e1ff, t: '🛡️ INVINCIBLE' }];
    const bonus = pool(() => makeGem(0xffffff, 0.45), 3, ctx); let bonT = 3;
    const ring = groundRing(0xff3d6e, 1, 0.15); ring.visible = false; ctx.add(ring);
    const dash = (b, dx, dz) => { if (b.cd > 0 || b.fall) return; const l = Math.hypot(dx, dz) || 1; b.vel.x += dx / l * 13 * b.spd; b.vel.z += dz / l * 13 * b.spd; b.cd = b.isP ? 0.9 : rng.range(1.6, 2.8) - diff * 0.5; if (b.isP) { ctx.sfx('whoosh'); ctx.vibrate(15); } fx.emit('dust', b.pos, 0xffffff, 0.6); };
    const respawn = (b) => { const [x, z] = b.isP ? [0, 0] : randInDisk(rng, R - 3); b.pos.set(x, 10, z); b.vel.set(0, 0, 0); b.fall = 0; b.alive = true; b.drop = true; };
    return {
      update(dt) {
        cam();
        const m = ctx.input.move, cdir = V3(); ctx.e.camera.getWorldDirection(cdir); cdir.y = 0; cdir.normalize(); const right = V3().crossVectors(cdir, V3(0, 1, 0));
        const want = V3().addScaledVector(cdir, -m.y).addScaledVector(right, m.x);
        if (me.alive && !me.fall && !me.drop) { me.vel.addScaledVector(want, 26 * me.spd * dt); if (ctx.input.pressed) dash(me, ...(want.lengthSq() > 0.01 ? [want.x, want.z] : [Math.sin(me.face), Math.cos(me.face)])); }
        for (const b of bots) if (b.alive && !b.fall && !b.drop) {
          const tgt = me.alive && !me.fall ? me : bots.find((o) => o !== b && o.alive) || me;
          const d = V3(tgt.pos.x - b.pos.x, 0, tgt.pos.z - b.pos.z), l = d.length(); d.normalize();
          const edge = Math.hypot(b.pos.x, b.pos.z); if (edge > R - 2) d.add(V3(-b.pos.x, 0, -b.pos.z).normalize().multiplyScalar(1.5)).normalize();
          b.vel.addScaledVector(d, (14 + diff * 8) * dt);
          b.cd -= dt; if (l < 4 && edge < R - 1.5) dash(b, d.x, d.z);
        }
        for (const b of all) {
          if (b.drop) { b.vel.y = (b.vel.y || 0) - 30 * dt; b.pos.y += b.vel.y * dt; if (b.pos.y <= 0) { b.pos.y = 0; b.vel.y = 0; b.drop = false; fx.emit('ring', b.pos, 0xffffff, 0.4); ctx.sfx('land'); } b.r.anim(dt, 0, false, b.vel.y); continue; }
          if (b.fall) { b.fall += dt; b.vel.y = (b.vel.y || 0) - 30 * dt; b.pos.addScaledVector(b.vel, dt); b.r.group.rotation.x += dt * 4; if (b.fall > 1.4) { b.r.group.rotation.x = 0; if (b.isP) { if (!ctx.hurt(null)) respawn(b); } else respawn(b); } continue; }
          b.cd -= b.isP ? dt : 0; b.shield = Math.max(0, b.shield - dt); if (b.spd > 1 && (b.spdT -= dt) < 0) b.spd = 1; if (b.pow > 1 && (b.powT -= dt) < 0) b.pow = 1;
          b.vel.multiplyScalar(Math.exp(-dt * 3.2)); b.vel.y = 0;
          const max = 7 * b.spd; const hs = Math.hypot(b.vel.x, b.vel.z); if (hs > max * 2.2) b.vel.multiplyScalar(max * 2.2 / hs);
          b.pos.addScaledVector(b.vel, dt);
          if (hs > 0.4) { const t = Math.atan2(b.vel.x, b.vel.z); let df = t - b.face; df = Math.atan2(Math.sin(df), Math.cos(df)); b.face += df * Math.min(1, dt * 10); }
          b.r.group.rotation.y = b.face; b.r.anim(dt, hs, true, 0);
          if (b.spd > 1 || b.pow > 1 || b.shield > 0) fx.emit('trail', b.pos.clone().setY(1), b.shield > 0 ? 0x22e1ff : b.pow > 1 ? 0xff3d6e : 0x3dffa8);
          if (Math.hypot(b.pos.x, b.pos.z) > R + 0.3) { b.fall = 0.001; b.vel.y = 2; ctx.sfx('whoosh');
            if (!b.isP) { ctx.combo(b.pos); ctx.score(200, b.pos.clone().setY(2)); ctx.float('ÉJECTÉ !', b.pos.clone().setY(3), '#ff8ae6', 26); fx.emit('burst', b.pos, 0xff8ae6, 0.7); } else ctx.breakCombo(); }
        }
        for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
          const a = all[i], b = all[j]; if (a.fall || b.fall || a.drop || b.drop) continue;
          const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, l = Math.hypot(dx, dz);
          if (l < 1.3 && l > 0.001) {
            const nx = dx / l, nz = dz / l, rv = (a.vel.x - b.vel.x) * nx + (a.vel.z - b.vel.z) * nz;
            const ma = a.shield > 0 ? 8 : 1, mb = b.shield > 0 ? 8 : 1;
            if (rv > 0) { const J = (1.9 * rv) / (1 / ma + 1 / mb); a.vel.x -= J / ma * nx * b.pow; a.vel.z -= J / ma * nz * b.pow; b.vel.x += J / mb * nx * a.pow; b.vel.z += J / mb * nz * a.pow;
              if (rv > 5) { const mp = V3((a.pos.x + b.pos.x) / 2, 1, (a.pos.z + b.pos.z) / 2); fx.emit('sparks', mp, 0xffffff, 0.5); ctx.sfx('pop', 2); if (a.isP || b.isP) ctx.cam.shake(0.15); } }
            const ov = (1.3 - l) / 2; a.pos.x -= nx * ov; a.pos.z -= nz * ov; b.pos.x += nx * ov; b.pos.z += nz * ov;
          }
        }
        bonT -= dt; if (bonT < 0 && bonus.count() < 2) { bonT = rng.range(3, 5); const g = bonus.get(); const B = rng.pick(BON); const [x, z] = randInDisk(rng, R - 2); g.position.set(x, 1, z); g.userData.B = B;
          g.children[0].material = mat(B.c, { rough: 0.05, clearcoat: 1, emissive: B.c, ei: 0.6, flat: true }); g.children[1].material.color.set(B.c); fx.emit('bonus', g.position, B.c, 0.5); }
        bonus.each((g) => { g.rotation.y += dt * 3; g.position.y = 1 + Math.sin(ctx.time * 4) * 0.2;
          for (const b of all) if (!b.fall && !b.drop && dist2(g.position, b.pos) < 1.1) { const B = g.userData.B; bonus.free(g);
            if (B.k === 'speed') { b.spd = 1.5; b.spdT = 5; } else if (B.k === 'power') { b.pow = 2.2; b.powT = 6; } else if (B.k === 'shield') b.shield = 5; else if (b.isP) ctx.score(100, b.pos.clone().setY(2));
            fx.emit('bonus', b.pos, B.c); if (b.isP) { ctx.sfx('power'); ctx.float(B.t, b.pos.clone().setY(3), '#ffffff', 22); } break; } });
        ring.visible = me.cd <= 0 && !me.fall; ring.position.set(me.pos.x, 0.04, me.pos.z); ring.material.opacity = 0.5 + Math.sin(ctx.time * 8) * 0.3;
        ctx.focus = me.pos;
      },
    };
  },
};

// ---------------------------------------------------------------- EMPILEMENT
export const stack = {
  id: 'stack', name: 'Empilement', cat: 'arcade', icon: '🧱', desc: 'Touche pour poser le bloc qui glisse. Ce qui dépasse tombe : vise la perfection pour bâtir haut !',
  controls: 'tap', themes: ['space', 'neon', 'meadow', 'lava', 'desert'], time: 0, lives: 0, par: 1100, goal: 'Empile au moins 8 blocs',
  world: () => ({ low: true, clear: 30 }),
  setup(ctx) {
    const { rng, diff, fx } = ctx, BH = 0.55;
    const hue0 = rng(), colAt = (i) => new THREE.Color().setHSL((hue0 + i * 0.03) % 1, 0.75, 0.6);
    const baseB = mesh(new THREE.BoxGeometry(4, 6, 4), new THREE.MeshPhysicalMaterial({ color: colAt(0), roughness: 0.3, clearcoat: 1 })); baseB.position.y = -3; ctx.add(baseB);
    let top = { x: 0, z: 0, w: 4, d: 4, y: 0 }, cur = null, axis = 'x', dir = 1, speed = 0, placed = 0, perfect = 0, over = false;
    const falling = [];
    const block = (w, d, i) => { const m = mesh(new THREE.BoxGeometry(w, BH, d), new THREE.MeshPhysicalMaterial({ color: colAt(i), roughness: 0.3, clearcoat: 1, emissive: colAt(i), emissiveIntensity: 0.06 })); ctx.add(m); return m; };
    const spawn = () => { axis = placed % 2 ? 'z' : 'x'; dir = 1; speed = 3.4 + placed * 0.08 + diff * 2;
      const m = block(top.w, top.d, placed + 1); cur = { m, x: axis === 'x' ? -4.6 : top.x, z: axis === 'z' ? -4.6 : top.z, y: top.y + BH, w: top.w, d: top.d }; m.position.set(cur.x, cur.y - BH / 2, cur.z); };
    const camAt = () => ctx.cam.set(V3(9.5, top.y + 8.5, 11.5), V3(0, top.y - 0.8, 0), { k: 2.5, fov: 50 });
    camAt(); ctx.light(0, 0);
    const drop = (x, z, w, d, i, y) => { const m = block(w, d, i); m.position.set(x, y - BH / 2, z); falling.push({ m, vy: 0, rx: (Math.random() - 0.5) * 3, t: 0 }); };
    const place = () => {
      if (!cur || over) return;
      const k = axis, off = cur[k] - top[k], size = k === 'x' ? top.w : top.d, ov = size - Math.abs(off);
      if (ov <= 0) { over = true; drop(cur.x, cur.z, cur.w, cur.d, placed + 1, cur.y); ctx.remove(cur.m); cur = null; ctx.sfx('bad'); ctx.cam.shake(0.3); ctx.after(0.8, () => ctx.end(placed >= 8)); return; }
      placed++;
      if (Math.abs(off) < 0.12) { cur[k] = top[k]; perfect++; ctx.combo(V3(cur.x, cur.y, cur.z)); ctx.score(25 + perfect * 5, V3(cur.x, cur.y + 1, cur.z)); ctx.float('PARFAIT !', V3(cur.x, cur.y + 2, cur.z), '#22e1ff', 22); ctx.sfx('combo', perfect);
        fx.emit('ring', V3(cur.x, cur.y, cur.z), 0xffffff, 0.35);
        if (perfect >= 4 && cur.w < 4 && cur.d < 4) { if (k === 'x') cur.w = Math.min(4, cur.w + 0.3); else cur.d = Math.min(4, cur.d + 0.3); ctx.float('AGRANDI !', V3(cur.x, cur.y + 2.8, cur.z), '#3dffa8', 18); } }
      else {
        perfect = 0; ctx.breakCombo(); ctx.sfx('pop', 3);
        const nc = (cur[k] + top[k]) / 2 + (off > 0 ? 0 : 0), newC = top[k] + off / 2; void nc;
        const cutLen = Math.abs(off), cutC = newC + Math.sign(off) * (ov / 2 + cutLen / 2);
        if (k === 'x') { drop(cutC, cur.z, cutLen, cur.d, placed, cur.y); cur.w = ov; cur.x = newC; } else { drop(cur.x, cutC, cur.w, cutLen, placed, cur.y); cur.d = ov; cur.z = newC; }
        ctx.score(10, V3(cur.x, cur.y + 1, cur.z), { quiet: true });
      }
      cur.m.geometry.dispose(); cur.m.geometry = new THREE.BoxGeometry(cur.w, BH, cur.d); cur.m.position.set(cur.x, cur.y - BH / 2, cur.z);
      fx.emit('dust', V3(cur.x, cur.y - BH, cur.z), 0xffffff, 0.5);
      top = { x: cur.x, z: cur.z, w: cur.w, d: cur.d, y: cur.y }; camAt(); spawn();
      if (placed % 10 === 0) { ctx.msg(`${placed} ÉTAGES !`, true, 1); fx.emit('victory', V3(0, top.y, 0), 0xffffff, 0.4); }
    };
    return {
      start() { spawn(); },
      update(dt) {
        if (cur) { cur[axis] += dir * speed * dt; if (Math.abs(cur[axis]) > 6) { cur[axis] = Math.sign(cur[axis]) * 6; dir *= -1; } cur.m.position.set(cur.x, cur.y - BH / 2, cur.z); }
        for (let i = falling.length - 1; i >= 0; i--) { const f = falling[i]; f.t += dt; f.vy -= 22 * dt; f.m.position.y += f.vy * dt; f.m.rotation.x += f.rx * dt; f.m.rotation.z += f.rx * 0.6 * dt;
          if (f.t > 2.5) { ctx.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); falling.splice(i, 1); } }
        if (ctx.input.pressed) place();
        ctx.progress(`🧱 ${placed}`);
      },
      tap() { place(); },
    };
  },
};
