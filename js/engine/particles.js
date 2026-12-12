// Système de particules en pool : un seul draw call par couche, aucune allocation en jeu.
import * as THREE from 'three';

const VS = `attribute float size; attribute float alpha; attribute float shape; attribute vec3 color;
varying float vA; varying float vS; varying vec3 vC; uniform float uScale;
void main(){ vA=alpha; vS=shape; vC=color; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*uScale/-mv.z; gl_Position=projectionMatrix*mv; }`;
const FS = `varying float vA; varying float vS; varying vec3 vC;
void main(){ vec2 p=gl_PointCoord-.5; float d=length(p); float a;
  if(vS<.5){ a=smoothstep(.5,.0,d); a*=a; }                                    // lueur ronde
  else if(vS<1.5){ // étoile 4 branches
    a=smoothstep(.5,.0,d)*.35+ (1.-smoothstep(.0,.06,min(abs(p.x),abs(p.y))))*smoothstep(.5,.1,d); }
  else { a=smoothstep(.5,.35,d); }                                               // disque (fumée / confettis)
  if(a<.01) discard; gl_FragColor=vec4(vC,a*vA); }`;

class Layer {
  constructor(max, blending) {
    this.max = max; this.i = 0;
    const g = this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3);
    this.size = new Float32Array(max); this.alpha = new Float32Array(max); this.shape = new Float32Array(max);
    this.vel = new Float32Array(max * 3); this.life = new Float32Array(max); this.maxLife = new Float32Array(max);
    this.s0 = new Float32Array(max); this.s1 = new Float32Array(max); this.grav = new Float32Array(max); this.drag = new Float32Array(max); this.a0 = new Float32Array(max);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('shape', new THREE.BufferAttribute(this.shape, 1).setUsage(THREE.DynamicDrawUsage));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    this.mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uScale: { value: 300 } },
      transparent: true, depthWrite: false, blending });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; this.points.renderOrder = 10;
    this.alive = 0;
  }
  spawn(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, { grav = 0, drag = 0, shape = 0, alpha = 1 } = {}) {
    const i = this.i; this.i = (this.i + 1) % this.max; // le plus ancien est recyclé
    const k = i * 3;
    this.pos[k] = x; this.pos[k + 1] = y; this.pos[k + 2] = z; this.vel[k] = vx; this.vel[k + 1] = vy; this.vel[k + 2] = vz;
    this.col[k] = r; this.col[k + 1] = g; this.col[k + 2] = b;
    this.life[i] = life; this.maxLife[i] = life; this.s0[i] = s0; this.s1[i] = s1; this.size[i] = s0;
    this.grav[i] = grav; this.drag[i] = drag; this.shape[i] = shape; this.a0[i] = alpha; this.alpha[i] = alpha;
  }
  update(dt) {
    const { pos, vel, life, maxLife, size, alpha } = this;
    for (let i = 0; i < this.max; i++) {
      if (life[i] <= 0) { if (alpha[i] !== 0) { alpha[i] = 0; size[i] = 0; } continue; }
      life[i] -= dt; const k = i * 3, t = 1 - Math.max(0, life[i]) / maxLife[i], dr = Math.max(0, 1 - this.drag[i] * dt);
      vel[k] *= dr; vel[k + 1] = vel[k + 1] * dr - this.grav[i] * dt; vel[k + 2] *= dr;
      pos[k] += vel[k] * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt;
      size[i] = this.s0[i] + (this.s1[i] - this.s0[i]) * t;
      alpha[i] = this.a0[i] * (t < 0.1 ? t * 10 : 1 - (t - 0.1) / 0.9) ;
      if (life[i] <= 0) alpha[i] = 0;
    }
    const a = this.geo.attributes; a.position.needsUpdate = a.size.needsUpdate = a.alpha.needsUpdate = a.color.needsUpdate = a.shape.needsUpdate = true;
  }
  clear() { this.life.fill(0); this.alpha.fill(0); this.size.fill(0); }
}

const C = new THREE.Color();
export class Particles {
  constructor(engine) {
    this.engine = engine;
    const mob = engine.mobile;
    this.glow = new Layer(mob ? 1400 : 2400, THREE.AdditiveBlending);
    this.smoke = new Layer(mob ? 300 : 500, THREE.NormalBlending);
    engine.scene.add(this.glow.points, this.smoke.points);
    this.ambientCfg = null; this.ambT = 0;
    engine.add((dt) => this.update(dt));
    this.flashes = [];
    const tex = makeGlowTexture();
    for (let i = 0; i < 6; i++) { // halos lumineux réutilisés (explosions)
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
      s.visible = false; s.renderOrder = 11; engine.scene.add(s); this.flashes.push({ s, t: 0, d: 1, size: 1 });
    }
    this.fi = 0;
  }
  update(dt) {
    const sc = this.engine.renderer.domElement.height / 2 / Math.tan((this.engine.camera.fov * Math.PI) / 360);
    this.glow.mat.uniforms.uScale.value = sc; this.smoke.mat.uniforms.uScale.value = sc;
    this.glow.update(dt); this.smoke.update(dt);
    for (const f of this.flashes) {
      if (!f.s.visible) continue; f.t += dt; const k = f.t / f.d;
      if (k >= 1) { f.s.visible = false; continue; }
      f.s.material.opacity = (1 - k) ** 2; f.s.scale.setScalar(f.size * (0.4 + k * 1.2));
    }
    const a = this.ambientCfg;
    if (a) { // particules d'ambiance autour de la caméra (lucioles, neige, braises…)
      this.ambT += dt * a.rate; const cp = this.engine.rig.curLook;
      while (this.ambT > 1) { this.ambT -= 1;
        const x = cp.x + (Math.random() - 0.5) * a.spread, z = cp.z + (Math.random() - 0.5) * a.spread, y = a.y0 + Math.random() * a.h;
        C.set(a.colors[(Math.random() * a.colors.length) | 0]);
        const L = a.normal ? this.smoke : this.glow;
        L.spawn(x, y, z, (Math.random() - 0.5) * a.v, a.vy * (0.5 + Math.random()), (Math.random() - 0.5) * a.v, a.life, a.size, a.size * 0.6, C.r, C.g, C.b, { shape: a.shape, alpha: a.alpha });
      }
    }
  }
  ambient(cfg) { this.ambientCfg = cfg; }
  flash(p, color = 0xffffff, size = 4, d = 0.35) {
    const f = this.flashes[this.fi]; this.fi = (this.fi + 1) % this.flashes.length;
    f.s.position.copy(p); f.s.material.color.set(color); f.t = 0; f.d = d; f.size = size; f.s.visible = true;
  }
  // ---------- effets prêts à l'emploi ----------
  emit(type, p, color = 0xffd23f, n = 1) {
    const G = this.glow, S = this.smoke, R = Math.random, col = C.set(color);
    const r = col.r, g = col.g, b = col.b;
    switch (type) {
      case 'sparks': for (let i = 0; i < 18 * n; i++) { const a = R() * 6.28, e = R() * 1.2 - 0.2, sp = 5 + R() * 7;
        G.spawn(p.x, p.y, p.z, Math.cos(a) * Math.cos(e) * sp, Math.sin(e) * sp + 2, Math.sin(a) * Math.cos(e) * sp, 0.35 + R() * 0.35, 0.35, 0.05, r, g, b, { grav: 14, drag: 2 }); } break;
      case 'stars': for (let i = 0; i < 8 * n; i++) { const a = R() * 6.28, sp = 1.5 + R() * 2.5;
        G.spawn(p.x, p.y, p.z, Math.cos(a) * sp, 2 + R() * 3, Math.sin(a) * sp, 0.8 + R() * 0.6, 1.1, 0.2, 1, 0.92, 0.6, { grav: 1, drag: 1.5, shape: 1 }); } break;
      case 'burst': this.flash(p, color, 5 * n, 0.4);
        for (let i = 0; i < 40 * n; i++) { const u = R() * 2 - 1, a = R() * 6.28, s = Math.sqrt(1 - u * u), sp = 6 + R() * 6 * n;
          const m = R() < 0.3 ? 1 : 0; G.spawn(p.x, p.y, p.z, Math.cos(a) * s * sp, u * sp + 1, Math.sin(a) * s * sp, 0.45 + R() * 0.4, 0.6 + m * 0.5, 0.05,
            m ? 1 : r, m ? 1 : g, m ? 1 : b, { drag: 3.2, grav: 3, shape: m }); }
        for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.28; G.spawn(p.x, p.y, p.z, Math.cos(a) * 9, 0, Math.sin(a) * 9, 0.35, 0.5, 0.1, r, g, b, { drag: 4 }); } break;
      case 'smoke': for (let i = 0; i < 10 * n; i++) { const a = R() * 6.28, sp = 0.6 + R() * 1.6;
        S.spawn(p.x + (R() - 0.5) * 0.6, p.y + R() * 0.3, p.z + (R() - 0.5) * 0.6, Math.cos(a) * sp, 0.8 + R() * 1.2, Math.sin(a) * sp, 0.7 + R() * 0.6, 0.8, 2.4, 0.9, 0.9, 0.95, { drag: 2, shape: 2, alpha: 0.45 }); } break;
      case 'dust': for (let i = 0; i < 8 * n; i++) { const a = R() * 6.28, sp = 1.5 + R() * 1.5;
        S.spawn(p.x, p.y + 0.1, p.z, Math.cos(a) * sp, 0.4 + R() * 0.6, Math.sin(a) * sp, 0.4 + R() * 0.3, 0.4, 1.1, r, g, b, { drag: 3, shape: 2, alpha: 0.5 }); } break;
      case 'bonus': for (let i = 0; i < 26 * n; i++) { const a = (i / 26) * 6.28 * 2, rad = 0.6 + R() * 0.4;
        G.spawn(p.x + Math.cos(a) * rad, p.y + i * 0.04, p.z + Math.sin(a) * rad, -Math.sin(a) * 2, 3 + R() * 2, Math.cos(a) * 2, 0.6 + R() * 0.4, 0.6, 0.1, r, g, b, { drag: 1, shape: i % 3 === 0 ? 1 : 0 }); }
        this.flash(p, color, 3, 0.3); break;
      case 'victory': { const pal = [0xff4fd8, 0x22e1ff, 0xffd23f, 0x3dffa8, 0x7c5cff, 0xff7a3d];
        for (let i = 0; i < 160 * n; i++) { C.set(pal[i % pal.length]); const a = R() * 6.28, sp = 4 + R() * 9;
          G.spawn(p.x + (R() - 0.5) * 2, p.y, p.z + (R() - 0.5) * 2, Math.cos(a) * sp * 0.6, 9 + R() * 9, Math.sin(a) * sp * 0.6, 1.6 + R() * 1.2, 0.55, 0.35, C.r, C.g, C.b, { grav: 9, drag: 1.2, shape: R() < 0.5 ? 1 : 2 }); }
        this.flash(p, 0xffffff, 8, 0.5); break; }
      case 'trail': G.spawn(p.x + (R() - 0.5) * 0.3, p.y + (R() - 0.5) * 0.3, p.z + (R() - 0.5) * 0.3, 0, 0.4, 0, 0.4, 0.45, 0.05, r, g, b, { drag: 1 }); break;
      case 'ring': for (let i = 0; i < 36; i++) { const a = (i / 36) * 6.28; G.spawn(p.x, p.y + 0.1, p.z, Math.cos(a) * 7 * n, 0.5, Math.sin(a) * 7 * n, 0.45, 0.7, 0.15, r, g, b, { drag: 2.5 }); } break;
      case 'shatter': for (let i = 0; i < 22 * n; i++) { const a = R() * 6.28, sp = 2 + R() * 5;
        G.spawn(p.x, p.y, p.z, Math.cos(a) * sp, 2 + R() * 6, Math.sin(a) * sp, 0.6 + R() * 0.5, 0.5, 0.2, r, g, b, { grav: 16, drag: 1, shape: 2 }); } break;
    }
  }
  clear() { this.glow.clear(); this.smoke.clear(); this.flashes.forEach((f) => (f.s.visible = false)); }
}

let _glowTex;
export function makeGlowTexture() {
  if (_glowTex) return _glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,255,255,.7)'); g.addColorStop(0.5, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  _glowTex = new THREE.CanvasTexture(c); _glowTex.colorSpace = THREE.SRGBColorSpace; return _glowTex;
}
