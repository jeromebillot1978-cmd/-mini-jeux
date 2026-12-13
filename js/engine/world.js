// Environnements procéduraux : ciel, relief, végétation stylisée, rochers, îles flottantes,
// nuages, cristaux animés et particules d'ambiance. Tout est instancié (peu de draw calls).
import * as THREE from 'three';
import { makeNoise } from './util.js';
import { mat, mesh, geo, glowSprite } from './models.js';

export const THEMES = {
  // Les identifiants historiques sont conservés ; chaque thème est une ambiance nocturne néon.
  meadow: { id: 'meadow', name: 'Néo-Tokyo', sky: [0x05030f, 0x1d0b3c, 0xff2f8a], fog: 0x1a0b2e, fogNear: 45, fogFar: 230,
    ground: [0x0c0a16, 0x151226, 0x241d3c], hemiSky: 0x7a6cff, hemiGround: 0x0a0614, hemiI: 1.05, key: 0xd0d8ff, keyI: 2.6, rim: 0xff2fd0, rimI: 2.6, accents: [0xff2fd0, 0x22e1ff],
    floor: [0x1d1f30, 0x262a3e], floorSide: 0x111322, rock: 0x1c1a2a, decor: 'city', amb: 'rain', sun: 0xff4fb0, exposure: 1.1, bloom: 0.55, fillI: 45, stars: true },
  desert: { id: 'desert', name: 'Zone Rouille', sky: [0x120705, 0x3e160a, 0xd0601e], fog: 0x2a0f06, fogNear: 40, fogFar: 200,
    ground: [0x110a08, 0x1f120c, 0x372014], hemiSky: 0xff9a6a, hemiGround: 0x140804, hemiI: 1.05, key: 0xffc89a, keyI: 2.7, rim: 0xff6a2a, rimI: 2.4, accents: [0xff8a1a, 0x22e1ff],
    floor: [0x271c17, 0x33251e], floorSide: 0x170f0c, rock: 0x2a1a12, decor: 'city', amb: 'dust', sun: 0xff8a3a, exposure: 1.1, bloom: 0.5, fillI: 45 },
  ice: { id: 'ice', name: 'Cryo-Lab', sky: [0x020814, 0x08233f, 0x1fb6ff], fog: 0x061a30, fogNear: 45, fogFar: 220,
    ground: [0x060e1a, 0x0c1a2c, 0x16304a], hemiSky: 0x8fd8ff, hemiGround: 0x040a14, hemiI: 1.05, key: 0xd8f0ff, keyI: 2.5, rim: 0x22e1ff, rimI: 2.6, accents: [0x22e1ff, 0x7c5cff],
    floor: [0x172231, 0x1f2d3f], floorSide: 0x0c1420, rock: 0x15202e, decor: 'city', amb: 'snow', sun: 0x7fd8ff, exposure: 1.1, bloom: 0.5, fillI: 45, stars: true, flood: 0x0a6aa0 },
  neon: { id: 'neon', name: 'Néon City', sky: [0x05020f, 0x2a0d55, 0xb02cff], fog: 0x1c0838, fogNear: 45, fogFar: 210,
    ground: [0x0d0818, 0x17102c, 0x2a1d4a], hemiSky: 0x9a7cff, hemiGround: 0x0a0418, hemiI: 1.05, key: 0xe0d4ff, keyI: 2.6, rim: 0xff2fd0, rimI: 2.6, accents: [0xb02cff, 0x22e1ff],
    floor: [0x221a3a, 0x2b2248], floorSide: 0x140e26, rock: 0x1d1636, decor: 'city', amb: 'rain', sun: 0xff8ae0, exposure: 1.1, bloom: 0.55, fillI: 45, stars: true },
  lava: { id: 'lava', name: 'Fonderie', sky: [0x0e0406, 0x3a0e08, 0xc8420f], fog: 0x2a0c06, fogNear: 40, fogFar: 190,
    ground: [0x120c0c, 0x1e1412, 0x2e1e1a], hemiSky: 0xff9a6a, hemiGround: 0x2a0a05, hemiI: 1.05, key: 0xffc49a, keyI: 2.7, rim: 0xff5a2a, rimI: 2.4, accents: [0xff5a1a, 0xffc23a],
    floor: [0x2a1d19, 0x35251f], floorSide: 0x1a110e, rock: 0x221714, decor: 'obsidian', amb: 'embers', sun: 0xff7a3a, exposure: 1.1, bloom: 0.55, fillI: 50, lava: true },
  candy: { id: 'candy', name: 'Zone Acide', sky: [0x020806, 0x0a2a18, 0x1f9a55], fog: 0x07200f, fogNear: 40, fogFar: 200,
    ground: [0x07100b, 0x0d1d14, 0x183324], hemiSky: 0x9affc0, hemiGround: 0x020a05, hemiI: 1.05, key: 0xe0ffe8, keyI: 2.5, rim: 0xff2fd0, rimI: 2.4, accents: [0x39ff8a, 0xff2fd0],
    floor: [0x16231d, 0x1d2e26], floorSide: 0x0b140f, rock: 0x132018, decor: 'city', amb: 'spores', sun: 0x6aff9a, exposure: 1.1, bloom: 0.55, fillI: 45, flood: 0x0c6a38 },
  space: { id: 'space', name: 'Station Orbitale', sky: [0x020210, 0x0a0a30, 0x2a1a5a], fog: 0x0a0a2a, fogNear: 80, fogFar: 320,
    ground: [0x14141f, 0x1d1d2c, 0x2c2c42], hemiSky: 0x8aa0ff, hemiGround: 0x101020, hemiI: 1.05, key: 0xe0e8ff, keyI: 2.6, rim: 0x6a8aff, rimI: 2.4, accents: [0x22e1ff, 0xff4fd8],
    floor: [0x22283c, 0x2b3249], floorSide: 0x141828, rock: 0x2a2a3c, decor: 'asteroids', amb: 'stars', sun: 0xaabbff, exposure: 1.1, bloom: 0.5, stars: true, fillI: 45 },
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
      uSun: { value: new THREE.Color(theme.sun) }, uSunDir: { value: sunDir }, uStars: { value: theme.stars ? 1 : 0.35 } } }));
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
    if (theme.lava || theme.flood) { // lave ou liquide toxique lumineux
      const wc = theme.lava ? 0x8a1c06 : theme.flood;
      const w = new THREE.Mesh(new THREE.CircleGeometry(420, 48), new THREE.MeshStandardMaterial({ color: wc, emissive: wc, emissiveIntensity: theme.lava ? 0.4 : 0.16,
        roughness: theme.lava ? 0.75 : 0.12, metalness: theme.lava ? 0 : 0.5, transparent: !theme.lava, opacity: 0.75 }));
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
  // débris de béton
  const rocks = place(Math.round(50 * dens), clear + 3, decorRadius, (x, y, z) => M(x, y + 0.2, z, 0.6 + rng() * 1.8, rng() * 6, 0.4 + rng() * 1.2, (rng() - 0.5) * 0.4));
  inst(geo('rock', () => new THREE.BoxGeometry(1.4, 1, 1.2)), mat(theme.rock, { rough: 0.8, metal: 0.2 }), rocks);
  const d = theme.decor, nT = Math.round(110 * dens);
  if (d === 'city') {
    // gratte-ciel instanciés + bandes de fenêtres néon + enseignes verticales
    const tw = place(Math.round(85 * dens), clear + 14, decorRadius + 60, (x, y, z, r) => { const w = 3 + rng() * 6, h = 8 + rng() * (r > 70 ? 55 : 30); return [x, y - 1, z, w, h, rng() * 6]; });
    inst(geo('tower', () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)), mat(0x0d0f1a, { rough: 0.35, metal: 0.7 }), tw.map(([x, y, z, w, h, r]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r, 0)), new THREE.Vector3(w, h, w * (0.7 + rng() * 0.6)))));
    const bands = [], bc = [], signs = [], sc = [], pal = [theme.accents[0], theme.accents[1], 0xffffff, 0xffd23f];
    for (const [x, y, z, w, h, r] of tw) {
      const n = 1 + Math.floor(rng() * 4);
      for (let k = 0; k < n; k++) { bands.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y + h * (0.2 + rng() * 0.75), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r, 0)), new THREE.Vector3(w * 1.02, 0.18 + rng() * 0.3, w * 1.02 * 0.95))); bc.push(pal[Math.floor(rng() * 3)]); }
      if (rng() < 0.45) { const a = r + (rng() < 0.5 ? 0 : Math.PI / 2); const ox = Math.cos(a) * w * 0.52, oz = Math.sin(a) * w * 0.52;
        signs.push(new THREE.Matrix4().compose(new THREE.Vector3(x + ox, y + h * (0.3 + rng() * 0.4), z + oz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, 0)), new THREE.Vector3(0.35, 3 + rng() * 6, 1.2))); sc.push(pal[Math.floor(rng() * 4)]); }
    }
    const bm = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: true }), b1 = inst(geo('wband', () => new THREE.BoxGeometry(1, 1, 1)), bm, bands, false);
    bc.forEach((c, k) => b1.setColorAt(k, new THREE.Color(c).multiplyScalar(1.6))); if (b1.instanceColor) b1.instanceColor.needsUpdate = true;
    if (signs.length) { const s1 = inst(geo('sign', () => new THREE.BoxGeometry(1, 1, 1)), new THREE.MeshBasicMaterial({ color: 0xffffff }), signs, false); sc.forEach((c, k) => s1.setColorAt(k, new THREE.Color(c).multiplyScalar(2))); s1.instanceColor.needsUpdate = true; }
    // lampadaires néon autour de l'aire de jeu
    const posts = place(Math.round(26 * dens), clear + 2, clear + 14, (x, y, z) => [x, y, z]);
    inst(geo('lpost', () => new THREE.CylinderGeometry(0.08, 0.12, 5, 6).translate(0, 2.5, 0)), mat(0x20222e, { metal: 0.8, rough: 0.3 }), posts.map(([x, y, z]) => M(x, y, z, 1)));
    const lc = inst(geo('lamp', () => new THREE.BoxGeometry(0.3, 1.4, 0.3).translate(0, 5.2, 0)), new THREE.MeshBasicMaterial({ color: 0xffffff }), posts.map(([x, y, z]) => M(x, y, z, 1)), false);
    posts.forEach((_, k) => lc.setColorAt(k, new THREE.Color(theme.accents[k % 2]).multiplyScalar(2))); lc.instanceColor.needsUpdate = true;
    // trafic aérien : véhicules lumineux en orbite autour de la ville
    const NC = engine.mobile ? 24 : 44, cars = new THREE.InstancedMesh(geo('car', () => new THREE.BoxGeometry(0.7, 0.3, 1.6)), new THREE.MeshBasicMaterial({ color: 0xffffff }), NC);
    const lanes = Array.from({ length: NC }, (_, k) => ({ r: clear + 30 + rng() * 70, h: 14 + rng() * 30, w: (0.05 + rng() * 0.08) * (k % 2 ? 1 : -1), a: rng() * Math.PI * 2 }));
    lanes.forEach((l, k) => cars.setColorAt(k, new THREE.Color(k % 3 ? 0xffe8c0 : theme.accents[k % 2]).multiplyScalar(2.2)));
    cars.frustumCulled = false; group.add(cars);
    const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), vv = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), YY = new THREE.Vector3(0, 1, 0);
    anim.push((dt) => { lanes.forEach((l, k) => { l.a += l.w * dt; vv.set(cx + Math.cos(l.a) * l.r, l.h, cz + Math.sin(l.a) * l.r); qq.setFromAxisAngle(YY, -l.a + (l.w > 0 ? 0 : Math.PI)); mm.compose(vv, qq, one); cars.setMatrixAt(k, mm); }); cars.instanceMatrix.needsUpdate = true; });
  } else if (d === 'obsidian' || d === 'asteroids') {
    const pos = place(Math.round(nT * 0.5), clear + 6, decorRadius + 30, (x, y, z) => M(x, y, z, 0.8 + rng() * 1.6, rng() * 6, 2 + rng() * 9));
    inst(geo('spire', () => new THREE.ConeGeometry(1, 4, 6).translate(0, 2, 0)), mat(d === 'obsidian' ? 0x15100e : 0x3a3a50, { rough: 0.35, metal: 0.4, flat: true }), pos);
    const em = d === 'obsidian' ? 0xff5a1a : theme.accents[0];
    const bands = pos.map((m) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(p, q, s); p.y += s.y * (1 + rng() * 2); return new THREE.Matrix4().compose(p, q, new THREE.Vector3(s.x * 0.8, 0.12, s.z * 0.8)); });
    inst(geo('band', () => new THREE.CylinderGeometry(1, 1, 1, 6)), mat(em, { emissive: em, ei: 2.5 }), bands, false);
  }
  // ---- îles flottantes et cristaux animés (objets vivants dans le décor)
  const nIs = engine.mobile ? 4 : 7;
  for (let i = 0; i < nIs; i++) {
    const a = rng() * Math.PI * 2, r = clear + 25 + rng() * 60, y = (low ? -4 : 8) + rng() * 16, s = 1.5 + rng() * 2.5;
    const isl = new THREE.Group(); isl.position.set(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r);
    const topc = mesh(geo('isl-top', () => new THREE.CylinderGeometry(1, 0.9, 0.5, 8)), mat(0x1a1d2a, { rough: 0.35, metal: 0.7 })); topc.scale.set(s, 1, s); isl.add(topc);
    const bot = mesh(geo('isl-bot', () => new THREE.ConeGeometry(0.9, 1.4, 8).rotateX(Math.PI).translate(0, -0.95, 0)), mat(theme.accents[i % 2], { emissive: theme.accents[i % 2], ei: 1.2, rough: 0.3 })); bot.scale.set(s, s * 0.8, s); isl.add(bot);
    const cr = mesh(geo('isl-cr', () => new THREE.OctahedronGeometry(0.5, 0)), mat(theme.accents[i % 2], { emissive: theme.accents[i % 2], ei: 1.8, flat: true }));
    cr.position.y = 1.4 + s * 0.2; cr.scale.set(1, 1.6, 1); isl.add(cr);
    const gl = glowSprite(theme.accents[i % 2], 3, 0.5); gl.position.copy(cr.position); isl.add(gl);
    group.add(isl);
    const ph = rng() * 6, y0 = y;
    anim.push((dt, t) => { isl.position.y = y0 + Math.sin(t * 0.5 + ph) * 0.8; isl.rotation.y += dt * 0.05; cr.rotation.y += dt * 1.2; cr.position.y = 1.4 + s * 0.2 + Math.sin(t * 2 + ph) * 0.2; });
  }
  // ---- nuages
  if (false) {
    const cl = [], ng = engine.mobile ? 8 : 14;
    for (let i = 0; i < ng; i++) {
      const a = rng() * Math.PI * 2, r = 70 + rng() * 140, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, y = 30 + rng() * 30;
      for (let j = 0; j < 5; j++) cl.push(M(x + (j - 2) * 3.2 + rng() * 2, y + rng() * 2, z + rng() * 3, 2.5 + rng() * 2.5, 0, 1.6 + rng()));
    }
    const cm = theme.id === 'neon' || theme.lava ? mat(theme.sky[1], { rough: 1, emissive: theme.sky[2], ei: 0.25 }) : mat(0xffffff, { rough: 1, emissive: 0xffffff, ei: 0.25 });
    const clouds = inst(geo('cloud', () => new THREE.IcosahedronGeometry(1, 1)), cm, cl, false);
    anim.push((dt) => { clouds.position.x += dt * 0.8; if (clouds.position.x > 60) clouds.position.x = -60; });
  } else if (theme.id === 'space') {
    // planète au loin
    const pl = mesh(new THREE.SphereGeometry(60, 48, 32), mat(0x6a4aff, { rough: 0.8, emissive: 0x2a1a8a, ei: 0.4 }), { cast: false, receive: false });
    pl.position.set(cx - 180, 60, cz - 260); group.add(pl);
    const ring = mesh(new THREE.TorusGeometry(95, 6, 2, 96), mat(0xffc8f0, { rough: 0.6, emissive: 0xff6ad8, ei: 0.4, opacity: 0.7 }), { cast: false, receive: false });
    ring.position.copy(pl.position); ring.rotation.set(1.2, 0.3, 0); group.add(ring);
    anim.push((dt) => { pl.rotation.y += dt * 0.02; });
  }
  // ---- particules d'ambiance
  const A = {
    rain: { rate: 150, spread: 36, y0: 4, h: 14, v: 0.3, vy: -22, life: 0.75, size: 0.07, colors: [0x9fb8ff, 0xc8d4ff], shape: 0, alpha: 0.55 },
    spores: { rate: 22, spread: 50, y0: 0.3, h: 9, v: 0.5, vy: 0.4, life: 5, size: 0.2, colors: [0x39ff8a, 0xb8ff3a], shape: 0, alpha: 1 },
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
