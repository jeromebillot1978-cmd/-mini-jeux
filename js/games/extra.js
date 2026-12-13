// ÉPREUVES SUPPLÉMENTAIRES : Sniper (action), Ball Blast (arcade), Block Puzzle (puzzle)
import { THREE, V3, TAU, pool, makeBlock, makeEnemy, makeRobot, glowSprite, floorMat, mat, mesh } from './kit.js';

// ---------------------------------------------------------------- SNIPER
// Toucher une zone : la lunette zoome dessus. Toucher à nouveau : tir. Le vent dévie la balle.
export const sniper = {
  id: 'sniper', name: 'Sniper', cat: 'action', icon: '🔭', desc: 'Depuis un toit, neutralise les drones à longue distance. Vise dans la lunette, compense le vent et épargne les otages.',
  controls: 'tap', hint: ['👆 1er toucher : viser avec la lunette', '👆 2e toucher : tirer (le vent dévie la balle)'], themes: ['meadow', 'neon', 'desert', 'candy', 'ice'],
  time: 60, timeout: 'score', lives: 3, par: 2600, goal: 'Neutralise un maximum de drones',
  world: () => ({ clear: 26, center: [0, -30] }),
  setup(ctx) {
    const { rng, diff, fx, e } = ctx;
    const CAM = V3(0, 12.6, 21);
    const roof = makeBlock(ctx.theme, 10, 12, 6); roof.position.set(0, 11.2, 21.5); ctx.add(roof);
    const rifle = new THREE.Group(); // canon visible en bas de l'écran
    const barrel = mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.4, 10), mat(0x15171f, { metal: 0.9, rough: 0.3 })); barrel.rotation.x = Math.PI / 2; rifle.add(barrel);
    const scopeM = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.9, 12), mat(0x0d0e14, { metal: 0.8, rough: 0.25 })); scopeM.rotation.x = Math.PI / 2; scopeM.position.set(0, 0.2, 0.3); rifle.add(scopeM);
    const lens = mesh(new THREE.CircleGeometry(0.11, 16), mat(0x22e1ff, { emissive: 0x22e1ff, ei: 1.5 }), { cast: false }); lens.position.set(0, 0.2, -0.16); lens.rotation.y = Math.PI; rifle.add(lens);
    rifle.position.set(0.9, 11.9, 19.6); ctx.add(rifle);
    // toits cibles
    const roofs = [];
    for (let i = 0; i < 9; i++) {
      const w = rng.range(4, 8), h = rng.range(2, 15), x = rng.range(-34, 34), z = -12 - i * 7 - rng.range(0, 5);
      const b = makeBlock(ctx.theme, w, h + 30, w * rng.range(0.7, 1.2)); b.position.set(x, h, z); ctx.add(b); roofs.push({ x, y: h, z, w, g: b });
    }
    // lunette (calque HTML)
    const sc = document.createElement('div'); sc.id = 'scope-ov';
    sc.innerHTML = '<div class="sc-ring"></div><div class="sc-h"></div><div class="sc-v"></div><div class="sc-mil"></div><div class="sc-dot"></div>';
    document.body.appendChild(sc);
    const st = document.createElement('style'); st.textContent = `#scope-ov{position:fixed;inset:0;pointer-events:none;z-index:8;opacity:0;transition:opacity .2s}
      #scope-ov.on{opacity:1}#scope-ov .sc-ring{position:absolute;left:50%;top:50%;width:min(78vw,78vh);aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;
      box-shadow:0 0 0 200vmax rgba(2,3,8,.93),inset 0 0 40px rgba(0,0,0,.8);border:3px solid rgba(34,225,255,.6)}
      #scope-ov .sc-h,#scope-ov .sc-v{position:absolute;left:50%;top:50%;background:rgba(255,40,90,.85);transform:translate(-50%,-50%)}
      #scope-ov .sc-h{width:min(78vw,78vh);height:1.5px}#scope-ov .sc-v{height:min(78vw,78vh);width:1.5px}
      #scope-ov .sc-mil{position:absolute;left:50%;top:50%;width:min(30vw,30vh);height:12px;transform:translate(-50%,6px);background:repeating-linear-gradient(90deg,rgba(255,40,90,.8) 0 2px,transparent 2px 10%)}
      #scope-ov .sc-dot{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#ff2a5a;box-shadow:0 0 8px #ff2a5a}`;
    document.head.appendChild(st);
    // cibles : drones + otages
    const targets = [];
    const spawn = () => {
      const r = rng.pick(roofs), fly = rng.chance(0.35);
      const d = makeEnemy(0xff2a5a, rng.chance(0.3)); d.scale.setScalar(1.3); ctx.add(d);
      const base = V3(r.x + rng.range(-r.w / 3, r.w / 3), r.y + (fly ? rng.range(3, 8) : 0.1), r.z);
      d.position.copy(base);
      const t = { d, base, ph: rng() * TAU, amp: fly ? rng.range(2, 5) : rng.range(0, 1.2), sp: rng.range(0.4, 1) * (1 + diff), host: null, dead: false };
      if (!fly && rng.chance(0.35 + diff * 0.25)) { const h = makeRobot('ghost'); h.group.scale.setScalar(1.1); h.group.position.copy(base).add(V3(rng.sign() * 1.4, 0, 0.3)); ctx.add(h.group); t.host = h; t.amp = 0; }
      targets.push(t);
    };
    for (let i = 0; i < 4; i++) spawn();
    let scoped = false, aim = V3(), sway = 0, cool = 0, wind = 0, windT = 0, scopeT = 0, kills = 0;
    const setWind = () => { wind = Math.round(rng.range(-1, 1) * (2 + diff * 3)); windT = 10; };
    setWind();
    const wide = () => { scoped = false; sc.classList.remove('on'); ctx.cam.set(CAM, V3(0, 7, -30), { k: 4, fov: 55 }); rifle.visible = true; };
    ctx.cam.set(CAM, V3(0, 7, -30), { cut: true, k: 4, fov: 55 }); ctx.light(0, -30);
    const hitObjs = () => targets.flatMap((t) => [t.d, ...(t.host ? [t.host.group] : [])]);
    const scopeOn = (tp) => {
      const h = ctx.pick(tp, [...hitObjs(), ...roofs.map((r) => r.g)]);
      if (h) aim.copy(h.point); else { const r = ctx.ray(tp).ray; aim.copy(r.origin).addScaledVector(r.direction, 55); }
      scoped = true; sway = 1; scopeT = 0; sc.classList.add('on'); rifle.visible = false; ctx.sfx('zap');
      ctx.cam.set(CAM, aim, { k: 7, fov: 7 });
    };
    const fire = (tp) => {
      if (cool > 0) return; cool = 0.7;
      const ray = ctx.ray(tp).ray, obj = hitObjs();
      // point visé, puis dérive due au vent (proportionnelle au carré de la distance)
      const rc = new THREE.Raycaster(ray.origin, ray.direction); rc.camera = e.camera; // les sprites ont besoin de la caméra
      const first = rc.intersectObjects(obj, true).find((h) => !h.object.isSprite);
      const P = first ? first.point : ray.origin.clone().addScaledVector(ray.direction, 60);
      const dist = P.distanceTo(CAM), drift = wind * (dist / 50) ** 2 * 0.9;
      const real = P.clone().add(V3(drift, -((dist / 60) ** 2) * 0.25, 0));
      const dir = real.clone().sub(CAM).normalize();
      rc.set(CAM.clone(), dir); const hit = rc.intersectObjects(obj, true).find((h) => !h.object.isSprite);
      ctx.sfx('shoot'); ctx.sfx('boom'); ctx.cam.shake(0.12); fx.flash(rifle.position, 0xffc070, 2, 0.15);
      for (let i = 0; i < 24; i++) { const k = i / 24, p = CAM.clone().lerp(hit ? hit.point : real, k); fx.glow.spawn(p.x, p.y - 0.3 * (1 - k), p.z, 0, 0, 0, 0.25 + k * 0.2, 0.12, 0.02, 1, 0.85, 0.5); }
      let tgt = null; if (hit) { let o = hit.object; while (o && !obj.includes(o)) o = o.parent; tgt = o; }
      const t = tgt && targets.find((q) => q.d === tgt || q.host?.group === tgt);
      if (!t) { fx.emit('sparks', real, 0xffd23f, 0.4); ctx.breakCombo(); ctx.float(Math.abs(drift) > 0.4 ? 'DÉVIÉ PAR LE VENT' : 'RATÉ', real, '#ff8aa0', 18); }
      else if (t.host && tgt === t.host.group) {
        fx.emit('burst', hit.point, 0xffffff, 0.6); ctx.float('OTAGE TOUCHÉ !', hit.point.clone().setY(hit.point.y + 1.5), '#ff2a5a', 24); ctx.remove(t.host.group); t.host = null; ctx.hurt(hit.point);
      } else {
        const eye = t.d.userData.body.children[3].getWorldPosition(V3()), crit = hit.point.distanceTo(eye) < 0.45;
        const pts = Math.round((100 + dist * 3) * (crit ? 2 : 1));
        ctx.boom(t.d.position.clone().setY(t.d.position.y + 0.8), 0xff5a2a, 0.8); ctx.combo(hit.point); ctx.score(pts, hit.point.clone().setY(hit.point.y + 1));
        ctx.float(`${Math.round(dist)} m${crit ? ' · CRITIQUE' : ''}`, hit.point.clone().setY(hit.point.y + 2.2), crit ? '#ffd23f' : '#22e1ff', 22);
        ctx.remove(t.d); if (t.host) { const h = t.host; ctx.after(1.2, () => ctx.remove(h.group)); ctx.score(80, h.group.position.clone().setY(h.group.position.y + 2.5), { noMult: true }); ctx.float('OTAGE SAUVÉ', h.group.position.clone().setY(h.group.position.y + 3), '#39ff8a', 18); }
        targets.splice(targets.indexOf(t), 1); kills++; ctx.after(0.8, spawn); if (kills % 4 === 0) ctx.after(1.2, spawn);
      }
      ctx.after(0.35, wide);
    };
    return {
      update(dt) {
        cool -= dt; windT -= dt; if (windT < 0) { setWind(); ctx.float(`VENT ${wind > 0 ? '→' : wind < 0 ? '←' : '·'} ${Math.abs(wind)}`, V3(0, 14, 0), '#9feaff', 20); }
        for (const t of targets) { t.d.position.x = t.base.x + Math.sin(ctx.time * t.sp + t.ph) * t.amp; t.d.position.y = t.base.y + Math.sin(ctx.time * 2 + t.ph) * 0.2;
          t.d.userData.body.rotation.y = Math.sin(ctx.time + t.ph) * 0.6; if (t.host) t.host.anim(dt, 0, true, 0); }
        if (scoped) {
          scopeT += dt; sway = Math.max(0.25, 1 - scopeT * 0.6) * (0.6 + diff * 0.6);
          const m = ctx.input.move; aim.x += m.x * dt * 6; aim.y -= m.y * dt * 6;
          e.rig.look.set(aim.x + Math.sin(ctx.time * 1.3) * 0.35 * sway, aim.y + Math.sin(ctx.time * 2.1) * 0.22 * sway, aim.z);
          if (ctx.input.pressed) fire({ x: 0, y: 0 });
          if (scopeT > 7) wide();
        } else if (ctx.input.pressed) scopeOn({ x: 0, y: 0 });
        ctx.progress(`Vent ${wind > 0 ? '→' : wind < 0 ? '←' : '·'} ${Math.abs(wind)} · ${kills} drones`);
      },
      tap(tp) { if (scoped) fire(tp); else scopeOn(tp); },
      debugWind(v) { wind = v; windT = 99; }, // utilisé par les tests automatiques
      dispose() { sc.remove(); st.remove(); },
    };
  },
};

// ---------------------------------------------------------------- BALL BLAST (explose boule)
const ballTex = (hp, col) => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d');
  x.font = '900 46px Orbitron, Rajdhani, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 8; x.strokeStyle = 'rgba(0,0,0,.75)'; x.strokeText(hp, 64, 34); x.fillStyle = '#fff'; x.shadowColor = col; x.shadowBlur = 14; x.fillText(hp, 64, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
export const ballblast = {
  id: 'ballblast', name: 'Ball Blast', cat: 'arcade', icon: '💣', desc: 'Ton canon tire en continu : fais exploser les boules numérotées. Chaque boule détruite se divise en deux plus petites. Ne te fais pas écraser.',
  controls: 'tap', hint: ['👆 Glisse le doigt (ou la souris) pour déplacer le canon', '⌨️ Q/D ou flèches'], themes: ['neon', 'meadow', 'ice', 'candy', 'space'],
  time: 60, timeout: 'score', lives: 3, par: 4000, goal: 'Explose un maximum de boules',
  setup(ctx) {
    const { rng, diff, fx } = ctx, W = 8, Hmax = 15;
    const floor = makeBlock(ctx.theme, W * 2 + 2, 1, 6); ctx.add(floor);
    const wall = mesh(new THREE.PlaneGeometry(W * 2 + 1.2, 17), floorMat(ctx.theme, 5), { cast: false }); wall.position.set(0, 8.5, -2.6); ctx.add(wall); // fond quadrillé sombre
    [-1, 1].forEach((s) => { const w = mesh(new THREE.BoxGeometry(0.4, 16, 0.4), mat(ctx.theme.accents[s > 0 ? 1 : 0], { emissive: ctx.theme.accents[s > 0 ? 1 : 0], ei: 1.6 }), { cast: false }); w.position.set(s * (W + 0.6), 8, -0.5); ctx.add(w); });
    ctx.cam.set(V3(0, 7.6, 21), V3(0, 6.6, 0), { cut: true, k: 3, fov: 52 }); ctx.light(0, 0);
    const can = new THREE.Group(); ctx.add(can);
    const body = mesh(new THREE.BoxGeometry(1.6, 0.7, 1.2), mat(0x1a1d2a, { metal: 0.8, rough: 0.3 })); body.position.y = 0.55; can.add(body);
    [-0.6, 0.6].forEach((x) => { const wh = mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.3, 16), mat(0x0b0c12, { rough: 0.6 })); wh.rotation.z = Math.PI / 2; wh.position.set(x, 0.35, 0); can.add(wh); });
    const tur = mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.3, 14), mat(ctx.theme.accents[0], { metal: 0.6, rough: 0.25, emissive: ctx.theme.accents[0], ei: 0.4 })); tur.position.y = 1.4; can.add(tur);
    const muz = glowSprite(0x22e1ff, 1.2, 0.8); muz.position.y = 2.1; can.add(muz);
    const bullets = pool(() => mesh(new THREE.CapsuleGeometry(0.07, 0.35, 3, 6), mat(0x9ff4ff, { emissive: 0x22e1ff, ei: 3 }), { cast: false }), 90, ctx);
    const COLS = [0x39ff8a, 0x22e1ff, 0xb02cff, 0xff2fd0, 0xff7a1a, 0xff2a5a];
    const balls = [];
    const R = [0, 0.7, 1.05, 1.45, 1.85], BOUNCE = [0, 12, 14, 15.5, 17];
    const addBall = (size, hp, x, y, vx, vy) => {
      const col = COLS[Math.min(COLS.length - 1, Math.floor(Math.log2(hp + 1) - 1))] ?? COLS[0];
      const m = mesh(new THREE.SphereGeometry(R[size], 28, 20), new THREE.MeshPhysicalMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.2, clearcoat: 1 }));
      m.position.set(x, y, 0); ctx.add(m);
      const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: ballTex(hp, '#' + col.toString(16).padStart(6, '0')), depthTest: false, transparent: true })); label.scale.set(R[size] * 2.2, R[size] * 1.1, 1); label.renderOrder = 20; m.add(label);
      balls.push({ m, label, size, hp, maxHp: hp, x, y, vx, vy, col, shown: hp });
    };
    const kill = (b) => { ctx.remove(b.m); b.label.material.map.dispose(); b.label.material.dispose(); b.m.material.dispose(); b.m.geometry.dispose(); balls.splice(balls.indexOf(b), 1); };
    let cx = 0, fireT = 0, rate = 11, dmg = 1, boostT = 0, wave = 0, spawnT = 1.2, inv = 0;
    const drops = [];
    const spawn = () => {
      wave++; const size = wave === 1 ? 2 : Math.min(4, 2 + Math.floor(rng() * (1 + wave / 4 + diff * 1.5)));
      const hp = Math.round((6 + wave * 5) * (0.7 + diff * 0.9) * (size / 2.5) * rng.range(0.8, 1.3)), side = rng.sign();
      addBall(size, hp, side * (W + 2), Hmax - 2, -side * rng.range(2, 3.4), 0);
    };
    return {
      update(dt) {
        // déplacement : doigt / souris maintenus, ou clavier
        const p = ctx.input.ptr; let tx = cx;
        if (p.down) { const hit = ctx.ray({ x: p.x, y: p.y }).ray.intersectPlane(new THREE.Plane(V3(0, 0, 1), 0), V3()); if (hit) tx = hit.x; }
        tx += ctx.input.move.x * 14 * dt;
        tx = Math.max(-W + 0.9, Math.min(W - 0.9, tx)); cx += (tx - cx) * Math.min(1, dt * 18); can.position.x = cx;
        can.rotation.z = (cx - tx) * 0.05;
        // tir automatique
        fireT -= dt; if (boostT > 0) boostT -= dt; else { rate = 11; dmg = 1; }
        if (fireT < 0) { fireT = 1 / rate; [-0.12, 0.12].forEach((o) => { const b = bullets.get(); if (b) b.position.set(cx + o, 2.1, 0); }); if (Math.random() < 0.3) ctx.sfx('tick'); muz.scale.setScalar(1 + Math.random() * 0.6); }
        bullets.each((b) => { b.position.y += 32 * dt; if (b.position.y > Hmax + 2) { bullets.free(b); return; }
          for (const ball of balls) { if (Math.hypot(b.position.x - ball.x, b.position.y - ball.y) < R[ball.size]) { bullets.free(b); ball.hp -= dmg; ctx.score(dmg, null); if (Math.random() < 0.25) fx.emit('trail', b.position, ball.col); break; } } });
        // boules
        spawnT -= dt;
        if (spawnT < 0 && balls.reduce((a, b) => a + b.size, 0) < 3 + wave * 0.6 + diff * 3) { spawn(); spawnT = Math.max(2.2, 6 - wave * 0.3 - diff * 2); }
        for (const b of [...balls]) {
          b.vy -= 16 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.y < R[b.size]) { b.y = R[b.size]; b.vy = BOUNCE[b.size]; fx.emit('dust', V3(b.x, 0.1, 0), b.col, 0.4); }
          if (Math.abs(b.x) > W - R[b.size] && Math.sign(b.x) === Math.sign(b.vx) && Math.abs(b.x) < W + 0.5) b.vx *= -1;
          b.m.position.set(b.x, b.y, 0); b.m.rotation.z -= b.vx * dt / R[b.size];
          if (b.shown !== Math.max(0, b.hp)) { b.shown = Math.max(0, b.hp); b.label.material.map.dispose(); b.label.material.map = ballTex(b.shown, '#fff'); b.m.scale.setScalar(1.06); } else b.m.scale.setScalar(1 + (b.m.scale.x - 1) * 0.8);
          if (b.hp <= 0) {
            const pos = V3(b.x, b.y, 0); fx.emit('burst', pos, b.col, 0.4 + b.size * 0.25); ctx.sfx('pop', 8 - b.size); ctx.cam.shake(0.05 * b.size);
            ctx.combo(pos); ctx.score(20 * b.size, pos);
            if (b.size > 1) { const nh = Math.max(1, Math.round(b.maxHp / 2)); addBall(b.size - 1, nh, b.x - 0.3, b.y, -Math.abs(b.vx) - 1, 7); addBall(b.size - 1, nh, b.x + 0.3, b.y, Math.abs(b.vx) + 1, 7); }
            if (rng.chance(0.14)) { const d = mesh(new THREE.OctahedronGeometry(0.4), mat(0xffd23f, { emissive: 0xffc000, ei: 2, flat: true })); d.position.copy(pos); ctx.add(d); drops.push({ d, vy: 3 }); }
            kill(b); continue;
          }
          if (inv <= 0 && Math.abs(b.x - cx) < R[b.size] + 0.45 && b.y - R[b.size] < 1.4) { inv = 1.6; b.vy = BOUNCE[b.size] + 3; ctx.hurt(V3(cx, 1.5, 0)); }
        }
        if (inv > 0) { inv -= dt; can.visible = Math.floor(inv * 14) % 2 === 0; } else can.visible = true;
        for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.vy -= 12 * dt; d.d.position.y = Math.max(0.5, d.d.position.y + d.vy * dt); d.d.rotation.y += dt * 4;
          if (Math.abs(d.d.position.x - cx) < 1.1 && d.d.position.y < 2) { ctx.remove(d.d); drops.splice(i, 1); boostT = 6; rate = 20; dmg = 2; ctx.sfx('power'); ctx.float('SURCHAUFFE x2', V3(cx, 3, 0), '#ffd23f', 22); fx.emit('bonus', V3(cx, 1, 0), 0xffd23f); }
          else if (d.vy < -15) { ctx.remove(d.d); drops.splice(i, 1); } }
        ctx.progress(`Vague ${wave}${boostT > 0 ? ' · SURCHAUFFE' : ''}`);
      },
      dispose() { while (balls.length) kill(balls[0]); },
    };
  },
};

// ---------------------------------------------------------------- BLOCK PUZZLE
const SHAPES = [[[0, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [0, 1], [0, 2], [0, 3]],
  [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [0, 2], [1, 2]], [[0, 0], [1, 0], [2, 0], [0, 1]],
  [[0, 0], [1, 0], [2, 0], [1, 1]], [[1, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]], [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]]];
export const blockpuzzle = {
  id: 'blockpuzzle', name: 'Block Puzzle', cat: 'puzzle', icon: '🟦', desc: 'Glisse les pièces sur la grille 8×8. Complète des lignes ou des colonnes pour les faire exploser. Partie finie quand plus rien ne rentre.',
  controls: 'tap', hint: ['👆 Glisse une pièce sur la grille, relâche pour la poser'], themes: ['neon', 'space', 'ice', 'meadow', 'candy'],
  time: 120, timeout: 'score', lives: 0, par: 3200, goal: 'Fais exploser un maximum de lignes',
  setup(ctx) {
    const { rng, diff, fx } = ctx, N = 8, C = 1.08, BZ = -1.6;
    const board = makeBlock(ctx.theme, N * C + 0.8, 0.6, N * C + 0.8); board.position.z = BZ; ctx.add(board);
    const cellM = mat(0x0c0f1a, { rough: 0.5, metal: 0.4 });
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const c = mesh(new THREE.BoxGeometry(C * 0.92, 0.04, C * 0.92), cellM, { cast: false }); c.position.set((i - 3.5) * C, 0.02, BZ + (j - 3.5) * C); ctx.add(c); }
    const tray = makeBlock(ctx.theme, N * C + 0.8, 0.4, 3.4, { accent: false }); tray.position.set(0, -0.1, 5.6); ctx.add(tray);
    ctx.cam.set(V3(0, 16, 8.2), V3(0, 0, 1.2), { cut: true, k: 3, fov: 50 }); ctx.light(0, 1);
    const COLS = [0x22e1ff, 0xff2fd0, 0x39ff8a, 0xffd23f, 0xb02cff, 0xff7a1a];
    const boxG = new THREE.BoxGeometry(C * 0.9, 0.5, C * 0.9);
    const bm = (c) => mat(c, { rough: 0.25, metal: 0.3, clearcoat: 1, emissive: c, ei: 0.45 });
    const grid = Array.from({ length: N }, () => new Array(N).fill(null));
    const ghostM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false });
    const ghosts = Array.from({ length: 9 }, () => { const g = new THREE.Mesh(boxG, ghostM); g.visible = false; ctx.add(g); return g; });
    const SLOT = [-3.4, 0, 3.4];
    let pieces = [], drag = null, streak = 0, moves = 0;
    const pick = () => { const pool2 = diff > 0.5 ? SHAPES : SHAPES.filter((s) => s.length < 9 || rng.chance(0.4)); return rng.pick(pool2); };
    const makePiece = (slot) => {
      const sh = pick(), col = rng.pick(COLS), g = new THREE.Group(); const w = Math.max(...sh.map((c) => c[0])) + 1, h = Math.max(...sh.map((c) => c[1])) + 1;
      sh.forEach(([x, y]) => { const b = mesh(boxG, bm(col)); b.position.set(x * C, 0.25, y * C); g.add(b); });
      const ctr = V3((w - 1) * C / 2, 0, (h - 1) * C / 2);
      const p = { g, sh, col, slot, ctr, home: V3(SLOT[slot] - ctr.x * 0.55, 0.3, 5.6 - ctr.z * 0.55) };
      g.position.copy(p.home); g.scale.setScalar(0.55); ctx.add(g); return p;
    };
    const deal = () => { pieces = [0, 1, 2].map(makePiece); pieces.forEach((p) => { p.g.scale.setScalar(0.01); }); };
    const fits = (sh, i, j) => sh.every(([x, y]) => i + x >= 0 && j + y >= 0 && i + x < N && j + y < N && !grid[j + y][i + x]);
    const anyFit = (sh) => { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (fits(sh, i, j)) return true; return false; };
    const cellOf = (p) => [Math.round(p.g.position.x / C + 3.5), Math.round((p.g.position.z - BZ) / C + 3.5)];
    const place = (p, i, j) => {
      p.sh.forEach(([x, y]) => { const b = mesh(boxG, bm(p.col)); b.position.set((i + x - 3.5) * C, 1.2, BZ + (j + y - 3.5) * C); b.userData.fall = 0.001; ctx.add(b); grid[j + y][i + x] = b; });
      ctx.remove(p.g); pieces = pieces.filter((q) => q !== p); ctx.sfx('land'); moves++;
      ctx.score(p.sh.length * 5, null);
      const rows = [], cols = [];
      for (let k = 0; k < N; k++) { if (grid[k].every(Boolean)) rows.push(k); if (grid.every((r) => r[k])) cols.push(k); }
      const lines = rows.length + cols.length;
      if (lines) {
        const cells = new Set(); rows.forEach((r) => { for (let k = 0; k < N; k++) cells.add(r * N + k); }); cols.forEach((c) => { for (let k = 0; k < N; k++) cells.add(k * N + c); });
        let n = 0; cells.forEach((id) => { const r = Math.floor(id / N), c = id % N, b = grid[r][c]; if (!b) return; grid[r][c] = null; n++;
          ctx.after(n * 0.012, () => { fx.emit('burst', b.position, b.material.color.getHex(), 0.35); ctx.remove(b); }); });
        streak++; const pts = 100 * lines * lines + (streak > 1 ? 50 * streak : 0);
        ctx.combo(V3(0, 1, BZ)); ctx.score(pts, V3(0, 2, BZ)); ctx.sfx(lines > 1 ? 'win' : 'good'); ctx.cam.shake(0.1 * lines);
        ctx.float(lines > 1 ? `${lines} LIGNES !` : 'LIGNE !', V3(0, 3, BZ), '#22e1ff', 26); if (streak > 1) ctx.float(`SÉRIE x${streak}`, V3(0, 4, BZ), '#ffd23f', 20);
      } else { streak = 0; ctx.breakCombo(); }
      if (!pieces.length) deal();
      if (!pieces.some((q) => anyFit(q.sh))) { ctx.msg('PLUS DE PLACE', true, 1.2); ctx.after(1.2, () => ctx.end(ctx.points >= blockpuzzle.par * 0.3)); }
    };
    deal();
    return {
      idle(dt) { pieces.forEach((p) => { const s = p.g.scale.x; p.g.scale.setScalar(s + (0.55 - s) * Math.min(1, (dt || 0.016) * 8)); }); },
      update(dt) {
        const ptr = ctx.input.ptr;
        if (ptr.pressed && !drag) { const h = ctx.pick({ x: ptr.x, y: ptr.y }, pieces.map((p) => p.g)); if (h) { drag = pieces.find((p) => p.g === h.obj); ctx.sfx('click'); } }
        ghosts.forEach((g) => (g.visible = false));
        for (const p of pieces) {
          if (p === drag) {
            const w = ctx.groundAt({ x: ptr.x, y: ptr.y }, 0.6); if (w) p.g.position.lerp(V3(w.x - p.ctr.x, 0.9, w.z - p.ctr.z - 1.8), Math.min(1, dt * 25));
            p.g.scale.setScalar(p.g.scale.x + (1 - p.g.scale.x) * Math.min(1, dt * 15));
            const [i, j] = cellOf(p);
            if (fits(p.sh, i, j)) p.sh.forEach(([x, y], k) => { ghosts[k].visible = true; ghosts[k].position.set((i + x - 3.5) * C, 0.28, BZ + (j + y - 3.5) * C); ghostM.color.set(p.col); });
            if (!ptr.down) { drag = null; if (fits(p.sh, i, j)) { place(p, i, j); break; } else ctx.sfx('bad'); }
          } else { p.g.position.lerp(p.home, Math.min(1, dt * 12)); const s = p.g.scale.x; p.g.scale.setScalar(s + (0.55 - s) * Math.min(1, dt * 10));
            p.g.children.forEach((b) => (b.material = anyFit(p.sh) ? bm(p.col) : mat(0x2a2d3a, { rough: 0.6 }))); }
        }
        for (const row of grid) for (const b of row) if (b && b.userData.fall) { b.position.y = Math.max(0.25, b.position.y - dt * 14); if (b.position.y <= 0.25) b.userData.fall = 0; }
        ctx.progress(`Coups : ${moves}${streak > 1 ? ` · série ${streak}` : ''}`);
      },
    };
  },
};
