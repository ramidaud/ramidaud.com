/* The year in numbers. Counted from Rami's Lightroom catalog (his own frames, Jan. 1 to Nov. 25, 2026)
   and the like counts on his Instagram profile (Dec. 23, 2026). Drawn by the scroll: nothing moves while the page is still. */
(function () {
  "use strict";
  const host = document.getElementById("year"); if (!host) return;
  const Y = {
    total: 62324, shootDays: 108,
    days: [189,17,0,0,0,2709,0,0,0,0,395,0,0,37,0,0,0,0,0,0,0,0,94,0,0,0,527,0,813,494,0,0,107,268,0,847,0,0,0,0,0,0,79,379,10,0,103,0,0,0,0,569,0,0,0,0,0,309,0,0,0,0,263,0,37,0,0,0,0,0,0,0,2999,0,0,921,0,0,0,0,0,0,180,104,73,215,726,0,436,0,28,0,107,111,0,0,0,0,21,25,0,0,108,0,375,220,306,0,0,346,163,759,0,1519,0,0,0,0,1060,451,195,2118,1042,1026,0,0,1733,38,1145,0,0,0,430,0,998,0,502,421,598,0,0,0,0,0,0,0,0,175,124,0,0,136,0,1869,0,693,0,0,0,0,0,3,0,0,0,0,0,0,530,0,0,0,219,575,145,284,233,339,0,0,0,0,0,0,0,0,0,0,0,0,0,2128,0,145,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,44,0,0,0,0,0,675,518,1406,0,0,0,0,75,149,0,0,0,0,95,0,1503,0,901,0,0,0,1354,959,3540,0,233,0,0,335,0,0,0,0,0,0,549,0,0,0,0,108,0,0,117,0,0,0,0,0,0,0,645,0,0,0,0,0,0,999,242,0,0,0,0,0,0,0,0,0,0,954,397,0,3154,0,0,338,331,593,29,0,106,426,0,52,7,0,0,0,0,0,0,0,0,0,0,125,2294,0,0,0,0,0,0,899,0,0,417,0,0,193,218,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    glass: [[14, 3547], [24, 16648], [35, 2751], [70, 6543], [105, 1541], [135, 1340], [200, 5474], [300, 3564], [400, 950]],
    stops: [["1.4", 883], ["2", 796], ["2.8", 28825], ["4", 7981], ["5.6", 3251], ["8", 4167], ["11", 629], ["16", 125], ["22", 226]],
    iso: [["64", 6192], ["100", 4999], ["200", 5154], ["400", 5949], ["800", 8156], ["1600", 11668], ["3200", 10477], ["6400", 6136], ["12.8K", 1841], ["25.6K", 1752]],
    auto: ["64", "100", "200", "400", "640", "800", "1000", "1250", "1600", "2000", "3200", "6400", "12800", "25600", "64000"],
    cams: [["Nikon Z 9", 39054], ["Nikon Z 7II", 18919], ["Nikon Z6III", 2881], ["Nikon Z 8", 788], ["Nikon Z 6II", 447], ["Nikon D3", 100], ["iPhone 17 Pro Max", 97], ["Fujifilm X-Pro3", 38]],
    words: [["Commencement", 4928], ["Fundraisers", 4247], ["Fashion", 3526], ["Rockets", 3478], ["Weddings", 3154], ["Medicine", 2942], ["Architecture", 2886], ["Flight", 2860], ["3D capture", 2294], ["May 4", 2003]],
    hours: [1319, 17, 0, 0, 0, 0, 6, 422, 458, 2862, 6286, 7021, 4744, 4344, 3926, 2198, 5487, 3520, 3685, 3610, 4518, 3631, 2561, 1709],
    light: [["66 min 16 s", "One star trail time-lapse at the observatory, 497 frames", 1, 3976], ["28 min 24 s", "One fireworks time-lapse, 1,411 frames", .62, 1704], ["19 min 15 s", "The other 60,416 frames", .34, 1155]],
    picks: [[62324, "frames made"], [4771, "rated three stars or higher"], [357, "rated four or five"], [107, "rated five"], [24, "on this page"]],
    liked: [
      [158, "Abdallah graduates from Duquesne", "Dec. 19", "DhJMejXncJ6"],
      [141, "The Nikon Shootout in Ann Arbor", "June 24", "DZ_HLynjW1o"],
      [121, "Pete Kovach and the Goodyear Blimp", "Oct. 28", "DfDt5lfjUxc"],
      [111, "Michigan Stadium from a helicopter", "June 26", "DaD1X5oM2wC"],
      [95, "Daffodils on the hill, May 4", "May 4", "DX7uykvDy0u"]]
  };
  const n = (v) => Math.round(v).toLocaleString("en-US");
  const MON = ["Jan.", "Feb.", "March", "April", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];
  const day = (i) => { const d = new Date(2026, 0, 1 + i); return `${MON[d.getMonth()]} ${d.getDate()}`; };
  const top = Math.max(...Y.days), hi = Math.max(...Y.hours);
  const monthly = MON.map((m, k) => `${m} ${n(Y.days.reduce((a, v, i) => a + (new Date(2026, 0, 1 + i).getMonth() === k ? v : 0), 0))}`).join(", ");
  const rest = `${day(Y.days.indexOf(top))}: ${n(top)} frames, the most in one day. A charity night and a time-lapse of its fireworks.`;
  /* phone arrows, the same as under the photos. The names here are also the order of the posters */
  const ORDER = { frames: "Frames", glass: "Focal length", stops: "F-stop", iso: "ISO", auto: "Rami auto", cams: "Cameras", words: "Keywords", hours: "Busiest hour", light: "Exposure time", picks: "The picks", liked: "Most liked" };
  const keys = Object.keys(ORDER), arrow = (d) => `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d < 0 ? "M12.5 8h-9M7.5 4l-4 4 4 4" : "M3.5 8h9M8.5 4l4 4-4 4"}"/></svg>`;
  const nav = (k) => {
    const i = keys.indexOf(k), name = (j) => j < 0 ? ["Back to", "Photographs"] : j >= keys.length ? ["Last", "How it was made"] : [`${j + 1} of ${keys.length}`, ORDER[keys[j]]];
    const cell = (j, d) => { const [a, b] = name(j); return `<button type="button" class="${d < 0 ? "back" : "on"}" data-y="${j}" aria-label="${d < 0 ? "Previous" : "Next"}: ${b}">${d < 0 ? arrow(d) : ""}<span><small>${a}</small><b>${b}</b></span>${d > 0 ? arrow(d) : ""}</button>`; };
    return `<nav class="step" aria-label="Move through the year in numbers">${cell(i - 1, -1)}${cell(i + 1, 1)}</nav>`;
  };
  const shell = (k, kick, head, cls, sub, body) => `<section class="yr" data-k="${k}" aria-label="${kick}"><div class="yp"><p class="yk">${kick}</p>${head(cls)}${sub}${body}${nav(k)}</div></section>`;
  const H = (fin, live) => (cls) => `<h2 class="yh${cls}"><span class="vh">${fin}</span><span aria-hidden="true"${live ? ` data-count="${live}"` : ""}>${fin}</span></h2>`;

  const rad = (h, r) => { const a = (h + .5) / 24 * Math.PI * 2; return [(150 + Math.sin(a) * r).toFixed(1), (150 - Math.cos(a) * r).toFixed(1)]; };
  const dots = Array.from({ length: 623 }, (_, i) => `<circle cx="${i % 35 * 10 + 5}" cy="${Math.floor(i / 35) * 10 + 5}" r="3.7"${i < 48 ? ' class="k"' : ""}/>`).join("");

  /* a nine-bladed opening, and the segment digits of a camera's top display */
  const iris = `<svg viewBox="-50 -50 100 100" aria-hidden="true"><polygon points="${Array.from({ length: 9 }, (_, i) => { const a = i / 9 * Math.PI * 2 + .2; return `${(Math.cos(a) * 50).toFixed(1)},${(Math.sin(a) * 50).toFixed(1)}`; }).join(" ")}"/></svg>`;
  const SEG = { a: "4,0 26,0 22,5 8,5", b: "27,1 30,4 30,23 27.5,25.5 25,23 25,6", c: "27.5,26.5 30,29 30,48 27,51 25,46 25,29", d: "4,52 26,52 22,47 8,47", e: "2.5,26.5 5,29 5,46 3,51 0,48 0,29", f: "3,1 5,6 5,23 2.5,25.5 0,23 0,4", g: "5.5,23.8 24.5,23.8 27,26 24.5,28.2 5.5,28.2 3,26" };
  const LIT = { 0: "abcdef", 1: "bc", 2: "abdeg", 3: "abcdg", 4: "bcfg", 5: "acdfg", 6: "acdefg", 7: "abc", 8: "abcdefg", 9: "abcdfg", F: "aefg", " ": "" };
  const lcd = (txt, id = "") => { let x = 0; const out = [...txt].map((ch) => { if (ch === "." || ch === "/") { const o = ch === "." ? `<rect x="${x - 4}" y="47" width="5" height="5" class="lit"/>` : `<polygon points="${x + 14},0 ${x + 19},0 ${x + 5},52 ${x},52" class="lit"/>`; x += ch === "." ? 5 : 25; return o; }
    const o = `<g transform="translate(${x} 0)">${Object.keys(SEG).map((k) => `<polygon points="${SEG[k]}" data-s="${k}"${LIT[ch].includes(k) ? ' class="lit"' : ""}/>`).join("")}</g>`; x += 38; return o; }).join(""); return `<svg class="seg" viewBox="0 -1 ${x - 8} 54" preserveAspectRatio="xMinYMax meet"${id ? ` id="${id}"` : ""} aria-hidden="true">${out}</svg>`; };

  host.innerHTML =
    shell("frames", "The year in numbers", H(n(Y.total), Y.total), "",
      `<p class="ys">frames, made on ${Y.shootDays} different days.</p>`,
      `<div class="yv days"><svg viewBox="0 0 365 100" preserveAspectRatio="none" aria-hidden="true">${Y.days.map((v, i) => v ? `<rect x="${i + .08}" y="${(100 - v / top * 100).toFixed(2)}" width=".84" height="${(v / top * 100).toFixed(2)}" data-i="${i}"${v === top ? ' class="top"' : ""}/>` : "").join("")}</svg>
      <ol class="months" aria-hidden="true">${MON.map((m) => `<li>${m}</li>`).join("")}</ol><p class="vh">Frames by month: ${monthly}.</p>
      <div class="foot2"><p class="yn" id="day-read">${rest}</p><p class="yn">Rami's own frames in his Lightroom catalog, through Nov. 25, 2026.</p></div></div>`) +
    shell("glass", "Most used focal length", H("24mm"), "",
      `<p class="ys">More than one frame in four. The <span style="white-space:nowrap">24-70mm</span> zoom alone made 25,408 of the year's frames.</p>`,
      `<ol class="yv cols" aria-label="Frames at the nine most used focal lengths">${Y.glass.map(([f, v]) => `<li style="--v:${(v / 16648).toFixed(4)}"${f === 24 ? ' class="on"' : ""}><span>${n(v)}</span><i></i><b>${f}<span class="vh">mm</span></b></li>`).join("")}</ol>`) +
    shell("stops", "Most used f-stop", H("f/2.8"), "",
      `<p class="ys">${n(28825)} frames, 46 percent of the year. Next was f/4, with ${n(7981)}.</p>`,
      `<ol class="yv irises" aria-label="Frames at each full f-stop">${Y.stops.map(([f, v]) => `<li style="--d:${Math.sqrt(v / 28825).toFixed(4)}"${f === "2.8" ? ' class="on"' : ""}><i>${iris}</i><b>f/${f}</b><span>${n(v)}<span class="vh"> frames</span></span></li>`).join("")}</ol><p class="yn">The bigger the opening, the more frames. Full stops only. Not counted: 967 frames, nearly all of the moon, with no f-stop recorded.</p>`) +
    shell("iso", "Most used ISO", H("ISO 64"), " two",
      `<p class="ys">${n(4034)} frames at the cleanest setting. Half the year was made at ISO 1250 or higher, all the way up to 64,000.</p>`,
      `<ol class="yv cols grain" aria-label="Frames by ISO, grouped to the nearest full stop">${Y.iso.map(([f, v], i) => `<li style="--v:${(v / 11668).toFixed(4)};--g:${(i / 9).toFixed(3)}"${v === 11668 ? ' class="on"' : ""}><span>${n(v)}</span><i></i><b>${f}</b></li>`).join("")}</ol><p class="yn" style="margin-top:10px">Grouped to the nearest full stop. The last bar is 25,600 and up. The grain is drawn, not measured.</p>`) +
    shell("auto", "24mm, f/2.8, 1/250, auto ISO", H("Rami auto"), " two",
      `<p class="ys">${n(1140)} frames were made at exactly those settings, on 28 different days. The ISO did the rest, from 64 to 64,000.</p>`,
      `<div class="yv panel" role="img" aria-label="A camera's top display reading 1/250, f/2.8, 24mm, auto ISO."><div class="pan-a"><p><small>Shutter</small>${lcd("1/250")}</p><p><small>Aperture</small>${lcd("F2.8")}</p></div><div class="pan-b"><p><small>Lens, mm</small>${lcd("24")}</p><p><small>ISO auto</small>${lcd("64000", "auto-iso")}</p></div></div>`) +
    shell("cams", "Cameras used", H("8 cameras"), " two",
      `<p class="ys">The Nikon Z 9 made 63 percent of the year. The oldest, a Nikon D3 from 2007, still got ${n(100)} frames, three more than the phone.</p>`,
      `<ol class="yv rack">${Y.cams.map(([c, v]) => `<li style="--v:${(v / 39054).toFixed(5)}"><b>${c}</b><i></i><span>${n(v)}<span class="vh"> frames</span></span></li>`).join("")}</ol><p class="yn" style="margin-top:10px">Two Z 9 bodies are counted together.</p>`) +
    shell("words", "Most common keyword", H("Commencement"), " two",
      `<p class="ys">${n(4928)} frames carry it. Keywords are on ${n(49455)} of the year's ${n(Y.total)} frames.</p>`,
      `<ol class="yv words" aria-label="The next most common subjects, by frames">${Y.words.slice(1).map(([w, v]) => `<li style="--v:${(v / 4247).toFixed(4)}"><b>${w}</b><span>${n(v)}<span class="vh"> frames</span></span></li>`).join("")}</ol><p class="yn" style="margin-top:10px">Related keywords are counted together, and a frame can carry several.</p>`) +
    shell("hours", "Busiest hour", H("11 a.m."), " two",
      `<p class="ys">${n(hi)} frames were made between 11 and noon, more than in any other hour. Saturday was the busiest day of the week.</p>`,
      `<div class="yv"><svg viewBox="36 70 176 216" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Frames by hour of the day. The most, ${n(hi)}, came between 11 a.m. and noon. Almost none came between 1 and 7 a.m.">${Y.hours.map((v, h) => { const a = rad(h, 44), b = rad(h, 44 + v / hi * 88); return v ? `<line class="clk${v === hi ? " on" : ""}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" pathLength="1" stroke-dasharray="1 1"/>` : ""; }).join("")}
      <text class="clt" x="150" y="124" text-anchor="middle">Midnight</text><text class="clt" x="150" y="183" text-anchor="middle">Noon</text><text class="clt" x="189" y="153.5" text-anchor="end">6 a.m.</text><text class="clt" x="111" y="153.5">6 p.m.</text></svg></div>`) +
    shell("light", "Every exposure, added together", H("1 hr 54 min"), " two",
      `<p class="ys">That is how long the shutter was open all year. Most of it was two time-lapses.</p>`,
      `<div class="yv lightbar">${Y.light.map(([m, t, o, s]) => `<div style="--m:${s};--o:${o}"><i></i><p><b>${m}</b><span>${t}</span></p></div>`).join("")}</div>`) +
    shell("picks", "From the whole year to this page", H("24"), "",
      `<p class="ys">photographs made this page. That is one for every ${n(Y.total / 24)} frames.</p>`,
      `<div class="yv picks"><svg viewBox="0 0 350 180" preserveAspectRatio="xMinYMax meet" role="img" aria-label="623 dots, one for every 100 frames. 48 are bright: the frames rated three stars or higher.">${dots}</svg>
      <ol class="steps">${Y.picks.map(([v, t]) => `<li><b>${n(v)}</b><span>${t}</span></li>`).join("")}<li><span class="yn">One dot is 100 frames. The bright ones were rated three stars or higher.</span></li></ol></div>`) +
    shell("liked", "Most liked photo posts on Instagram", H("158 likes", 158), " two", "",
      `<div class="yv"><ol class="liked">${Y.liked.map(([v, t, d, id], i) => `<li><a href="https://www.instagram.com/p/${id}/" target="_blank" rel="noopener"><span>${v}</span><em>${t}<small>${d}, 2026</small></em><svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11l6-6M6 5h5v5"/></svg><span class="vh">(opens in a new window)</span><i style="--v:${(v / 158).toFixed(3)}"></i></a></li>`).join("")}</ol></div><p class="yn" style="margin-top:12px">Likes on @ramidaud as of Dec. 23, 2026.</p>`);

  /* ---------- hover a day to read it ---------- */
  const svg = host.querySelector(".days svg"), read = host.querySelector("#day-read"); let at = null;
  const pick = (e) => {
    const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 365; let best = null;
    svg.querySelectorAll("rect").forEach((r) => { const d = Math.abs(+r.dataset.i + .5 - x); if (!best || d < best[0]) best = [d, r]; });
    if (at) at.classList.remove("at"); at = best[1]; at.classList.add("at");
    read.textContent = `${day(+at.dataset.i)}: ${n(Y.days[at.dataset.i])} frames`;
  };
  svg.addEventListener("pointermove", pick); svg.addEventListener("pointerdown", pick);
  svg.addEventListener("pointerleave", () => { if (at) at.classList.remove("at"); at = null; read.textContent = rest; });

  /* ---------- the scroll draws each poster ---------- */
  const root = document.documentElement, clamp = (v) => Math.min(1, Math.max(0, v)), out = (t) => 1 - Math.pow(1 - clamp(t), 3);
  const P = [...host.querySelectorAll(".yr")].map((el) => ({
    el, k: el.dataset.k, p: -1, head: el.querySelector("[data-count]"), pane: el.querySelector(".yp"),
    bars: [...el.querySelectorAll(".days rect, .cols i, .irises i, .rack i, .words li, .clk, .lightbar i, .picks circle, .liked a > i")]
  }));
  const isoEl = host.querySelector("#auto-iso"); let isoWas = "";
  /* film grain for the ISO bars: one small tile, made once */
  { const t = document.createElement("canvas"); t.width = t.height = 160; const g = t.getContext("2d"), d = g.createImageData(160, 160); let r = 7;
    for (let i = 0; i < d.data.length; i += 4) { r = (r * 16807) % 2147483647; d.data[i + 3] = r % 256 < 118 ? 40 + r % 200 : 0; } g.putImageData(d, 0, 0); host.style.setProperty("--grain", `url(${t.toDataURL()})`); }
  function draw(c, p) {
    if (Math.abs(p - c.p) < .0005) return; c.p = p;
    const N = c.bars.length, spread = c.k === "light" ? .66 : .7;
    c.bars.forEach((b, i) => {
      const q = out((p - i / N * spread) / (1 - spread));
      if (c.k === "frames") { b.style.transform = q === 1 ? "" : `scaleY(${q})`; b.style.transformOrigin = "0 100px"; }
      else if (c.k === "glass" || c.k === "iso") b.style.transform = `scaleY(${q})`;
      else if (c.k === "stops") b.style.transform = q === 1 ? "" : `scale(${q}) rotate(${((1 - q) * 80).toFixed(1)}deg)`;
      else if (c.k === "hours") b.style.strokeDashoffset = 1 - q;
      else if (c.k === "words") { b.style.opacity = q; b.style.transform = q === 1 ? "" : `translateX(${(q - 1) * 60}px)`; }
      else if (c.k === "picks") b.style.visibility = p >= i / N * .9 ? "" : "hidden";
      else b.style.transform = `scaleX(${q})`;
    });
    if (c.k === "auto") { const v = Y.auto[Math.min(Y.auto.length - 1, Math.floor(clamp(p / .92) * Y.auto.length))].padStart(5, " "); if (v !== isoWas) { isoWas = v; [...isoEl.querySelectorAll("g")].forEach((g, i) => g.querySelectorAll("polygon").forEach((x) => x.classList.toggle("lit", LIT[v[i]].includes(x.dataset.s)))); } }
    if (c.head) { const v = n(+c.head.dataset.count * out(p / .85)); c.head.textContent = c.k === "liked" ? `${v} likes` : v; }
  }
  /* the arrows: the next poster slides over this one, then finishes drawing itself */
  host.addEventListener("click", (e) => {
    const b = e.target.closest("[data-y]"), G = window.BO26; if (!b || !G) return;
    const j = +b.dataset.y, i = b.classList.contains("on") ? j - 1 : j + 1, vh = innerHeight, y = (k) => host.offsetTop + P[k].el.offsetTop, rest = vh * .26;
    if (j < 0) return G.lastPhoto();
    const end = document.querySelector(".end"), last = j >= P.length, goal = last ? end.offsetTop - document.getElementById("bar").offsetHeight : y(j) + rest;
    if (!G.moving()) scrollTo({ top: goal, behavior: "instant" });
    else if (last) G.glide([[goal, 1400, G.inOut]]);
    else if (j > i) G.glide([[y(j) - vh, 60], [y(j), 1500, G.inOut], [goal, 900, G.softOut]]);
    else G.glide([[y(i), 150], [y(i) - vh, 1400, G.inOut], [goal, 60]]);
    if (!last) P[j].el.querySelector(j > i ? ".step .on" : ".step .back").focus({ preventScroll: true });
  });

  let queued = false;
  function frame() {
    queued = false;
    const vh = innerHeight, calm = root.classList.contains("calm"), H0 = host.getBoundingClientRect();
    P.forEach((c) => {
      const w = c.el.getBoundingClientRect().top;
      if (w > vh * 1.2 || w < -vh * 2.7) { if (w < 0) draw(c, 1); else if (!calm) draw(c, 0); else draw(c, 1); return; }
      draw(c, calm ? 1 : clamp((vh * .55 - w) / (vh * .8)));
    });
    root.classList.toggle("in-year", H0.top < vh * .5 && H0.bottom > vh * .5);
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
  let was = root.classList.contains("calm");
  new MutationObserver(() => { const v = root.classList.contains("calm"); if (v !== was) { was = v; P.forEach((c) => { c.p = -1; }); ask(); } }).observe(root, { attributes: true, attributeFilter: ["class"] });
  frame();
})();
