/* Midlife Survivors in 3D: the hero loop, the classic/3D compare, the cast viewer and the room rail.
   The viewer uses the game's own shading (lib/cast-surface.js, lib/cast-motion.js) on slimmed copies of its models.
   Nothing 3D loads until someone presses the button. */
(function () {
  "use strict";
  var BASE = (document.currentScript || document.querySelector('script[src*="ms3d.js"]')).src.replace(/js\/ms3d\.js.*$/, "ms/3d/");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ---------- loops: play in view, pause out of view, always a visible button ---------- */
  function loop(v, btn, ready) {
    var want = !reduce, seen = false;
    v.muted = true; btn.hidden = false;
    function label() { btn.textContent = want ? "Pause" : "Play"; }
    function sync() {
      if (want && seen) { if (ready) ready(); var p = v.play(); if (p) p.catch(function () { want = false; label(); }); }
      else v.pause();
    }
    btn.addEventListener("click", function () { want = !want; seen = true; label(); sync(); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; sync(); }, { threshold: .25 }).observe(v);
    label();
  }
  var bg = $("#heroBg");
  if (bg) {
    var hv = document.createElement("video");
    hv.loop = hv.playsInline = hv.muted = true; hv.setAttribute("playsinline", ""); hv.setAttribute("aria-hidden", "true"); hv.tabIndex = -1; hv.preload = "none";
    hv.addEventListener("playing", function () { hv.classList.add("on"); });
    bg.appendChild(hv);
    loop(hv, $("#heroLoop"), function () { if (!hv.src) hv.src = BASE + (matchMedia("(max-width: 760px)").matches ? "hero-tall.mp4" : "hero-wide.mp4"); });
  }
  $$(".loopbtn[data-for]").forEach(function (b) { loop(document.getElementById(b.getAttribute("data-for")), b); });

  /* ---------- classic / 3D ---------- */
  var vs = $("#vs");
  if (vs) {
    var rg = $("input", vs); rg.hidden = false;
    var set = function () { vs.style.setProperty("--at", rg.value + "%"); rg.setAttribute("aria-valuetext", rg.value + "% classic"); };
    rg.addEventListener("input", set); set();
  }

  /* ---------- room rail ---------- */
  var rail = $("#roomRail");
  if (rail) {
    var ul = $("ul", rail), items = $$("li", ul), out = $(".rb span", rail);
    $(".rb", rail).hidden = false;
    var at = function () { var i = 0, best = 1e9, x0 = items[0].offsetLeft; if (ul.scrollLeft + ul.clientWidth >= ul.scrollWidth - 4) return items.length - 1; items.forEach(function (l, k) { var d = Math.abs(l.offsetLeft - x0 - ul.scrollLeft); if (d < best) { best = d; i = k; } }); return i; };
    var go = function (d) { var i = Math.max(0, Math.min(items.length - 1, at() + d)); ul.scrollTo({ left: items[i].offsetLeft - items[0].offsetLeft, behavior: reduce ? "auto" : "smooth" }); };
    ul.addEventListener("scroll", function () { var s = (at() + 1) + " of " + items.length; if (out.textContent !== s) out.textContent = s; }, { passive: true });
    ul.addEventListener("keydown", function (e) { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); go(e.key === "ArrowRight" ? 1 : -1); } });
    $$(".rb button", rail).forEach(function (b) { b.addEventListener("click", function () { go(+b.getAttribute("data-d")); }); });
  }

  /* ---------- the cast ---------- */
  var cast = $("#cast3d");
  if (!cast) return;
  var arts = $$(".who3d", cast), tabs = $$('#castChips [role="tab"]'), ctl = $("#castCtl"), goB = $("#castGo"), movesEl = $("#castMoves"), hint = $("#castHint"), cur = 0, live = false;
  var MOVES = {
    hero: [["Idle", "Stand"], ["Walking", "Walk"], ["Sprint", "Run"], ["Idle-Sip", "Sip"], ["Level-up-Pump", "Celebrate"], ["Show-Shuffle", "Dad shuffle"]],
    performanceReview: [["Idle", "Stand"], ["Windup", "Wind up"], ["Charge", "Charge"], ["Wall bonk", "Hit a wall"]],
    newBoss: [["Idle", "Stand"], ["Running", "Run"], ["Sugar crash", "Sugar crash"]],
    holidayParty: [["Idle", "Stand"], ["Conga", "Conga"], ["Mistletoe", "Mistletoe"]],
    theReorg: [["Idle", "Stand"], ["Walking", "Walk"], ["Restructure", "Restructure"]],
    allHands: [["Idle", "Stand"], ["Walking", "Walk"], ["Bar chart", "Bar chart"], ["Q and A", "Q and A"]],
    goldWatch: [["Idle", "Stand"], ["Sweep", "Sweep"], ["Alarm", "Alarm"], ["Clock out", "Clock out"]]
  };
  function nick(i) { return $("span", tabs[i]).textContent; }
  function show(i, focus) {
    cur = i;
    arts.forEach(function (a, k) { a.hidden = k !== i; });
    tabs.forEach(function (t, k) { t.setAttribute("aria-selected", String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    if (focus) tabs[i].focus();
    ctl.hidden = false;
    if (live) start(); else { goB.textContent = "Turn " + (i < 4 ? nick(i) : arts[i].querySelector("h3").textContent.replace(/ \(.*/, "").replace(/^The /, "the ").replace(/^Your /, "your ")) + " around"; }
  }
  cast.classList.add("ready"); $("#castChips").hidden = false;
  arts.forEach(function (a, i) { a.setAttribute("role", "tabpanel"); a.setAttribute("aria-labelledby", tabs[i].id); });
  /* On phones the controls sit right under the picture */
  function place() { var a = arts[cur]; if (matchMedia("(max-width: 760px)").matches) a.insertBefore(ctl, $(".txt", a)); else $(".stage3d", cast).appendChild(ctl); }
  var show0 = show; show = function (i, f) { show0(i, f); place(); };
  addEventListener("resize", place);
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { show(i); });
    t.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (e.key === "Home") { e.preventDefault(); show(0, true); } else if (e.key === "End") { e.preventDefault(); show(tabs.length - 1, true); }
      else if (d) { e.preventDefault(); show((cur + d + tabs.length) % tabs.length, true); }
    });
  });
  show(0);

  /* ---------- live 3D, on request ---------- */
  var G = null, kit = null, cache = {}, token = 0;
  function script(src) { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  function load3() {
    if (!kit) kit = script(BASE + "lib/three-r128.min.js").then(function () {
      window.OFFICE = window.OFFICE || { body: { hero: 1.75 } };
      return Promise.all(["GLTFLoader", "cast-surface", "cast-motion"].map(function (f) { return script(BASE + "lib/" + f + ".js"); }));
    }).then(stage).catch(function (e) { kit = null; throw e; });
    return kit;
  }
  function stage() {
    var T = window.THREE, r = new T.WebGLRenderer({ alpha: true, antialias: true });
    r.outputEncoding = T.sRGBEncoding;
    var sc = new T.Scene(), turn = new T.Group(), cam = new T.PerspectiveCamera(18, .8, .1, 60);
    sc.add(turn, new T.AmbientLight(0xffffff, .16), new T.HemisphereLight(0xf5e6cc, 0x4a6a90, .42));
    var sun = new T.DirectionalLight(0xffebcc, 1.05); sun.position.set(-3, 5, 5); sc.add(sun);
    var rim = new T.DirectionalLight(0xa0dfff, .75); rim.position.set(4, 3, -5); sc.add(rim);
    var ramp = new T.DataTexture(new Uint8Array([48, 156, 255]), 3, 1, T.LuminanceFormat); ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;
    G = { T: T, r: r, sc: sc, turn: turn, cam: cam, ramp: ramp, loader: new T.GLTFLoader(), yaw: .3, vel: 0, on: false, last: 0, seen: true };
    var c = r.domElement; c.tabIndex = 0; c.setAttribute("role", "img");
    var px = null;
    c.addEventListener("pointerdown", function (e) { px = e.clientX; G.touched = true; c.setPointerCapture(e.pointerId); });
    c.addEventListener("pointermove", function (e) { if (px == null) return; var d = (e.clientX - px) * .012; px = e.clientX; G.yaw += d; G.vel = d; wake(); });
    ["pointerup", "pointercancel"].forEach(function (n) { c.addEventListener(n, function () { px = null; }); });
    c.addEventListener("keydown", function (e) { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return; e.preventDefault(); G.touched = true; G.yaw += e.key === "ArrowRight" ? .26 : -.26; wake(); });
    c.addEventListener("webglcontextlost", function (e) { e.preventDefault(); if (G && G.r === r) stop("The 3D view stopped. The picture is back."); });
    new IntersectionObserver(function (e) { G.seen = e[e.length - 1].isIntersecting; wake(); }).observe(cast);
    document.addEventListener("visibilitychange", wake);
  }
  function get(k, kind) {
    if (cache[k]) return cache[k];
    var m = function (n) { return G.loader.loadAsync(BASE + "models/" + n + ".glb"); };
    cache[k] = (kind === "hero" ? Promise.all([m(k), m(k + "-drink").catch(function () { return null; })]).then(function (a) {
      var h = window.createStudioHero(a[0], a[1], k); h.root.traverse(function (o) { o.castShadow = false; });
      var mx = h.actions.Idle.getMixer();
      return { root: h.root, play: function (n) { h.play(n); }, tick: function (d) { mx.update(d); } };
    }) : m("boss-" + k).then(function (g) { return boss(g, k); })).catch(function (e) { delete cache[k]; throw e; });
    return cache[k];
  }
  /* The game's boss look: three toon steps and an ink outline, or soft clay for the people. */
  function boss(g, k) {
    var T = G.T, root = g.scene, ms = [], acts = {}, now;
    root.traverse(function (o) { if (o.isMesh) ms.push(o); });
    ms.forEach(function (m) {
      var o = m.material, opt = { color: o.color, map: o.map, vertexColors: o.vertexColors, skinning: !!m.isSkinnedMesh, morphTargets: !!m.morphTargetInfluences, side: T.DoubleSide };
      m.frustumCulled = false;
      if (k !== "performanceReview" && k !== "goldWatch") { opt.roughness = .82; m.material = new T.MeshStandardMaterial(opt); if (k === "newBoss") { m.material.emissiveMap = o.map; m.material.emissive = new T.Color(.1, .1, .1); } return; }
      opt.gradientMap = G.ramp; m.material = new T.MeshToonMaterial(opt);
      var ink = new T.MeshBasicMaterial({ color: 0x171c35, side: T.BackSide, skinning: opt.skinning, morphTargets: opt.morphTargets });
      ink.onBeforeCompile = function (s) { s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed += normal * .006;"); };
      var l = opt.skinning ? new T.SkinnedMesh(m.geometry, ink) : new T.Mesh(m.geometry, ink);
      if (opt.skinning) l.bind(m.skeleton, m.bindMatrix); if (opt.morphTargets) l.morphTargetInfluences = m.morphTargetInfluences;
      l.frustumCulled = false; m.add(l);
    });
    root.updateMatrixWorld(true);
    var b = new T.Box3().setFromObject(root), H = { performanceReview: 1.8, newBoss: 1.75, holidayParty: 1.7, theReorg: 1.75, allHands: 1.8, goldWatch: 1.55 }[k];
    root.scale.setScalar(H / (b.max.y - Math.max(0, b.min.y)));
    var mx = new T.AnimationMixer(root); g.animations.forEach(function (c) { acts[c.name] = mx.clipAction(c); });
    return { root: root, tick: function (d) { mx.update(d); }, play: function (n) { var a = acts[n]; if (!a || a === now) return; a.reset().fadeIn(now ? .18 : 0).play(); if (now) now.fadeOut(.18); now = a; } };
  }
  function moves(kind, k) {
    var list = MOVES[kind === "hero" ? "hero" : k]; movesEl.innerHTML = ""; movesEl.hidden = false;
    list.forEach(function (m, i) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = m[1]; b.setAttribute("aria-pressed", String(i === 0));
      b.addEventListener("click", function () { $$("button", movesEl).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); G.who.play(m[0]); G.move = m[0]; wake(); });
      movesEl.appendChild(b);
    });
  }
  function start() {
    var a = arts[cur], k = a.getAttribute("data-model"), kind = a.getAttribute("data-kind"), my = ++token;
    movesEl.hidden = true; goB.hidden = live; goB.disabled = true; goB.textContent = "Loading the model"; hint.textContent = live ? "Loading the model." : "";
    return load3().then(function () { return get(k, kind); }).then(function (w) {
      if (my !== token) return;
      live = true; while (G.turn.children.length) G.turn.remove(G.turn.children[0]);
      G.turn.add(w.root); G.who = w; G.yaw = .3; G.vel = 0; G.touched = false; w.play("Idle"); w.tick(0);
      var c = G.r.domElement; $$(".pic.live", cast).forEach(function (p) { p.classList.remove("live"); });
      var pic = $(".pic", a); c.setAttribute("aria-label", $("h3", a).textContent + " in 3D. Use the left and right arrow keys to turn."); pic.appendChild(c); pic.classList.add("live");
      size(); moves(kind, k); goB.hidden = true; goB.disabled = false; hint.textContent = matchMedia("(pointer: coarse)").matches ? "Drag sideways to turn." : "Drag to turn, or use the arrow keys."; wake();
    }).catch(function () { if (my === token) stop("The 3D model couldn’t load. The picture still works."); });
  }
  function stop(msg) {
    live = false; token++; var g = G; G = null; if (g) { $$(".pic.live", cast).forEach(function (p) { p.classList.remove("live"); }); if (g.r.domElement.parentNode) g.r.domElement.remove(); g.r.dispose(); if (g.r.forceContextLoss) g.r.forceContextLoss(); }
    kit = null; cache = {}; movesEl.hidden = true; goB.hidden = false; goB.disabled = false; goB.textContent = "Try again"; hint.textContent = msg;
  }
  function size() {
    var p = G.r.domElement.parentNode; if (!p) return; var w = p.clientWidth, h = p.clientHeight; if (!w || !h) return;
    G.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); G.r.setSize(w, h, false);
    var A = w / h, f = 18; if (A < .8) f = 2 * Math.atan(Math.tan(9 * Math.PI / 180) * .8 / A) * 180 / Math.PI;
    G.cam.aspect = A; G.cam.fov = f; G.cam.position.set(0, 1.36, 6.9); G.cam.lookAt(0, .94, 0); G.cam.updateProjectionMatrix();
  }
  addEventListener("resize", function () { if (G && live) { size(); wake(); } });
  function wake() { if (G && live && !G.on && G.seen && !document.hidden) { G.on = true; G.last = 0; requestAnimationFrame(tick); } }
  function tick(t) {
    if (!G || !live || !G.seen || document.hidden || !document.contains(cast)) { if (G) G.on = false; return; }
    var d = G.last ? Math.min(.05, (t - G.last) / 1000) : 0; G.last = t;
    var still = reduce && (!G.move || G.move === "Idle");
    if (!still) G.who.tick(d);
    if (!G.touched && !reduce) G.yaw += d * .45; else { G.yaw += G.vel; G.vel *= .92; if (Math.abs(G.vel) < .0004) G.vel = 0; }
    G.turn.rotation.y = G.yaw; G.r.render(G.sc, G.cam);
    if (still && !G.vel) { G.on = false; return; }
    requestAnimationFrame(tick);
  }
  goB.addEventListener("click", function () { start(); });
  window.MS3D = { state: function () { return { live: live, on: !!(G && G.on), who: arts[cur].getAttribute("data-model") }; } };
})();
