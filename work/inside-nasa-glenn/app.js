/* One scroll value picks the scene. Photos and the map are DOM; the two models and the panoramas share one WebGL canvas. */
import * as T from '../../assets/splat/vendor/three/three.module.js';
import { buildSEC, buildIRT, along, LOOP } from './models.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const ph = $('#ph'), gl = $('#gl'), map = $('#map'), scrim = $('#scrim'), labels = $('#labels'), bar = $('#chapters'), top_ = $('#bar'), hint = $('#hint');
let W = innerWidth, H = innerHeight, port = W / H < .9, unit = H;
const FADE = .22; // of a screen, on each side of a cut

/* scenes, laid end to end in screens */
const webgl = (() => { try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch (e) { return false; } })();
let end = 0;
const scenes = $$('#story section').map(el => {
  const d = el.dataset; if (!webgl && d.k === 'pano') { d.k = 'photo'; d.img = `pano/${d.src}.jpg`; d.f = '50,50'; } // no WebGL: the flat panorama
  const s = { el, k: d.k, a: end, len: +d.len, ch: d.ch, d }; end += s.len; s.b = end;
  s.tx = $$('.tx', el).map(e => { const r = (d.r || e.dataset.r || '.08,.9').split(',').map(Number); return { e, r }; });
  if (s.k === 'photo') { s.box = document.createElement('div'); if (d.pan) s.box.className = 'pan'; s.im = new Image(); s.im.alt = ''; s.im.decoding = 'async'; s.box.append(s.im); ph.append(s.box); s.f = d.f.split(',').map(Number); s.z = (d.z || '1,1').split(',').map(Number); }
  return s;
});
const chapters = scenes.filter(s => s.ch).map((s, i, l) => ({ name: s.ch, a: s.a, b: (l[i + 1] || { a: end }).a }));
chapters.forEach(c => { const b = document.createElement('button'); b.type = 'button'; b.textContent = c.name; b.onclick = () => go(c.a + .45); bar.append(b); c.el = b; });
const go = u => scrollTo({ top: u * unit, behavior: calm || Math.abs(u * unit - scrollY) > unit * 6 ? 'instant' : 'smooth' });
$('#again').onclick = () => go(0);

/* renderer */
let R = null, cam, S3, sec, irt, pano, env;
try { R = new T.WebGLRenderer({ canvas: gl, antialias: true, powerPreference: 'high-performance' }); } catch (e) { R = null; }
if (R) {
  R.setPixelRatio(Math.min(devicePixelRatio, port ? 2 : 1.75)); R.autoClear = false; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.setClearColor(0x0b0c0e, 1);
  cam = new T.PerspectiveCamera(32, W / H, 1, 1600);
  const room = new T.Scene(); room.background = new T.Color(0x20262b); [[0, 60, 0, 90, 8, 90, 5], [-80, 20, 30, 6, 50, 60, 2.4], [70, 10, 50, 6, 30, 40, 1.2]].forEach(([x, y, z, a, b, c, i]) => { const m = new T.Mesh(new T.BoxGeometry(a, b, c), new T.MeshBasicMaterial({ color: new T.Color(i, i, i * 1.04) })); m.position.set(x, y, z); room.add(m); });
  env = new T.PMREMGenerator(R).fromScene(room, .03).texture;
  const mk = () => { const s = new T.Scene(); s.environment = env; s.environmentIntensity = .5; const k = new T.DirectionalLight(0xfff1dd, 2.5); k.position.set(-120, 190, 150); const f = new T.DirectionalLight(0x9cc4e8, .8); f.position.set(160, 60, 40); s.add(k, f); return s; };
  S3 = { sec: mk(), irt: mk() }; sec = buildSEC(); irt = buildIRT(port); S3.sec.add(sec.root); S3.irt.add(irt.root);
  sec.lb = sec.labels.map(([g, p, t, sub]) => { const e = document.createElement('div'); e.className = 'lb'; e.textContent = t; const q = document.createElement('small'); q.textContent = sub; e.append(q); labels.append(e); return { g, p: new T.Vector3(...p), e }; });
  // panoramas: a full-screen quad that looks into the sphere. Same yaw convention as RDPano on the site.
  const u = { a: { value: null }, b: { value: null }, m: { value: 0 }, al: { value: 1 }, ya: { value: 0 }, yb: { value: 0 }, pt: { value: 0 }, tn: { value: new T.Vector2() } };
  pano = { u, cam: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc: new T.Scene(), tx: {} };
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 p;uniform sampler2D a,b;uniform float m,al,ya,yb,pt;uniform vec2 tn;
      vec3 look(sampler2D t,float y){vec3 d=normalize(vec3(p*tn,1.));float c=cos(pt),s=sin(pt);d.yz=vec2(d.y*c+d.z*s,d.z*c-d.y*s);
      return textureLod(t,vec2(fract(.5+(atan(d.x,d.z)+y)/6.2831853),.5+asin(clamp(d.y,-1.,1.))/3.1415927),0.).rgb;}
      void main(){vec3 c=m<.999?look(a,ya):vec3(0.);if(m>.001)c=mix(c,look(b,yb),m);gl_FragColor=vec4(c,al);}` }));
  q.frustumCulled = false; pano.sc.add(q);
}
/* phones and tablets get 2048 px copies; bigger screens use the full panoramas the 360 tours already load */
const panoUrl = src => port || W < 900 ? `pano/${src}.jpg` : `../../assets/motion/360/grc-${src}.jpg`;
const loader = new T.TextureLoader();
function tex(src) {
  const t = pano.tx[src]; if (t) return t.ready ? t.t : null;
  const o = pano.tx[src] = { ready: false }; o.t = loader.load(panoUrl(src), x => { x.colorSpace = T.NoColorSpace; x.generateMipmaps = false; x.minFilter = x.magFilter = T.LinearFilter; R.initTexture(x); o.ready = true; dirty = true; });
  return null;
}
function prune(i) { const keep = new Set(scenes.slice(Math.max(0, i - 2), i + 4).filter(s => s.k === 'pano').map(s => s.d.src)); Object.keys(pano.tx).forEach(k => { if (!keep.has(k)) { pano.tx[k].t.dispose(); delete pano.tx[k]; } }); }

/* look around: a sideways drag, on top of the turn that scrolling gives */
let dx = 0, dy = 0, drag = null, vx = 0, dragged = false;
gl.addEventListener('pointerdown', e => { if (cur.k !== 'pano') return; drag = [e.clientX, e.clientY]; vx = 0; gl.setPointerCapture(e.pointerId); });
gl.addEventListener('pointermove', e => { if (!drag) return; const f = 1.5 / H * (port ? 1.1 : 1); vx = -(e.clientX - drag[0]) * f; dx += vx; if (e.pointerType === 'mouse') dy = clamp(dy + (e.clientY - drag[1]) * f, -.9, .9); drag = [e.clientX, e.clientY]; if (!dragged) { dragged = true; hint.classList.remove('on'); } dirty = true; });
['pointerup', 'pointercancel'].forEach(n => gl.addEventListener(n, () => { drag = null; }));

/* map */
let M = null;
Promise.all([fetch('map.json').then(r => r.json()), fetch('map.svg').then(r => r.text())]).then(([j, s]) => {
  $('#mapsvg').innerHTML = s; const v = $('#mapsvg svg'); v.setAttribute('preserveAspectRatio', 'xMidYMid slice'); v.removeAttribute('width'); v.removeAttribute('height');
  const tag = (t, at, c) => { const e = document.createElement('div'); e.className = 'ct ' + c; e.textContent = t; map.append(e); return { e, at }; };
  M = { v, a: j.sites.atf.at, l: j.sites.lf.at, t: [tag('Armstrong Test Facility', j.sites.atf.at, 's'), tag('Lewis Field', j.sites.lf.at, 's'), ...j.cities.filter(c => !/Sandusky|Cleveland/.test(c.n)).map(c => tag(c.n, c.at, ''))] }; dirty = true;
}).catch(() => {});
function drawMap(s, t) {
  if (!M) return; const go = calm ? 1 : sm(.12, .82, t), w = s.d.dir === 'w' ? 1 - go : go, asp = W / H, vw = port ? 1720 : mix(2150, 1900, t), cx = (M.a[0] + M.l[0]) / 2 - (port ? 0 : 130), cy = (M.a[1] + M.l[1]) / 2 + (port ? 250 : 60), vh = vw / asp;
  M.v.setAttribute('viewBox', `${cx - vw / 2} ${cy - vh / 2} ${vw} ${vh}`);
  const p = q => [(q[0] - cx) / vw * W + W / 2, (q[1] - cy) / vh * H + H / 2], A = p(M.a), L = p(M.l), from = s.d.dir === 'w' ? L : A, x = mix(A[0], L[0], w), y = mix(A[1], L[1], w), r = $('#rl');
  r.setAttribute('x1', from[0]); r.setAttribute('y1', from[1]); r.setAttribute('x2', x); r.setAttribute('y2', y);
  const to = s.d.dir === 'w' ? A : L, ang = Math.atan2(to[1] - from[1], to[0] - from[0]) / Math.PI * 180 + 90; $('#plane').setAttribute('transform', `translate(${x} ${y}) rotate(${ang}) scale(1.5)`);
  M.t.forEach(({ e, at }) => { const q = p(at); e.style.transform = `translate(${q[0]}px,${q[1] + 22}px) translateX(-50%)`; });
}

/* the two models */
const v3 = new T.Vector3(), tgt = new T.Vector3(), pos = new T.Vector3();
const vfov = () => 2 * Math.atan(clamp(Math.tan((port ? 32 : 44) * Math.PI / 180) / (W / H), .3, 1.15)) / Math.PI * 180; // the panoramas' own field of view
function shift(x, y) { if (x || y) cam.setViewOffset(W, H, -W * x, H * y, W, H); else cam.clearViewOffset(); }
function drawSEC(t) {
  const e = calm ? (t > .26 && t < .74 ? 1 : 0) : sm(.24, .42, t) * (1 - sm(.71, .82, t)), dive = sm(.84, 1, t);
  sec.set(e, port ? .6 : 1); const az = mix(24, -22, sm(0, .8, t)) * (1 - dive) * Math.PI / 180, dist = mix(mix(port ? 540 : 425, port ? 1120 : 700, e), 34, dive), el = mix(mix(.2, .13, e), .02, dive);
  tgt.set(0, mix(mix(62, 88, e), 22, dive), 0); pos.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist).add(tgt);
  cam.fov = mix(32, 62, dive); cam.aspect = W / H; shift(port ? 0 : mix(.17, .14, e) * (1 - dive), port ? .19 * (1 - dive) : 0); cam.position.copy(pos); cam.lookAt(tgt); cam.updateProjectionMatrix();
  R.render(S3.sec, cam); const lo = sm(.4, .46, t) * (1 - sm(.68, .72, t));
  sec.lb.forEach(({ g, p, e }) => { v3.copy(p).applyMatrix4(g.matrixWorld).project(cam); e.style.opacity = lo; const lx = (v3.x + 1) / 2 * W, over = lx + e.offsetWidth > W - 8; e.classList.toggle('fl', over); e.style.transform = `translate(${lx}px,${(1 - v3.y) / 2 * H}px)${over ? ' translateX(-100%)' : ''}`; });
}
const RIDE = () => [[.22, irt.parts.spray.d], [.33, irt.parts.spray.d + 3], [.36, irt.parts.test.d], [.45, irt.parts.test.d + 4], [.51, irt.parts.ab.d], [.6, irt.parts.fan.d], [.68, irt.parts.fan.d + 8], [.74, irt.parts.hx.d], [.81, irt.parts.hx.d]];
let ride = null;
function drawIRT(t, dt) {
  ride = ride || RIDE(); irt.air(calm ? 0 : dt);
  const lift = sm(.115, .19, t); irt.roof.position.y = 70 * lift; irt.roof.material.opacity = 1 - lift; irt.roof.visible = lift < .99;
  let i = 0; while (i < ride.length - 2 && t > ride[i + 1][0]) i++; const d = mix(ride[i][1], ride[i + 1][1], sm(ride[i][0], ride[i + 1][0], t));
  irt.glow(t > .22 && t < .34 ? 'spray' : t > .345 && t < .46 ? 'test' : t > .47 && t < .56 ? 'ab' : t > .57 && t < .69 ? 'fan' : t > .7 && t < .81 ? 'hx' : '');
  const inn = sm(.2, .25, t) * (1 - sm(.8, .87, t)), dive = sm(.9, 1, t); along(d, .5, .5, tgt); tgt.lerp(v3.set(-2, 0, 0), 1 - inn); tgt.lerp(irt.fan, dive);
  irt.parts.ab.g.visible = dive < .12; irt.pts.material.opacity = 1 - sm(.1, .6, dive);
  const az = mix(-.42, .1, t), el = mix(mix(.72, .8, inn), .02, dive), far = port ? 860 : 385, dist = mix(mix(far, port ? 230 : 150, inn), 54, dive), a = mix(az, Math.PI / 2, dive);
  pos.set(Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el)).multiplyScalar(dist).add(tgt);
  cam.fov = mix(32, vfov(), dive); cam.aspect = W / H; shift(port ? 0 : .19 * (1 - dive), port ? .15 * (1 - dive) : 0); cam.position.copy(pos); cam.lookAt(tgt); cam.updateProjectionMatrix(); R.render(S3.irt, cam);
}
const yawOf = (s, t) => ((+s.d.yaw) + (+s.d.sweep) * (calm ? .5 : clamp(t))) * Math.PI / 180;
function drawPano(s, t, n, nt, m, al) {
  const A = tex(s.d.src), B = n ? tex(n.d.src) : null, u = pano.u; if (!A && !B) return false;
  const h = (port ? 64 : 88) * Math.PI / 180, ty = clamp(Math.tan(h / 2) / (W / H), .3, 1.15); u.tn.value.set(ty * W / H, ty); u.pt.value = dy;
  u.a.value = A || B; u.b.value = B || A; u.ya.value = yawOf(s, t) + dx; u.yb.value = n ? yawOf(n, nt) + dx : 0; u.m.value = B ? (A ? m : 1) : 0; u.al.value = al; R.render(pano.sc, pano.cam); return true;
}

let cur = scenes[0], curI = 0, dirty = true, last = 0, prevY = -1;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  if (!drag && Math.abs(vx) > .0004) { dx += vx; vx *= .93; dirty = true; }
  const y = scrollY; if (y !== prevY) dirty = true; prevY = y; if (!dirty && cur.k !== 'irt') return; dirty = false;
  const u = clamp(y / unit, 0, end - .001); let i = scenes.findIndex(s => u < s.b); if (i < 0) i = scenes.length - 1; const s = scenes[i], t = (u - s.a) / s.len;
  if (s !== cur) { if (s.k !== 'pano' || cur.k !== 'pano') { dx = dy = vx = 0; } cur = s; curI = i; if (R) prune(i); }
  // neighbours fade across the cut; f is how far the next scene has come in
  const toB = s.b - u, fromA = u - s.a, nb = toB < FADE && scenes[i + 1] ? scenes[i + 1] : fromA < FADE && i ? scenes[i - 1] : null, after = nb && toB < FADE;
  const f = nb ? .5 - .5 * (after ? toB : fromA) / FADE : 0; // 0 at the edge of the fade, .5 at the cut
  scenes.forEach((q, n) => {
    if (q.k !== 'photo') return; const close = Math.abs(n - i) < 4; if (close && !q.im.src) { q.im.src = q.d.img; q.im.onload = () => { dirty = true; }; }
    const on = q === s ? 1 : q === nb ? 1 : 0; q.box.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
    const qt = clamp((u - q.a) / q.len), z = calm ? 1 : mix(q.z[0], q.z[1], qt), later = scenes.indexOf(q) > scenes.indexOf(q === s ? nb || s : s);
    q.box.style.zIndex = later ? 2 : 1; q.box.style.opacity = nb && nb.k === 'photo' && s.k === 'photo' ? (later ? (q === s ? 1 - f : f) : 1) : 1;
    if (q.d.pan) { const r = q.im.naturalWidth / q.im.naturalHeight || 2.9, h = port ? Math.min(H, W * 1.5) : H, w = h * r; Object.assign(q.im.style, { height: h + 'px', width: w + 'px', transform: `translateX(${-(w - W) * (calm ? .5 : sm(.02, .98, qt))}px)` }); }
    else Object.assign(q.im.style, { objectPosition: q.f[0] + '% ' + q.f[1] + '%', transformOrigin: q.f[0] + '% ' + q.f[1] + '%', transform: `scale(${z})` });
  });
  const op = (el, k) => { const a = s.k === k, b = nb && nb.k === k, o = a ? (nb && !b ? 1 - f : 1) : b ? f : 0; el.style.visibility = o ? 'visible' : 'hidden'; el.style.opacity = o; return a ? s : b ? nb : null; };
  const ms = op(map, 'map'); if (ms) drawMap(ms, clamp((u - ms.a) / ms.len));
  ph.style.opacity = s.k === 'photo' ? 1 : nb && nb.k === 'photo' ? 1 : 0;
  // canvas
  const is3 = q => q && (q.k === 'sec' || q.k === 'irt' || q.k === 'pano' || q.k === 'dark'), g3 = is3(s), n3 = is3(nb);
  const go3 = g3 ? (nb && !n3 ? 1 - f : 1) : n3 ? f : 0; gl.style.visibility = go3 ? 'visible' : 'hidden'; gl.style.opacity = go3; if (map.style.visibility === 'visible' && !g3 && s.k === 'map' && !n3) map.style.opacity = nb ? 1 - f : 1;
  labels.style.display = s.k === 'sec' ? 'block' : 'none';
  if (R && go3) {
    R.clear(); const main = g3 ? s : nb, other = g3 && n3 ? nb : null, T01 = q => (u - q.a) / q.len, solid = q => { if (q.k === 'sec') drawSEC(clamp(T01(q))); else if (q.k === 'irt') drawIRT(clamp(T01(q)), dt); };
    if (main.k === 'pano' && other && other.k === 'pano') drawPano(main, T01(main), other, T01(other), f, 1);
    else { const first = other && main.k === 'pano' ? other : main, sec2 = first === main ? other : main, wt = !other ? 0 : sec2 === s ? 1 - f : f; if (first.k === 'pano') drawPano(first, T01(first), null, 0, 0, 1); else solid(first); if (sec2 && sec2.k === 'pano') drawPano(sec2, T01(sec2), null, 0, 0, wt); }
    scenes.slice(i, i + 4).forEach(q => { if (q.k === 'pano') tex(q.d.src); });
  }
  // words
  scenes.forEach(q => q.tx.forEach(({ e, r }) => { let o = 0; if (q === s) { const g = Math.min(.14, .16 / q.len * 1.4); o = sm(r[0], r[0] + g, t) * (1 - sm(r[1] - g, r[1], t)); if (r[0] < 0) o = 1 - sm(r[1] - .2, r[1], t); if (calm) o = o > .5 ? 1 : 0; }
    e.style.visibility = o > .01 ? 'visible' : 'hidden'; if (o <= .01) return; e.style.opacity = o; const mid = e.matches('.side,.wide') && !(port && e.matches('.side')); e.style.transform = `translateY(${mid ? '-50%' : '0'}) translateY(${(1 - o) * 16}px)`; $$('a,button,.sn', e).forEach(x => x.style.pointerEvents = o > .5 ? 'auto' : 'none'); }));
  scrim.className = s.el.dataset.top ? 'top' : (s.k === 'sec' || s.k === 'irt') && !port ? 'side' : ''; scrim.style.opacity = s.k === 'dark' ? 0 : (s.k === 'sec' || s.k === 'irt') ? 1 - sm(.95, 1, t) : 1;
  hint.classList.toggle('on', s.k === 'pano' && !dragged && t > .2 && t < .85);
  $('#progress').style.transform = `scaleX(${u / end})`;
  chapters.forEach(c => { const p = clamp((u - c.a) / (c.b - c.a)), on = u >= c.a && u < c.b; c.el.style.setProperty('--p', p); if (on && c.el.getAttribute('aria-current') !== 'true') { } c.el.setAttribute('aria-current', on); });
}
/* sidenotes: a small number that opens a short aside in place, as on the rest of the site */
$$('.sn').forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'snb'; b.textContent = i + 1; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', 'Sidenote ' + (i + 1)); n.id = 'sn' + (i + 1); b.setAttribute('aria-controls', n.id); n.hidden = true; n.before(b); b.onclick = () => { n.hidden = !n.hidden; b.setAttribute('aria-expanded', String(!n.hidden)); }; });
/* the site menu on small screens */
{ const tog = $('#bar-tog'), set = v => { top_.classList.toggle('open', v); tog.setAttribute('aria-expanded', String(v)); };
  tog.onclick = () => set(!top_.classList.contains('open')); $('#bar-menu').addEventListener('click', e => { if (e.target.closest('a,button')) set(false); });
  addEventListener('pointerdown', e => { if (!top_.contains(e.target)) set(false); }); addEventListener('keydown', e => { if (e.key === 'Escape' && top_.classList.contains('open')) { set(false); tog.focus(); } }); }
$('.skip').onclick = e => { e.preventDefault(); go(scenes[scenes.length - 1].a + .5); $('#after .btn').focus({ preventScroll: true }); };
/* Tab moves through the words: bring the scene that holds the focused link or button into place */
addEventListener('focusin', e => { const el = e.target.closest('#story section'); if (!el || !e.target.matches(':focus-visible')) return; const s = scenes.find(q => q.el === el); if (s && s !== cur) go(s.a + s.len * .5); });
let w0 = 0;
function size() {
  if (innerWidth === w0 && port) return; // ignore the phone's address bar sliding away
  const keep = scrollY / unit; w0 = innerWidth; W = innerWidth; const box = document.createElement('div'); box.style.cssText = 'position:fixed;height:100lvh;width:0'; document.body.append(box); H = box.offsetHeight || innerHeight; box.remove();
  port = W / H < .9; unit = H; document.body.style.height = (end + 1) * unit + 'px'; if (R) R.setSize(W, H, false); if (keep) scrollTo(0, keep * unit); dirty = true;
}
document.body.classList.add('live'); size(); addEventListener('resize', size);
addEventListener('keydown', e => { const k = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key]; if (k && !e.altKey && !e.metaKey) { e.preventDefault(); const u = scrollY / unit; go(clamp(u + k * (cur.len > 3 ? .8 : 1), 0, end)); } else if (cur.k === 'pano' && /Arrow(Left|Right)/.test(e.key)) { dx += e.key === 'ArrowLeft' ? -.2 : .2; dirty = true; } });
window.__story = { scenes, go, get end() { return end; }, at: (n, t) => { const s = scenes[n]; scrollTo(0, (s.a + s.len * t) * unit); } };
requestAnimationFrame(frame);
