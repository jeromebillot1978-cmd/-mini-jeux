// Clavier, souris et commandes tactiles premium (joystick flottant + bouton d'action).
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.move = { x: 0, y: 0 };            // -1..1, y négatif = vers l'avant (haut de l'écran)
    this.action = false; this.pressed = false; this.released = false;
    this.taps = [];
    // pointeur suivi en continu (glisser-déposer, visée) : coordonnées normalisées -1..1
    this.ptr = { down: false, x: 0, y: 0, pressed: false, released: false, id: null };                          // { x, y } en coordonnées normalisées (-1..1)
    this.keys = new Set();
    this.mode = 'none';                      // 'move' | 'tap' | 'action' | 'move+tap' | 'none'
    this.touchUI = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
    this.joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
    this.el = { touch: document.getElementById('touch'), joy: document.getElementById('joy'), knob: document.querySelector('.joy-knob'),
      act: document.getElementById('act'), label: document.getElementById('act-label') };
    this.enabled = false;
    this.bind();
  }
  configure(mode, actionLabel = 'SAUT') {
    this.mode = mode; this.el.label.textContent = actionLabel;
    const needJoy = mode.includes('move'), needAct = mode.includes('action');
    this.el.touch.classList.toggle('show', this.touchUI && (needJoy || needAct));
    this.el.act.classList.toggle('hidden', !needAct);
    this.el.joy.style.display = needJoy ? '' : 'none';
    this.resetJoy(); this.placeJoyHome();
  }
  placeJoyHome() {
    const s = this.el.joy.style; s.left = `${Math.max(100, innerWidth * 0.16)}px`; s.top = `${innerHeight - 130}px`;
  }
  resetJoy() { this.joy.id = null; this.joy.x = this.joy.y = 0; this.el.joy.classList.remove('on'); this.el.knob.style.transform = ''; }
  bind() {
    const setPtr = (e) => { this.ptr.x = (e.clientX / innerWidth) * 2 - 1; this.ptr.y = -(e.clientY / innerHeight) * 2 + 1; };
    const down = (e) => {
      if (!this.enabled) return;
      if (e.target.closest && e.target.closest('button') && e.target !== this.el.act && !this.el.act.contains(e.target)) return;
      const left = e.clientX < innerWidth * 0.5;
      if (this.mode.includes('move') && this.joy.id === null && (left || !this.mode.includes('tap')) && e.pointerType !== 'mouse') {
        this.joy.id = e.pointerId; this.joy.ox = e.clientX; this.joy.oy = e.clientY;
        const s = this.el.joy.style; s.left = `${e.clientX}px`; s.top = `${e.clientY}px`; this.el.joy.classList.add('on');
        e.preventDefault(); return;
      }
      if (this.ptr.id === null) { this.ptr.id = e.pointerId; this.ptr.down = true; this.ptr.pressed = true; setPtr(e); }
      if (this.mode.includes('tap')) {
        this.taps.push({ x: (e.clientX / innerWidth) * 2 - 1, y: -(e.clientY / innerHeight) * 2 + 1, px: e.clientX, py: e.clientY });
      } else if (this.mode.includes('action') && e.pointerType === 'mouse' && e.target === this.canvas) {
        this.setAction(true);
      }
    };
    const moveH = (e) => {
      if (e.pointerId !== this.joy.id) { if (this.ptr.id === null || e.pointerId === this.ptr.id) setPtr(e); return; }
      const R = 56; let dx = e.clientX - this.joy.ox, dy = e.clientY - this.joy.oy; const d = Math.hypot(dx, dy);
      if (d > R) { // le joystick suit le doigt s'il dépasse
        this.joy.ox += dx * (1 - R / d) * 0.5; this.joy.oy += dy * (1 - R / d) * 0.5;
        const s = this.el.joy.style; s.left = `${this.joy.ox}px`; s.top = `${this.joy.oy}px`;
        dx = e.clientX - this.joy.ox; dy = e.clientY - this.joy.oy;
      }
      const dd = Math.min(R, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
      this.joy.x = Math.cos(a) * dd / R; this.joy.y = Math.sin(a) * dd / R;
      this.el.knob.style.transform = `translate(${Math.cos(a) * dd}px,${Math.sin(a) * dd}px)`;
      this.el.joy.style.setProperty('--ang', `${a * 180 / Math.PI + 90}deg`); this.el.joy.style.setProperty('--pow', (dd / R).toFixed(2));
    };
    const up = (e) => {
      if (e.pointerId === this.joy.id) { this.resetJoy(); this.placeJoyHome(); }
      if (e.pointerId === this.ptr.id) { this.ptr.id = null; this.ptr.down = false; this.ptr.released = true; setPtr(e); }
      if (e.pointerType === 'mouse' && this.action && !this._actPointer) this.setAction(false);
    };
    window.addEventListener('pointerdown', down, { passive: false });
    window.addEventListener('pointermove', moveH, { passive: true });
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    const a = this.el.act;
    a.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this._actPointer = e.pointerId; a.setPointerCapture?.(e.pointerId); this.setAction(true); });
    const aUp = (e) => { if (e.pointerId === this._actPointer) { this._actPointer = null; this.setAction(false); } };
    a.addEventListener('pointerup', aUp); a.addEventListener('pointercancel', aUp); a.addEventListener('lostpointercapture', aUp);
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return; this.keys.add(e.code);
      if (['Space', 'Enter', 'KeyJ', 'KeyK'].includes(e.code) && this.enabled) { this.setAction(true); e.preventDefault(); }
      if (e.code.startsWith('Arrow') && this.enabled) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => { this.keys.delete(e.code); if (['Space', 'Enter', 'KeyJ', 'KeyK'].includes(e.code)) this.setAction(false); });
    window.addEventListener('blur', () => { this.keys.clear(); this.setAction(false); this.resetJoy(); });
    window.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  setAction(on) {
    if (on && !this.action) { this.pressed = true; if (navigator.vibrate && this.vibe) navigator.vibrate(12); }
    if (!on && this.action) this.released = true;
    this.action = on; this.el.act.classList.toggle('down', on);
  }
  update() {
    const k = this.keys; let x = 0, y = 0;
    if (k.has('KeyA') || k.has('KeyQ') || k.has('ArrowLeft')) x -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
    if (k.has('KeyW') || k.has('KeyZ') || k.has('ArrowUp')) y -= 1;
    if (k.has('KeyS') || k.has('ArrowDown')) y += 1;
    if (x || y) { const l = Math.hypot(x, y); x /= l; y /= l; } else { x = this.joy.x; y = this.joy.y; }
    this.move.x = x; this.move.y = y;
  }
  endFrame() { this.pressed = false; this.released = false; this.taps.length = 0; this.ptr.pressed = this.ptr.released = false; }
  clear() { this.ptr.down = false; this.ptr.id = null; this.keys.clear(); this.setAction(false); this.pressed = this.released = false; this.taps.length = 0; this.resetJoy(); }
}
