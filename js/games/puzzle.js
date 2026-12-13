// PUZZLE : Labyrinthe 3D, Mémoire, Rotation de formes, Alignement d'objets
import { THREE, V3, TAU, pool, makeBlock, makeCoin, makeArrow, glyphTexture, glowSprite, groundDisc, mat, mesh } from './kit.js';

// ---------------------------------------------------------------- LABYRINTHE 3D
export const maze = {
  id: 'maze', name: 'Labyrinthe 3D', cat: 'puzzle', icon: '🌀', desc: 'Trouve la sortie du labyrinthe généré au hasard. Ramasse les pièces sur le chemin.',
  controls: 'move', themes: ['meadow', 'ice', 'neon', 'desert', 'candy'], time: 75, timeout: 'lose', lives: 0, par: 1400, goal: 'Trouve le portail de sortie',
  world: (d) => ({ clear: 22 + d * 8 }),
  setup(ctx) {
    const { rng, diff, fx } = ctx, N = 6 + Math.round(diff * 4), G = N * 2 + 1, T = 1.8;
    const wall = Array.from({ length: G }, () => new Array(G).fill(1));
    const st = [[0, 0]]; wall[1][1] = 0; const seen = new Set(['0,0']);
    while (st.length) { const [cx, cy] = st[st.length - 1]; const nb = rng.shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]]).map(([dx, dy]) => [cx + dx, cy + dy, dx, dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < N && y < N && !seen.has(x + ',' + y));
      if (!nb.length) { st.pop(); continue; } const [nx, ny, dx, dy] = nb[0]; seen.add(nx + ',' + ny); wall[cy * 2 + 1 + dy][cx * 2 + 1 + dx] = 0; wall[ny * 2 + 1][nx * 2 + 1] = 0; st.push([nx, ny]); }
    // quelques raccourcis pour éviter un seul chemin
    for (let k = 0; k < N; k++) { const x = rng.int(1, G - 2), y = rng.int(1, G - 2); if (wall[y][x] && (x % 2 !== y % 2)) wall[y][x] = 0; }
    const W = (i) => (i - (G - 1) / 2) * T;
    const floor = makeBlock(ctx.theme, G * T + 1, 0.6, G * T + 1); ctx.add(floor);
    const walls = []; for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) if (wall[y][x]) walls.push([x, y]);
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(T, 1.7, T), new THREE.MeshPhysicalMaterial({ color: ctx.theme.floorSide, roughness: 0.4, clearcoat: 0.6 }), walls.length);
    const tops = new THREE.InstancedMesh(new THREE.BoxGeometry(T * 0.9, 0.08, T * 0.9), mat(ctx.theme.accents[0], { emissive: ctx.theme.accents[0], ei: 1.6 }), walls.length);
    const M = new THREE.Matrix4(); walls.forEach(([x, y], i) => { M.makeTranslation(W(x), 0.85, W(y)); im.setMatrixAt(i, M); M.makeTranslation(W(x), 1.74, W(y)); tops.setMatrixAt(i, M);
      im.setColorAt(i, new THREE.Color(ctx.theme.floorSide).offsetHSL(0, 0, (rng() - 0.5) * 0.08)); });
    im.castShadow = im.receiveShadow = true; ctx.add(im); ctx.add(tops);
    const sx = 1, sy = G - 2, ex = G - 2, ey = 1;
    const portal = new THREE.Group(); portal.position.set(W(ex), 0, W(ey)); ctx.add(portal);
    const pr = mesh(new THREE.TorusGeometry(0.75, 0.12, 12, 40), mat(0x3dffa8, { emissive: 0x3dffa8, ei: 2.5 })); pr.position.y = 1; portal.add(pr);
    const pin = mesh(new THREE.CircleGeometry(0.7, 32), new THREE.MeshBasicMaterial({ color: 0xb8ffe0, transparent: true, opacity: 0.6, side: THREE.DoubleSide })); pin.position.y = 1; portal.add(pin);
    const pg = glowSprite(0x3dffa8, 4, 0.6); pg.position.y = 1; portal.add(pg); portal.add(groundDisc(0x3dffa8, 0.9, 0.4));
    const coins = pool(makeCoin, 16, ctx);
    for (let i = 0; i < 14; i++) { let x, y; do { x = rng.int(1, G - 2); y = rng.int(1, G - 2); } while (wall[y][x] || (x === sx && y === sy)); const c = coins.get(); c.position.set(W(x), 0.9, W(y)); c.scale.setScalar(0.8); }
    const p = ctx.player({ start: V3(W(sx), 0, W(sy)), canJump: false, speed: 6.2 });
    ctx.cam.follow(p.mesh, V3(0, 12 + diff * 2, 6.5), V3(0, 0, -0.8), { k: 4, fov: 52, cut: true }); ctx.focus = p.pos;
    const isWall = (x, z) => { const i = Math.round(x / T + (G - 1) / 2), j = Math.round(z / T + (G - 1) / 2); return i < 0 || j < 0 || i >= G || j >= G || wall[j][i]; };
    const R = 0.42; let crumbT = 0;
    return {
      update(dt) {
        p.update(dt); ctx.light(p.pos.x, p.pos.z);
        for (let it = 0; it < 2; it++) {
          const ci = Math.round(p.pos.x / T + (G - 1) / 2), cj = Math.round(p.pos.z / T + (G - 1) / 2);
          for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
            if (!(i < 0 || j < 0 || i >= G || j >= G || wall[j][i])) continue;
            const cx = W(i), cz = W(j), qx = Math.max(cx - T / 2, Math.min(p.pos.x, cx + T / 2)), qz = Math.max(cz - T / 2, Math.min(p.pos.z, cz + T / 2));
            const dx = p.pos.x - qx, dz = p.pos.z - qz, l = Math.hypot(dx, dz);
            if (l < R && l > 1e-5) { p.pos.x = qx + dx / l * R; p.pos.z = qz + dz / l * R; }
          }
        }
        void isWall;
        crumbT -= dt; if (crumbT < 0) { crumbT = 0.15; fx.glow.spawn(p.pos.x, 0.1, p.pos.z, 0, 0, 0, 6, 0.25, 0.2, 0.4, 0.9, 1, { alpha: 0.6 }); }
        pr.rotation.z += dt * 2; pin.material.opacity = 0.4 + Math.sin(ctx.time * 5) * 0.2; if (Math.random() < 0.4) fx.emit('trail', portal.position.clone().setY(1 + (Math.random() - 0.5)), 0x3dffa8);
        coins.each((c) => { c.rotation.y += dt * 4; if (p.pos.distanceTo(c.position) < 1.2) { coins.free(c); ctx.combo(c.position); ctx.score(30, c.position, { quiet: true }); ctx.sfx('coin', ctx.comboN % 12); fx.emit('sparks', c.position, 0xffd23f, 0.4); } });
        if (Math.hypot(p.pos.x - portal.position.x, p.pos.z - portal.position.z) < 0.9) { fx.emit('bonus', portal.position, 0x3dffa8, 1.5); ctx.score(400 + Math.round(ctx.left * 12), p.pos.clone().setY(2.5), { noMult: true }); ctx.end(true); }
        ctx.progress(`🪙 ${14 - coins.count()} / 14`);
      },
    };
  },
};

// ---------------------------------------------------------------- MÉMOIRE
const SYMBOLS = ['tri', 'sq', 'circ', 'dia', 'cross', 'plus', 'hex', 'bolt', 'star', 'ring2', 'arrow', 'eye', 'wave', 'chev'];
const SYMCOL = ['#22e1ff', '#ff2fd0', '#ffd23f', '#39ff8a', '#ff5a3a', '#b07cff', '#7dffef'];
export const memory = {
  id: 'memory', name: 'Mémoire', cat: 'puzzle', icon: '🃏', desc: 'Mémorise les cartes, puis retrouve toutes les paires le plus vite possible.',
  controls: 'tap', themes: ['candy', 'meadow', 'neon', 'ice'], time: 70, timeout: 'score', lives: 0, par: 1800, goal: 'Retrouve toutes les paires',
  setup(ctx) {
    const { rng, diff, fx } = ctx;
    const [C, Rr] = diff < 0.34 ? [4, 3] : diff < 0.67 ? [4, 4] : [5, 4], pairs = (C * Rr) / 2;
    const sy = rng.shuffle(SYMBOLS.slice()).slice(0, pairs), deck = rng.shuffle([...sy, ...sy]);
    const table = makeBlock(ctx.theme, C * 2.1 + 1.5, 0.6, Rr * 2.6 + 1.5); ctx.add(table);
    const back = new THREE.MeshPhysicalMaterial({ map: glyphTexture('logo', '#7c5cff', true), roughness: 0.35, metalness: 0.3, clearcoat: 1 });
    const side = mat(0xffffff, { rough: 0.3 });
    const cards = deck.map((s, i) => {
      const tex = glyphTexture(s, SYMCOL[SYMBOLS.indexOf(s) % SYMCOL.length]); const face = new THREE.MeshPhysicalMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.7, roughness: 0.4, metalness: 0.3, clearcoat: 1 });
      const m = mesh(new THREE.BoxGeometry(1.75, 0.12, 2.25), [side, side, back, face, side, side]);
      const g = new THREE.Group(); g.add(m); const x = (i % C - (C - 1) / 2) * 2.1, z = (Math.floor(i / C) - (Rr - 1) / 2) * 2.6;
      g.position.set(x, 0.1, z); ctx.add(g); g.userData = { s, up: false, done: false, rot: 0, lift: 0, face, home: V3(x, 0.1, z) }; return g;
    });
    const span = Math.max(C * 2.1, Rr * 2.6);
    ctx.cam.set(V3(0, span * 1.1 + 2.5, span * 0.5 + 1.5), V3(0, 0, 0.2), { cut: true, k: 3, fov: 50 }); ctx.light(0, 0);
    let open = [], busy = 0, found = 0;
    const flip = (c, up) => { c.userData.up = up; ctx.sfx('whoosh'); };
    return {
      idle() { cards.forEach((c) => this.anim(c, 1 / 60)); },
      start() { cards.forEach((c) => flip(c, true)); busy = 1.7; ctx.msg('MÉMORISE !', true, 1.4); ctx.after(1.7, () => cards.forEach((c) => flip(c, false))); },
      anim(c, dt) { const u = c.userData, tgt = u.up ? Math.PI : 0; u.rot += (tgt - u.rot) * Math.min(1, dt * 12); c.rotation.z = u.rot;
        c.position.y = u.home.y + Math.sin(Math.min(Math.PI, Math.abs(u.rot - tgt) / Math.PI * Math.PI)) * 0.8 + u.lift; },
      update(dt) {
        if (busy > 0) busy -= dt;
        cards.forEach((c) => { this.anim(c, dt); if (c.userData.done) { c.userData.lift = 0.15 + Math.sin(ctx.time * 3 + c.position.x) * 0.06; c.userData.face.emissiveIntensity = 1 + Math.sin(ctx.time * 4) * 0.25; } });
        ctx.progress(`Paires : ${found} / ${pairs}`);
      },
      tap(t) {
        if (busy > 0 || open.length >= 2) return;
        const h = ctx.pick(t, cards); if (!h) return; const c = h.obj, u = c.userData; if (u.up || u.done) return;
        flip(c, true); open.push(c);
        if (open.length === 2) {
          const [a, b] = open; busy = 0.45;
          ctx.after(0.4, () => {
            if (a.userData.s === b.userData.s) {
              a.userData.done = b.userData.done = true; [a, b].forEach((x) => { x.userData.face.emissive.set(0x9affc8); fx.emit('burst', x.position.clone().setY(0.8), 0x3dffa8, 0.6); });
              found++; ctx.combo(b.position); ctx.score(100, b.position.clone().setY(1.5)); ctx.sfx('good'); open = [];
              if (found === pairs) { ctx.score(Math.round(ctx.left * 15), V3(0, 2, 0), { noMult: true }); ctx.end(true); }
            } else { ctx.sfx('bad'); ctx.breakCombo(); busy = 0.8; ctx.after(0.75, () => { flip(a, false); flip(b, false); open = []; }); }
          });
        }
      },
    };
  },
};

// ---------------------------------------------------------------- ROTATION DE FORMES
export const rotate = {
  id: 'rotate', name: 'Rotation de formes', cat: 'puzzle', icon: '🧩', desc: 'Tourne la forme pour qu\'elle ait exactement l\'orientation de l\'hologramme.',
  controls: 'tap', themes: ['space', 'neon', 'ice', 'candy'], time: 60, timeout: 'score', lives: 0, par: 1600, goal: 'Résous un maximum de formes',
  setup(ctx) {
    const { rng, diff, fx } = ctx;
    const ped = makeBlock(ctx.theme, 7, 0.6, 7); ped.position.y = -0.4; ctx.add(ped);
    const holo = new THREE.Group(); holo.position.set(0, 5.9, -3); holo.scale.setScalar(0.5); ctx.add(holo);
    const hp = mesh(new THREE.CylinderGeometry(1.3, 1.5, 0.25, 32), mat(0x2a2a3a, { metal: 0.7, rough: 0.3 })); hp.position.set(0, 4.6, -3); ctx.add(hp);
    const hg = glowSprite(0x22e1ff, 4, 0.4); hg.position.set(0, 5.9, -3); ctx.add(hg);
    const shape = new THREE.Group(); shape.position.set(0, 1.8, 0); ctx.add(shape);
    ctx.cam.set(V3(0, 4.8, 11), V3(0, 3.2, 0), { cut: true, k: 3, fov: 50 }); ctx.light(0, 0);
    const arrows = [[-3, 1.8, 0, Math.PI / 2], [3, 1.8, 0, -Math.PI / 2], [0, 3.9, 0.8, 0], [0, -0.1, 1.5, Math.PI]].map(([x, y, z, r]) => { const a = makeArrow(0xffffff); a.position.set(x, y, z); a.rotation.y = r; if (r === 0) a.rotation.set(-Math.PI / 2, 0, 0); if (r === Math.PI) a.rotation.set(Math.PI / 2, 0, 0); a.scale.setScalar(1.2); ctx.add(a); return a; });
    const key = (_c, q) => icubes.map((c) => c.clone().applyQuaternion(q)).map((v) => [Math.round(v.x), Math.round(v.y), Math.round(v.z)])
      .reduce((acc, v, _, arr) => { if (!acc.min) acc.min = [0, 1, 2].map((k) => Math.min(...arr.map((a) => a[k]))); acc.l.push(v.map((x, k) => x - acc.min[k]).join(',')); return acc; }, { l: [], min: null }).l.sort().join('|');
    const ROT = [[V3(0, 1, 0), -1], [V3(0, 1, 0), 1], [V3(1, 0, 0), -1], [V3(1, 0, 0), 1]].map(([a, s]) => new THREE.Quaternion().setFromAxisAngle(a, s * Math.PI / 2));
    let cubes = [], icubes = [], logical = new THREE.Quaternion(), targetKey = '', solved = 0, moves = 0, best = 0, startT = 0, size = 4, locked = 0, held = false;
    const colors = [0xff4fd8, 0x22e1ff, 0xffd23f, 0x3dffa8, 0xff7a3d, 0xb17cff];
    const build = () => {
      shape.clear(); holo.clear(); size = Math.min(7, 4 + Math.floor(solved / 2) + Math.round(diff));
      const set = new Set(['0,0,0']); cubes = [V3()];
      while (cubes.length < size) { const b = rng.pick(cubes), d = rng.pick([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]); const n = V3(b.x + d[0], b.y + d[1], b.z + d[2]); const k = `${n.x},${n.y},${n.z}`; if (!set.has(k)) { set.add(k); cubes.push(n); } }
      icubes = cubes.map((c) => c.clone());
      const ctr = cubes.reduce((a, c) => a.add(c), V3()).divideScalar(cubes.length); cubes = cubes.map((c) => c.sub(ctr));
      const col = rng.pick(colors), cm = mat(col, { rough: 0.25, clearcoat: 1, emissive: col, ei: 0.15 }), hm = new THREE.MeshBasicMaterial({ color: 0x22e1ff, transparent: true, opacity: 0.35, depthWrite: false });
      const bg = new THREE.BoxGeometry(0.94, 0.94, 0.94), eg = new THREE.EdgesGeometry(bg);
      cubes.forEach((c) => { const m = mesh(bg, cm); m.position.copy(c); shape.add(m); const e = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); e.position.copy(c); shape.add(e);
        const h = new THREE.Mesh(bg, hm); h.position.copy(c); holo.add(h); const he = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: 0x9ff4ff })); he.position.copy(c); holo.add(he); });
      // orientation cible : au moins 2 rotations d'écart
      logical = new THREE.Quaternion(); shape.quaternion.identity(); const start = key(cubes, logical);
      let tq; let tries = 0; do { tq = new THREE.Quaternion(); for (let i = 0; i < rng.int(2, 5); i++) tq.premultiply(rng.pick(ROT)); tries++; } while ((key(cubes, tq) === start || bfs(tq) < 2) && tries < 40);
      holo.quaternion.copy(tq); targetKey = key(cubes, tq); best = bfs(tq); moves = 0; startT = ctx.time;
      shape.scale.setScalar(0.01); holo.scale.setScalar(0.01);
    };
    function bfs(tq) { const tk = key(cubes, tq); const q0 = new THREE.Quaternion(); const seen = new Set([key(cubes, q0)]); let fr = [q0];
      for (let d = 0; d <= 4; d++) { const nx = []; for (const q of fr) { if (key(cubes, q) === tk) return d; for (const r of ROT) { const n = q.clone().premultiply(r); const k = key(cubes, n); if (!seen.has(k)) { seen.add(k); nx.push(n); } } } fr = nx; } return 5; }
    const turn = (i) => {
      if (locked > 0) return; logical.premultiply(ROT[i]); moves++; ctx.sfx('click');
      arrows[i].scale.setScalar(1.7); fx.emit('trail', arrows[i].position, 0xffffff);
      if (key(cubes, logical) === targetKey) {
        locked = 0.9; solved++;
        const perfect = moves <= best, fast = Math.max(0, 12 - (ctx.time - startT));
        ctx.combo(shape.position); ctx.score(150 + Math.round(fast * 15) + (perfect ? 100 : 0), shape.position.clone().setY(3.5));
        if (perfect) ctx.float('PARFAIT !', shape.position.clone().setY(4.5), '#22e1ff', 26); else ctx.breakCombo();
        ctx.addTime(4, holo.position); ctx.sfx('good');
        ctx.after(0.45, () => { fx.emit('burst', shape.position, 0x22e1ff, 1); ctx.sfx('pop', 6); });
        ctx.after(0.9, build);
      }
    };
    build();
    return {
      idle(dt) { this.vis(dt || 1 / 60); },
      vis(dt) { shape.quaternion.slerp(logical, Math.min(1, dt * 14)); const s = shape.scale.x + (1.2 - shape.scale.x) * Math.min(1, dt * 8); shape.scale.setScalar(locked > 0.45 ? shape.scale.x * (1 - dt * 6) : s);
        holo.scale.setScalar(holo.scale.x + (0.55 - holo.scale.x) * Math.min(1, dt * 6)); holo.position.y = 5.9 + Math.sin(ctx.time * 2) * 0.1; hg.material.opacity = 0.3 + Math.sin(ctx.time * 3) * 0.1;
        arrows.forEach((a, i) => { a.scale.setScalar(a.scale.x + (1.2 - a.scale.x) * Math.min(1, dt * 8)); a.children.forEach((m) => (m.material.emissiveIntensity = 0.8 + Math.sin(ctx.time * 4 + i) * 0.4)); }); },
      update(dt) {
        if (locked > 0) locked -= dt;
        const m = ctx.input.move;
        if (!held && (Math.abs(m.x) > 0.5 || Math.abs(m.y) > 0.5)) { held = true; if (Math.abs(m.x) > Math.abs(m.y)) turn(m.x < 0 ? 0 : 1); else turn(m.y < 0 ? 2 : 3); }
        if (Math.abs(m.x) < 0.3 && Math.abs(m.y) < 0.3) held = false;
        this.vis(dt); ctx.progress(`Formes : ${solved}`);
      },
      tap(t) { if (Math.abs(t.x) > Math.abs(t.y) * 1.1) turn(t.x < 0 ? 0 : 1); else turn(t.y > 0.05 ? 2 : 3); },
    };
  },
};

// ---------------------------------------------------------------- ALIGNEMENT D'OBJETS
export const align = {
  id: 'align', name: 'Alignement', cat: 'puzzle', icon: '🗼', desc: 'Chaque anneau tourne : touche l\'écran pour le bloquer quand son repère est face au faisceau.',
  controls: 'tap', themes: ['neon', 'space', 'desert', 'candy'], time: 50, timeout: 'score', lives: 3, par: 2000, goal: 'Aligne un maximum de tours',
  setup(ctx) {
    const { rng, diff, fx } = ctx;
    const base = makeBlock(ctx.theme, 7, 0.6, 7); ctx.add(base);
    const beam = mesh(new THREE.BoxGeometry(0.08, 8, 0.08), mat(0x22e1ff, { emissive: 0x22e1ff, ei: 1.4 }), { cast: false }); beam.position.set(0, 4, 2.35); ctx.add(beam);
    const bg = glowSprite(0x22e1ff, 2, 0.5); bg.position.set(0, 0.4, 2.35); ctx.add(bg);
    ctx.cam.set(V3(0, 5.5, 11), V3(0, 2.6, 0), { cut: true, k: 3, fov: 50 }); ctx.light(0, 0);
    const tower = new THREE.Group(); ctx.add(tower);
    let rings = [], cur = 0, level = 0, cool = 0;
    const cols = [0xff4fd8, 0x22e1ff, 0xffd23f, 0x3dffa8, 0xff7a3d, 0xb17cff, 0xff3d6e];
    const build = () => {
      tower.clear(); level++; const K = Math.min(7, 3 + level + Math.round(diff)); rings = [];
      for (let i = 0; i < K; i++) {
        const g = new THREE.Group(); g.position.y = 0.4 + i * 0.75;
        const c = cols[(i + level) % cols.length];
        const d = mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.6, 48), mat(0xf2f2fa, { rough: 0.3, clearcoat: 1 })); g.add(d);
        const band = mesh(new THREE.TorusGeometry(1.72, 0.06, 8, 64), mat(c, { emissive: c, ei: 0.6 }), { cast: false }); band.rotation.x = Math.PI / 2; g.add(band);
        const notch = mesh(new THREE.BoxGeometry(0.42, 0.66, 0.5), mat(c, { emissive: c, ei: 2 })); notch.position.z = 1.8; g.add(notch);
        g.rotation.y = rng() * TAU; tower.add(g);
        rings.push({ g, band, sp: (1.4 + level * 0.25 + diff * 1.2 + rng() * 0.6) * (i % 2 ? -1 : 1), locked: false, c, flash: 0 });
      }
      cur = 0; tower.scale.setScalar(0.01);
    };
    build();
    const lock = () => {
      if (cool > 0 || !rings[cur]) return;
      const r = rings[cur]; const a = Math.atan2(Math.sin(r.g.rotation.y), Math.cos(r.g.rotation.y)), e = Math.abs(a);
      const p = r.g.getWorldPosition(V3()).setZ(2);
      if (e < 0.55) {
        r.locked = true; r.g.rotation.y = a * 0.3; const perfect = e < 0.13, good = e < 0.3;
        ctx.combo(p); ctx.score(perfect ? 100 : good ? 60 : 25, p);
        ctx.float(perfect ? 'PARFAIT !' : good ? 'BIEN' : 'OK', p.clone().setY(p.y + 0.8), perfect ? '#22e1ff' : '#ffffff', perfect ? 24 : 18);
        if (!perfect) ctx.breakCombo();
        fx.emit(perfect ? 'burst' : 'sparks', p, r.c, 0.5); ctx.sfx('pad', cur); r.band.material = mat(r.c, { emissive: r.c, ei: 2.5 });
        cur++;
        if (cur >= rings.length) { cool = 1.2; ctx.score(150 * level, V3(0, 6, 1), { noMult: true }); ctx.msg('TOUR ALIGNÉE !', true, 1.1); ctx.addTime(5); fx.emit('victory', V3(0, 2, 0), 0xffffff, 0.5); ctx.after(1.1, build); }
      } else { r.flash = 1; cool = 0.35; ctx.hurt(p); }
    };
    return {
      update(dt) {
        if (cool > 0) cool -= dt;
        tower.scale.setScalar(tower.scale.x + (1 - tower.scale.x) * Math.min(1, dt * 6));
        rings.forEach((r, i) => { if (!r.locked) r.g.rotation.y += r.sp * dt;
          r.g.position.x = r.flash > 0 ? Math.sin(ctx.time * 60) * 0.08 * r.flash : 0; r.flash = Math.max(0, r.flash - dt * 2);
          const on = i === cur; r.band.scale.setScalar(on ? 1.04 + Math.sin(ctx.time * 10) * 0.02 : 1); if (on) r.band.material = mat(r.c, { emissive: r.c, ei: 1.6 }); });
        if (ctx.input.pressed) lock();
        ctx.progress(`Tour ${level} · ${cur} / ${rings.length}`);
      },
      tap() { lock(); },
    };
  },
};
