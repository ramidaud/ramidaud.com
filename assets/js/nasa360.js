/* NASA 360 map story. One scroll value drives everything:
   a map of northern Ohio (Census boundaries, NASA Glenn's published coordinates), then ten of Rami's 2018 panoramas.
   The page owns the words (.nm-stop, .nm-hop, .nm-beat in the markup); this file only places them in time.
   Needs assets/js/pano.js (RDPano). Without JS, WebGL or the map files the markup stays a plain list of stops. */
(function () {
  "use strict";
  var reduce = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  function sm(n) { n = n < 0 ? 0 : n > 1 ? 1 : n; return n * n * (3 - 2 * n); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function arr(l) { return Array.prototype.slice.call(l); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  function init(run) {
    if (!run || run.getAttribute("data-nm") === "1") return;
    run.setAttribute("data-nm", "1");
    var root = run.getAttribute("data-root") || "";
    var frame = run.querySelector(".nm-frame"), mapBox = run.querySelector(".nm-svg"), ov = run.querySelector(".nm-ov");
    var panoBox = run.querySelector(".nm-pano"), inset = run.querySelector(".nm-inset"), rail = run.querySelector(".nm-rail");
    var stops = arr(run.querySelectorAll(".nm-stop")), hops = arr(run.querySelectorAll(".nm-hop")), beats = arr(run.querySelectorAll(".nm-beat"));
    var nav = document.getElementById("nav");
    var data = null, svgEl = null, W = 1, H = 1, viewer = null, seq = [], end = 0, prev = -1, pending = 0, cur = -1, ready = false, vis = false;
    var els = { cities: [], sites: {}, insetSites: {}, line: null, dim: null, trav: null, lake: null };
    var imgs = [];
    var xvs = arr(run.querySelectorAll(".nm-xv"));

    Promise.all([
      fetch(root + "assets/nasa360/map.json").then(function (r) { return r.json(); }),
      fetch(root + "assets/nasa360/map.svg").then(function (r) { return r.text(); })
    ]).then(function (res) { data = res[0]; start(res[1]); }).catch(function () { /* stays a plain list */ });

    function start(svgText) {
      if (!window.RDPano) return;
      /* map, once for the stage and once for the inset */
      mapBox.innerHTML = svgText; svgEl = mapBox.querySelector("svg");
      svgEl.setAttribute("width", "100%"); svgEl.setAttribute("height", "100%"); svgEl.setAttribute("preserveAspectRatio", "xMidYMid slice");
      var iSvg = inset.querySelector(".nm-svg"); iSvg.innerHTML = svgText;
      var is = iSvg.querySelector("svg"); is.setAttribute("width", "100%"); is.setAttribute("height", "100%"); is.setAttribute("preserveAspectRatio", "xMidYMid slice");
      var a = data.sites.atf.at, l = data.sites.lf.at;
      var ib = { cx: (a[0] + l[0]) / 2, cy: (a[1] + l[1]) / 2 - 30, w: 1700 }; ib.h = ib.w / 1.5;
      is.setAttribute("viewBox", [ib.cx - ib.w / 2, ib.cy - ib.h / 2, ib.w, ib.h].join(" "));
      ["atf", "lf"].forEach(function (k) {
        var d = el("div", "nm-site"); d.innerHTML = "<i></i>";
        var p = data.sites[k].at; d.style.translate = ((p[0] - (ib.cx - ib.w / 2)) / ib.w * 100) + "cqw " + ((p[1] - (ib.cy - ib.h / 2)) / ib.h * 100) + "cqh";
        d.style.left = ((p[0] - (ib.cx - ib.w / 2)) / ib.w * 100) + "%"; d.style.top = ((p[1] - (ib.cy - ib.h / 2)) / ib.h * 100) + "%"; d.style.translate = "none";
        iSvg.appendChild(d); els.insetSites[k] = d;
      });
      iSvg.style.containerType = "size";

      /* labels and dots over the stage map */
      data.cities.forEach(function (c) { var e = el("div", "nm-city", c.n); ov.appendChild(e); els.cities.push({ e: e, at: c.at }); });
      els.lake = el("div", "nm-lake", data.lake.n); ov.appendChild(els.lake);
      var ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"); s.setAttribute("aria-hidden", "true");
      els.line = document.createElementNS(ns, "line"); els.line.setAttribute("class", "nm-line"); s.appendChild(els.line); ov.appendChild(s);
      els.dim = el("div", "nm-dim", "About 50 miles"); ov.appendChild(els.dim);
      ["atf", "lf"].forEach(function (k) {
        var d = el("div", "nm-site"); d.innerHTML = "<i></i><b>" + data.sites[k].name + "<small>" + (k === "atf" ? "Sandusky" : "Cleveland") + "</small></b>";
        if (k === "lf") d.classList.add("flip");
        ov.appendChild(d); els.sites[k] = d;
      });
      els.trav = el("div", "nm-trav", "<i></i>"); ov.appendChild(els.trav);

      /* the viewer: scroll steers it, so it takes no pointer or keyboard input */
      viewer = RDPano.mount(panoBox, { label: "NASA Glenn panorama" });
      if (typeof viewer.look !== "function") { viewer.destroy(); return; }
      viewer.canvas.tabIndex = -1; viewer.canvas.removeAttribute("role"); viewer.canvas.setAttribute("aria-hidden", "true");
      viewer.onready = function () { ready = true; prev = -1; schedule(); };

      buildSeq();
      buildRail();
      run.style.setProperty("--end", end);
      run.classList.add("live");
      size();
      addEventListener("scroll", schedule, { passive: true });
      addEventListener("resize", function () { size(); prev = -1; schedule(); });
      if (window.ResizeObserver) new ResizeObserver(function () { size(); prev = -1; schedule(); }).observe(frame);
      run.nmApi = { end: function () { return end; }, seq: seq, seek: seek, sync: function () { prev = -1; sync(); } };
      schedule();
    }

    function buildSeq() {
      var t = 0;
      function add(k, d, x) { var o = { k: k, a: t, b: t + d }; for (var p in x) o[p] = x[p]; seq.push(o); t += d; return o; }
      add("intro", 1.0); add("zoom", 1.0);
      var lastSite = null;
      stops.forEach(function (s, i) {
        var site = s.getAttribute("data-site");
        if (lastSite && site !== lastSite) add("travel", 2.2, { from: lastSite, to: site });
        var xv = s.getAttribute("data-xv"); if (xv) add("xv", 2.8, { id: xv, site: site });
        add("stop", 2.0, { i: i, site: site }); lastSite = site;
      });
      add("outro", 1.3, { from: lastSite });
      var bs = t, w = 1.4;
      beats.forEach(function (b, n) { add("beat", w, { n: n }); });
      end = t;
    }
    function buildRail() {
      stops.forEach(function (s, n) {
        var b = el("button"); b.type = "button"; b.setAttribute("aria-label", "Go to stop " + (n + 1) + ": " + (s.getAttribute("data-short") || ""));
        b.onclick = function () { var g = seq.filter(function (x) { return x.k === "stop" && x.i === n; })[0]; seek((g.a + g.b) / 2, true); };
        rail.appendChild(b);
      });
      var skip = run.querySelector(".nm-skip");
      if (skip) skip.onclick = function () { seek(end - 0.01, true); var h = run.querySelector(".nm-beat:last-child h3"); if (h) { h.tabIndex = -1; setTimeout(function () { try { h.focus({ preventScroll: true }); } catch (e) {} }, 60); } };
    }
    function offset() { var b = nav ? Math.max(0, Math.round(nav.getBoundingClientRect().bottom)) : 0; run.style.setProperty("--offset", b + "px"); return b; }
    function span() { return Math.max(1, run.offsetHeight - frame.offsetHeight); }
    function seek(q, smooth) {
      var top = offset(), y = scrollY + run.getBoundingClientRect().top - top + q / end * span();
      scrollTo({ top: y, behavior: (smooth && !reduce) ? "smooth" : "auto" });
    }
    function size() { W = frame.clientWidth || 1; H = frame.clientHeight || 1; }

    /* Camera: rectangles in map units. The aspect decides how much map a phone or a desktop gets. */
    function view(name) {
      var asp = W / H, port = asp < 0.9, s = data.sites, a = s.atf.at, l = s.lf.at, v;
      if (name === "wide") v = port ? { cx: (a[0] + l[0]) / 2, cy: a[1] - 330, w: 1850 } : { cx: (a[0] + l[0]) / 2 - 420, cy: (a[1] + l[1]) / 2 - 20, w: 2500 };
      else if (name === "atf") v = { cx: a[0], cy: a[1] - 70, w: port ? 560 : 900 };
      else v = { cx: l[0], cy: l[1] - 70, w: port ? 560 : 900 };
      v.h = v.w / asp; return v;
    }
    function mix(v1, v2, t, bump) {
      var w = lerp(v1.w, v2.w, t) + (bump || 0) * Math.sin(Math.PI * t);
      return { cx: lerp(v1.cx, v2.cx, t), cy: lerp(v1.cy, v2.cy, t), w: w, h: w / (W / H) };
    }
    function place(e, v, x, y) { e.style.translate = ((x - (v.cx - v.w / 2)) / v.w * W) + "px " + ((y - (v.cy - v.h / 2)) / v.h * H) + "px"; }
    function scr(v, p) { return [(p[0] - (v.cx - v.w / 2)) / v.w * W, (p[1] - (v.cy - v.h / 2)) / v.h * H]; }

    function seg(q) { for (var i = 0; i < seq.length; i++) if (q < seq[i].b) return seq[i]; return seq[seq.length - 1]; }
    function nextStop(s) { for (var i = seq.indexOf(s) + 1; i < seq.length; i++) if (seq[i].k === "stop") return seq[i]; return null; }
    function groupEdge(s) { var i = seq.indexOf(s); return { first: !seq[i - 1] || seq[i - 1].k !== "stop", last: !seq[i + 1] || seq[i + 1].k !== "stop" }; }
    function bin(o) { return reduce ? (o > .5 ? 1 : 0) : o; }

    function sync() {
      pending = 0; if (!run.isConnected || !run.classList.contains("live")) return;
      var top = offset(), r = run.getBoundingClientRect(), show = r.bottom > 0 && r.top < innerHeight;
      var v = clamp((top - r.top) / span(), 0, 1);
      if (v === prev && show === vis) return; prev = v; vis = show;
      var q = v * end, s = seg(q), t = (q - s.a) / (s.b - s.a), t0 = clamp(t, 0, 1);
      var wide = view("wide"), atf = view("atf"), lf = view("lf"), cam = wide, dark = 0, po = 0, io = 0, activeSite = null;
      var dimP = 0, dimOn = 0, trav = 0, title = 1 - sm((q - .25) / .55);

      if (s.k === "intro") cam = wide;
      else if (s.k === "zoom") cam = mix(wide, atf, reduce ? (t0 > .5 ? 1 : 0) : sm(t0));
      else if (s.k === "stop") {
        cam = s.site === "atf" ? atf : lf; var g = groupEdge(s);
        dark = g.first ? sm(t0 / .18) : 1; if (g.last) dark = Math.min(dark, 1 - sm((t0 - .82) / .18));
        po = sm(t0 / .12) * (1 - sm((t0 - .88) / .12)); io = dark; activeSite = s.site;
      } else if (s.k === "xv") {
        cam = s.site === "atf" ? atf : lf; activeSite = null;
      } else if (s.k === "travel") {
        var from = s.from === "atf" ? atf : lf, to = s.to === "atf" ? atf : lf, e = reduce ? (t0 > .5 ? 1 : 0) : sm(t0);
        cam = mix(from, to, e, wide.w - lerp(from.w, to.w, .5) + 200);
        dimP = e; dimOn = sm((t0 - .25) / .2); trav = Math.sin(Math.PI * clamp(t0, 0, 1)) > .02 ? 1 : 0;
      } else if (s.k === "outro") {
        var e2 = reduce ? (t0 > .5 ? 1 : 0) : sm(t0); cam = mix(s.from === "atf" ? atf : lf, wide, e2); dimP = 1; dimOn = sm(t0 / .6);
      } else { cam = wide; dimP = 1; dimOn = 1; }

      /* map */
      svgEl.setAttribute("viewBox", [cam.cx - cam.w / 2, cam.cy - cam.h / 2, cam.w, cam.h].join(" "));
      els.cities.forEach(function (c) { place(c.e, cam, c.at[0], c.at[1]); });
      place(els.lake, cam, data.lake.at[0], data.lake.at[1]);
      var pa = data.sites.atf.at, pl = data.sites.lf.at;
      place(els.sites.atf, cam, pa[0], pa[1]); place(els.sites.lf, cam, pl[0], pl[1]);
      var sa = scr(cam, pa), sl = scr(cam, pl), tx = lerp(sa[0], sl[0], dimP), ty = lerp(sa[1], sl[1], dimP);
      els.line.setAttribute("x1", sa[0]); els.line.setAttribute("y1", sa[1]); els.line.setAttribute("x2", tx); els.line.setAttribute("y2", ty);
      els.line.style.opacity = s.k === "travel" || s.k === "outro" || s.k === "beat" ? 1 : 0;
      els.dim.style.opacity = dimOn; els.dim.style.translate = ((sa[0] + tx) / 2) + "px " + ((sa[1] + ty) / 2 - 22) + "px";
      els.trav.style.opacity = trav; els.trav.style.translate = tx + "px " + ty + "px";
      var showCity = cam.w > 1000; els.cities.forEach(function (c) { c.e.style.opacity = showCity ? 1 : 0; }); els.lake.style.opacity = (cam.w > 1000 && W / H > .9) ? 1 : 0;

      /* layers */
      run.style.setProperty("--do", dark.toFixed(3));
      run.style.setProperty("--io", io.toFixed(3));
      run.style.setProperty("--to", reduce ? (title > .5 ? 1 : 0) : title.toFixed(3));
      ["atf", "lf"].forEach(function (k) { els.insetSites[k].classList.toggle("on", activeSite === k); });
      var cap = inset.querySelector("figcaption"); if (cap && activeSite) cap.textContent = activeSite === "atf" ? "Sandusky" : "Cleveland";
      rail.querySelectorAll("button").forEach(function (b, n) { b.setAttribute("aria-current", s.k === "stop" && s.i === n ? "true" : "false"); });

      /* panorama: load the one we are in, or the one coming next while the map is showing */
      var want = -1;
      if (s.k === "stop") want = s.i; else if ((s.k === "zoom" && t0 > .35) || (s.k === "travel" && t0 > .5) || (s.k === "xv" && t0 > .55)) { var ns = nextStop(s); if (ns) want = ns.i; }
      preload(s);
      if (want >= 0 && want !== cur) { cur = want; ready = false; var d = stops[cur]; viewer.load(root + d.getAttribute("data-src"), +d.getAttribute("data-yaw") || 0, +d.getAttribute("data-pitch") || 0); }
      if (s.k === "stop") {
        var d2 = stops[s.i], y0 = +d2.getAttribute("data-yaw") || 0, sw = +d2.getAttribute("data-sweep") || 0, p = reduce ? .5 : clamp((t0 - .05) / .9, 0, 1);
        var hf = (W / H < .9 ? 62 : 85) * Math.PI / 180, fov = clamp(2 * Math.atan(Math.tan(hf / 2) / (W / H)), .75, 1.9);
        viewer.look(y0 + sw * p, +d2.getAttribute("data-pitch") || 0, fov);
      }
      run.style.setProperty("--po", ready ? bin(po).toFixed(3) : "0");

      /* text */
      stops.forEach(function (st, n) {
        var o = 0; if (s.k === "stop" && s.i === n) o = bin(sm((t0 - .08) / .14) * (1 - sm((t0 - .84) / .12)));
        st.style.setProperty("--o", o.toFixed(3)); st.style.setProperty("--v", o > .02 ? "visible" : "hidden");
      });
      xvs.forEach(function (x) {
        var on = s.k === "xv" && s.id === x.getAttribute("data-id"), o = 0, e = 1;
        if (on) { o = bin(sm(t0 / .14) * (1 - sm((t0 - .9) / .1))); e = reduce ? 1 : sm((t0 - .12) / .5); }
        x.style.setProperty("--o", o.toFixed(3)); x.style.setProperty("--v", o > .02 ? "visible" : "hidden"); x.style.setProperty("--e", e.toFixed(3));
        x.style.pointerEvents = o > .5 ? "auto" : "none";
      });
      hops.forEach(function (h) { var o = s.k === "travel" ? bin(sm((t0 - .2) / .2) * (1 - sm((t0 - .8) / .15))) : 0; h.style.setProperty("--o", o.toFixed(3)); h.style.setProperty("--v", o > .02 ? "visible" : "hidden"); });
      beats.forEach(function (b, n) {
        var sg = seq.filter(function (x) { return x.k === "beat" && x.n === n; })[0], o = 0;
        if (s.k === "beat" || s.k === "outro" || q >= sg.a - .5) { var a = sg.a, w2 = sg.b - sg.a; o = bin(sm((q - a) / .3) * (n === beats.length - 1 ? 1 : 1 - sm((q - a - w2 + .3) / .3))); if (q > sg.b && n < beats.length - 1) o = 0; }
        b.style.setProperty("--o", o.toFixed(3)); b.style.setProperty("--v", o > .02 ? "visible" : "hidden"); b.classList.toggle("on", o > .5);
      });
    }
    function preload(s) {
      var n = s.k === "stop" ? s.i + 1 : (s.k === "zoom" || s.k === "intro") ? 0 : -1;
      if (n < 0 || n >= stops.length || (s.k === "intro" && prev < .005 * end)) return;
      var u = root + stops[n].getAttribute("data-src"); if (imgs.indexOf(u) >= 0) return; imgs.push(u); var im = new Image(); im.decoding = "async"; im.src = u;
    }
    function schedule() { if (!pending) pending = requestAnimationFrame(sync); }
  }

  function scan(r) { arr((r || document).querySelectorAll(".nm-run")).forEach(init); }
  window.RDNasa = { init: init, scan: scan };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { scan(); }); else scan();
})();
