/* 360 tours with stops, built on RDPano (assets/js/pano.js, loaded only when a tour starts).
   Inline:  <div data-tour360="tour-sec"></div>  becomes a poster with a start button, then a live tour
            with numbered stops, a note for each stop and a full-screen button.
   Cards:   <div data-tour360-cards></div>  becomes one card per tour; each opens full screen.
   Tours come from assets/motion/360/tours.json; a panorama's optional label and note name its stop. */
(function () {
  var BASE = (document.currentScript && document.currentScript.src || "").replace(/assets\/js\/tour360\.js.*$/, "");
  var toursP = null, panoP = null;
  function tours() { if (!toursP) toursP = fetch(BASE + "assets/motion/360/tours.json").then(function (r) { return r.json(); }); return toursP; }
  function pano() {
    if (window.RDPano) return Promise.resolve(window.RDPano);
    if (!panoP) panoP = new Promise(function (ok, no) { var s = document.createElement("script"); s.src = BASE + "assets/js/pano.js"; s.onload = function () { ok(window.RDPano); }; s.onerror = function (error) { panoP = null; s.remove(); no(error); }; document.head.appendChild(s); });
    return panoP;
  }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  /* The film and place buttons remain in the Tab order. Arrow keys offer a shortcut across each row. */
  document.addEventListener("keydown", function (e) {
    var step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    var button = e.target.closest(".p360-row .p360-chip");
    if (!button) return;
    var buttons = Array.prototype.slice.call(button.closest(".p360-row").querySelectorAll(".p360-chip"));
    var index = buttons.indexOf(button), choice = buttons[(index + step + buttons.length) % buttons.length];
    e.preventDefault();
    choice.click();
    choice.focus({ preventScroll: true });
    revealChoice(choice);
  });
  function revealChoice(button) {
    var panel = button.closest("#wp-motion"), tabs = panel && panel.querySelector(".gtop");
    var top = tabs ? tabs.getBoundingClientRect().bottom : 0;
    var r = button.getBoundingClientRect(), row = button.closest(".p360-row");
    if (r.top < top || r.bottom > innerHeight) button.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    var bounds = row.getBoundingClientRect();
    r = button.getBoundingClientRect();
    if (r.left < bounds.left - 1 || r.right > bounds.right + 1) {
      row.scrollTo({ left: row.scrollLeft + r.left - bounds.left, behavior: "instant" });
    }
  }
  document.addEventListener("focusin", function (e) {
    var button = e.target.closest(".p360-row .p360-chip");
    if (button) requestAnimationFrame(function () {
      if (document.activeElement === button && button.matches(":focus-visible")) revealChoice(button);
    });
  });
  var FS = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 8V3h5M17 8V3h-5M3 12v5h5M17 12v5h-5"/></svg>';

  /* one tour, drawn into host; start: begin right away (full screen) instead of showing the poster */
  function build(host, t, o) {
    o = o || {};
    var root = el("div", "t360"), stage = el("div", "t360-stage"), i = 0, v = null, started = false, announced = -1;
    var poster = el("img", "t360-poster"); poster.src = BASE + t.poster; poster.alt = ""; stage.appendChild(poster);
    var go = el("button", "t360-go", "<b>360</b>" + (o.cta || "Start the tour")); go.type = "button"; stage.appendChild(go);
    var hint = el("span", "t360-hint", "Drag to look around"); hint.hidden = true; stage.appendChild(hint);
    var load = el("span", "t360-load", "<i></i>"); load.hidden = true; stage.appendChild(load);
    var fs = null;
    if (!o.overlay) { fs = el("button", "t360-fs", FS); fs.type = "button"; fs.setAttribute("aria-label", "Open " + t.title + " full screen"); stage.appendChild(fs); }
    root.appendChild(stage);
    var bar = el("div", "t360-bar"), prev = el("button", "t360-nav", "&larr;"), next = el("button", "t360-nav", "&rarr;"), list = el("ol", "t360-stops");
    prev.type = next.type = "button"; prev.setAttribute("aria-label", "Previous stop"); next.setAttribute("aria-label", "Next stop");
    var btns = t.panos.map(function (p, k) { var li = el("li"), b = el("button", "", "<span>" + (k + 1) + "</span>" + (p.label || "View " + (k + 1))); b.type = "button"; b.addEventListener("click", function () { show(k); }); li.appendChild(b); list.appendChild(li); return b; });
    bar.appendChild(prev); bar.appendChild(list); bar.appendChild(next); root.appendChild(bar);
    var note = el("p", "t360-note"); note.setAttribute("aria-live", "polite"); note.setAttribute("aria-atomic", "true"); root.appendChild(note);
    host.appendChild(root);
    function text(k) { var p = t.panos[k]; return "<b>Stop " + (k + 1) + " of " + t.panos.length + (p.label ? ": " + p.label : "") + ".</b> " + (p.note || (k === 0 && t.caption ? t.caption : "")); }
    function mark() {
      btns.forEach(function (b, k) { if (k === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
      var active = document.activeElement, a = btns[i];
      prev.disabled = i === 0; next.disabled = i === t.panos.length - 1;
      if ((active === prev && prev.disabled) || (active === next && next.disabled)) a.focus({ preventScroll: true });
      if (announced !== i) { announced = i; note.innerHTML = text(i); }
      if (started) { var l = list.getBoundingClientRect(), r = a.getBoundingClientRect(); if (r.left < l.left || r.right > l.right) list.scrollLeft += r.left - l.left - 12; }
    }
    function start() {
      if (started) return; started = true; load.hidden = false;
      pano().then(function (P) {
        if (!root.isConnected) return;
        var moveFocus = document.activeElement === go;
        v = P.mount(stage, { label: t.title, poster: BASE + t.poster });
        var c = v.canvas;
        if (c) {
          stage.insertBefore(c, poster); c.style.position = "absolute"; c.style.inset = "0";
          c.addEventListener("pointerdown", function () { root.classList.add("moved"); }, { once: true });
        }
        poster.hidden = true; hint.hidden = !c; go.hidden = true;
        if (moveFocus) {
          var target = c || fs || btns[i], r = target.getBoundingClientRect();
          var bar = document.querySelector(".snow.on") || document.getElementById("nav"), middle = r.top + r.height / 2;
          target.focus({ preventScroll: true });
          if (middle < (bar ? bar.getBoundingClientRect().bottom : 0) || middle >= innerHeight) target.scrollIntoView({ block: "center", behavior: "instant" });
        }
        show(i);
      }).catch(function () {
        if (!root.isConnected) return;
        started = false; announced = -1; load.hidden = true; go.hidden = false;
        note.textContent = "The 360 viewer could not load here.";
      });
    }
    function show(k) {
      i = Math.max(0, Math.min(t.panos.length - 1, k)); mark();
      if (!started) { start(); return; }
      if (!v) return; load.hidden = false;
      var src = BASE + t.panos[i].src, img = new Image(); img.onload = img.onerror = function () { load.hidden = true; }; img.src = src;
      v.load(src, 0, 0);
    }
    go.addEventListener("click", function () { start(); });
    prev.addEventListener("click", function () { show(i - 1); });
    next.addEventListener("click", function () { show(i + 1); });
    list.addEventListener("keydown", function (e) {
      var step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      var k = btns.indexOf(e.target);
      if (!step || k < 0) return;
      e.preventDefault(); show(k + step); btns[i].focus();
    });
    if (fs) fs.addEventListener("click", function () { overlay(t, i, fs); });
    mark();
    if (o.start) { go.hidden = true; start(); }
    return { destroy: function () { if (v) v.destroy(); root.remove(); }, at: function (k) { i = k; mark(); } };
  }

  /* full screen: a dialog holding one tour, starting at stop k */
  function overlay(t, k, back) {
    var ov = el("dialog", "t360-ov"), opener = back || document.activeElement;
    ov.setAttribute("aria-label", t.title + ", 360 tour");
    var top = el("div", "t360-top"), h = el("h2", "", t.title), x = el("button", "t360-x", "Close"); x.type = "button";
    top.appendChild(h); top.appendChild(x);
    var inner = el("div"); inner.style.cssText = "flex:1;display:flex;flex-direction:column;min-height:0";
    ov.appendChild(top); ov.appendChild(inner); document.body.appendChild(ov);
    var tour = build(inner, t, { overlay: true, start: true }); if (k) tour.at(k);

    ov.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.stopPropagation(); return; }
      if (e.key !== "Tab") return;
      var controls = Array.prototype.filter.call(ov.querySelectorAll("button:not([disabled]):not([hidden]),canvas[tabindex='0']"), function (control) { return control.getClientRects().length; });
      var first = controls[0], last = controls[controls.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    x.addEventListener("click", function () { ov.close(); });
    ov.addEventListener("close", function () {
      tour.destroy(); ov.remove(); document.documentElement.classList.remove("t360-lock");
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    });
    document.documentElement.classList.add("t360-lock"); ov.showModal(); x.focus();
  }

  function cards(host) {
    tours().then(function (ts) {
      var h = el("p", "t360-cards-h", host.getAttribute("data-title") || "Interactive tours, NASA Glenn, 2018"); host.appendChild(h);
      var g = el("div", "t360-cards"); host.appendChild(g);
      ts.forEach(function (t) { var b = el("button", "t360-card", '<img loading="lazy" alt="" src="' + BASE + t.poster + '"><span>' + t.title + "<small>360 tour · " + t.panos.length + " stops</small></span>"); b.type = "button"; b.addEventListener("click", function () { overlay(t, 0, b); }); g.appendChild(b); });
    });
  }


  /* poster first: a still poster and a row of places; nothing moves until someone presses the button, which opens the tour full screen */
  function picker(host) {
    tours().then(function (ts) {
      var order = (host.getAttribute("data-order") || "").split(",").filter(Boolean), list = order.length ? order.map(function (id) { return ts.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean) : ts;
      var cur = list.filter(function (x) { return x.id === host.getAttribute("data-default"); })[0] || list[0];
      function count(t) { return t.panos.length > 1 ? t.panos.length + " stops" : "1 scene"; }
      var root = el("div", "p360"), hero = el("div", "p360-hero"), img = el("img"), go = el("button", "t360-go"), meta = el("span", "p360-meta");
      /* title and caption sit above the poster; all of them share one grid cell so the poster never jumps */
      var caps = el("div", "fpk-caps p360-caps"), capEls = list.map(function (t) { var c = el("div", "fpk-c", '<span class="mono">360 · ' + count(t) + "</span><b>" + t.title + "</b><p></p>"); c.querySelector("p").innerHTML = t.caption_html || t.caption || ""; caps.appendChild(c); return c; });
      var status = el("span", "sr"); status.setAttribute("aria-live", "polite"); status.setAttribute("aria-atomic", "true");
      caps.appendChild(status); root.appendChild(caps); if (window.sidenotes) window.sidenotes(caps);
      img.alt = ""; img.loading = "lazy"; go.type = "button"; hero.appendChild(img); hero.appendChild(go); hero.appendChild(meta); root.appendChild(hero);
      var lab = el("p", "p360-lab", "Choose a place"); root.appendChild(lab);
      var row = el("div", "p360-row"); row.setAttribute("role", "group"); row.setAttribute("aria-label", "360 places"); root.appendChild(row);
      var chips = list.map(function (t) { var b = el("button", "p360-chip", '<img alt="" loading="lazy" src="' + BASE + t.poster + '"><span>' + t.title + "</span><small>" + count(t) + "</small>"); b.type = "button"; b.addEventListener("click", function () { pick(t); }); row.appendChild(b); return b; });
      function pick(t) { var changed = t !== cur; cur = t; img.src = BASE + t.poster; go.innerHTML = "<b>360</b>Enter " + (t.short || t.title); go.setAttribute("aria-label", "Open the 360 " + (t.panos.length > 1 ? "tour" : "view") + " of " + t.title + " full screen"); meta.textContent = "Opens full screen · " + count(t);
        capEls.forEach(function (c, k) { c.hidden = list[k] !== t; });
        chips.forEach(function (b, k) { b.setAttribute("aria-pressed", list[k] === t ? "true" : "false"); });
        if (changed) status.textContent = t.title; }
      go.addEventListener("click", function () { overlay(cur, 0, go); });
      pick(cur); host.appendChild(root);
    });
  }

  function scan(root) {
    root = root || document;
    Array.prototype.forEach.call(root.querySelectorAll("[data-tour360]:not([data-t360-on])"), function (host) {
      host.setAttribute("data-t360-on", ""); tours().then(function (ts) { var t = ts.filter(function (x) { return x.id === host.getAttribute("data-tour360"); })[0]; if (t) build(host, t, { cta: host.getAttribute("data-cta") }); });
    });
    Array.prototype.forEach.call(root.querySelectorAll("[data-tour360-cards]:not([data-t360-on])"), function (host) { host.setAttribute("data-t360-on", ""); cards(host); });
    Array.prototype.forEach.call(root.querySelectorAll("[data-tour360-picker]:not([data-t360-on])"), function (host) { host.setAttribute("data-t360-on", ""); picker(host); });
  }
  window.RDTour = { scan: scan, open: function (id, k) { tours().then(function (ts) { var t = ts.filter(function (x) { return x.id === id; })[0]; if (t) overlay(t, k || 0); }); } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { scan(); }); else scan();
})();
