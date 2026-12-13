// RÉFLEXE : Click Challenge (cible 3D premium), Réaction instantanée, Séquences lumineuses
import { THREE, V3, TAU, makeArena, makeBlock, makeTarget, makeRobot, glowSprite, groundRing, mat, mesh } from './kit.js';
import { easeOutBack } from '../engine/util.js';

// ---------------------------------------------------------------- CLICK CHALLENGE
export const click = {
  id: 'click', name: 'Click Challenge', cat: 'reflexe', icon: '👆', desc: 'La cible holographique se déplace de plus en plus vite. Touche-la, vise le centre, enchaîne sans rater.',
  controls: 'tap', themes: ['neon', 'space', 'candy', 'meadow', 'ice'], time: 30, timeout: 'score', lives: 0, par: 2800, goal: 'Touche la cible un maximum de fois',
  setup(ctx) {
    const { rng, diff, fx } = ctx;
    ctx.add(makeArena(ctx.theme, 9));
    ctx.cam.set(V3(0, 3.4, 10.5), V3(0, 3.1, 0), { cut: true, k: 3, fov: 52 }); ctx.light(0, 0);
    const tgt = makeTarget(1); ctx.add(tgt);
    const P = tgt.userData.parts;
    const goldM = [0x2a2210, 0xffb800, 0x2a2210, 0xffd86a].map((c, i) => mat(c, { metal: 0.9, rough: 0.18, clearcoat: 1, emissive: i % 2 ? 0xff9000 : 0x000000, ei: i % 2 ? 1.4 : 0 }));
    const normM = P.face.children.slice(0, 4).map((m) => m.material);
    const shadow = mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }), { cast: false }); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02; ctx.add(shadow);
    let base = V3(0, 3, 0), t0 = 0, spawnT = 0, hits = 0, gold = false, goldLife = 0, dying = 0, ph = V3(rng() * 6, rng() * 6, rng() * 6), amp = 0.4;
    const star = new THREE.Group(); const sm = mesh(new THREE.OctahedronGeometry(0.45, 0), mat(0xffd23f, { emissive: 0xffc000, ei: 2, flat: true })); star.add(sm); star.add(glowSprite(0xffd23f, 2.5, 0.7)); star.visible = false; ctx.add(star);
    let starV = V3(), starT = 6 + rng() * 4;
    const respawn = () => {
      base.set(rng.range(-3.6, 3.6), rng.range(1.8, 5), rng.range(-2.5, 1)); spawnT = 0.001; dying = 0;
      gold = rng.chance(0.12 + diff * 0.05); goldLife = 1.6;
      P.face.children.slice(0, 4).forEach((m, i) => (m.material = gold ? goldM[i] : normM[i]));
      P.halo.material.color.set(gold ? 0xffd23f : 0xff2a5a); P.neon.material = mat(gold ? 0xffd23f : 0x22e1ff, { emissive: gold ? 0xffd23f : 0x22e1ff, ei: 3 });
      amp = Math.min(2.2, 0.4 + hits * 0.06 + diff * 0.6); ph.set(rng() * 6, rng() * 6, rng() * 6);
      fx.flash(base, gold ? 0xffd23f : 0x22e1ff, 3, 0.3); ctx.sfx('zap');
    };
    respawn();
    const scaleNow = () => Math.max(0.5, 1 - hits * 0.018 - diff * 0.18) * (gold ? 0.75 : 1);
    return {
      update(dt) {
        const t = ctx.time; t0 += dt;
        const sp = 1 + hits * 0.03 + diff * 0.5 + (gold ? 0.8 : 0);
        const x = base.x + Math.sin(t * 1.3 * sp + ph.x) * amp * 1.4, y = base.y + Math.sin(t * 1.7 * sp + ph.y) * amp * 0.6, z = base.z + Math.sin(t * 0.9 * sp + ph.z) * amp * 0.6;
        const vx = x - tgt.position.x;
        tgt.position.set(Math.max(-4.5, Math.min(4.5, x)), Math.max(1.3, Math.min(5.6, y)), z);
        tgt.rotation.z += (-vx * 3 - tgt.rotation.z) * Math.min(1, dt * 6); tgt.rotation.y = Math.sin(t * 2) * 0.25; tgt.rotation.x = Math.sin(t * 1.6) * 0.12;
        P.neon.rotation.z += dt * 2; P.neon.scale.setScalar(1 + Math.sin(t * 5) * 0.04);
        P.halo.material.opacity = 0.45 + Math.sin(t * 6) * 0.2; P.halo.scale.setScalar(4.2 + Math.sin(t * 6) * 0.5);
        const beat = 1 + Math.max(0, Math.sin(t * 7)) ** 8 * 0.08;
        let s = scaleNow() * beat;
        if (spawnT > 0) { spawnT += dt * 4; s *= easeOutBack(Math.min(1, spawnT)); if (spawnT >= 1) spawnT = 0; }
        if (dying > 0) { dying += dt; s *= Math.max(0, 1 - dying * 8); if (dying > 0.15) respawn(); }
        tgt.scale.setScalar(Math.max(0.001, s));
        shadow.position.set(tgt.position.x, 0.02, tgt.position.z); shadow.scale.setScalar(s * (1.4 - tgt.position.y * 0.12)); shadow.material.opacity = 0.3 - tgt.position.y * 0.03;
        if (gold && !dying) { goldLife -= dt; if (Math.random() < 0.6) fx.emit('trail', tgt.position, 0xffd23f); if (goldLife < 0) { ctx.float('raté !', tgt.position.clone(), '#ff8aa0', 18); respawn(); } }
        starT -= dt;
        if (!star.visible && starT < 0) { star.visible = true; const side = rng.sign(); star.position.set(-side * 6, rng.range(2, 5), rng.range(-1, 1.5)); starV.set(side * (4 + diff * 2), rng.range(-0.5, 0.5), 0); }
        if (star.visible) { star.position.addScaledVector(starV, dt); sm.rotation.y += dt * 6; fx.emit('trail', star.position, 0xffd23f); if (Math.abs(star.position.x) > 7) { star.visible = false; starT = rng.range(5, 9); } }
        ctx.progress(`🎯 ${hits}`);
      },
      tap(tp) {
        if (star.visible) { const hs = ctx.pick(tp, [star]); if (hs) { star.visible = false; starT = rng.range(6, 10); ctx.score(250, star.position); fx.emit('bonus', star.position, 0xffd23f); ctx.sfx('gem'); ctx.float('BONUS !', star.position.clone().setY(star.position.y + 1), '#ffd23f', 24); return; } }
        if (dying) return;
        const h = ctx.pick(tp, [tgt]);
        if (!h) { ctx.breakCombo(); ctx.sfx('bad'); const g = ctx.groundAt(tp, 0); if (g) fx.emit('dust', g, 0xffffff, 0.6); return; }
        const local = tgt.worldToLocal(h.point.clone()), d = Math.hypot(local.x, local.y), bull = d < 0.3;
        hits++; dying = 0.001;
        ctx.combo(h.point); ctx.score(100 * (gold ? 3 : 1) * (bull ? 2 : 1), h.point.clone().setY(h.point.y + 0.6));
        if (bull) ctx.float('CENTRE !', h.point.clone().setY(h.point.y + 1.5), '#22e1ff', 22);
        fx.emit('burst', h.point, gold ? 0xffd23f : 0xff4d8a, bull ? 1.2 : 0.8); fx.emit('sparks', h.point, 0xffffff, 0.6); fx.emit('stars', h.point, 0xffd23f);
        ctx.sfx('pop', Math.min(12, ctx.comboN)); ctx.cam.shake(0.08); ctx.vibrate(15);
      },
    };
  },
};

// ---------------------------------------------------------------- RÉACTION INSTANTANÉE
export const reaction = {
  id: 'reaction', name: 'Réaction instantanée', cat: 'reflexe', icon: '⚡', desc: 'Attends que le signal devienne VERT puis touche l\'écran le plus vite possible. Méfie-toi des leurres !',
  controls: 'tap', themes: ['neon', 'space', 'lava', 'ice'], time: 0, lives: 3, par: 3400, goal: 'Réussis 8 réactions',
  setup(ctx) {
    const { rng, diff, fx } = ctx, ROUNDS = 8;
    ctx.add(makeArena(ctx.theme, 8));
    const ped = mesh(new THREE.CylinderGeometry(1.4, 1.8, 1.4, 32), mat(0x2a2a3a, { metal: 0.7, rough: 0.3 })); ped.position.y = 0.7; ctx.add(ped);
    const orbM = new THREE.MeshPhysicalMaterial({ color: 0x5a2aff, emissive: 0x5a2aff, emissiveIntensity: 0.6, roughness: 0.1, clearcoat: 1 });
    const orb = mesh(new THREE.SphereGeometry(1.5, 48, 32), orbM); orb.position.y = 3; ctx.add(orb);
    const halo = glowSprite(0x5a2aff, 7, 0.5); halo.position.y = 3; ctx.add(halo);
    const ring = mesh(new THREE.TorusGeometry(2.1, 0.08, 10, 64), mat(0xffffff, { emissive: 0xffffff, ei: 1 }), { cast: false }); ring.position.y = 3; ctx.add(ring);
    const lamps = Array.from({ length: ROUNDS }, (_, i) => { const a = (i / ROUNDS) * TAU - Math.PI / 2; const l = mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshStandardMaterial({ color: 0x333344, emissive: 0x000000, roughness: 0.3 })); l.position.set(Math.cos(a) * 4.2, 0.35, Math.sin(a) * 4.2 + 0.5); ctx.add(l); return l; });
    ctx.cam.set(V3(0, 4.5, 10.5), V3(0, 2.6, 0), { cut: true, k: 3, fov: 50 }); ctx.light(0, 0); ctx.focus = orb.position;
    let state = 'wait', timer = 0, round = 0, goAt = 0, total = 0, times = [];
    const setCol = (c, i) => { orbM.color.set(c); orbM.emissive.set(c); orbM.emissiveIntensity = i; halo.material.color.set(c); };
    const next = () => { state = 'wait'; timer = rng.range(1.2, 3.4); setCol(0x5a2aff, 0.5); if (rng.chance(0.25 + diff * 0.25 + round * 0.03)) { state = 'prefake'; timer = rng.range(0.7, 2); } };
    const go = () => { state = 'go'; goAt = performance.now(); setCol(0x3dff7a, 3); fx.emit('ring', orb.position.clone().setY(0.2), 0x3dff7a, 0.7); fx.flash(orb.position, 0x3dff7a, 9, 0.4); ctx.sfx('go'); timer = 1.4; };
    const press = () => {
      if (state === 'go') {
        const ms = Math.round(performance.now() - goAt); times.push(ms); total += ms;
        const pts = Math.max(60, Math.round(900 - ms * 1.6)), lbl = ms < 260 ? 'ÉCLAIR !' : ms < 340 ? 'RAPIDE !' : ms < 450 ? 'BIEN' : 'LENT';
        ctx.combo(orb.position); ctx.score(pts, orb.position.clone().setY(4.8)); ctx.float(`${ms} ms · ${lbl}`, orb.position.clone().setY(5.8), ms < 340 ? '#22e1ff' : '#ffffff', 24);
        if (ms >= 450) ctx.breakCombo();
        fx.emit('burst', orb.position, 0x3dff7a, 1); ctx.sfx('good'); ctx.cam.shake(0.1);
        lamps[round].material.color.set(0x3dff7a); lamps[round].material.emissive.set(0x3dff7a); lamps[round].material.emissiveIntensity = 2;
        round++; state = 'pause'; timer = 0.9;
      } else if (state === 'wait' || state === 'fake' || state === 'prefake') {
        ctx.float('TROP TÔT !', orb.position.clone().setY(5.5), '#ff4d6d', 26); setCol(0xff2040, 2); state = 'pause'; timer = 1; ctx.hurt(orb.position);
      }
    };
    return {
      start() { next(); },
      update(dt) {
        const t = ctx.time; timer -= dt;
        ring.rotation.x = Math.PI / 2 + Math.sin(t) * 0.3; ring.rotation.y += dt;
        orb.scale.setScalar(1 + (state === 'go' ? 0.1 : Math.sin(t * 3) * 0.03));
        if (state === 'wait') { orbM.emissiveIntensity = 0.4 + Math.sin(t * 4) * 0.2; if (timer < 0) go(); }
        else if (state === 'prefake') { orbM.emissiveIntensity = 0.4 + Math.sin(t * 4) * 0.2; if (timer < 0) { state = 'fake'; timer = 0.8; setCol(rng.pick([0x22a8ff, 0xffd23f]), 2.4); ctx.sfx('zap'); ctx.float('LEURRE…', orb.position.clone().setY(5), '#ffd23f', 18); } }
        else if (state === 'fake') { if (timer < 0) { state = 'wait'; timer = rng.range(0.8, 2.2); setCol(0x5a2aff, 0.5); } }
        else if (state === 'go') { if (timer < 0) { ctx.float('TROP LENT', orb.position.clone().setY(5.5), '#ff8aa0', 22); ctx.breakCombo(); state = 'pause'; timer = 0.8; } }
        else if (state === 'pause' && timer < 0) { if (round >= ROUNDS) { ctx.end(true); return; } next(); }
        if (ctx.input.pressed) press();
        ctx.progress(`Manche ${Math.min(round + 1, ROUNDS)} / ${ROUNDS}${times.length ? ` · moy. ${Math.round(total / times.length)} ms` : ''}`);
      },
      tap() { press(); },
    };
  },
};

// ---------------------------------------------------------------- SÉQUENCES LUMINEUSES
export const sequence = {
  id: 'sequence', name: 'Séquences lumineuses', cat: 'reflexe', icon: '💡', desc: 'Observe la séquence de dalles lumineuses, puis reproduis-la. Elle s\'allonge à chaque tour !',
  controls: 'tap', themes: ['neon', 'candy', 'space', 'meadow'], time: 0, lives: 3, par: 2000, goal: 'Réussis une séquence de 8',
  setup(ctx) {
    const { rng, diff, fx } = ctx, NP = diff > 0.55 ? 6 : 5, GOAL = 6 + Math.round(diff * 3);
    sequence.goal = `Réussis une séquence de ${GOAL}`;
    ctx.add(makeArena(ctx.theme, 7.5));
    const cols = [0xff3d6e, 0x22e1ff, 0xffd23f, 0x3dffa8, 0xb17cff, 0xff8a3d];
    const pads = Array.from({ length: NP }, (_, i) => {
      const a = (i / NP) * TAU - Math.PI / 2, g = new THREE.Group(); g.position.set(Math.cos(a) * 4.3, 0, Math.sin(a) * 4.3);
      const m = new THREE.MeshPhysicalMaterial({ color: cols[i], emissive: cols[i], emissiveIntensity: 0.15, roughness: 0.25, clearcoat: 1 });
      const d = mesh(new THREE.CylinderGeometry(1.35, 1.45, 0.35, 6), m); d.position.y = 0.18; g.add(d);
      const s = glowSprite(cols[i], 4, 0); s.position.y = 0.8; g.add(s); ctx.add(g);
      return { g, m, s, lit: 0, i };
    });
    const rb = makeRobot(ctx.skin); rb.group.position.set(0, 0, 0); rb.group.scale.setScalar(1.2); ctx.add(rb.group);
    ctx.cam.set(V3(0, 10.5, 8.5), V3(0, 0, 0.6), { cut: true, k: 3, fov: 52 }); ctx.light(0, 0);
    let seq = [rng.int(0, NP - 1)], phase = 'show', idx = 0, timer = 0.8, len = 1;
    const light = (p, dur = 0.35) => { p.lit = dur; ctx.sfx('pad', p.i); fx.emit('sparks', p.g.position.clone().setY(0.5), cols[p.i], 0.4); rb.group.rotation.y = Math.atan2(p.g.position.x, p.g.position.z); };
    const show = () => { phase = 'show'; idx = 0; timer = 0.7; ctx.msg('REGARDE', true, 0.8); };
    return {
      start() { show(); },
      update(dt) {
        for (const p of pads) { p.lit = Math.max(0, p.lit - dt); const k = p.lit > 0 ? 1 : 0; p.m.emissiveIntensity += ((k ? 2.6 : 0.15) - p.m.emissiveIntensity) * Math.min(1, dt * 18);
          p.g.position.y += ((k ? 0.25 : 0) - p.g.position.y) * Math.min(1, dt * 18); p.s.material.opacity = p.m.emissiveIntensity / 4; }
        rb.anim(dt, phase === 'input' ? 0 : 2, true, 0);
        if (phase === 'show') { timer -= dt; if (timer < 0) { if (idx < seq.length) { light(pads[seq[idx]], 0.38); idx++; timer = Math.max(0.28, 0.55 - len * 0.025 - diff * 0.1); } else { phase = 'input'; idx = 0; ctx.msg('À TOI !', true, 0.8); } } }
        ctx.progress(`Séquence ${len} / ${GOAL}`);
      },
      tap(t) {
        if (phase !== 'input') return;
        const h = ctx.pick(t, pads.map((p) => p.g)); if (!h) return;
        const p = pads.find((q) => q.g === h.obj); light(p, 0.22);
        if (p.i === seq[idx]) {
          idx++; ctx.score(10 * len, p.g.position.clone().setY(1.2), { quiet: true });
          if (idx >= seq.length) {
            ctx.combo(V3(0, 2, 0)); ctx.score(50 * len, V3(0, 3, 0)); fx.emit('burst', V3(0, 2, 0), 0x3dffa8, 0.8); ctx.sfx('good'); ctx.msg('BRAVO !', true, 0.8);
            if (len >= GOAL) { ctx.end(true); return; }
            len++; seq.push(rng.int(0, NP - 1)); phase = 'wait'; ctx.after(0.9, show);
          }
        } else { phase = 'wait'; fx.emit('sparks', p.g.position, 0xff3d6e); if (!ctx.hurt(p.g.position.clone().setY(1))) ctx.after(1, show); }
      },
    };
  },
};
