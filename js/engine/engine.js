// Moteur de rendu : renderer, éclairage 4 points, ombres douces, post-traitement,
// caméra cinématique (interpolation, zoom, secousses) et qualité adaptative.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { damp, clamp } from './util.js';

// Étalonnage couleur + contraste + vignette + léger grain (passe finale)
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uSat: { value: 1.12 }, uContrast: { value: 1.1 }, uVig: { value: 0.32 }, uTint: { value: new THREE.Color(1, 1, 1) },
    uLift: { value: new THREE.Color(0.012, 0.0, 0.03) }, uTime: { value: 0 }, uHit: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uSat,uContrast,uVig,uTime,uHit; uniform vec3 uTint,uLift; varying vec2 vUv;
  void main(){ vec4 c=texture2D(tDiffuse,vUv); vec3 col=c.rgb;
    float l=dot(col,vec3(.2126,.7152,.0722)); col=mix(vec3(l),col,uSat);
    col=(col-.5)*uContrast+.5; col=col*uTint+uLift*(1.-col);
    // séparation tons chauds / froids discrète
    col+=vec3(.025,.008,-.02)*smoothstep(.45,1.,l)-vec3(.01,-.004,-.03)*smoothstep(.45,0.,l);
    vec2 d=vUv-.5; float v=1.-dot(d,d)*uVig*2.2; col*=v;
    col=mix(col,vec3(1.,.12,.2),uHit*smoothstep(.15,.75,length(d)));
    float g=fract(sin(dot(vUv*vec2(12.9898,78.233)+uTime,vec2(1.,1.)))*43758.5453); col+=(g-.5)*.012;
    gl_FragColor=vec4(clamp(col,0.,1.),c.a); }`,
};

export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.mobile = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 900);
    this.camera.position.set(0, 10, 16);
    const pm = new THREE.PMREMGenerator(r);
    this.envMap = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
    this.scene.environment = this.envMap;
    this.scene.environmentIntensity = 0.55;
    this.setupLights();
    this.rig = { pos: new THREE.Vector3(0, 10, 16), look: new THREE.Vector3(), curPos: new THREE.Vector3(0, 10, 16), curLook: new THREE.Vector3(),
      fov: 50, curFov: 50, k: 4, trauma: 0, follow: null, offset: new THREE.Vector3(0, 8, 11), lookOff: new THREE.Vector3(0, 1, 0), orbit: 0, orbitR: 0, orbitH: 0, orbitSpeed: 0 };
    this.tier = 1; this.autoQuality = true; this.distMul = 1;
    this.fpsAvg = 60; this.frames = 0; this.fpsTimer = 0; this.lowCount = 0;
    this.updaters = new Set();
    this.clock = new THREE.Clock(); this.time = 0; this.timeScale = 1; this.paused = false;
    this.buildPost();
    this.resize(); addEventListener('resize', () => this.resize());
    this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  setupLights() {
    const s = this.scene;
    this.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x3a2a4a, 0.9); s.add(this.hemi);
    this.amb = new THREE.AmbientLight(0xffffff, 0.15); s.add(this.amb);
    const k = this.key = new THREE.DirectionalLight(0xfff1dc, 2.6);
    k.position.set(12, 22, 10); k.castShadow = true;
    k.shadow.mapSize.set(2048, 2048); k.shadow.bias = -0.0004; k.shadow.normalBias = 0.03; k.shadow.radius = 4;
    const sc = k.shadow.camera; sc.near = 1; sc.far = 80; sc.left = sc.bottom = -26; sc.right = sc.top = 26;
    s.add(k, k.target);
    this.rim = new THREE.DirectionalLight(0x9fd0ff, 1.6); this.rim.position.set(-10, 8, -16); s.add(this.rim, this.rim.target);
    this.fill1 = new THREE.PointLight(0xff4fd8, 30, 40, 1.6); this.fill1.position.set(-14, 5, 6);
    this.fill2 = new THREE.PointLight(0x22e1ff, 30, 40, 1.6); this.fill2.position.set(14, 5, -4);
    s.add(this.fill1, this.fill2);
    this.lightCenter = new THREE.Vector3();
  }
  applyTheme(t) {
    this.hemi.color.set(t.hemiSky); this.hemi.groundColor.set(t.hemiGround); this.hemi.intensity = (t.hemiI ?? 0.9) * 0.8;
    this.key.color.set(t.key); this.key.intensity = (t.keyI ?? 2.6) * 0.78;
    this.rim.color.set(t.rim); this.rim.intensity = t.rimI ?? 1.6;
    this.fill1.color.set(t.accents[0]); this.fill2.color.set(t.accents[1]);
    this.fill1.intensity = this.fill2.intensity = t.fillI ?? 30;
    this.renderer.toneMappingExposure = (t.exposure ?? 1.0) * 0.95;
    this.scene.environmentIntensity = t.env ?? 0.4;
    this.grade.uniforms.uSat.value = (t.sat ?? 1.12) * 1.04;
    this.grade.uniforms.uTint.value.set(t.tint ?? 0xffffff);
    this.bloom.strength = (t.bloom ?? 0.35) * (this.tier === 0 ? 0.8 : 1);
  }
  setLightCenter(x, z) { // les ombres suivent l'action
    this.lightCenter.set(x, 0, z);
    this.key.position.set(x + 12, 22, z + 10); this.key.target.position.set(x, 0, z);
    this.rim.target.position.set(x, 0, z);
  }
  buildPost() {
    const r = this.renderer;
    const samples = this.tier >= 1 ? 4 : 0;
    const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples });
    if (this.composer) this.composer.dispose();
    const c = this.composer = new EffectComposer(r, rt);
    c.addPass(new RenderPass(this.scene, this.camera));
    this.gtao = null;
    if (this.tier >= 2) {
      this.gtao = new GTAOPass(this.scene, this.camera, 2, 2);
      this.gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.4, thickness: 1.2, scale: 1.0, samples: 12 });
      this.gtao.blendIntensity = 0.8;
      c.addPass(this.gtao);
    }
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.35, 0.4, 1.0);
    this.bloom.enabled = this.tier >= 0;
    c.addPass(this.bloom);
    c.addPass(new OutputPass());
    this.grade = new ShaderPass(GradeShader);
    c.addPass(this.grade);
  }
  setQuality(tier, auto) {
    if (auto !== undefined) this.autoQuality = auto;
    tier = clamp(tier, 0, 2);
    if (tier === this.tier && this.composer) return;
    this.tier = tier;
    const k = this.key.shadow; const size = tier === 0 ? 1024 : 2048;
    if (k.mapSize.x !== size) { k.mapSize.set(size, size); k.map?.dispose(); k.map = null; }
    this.renderer.shadowMap.type = tier === 0 ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.needsUpdate = true;
    const sat = this.grade?.uniforms.uSat.value, tint = this.grade?.uniforms.uTint.value.clone(), bs = this.bloom?.strength;
    this.buildPost();
    if (sat) { this.grade.uniforms.uSat.value = sat; this.grade.uniforms.uTint.value.copy(tint); this.bloom.strength = bs; }
    this.resize();
    this.onQuality?.(tier);
  }
  resize() {
    const w = innerWidth, h = innerHeight;
    const maxPR = this.tier === 0 ? 1 : this.tier === 1 ? (this.mobile ? 1.5 : 1.75) : 2;
    const pr = Math.min(devicePixelRatio || 1, maxPR);
    this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(pr); this.composer.setSize(w, h);
    this.bloom.resolution.set(w * pr / 2, h * pr / 2);
    this.camera.aspect = w / h;
    // en portrait on recule un peu pour garder l'action visible
    // en portrait : champ un peu plus large et caméra reculée pour garder l'arène entière
    this.portrait = h > w; this.fovBoost = this.portrait ? clamp((h / w - 1) * 10, 0, 12) : 0;
    this.distMul = this.portrait ? clamp(1 + (h / w - 1) * 0.75, 1, 1.9) : 1;
    this.camera.updateProjectionMatrix();
  }
  // ---------- caméra ----------
  camSet(pos, look, { cut = false, k = 4, fov = 50 } = {}) {
    const r = this.rig; r.follow = null; r.orbitSpeed = 0; r.pos.copy(pos); r.look.copy(look); r.k = k; r.fov = fov;
    if (cut) { r.curPos.copy(pos); r.curLook.copy(look); r.curFov = fov; }
  }
  camFollow(obj, offset, lookOff = new THREE.Vector3(0, 1, 0), { k = 5, fov = 50, cut = false } = {}) {
    const r = this.rig; r.follow = obj; r.orbitSpeed = 0; r.offset.copy(offset); r.lookOff.copy(lookOff); r.k = k; r.fov = fov;
    if (cut) { r.curLook.copy(obj.position).add(lookOff); r.curPos.copy(obj.position).add(offset); r.curFov = fov; }
  }
  camOrbit(center, radius, height, speed, fov = 50) {
    const r = this.rig; r.follow = null; r.look.copy(center); r.orbitR = radius; r.orbitH = height; r.orbitSpeed = speed; r.fov = fov; r.k = 2;
  }
  intro(fromScale = 2.2) { // départ cinématique : la caméra plonge vers sa position
    const r = this.rig; this.updateRigTargets();
    r.curPos.copy(r.pos).sub(r.look).multiplyScalar(fromScale).add(r.look); r.curPos.y += 6;
    r.curFov = r.fov + 12;
  }
  shake(a) { this.rig.trauma = Math.min(1, this.rig.trauma + a); }
  updateRigTargets() {
    const r = this.rig;
    if (r.follow) { r.look.copy(r.follow.position).add(r.lookOff); r.pos.copy(r.follow.position).add(r.offset); }
    if (r.orbitSpeed) { r.orbit += r.orbitSpeed * (1 / 60); r.pos.set(r.look.x + Math.sin(r.orbit) * r.orbitR, r.look.y + r.orbitH, r.look.z + Math.cos(r.orbit) * r.orbitR); }
  }
  updateCamera(dt) {
    const r = this.rig, c = this.camera;
    this.updateRigTargets();
    const t = damp(r.k, dt);
    r.curPos.lerp(r.pos, t); r.curLook.lerp(r.look, damp(r.k * 1.4, dt));
    r.curFov += (r.fov + this.fovBoost - r.curFov) * damp(3, dt);
    c.position.copy(r.curPos);
    if (this.distMul !== 1 && !this.noDistMul) c.position.sub(r.curLook).multiplyScalar(this.distMul).add(r.curLook);
    if (r.trauma > 0) {
      const s = r.trauma * r.trauma, tt = this.time * 40;
      c.position.x += Math.sin(tt * 1.3) * s * 0.6; c.position.y += Math.sin(tt * 1.7 + 1) * s * 0.5; c.position.z += Math.sin(tt * 1.1 + 2) * s * 0.4;
      r.trauma = Math.max(0, r.trauma - dt * 1.8);
    }
    c.lookAt(r.curLook);
    if (Math.abs(c.fov - r.curFov) > 0.01) { c.fov = r.curFov; c.updateProjectionMatrix(); }
  }
  // ---------- boucle ----------
  add(fn) { this.updaters.add(fn); return () => this.updaters.delete(fn); }
  loop() {
    requestAnimationFrame(this.loop);
    let dt = Math.min(this.clock.getDelta(), 0.05);
    if (document.hidden) return;
    this.measure(dt);
    if (!this.paused) {
      dt *= this.timeScale; this.time += dt;
      for (const f of this.updaters) f(dt, this.time);
    }
    this.updateCamera(this.paused ? 0 : dt);
    this.grade.uniforms.uTime.value = this.time % 10;
    const h = this.grade.uniforms.uHit; h.value = Math.max(0, h.value - (dt || 0.016) * 2.5);
    this.composer.render();
  }
  measure(dt) {
    this.frames++; this.fpsTimer += dt;
    if (this.fpsTimer >= 1) {
      this.fpsAvg = this.fpsAvg * 0.5 + (this.frames / this.fpsTimer) * 0.5; this.frames = 0; this.fpsTimer = 0;
      if (this.autoQuality && !this.paused && this.measuring) {
        if (this.fpsAvg < 45) { if (++this.lowCount >= 2 && this.tier > 0) { this.setQuality(this.tier - 1); this.lowCount = 0; } }
        else this.lowCount = 0;
      }
    }
  }
  hitFlash(v = 0.8) { this.grade.uniforms.uHit.value = v; }
  project(v, out = {}) { // monde → pixels écran
    const p = v.clone().project(this.camera);
    out.x = (p.x * 0.5 + 0.5) * innerWidth; out.y = (-p.y * 0.5 + 0.5) * innerHeight; out.visible = p.z < 1; return out;
  }
}
