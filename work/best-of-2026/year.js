/* The year in numbers. Counted from Rami's Lightroom catalog (his own frames, Jan. 1 to Nov. 25, 2026)
   and the like counts on his Instagram profile (Dec. 23, 2026). Drawn by the scroll: nothing moves while the page is still. */
(function () {
  "use strict";
  const host = document.getElementById("year"); if (!host) return;
  const Y = {
    total: 62324, shootDays: 108,
    days: [189,17,0,0,0,2709,0,0,0,0,395,0,0,37,0,0,0,0,0,0,0,0,94,0,0,0,527,0,813,494,0,0,107,268,0,847,0,0,0,0,0,0,79,379,10,0,103,0,0,0,0,569,0,0,0,0,0,309,0,0,0,0,263,0,37,0,0,0,0,0,0,0,2999,0,0,921,0,0,0,0,0,0,180,104,73,215,726,0,436,0,28,0,107,111,0,0,0,0,21,25,0,0,108,0,375,220,306,0,0,346,163,759,0,1519,0,0,0,0,1060,451,195,2118,1042,1026,0,0,1733,38,1145,0,0,0,430,0,998,0,502,421,598,0,0,0,0,0,0,0,0,175,124,0,0,136,0,1869,0,693,0,0,0,0,0,3,0,0,0,0,0,0,530,0,0,0,219,575,145,284,233,339,0,0,0,0,0,0,0,0,0,0,0,0,0,2128,0,145,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,44,0,0,0,0,0,675,518,1406,0,0,0,0,75,149,0,0,0,0,95,0,1503,0,901,0,0,0,1354,959,3540,0,233,0,0,335,0,0,0,0,0,0,549,0,0,0,0,108,0,0,117,0,0,0,0,0,0,0,645,0,0,0,0,0,0,999,242,0,0,0,0,0,0,0,0,0,0,954,397,0,3154,0,0,338,331,593,29,0,106,426,0,52,7,0,0,0,0,0,0,0,0,0,0,125,2294,0,0,0,0,0,0,899,0,0,417,0,0,193,218,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    glass: [[14, 3547], [24, 16648], [35, 2751], [70, 6543], [105, 1541], [135, 1340], [200, 5474], [300, 3564], [400, 950]],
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
  const shell = (k, kick, head, cls, sub, body) => `<section class="yr" data-k="${k}" aria-label="${kick}"><div class="yp"><p class="yk">${kick}</p>${head(cls)}${sub}${body}</div></section>`;
  const H = (fin, live) => (cls) => `<h2 class="yh${cls}"><span class="vh">${fin}</span><span aria-hidden="true"${live ? ` data-count="${live}"` : ""}>${fin}</span></h2>`;

  const rad = (h, r) => { const a = (h + .5) / 24 * Math.PI * 2; return [(150 + Math.sin(a) * r).toFixed(1), (150 - Math.cos(a) * r).toFixed(1)]; };
  const dots = Array.from({ length: 623 }, (_, i) => `<circle cx="${i % 35 * 10 + 5}" cy="${Math.floor(i / 35) * 10 + 5}" r="3.7"${i < 48 ? ' class="k"' : ""}/>`).join("");

  host.innerHTML =
    shell("frames", "The year in numbers", H(n(Y.total), Y.total), "",
      `<p class="ys">frames, made on ${Y.shootDays} different days.</p>`,
      `<div class="yv days"><svg viewBox="0 0 365 100" preserveAspectRatio="none" aria-hidden="true">${Y.days.map((v, i) => v ? `<rect x="${i + .08}" y="${(100 - v / top * 100).toFixed(2)}" width=".84" height="${(v / top * 100).toFixed(2)}" data-i="${i}"${v === top ? ' class="top"' : ""}/>` : "").join("")}</svg>
      <ol class="months" aria-hidden="true">${MON.map((m) => `<li>${m}</li>`).join("")}</ol><p class="vh">Frames by month: ${monthly}.</p>
      <div class="foot2"><p class="yn" id="day-read">${rest}</p><p class="yn">Rami's own frames in his Lightroom catalog, through Nov. 25, 2026.</p></div></div>`) +
    shell("glass", "Most used focal length", H("24mm"), "",
      `<p class="ys">More than one frame in four. The <span style="white-space:nowrap">24-70mm</span> zoom alone made 25,408 of the year's frames.</p>`,
      `<ol class="yv cols" aria-label="Frames at the nine most used focal lengths">${Y.glass.map(([f, v]) => `<li style="--v:${(v / 16648).toFixed(4)}"${f === 24 ? ' class="on"' : ""}><span>${n(v)}</span><i></i><b>${f}<span class="vh">mm</span></b></li>`).join("")}</ol>`) +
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
    bars: [...el.querySelectorAll(".days rect, .cols i, .clk, .lightbar i, .picks circle, .liked a > i")]
  }));
  const DARK = new Set(["frames", "liked"]);
  function draw(c, p) {
    if (Math.abs(p - c.p) < .0005) return; c.p = p;
    const N = c.bars.length, spread = c.k === "light" ? .66 : .7;
    c.bars.forEach((b, i) => {
      const q = out((p - i / N * spread) / (1 - spread));
      if (c.k === "frames") { b.style.transform = q === 1 ? "" : `scaleY(${q})`; b.style.transformOrigin = "0 100px"; }
      else if (c.k === "glass") b.style.transform = `scaleY(${q})`;
      else if (c.k === "hours") b.style.strokeDashoffset = 1 - q;
      else if (c.k === "picks") b.style.visibility = p >= i / N * .9 ? "" : "hidden";
      else b.style.transform = `scaleX(${q})`;
    });
    if (c.head) { const v = n(+c.head.dataset.count * out(p / .85)); c.head.textContent = c.k === "liked" ? `${v} likes` : v; }
  }
  let queued = false;
  function frame() {
    queued = false;
    const vh = innerHeight, calm = root.classList.contains("calm"), H0 = host.getBoundingClientRect(); let cover = null;
    P.forEach((c) => {
      const t = c.pane.getBoundingClientRect(), w = c.el.getBoundingClientRect().top;
      if (t.top < 40 && t.bottom > 40) cover = c;
      if (w > vh * 1.2 || w < -vh * 2.7) { if (w < 0) draw(c, 1); else if (!calm) draw(c, 0); else draw(c, 1); return; }
      draw(c, calm ? 1 : clamp((vh * .55 - w) / (vh * .8)));
    });
    root.classList.toggle("in-year", H0.top < vh * .5 && H0.bottom > vh * .5);
    root.style.setProperty("--bar-ink", cover && DARK.has(cover.k) ? "#0b0c0e" : "#fff");
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
  let was = root.classList.contains("calm");
  new MutationObserver(() => { const v = root.classList.contains("calm"); if (v !== was) { was = v; P.forEach((c) => { c.p = -1; }); ask(); } }).observe(root, { attributes: true, attributeFilter: ["class"] });
  frame();
})();
