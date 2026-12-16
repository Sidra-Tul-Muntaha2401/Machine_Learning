/* ============================================================================
   SCENE.JS : one cloud of 649 points, shared by every page.
   A lab describes a picture (points, lines, a surface) in "lab space":
   x to the right, y away from you, z up, each roughly from -1 to 1.
   The cloud then eases from whatever it was showing to the new picture.
   ========================================================================== */
(function () {
'use strict';
const N = 649, EXTRA = 80, MAX = N + EXTRA, RES = 40;
const hexCache = {};
const rgb = c => Array.isArray(c) ? c : hexCache[c] || (hexCache[c] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255));
const mix = (a, b, t) => { a = rgb(a); b = rgb(b); return a.map((v, i) => v + (b[i] - v) * t); };
const css = (c, a = 1) => `rgba(${rgb(c).map(v => Math.round(Math.max(0, Math.min(1, v)) * 255)).join(',')},${a})`;
const INK = '#1B1035', WHITE = '#FFFFFF';
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* A Picture records what a lab wants to show. */
class Picture {
  constructor() { this.pts = Array.from({ length: N }, () => null); this.marks = []; this.lines = []; this.labels = []; this.surface = null; this.frame = null; }
  point(i, x, y, z, color = WHITE, o = {}) { this.pts[i] = { x, y, z, c: color, s: o.s ?? 1, rim: o.rim ?? (color === INK ? WHITE : INK), shape: 0 }; }
  mark(p, color, label, o = {}) { this.marks.push({ x: p[0], y: p[1], z: p[2], c: color, s: o.s ?? 2.6, rim: o.rim ?? (color === INK ? WHITE : INK), shape: 1 }); if (label) this.labels.push({ p, t: label, strong: true }); }
  line(a, b, color = INK, thick = false) { this.lines.push({ a, b, c: color, thick }); }      // an end is [x,y,z] or the number of a point to follow
  path(list, color, thick) { for (let i = 1; i < list.length; i++) this.line(list[i - 1], list[i], color, thick); }
  label(p, t) { this.labels.push({ p, t }); }
  surf(f, color, o = {}) { this.surface = { f, color, n: Math.min(RES, o.n || 28), alpha: o.alpha ?? .86, grid: o.grid ?? true }; } // f(x,y) gives a height, or a whole point [x,y,z]
  axes(x, y, z) { this.frame = { x, y, z }; }
}

class Cloud {
  constructor() {
    this.canvas = document.createElement('canvas'); this.canvas.tabIndex = 0; this.canvas.className = 'cloud';
    this.canvas.setAttribute('role', 'img');
    this.layer = document.createElement('div'); this.layer.className = 'cloud-labels'; this.layer.setAttribute('aria-hidden', 'true');
    const f = k => new Float32Array(MAX * k);
    this.pos = f(3); this.goal = f(3); this.col = f(3); this.colGoal = f(3); this.rim = f(3); this.rimGoal = f(3); this.size = f(1); this.sizeGoal = f(1); this.shape = f(1); this.out = f(3);
    this.rate = Float32Array.from({ length: MAX }, (_, i) => 3.6 + 3.4 * ((i * 0.618034) % 1));   // each point has its own pace
    for (let i = 0; i < MAX; i++) { const a = i * 2.399963, r = 3 + (i % 7) * .2; this.pos.set([Math.cos(a) * r, Math.sin(a * 1.7) * 1.2, Math.sin(a) * r], i * 3); this.col.set([1, 1, 1], i * 3); }
    this.cam = { az: -.6, el: .42, zoom: 1, fov: 30, ox: 0, oy: 0 }; this.camGoal = { ...this.cam }; this.home = { ...this.cam };
    this.picture = new Picture(); this.order = Array.from({ length: MAX }, (_, i) => i); this.W = this.H = 1; this.pointSize = .05; this.hooks = []; this.visible = false;
    this.surfNow = null; this.gl = this.startGL(); if (!this.gl) this.ctx = this.canvas.getContext('2d');
    this.ro = new ResizeObserver(() => this.resize());
    this.io = new IntersectionObserver(e => { this.visible = e[e.length - 1].isIntersecting; if (this.visible) this.wake(); }); // paused when off-screen
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.wake(); });
    this.io.observe(this.canvas); this.bind();
  }
  startGL() {
    if (/[?&]flat\b/.test(location.search)) return null;                        // ?flat forces the 2D fallback, for testing
    const T = window.THREE; let R;
    try { R = new T.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { const c = this.canvas.cloneNode(); this.canvas.replaceWith(c); this.canvas = c; return null; }
    T.ColorManagement.enabled = false; R.outputColorSpace = T.LinearSRGBColorSpace; R.setClearColor(0, 0);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .05, 200), g = new T.BufferGeometry(), at = (a, k) => new T.BufferAttribute(a, k).setUsage(35048);
    g.setAttribute('position', at(this.out, 3)); g.setAttribute('color', at(this.col, 3)); g.setAttribute('rim', at(this.rim, 3)); g.setAttribute('size', at(this.size, 1)); g.setAttribute('shape', at(this.shape, 1)); g.setIndex(at(new Uint16Array(MAX), 1));
    const uniforms = { scale: { value: 1 }, unit: { value: this.pointSize } };
    const mat = ghost => new T.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, defines: ghost ? { GHOST: 1 } : {}, ...(ghost ? { depthFunc: T.GreaterDepth } : {}),
      vertexShader: `attribute vec3 color,rim; attribute float size,shape; uniform float scale,unit; varying vec3 c,r; varying float s;
        void main(){ c=color; r=rim; s=shape; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=size<.02?0.:size*unit*scale/-m.z; }`,
      fragmentShader: `varying vec3 c,r; varying float s;
        void main(){ vec2 p=gl_PointCoord*2.-1.; float d=s>.5?abs(p.x)+abs(p.y):length(p), w=fwidth(d)*1.2; if(d>1.)discard;
          vec3 q=c*(1.-.16*smoothstep(-.1,1.1,p.x*.5+p.y*.8)); q=mix(q,vec3(1.),.75*(1.-smoothstep(.12,.2,length(p-vec2(-.3,-.34)))));
          float a=1.-smoothstep(1.-w,1.,d); q=mix(q,r,smoothstep(.74-w,.74,d));
          #ifdef GHOST
          a*=.28;
          #endif
          gl_FragColor=vec4(q,a); }` });
    const pts = new T.Points(g, mat(false)), ghost = new T.Points(g, mat(true)); pts.frustumCulled = ghost.frustumCulled = false; ghost.renderOrder = 2; pts.renderOrder = 3;
    const sg = new T.BufferGeometry(), n = (RES + 1) ** 2; this.surfPos = new Float32Array(n * 3); this.surfCol = new Float32Array(n * 3);
    sg.setAttribute('position', at(this.surfPos, 3)); sg.setAttribute('color', at(this.surfCol, 3)); sg.setIndex(at(new Uint16Array(RES * RES * 6), 1));
    const surf = new T.Mesh(sg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })); surf.frustumCulled = false; surf.renderOrder = 1;
    const mk = (w, o) => { const l = new T.LineSegments2(new T.LineSegmentsGeometry(), new T.LineMaterial({ linewidth: w, vertexColors: true, transparent: true, opacity: o })); l.frustumCulled = false; l.renderOrder = 2; scene.add(l); return l; };
    const thin = mk(1.6, .75), thick = mk(4.5, 1), grid = mk(1, .3); scene.add(surf, pts, ghost);
    this.canvas.addEventListener('webglcontextlost', e => e.preventDefault()); this.canvas.addEventListener('webglcontextrestored', () => this.wake());
    return { T, R, scene, cam, g, uniforms, sg, surf, thin, thick, grid };
  }

  /* ---- where the cloud lives ---- */
  mount(el) { el.append(this.canvas, this.layer); this.ro.disconnect(); this.ro.observe(el); this.resize(); }
  resize() {
    const el = this.canvas.parentElement; if (!el) return; const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
    const d = Math.min(devicePixelRatio || 1, 2); this.W = W; this.H = H; this.dpr = d;
    if (this.gl) { this.gl.R.setPixelRatio(d); this.gl.R.setSize(W, H, false); } else { this.canvas.width = W * d; this.canvas.height = H * d; }
    this.onresize && this.onresize(); this.wake();
  }

  /* ---- show a picture ---- */
  show(pic, { instant = false } = {}) {
    this.picture = pic; const put = (i, p) => {
      if (!p) { this.sizeGoal[i] = 0; return; }
      this.goal[i * 3] = p.x; this.goal[i * 3 + 1] = p.z; this.goal[i * 3 + 2] = -p.y; this.colGoal.set(rgb(p.c), i * 3); this.rimGoal.set(rgb(p.rim), i * 3);
      if (i >= N && this.sizeGoal[i] === 0) this.pos.set(this.goal.subarray(i * 3, i * 3 + 3), i * 3);
      this.sizeGoal[i] = p.s; this.shape[i] = p.shape;
    };
    pic.pts.forEach((p, i) => put(i, p)); for (let m = 0; m < EXTRA; m++) put(N + m, pic.marks[m]);
    if (instant || calm.matches) this.jump(); this.buildSurface(pic.surface);
    this.layer.replaceChildren(...this.allLabels().map(l => { const d = document.createElement('span'); d.textContent = l.t; if (l.strong) d.className = 'strong'; return d; }));
    this.wake();
  }
  allLabels() { const f = this.picture.frame; return [...this.picture.labels, ...(f ? [{ p: [0, -1.2, -1.07], t: f.x }, { p: [1.3, 0, -1.05], t: f.y }, ...(f.z ? [{ p: [-1.12, 1.08, 1.12], t: f.z }] : [])] : [])]; }
  jump() { this.pos.set(this.goal); this.col.set(this.colGoal); this.rim.set(this.rimGoal); this.size.set(this.sizeGoal); }
  view(o, instant) { Object.assign(this.camGoal, o); if (instant || calm.matches) Object.assign(this.cam, this.camGoal); this.wake(); }
  buildSurface(s) {
    const old = this.surfGoal; if (!s) { this.surfGoal = this.surfNow = null; return; } const n = s.n, P = [], K = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const x = -1 + 2 * i / n, y = -1 + 2 * j / n, v = s.f(x, y), p = Array.isArray(v) ? v : [x, y, Math.max(-1.15, Math.min(1.15, v))]; P.push(p[0], p[2], -p[1]); K.push(rgb(s.color(p[2], x, y))); }
    this.surfGoal = { n, P, K, alpha: s.alpha, grid: s.grid }; if (!old || old.n !== n || calm.matches) this.surfNow = { P: [...P] };
  }

  /* ---- the frame loop: runs only while something moves and the canvas is on screen ---- */
  wake() { if (!this.raf) this.raf = requestAnimationFrame(t => this.tick(t)); }
  tick(t) {
    this.raf = 0; if (!this.visible || document.hidden) { this.last = 0; return; }
    const dt = this.last ? Math.min(.05, (t - this.last) / 1000) : 1 / 60; this.last = t; let move = 0;
    for (const h of this.hooks) if (h(dt, t / 1000)) move = 1;
    const speed = this.pace || 1, snap = calm.matches;
    for (let i = 0; i < MAX; i++) { const k = snap ? 1 : 1 - Math.exp(-dt * this.rate[i] * speed), ks = snap ? 1 : 1 - Math.exp(-dt * 7); for (let a = i * 3; a < i * 3 + 3; a++) { const d = this.goal[a] - this.pos[a]; this.pos[a] += d * k; if (Math.abs(d) > .0015) move = 1; this.col[a] += (this.colGoal[a] - this.col[a]) * ks; this.rim[a] += (this.rimGoal[a] - this.rim[a]) * ks; } const e = this.sizeGoal[i] - this.size[i]; this.size[i] += e * ks; if (Math.abs(e) > .01) move = 1; }
    const kc = snap ? 1 : 1 - Math.exp(-dt * 5); for (const a in this.cam) { const d = this.camGoal[a] - this.cam[a]; this.cam[a] += d * kc; if (Math.abs(d) > .0008 * (a === 'fov' ? 30 : 1)) move = 1; }
    if (this.surfNow) { const G = this.surfGoal.P, P = this.surfNow.P, k = snap ? 1 : 1 - Math.exp(-dt * 9); for (let i = 0; i < G.length; i++) { const d = G[i] - P[i]; P[i] += d * k; if (Math.abs(d) > .002) move = 1; } }
    this.out.set(this.pos); if (this.displace && this.displace(this.out, dt)) move = 1;
    this.render(); if (move) this.wake(); else this.last = 0;
  }
  setCamera() {                              // an orbit camera; shrinking fov while backing away gives the flat view
    const { az, el, zoom, fov, ox, oy } = this.cam, half = Math.tan(fov * Math.PI / 360), fit = (this.fit || 1.62) / zoom, d = fit / half / Math.min(1, this.W / this.H), T = window.THREE;
    const c = this.gl ? this.gl.cam : (this.cam2 ||= new T.PerspectiveCamera(30, 1, .05, 200)); this.dist = d; this.half = half;
    c.fov = fov; c.aspect = this.W / this.H; c.near = Math.max(.05, d - 12); c.far = d + 12; c.position.set(d * Math.cos(el) * Math.sin(az), d * Math.sin(el), d * Math.cos(el) * Math.cos(az));
    c.up.set(0, 1, 0); if (el > 1.5) c.up.set(-Math.sin(az), 0, -Math.cos(az)); c.lookAt(0, 0, 0);
    c.setViewOffset(this.W, this.H, -ox * this.W, oy * this.H, this.W, this.H); c.updateMatrixWorld(); return c;
  }
  toScreen(p) { const v = (this.tmp ||= new window.THREE.Vector3()).set(p[0], p[2], -p[1]).project(this.gl ? this.gl.cam : this.cam2); return [(v.x + 1) / 2 * this.W, (1 - v.y) / 2 * this.H, v.z]; }
  pxPerUnit() { return this.H / (2 * this.half * this.dist); }
  end(e) { return typeof e === 'number' ? [this.out[e * 3], this.out[e * 3 + 1], this.out[e * 3 + 2]] : [e[0], e[2], -e[1]]; }
  gridLines() {
    const L = [], f = this.picture.frame; if (f) for (let k = -5; k <= 5; k++) { const v = k / 5; L.push([[-1, -1.05, v], [1, -1.05, v]], [[v, -1.05, -1], [v, -1.05, 1]]); }
    if (this.surfNow && this.surfGoal.grid) { const n = this.surfGoal.n, P = this.surfNow.P, at = (i, j) => { const k = (i * (n + 1) + j) * 3; return [P[k], P[k + 1], P[k + 2]]; }, q = Math.max(2, Math.round(n / 10)); for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { if (j < n && i % q === 0) L.push([at(i, j), at(i, j + 1)]); if (i < n && j % q === 0) L.push([at(i, j), at(i + 1, j)]); } }
    return L;
  }
  shade(i, j) { const n = this.surfGoal.n, P = this.surfNow.P, at = (a, b) => (Math.min(n, Math.max(0, a)) * (n + 1) + Math.min(n, Math.max(0, b))) * 3 + 1, dx = (P[at(i + 1, j)] - P[at(i - 1, j)]) * n / 4, dy = (P[at(i, j + 1)] - P[at(i, j - 1)]) * n / 4; return .86 + .14 * (1 - .5 * dx - .4 * dy) / Math.sqrt(1 + dx * dx + dy * dy); }
  render() {
    const cam = this.setCamera(), m = cam.matrixWorldInverse.elements, depth = i => m[2] * this.out[i * 3] + m[6] * this.out[i * 3 + 1] + m[10] * this.out[i * 3 + 2] + m[14];
    const D = Array.from({ length: MAX }, (_, i) => depth(i)); this.order.sort((a, b) => D[a] - D[b]);   // far points first
    const lines = this.picture.lines.map(l => ({ a: this.end(l.a), b: this.end(l.b), c: rgb(l.c), thick: l.thick })), grid = this.gridLines();
    if (this.gl) this.renderGL(lines, grid); else this.render2D(lines, grid, D);
    this.allLabels().forEach((l, i) => { const e = this.layer.children[i]; if (!e) return; const w = (e.half ||= e.offsetWidth / 2) + 4, s = this.toScreen(typeof l.p === 'number' ? [this.out[l.p * 3], -this.out[l.p * 3 + 2], this.out[l.p * 3 + 1]] : l.p); e.style.transform = `translate(-50%,-50%) translate(${Math.max(w, Math.min(this.W - w, s[0])).toFixed(1)}px,${(s[1] - (l.strong ? 20 : 0)).toFixed(1)}px)`; });
    this.afterRender && this.afterRender();
  }
  renderGL(lines, grid) {
    const { R, scene, cam, g, uniforms, sg, surf, thin, thick, grid: gl } = this.gl;
    uniforms.scale.value = this.H * this.dpr / (2 * Math.tan(cam.fov * Math.PI / 360)); uniforms.unit.value = this.pointSize;
    g.index.array.set(this.order); g.index.needsUpdate = true; for (const a of Object.values(g.attributes)) a.needsUpdate = true;
    surf.visible = !!this.surfNow;
    if (this.surfNow) {
      const { n, K, alpha } = this.surfGoal; this.surfPos.set(this.surfNow.P); let q = 0;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const k = i * (n + 1) + j, s = this.shade(i, j); for (let a = 0; a < 3; a++) this.surfCol[k * 3 + a] = K[k][a] * s; }
      if (sg.n !== n) { const I = sg.index.array; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; I.set([a, b, a + 1, b, b + 1, a + 1], q); q += 6; } sg.index.needsUpdate = true; sg.setDrawRange(0, q); sg.n = n; }
      sg.attributes.position.needsUpdate = sg.attributes.color.needsUpdate = true; surf.material.opacity = alpha;
    }
    const fill = (o, list, color) => { o.visible = list.length > 0; if (!list.length) return; const P = new Float32Array(list.length * 6), K = new Float32Array(list.length * 6); list.forEach((l, i) => { P.set(color ? [...l[0], ...l[1]] : [...l.a, ...l.b], i * 6); const c = color || l.c; K.set([...c, ...c], i * 6); }); o.geometry.dispose(); o.geometry = new this.gl.T.LineSegmentsGeometry(); o.geometry.setPositions(P); o.geometry.setColors(K); o.material.resolution.set(this.W, this.H); };
    fill(thin, lines.filter(l => !l.thick)); fill(thick, lines.filter(l => l.thick)); fill(gl, grid, rgb(INK));
    R.render(scene, cam);
  }
  render2D(lines, grid, D) {                 // no WebGL: the same picture, drawn back to front with a plain canvas
    const g = this.ctx, d = this.dpr; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, this.W, this.H); const S = p => this.toScreen([p[0], -p[2], p[1]]);
    const stroke = (a, b, c, w) => { const p = S(a), q = S(b); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }, items = [];
    if (this.surfNow) { const { n, K, alpha } = this.surfGoal, P = this.surfNow.P; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const k = i * (n + 1) + j, q = [k, k + n + 1, k + n + 2, k + 1].map(v => S([P[v * 3], P[v * 3 + 1], P[v * 3 + 2]])); items.push({ z: q.reduce((s, v) => s + v[2], 0) / 4, f: () => { g.fillStyle = css(K[k].map(v => v * this.shade(i, j)), alpha); g.beginPath(); q.forEach((v, a) => a ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])); g.closePath(); g.fill(); } }); } }
    for (const [a, b] of grid.slice(0, 22)) stroke(a, b, css(INK, .28), 1);
    const u = this.H / (2 * Math.tan(this.cam2.fov * Math.PI / 360));
    for (let i = 0; i < MAX; i++) if (this.size[i] > .02 && D[i] < -.2) { const s = S([this.out[i * 3], this.out[i * 3 + 1], this.out[i * 3 + 2]]), r = this.size[i] * this.pointSize * u / -D[i] / 2; items.push({ z: s[2], f: () => { g.beginPath(); if (this.shape[i]) { g.moveTo(s[0], s[1] - r); g.lineTo(s[0] + r, s[1]); g.lineTo(s[0], s[1] + r); g.lineTo(s[0] - r, s[1]); g.closePath(); } else g.arc(s[0], s[1], r * .88, 0, 7); g.fillStyle = css([...this.col.subarray(i * 3, i * 3 + 3)]); g.fill(); g.strokeStyle = css([...this.rim.subarray(i * 3, i * 3 + 3)]); g.lineWidth = r * .26; g.stroke(); } }); }
    items.sort((a, b) => b.z - a.z).forEach(i => i.f()); for (const l of lines) stroke(l.a, l.b, css(l.c, l.thick ? 1 : .75), l.thick ? 4 : 1.5);
  }

  /* ---- turning the view by hand ---- */
  bind() {
    const c = this.canvas; let drag = null;
    c.addEventListener('pointerdown', e => { if (!this.canTurn) return; drag = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); c.classList.add('turning'); });
    c.addEventListener('pointermove', e => { if (!drag) return; const g = this.camGoal; g.az -= (e.clientX - drag[0]) * .008; if (e.pointerType !== 'touch') g.el = Math.max(-.15, Math.min(1.45, g.el + (e.clientY - drag[1]) * .006)); g.fov = 30; drag = [e.clientX, e.clientY]; this.onturn && this.onturn(); this.wake(); });
    for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { drag = null; c.classList.remove('turning'); });
    c.addEventListener('keydown', e => { if (!this.canTurn) return; const g = this.camGoal, k = e.key; if (k === 'ArrowLeft') g.az += .2; else if (k === 'ArrowRight') g.az -= .2; else if (k === 'ArrowUp') g.el = Math.min(1.45, g.el + .12); else if (k === 'ArrowDown') g.el = Math.max(-.15, g.el - .12); else if (k === '+' || k === '=') g.zoom = Math.min(2.5, g.zoom * 1.15); else if (k === '-') g.zoom = Math.max(.6, g.zoom / 1.15); else return; g.fov = 30; e.preventDefault(); this.onturn && this.onturn(); this.wake(); });
  }
}
window.SCENE = { N, Picture, Cloud, rgb, mix, INK, WHITE, calm };
})();
