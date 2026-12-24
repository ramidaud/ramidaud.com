/* The two buildings, in feet.
   SEC: NASA/TM-2013-217816 Figure 4 (section, with scale bar). IRT: NASA/TM-2001-210686 Figure 4 (plan, with scale bar). */
import * as T from '../../assets/splat/vendor/three/three.module.js';
const D = Math.PI / 180;
const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .85, metalness: 0, side: T.DoubleSide, ...o });

function quads(list, mat) { // list of [a,b,c,d] points
  const p = [], ix = [];
  list.forEach(q => { const n = p.length / 3; q.forEach(v => p.push(v[0], v[1], v[2])); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  return new T.Mesh(g, mat);
}
const at = (r, y, a) => [r * Math.cos(a * D), y, r * Math.sin(a * D)];

/* A domed shell between two radii, from angle a0 to a1, with 50 by 50 ft door openings at 180 and 360 degrees */
function shell(ri, ro, spring, a0, a1, skin, cut) {
  const g = new T.Group(), prof = r => { const l = [[r, 0], [r, 50], [r, spring]]; for (let i = 1; i <= 26; i++) l.push([r * Math.cos(i / 26 * 90 * D), spring + r * Math.sin(i / 26 * 90 * D)]); return l; };
  const half = r => Math.asin(25 / r) / D, h = half(ro), as = new Set([a0, a1]);
  for (let a = Math.ceil(a0 / 3) * 3; a < a1; a += 3) as.add(a);
  const doors = [180, 360].filter(d => d > a0 && d < a1);
  doors.forEach(d => { as.add(d - h); as.add(d + h); });
  const A = [...as].sort((x, y) => x - y);
  [ri, ro].forEach(r => {
    const P = prof(r), pos = [], ix = [];
    A.forEach(a => P.forEach(([x, y]) => pos.push(...at(x, y, a))));
    for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < P.length - 1; j++) {
      const m = (A[i] + A[i + 1]) / 2; if (j === 0 && doors.some(d => Math.abs(m - d) < h)) continue;
      const n = P.length, k = i * n + j; ix.push(k, k + 1, k + n, k + 1, k + n + 1, k + n);
    }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setIndex(ix); G.computeVertexNormals(); g.add(new T.Mesh(G, skin));
  });
  const pi = prof(ri), po = prof(ro), caps = [];
  [a0, a1].forEach(a => { for (let j = 0; j < pi.length - 1; j++) caps.push([at(pi[j][0], pi[j][1], a), at(po[j][0], po[j][1], a), at(po[j + 1][0], po[j + 1][1], a), at(pi[j + 1][0], pi[j + 1][1], a)]); });
  doors.forEach(d => {
    [d - h, d + h].forEach(a => caps.push([at(ri, 0, a), at(ro, 0, a), at(ro, 50, a), at(ri, 50, a)]));
    A.forEach((a, i) => { const b = A[i + 1]; if (b && Math.abs((a + b) / 2 - d) < h) caps.push([at(ri, 50, a), at(ro, 50, a), at(ro, 50, b), at(ri, 50, b)]); });
  });
  g.add(quads(caps, cut)); return g;
}
function person(c = 0xff5b3a) { const g = new T.Group(), m = std(c, { roughness: .6 }); const b = new T.Mesh(new T.CapsuleGeometry(.85, 3.1, 4, 12), m); b.position.y = 2.4; const h = new T.Mesh(new T.SphereGeometry(.55, 16, 12), m); h.position.y = 5.45; g.add(b, h); return g; }

export function buildSEC() {
  const root = new T.Group(), conc = std(0xb9b3a4), cut = std(0xece6d6), alu = std(0xb8c4cc, { metalness: .55, roughness: .38 }), aluCut = std(0xf4f7f9, { roughness: .5 });
  const L = shell(65.4, 71.6, 70, 148, 270, conc, cut), R = shell(65.4, 71.6, 70, 270, 392, conc, cut);
  // the steel liner that runs through the middle of the concrete
  [[L, 148], [R, 392]].forEach(([g, a]) => { const pts = [at(68.5, 0, a), at(68.5, 70, a)]; for (let i = 1; i <= 26; i++) pts.push(at(68.5 * Math.cos(i / 26 * 90 * D), 70 + 68.5 * Math.sin(i / 26 * 90 * D), a)); const n = [-Math.sin(a * D) * .25, 0, Math.cos(a * D) * .25], s = a === 148 ? -1 : 1; g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0] + n[0] * s, p[1], p[2] + n[2] * s))), 90, .35, 6), std(0x33383c))); });
  const chamber = shell(50, 51.6, 72, 142, 398, alu, aluCut);
  const crane = new T.Group(), dk = std(0xd9a62e, { roughness: .55 });
  const beam = new T.Mesh(new T.BoxGeometry(64, 3, 5), dk); beam.position.y = 107; const hub = new T.Mesh(new T.CylinderGeometry(3, 3, 13, 20), std(0x6d7479)); hub.position.y = 114;
  const trol = new T.Mesh(new T.BoxGeometry(6, 3, 6), std(0x44494d)); trol.position.set(-14, 104, 0); const rope = new T.Mesh(new T.CylinderGeometry(.22, .22, 38, 6), std(0xdddddd)); rope.position.set(-14, 84, 0); const hook = new T.Mesh(new T.TorusGeometry(1.6, .45, 8, 18, 4.6), dk); hook.position.set(-14, 64, 0);
  crane.add(beam, hub, trol, rope, hook);
  const shroud = new T.Group(); const sm = std(0x7fb4d6, { transparent: true, opacity: .34, depthWrite: false, roughness: .3 });
  shroud.add(new T.Mesh(new T.CylinderGeometry(20, 20, 40, 64, 1, true), sm)); shroud.children[0].position.y = 20.5;
  [.5, 13.7, 27, 40.5].forEach(y => { const t = new T.Mesh(new T.TorusGeometry(20, .32, 6, 80), std(0xa9d2ec)); t.rotation.x = Math.PI / 2; t.position.y = y; shroud.add(t); });
  const floor = new T.Group(); const fl = new T.Mesh(new T.CylinderGeometry(50, 50, 1.4, 90), std(0x8f999f, { metalness: .4, roughness: .5 })); fl.position.y = -.7; floor.add(fl);
  [-9, -3, 3, 9].forEach(z => { const r = new T.Mesh(new T.BoxGeometry(98, .4, .7), std(0x3a4045)); r.position.set(0, .15, z); floor.add(r); });
  const p1 = person(), p2 = person(0xf2f1ec); p1.position.set(30, 0, 24); p2.position.set(26, 0, 27); floor.add(p1, p2);
  const base = new T.Group(); const sl = new T.Mesh(new T.CylinderGeometry(76, 76, 6.5, 90), conc); sl.position.y = -17.5; const col = new T.Mesh(new T.CylinderGeometry(3, 9, 12, 32), conc); col.position.y = -8.2; base.add(sl, col);
  for (let i = 0; i < 14; i++) { const a = i / 14 * 360 * D, c = new T.Mesh(new T.CylinderGeometry(1, 1.4, 12, 12), std(0x5b6469)); c.position.set(43 * Math.cos(a), -8, 43 * Math.sin(a)); base.add(c); }
  for (let i = 0; i < 10; i++) { const a = (18 + i * 16) * D, c = new T.Mesh(new T.CylinderGeometry(2.4, 2.4, 8, 20), std(0x7fb4d6, { roughness: .4, metalness: .3 })); c.position.set(27 * Math.cos(a), -9, 27 * Math.sin(a)); base.add(c); }
  for (let x = -60; x <= 60; x += 24) for (let z = -48; z <= 48; z += 24) if (x * x + z * z < 4900) { const c = new T.Mesh(new T.CylinderGeometry(2, 2, 15, 12), std(0x8d8779)); c.position.set(x, -28, z); base.add(c); }
  root.add(L, R, chamber, crane, shroud, floor, base);
  return { root, set(e, k = 1) { L.position.set(-100 * k * e, 0, -8 * e); R.position.set(100 * k * e, 0, -8 * e); chamber.position.y = 78 * e; crane.position.y = 118 * e; shroud.position.y = 16 * e; base.position.y = -46 * e; floor.position.y = -8 * e; },
    labels: [[R, [38, 128, 4], 'Concrete enclosure', '6 ft thick, steel liner inside'], [chamber, [38, 104, 8], 'Aluminum chamber', '100 ft across, 122 ft high'], [crane, [32, 107, 0], 'Polar crane', '20-ton trolley'], [shroud, [18, 34, 9], 'Cryoshroud', '40 ft across'], [base, [56, -17, 46], 'Foundation', 'Cryopumps hang under the floor']] };
}

/* IRT: matching points on the outer and inner wall, in drawing pixels, in the order the air travels */
const S = 7.3, wx = p => (p[0] - 885) / S, wz = p => (p[1] - 545) / S, MID = 13;
const ST = [ // outer, inner, height ft
  [[470, 815], [470, 607], 26], [[600, 815], [600, 607], 26], [[655, 788], [655, 638], 17], [[700, 752], [700, 663], 8.5], [[735, 740], [735, 675], 6], [[1010, 740], [1010, 674], 6], [[1340, 752], [1340, 657], 13], [[1505, 758], [1505, 647], 17],
  [[1652, 762], [1530, 645], 18], [[1652, 600], [1527, 590], 18.5], [[1656, 480], [1524, 500], 19.5], [[1660, 323], [1520, 458], 20.5], [[1500, 322], [1500, 460], 21.5], [[1215, 307], [1215, 476], 24.6], [[1055, 298], [1055, 487], 25], [[765, 288], [765, 500], 26],
  [[480, 290], [480, 503], 26], [[110, 292], [460, 503], 26], [[110, 505], [460, 520], 26], [[110, 592], [460, 600], 26], [[110, 815], [460, 607], 26], [[470, 815], [470, 607], 26]];
const P = ST.map(([o, i, h]) => ({ o: [wx(o), wz(o)], i: [wx(i), wz(i)], h }));
const len = [0]; for (let k = 1; k < P.length; k++) { const c = q => [(q.o[0] + q.i[0]) / 2, (q.o[1] + q.i[1]) / 2], a = c(P[k - 1]), b = c(P[k]); len.push(len[k - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); }
export const LOOP = len[len.length - 1];
export function along(d, s, y, out) { // d feet around the loop, s across 0..1, y up 0..1
  d = ((d % LOOP) + LOOP) % LOOP; let k = 1; while (len[k] < d) k++;
  const t = (d - len[k - 1]) / (len[k] - len[k - 1] || 1), a = P[k - 1], b = P[k], l = (u, v) => u + (v - u) * t, h = l(a.h, b.h);
  const ox = l(a.o[0], b.o[0]), oz = l(a.o[1], b.o[1]), ix = l(a.i[0], b.i[0]), iz = l(a.i[1], b.i[1]);
  out.set(ox + (ix - ox) * s, MID - h / 2 + h * y, oz + (iz - oz) * s); out.w = Math.hypot(ox - ix, oz - iz) * h; return out;
}
const near = (x, z, from = 0, to = LOOP) => { const v = new T.Vector3(); let b = 0, m = 1e9; for (let d = from; d < to; d += 1) { along(d, .5, .5, v); const q = Math.hypot(v.x - x, v.z - z); if (q < m) { m = q; b = d; } } return b; };

export function buildIRT(small) {
  const root = new T.Group(), steel = std(0xaab6bd, { metalness: .35, roughness: .5 });
  const strip = (f, mat) => { const q = []; for (let k = 1; k < P.length; k++) { const a = f(P[k - 1]), b = f(P[k]); q.push([a[0], a[1], b[1], b[0]]); } const m = quads(q, mat); m.geometry = m.geometry.toNonIndexed(); m.geometry.computeVertexNormals(); return m; };
  const lo = p => MID - p.h / 2, hi = p => MID + p.h / 2;
  const outer = strip(p => [[p.o[0], lo(p), p.o[1]], [p.o[0], hi(p), p.o[1]]], std(0xc9d6de, { transparent: true, opacity: .2, depthWrite: false }));
  const inner = strip(p => [[p.i[0], lo(p), p.i[1]], [p.i[0], hi(p), p.i[1]]], std(0xc9d6de, { transparent: true, opacity: .3, depthWrite: false }));
  const floor = strip(p => [[p.o[0], lo(p), p.o[1]], [p.i[0], lo(p), p.i[1]]], std(0x0e1214, { roughness: 1, envMapIntensity: .25 }));
  const roof = strip(p => [[p.o[0], hi(p) + .2, p.o[1]], [p.i[0], hi(p) + .2, p.i[1]]], std(0x8c979e, { transparent: true, metalness: .3, roughness: .55 }));
  const edge = (key, y) => new T.Line(new T.BufferGeometry().setFromPoints(P.map(p => new T.Vector3(p[key][0], y(p), p[key][1]))), new T.LineBasicMaterial({ color: 0xdfe7eb, transparent: true, opacity: .75 }));
  root.add(floor, inner, outer, roof, edge('o', hi), edge('i', hi), edge('o', lo), edge('i', lo));
  const X = p => (p - 885) / S, Z = p => (p - 545) / S, parts = {};
  const part = (n, d, ...m) => { const g = new T.Group(); g.add(...m); root.add(g); parts[n] = { g, d, mats: [...new Set(m.map(q => q.material).filter(Boolean))] }; return g; };
  // ten spray bars
  const sb = std(0xe8eef1, { metalness: .3, roughness: .4 }); part('spray', near(X(522), Z(711), 0, 60), ...Array.from({ length: 10 }, (_, i) => { const b = new T.Mesh(new T.CylinderGeometry(.32, .32, 28.4, 10), sb); b.rotation.x = Math.PI / 2; b.position.set(X(522), 2.2 + i * 2.4, Z(711)); return b; }));
  // model on the turntable
  const foil = new T.Shape(); for (let i = 0; i <= 40; i++) { const t = i / 40, x = -2.2 + 5 * t, y = .62 * (1.48 * Math.sqrt(t) - .63 * t - 1.76 * t * t + 1.42 * t ** 3 - .51 * t ** 4); i ? foil.lineTo(x, y) : foil.moveTo(x, y); } for (let i = 40; i >= 0; i--) { const t = i / 40, x = -2.2 + 5 * t, y = -.62 * (1.48 * Math.sqrt(t) - .63 * t - 1.76 * t * t + 1.42 * t ** 3 - .51 * t ** 4); foil.lineTo(x, y); }
  const fm = std(0x3f8fd0, { roughness: .45 }), wing = new T.Mesh(new T.ExtrudeGeometry(foil, { depth: 5.8, bevelEnabled: false }), fm); wing.rotation.x = -Math.PI / 2; wing.position.set(X(893), 10.1, Z(708));
  const ice = new T.Mesh(new T.CylinderGeometry(.55, .55, 5.8, 14), std(0xffffff, { roughness: .3 })); ice.scale.set(1, 1, 1.1); ice.position.set(X(893) - 2.25, 13, Z(708));
  const tt = new T.Mesh(new T.CylinderGeometry(3.9, 3.9, .3, 48), std(0x6b767d)); tt.position.set(X(893), 10.05, Z(708)); part('test', near(X(893), Z(708), 20, 120), wing, ice, tt);
  // turning vanes on the four corner diagonals
  const vanes = (a, b, n, y0, h, th) => Array.from({ length: n }, (_, i) => { const t = (i + .5) / n, m = new T.Mesh(new T.CylinderGeometry(1.7, 1.7, h, 8, 1, true, th, Math.PI / 2), steel); m.position.set(X(a[0] + (b[0] - a[0]) * t), y0, Z(a[1] + (b[1] - a[1]) * t)); return m; });
  part('ab', near(X(1590), Z(545), 60, 260), ...vanes([1652, 762], [1530, 645], 9, MID, 17, Math.PI), ...vanes([1660, 323], [1520, 458], 10, MID, 19.5, Math.PI / 2));
  part('c', 0, ...vanes([110, 292], [460, 503], 16, MID, 25, 0)); part('d', 0, ...vanes([110, 815], [460, 607], 16, MID, 25, -Math.PI / 2));
  // fan: blades, nose, tail fairing, twelve outlet guide vanes
  const fz = Z(393), fg = new T.Group(), rot = new T.Group(), bm = std(0x9a6a3c, { roughness: .5 });
  for (let i = 0; i < 12; i++) { const h = new T.Group(), b = new T.Mesh(new T.BoxGeometry(.5, 7.6, 2.3), bm); b.position.y = 7.6; b.rotation.y = .6; h.add(b); h.rotation.x = i / 12 * Math.PI * 2; rot.add(h); } rot.position.x = X(1145);
  const nose = new T.Mesh(new T.SphereGeometry(4.4, 32, 20), steel); nose.scale.set(1.75, 1, 1); nose.position.x = X(1163); const tail = new T.Mesh(new T.ConeGeometry(5, 43, 40), steel); tail.rotation.z = Math.PI / 2; tail.position.x = X(980);
  fg.add(rot, nose, tail); for (let i = 0; i < 12; i++) { const h = new T.Group(), b = new T.Mesh(new T.BoxGeometry(4.6, 7.4, .3), steel); b.position.y = 8.4; h.add(b); h.rotation.x = (i + .5) / 12 * Math.PI * 2; h.position.x = X(1095); fg.add(h); }
  fg.position.set(0, MID, fz); part('fan', near(X(1145), fz, 200, 420), fg); parts.fan.mats = [bm];
  // two offset heat exchanger units
  const hm = std(0x3f8fd0, { roughness: .5, metalness: .2, transparent: true, opacity: .8 }); part('hx', near(X(285), Z(552), 380, LOOP), ...[[192, 537, 165], [374, 567, 168]].map(([x, z, w]) => { const b = new T.Mesh(new T.BoxGeometry(w / S, 25, 31 / S), hm); b.position.set(X(x), MID, Z(z)); return b; }));
  // the rooms around it, faint
  [[787, 745, 1097, 912], [1100, 780, 1343, 960], [1270, 512, 1524, 640], [777, 588, 1092, 668]].forEach(([a, b, c, d]) => { const g = new T.BoxGeometry((c - a) / S, 13, (d - b) / S), m = new T.LineSegments(new T.EdgesGeometry(g), new T.LineBasicMaterial({ color: 0x55626a })); m.position.set(X((a + c) / 2), 6.5, Z((b + d) / 2)); root.add(m); });
  const pe = person(); pe.position.set(X(1040), 10, Z(860)); pe.position.y = 0; root.add(pe);
  // the air
  const N = small ? 1500 : 2800, d = new Float32Array(N), s = new Float32Array(N), y = new Float32Array(N), pos = new Float32Array(N * 3), col = new Float32Array(N * 3), g = new T.BufferGeometry(), v = new T.Vector3();
  for (let i = 0; i < N; i++) { d[i] = Math.random() * LOOP; s[i] = .05 + Math.random() * .9; y[i] = .06 + Math.random() * .88; }
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
  const cv = document.createElement('canvas'); cv.width = cv.height = 32; const cx = cv.getContext('2d'), gr = cx.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(.4, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 32, 32);
  const pts = new T.Points(g, new T.PointsMaterial({ size: 1.6, map: new T.CanvasTexture(cv), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); pts.frustumCulled = false; root.add(pts);
  const cold = [.12, .5, 1], warm = [1, .36, .06], wet = [1, 1, 1];
  function air(dt) {
    for (let i = 0; i < N; i++) {
      along(d[i], s[i], y[i], v); d[i] = (d[i] + dt * Math.min(5200 / v.w, 95)) % LOOP; pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
      const q = d[i], c = q > parts.fan.d && q < parts.hx.d ? warm : q > parts.spray.d && q < parts.ab.d ? wet : cold; col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
    }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; rot.rotation.x += dt * 5;
  }
  air(0);
  return { root, parts, roof, air, pts, fan: new T.Vector3(X(1150), MID, fz), glow(n) { Object.entries(parts).forEach(([k, p]) => p.mats.forEach(m => { m.emissive.copy(m.color); m.emissiveIntensity += ((k === n ? .45 : 0) - m.emissiveIntensity) * .12; })); } };
}
