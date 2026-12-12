// Environnements procéduraux : ciel, relief, végétation stylisée, rochers, îles flottantes,
// nuages, cristaux animés et particules d'ambiance. Tout est instancié (peu de draw calls).
import * as THREE from 'three';
import { makeNoise } from './util.js';
import { mat, mesh, geo, glowSprite } from './models.js';

export const THEMES = {
  meadow: { id: 'meadow', name: 'Prairie', sky: [0x3f8cff, 0x9fd4ff, 0xffe2c4], fog: 0xbfe0ff, fogNear: 70, fogFar: 260,
    ground: [0x3aa35a, 0x7cc95a, 0xcde27a], hemiSky: 0xcfe6ff, hemiGround: 0x5a7a3a, key: 0xfff0d6, keyI: 2.8, rim: 0xaee0ff, accents: [0xff7ad9, 0x38d9ff],
    floor: [0xf6e2bc, 0xdcb47e], floorSide: 0xb07f4a, rock: 0x8d8478, decor: 'trees', amb: 'pollen', tile: 'tiles', sun: 0xfff3c0, exposure: 1.0 },
  desert: { id: 'desert', name: 'Canyon', sky: [0x4a8de0, 0xffc994, 0xffe6b8], fog: 0xffd6a8, fogNear: 60, fogFar: 230,
    ground: [0xd98a4a, 0xe8b070, 0xf5d59a], hemiSky: 0xffe2c0, hemiGround: 0x8a5a30, key: 0xffd9a8, keyI: 3.0, rim: 0xffb0a0, accents: [0xff8a3d, 0x3dd6ff],
    floor: [0xf4d9a8, 0xe2b77a], floorSide: 0xb6703a, rock: 0xb06a3c, decor: 'cactus', amb: 'dust', tile: 'tiles', sun: 0xffe0a0, exposure: 1.0 },
  ice: { id: 'ice', name: 'Glacier', sky: [0x3f88f0, 0xb6dcff, 0xe8f4ff], fog: 0xc4e2ff, fogNear: 60, fogFar: 240,
    ground: [0x9cc8f0, 0xd6ebff, 0xffffff], hemiSky: 0xe6f2ff, hemiGround: 0x7fa6c8, key: 0xf4f8ff, keyI: 2.4, rim: 0x9fe8ff, accents: [0x5ad1ff, 0xb77cff],
    floor: [0xdcefff, 0x8cc4ff], floorSide: 0x5f94d0, rock: 0x9fb6cc, decor: 'pines', amb: 'snow', tile: 'hex', sun: 0xffffff, exposure: 0.95, sat: 1.05 },
  neon: { id: 'neon', name: 'Néo-City', sky: [0x0a0624, 0x3a1466, 0xff4fd8], fog: 0x2a0f50, fogNear: 50, fogFar: 200,
    ground: [0x1a1238, 0x2b1c5a, 0x4a2f8a], hemiSky: 0x7a6cff, hemiGround: 0x1a0a30, hemiI: 1.1, key: 0xd9ccff, keyI: 2.6, rim: 0xff4fd8, rimI: 2.4, accents: [0xff2fd0, 0x22e1ff],
    floor: [0x4b3aa0, 0x2f2575], floorSide: 0x241a5a, rock: 0x2a2250, decor: 'neonpillars', amb: 'fireflies', tile: 'tiles', sun: 0xff8ae0, exposure: 1.05, bloom: 0.5, fillI: 40, env: 0.4 },
  lava: { id: 'lava', name: 'Volcan', sky: [0x1a0a10, 0x5a1a10, 0xff6a2a], fog: 0x4a1a10, fogNear: 50, fogFar: 190,
    ground: [0x1a1414, 0x2a1e1c, 0x45302a], hemiSky: 0xff9a6a, hemiGround: 0x2a0a05, hemiI: 1.1, key: 0xffc49a, keyI: 2.9, rim: 0xff5a2a, rimI: 2.4, accents: [0xff5a1a, 0xffc23a],
    floor: [0x9a7a68, 0x75584a], floorSide: 0x3a2a26, rock: 0x2a201e, decor: 'obsidian', amb: 'embers', tile: 'hex', sun: 0xff7a3a, exposure: 1.05, bloom: 0.55, fillI: 55, lava: true },
  candy: { id: 'candy', name: 'Bonbonland', sky: [0xff5fc4, 0xffb0e0, 0xffe6b8], fog: 0xffbfe4, fogNear: 65, fogFar: 250,
    ground: [0xff6fb8, 0xff9fd0, 0xffd36a], hemiSky: 0xffe0f4, hemiGround: 0xc86aa0, key: 0xfff4e6, keyI: 2.6, rim: 0xb4f0ff, accents: [0x8a5cff, 0x2fe0c0],
    floor: [0xfff0f8, 0xff9fd0], floorSide: 0xe0559a, rock: 0xd87ab0, decor: 'lollipops', amb: 'sparkle', tile: 'tiles', sun: 0xfff0d0, exposure: 1.0, sat: 1.15 },
  space: { id: 'space', name: 'Station Orbitale', sky: [0x020210, 0x0a0a30, 0x2a1a5a], fog: 0x0a0a2a, fogNear: 80, fogFar: 320,
    ground: [0x2a2a40, 0x3a3a58, 0x5a5a80], hemiSky: 0x8aa0ff, hemiGround: 0x101020, key: 0xe0e8ff, keyI: 2.4, rim: 0x6a8aff, rimI: 2.2, accents: [0x22e1ff, 0xff4fd8],
    floor: [0x5a6488, 0x434c6e], floorSide: 0x262c48, rock: 0x3a3a50, decor: 'asteroids', amb: 'stars', tile: 'hex', sun: 0xaabbff, exposure: 1.05, bloom: 0.5, stars: true, fillI: 45 },
};

// Légère variation des couleurs à chaque partie : le décor n'est jamais tout à fait le même.
export function variantTheme(base, rng) {
  const t = structuredClone(base); const hs = (rng() - 0.5) * 0.05, ls = (rng() - 0.5) * 0.06;
  const sh = (c) => new THREE.Color(c).offsetHSL(hs, 0, ls).getHex();
  t.ground = t.ground.map(sh); t.sky = [sh(t.sky[0]), t.sky[1], t.sky[2]];
  if (rng() < 0.5) t.accents = [t.accents[1], t.accents[0]];
  t.sunAngle = rng() * Math.PI * 2;
  return t;
}

const SkyShader = {
  vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w; }',
  fragmentShader: `uniform vec3 uTop,uMid,uBot,uSun; uniform vec3 uSunDir; uniform float uStars; varying vec3 vP;
  float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
  void main(){ float y=vP.y; vec3 c=y>0.? mix(uMid,uTop,pow(clamp(y,0.,1.),.55)) : mix(uMid,uBot,clamp(-y*3.,0.,1.));
    c=mix(c,uBot,exp(-abs(y)*9.)*.55);
    float s=max(dot(vP,uSunDir),0.); c+=uSun*(pow(s,600.)*3.+pow(s,24.)*.35+pow(s,4.)*.12);
    if(uStars>0.){ vec3 q=floor(vP*260.); float st=step(.996,h(q)); c+=vec3(st)*uStars*smoothstep(-.1,.3,y); }
    gl_FragColor=vec4(c,1.); }`,
};

export function buildWorld(engine, theme, rng, opts = {}) {
  const { clear = 16, low = false, terrain = true, density = 1, decorRadius = 110, center = [0, 0] } = opts;
  const group = new THREE.Group(), anim = [];
  const scene = engine.scene;
  engine.applyTheme(theme);
  // ---- ciel + brouillard
  const sunDir = new THREE.Vector3(Math.cos(theme.sunAngle ?? 0.6), 0.35, Math.sin(theme.sunAngle ?? 0.6)).normalize();
  const sky = new THREE.Mesh(geo('sky', () => new THREE.SphereGeometry(600, 32, 16)), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, ...SkyShader,
    uniforms: { uTop: { value: new THREE.Color(theme.sky[0]) }, uMid: { value: new THREE.Color(theme.sky[1]) }, uBot: { value: new THREE.Color(theme.sky[2]) },
      uSun: { value: new THREE.Color(theme.sun) }, uSunDir: { value: sunDir }, uStars: { value: theme.stars || theme.id === 'neon' ? 1 : 0 } } }));
  sky.renderOrder = -10; sky.frustumCulled = false; group.add(sky);
  scene.fog = new THREE.Fog(theme.fog, theme.fogNear * (low ? 1.3 : 1), theme.fogFar);
  scene.background = new THREE.Color(theme.fog);
  // ---- relief
  const noise = makeNoise(rng);
  const baseY = low ? -26 : -1.2;
  const cx = center[0], cz = center[1];
  const heightAt = (x, z) => {
    const d = Math.hypot(x - cx, z - cz), k = THREE.MathUtils.smoothstep(d, clear, clear + 30);
    return baseY + (noise.fbm(x * 0.018, z * 0.018, 4) * 0.5 + 0.5) * 16 * k + noise(x * 0.12, z * 0.12) * 0.6 + k * k * 6;
  };
  if (terrain) {
    const S = 420, N = engine.mobile ? 96 : 140, pg = new THREE.PlaneGeometry(S, S, N, N); pg.rotateX(-Math.PI / 2); pg.translate(cx, 0, cz);
    const p = pg.attributes.position, cols = new Float32Array(p.count * 3), c = new THREE.Color(), c0 = new THREE.Color(theme.ground[0]), c1 = new THREE.Color(theme.ground[1]), c2 = new THREE.Color(theme.ground[2]);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = heightAt(x, z); p.setY(i, y);
      const h = THREE.MathUtils.clamp((y - baseY) / 16, 0, 1), n = noise(x * 0.3, z * 0.3) * 0.08;
      c.copy(c0).lerp(c1, THREE.MathUtils.clamp(h * 2 + n, 0, 1)).lerp(c2, THREE.MathUtils.clamp(h * 1.6 - 0.8 + n, 0, 1));
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    pg.setAttribute('color', new THREE.BufferAttribute(cols, 3)); pg.computeVertexNormals();
    const t = mesh(pg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true }), { cast: false });
    group.add(t);
    if (theme.lava || theme.id === 'ice' || theme.id === 'meadow' || theme.id === 'candy') { // plan d'eau / lave lumineux
      const wc = theme.lava ? 0xff4a10 : theme.id === 'ice' ? 0x7ac8ff : theme.id === 'candy' ? 0xff6ac8 : 0x3ab0ff;
      const w = new THREE.Mesh(new THREE.CircleGeometry(420, 48), new THREE.MeshStandardMaterial({ color: wc, emissive: theme.lava ? 0xff3a00 : 0x000000, emissiveIntensity: theme.lava ? 1.6 : 0,
        roughness: 0.08, metalness: 0.2, transparent: !theme.lava, opacity: 0.85 }));
      w.rotation.x = -Math.PI / 2; w.position.set(cx, baseY + (low ? 2 : 0.6), cz); group.add(w);
      anim.push((dt, t2) => { w.position.y = baseY + (low ? 2 : 0.6) + Math.sin(t2 * 0.6) * 0.12; });
    }
  }
  // ---- décor instancié
  const place = (count, minR, maxR, fn) => {
    const out = []; let tries = 0;
    while (out.length < count && tries++ < count * 8) {
      const a = rng() * Math.PI * 2, r = minR + Math.sqrt(rng()) * (maxR - minR), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      const y = terrain ? heightAt(x, z) : baseY; if (theme.lava && y < baseY + 1) continue;
      out.push(fn(x, y, z, r));
    }
    return out;
  };
  const inst = (g, m, list, cast = true) => {
    const im = new THREE.InstancedMesh(g, m, list.length); im.castShadow = cast; im.receiveShadow = true;
    list.forEach((mx, i) => im.setMatrixAt(i, mx)); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); group.add(im); return im;
  };
  const M = (x, y, z, s, ry = 0, sy = s, rx = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)), new THREE.Vector3(s, sy, s));
  const dens = (engine.mobile ? 0.6 : 1) * density;
  // rochers
  const rocks = place(Math.round(70 * dens), clear + 3, decorRadius, (x, y, z) => M(x, y + 0.2, z, 0.6 + rng() * 2.4, rng() * 6, 0.4 + rng() * 1.4, (rng() - 0.5) * 0.4));
  inst(geo('rock', () => { const g = new THREE.DodecahedronGeometry(1, 0); return g; }), mat(theme.rock, { rough: 0.95, flat: true }), rocks);
  // végétation / éléments typiques du thème
  const d = theme.decor, nT = Math.round(110 * dens);
  if (d === 'trees' || d === 'pines' || d === 'lollipops') {
    const pos = place(nT, clear + 5, decorRadius, (x, y, z) => [x, y, z, 0.7 + rng() * 0.9, rng() * 6]);
    const trunk = inst(geo('trunk', () => new THREE.CylinderGeometry(0.18, 0.28, 2, 7).translate(0, 1, 0)), mat(d === 'lollipops' ? 0xffffff : 0x7a5236, { rough: 0.9 }), pos.map(([x, y, z, s, r]) => M(x, y, z, s, r)));
    const fg = d === 'pines' ? geo('pine', () => new THREE.ConeGeometry(1.3, 3.2, 8).translate(0, 3.2, 0)) : d === 'lollipops' ? geo('lolli', () => new THREE.SphereGeometry(1, 18, 12).scale(1, 1, 0.35).translate(0, 2.8, 0)) : geo('leaf', () => new THREE.IcosahedronGeometry(1.4, 1).translate(0, 3, 0));
    const fm = new THREE.MeshStandardMaterial({ roughness: d === 'lollipops' ? 0.25 : 0.8, flatShading: d !== 'lollipops', metalness: 0 });
    const im = inst(fg, fm, pos.map(([x, y, z, s, r]) => M(x, y, z, s, r)));
    const pal = d === 'pines' ? [0x2e6b5a, 0x3b8a6e, 0xe8f4ff] : d === 'lollipops' ? [0xff4f9a, 0x8a5cff, 0x2fe0c0, 0xffc23a] : [0x3aa35a, 0x5cc04f, 0x2e8a4a, 0x9ad04a, 0xff9ac8];
    pos.forEach((_, i) => im.setColorAt(i, new THREE.Color(pal[Math.floor(rng() * pal.length)]).offsetHSL(0, 0, (rng() - 0.5) * 0.08)));
    im.instanceColor.needsUpdate = true; void trunk;
    // touffes d'herbe / fleurs
    if (d !== 'pines') {
      const tufts = place(Math.round(260 * dens), clear + 1, 60, (x, y, z) => M(x, y, z, 0.25 + rng() * 0.35, rng() * 6));
      const tm = inst(geo('tuft', () => new THREE.ConeGeometry(0.4, 1, 5).translate(0, 0.5, 0)), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), tufts, false);
      const tp = d === 'lollipops' ? [0xffffff, 0xff9ad0, 0xb8f0ff] : [0x4fb84a, 0x6fd05a, 0xffe36a, 0xff7ab0, 0xffffff];
      tufts.forEach((_, i) => tm.setColorAt(i, new THREE.Color(tp[Math.floor(rng() * tp.length)]))); tm.instanceColor.needsUpdate = true;
    }
  } else if (d === 'cactus') {
    const pos = place(Math.round(nT * 0.6), clear + 5, decorRadius, (x, y, z) => M(x, y, z, 0.6 + rng() * 0.8, rng() * 6));
    inst(geo('cactus', () => { const a = new THREE.CapsuleGeometry(0.4, 2.4, 4, 10).translate(0, 1.6, 0); return a; }), mat(0x3f9a4a, { rough: 0.7 }), pos);
    inst(geo('cactus-arm', () => new THREE.CapsuleGeometry(0.25, 0.9, 4, 8).rotateZ(0.5).translate(0.7, 2, 0)), mat(0x3f9a4a, { rough: 0.7 }), pos);
    const mesas = place(10, 50, 150, (x, y, z) => M(x, y - 2, z, 6 + rng() * 10, rng() * 6, 1.5 + rng() * 2));
    inst(geo('mesa', () => new THREE.CylinderGeometry(1, 1.3, 6, 9).translate(0, 3, 0)), mat(0xc0683a, { rough: 0.95, flat: true }), mesas);
  } else if (d === 'neonpillars' || d === 'obsidian' || d === 'asteroids') {
    const pos = place(Math.round(nT * 0.5), clear + 6, decorRadius + 30, (x, y, z) => M(x, y, z, 0.8 + rng() * 1.6, rng() * 6, 2 + rng() * 9));
    const col = d === 'neonpillars' ? 0x2a1f5a : d === 'obsidian' ? 0x15100e : 0x4a4a62;
    const g2 = d === 'neonpillars' ? geo('npil', () => new THREE.BoxGeometry(1.6, 4, 1.6).translate(0, 2, 0)) : geo('spire', () => new THREE.ConeGeometry(1, 4, 6).translate(0, 2, 0));
    inst(g2, mat(col, { rough: 0.35, metal: 0.4, flat: true }), pos);
    // bandes lumineuses
    const em = d === 'obsidian' ? 0xff5a1a : theme.accents[0];
    const bands = pos.map((m) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(p, q, s); p.y += s.y * (1 + rng() * 2); return new THREE.Matrix4().compose(p, q, new THREE.Vector3(s.x * 1.05, 0.12, s.z * 1.05)); });
    inst(geo('band', () => new THREE.BoxGeometry(1.65, 1, 1.65)), mat(em, { emissive: em, ei: 2.5 }), bands, false);
  }
  // ---- îles flottantes et cristaux animés (objets vivants dans le décor)
  const nIs = engine.mobile ? 4 : 7;
  for (let i = 0; i < nIs; i++) {
    const a = rng() * Math.PI * 2, r = clear + 25 + rng() * 60, y = (low ? -4 : 8) + rng() * 16, s = 1.5 + rng() * 2.5;
    const isl = new THREE.Group(); isl.position.set(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r);
    const topc = mesh(geo('isl-top', () => new THREE.CylinderGeometry(1, 0.9, 0.5, 9)), mat(theme.ground[1], { rough: 0.9, flat: true })); topc.scale.set(s, 1, s); isl.add(topc);
    const bot = mesh(geo('isl-bot', () => new THREE.ConeGeometry(0.9, 2.2, 9).rotateX(Math.PI).translate(0, -1.35, 0)), mat(theme.rock, { rough: 0.95, flat: true })); bot.scale.set(s, s * 0.8, s); isl.add(bot);
    const cr = mesh(geo('isl-cr', () => new THREE.OctahedronGeometry(0.5, 0)), mat(theme.accents[i % 2], { emissive: theme.accents[i % 2], ei: 1.8, flat: true }));
    cr.position.y = 1.4 + s * 0.2; cr.scale.set(1, 1.6, 1); isl.add(cr);
    const gl = glowSprite(theme.accents[i % 2], 3, 0.5); gl.position.copy(cr.position); isl.add(gl);
    group.add(isl);
    const ph = rng() * 6, y0 = y;
    anim.push((dt, t) => { isl.position.y = y0 + Math.sin(t * 0.5 + ph) * 0.8; isl.rotation.y += dt * 0.05; cr.rotation.y += dt * 1.2; cr.position.y = 1.4 + s * 0.2 + Math.sin(t * 2 + ph) * 0.2; });
  }
  // ---- nuages
  if (!theme.stars) {
    const cl = [], ng = engine.mobile ? 8 : 14;
    for (let i = 0; i < ng; i++) {
      const a = rng() * Math.PI * 2, r = 70 + rng() * 140, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, y = 30 + rng() * 30;
      for (let j = 0; j < 5; j++) cl.push(M(x + (j - 2) * 3.2 + rng() * 2, y + rng() * 2, z + rng() * 3, 2.5 + rng() * 2.5, 0, 1.6 + rng()));
    }
    const cm = theme.id === 'neon' || theme.lava ? mat(theme.sky[1], { rough: 1, emissive: theme.sky[2], ei: 0.25 }) : mat(0xffffff, { rough: 1, emissive: 0xffffff, ei: 0.25 });
    const clouds = inst(geo('cloud', () => new THREE.IcosahedronGeometry(1, 1)), cm, cl, false);
    anim.push((dt) => { clouds.position.x += dt * 0.8; if (clouds.position.x > 60) clouds.position.x = -60; });
  } else {
    // planète au loin
    const pl = mesh(new THREE.SphereGeometry(60, 48, 32), mat(0x6a4aff, { rough: 0.8, emissive: 0x2a1a8a, ei: 0.4 }), { cast: false, receive: false });
    pl.position.set(cx - 180, 60, cz - 260); group.add(pl);
    const ring = mesh(new THREE.TorusGeometry(95, 6, 2, 96), mat(0xffc8f0, { rough: 0.6, emissive: 0xff6ad8, ei: 0.4, opacity: 0.7 }), { cast: false, receive: false });
    ring.position.copy(pl.position); ring.rotation.set(1.2, 0.3, 0); group.add(ring);
    anim.push((dt) => { pl.rotation.y += dt * 0.02; });
  }
  // ---- particules d'ambiance
  const A = {
    pollen: { rate: 14, spread: 50, y0: 0.5, h: 8, v: 0.6, vy: 0.2, life: 5, size: 0.14, colors: [0xffffff, 0xfff3a0], shape: 0, alpha: 0.8 },
    dust: { rate: 16, spread: 50, y0: 0, h: 6, v: 2, vy: 0.1, life: 4, size: 0.5, colors: [0xffe0b0], shape: 2, alpha: 0.18, normal: true },
    snow: { rate: 40, spread: 60, y0: 8, h: 14, v: 0.8, vy: -1.4, life: 7, size: 0.16, colors: [0xffffff], shape: 2, alpha: 0.9, normal: true },
    fireflies: { rate: 18, spread: 50, y0: 0.5, h: 10, v: 0.5, vy: 0.3, life: 5, size: 0.2, colors: [0xff4fd8, 0x22e1ff, 0xb18aff], shape: 0, alpha: 1 },
    embers: { rate: 30, spread: 50, y0: -1, h: 4, v: 0.8, vy: 2.5, life: 4, size: 0.18, colors: [0xff7a1a, 0xffc23a, 0xff3a0a], shape: 0, alpha: 1 },
    sparkle: { rate: 16, spread: 50, y0: 0.5, h: 10, v: 0.4, vy: 0.3, life: 4, size: 0.3, colors: [0xffffff, 0xffc8f0, 0xb8f0ff], shape: 1, alpha: 1 },
    stars: { rate: 12, spread: 60, y0: 0, h: 14, v: 0.3, vy: 0.05, life: 6, size: 0.18, colors: [0xffffff, 0xaaccff], shape: 1, alpha: 0.9 },
  }[theme.amb];
  if (A) { A.rate *= engine.mobile ? 0.6 : 1; engine.particles?.ambient(A); }
  return { group, anim, heightAt, theme };
}
