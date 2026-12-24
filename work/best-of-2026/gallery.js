/* Best of 2026: scroll drives everything. Nothing animates while the page is still. */
(function () {
  "use strict";
  const stories = (window.STORIES || []).map((s) => ({
    generated: [],
    more: [],
    size: [3, 2],
    ...s,
    caption: s.caption || {},
    stage: { type: "single-frame", layers: [], hold: 60, ...s.stage }
  }));
  const $ = (s, r = document) => r.querySelector(s);
  const root = document.documentElement, main = $("#gallery"), rail = $("#rail"), progressBar = $("#progress");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)"), mouse = matchMedia("(hover: hover) and (pointer: fine)");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ramp = (v, a, b) => clamp((v - a) / (b - a));
  const ease = (t) => t * t * (3 - 2 * t);
  const expoOut = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(2, -9 * t));
  const expoIn = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, 8 * (t - 1)));
  const quintOut = (t) => 1 - Math.pow(1 - clamp(t), 5);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const small = Math.min(innerWidth, 1400) * Math.min(devicePixelRatio || 1, 2) < 1000;
  const file = (s, n) => `assets/${s.id}/${n}.webp?v=7`;
  const total = String(stories.length).padStart(2, "0");

  /* ---------- house rules: problems are listed in the browser console ---------- */
  stories.forEach((s) => {
    const bad = ["id", "title", "date", "place", "alt", "credit", "camera"].filter((k) => !s[k]).map((k) => `missing ${k}`);
    if (!s.caption.text) bad.push("missing caption");
    if (/\u2014/.test(JSON.stringify(s))) bad.push("has an em dash");
    if (!["parallax", "animated-subject", "timelapse-sky", "single-frame"].includes(s.stage.type)) bad.push(`unknown stage type ${s.stage.type}`);
    if (/^ai|generated/.test(s.stage.source || "") && !s.generated.length) bad.push("AI content needs a line in `generated`");
    if (bad.length) console.warn(`Best of 2026, ${s.id}: ${bad.join("; ")}`);
  });

  /* ---------- titles: heavy Swiss grotesque with expressive per-line weight contrast & native OpenType kerning ---------- */
  const LETTER_ACTS = new Set(["launch", "bloom", "place", "dance", "build", "orbit"]);
  function titleHtml(s) {
    const L = s.look, st = s.stage, perLetter = LETTER_ACTS.has(st.act);
    const weights = Array.isArray(L.weights) ? L.weights : [];
    const abc = (w) => [...w].map((ch) => `<b>${esc(ch)}</b>`).join("");
    const word = (w) => `<span class="wd">${perLetter ? abc(w) : esc(w)}</span>`;
    const lines = (s.big || s.title).split("\n").map((line, n) => {
      const inner = st.act === "count" && n === 1
        ? `<span class="num">${esc(line)}</span>`
        : line.split("|").map((part) => (perLetter || st.act === "part") ? part.split(" ").map(word).join(" ") : esc(part)).join("<i></i>");
      const wStyle = weights[n] ? ` style="--w:${weights[n]}"` : "";
      return `<span class="ln"><span class="in"${wStyle}>${inner}</span></span>`;
    }).join("");
    return `<p class="big act-${st.act}${perLetter ? " per-letter" : ""}${L.ink === "#fff" ? " lit" : ""}" style="--z:0px;--gap:${L.gap || 0}cqw;left:${L.x || 0}%;top:${L.y || 0}%;font-size:${L.size}cqw;color:${L.ink}" aria-hidden="true">${lines}</p>`;
  }

  /* ---------- phone sheet: a strip of the shoot, and the photos before and after ---------- */
  const arrow = (d) => `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d < 0 ? "M12.5 8h-9M7.5 4l-4 4 4 4" : "M3.5 8h9M8.5 4l4 4-4 4"}"/></svg>`;
  function strip(s) {
    if (!s.more.length) return "";
    const thumbs = s.more.map((m, n) => {
      const src = typeof m === "string" ? m : m.src;
      return `<button type="button" data-shoot="${s.id}" data-at="${n}" aria-label="Open photograph ${n + 1} of ${s.more.length}: ${esc(m.alt || s.title)}"><img src="${esc(shootSrc(s, src.replace(/^more\//, "more/t/")))}" alt="" width="480" height="320" loading="lazy" decoding="async"></button>`;
    }).join("");
    return `<div class="strip"><button type="button" class="strip-all" data-shoot="${s.id}"><span>More from this shoot</span><span class="strip-n">See all ${s.more.length}</span></button><div class="strip-row">${thumbs}</div></div>`;
  }
  function stepper(i) {
    const cell = (to, dir, num, name) => `<button type="button" class="${dir < 0 ? "back" : "on"}" data-go="${to}" aria-label="${dir < 0 ? "Previous" : "Next"}: ${esc(name)}">${dir < 0 ? arrow(-1) : ""}<span><small>${num}</small><b>${esc(name)}</b></span>${dir > 0 ? arrow(1) : ""}</button>`;
    const at = (n) => String(n + 1).padStart(2, "0"), last = i === stories.length - 1;
    return `<nav class="step" aria-label="Move between photographs">${i ? cell(i - 1, -1, at(i - 1), stories[i - 1].title) : cell(-1, -1, "Start", "Cover")}${last ? cell(i + 1, 1, "Up next", "Year in numbers") : cell(i + 1, 1, at(i + 1), stories[i + 1].title)}</nav>`;
  }

  /* ---------- build ---------- */
  const tagNames = { subject: "Subject", front: "Foreground" };
  main.innerHTML = stories.map((s, i) => {
    const st = s.stage, z = { subject: "150px", front: "300px" }, suf = small && st.type === "parallax" ? "-small" : "";
    const load = i ? 'loading="lazy"' : 'fetchpriority="high"';
    const num = String(i + 1).padStart(2, "0");
    const layer = (n) => {
      const asset = st.nbSub && n === "subject" ? "nb-subject" : n + suf;
      return `<div class="lay over" data-l="${n}" data-tag="${tagNames[n] || n}" style="--z:${z[n]};transform-origin:${n === "front" ? "50% 100%" : st.so || "50% 100%"}"><img src="${file(s, asset)}" alt="" ${load} decoding="async"></div>`;
    };
    const b = st.box, seq = b ? `<canvas class="seq" width="${st.frames.size[0]}" height="${st.frames.size[1]}" aria-hidden="true" style="left:${b.left}%;top:${b.top}%;width:${b.width}%;height:${b.height}%"></canvas>` : "";
    const isBlimp = st.nb === "blimp", isExp = st.nb === "exposure";
    const plate = isExp
      ? `<div class="lay over plate plate-nb" data-l="clean" data-tag="Clean night plate" style="--z:-150px"><img src="${file(s, "nb-clean")}" alt="" ${load} decoding="async"></div><div class="lay over nb-trails" data-l="trails" data-tag="20s light exposure" style="--z:120px"><img src="${file(s, small ? "small" : "full")}" alt="" ${load} decoding="async"></div>`
      : st.layers.length && !st.lock
        ? `<div class="lay over plate${st.nb ? " plate-nb" : ""}" data-l="plate" data-tag="${isBlimp ? "Airfield plate" : st.nb ? "Depth plate" : "Plate"}" style="--z:-150px"><img src="${file(s, st.nb ? "nb-plate" : "plate")}" alt="" ${load} decoding="async"></div>`
        : "";
    const blimpLayers = isBlimp
      ? `<div class="lay over nb-extra" data-l="reflect" data-tag="Reflection" style="--z:-75px"><img src="${file(s, "nb-reflect")}" alt="" ${load} decoding="async"></div><div class="lay over nb-extra" data-l="blimp" data-tag="Goodyear Blimp" style="--z:-60px"><img src="${file(s, "nb-blimp")}" alt="" ${load} decoding="async"></div>`
      : "";
    return `<section class="story" id="${s.id}" aria-label="${esc(s.title)}" style="--hold:${st.hold};--ar:${s.size[0] / s.size[1]};">
      <div class="pin"><div class="frame">
        <div class="story-head">
          <div class="story-meta">
            <span class="story-num">${num} / ${total}</span>
            <span class="story-place">${esc(s.place)}</span>
          </div>
          <span class="story-cam">${esc(s.camera)}</span>
        </div>
        <div class="stage${st.layers.length || isExp ? " split" : ""}${st.nb ? " has-nb" : ""}">
          <div class="cam">
            <div class="lay" data-l="photo" data-tag="Photo" style="--z:-150px"><img src="${file(s, small ? "small" : "full")}" alt="${esc(s.alt)}" width="${s.size[0]}" height="${s.size[1]}" ${load} decoding="async"></div>
            ${plate}
            ${blimpLayers}
            ${st.type === "timelapse-sky" ? seq : ""}
            ${s.look ? titleHtml(s) : ""}
            ${st.layers.map(layer).join("")}
            ${st.type === "animated-subject" ? seq : ""}
          </div>
          ${s.generated.length ? `<p class="note" aria-hidden="true">AI animation</p>` : ""}
          ${s.more.length ? `<button type="button" class="shoot-go${s.card === "br" ? " to-left" : ""}" data-shoot="${s.id}" aria-label="Explore ${s.more.length} more photographs from ${esc(s.title)}"><span>Explore more from this shoot</span><span class="shoot-go-n">${s.more.length}</span><svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8h9M8.5 4l4 4-4 4"/></svg></button>` : ""}
        </div>
        <div class="info${s.card ? ` at-${s.card}` : ""}" data-open="true">
          <button type="button" class="dot" aria-expanded="false" aria-controls="card-${s.id}" aria-label="About this photo: ${esc(s.title)}"><span></span></button>
          <article class="card" id="card-${s.id}">
            <div class="card-text">
            <p class="when">${esc(s.date)}<span class="when-place"> · ${esc(s.place)}</span></p>
            <h2>${esc(s.title)}</h2>
            <p class="say">${esc(s.caption.text)}</p>
            <p class="tech">${esc(s.credit)}<span class="cam-line">${esc(s.camera)}</span></p>
            ${s.generated.map((g) => `<p class="made">${esc(g)}</p>`).join("")}
            </div>
            ${strip(s)}
            ${s.more.length ? `<button type="button" class="card-more" data-shoot="${s.id}"><span>Explore more from this shoot</span><span class="card-more-right"><span>${s.more.length}</span><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8h9M8.5 4l4 4-4 4"/></svg></span></button>` : ""}
            <button type="button" class="shut" aria-label="Close this box"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg></button>
          </article>
          ${stepper(i)}
        </div>
      </div></div></section>`;
  }).join("");

  rail.innerHTML = stories.map((s, i) => {
    const num = String(i + 1).padStart(2, "0");
    return `<a href="#${s.id}" aria-label="${esc(s.title)}" title="${num} ${esc(s.title)}"><span class="rail-label" aria-hidden="true">${num} ${esc(s.title)}</span><i></i></a>`;
  }).join("");

  const startLink = $(".cover-go");
  if (startLink && stories[0]) startLink.href = `#${stories[0].id}`;

  /* ---------- info box: one choice, kept from photo to photo ---------- */
  const infos = [...document.querySelectorAll(".info")];
  let open = true;
  const roomy = innerHeight >= 600;
  try { const was = localStorage.getItem("bo26-info"); open = was ? was === "open" : roomy; } catch (e) { open = roomy; }
  function blink(el) { const d = $(".dot", el); d.classList.remove("blink"); void d.offsetWidth; d.classList.add("blink"); }
  function setInfo(v, from) {
    open = v;
    infos.forEach((el) => { el.dataset.open = v; $(".dot", el).setAttribute("aria-expanded", v && !el.hasAttribute("data-wait")); });
    if (from) try { localStorage.setItem("bo26-info", v ? "open" : "closed"); } catch (e) {}
    if (v) fitSheets();
    if (from) { $(v ? ".shut" : ".dot", from).focus({ preventScroll: true }); if (!v) blink(from); }
  }
  function wait(c, v) {
    if (c.wait === v) return; c.wait = v;
    c.info.toggleAttribute("data-wait", v); $(".dot", c.info).setAttribute("aria-expanded", open && !v);
  }
  infos.forEach((el, i) => {
    $(".dot", el).addEventListener("click", () => { S[i].force = true; wait(S[i], false); setInfo(true, el); });
    $(".shut", el).addEventListener("click", () => setInfo(false, el));
    $(".dot span", el).addEventListener("animationend", () => $(".dot", el).classList.remove("blink"));
  });
  addEventListener("keydown", (e) => {
    if (shootOpen) {
      if (e.key === "Escape") { e.preventDefault(); closeShoot(); }
      else if (e.key === "ArrowRight" || e.key === "j" || e.key === "]") { e.preventDefault(); stepShoot(1); }
      else if (e.key === "ArrowLeft" || e.key === "k" || e.key === "[") { e.preventDefault(); stepShoot(-1); }
      return;
    }
    if (e.key === "Escape" && open && infos[now] && !S[now].wait) setInfo(false, infos[now]);
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.key === "j" || e.key === "]") jumpTo(clamp(now + 1, 0, S.length - 1));
    if (e.key === "k" || e.key === "[") jumpTo(clamp(now - 1, 0, S.length - 1));
  });

  /* ---------- horizontal "explore more from this shoot" drawer ---------- */
  const shootEl = $("#shoot"), shootTrack = $("#shoot-track"), shootTitle = $("#shoot-title");
  const shootKicker = $("#shoot-kicker"), shootCount = $("#shoot-count"), shootFill = $("#shoot-fill");
  const shootBack = $("#shoot-back"), shootPrev = $("#shoot-prev"), shootNext = $("#shoot-next");
  let shootOpen = false, shootItems = [], shootIdx = 0, shootTrigger = null;

  function shootSrc(story, raw) {
    const s = typeof raw === "string" ? raw : raw.src;
    if (/^(https?:|data:|\/|assets\/)/.test(s)) return s;
    return `assets/${story.id}/${s}`;
  }

  function syncShoot() {
    if (!shootTrack || !shootItems.length) return;
    const max = Math.max(0, shootTrack.scrollWidth - shootTrack.clientWidth);
    const ratio = max > 0 ? clamp(shootTrack.scrollLeft / max) : 1;
    if (shootFill) shootFill.style.transform = `scaleX(${Math.max(ratio, 1 / shootItems.length).toFixed(4)})`;
    const center = shootTrack.scrollLeft + shootTrack.clientWidth * 0.5;
    let best = 0, bestDist = Infinity;
    shootItems.forEach((el, i) => {
      const mid = el.offsetLeft + el.offsetWidth * 0.5;
      const dist = Math.abs(mid - center);
      if (dist < bestDist) { bestDist = dist; best = i; }
    });
    if (max > 2 && shootTrack.scrollLeft <= 2) best = 0;
    else if (max > 2 && shootTrack.scrollLeft >= max - 2) best = shootItems.length - 1;
    shootIdx = best;
    const tot = String(shootItems.length).padStart(2, "0");
    if (shootCount) shootCount.textContent = `${String(best + 1).padStart(2, "0")} / ${tot}`;
    if (shootPrev) shootPrev.disabled = best <= 0;
    if (shootNext) shootNext.disabled = best >= shootItems.length - 1;
  }

  function stepShoot(dir) {
    if (!shootTrack || !shootItems.length) return;
    const max = Math.max(0, shootTrack.scrollWidth - shootTrack.clientWidth), at = shootTrack.scrollLeft;
    /* photos near either end can't be centered, so step on until the wall really moves */
    for (let i = shootIdx + dir; i >= 0 && i < shootItems.length; i += dir) {
      const el = shootItems[i];
      const left = clamp(el.offsetLeft - (shootTrack.clientWidth - el.offsetWidth) * 0.5, 0, max);
      if ((left - at) * dir > 4) return shootTrack.scrollTo({ left, behavior: on ? "smooth" : "instant" });
    }
  }

  function openShoot(story, trigger, at = 0) {
    if (!shootEl || !shootTrack || !story || !story.more.length) return;
    shootTrigger = trigger || null;
    shootOpen = true;
    shootIdx = 0;
    if (shootKicker) shootKicker.textContent = `${story.date} · ${story.place}`;
    if (shootTitle) shootTitle.textContent = story.title;
    shootTrack.innerHTML = story.more.map((raw, i) => {
      const item = typeof raw === "string" ? { src: raw } : raw;
      const num = String(i + 1).padStart(2, "0");
      const sz = Array.isArray(item.size) && item.size.length === 2 ? ` width="${item.size[0]}" height="${item.size[1]}"` : "";
      const ar = sz ? ` style="--ar:${(item.size[0] / item.size[1]).toFixed(4)}"` : "";
      const cap = item.caption ? `<p class="shoot-say">${esc(item.caption)}</p>` : "";
      const cam = item.camera ? `<p class="shoot-cam">${esc(item.camera)}</p>` : "";
      return `<figure class="shoot-item"><div class="shoot-media"${ar}><img src="${esc(shootSrc(story, item))}" alt="${esc(item.alt || `${story.title}, photograph ${i + 1}`)}"${sz} loading="${Math.abs(i - at) < 2 ? "eager" : "lazy"}" decoding="async"></div><figcaption class="shoot-cap"><span class="shoot-idx">${num}</span>${cap}${cam}</figcaption></figure>`;
    }).join("");
    shootItems = [...shootTrack.querySelectorAll(".shoot-item")];
    root.classList.add("shoot-open"); shelve(true);
    shootEl.classList.add("open");
    shootEl.setAttribute("aria-hidden", "false");
    const first = shootItems[at];
    shootTrack.scrollTo({ left: at && first ? first.offsetLeft - (shootTrack.clientWidth - first.offsetWidth) * 0.5 : 0, behavior: "instant" });
    syncShoot();
    requestAnimationFrame(() => { syncShoot(); if (shootBack) shootBack.focus({ preventScroll: true }); });
  }

  // while a shoot is open, the page behind it can't be reached by keyboard or screen reader
  function shelve(v) { [...document.body.children].forEach((el) => { if (el !== shootEl && !/^(SCRIPT|STYLE)$/.test(el.tagName)) el.inert = v; }); }

  function closeShoot() {
    if (!shootOpen || !shootEl) return;
    shootOpen = false;
    shootEl.classList.remove("open");
    shootEl.setAttribute("aria-hidden", "true");
    root.classList.remove("shoot-open"); shelve(false);
    if (shootTrigger && shootTrigger.focus) shootTrigger.focus({ preventScroll: true });
    shootTrigger = null;
  }

  if (shootBack) shootBack.addEventListener("click", closeShoot);
  if (shootPrev) shootPrev.addEventListener("click", () => stepShoot(-1));
  if (shootNext) shootNext.addEventListener("click", () => stepShoot(1));
  if (shootTrack) {
    shootTrack.addEventListener("scroll", syncShoot, { passive: true });
    shootTrack.addEventListener("wheel", (e) => {
      if (!shootOpen) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        shootTrack.scrollLeft += e.deltaY;
      }
    }, { passive: false });
    let drag = false, dragX = 0, dragScroll = 0;
    shootTrack.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch" || e.button !== 0) return;
      drag = true; dragX = e.clientX; dragScroll = shootTrack.scrollLeft;
      shootTrack.classList.add("dragging");
      shootTrack.setPointerCapture(e.pointerId);
    });
    shootTrack.addEventListener("pointermove", (e) => {
      if (!drag) return;
      shootTrack.scrollLeft = dragScroll - (e.clientX - dragX);
    });
    const endDrag = (e) => {
      if (!drag) return;
      drag = false;
      shootTrack.classList.remove("dragging");
      if (shootTrack.hasPointerCapture(e.pointerId)) shootTrack.releasePointerCapture(e.pointerId);
    };
    shootTrack.addEventListener("pointerup", endDrag);
    shootTrack.addEventListener("pointercancel", endDrag);
  }
  main.addEventListener("click", (e) => {
    const go = e.target.closest("[data-go]");
    if (go) return stepTo(+go.dataset.go, go.className);
    const btn = e.target.closest("[data-shoot]");
    if (!btn) return;
    const story = stories.find((s) => s.id === btn.dataset.shoot);
    if (story) openShoot(story, btn, +btn.dataset.at || 0);
  });

  /* ---------- stages ---------- */
  const S = stories.map((s, i) => {
    const el = document.getElementById(s.id), q = (n) => $(`[data-l="${n}"]`, el), cv = $("canvas", el);
    return {
      s, el, stage: $(".stage", el), cam: $(".cam", el), big: $(".big", el), photo: q("photo"), plate: q("plate"), clean: q("clean"), trails: q("trails"), blimp: q("blimp"), reflect: q("reflect"), subject: q("subject"), front: q("front"), note: $(".note", el), info: $(".info", el),
      L: [...el.querySelectorAll(".big b")], W: [...el.querySelectorAll(".big .wd")], N: [...el.querySelectorAll(".big .in")], M: [...el.querySelectorAll(".big .ln")], num: $(".big .num", el),
      cv, ctx: cv && cv.getContext("2d"), img: [], drawn: -1, asked: false, p: null, mx: 0, my: 0, tx: 0, ty: 0, link: rail.children[i]
    };
  });
  let now = -1, on = !reduce.matches, raf = 0;

  function ask(c) {
    if (c.asked || !c.cv) return; c.asked = true;
    const part = (n) => { const t = document.createElement("script"); t.src = `assets/${c.s.id}/frames-${small ? "s" : "f"}-${n}.js`; if (n < 2) t.onload = () => part(n + 1); document.head.append(t); };
    part(1);
  }
  window.BO26_FRAMES = (id, set) => {
    const c = S.find((x) => x.s.id === id);
    if (!c) return;
    for (const k in set) {
      const im = new Image();
      im.onload = () => { c.img[k] = im; c.drawn = -1; kick(); };
      im.src = URL.createObjectURL(new Blob([Uint8Array.from(atob(set[k]), (x) => x.charCodeAt(0))], { type: "image/webp" }));
    }
  };
  function draw(c, f) {
    const F = c.s.stage.frames; if (f < F.blendFrom) f = Math.round(f); f = Math.round(f * 8) / 8;
    if (f === c.drawn) return true;
    const near = (k) => { for (let d = 0; d < F.count; d++) { if (c.img[k - d]) return c.img[k - d]; if (c.img[k + d]) return c.img[k + d]; } };
    const a = Math.floor(f), A = near(a); if (!A) return false;
    c.ctx.globalAlpha = 1; c.ctx.drawImage(A, 0, 0, c.cv.width, c.cv.height);
    if (f > a && c.img[a + 1]) { c.ctx.globalAlpha = f - a; c.ctx.drawImage(c.img[a + 1], 0, 0, c.cv.width, c.cv.height); }
    c.drawn = f; return true;
  }

  /* ---------- acts: motion-graphic Swiss typography choreography ---------- */
  const hash = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
  const lagIn = (t, i, n, spread = .36) => expoOut(clamp((t - (n > 1 ? i / (n - 1) : 0) * spread) / (1 - spread)));
  const lagOut = (t, i, n, spread = .32) => expoIn(clamp((t - (n > 1 ? i / (n - 1) : 0) * spread) / (1 - spread)));
  const put = (el, x, y, o = 1, more = "") => { el.style.transform = `translate3d(${x},${y},0)${more ? " " + more : ""}`; el.style.opacity = clamp(o).toFixed(3); };
  const cq = (v) => `${v.toFixed(2)}cqw`, em = (v) => `${v.toFixed(3)}em`, H = 1.18;
  const lines = (c, a, e, fn, sIn = .36, sOut = .3) => c.N.forEach((n, i, l) => fn(n, lagIn(a, i, l.length, sIn), lagOut(e, i, l.length, sOut), i, l.length));
  const settleTrack = (el, t, o) => {
    const extra = ((1 - t) * 0.015 + o * 0.01);
    el.style.letterSpacing = extra > 0.0005 ? `${(-0.024 + extra).toFixed(4)}em` : "";
  };

  const phone = matchMedia("(max-width: 760px) and (orientation: portrait)");
  const ACTS = {
    // Prairie burn: steady thermal rise from the burn line into clean lock
    burn: (c, a, e) => lines(c, a, e, (n, t, o) => {
      put(n, "0", em((1 - t) * H - o * H));
      settleTrack(n, t, o);
    }, .32, .26),

    // The office view: precision elevator doors with crisp expo lock
    lift: (c, a, e) => lines(c, a, e, (n, t, o, i) => {
      put(n, "0", em((i % 2 ? -1 : 1) * ((1 - t) - o) * H));
      settleTrack(n, t, o);
    }, .28, .26),

    // Under the rim: gravity drop with hang-time settle and net swish through
    drop: (c, a, e) => lines(c, a, e, (n, t, o, i) => {
      const dropY = -(1 - t) * H * (1 + i * 0.14) + o * H * 1.25;
      put(n, "0", em(dropY));
      settleTrack(n, t, o);
    }, .34, .28),

    // A year with a Flash: clean vertical reveal as hangar light lifts, contrasting weights
    clear: (c, a, e) => lines(c, a, e, (n, t, o, i) => {
      put(n, "0", em((1 - t) * H - o * H));
      settleTrack(n, t, o);
    }, .32, .26),

    // Through the work: quiet vertical baseline emergence on the left column (never crossing his head)
    reveal: (c, a, e) => lines(c, a, e, (n, t, o) => {
      put(n, "0", em((1 - t) * H - o * H), clamp(t * 3) * (1 - o));
      settleTrack(n, t, o);
    }, .34, .28),

    // Office hours: crisp horizontal shutter emergence
    slide: (c, a, e) => lines(c, a, e, (n, t, o) => {
      put(n, cq((1 - t) * 44 - o * 64), "0", clamp(t * 5) * (1 - o));
      settleTrack(n, t, o);
    }, .3, .26),

    // First flight: aerodynamic paper-airplane glide passing behind both student and wings
    glide: (c, a, e) => lines(c, a, e, (n, t, o, i) => {
      const ti = quintOut(clamp((a - i * .18) / (1 - i * .18)));
      const oi = expoIn(clamp((e - i * .14) / (1 - i * .14)));
      put(n, cq(-(1 - ti) * (76 + i * 32) + oi * (105 + i * 28)), "0", clamp(ti * 4) * (1 - oi));
    }, .3, .25),

    // Behind the ToddCast: symmetric emergence flanking President Diacon
    part: (c, a, e) => {
      const t = expoOut(a), o = expoIn(e);
      put(c.W[0], cq((1 - t) * 32 - o * 48), "0", clamp(t * 5) * (1 - o));
      put(c.W[1], cq(-(1 - t) * 32 + o * 48), "0", clamp(t * 5) * (1 - o));
    },

    // Eyes up: crisp lock onto sky, then exponential rocket liftoff
    launch: (c, a, e) => c.L.forEach((b, i, l) => {
      const t = lagIn(a, i, l.length, .42);
      const o = Math.pow(lagOut(e, i, l.length, .38), 1.6);
      put(b, "0", cq((1 - t) * 46 - o * 68), clamp(t * 4) * (1 - o));
    }),

    // Seeing green: organic cellular bloom across letters
    bloom: (c, a, e) => c.L.forEach((b, i) => {
      const k1 = hash(i + 3) * .72, k2 = hash(i + 7) * .72;
      const t = expoOut(ramp(a, k1, k1 + .22));
      const o = expoIn(ramp(e, k2, k2 + .22));
      const v = clamp(t - o);
      put(b, "0", "0", v, `scale(${(0.92 + 0.08 * v).toFixed(4)})`);
    }),

    // Eleven stones: precise artifact placement letter-by-letter
    place: (c, a, e) => {
      c.L.forEach((b, i, l) => put(b, "0", em(-(1 - lagIn(a, i, l.length, .72)) * H)));
      lines(c, 1, e, (n, t, o) => put(n, "0", em(o * H)), 0, .25);
    },

    // A $55 hand: exponential price drop from $5,000 to $55
    count: (c, a, e) => {
      const { from, to } = c.s.stage;
      const ct = quintOut(ramp(a, .42, 1));
      const v = to * Math.pow(from / to, 1 - ct);
      const n = v > 1000 ? Math.round(v / 50) * 50 : v > 200 ? Math.round(v / 10) * 10 : Math.round(v);
      c.num.textContent = `$${n.toLocaleString("en-US")}`;
      lines(c, ramp(a, 0, .48), e, (el, t, o) => put(el, "0", em((1 - t) * H - o * H)), .28, .24);
    },

    // Shared ownership: two contrasting-weight halves interlock from opposite directions onto the flush-left grid
    meet: (c, a, e) => lines(c, a, e, (n, t, o, i) => {
      const dir = i ? 1 : -1;
      put(n, cq(dir * ((1 - t) * 56 + o * 68)), "0", clamp(t * 5) * (1 - o));
      settleTrack(n, t, o);
    }, .22, .22),

    // Stream life: opposing currents with silky continuous drift
    flow: (c, a, e, p) => lines(c, a, e, (n, t, o, i) => {
      const ti = quintOut(clamp((a - i * .15) / (1 - i * .15)));
      const oi = expoIn(clamp((e - i * .15) / (1 - i * .15)));
      put(n, cq((i ? -1 : 1) * ((ti - 1) * 76 + oi * 92 + (p - .4) * 6)), "0", clamp(ti * 4) * (1 - oi));
    }, .2, .2),

    // Twenty seconds: shutter-curtain light exposure from left to right
    trace: (c, a, e) => {
      c.M.forEach((m, i, l) => {
        const t = expoOut(clamp(a * l.length - i));
        const o = expoIn(clamp(e * l.length - i));
        m.style.clipPath = `inset(-8% ${(100 - t * 100).toFixed(2)}% -24% ${(o * 100).toFixed(2)}%)`;
      });
    },

    // May 4: quiet, unhurried reverent rise
    quiet: (c, a, e) => lines(c, a, e, (n, t, o) => {
      const ti = quintOut(a), oi = ease(e);
      put(n, "0", em((1 - ti) * .08), ti * (1 - oi));
    }, 0, 0),

    // Blimp birthday: rhythmic vertical equalizer bars that settle cleanly onto the baseline
    dance: (c, a, e, p) => {
      const amp = 1 - ease(ramp(p, .24, .44));
      c.L.forEach((b, i, l) => {
        const t = lagIn(a, i, l.length, .42);
        const o = lagOut(e, i, l.length, .38);
        const beat = Math.max(0, Math.sin(p * 24 + i * 1.85)) * .34 * amp;
        put(b, "0", em((1 - t) * H - o * H * 1.2 + beat));
      });
    },

    // City in hand: architectural blueprint towers rising cleanly out of baseline clip masks (no scaleY squash!)
    build: (c, a, e) => c.L.forEach((b, i, l) => {
      const order = hash(i + 2) * (l.length - 1);
      const t = lagIn(a, order, l.length, .52);
      const o = lagOut(e, i, l.length, .38);
      put(b, "0", em((1 - t) * H - o * H), clamp(t * 4) * (1 - o));
    }),

    // Lighter than air: expressive weight play: "Lighter" floats buoyantly at weight 200 above heavy 900 "than air"
    float: (c, a, e, p) => c.N.forEach((n, i) => {
      const t = quintOut(clamp((a - i * .18) / (1 - i * .18)));
      const o = expoIn(clamp((e - i * .12) / (1 - i * .12)));
      if (i === 0) n.style.fontWeight = Math.round(340 - 150 * t); // gets physically lighter as it lifts!
      put(n, "0", cq((1 - t) * (16 + i * 8) - o * (54 - i * 6) - (p - .4) * (3.2 - i * 1.4)), clamp(t * 4) * (1 - o));
    }),

    // Back in the garden: blooms upward from bottom to top right beside Maci's reaching hand with variable weight swell
    grow: (c, a, e) => c.N.forEach((n, i, l) => {
      const rev = l.length - 1 - i;
      const t = lagIn(a, rev, l.length, .46);
      const o = lagOut(e, i, l.length, .3);
      if (i === l.length - 1) n.style.fontWeight = Math.round(350 + 550 * t);
      put(n, "0", em((1 - t) * H - o * H), clamp(t * 4) * (1 - o));
      settleTrack(n, t, o);
    }),

    // Quick step: two-beat opposing marching cadence locking tack-sharp like the 1/13s pan
    pan: (c, a, e) => c.N.forEach((n, i) => {
      const dir = i % 2 === 0 ? 1 : -1;
      const t = lagIn(a, i, 2, .22);
      const o = lagOut(e, i, 2, .22);
      put(n, cq(dir * ((1 - t) * 76 - o * 115)), "0", clamp(t * 5) * (1 - o));
      settleTrack(n, t, o);
    }),

    // Studio visit: silky emergence slipping out from behind Saya Woolfalk
    slip: (c, a, e) => lines(c, a, e, (n, t, o) => {
      put(n, cq((1 - t) * 68 + o * 78), "0", clamp(t * 5) * (1 - o));
      settleTrack(n, t, o);
    }, .32, .26),

    // Night vision: optical dark adaptation (brightness + Inter Tight weight rise together)
    adapt: (c, a, e, p) => {
      const early = phone.matches ? .3 : 0, t = Math.pow(ramp(p, -.45 - early, .32 - early), 1.4);
      const f = t < 1 ? `brightness(${(.12 + .88 * t).toFixed(3)})` : "";
      [c.photo, c.plate, c.subject].forEach((el) => { if (el) el.style.filter = f; });
      const w = expoOut(ramp(p, -.06 - early, .34 - early));
      lines(c, a, e, (n, x, o) => {
        n.style.fontWeight = Math.round(300 + 600 * w);
        put(n, "0", em(-o * H), clamp(.18 + w * .82) * (1 - o));
      }, .25, .25);
    },

    // Seventy-four minutes: celestial arc locked dead-center on Polaris, turning with the stars
    orbit: (c, a, e, p) => {
      const O = c.s.stage.orbit;
      if (!c.arc || !c.arc.length) setArc(c);
      if (!c.arc || !c.arc.length) return;
      const turn = O.turn * ramp(p, .04, .88), n = c.L.length;
      c.L.forEach((b, i) => {
        b.style.transform = `translate(-50%,-50%) rotate(${(c.arc[i] + turn - O.turn / 2).toFixed(3)}deg) translateY(${-O.r}cqw)`;
        b.style.opacity = clamp(lagIn(a, i, n, .55) - lagOut(e, i, n, .4)).toFixed(3);
      });
    }
  };

  function setArc(c) {
    const O = c.s.stage.orbit, stage = c.cam.offsetWidth;
    if (!stage || !c.L.length) return;
    c.L.forEach((b) => { b.style.position = "static"; b.style.transform = "none"; });
    const w = c.L.map((b) => b.offsetWidth || parseFloat(getComputedStyle(b).fontSize) * 0.55);
    const deg = (px) => px / stage * 100 / O.r * 180 / Math.PI;
    const gap = c.L.map((b) => b.parentNode.lastChild === b ? deg(parseFloat(getComputedStyle(b).fontSize) * .26) : 0);
    const totalArc = w.reduce((s, x, i) => s + deg(x) + gap[i], 0) - gap[gap.length - 1];
    let at = -totalArc / 2;
    c.arc = w.map((x, i) => { const d = at + deg(x) / 2; at += deg(x) + gap[i]; return d; });
    c.L.forEach((b) => { b.style.position = ""; b.style.left = `${O.x}%`; b.style.top = `${O.y}%`; });
  }

  /* ---------- depth: Nano Banana 3 depth plates across stories, returning cleanly to untouched Nikon original at rest ---------- */
  function depth(c, p) {
    const st = c.s.stage, late = st.type === "parallax";
    const inn = 1 - ease(ramp(p, -.85, late ? .46 : .1)), out = ease(ramp(p, late ? .95 : 1, 1.9));
    const d = inn + out, s = inn ? 1 : -1;
    const set = (el, scale, y, x = 0, active = d > 0) => {
      if (el) el.style.transform = active ? `translate3d(${x.toFixed(3)}%,${y.toFixed(3)}%,0) scale(${scale.toFixed(4)})` : "";
    };

    if (st.nb === "exposure") {
      const exp = expoOut(ramp(p, -.35, .52));
      const hoverBoost = clamp(Math.hypot(c.mx, c.my) * .35);
      const pad = 0.04 * hoverBoost;
      const cleanOp = 1 - ease(ramp(p, .52, .68));
      const cut = (-22 + exp * 144).toFixed(2);
      const cut2 = (parseFloat(cut) + 22).toFixed(2);
      const grad = `linear-gradient(96deg, #000 ${cut}%, transparent ${cut2}%)`;
      c.big.style.transform = `translate3d(${(-c.mx * .9).toFixed(3)}cqw,${(s * d * 12 - (p - .4) * 2).toFixed(3)}cqw,0)`;
      for (const el of [c.photo, c.clean, c.trails]) {
        if (el) {
          el.style.transformOrigin = "50% 50%";
          set(el, 1 + .08 * d + pad, -c.my * .6 * hoverBoost, -c.mx * .9 * hoverBoost, d > 0 || hoverBoost > 0.002);
        }
      }
      if (c.clean) c.clean.style.opacity = cleanOp.toFixed(3);
      if (c.trails) {
        c.trails.style.opacity = cleanOp > 0.002 ? "1" : "0";
        c.trails.style.maskImage = c.trails.style.webkitMaskImage = grad;
      }
      return;
    }

    if (st.nb === "blimp") {
      const hover = clamp(Math.hypot(c.mx, c.my) * 1.15);
      const active = Math.max(d, hover);
      const activeOn = active > 0.002;
      const pad = 0.08 * hover;
      const lift = inn - out * .65;
      const bx = -lift * 2.8 + c.mx * 1.55 * active;
      const by = -lift * 3.8 - c.my * 1.45 * hover;
      c.big.style.transform = `translate3d(${(-c.mx * 1.0).toFixed(3)}cqw,${(s * d * 6 - c.my * .6 - (p - .4) * 2.2).toFixed(3)}cqw,0)`;
      for (const el of [c.photo, c.plate, c.blimp, c.reflect, c.subject]) {
        if (el) el.style.transformOrigin = "50% 50%";
      }
      const bgScale = 1 + .10 * d + pad;
      const bgX = -c.mx * 1.4 * active, bgY = d * 2.8 - c.my * .9 * hover;
      set(c.photo, bgScale, bgY, bgX, activeOn);
      set(c.plate, bgScale, bgY, bgX, activeOn);
      set(c.blimp, 1 + .26 * d + pad * 1.25, d * 5 + c.my * 1.1 * hover, c.mx * 2.4 * active, activeOn); // same as the cutout below, which holds the blimp too
      set(c.reflect, 1 + .14 * d + pad * 1.08, -by + d * 1.8, bx, activeOn);
      set(c.subject, 1 + .26 * d + pad * 1.25, d * 5 + c.my * 1.1 * hover, c.mx * 2.4 * active, activeOn);
      const vis = clamp(active * 12).toFixed(3);
      if (c.plate) c.plate.style.opacity = vis;
      if (c.blimp) c.blimp.style.opacity = vis;
      if (c.reflect) c.reflect.style.opacity = vis;
      return;
    }

    if (st.nb) {
      const hover = clamp(Math.hypot(c.mx, c.my) * 1.15);
      const active = Math.max(d, hover);
      const activeOn = active > 0.002;
      const pad = 0.08 * hover;
      const pull = st.pull || 1;
      // Homecoming gets extra horizontal panning motion across its streaked parade plate
      const panShift = st.act === "pan" ? -s * d * 3.2 : 0;
      c.big.style.transform = `translate3d(${(-c.mx * 1.1).toFixed(3)}cqw,${(s * d * 15 - c.my * 0.7 - (p - .4) * 2.2).toFixed(3)}cqw,0)`;
      for (const el of [c.photo, c.plate, c.subject, c.front]) {
        if (el) el.style.transformOrigin = "50% 50%";
      }
      const bgScale = 1 + .12 * d + pad;
      const bgX = panShift - c.mx * 1.65 * active, bgY = d * 3.5 - c.my * 1.1 * hover;
      set(c.photo, bgScale, bgY, bgX, activeOn);
      set(c.plate, bgScale, bgY, bgX, activeOn);
      set(c.subject, 1 + (.12 + .18 * pull) * d + pad * 1.12, d * 5 + c.my * 0.35 * hover, c.mx * 0.65 * active, activeOn);
      set(c.front, 1 + .42 * d + pad * 1.35, d * 8 + c.my * 1.9 * hover, c.mx * 3.1 * active, activeOn);
      if (c.plate) c.plate.style.opacity = clamp(active * 12).toFixed(3);
      return;
    }

    // Keep Polaris-orbiting title dead-centered on the north star (no vertical drift!)
    if (st.act === "orbit") {
      c.big.style.transform = "";
    } else {
      c.big.style.transform = `translate3d(${(-c.mx * .8).toFixed(3)}cqw,${(s * d * 17 - (p - .4) * 2.4).toFixed(3)}cqw,0)`;
    }

    if (!st.layers.length || st.lock) {
      for (const el of [c.photo, c.subject, c.front, st.type === "timelapse-sky" ? c.cv : null]) {
        if (el) { el.style.transformOrigin = "50% 50%"; set(el, 1 + .22 * d, -s * d * 8, c.mx * d * 1.6); }
      }
      return;
    }
    c.photo.style.transformOrigin = c.plate.style.transformOrigin = st.so;
    const bgX = c.mx * d * .6;
    set(c.photo, 1 + .14 * d, d * 6, bgX); set(c.plate, 1 + .14 * d, d * 6, bgX);
    set(c.subject, 1 + (.14 + .32 * (st.pull || 1)) * d, d * 8, c.mx * d * 2);
    set(c.front, 1 + .62 * d, d * 13, c.mx * d * 5);
    if (c.plate) c.plate.style.opacity = clamp(d * 25).toFixed(3);
  }

  function resetOffscreen(c) {
    if (c.p === null) return;
    c.p = null;
    c.was = false;
    c.force = false;
    wait(c, false);
    if (c.s.stage.act === "adapt") {
      [c.photo, c.plate, c.subject].forEach((el) => { if (el) el.style.filter = ""; });
    }
    if (c.s.stage.act === "trace") {
      c.M.forEach((m) => { m.style.clipPath = ""; });
    }
    if (c.s.stage.act === "adapt" || c.s.stage.act === "float" || c.s.stage.act === "grow") {
      c.N.forEach((n) => { n.style.fontWeight = ""; });
    }
  }

  function updateProgress() {
    if (!progressBar) return;
    const max = Math.max(1, root.scrollHeight - innerHeight);
    progressBar.style.transform = `scaleX(${clamp(scrollY / max).toFixed(4)})`;
  }

  function jumpTo(idx) {
    const c = S[idx];
    if (!c) return;
    if (!on) {
      c.el.scrollIntoView({ behavior: "instant" });
      return;
    }
    scrollTo({ top: spot(c, restAt(c)), behavior: "smooth" });
  }

  /* where a photo rests with its title up, and where that title is gone */
  function restAt(c) { const st = c.s.stage; return st.type === "animated-subject" ? 0.06 : st.type === "timelapse-sky" ? 0.56 : st.nb === "exposure" ? 0.24 : 0.42; }
  function goneAt(c) { return { "animated-subject": .24, "timelapse-sky": .99 }[c.s.stage.type] || .62; }
  function spot(c, p) { return c.el.offsetTop + Math.max(0, c.el.offsetHeight - innerHeight) * p; }

  /* ---------- the phone arrows play the scroll at a set pace: the title leaves, the photos trade places, the next title settles ---------- */
  let gliding = 0;
  const inOut = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2);
  const stopGlide = () => { cancelAnimationFrame(gliding); gliding = 0; };
  function glide(stops) {
    stopGlide();
    const from = scrollY, dir = Math.sign(stops[stops.length - 1][0] - from);
    const legs = stops.filter(([y]) => (y - from) * dir > 1); // skip what is already behind us
    let y0 = from, t0 = performance.now();
    const step = (t) => {
      while (legs.length && t - t0 >= legs[0][1]) { y0 = legs[0][0]; t0 += legs[0][1]; legs.shift(); }
      const [y1, ms, curve] = legs[0] || [y0, 1];
      scrollTo({ top: legs.length ? y0 + (y1 - y0) * (curve || ease)(clamp((t - t0) / ms)) : y0, behavior: "instant" });
      gliding = legs.length ? requestAnimationFrame(step) : 0;
    };
    gliding = requestAnimationFrame(step);
  }
  ["touchmove", "wheel", "keydown"].forEach((n) => addEventListener(n, () => gliding && stopGlide(), { passive: true })); // a finger always wins
  const TRADE = 1500, softOut = (t) => t * (2 - t);
  function glideTo(from, to) {
    const a = S[from], b = S[to], year = $("#year"), type = (c) => c && c.s.stage.type, half = innerHeight * .26; // the first poster finishes drawing a little after it covers the screen
    const show = (c) => ({ "animated-subject": 1400, "timelapse-sky": 500 }[type(c)] || 60); // the hand gets time to turn. On other photos nothing moves here
    if (to > from) {
      const out = [[spot(a, goneAt(a)), type(a) === "timelapse-sky" ? 1300 : 750], [spot(a, 1), show(a)]];
      return glide(b ? [...out, [spot(b, 0), TRADE, inOut], [spot(b, restAt(b)), ...(type(b) === "timelapse-sky" ? [2800, softOut] : [600, quintOut])]] : [...out, [year.offsetTop, TRADE, inOut], [year.offsetTop + half, 900, softOut]]);
    }
    const out = [[a ? spot(a, 0) : year.offsetTop, type(a) === "timelapse-sky" ? 900 : 200]];
    return glide(b ? [...out, [spot(b, 1), TRADE, inOut], [spot(b, goneAt(b)), show(b)], [spot(b, restAt(b)), 900]] : [...out, [0, 1100, inOut]]);
  }

  function stepTo(idx, side) {
    const year = $("#year");
    if (on) glideTo(side === "on" ? idx - 1 : idx + 1, idx);
    else if (idx < 0) scrollTo({ top: 0, behavior: "instant" });
    else if (idx >= S.length) year.scrollIntoView({ behavior: "instant" });
    else jumpTo(idx);
    if (!S[idx]) return;
    const same = $(`.step .${side}`, S[idx].el); // keep keyboard and screen reader users on the same arrow
    if (same) same.focus({ preventScroll: true });
  }

  /* on a phone the photo keeps its full width when the words, the strip and the arrows fit under it. Short on room, the strip gets smaller first, then the words, and the photo last */
  const sheet = matchMedia("(max-width: 760px) and (min-height: 600px)");
  let fitting = 0;
  function fitSheets() {
    if (!sheet.matches) return;
    const room = innerHeight - $("#bar").offsetHeight, w = root.clientWidth;
    S.forEach((c) => c.info.classList.remove("roomy", "tight", "snug"));
    const size = (c) => ({ text: $(".card-text", c.el).offsetHeight, step: $(".step", c.el).offsetHeight });
    const all = S.map((c) => ({ c, ...size(c), left: room - $(".story-head", c.el).offsetHeight - w / (c.s.size[0] / c.s.size[1]), more: c.s.more.length })).filter((o) => o.text); // no height: the box is closed
    all.forEach((o) => {
      const spare = o.left - o.text - o.step;
      o.fit = spare >= (o.more ? 210 : 60) ? "roomy" : spare >= (o.more ? 136 : 12) ? "" : spare >= (o.more ? 70 : 12) ? "tight" : "snug";
      if (o.fit) o.c.info.classList.add(o.fit);
      if (o.fit === "snug") o.c.info.classList.add("tight");
    });
    all.map((o) => ({ ...o, ...size(o.c) })).forEach((o) => {
      const strip = !o.more ? 12 : { roomy: 158, tight: 70, snug: 58 }[o.fit] || 136;
      o.c.el.style.setProperty("--need", `${room - o.left - w / (o.c.s.size[0] / o.c.s.size[1]) + o.text + o.step + strip}px`);
    });
    kick();
  }

  window.BO26 = { glide, inOut, softOut, moving: () => on, lastPhoto: () => stepTo(S.length - 1, "back") }; // for the year in numbers

  [...rail.children].forEach((a, i) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      jumpTo(i);
    });
  });

  if (startLink && S[0]) {
    startLink.addEventListener("click", (e) => {
      e.preventDefault();
      jumpTo(0);
    });
  }

  function render(c) {
    const p = c.p, st = c.s.stage;
    const [i0, i1, o0, o1] = { "animated-subject": [-.45, .05, .17, .24], "timelapse-sky": [-.15, .14, .90, .99] }[st.type] || (phone.matches ? [-.8, -.1, .44, .62] : [-.5, .28, .44, .66]); // on a phone the whole photo is in view early, so its title settles sooner
    depth(c, p);
    {
      const a = ramp(p, i0, i1), e = ramp(p, o0, o1), show = a > 0 && e < 1;
      c.big.style.visibility = show ? "visible" : "hidden";
      if (show || c.was) ACTS[st.act](c, a, e, p);
      c.was = show;
      if (c.p < -.6 || c.p > 1.6) c.force = false;
      wait(c, show && e < .6 && !c.force);
    }
    if (st.type === "animated-subject") {
      const z = ease(ramp(p, .18, .31)) * (1 - ease(ramp(p, .88, 1)));
      c.cam.style.transform = `translate3d(0,${(st.zoom.y * z).toFixed(3)}%,0) scale(${(1 + (st.zoom.scale - 1) * z).toFixed(4)})`;
      const f = (st.frames.count - 1) * (ease(ramp(p, .3, .56)) - ease(ramp(p, .62, .85)));
      const ok = draw(c, clamp(f, 0, st.frames.count - 1)), v = ok ? ramp(p, .26, .29) * (1 - ramp(p, .86, .89)) : 0;
      c.cv.style.opacity = v.toFixed(3);
      if (c.note) c.note.classList.toggle("on", v > .5);
    }
    if (st.type === "timelapse-sky") {
      const F = st.frames, f = p < .42 ? ramp(p, .04, .42) * (F.cut - 1) : F.cut - 1 + ramp(p, .42, .84) * (F.count - F.cut);
      const ok = draw(c, f), end = ease(ramp(p, .84, .95));
      c.cv.style.opacity = ok ? (1 - end).toFixed(3) : 0; c.photo.style.opacity = !ok || end > 0 ? 1 : 0; // ends on the original photo
      c.photo.style.zIndex = 1; c.cv.style.zIndex = 2; c.big.style.zIndex = 3;
    }
  }
  function tick() {
    raf = 0; if (!on) return;
    const vh = innerHeight; let busy = false, best = -1;
    S.forEach((c, i) => {
      const r = c.el.getBoundingClientRect(), run = r.height - vh;
      if (r.top < vh * 2 && r.bottom > -vh) ask(c);
      if (r.top < vh * .5 && r.bottom > vh * .5) best = i;
      c.cam.style.visibility = r.top > vh * 1.6 || r.bottom < -vh * .6 ? "hidden" : "";
      if (r.top > vh || r.bottom < 0) { resetOffscreen(c); return; }
      const to = r.top > 0 ? -r.top / vh : r.bottom < vh ? 1 + (vh - r.bottom) / vh : clamp(-r.top / run);
      if (c.p === null) c.p = to;
      c.p += (to - c.p) * .13; if (Math.abs(to - c.p) < .0005) c.p = to; else busy = true;
      c.mx += (c.tx - c.mx) * .09; if (Math.abs(c.tx - c.mx) < .003) c.mx = c.tx; else busy = true;
      c.my += (c.ty - c.my) * .09; if (Math.abs(c.ty - c.my) < .003) c.my = c.ty; else busy = true;
      render(c);
    });
    mark(best); if (busy) kick();
  }
  const kick = () => { if (!raf && on) raf = requestAnimationFrame(tick); };
  function mark(i) {
    if (i === now) return; now = i;
    S.forEach((c, k) => k === i ? c.link.setAttribute("aria-current", "true") : c.link.removeAttribute("aria-current"));
    if (i >= 0 && !open && on) blink(infos[i]);
    if (sheet.matches) [i - 1, i + 1].forEach((k) => S[k] && S[k].stage.querySelectorAll("img").forEach((im) => { im.loading = "eager"; })); // so the next photo is ready before it slides in
  }
  S.forEach((c) => {
    c.stage.addEventListener("pointermove", (e) => {
      if (!mouse.matches) return;
      const rect = c.stage.getBoundingClientRect();
      c.tx = rect.width ? clamp(((e.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1) : 0;
      c.ty = rect.height ? clamp(((e.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1) : 0;
      kick();
    });
    c.stage.addEventListener("pointerleave", () => { c.tx = 0; c.ty = 0; kick(); });
  });

  /* ---------- controls ---------- */
  function setMotion(v) {
    const keep = now >= 0 ? S[now].el : null; on = v;
    if (!v) stopGlide();
    root.classList.toggle("calm", !v); $("#motion").setAttribute("aria-pressed", !v); $("#motion").textContent = v ? "Pause motion" : "Play motion";
    if (!v) S.forEach((c) => {
      wait(c, false);
      if (c.note) c.note.classList.remove("on");
      for (const el of [c.photo, c.cam, c.subject, c.front, c.plate, c.clean, c.trails, c.blimp, c.reflect]) if (el) { el.style.transform = ""; el.style.opacity = ""; el.style.filter = ""; el.style.visibility = ""; el.style.maskImage = ""; el.style.webkitMaskImage = ""; }
    });
    if (keep) keep.scrollIntoView({ behavior: "instant" }); kick();
  }
  $("#motion").onclick = () => setMotion(!on);
  $("#layers").onclick = (e) => { const v = root.classList.toggle("apart"); e.currentTarget.setAttribute("aria-pressed", v); };
  reduce.addEventListener("change", (e) => setMotion(!e.matches));
  addEventListener("scroll", () => { updateProgress(); if (on) kick(); else { const m = innerHeight / 2; mark(S.findIndex((c) => { const r = c.el.getBoundingClientRect(); return r.top < m && r.bottom > m; })); } }, { passive: true });
  addEventListener("resize", () => { S.forEach((c) => { if (c.s.stage.orbit) setArc(c); }); updateProgress(); kick(); clearTimeout(fitting); fitting = setTimeout(fitSheets, 120); });
  const arcs = () => { S.forEach((c) => { if (c.s.stage.orbit && c.L.length) setArc(c); }); fitSheets(); kick(); };
  arcs(); if (document.fonts) document.fonts.ready.then(arcs);
  updateProgress(); setInfo(open); setMotion(on);
})();
