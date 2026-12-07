/* Private stats page: signs in with a Supabase email link, reads live GoatCounter numbers through the
   site-stats edge function (Midlife Survivors project), and draws them. Every chart plays its entry once
   when its section comes into view, and again when the range changes. Background refreshes update in place. */
(function () {
  "use strict";
  var SB_URL = "https://pgxmvhabcgxvdnjtiect.supabase.co";
  var SB_KEY = "sb_publishable_zkBwMyrwywrriq0lJWTXTg_pIos5d5s";
  var FN = SB_URL + "/functions/v1/site-stats";
  /* "All time" starts where each site's records start: GoatCounter on ramidaud.com from Nov 24,
     the game's first counted run on Nov 1 (Eastern). */
  var SINCE = { rd: "2026-11-24", ms: "2026-11-01" };
  var REFRESH_MS = 120000;
  var TZ = "America/New_York";
  var NS = "http://www.w3.org/2000/svg";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  var NAMES = {"/": "Home page", "/sheet/practice": "AI in practice", "/sheet/top": "Back to the top", "/sheet/work-photography": "Work: Photography", "/sheet/projects": "Projects (old home)", "/sheet/story-snowflake": "Part 7: A Universe in a Snowflake", "/sheet/story-eclipse": "Eclipse Across America", "/sheet/story-cosmos": "Framing the Cosmos series", "/sheet/about": "About", "/framing-the-cosmos/ftc-005-you-probably-wont-get-it": "Part 5: You Probably Won’t Get It", "/sheet/work": "Work", "/sheet/work-motion": "Work: Motion & XR", "/sheet/work-projects": "Work: Projects", "/framing-the-cosmos/ftc-006-super-or-not-go-look": "Part 6: Super or Not, Go Look", "/sheet/photography": "Photography (old home)", "/sheet/story-proof": "Case file: Proof", "/sheet/camera": "Camera hub (old home)", "/midlife-survivors": "Midlife Survivors page", "/sheet/writing": "Writing (old home)", "/sheet/story-record": "The full record", "/sheet/glance": "About: At a glance", "/sheet/story-splat": "Gaussian splatting", "/sheet/work-writing": "Work: Writing", "/sheet/more": "More AI work", "/sheet/contact": "Contact", "/work/proof": "Proof (old page)", "/sheet/threads": "Threads (old home)", "/sheet/cosmos": "Cosmos (old home)", "/sheet/story-paper": "Senior paper", "/sheet/story-prologue": "Framing the Cosmos: Prologue", "/sheet/approach": "How I lead change", "/sheet/story-ace": "Case file: ACE", "/work/proof/demo": "Try Proof demo", "/sheet/proof": "Proof section", "/sheet/people": "About: People", "/sheet/story-ftc-006": "Part 6 (in site)", "/sheet/story-quote-kit": "Quote-checking kit", "/sheet/story-ftc-005": "Part 5 (in site)", "/guides/prompt-to-publish": "Prompt to Publish (old page)", "/sheet/record": "Record (old home)", "/sheet/work-motion-5-ways": "Moon explainer", "/sheet/ab-nasa": "About: NASA", "/guides": "Guides (old page)", "/sheet/story-contact": "Contact (story)", "/work/lightroom-archive": "Lightroom archive (old page)", "/framing-the-cosmos/ftc-002-the-accidental-masterpiece": "Part 2 (old page)"};
  var EVENTS = {"flight-plan-finished": "Finished the flight plan", "email-click": "Clicked your email", "contact-sent": "Sent the contact form", "download-Rami-Daud-Resume.pdf": "Downloaded your résumé", "quiz-picked-real": "Quote test: picked the real quote", "quiz-picked-fake": "Quote test: picked the fake quote"};
  var OUT = {"midlifesurvivors.com": "midlifesurvivors.com", "supercluster.com": "Supercluster", "theskepticsguide.org": "The Skeptics' Guide", "chrisgunn.com": "Chris Gunn", "andrewdolphphotography.com": "Andrew Dolph Photography", "esa.int": "ESA", "ramidaud.substack.com": "Substack"};

  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmt(n) { return Math.round(n).toLocaleString("en-US"); }
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function md(s) { var p = s.split("-"); return MON[+p[1] - 1] + " " + (+p[2]); }
  function etToday() { return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); }
  function etHour() { return +new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", hour12: false }).format(new Date()) % 24; }
  function daysSince(d) { return Math.round((Date.parse(etToday()) - Date.parse(d)) / 86400000) + 1; }
  function hr(h) { return (h % 12 || 12) + (h < 12 ? " AM" : " PM"); }
  function sum(a) { return a.reduce(function (s, v) { return s + v; }, 0); }

  function pageName(p) {
    if (NAMES[p]) return NAMES[p];
    var m = /^\/sheet\/(?:story-)?(.+)$/.exec(p);
    if (m) return m[1].replace(/-/g, " ").replace(/^./, function (c) { return c.toUpperCase(); });
    return p;
  }
  function eventName(e) {
    e = e.replace(/^\//, "");
    if (EVENTS[e]) return EVENTS[e];
    var m;
    if ((m = /^out-(.+)$/.exec(e))) return "Clicked out to " + (OUT[m[1]] || m[1]);
    if ((m = /^download-(.+)$/.exec(e))) return "Downloaded " + m[1];
    if ((m = /^quiz-picked-(.+)$/.exec(e))) return "Quote test: picked " + m[1];
    return e;
  }
  function refKind(name) {
    var n = (name || "").toLowerCase();
    if (!n || n === "(unknown)" || n === "(no data)") return ["Direct, apps or bookmarks", "direct"];
    if (/ramidaud\.(com|github\.io)/.test(n)) {
      var path = n.replace(/^.*?ramidaud\.(com|github\.io)/, "") || "/";
      var m = /framing-the-cosmos\/ftc-0*(\d+)/.exec(path);
      if (m) return ["Framing the Cosmos part " + m[1] + " link", "share"];
      if ((m = /^\/work\/([^/#?]+)/.exec(path))) return ["Work: " + m[1].replace(/-/g, " ") + " link", "share"];
      if (/ai-in-practice/.test(path)) return ["AI in practice link", "share"];
      if (/midlife-survivors/.test(path)) return ["Midlife Survivors page", "own"];
      return ["Your site " + path, "own"];
    }
    if (/google\./.test(n)) return ["Google", "search"];
    if (/bing\./.test(n)) return ["Bing", "search"];
    if (/duckduckgo/.test(n)) return ["DuckDuckGo", "search"];
    if (/facebook\.com/.test(n)) return ["Facebook", "social"];
    if (/instagram\.com|^ig$/.test(n)) return ["Instagram", "social"];
    if (/linkedin\.com|lnkd\.in/.test(n)) return ["LinkedIn", "social"];
    if (/threads\.(net|com)/.test(n)) return ["Threads", "social"];
    if (/bsky\./.test(n)) return ["Bluesky", "social"];
    if (/^(x\.com|t\.co|twitter\.com)/.test(n)) return ["X", "social"];
    return [name, "other"];
  }

  /* ---------- motion helpers ---------- */
  var tweens = {};
  function count(el, to, dec) {
    if (!el) return;
    dec = dec || 0;
    var from = parseFloat(el.getAttribute("data-v") || "0") || 0;
    el.setAttribute("data-v", to);
    var show = function (v) { el.textContent = dec ? v.toFixed(dec) : fmt(v); };
    cancelAnimationFrame(tweens[el.id]);
    if (reduce || from === to) { show(to); return; }
    var t0 = performance.now(), dur = 1400;
    (function step(t) {
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4);
      show(from + (to - from) * e);
      if (k < 1) tweens[el.id] = requestAnimationFrame(step);
    })(t0);
  }
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }) : null;
  function watch() {
    [].forEach.call(document.querySelectorAll(".sec"), function (s) { if (io) io.observe(s); else s.classList.add("in"); });
  }
  function replay() { // range changed: play every entry again
    [].forEach.call(document.querySelectorAll(".sec"), function (s) { s.classList.remove("in"); });
    requestAnimationFrame(function () { requestAnimationFrame(watch); });
  }

  /* ---------- auth ---------- */
  var sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  var site = location.hash === "#ms" ? "ms" : "rd", noun = "visit";
  var session = null, days = 7, timer = null, lastAt = 0, data = null, started = false, clockMode = "range", showAll = false, wantReplay = false;

  function showGate(msg) { $("#app").hidden = true; $("#gate").hidden = false; if (msg) $("#gmsg").textContent = msg; }
  function showApp() { $("#gate").hidden = true; $("#app").hidden = false; applySite(); if (!started) { started = true; watch(); } }

  /* ---------- which site ---------- */
  function applySite() {
    noun = site === "ms" ? "run" : "visit";
    [].forEach.call(document.querySelectorAll("[data-only]"), function (el) { el.hidden = el.getAttribute("data-only") !== site; });
    [].forEach.call(document.querySelectorAll("[data-ms]"), function (el) {
      if (!el.hasAttribute("data-rd")) el.setAttribute("data-rd", el.innerHTML);
      el.innerHTML = el.getAttribute(site === "ms" ? "data-ms" : "data-rd");
    });
    [].forEach.call(document.querySelectorAll("#site button"), function (b) { b.setAttribute("aria-pressed", b.dataset.site === site); });
    $("#kActCard").classList.toggle("act", site === "rd");
    document.title = (site === "ms" ? "Who's playing" : "Who's coming") + " · Rami Daud";
  }

  $("#signin").addEventListener("submit", async function (e) {
    e.preventDefault();
    $("#send").disabled = true; $("#gmsg").textContent = "Sending…";
    var r = await sb.auth.signInWithOtp({ email: $("#email").value.trim(), options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname } });
    $("#send").disabled = false;
    $("#gmsg").textContent = r.error ? "That didn't work: " + r.error.message : "Check your email for the sign-in link. It opens this page.";
  });
  $("#out").addEventListener("click", async function () { await sb.auth.signOut(); stop(); showGate("Signed out."); });
  sb.auth.onAuthStateChange(function (_e, s) {
    var had = !!session; session = s;
    if (s) { showApp(); if (location.hash.indexOf("access_token") > -1) history.replaceState(null, "", location.pathname); if (!had) { load(); start(); } }
    else { stop(); showGate(); }
  });

  /* ---------- data ---------- */
  /* The last good answer for each site and range is kept in this browser, so the page always has
     something to show: it paints the saved numbers at once, then fetches fresh ones, and keeps the
     saved ones on screen if GoatCounter or the network says no. */
  function saveKey(st, d) { return "rd-stats:" + st + ":" + d; }
  function saved(st, d) { try { var x = JSON.parse(localStorage.getItem(saveKey(st, d)) || "null"); return x && x.j && (x.j.site || "rd") === st ? x : null; } catch (e) { return null; } }
  function save(st, d, j) { try { localStorage.setItem(saveKey(st, d), JSON.stringify({ at: Date.now(), j: j })); } catch (e) {} }
  function ageText(ms) { var m = Math.round(ms / 60000); return m < 1 ? "just now" : m < 60 ? m + " min ago" : Math.round(m / 60) + " hr ago"; }
  function show(j, at) {
    data = j; lastAt = at; $("#main").classList.remove("wait");
    if (wantReplay) { prevAct = []; prevF = []; ["kTotal", "kToday", "kAvg", "kAct"].forEach(function (id) { $("#" + id).setAttribute("data-v", "0"); }); }
    render(j);
    if (wantReplay) { wantReplay = false; replay(); }
  }
  var stale = false;
  async function load() {
    if (!session) return;
    var d = days === "since" ? daysSince(SINCE[site]) : days, st = site, rangeKey = days;
    var keep = saved(st, d);
    if (keep && (!data || wantReplay)) { show(keep.j, keep.at); stale = true; }
    $("#ago").textContent = "Updating";
    try {
      var r = await fetch(FN + "?site=" + st + "&days=" + d, { headers: { Authorization: "Bearer " + session.access_token, apikey: SB_KEY } });
      var j = await r.json().catch(function () { return { error: "Bad answer (" + r.status + ")" }; });
      if (!r.ok) throw new Error(j.error || ("Error " + r.status));
      save(st, d, j);
      if (st !== site || rangeKey !== days) return; // the view changed while this was loading
      stale = false;
      show(j, Date.now());
      var part = (j.partial || (j.visits && j.visits.partial) || []);
      $("#err").hidden = !part.length; if (part.length) $("#err").textContent = "GoatCounter is busy, so " + part.join(", ") + " will fill in on the next refresh.";
      var lv = $("#live"); lv.classList.add("on"); lv.classList.remove("pulse"); void lv.offsetWidth; lv.classList.add("pulse");
      tick();
    } catch (e) {
      if (st !== site || rangeKey !== days) return;
      $("#err").hidden = false;
      if (data && lastAt) {
        stale = true;
        $("#err").textContent = "Showing the numbers from " + ageText(Date.now() - lastAt) + ". " + e.message;
        $("#live").classList.remove("on"); tick();
      } else {
        $("#err").textContent = "Couldn't load the numbers: " + e.message;
        $("#ago").textContent = "Not updated";
      }
    }
  }
  function tick() {
    if (!lastAt) return;
    var s = Math.round((Date.now() - lastAt) / 1000);
    $("#ago").textContent = (stale ? "Saved · from " : "Live · updated ") + (s < 10 ? "just now" : s < 60 ? s + " sec ago" : ageText(s * 1000));
  }
  function start() { stop(); timer = setInterval(function () { if (!document.hidden) load(); }, REFRESH_MS); }
  function stop() { if (timer) clearInterval(timer); timer = null; }
  setInterval(tick, 5000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden && session && Date.now() - lastAt > 30000) load(); });

  $("#site").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || b.dataset.site === site) return;
    site = b.dataset.site; history.replaceState(null, "", location.pathname + (site === "ms" ? "#ms" : ""));
    data = null; showAll = false; wantReplay = true; applySite(); $("#main").classList.add("wait"); load();
  });
  $("#range").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    [].forEach.call(this.querySelectorAll("button"), function (x) { x.setAttribute("aria-pressed", x === b); });
    days = b.dataset.days === "since" ? "since" : +b.dataset.days; showAll = false; wantReplay = true; load();
  });
  $("#refresh").addEventListener("click", function () { var b = this; b.classList.remove("spin"); void b.offsetWidth; b.classList.add("spin"); load(); });
  $("#clockMode").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    [].forEach.call(this.querySelectorAll("button"), function (x) { x.setAttribute("aria-pressed", x === b); });
    clockMode = b.dataset.m; if (data) { drawClock(data); var s = $("#s-when"); s.classList.remove("in"); requestAnimationFrame(function () { requestAnimationFrame(function () { s.classList.add("in"); }); }); }
  });
  $("#moreBtn").addEventListener("click", function () { showAll = !showAll; if (data) { drawPages(data); $("#s-read").classList.add("in"); } });
  var rz; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { if (data) drawSky(data.site === "ms" ? { range: data.range, daily: data.game.daily } : data); try { var oh = JSON.parse(localStorage.getItem("rd-history:v1") || "null"); if (oh && oldDone) drawOldChart(oh); } catch (e) {} }, 200); });

  /* ---------- render ---------- */
  function render(j) {
    if (j.site === "ms") return renderGame(j);
    loadOld();
    drawHero(j); drawSky(j); drawPages(j); drawClock(j); drawSources(j); drawPeople(j); drawActions(j);
  }

  function actions(j) {
    var ev = j.events || [], get = function (re) { return sum(ev.filter(function (e) { return re.test(e.path); }).map(function (e) { return e.count; })); };
    var asu = (j.campaigns || []).filter(function (c) { return /^asu/i.test(c.name); });
    return { email: get(/email-click/), contact: get(/contact-sent/), download: get(/download-/), asu: sum(asu.map(function (c) { return c.count; })), asuList: asu };
  }

  function drawHero(j) {
    var today = j.range.end, daily = j.daily || [];
    var t = daily.filter(function (d) { return d.day === today; })[0] || { n: 0, hourly: [] };
    var full = daily.filter(function (d) { return d.day !== today; });
    var avg = full.length ? sum(full.map(function (d) { return d.n; })) / full.length : 0;
    count($("#kTotal"), j.total);
    $("#kTotalD").innerHTML = j.range.days === 1 ? "today, Eastern time" : esc(md(j.range.start) + " to " + md(today));
    count($("#kToday"), t.n);
    var h = (t.hourly || [])[etHour()] || 0;
    $("#kTodayD").innerHTML = h ? "<b>" + h + "</b> this hour" : "quiet this hour";
    count($("#kAvg"), avg, avg && avg < 10 ? 1 : 0);
    $("#kAvgD").textContent = full.length ? "a day, over " + full.length + " full day" + (full.length > 1 ? "s" : "") : "pick a longer range";
    var a = actions(j), reached = a.email + a.contact + a.download + a.asu;
    count($("#kAct"), reached);
    $("#kActD").textContent = reached ? [a.email && a.email + " email", a.contact && a.contact + " form", a.download && a.download + " résumé", a.asu && a.asu + " ASU"].filter(Boolean).join(" · ") : "no emails, forms or downloads yet";
    var asu = $("#asu");
    if (a.asu) { asu.hidden = false; asu.querySelector("span").textContent = a.asu + " visit" + (a.asu > 1 ? "s" : "") + " from your ASU application links"; } else asu.hidden = true;
  }

  function drawSky(j) {
    var box = $("#skyChart"), daily = j.daily || [], today = j.range.end;
    if (!daily.length) { box.innerHTML = '<p class="empty">No data yet.</p>'; return; }
    var W = Math.max(300, box.clientWidth || 900), H = Math.max(220, Math.min(400, Math.round(window.innerHeight * 0.34)));
    var top = 26, bot = 30, n = daily.length, vals = daily.map(function (d) { return d.n; }), max = Math.max(1, Math.max.apply(null, vals));
    var bw = W / n, gap = Math.max(2, Math.min(10, bw * 0.18)), ph = H - top - bot;
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" style="height:' + H + 'px" role="img" aria-label="Visits by day, ' + esc(md(daily[0].day)) + " to " + esc(md(today)) + '">';
    var every = Math.ceil(n / Math.max(3, Math.floor(W / 64)));
    daily.forEach(function (d, i) {
      var h = ph * d.n / max, x = i * bw + gap / 2, y = top + ph - h, w = bw - gap;
      s += '<rect class="b' + (d.day === today ? " today" : "") + '" style="--i:' + i + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + Math.max(d.n ? 3 : 1, h).toFixed(1) + '" rx="' + Math.min(6, w / 3).toFixed(1) + '" data-d="' + d.day + '" data-n="' + d.n + '"/>';
      if (d.n && (n <= 16 || d.n === max || d.day === today)) s += '<text class="v" style="--i:' + i + '" x="' + (x + w / 2).toFixed(1) + '" y="' + (y - 8).toFixed(1) + '" text-anchor="middle">' + d.n + "</text>";
      if ((i % every === 0 && i < n - Math.ceil(every * 0.75)) || i === n - 1) s += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(d.day === today ? "Today" : md(d.day)) + "</text>";
    });
    if (n > 3) {
      var pts = [];
      vals.forEach(function (_, i) { var a = vals.slice(Math.max(0, i - 6), i + 1); pts.push(((i + .5) * bw).toFixed(1) + "," + (top + ph - ph * sum(a) / a.length / max).toFixed(1)); });
      s += '<polyline class="avg" points="' + pts.join(" ") + '"/>';
    }
    box.innerHTML = s + "</svg>";
    $("#skyNote").textContent = n > 3 ? "Dashed line: 7-day average" : "";
    var tip = $("#skyTip");
    box.onmousemove = function (e) {
      var r = e.target.closest && e.target.closest("rect"); if (!r) { tip.classList.remove("on"); return; }
      var bb = r.getBoundingClientRect(), pb = $("#sky").getBoundingClientRect();
      tip.textContent = md(r.dataset.d) + ": " + r.dataset.n + " " + noun + (r.dataset.n === "1" ? "" : "s");
      tip.style.left = (bb.left + bb.width / 2 - pb.left) + "px"; tip.style.top = (bb.top - pb.top - 8) + "px"; tip.classList.add("on");
    };
    box.onmouseleave = function () { tip.classList.remove("on"); };
  }

  function drawPages(j) {
    var pages = (j.pages || []).slice().sort(function (a, b) { return b.count - a.count; });
    var list = showAll ? pages : pages.slice(0, 10), max = pages.length ? pages[0].count : 1;
    $("#readNote").textContent = pages.length ? pages.length + (j.morePages ? "+" : "") + " pages and sections read. Lines show each one day by day." : "";
    $("#race").innerHTML = list.length ? list.map(function (p, i) {
      var series = (p.daily || []).map(function (d) { return d.n; });
      var isNew = series.length > 2 && series.slice(0, -1).every(function (v) { return !v; }) && series[series.length - 1] > 0;
      return '<li style="--i:' + Math.min(i, 12) + '"><span class="rk">' + String(i + 1).padStart(2, "0") + '</span><span class="nm">' + esc(pageName(p.path)) + (isNew ? '<span class="new">New today</span>' : "") + '<span class="pt">' + esc(p.path) + '</span></span><span class="sp">' + spark(series) + '</span><span class="ct">' + fmt(p.count) + '</span><span class="tr"><i style="--w:' + (100 * p.count / max).toFixed(1) + '%"></i></span></li>';
    }).join("") : '<li><span></span><span class="empty">No page views in this range yet.</span></li>';
    var mb = $("#moreBtn"); mb.hidden = pages.length <= 10; mb.textContent = showAll ? "Show top 10" : "Show all " + pages.length + " pages";
  }
  function spark(v) {
    if (v.length < 2) return "";
    var W = 120, H = 36, max = Math.max(1, Math.max.apply(null, v));
    var pts = v.map(function (n, i) { return [(i * (W - 4) / (v.length - 1) + 2).toFixed(1), (H - 3 - (H - 6) * n / max).toFixed(1)]; });
    var last = pts[pts.length - 1];
    return '<svg viewBox="0 0 ' + W + " " + H + '" aria-hidden="true"><path pathLength="400" d="M' + pts.map(function (p) { return p.join(","); }).join(" L") + '"/><circle cx="' + last[0] + '" cy="' + last[1] + '" r="2.6"/></svg>';
  }

  function drawClock(j) {
    if (j.site === "ms") j = { range: j.range, daily: j.game.daily };
    var today = j.range.end, daily = j.daily || [], hours = new Array(24).fill(0);
    daily.forEach(function (d) { if (clockMode === "today" && d.day !== today) return; (d.hourly || []).forEach(function (v, h) { if (h < 24) hours[h] += v || 0; }); });
    var tot = sum(hours), max = Math.max(1, Math.max.apply(null, hours)), peak = hours.indexOf(Math.max.apply(null, hours)), now = etHour();
    var C = 300, r0 = 92, r1 = 280, s = '<svg viewBox="0 0 600 600" role="img" aria-label="Visits by hour of day. Busiest hour ' + hr(peak) + '.">';
    s += '<circle class="ring" cx="300" cy="300" r="' + r0 + '"/><circle class="ring" cx="300" cy="300" r="' + ((r0 + r1) / 2) + '" stroke-dasharray="2 6"/><circle class="ring" cx="300" cy="300" r="' + r1 + '" stroke-dasharray="2 6"/>';
    hours.forEach(function (v, h) {
      var a0 = (h * 15 - 90 + 1.2) * Math.PI / 180, a1 = ((h + 1) * 15 - 90 - 1.2) * Math.PI / 180;
      var r = r0 + 6 + (r1 - r0 - 6) * (v / max);
      if (!v) r = r0 + 4;
      var p = function (rr, a) { return (C + rr * Math.cos(a)).toFixed(1) + "," + (C + rr * Math.sin(a)).toFixed(1); };
      var cls = "w" + (v && h === peak ? " pk" : "") + (clockMode === "today" && h === now ? " now" : "");
      s += '<path class="' + cls + '" style="--i:' + h + '" d="M' + p(r0 + 2, a0) + " L" + p(r, a0) + " A" + r.toFixed(1) + "," + r.toFixed(1) + " 0 0 1 " + p(r, a1) + " L" + p(r0 + 2, a1) + " A" + (r0 + 2) + "," + (r0 + 2) + ' 0 0 0 ' + p(r0 + 2, a0) + 'Z"><title>' + hr(h) + ": " + v + "</title></path>";
    });
    [[0, "12a"], [6, "6a"], [12, "12p"], [18, "6p"]].forEach(function (q) {
      var a = (q[0] * 15 - 90) * Math.PI / 180; s += '<text x="' + (C + (r0 - 22) * Math.cos(a)).toFixed(1) + '" y="' + (C + (r0 - 22) * Math.sin(a)).toFixed(1) + '">' + q[1] + "</text>";
    });
    s += '<line class="hand" style="--a:' + ((now + .5) * 15 - 90) + 'deg" x1="300" y1="300" x2="' + (300 + r0 - 34) + '" y2="300"/>';
    s += '<text class="c1" x="300" y="292" style="font-size:' + (fmt(tot).length > 4 ? 44 : fmt(tot).length > 3 ? 52 : 64) + 'px">' + fmt(tot) + '</text><text class="c2" x="300" y="330">' + (clockMode === "today" ? "TODAY" : "IN RANGE") + "</text></svg>";
    $("#clockChart").innerHTML = s;

    // facts beside the clock
    var dayPart = [[5, 12, "mornings"], [12, 17, "afternoons"], [17, 22, "evenings"], [22, 29, "late nights"]].map(function (b) {
      var n = 0; for (var h = b[0]; h < b[1]; h++) n += hours[h % 24]; return { n: n, name: b[2] };
    }).sort(function (a, b) { return b.n - a.n; })[0];
    var work = 0; for (var h = 9; h < 17; h++) work += hours[h];
    $("#facts").innerHTML = tot ? [
      '<div class="fact rv" style="--i:1"><span class="lbl">Busiest hour</span><span class="v">' + hr(peak).replace(" ", "&nbsp;") + '</span><span class="d">' + fmt(hours[peak]) + " " + noun + (hours[peak] === 1 ? "" : "s") + " in that hour" + (clockMode === "range" ? " across the range" : " today") + ".</span></div>",
      '<div class="fact rv" style="--i:2"><span class="lbl">Mostly</span><span class="v"><em>' + dayPart.name + '</em></span><span class="d">' + Math.round(100 * dayPart.n / tot) + "% of " + noun + "s.</span></div>",
      '<div class="fact rv" style="--i:3"><span class="lbl">Work hours, 9 to 5</span><span class="v">' + Math.round(100 * work / tot) + '%</span><span class="d">of ' + noun + 's land on the working day.</span></div>'
    ].join("") : '<p class="empty">No ' + noun + 's ' + (clockMode === "today" ? "yet today." : "in this range.") + "</p>";
  }

  var TONES = ["#f2f1ec", "#c9ccd1", "#8d929a", "#5f646c", "#3a3f47"];
  function drawSources(j) {
    var groups = { direct: { name: "Direct, apps or bookmarks", n: 0, note: "Typed in, a saved link, or an app that hides where it came from" }, share: { name: "Shared links", n: 0, note: "Your share pages, opened from a post or a message" }, social: { name: "Social", n: 0, note: "Facebook, Instagram, LinkedIn and friends" }, search: { name: "Search", n: 0, note: "Google, Bing, DuckDuckGo" }, own: { name: "Your other pages", n: 0, note: "Midlife Survivors and other pages on your site" }, other: { name: "Other sites", n: 0, note: "Anyone else linking to you" } };
    var named = {};
    (j.referrers || []).forEach(function (r) { var k = refKind(r.name); groups[k[1]].n += r.count; named[k[0]] = named[k[0]] || { name: k[0], kind: k[1], count: 0 }; named[k[0]].count += r.count; });
    var gs = Object.keys(groups).map(function (k) { return groups[k]; }).filter(function (g) { return g.n; }).sort(function (a, b) { return b.n - a.n; });
    var tot = sum(gs.map(function (g) { return g.n; })) || 1;
    gs.forEach(function (g, i) { g.c = TONES[Math.min(i, TONES.length - 1)]; });
    var st = $("#stack");
    st.setAttribute("aria-label", gs.map(function (g) { return g.name + " " + Math.round(100 * g.n / tot) + "%"; }).join(", "));
    st.innerHTML = gs.map(function (g) { return '<i style="--f:' + g.n + ';--c:' + g.c + '" title="' + esc(g.name + ": " + g.n) + '"></i>'; }).join("");
    $("#legend").innerHTML = gs.map(function (g, i) { return '<div class="rv" style="--c:' + g.c + ";--i:" + i + '"><span class="v">' + fmt(g.n) + '<span class="p">' + Math.round(100 * g.n / tot) + '%</span></span><span class="n"><b>' + esc(g.name) + "</b><br>" + esc(g.note) + "</span></div>"; }).join("") || '<p class="empty">No sources yet.</p>';
    var list = Object.keys(named).map(function (k) { return named[k]; }).filter(function (r) { return r.kind !== "direct"; }).sort(function (a, b) { return b.count - a.count; });
    $("#refs").innerHTML = bars(list.map(function (r) { return { name: r.name, count: r.count, tag: { share: "shared", social: "social", search: "search" }[r.kind] }; }), 8, "Only direct visits so far.");
    $("#locs").innerHTML = bars((j.locations || []).map(function (l) { return { name: l.name, count: l.count }; }), 8, "No countries yet.");
  }
  function bars(rows, limit, empty) {
    if (!rows.length) return '<p class="empty">' + empty + "</p>";
    var max = Math.max.apply(null, rows.map(function (r) { return r.count; })) || 1;
    return rows.slice(0, limit).map(function (r, i) {
      return '<div class="hb" style="--i:' + i + '"><span class="n">' + esc(r.name) + (r.tag ? "<small>" + r.tag + "</small>" : "") + '</span><span class="c">' + fmt(r.count) + '</span><span class="t"><i style="--w:' + (100 * r.count / max).toFixed(1) + '%"></i></span></div>';
    }).join("");
  }

  var INK = ["#1d1d1f", "#5d5d63", "#9a9aa1", "#c4c4ca"];
  function drawPeople(j) {
    var SZ = { "Phones": "Phones", "Tablets and large phones": "Tablets", "Computer monitors": "Computers", "Computer monitors larger than HD": "Large monitors" };
    drawDots((j.sizes || []).filter(function (s) { return s.count && SZ[s.name]; }).map(function (s) { return { name: SZ[s.name], n: s.count }; }));
    $("#systems").innerHTML = bars((j.systems || []).map(function (s) { return { name: s.name, count: s.count }; }), 5, "None yet.");
    $("#browsers").innerHTML = bars((j.browsers || []).map(function (s) { return { name: s.name, count: s.count }; }), 5, "None yet.");
  }
  function drawDots(rows) {
    rows = rows.slice().sort(function (a, b) { return b.n - a.n; });
    var tot = sum(rows.map(function (r) { return r.n; }));
    // largest remainder to 100 dots
    var alloc = rows.map(function (r) { var x = tot ? 100 * r.n / tot : 0; return { r: r, k: Math.floor(x), f: x - Math.floor(x) }; });
    var left = 100 - sum(alloc.map(function (a) { return a.k; }));
    alloc.slice().sort(function (a, b) { return b.f - a.f; }).slice(0, tot ? left : 0).forEach(function (a) { a.k++; });
    var dots = [];
    alloc.forEach(function (a, i) { for (var k = 0; k < a.k; k++) dots.push(INK[Math.min(i, 3)]); });
    var d = $("#dots");
    d.setAttribute("aria-label", rows.map(function (r) { return r.name + " " + Math.round(100 * r.n / (tot || 1)) + "%"; }).join(", "));
    d.innerHTML = tot ? dots.map(function (c, i) { return '<i style="--c:' + c + ";--i:" + i + '"></i>'; }).join("") : '<p class="empty" style="grid-column:1/-1">Nothing yet.</p>';
    $("#key").innerHTML = rows.map(function (r, i) { return '<div class="rv" style="--c:' + INK[Math.min(i, 3)] + ";--i:" + i + '"><i></i><span>' + esc(r.name) + '</span><b>' + Math.round(100 * r.n / (tot || 1)) + '%<small>' + fmt(r.n) + "</small></b></div>"; }).join("");
  }

  var prevAct = [];
  function drawActions(j) {
    var a = actions(j);
    var cards = [["Emailed you", a.email, "clicked your email address"], ["Wrote to you", a.contact, "sent the contact form"], ["Took your résumé", a.download, "downloaded the PDF"], ["Came from ASU", a.asu, a.asuList.length ? a.asuList.map(function (c) { return c.name + " " + c.count; }).join(" · ") : "cover letter, résumé or form links"]];
    $("#acts").innerHTML = cards.map(function (c, i) { return '<div class="actc rv' + (c[1] ? " hit" : "") + '" style="--i:' + i + '"><span class="lbl">' + c[0] + '</span><span class="v" id="act' + i + '" data-v="' + (prevAct[i] || 0) + '">' + fmt(prevAct[i] || 0) + '</span><span class="d">' + esc(c[2]) + "</span></div>"; }).join("");
    cards.forEach(function (c, i) { count($("#act" + i), c[1]); prevAct[i] = c[1]; });
    var other = (j.events || []).filter(function (e) { return !/email-click|contact-sent|download-/.test(e.path); }).map(function (e) { return { name: eventName(e.path), count: e.count }; }).sort(function (x, y) { return y.count - x.count; });
    $("#events").innerHTML = bars(other, 8, "No other clicks in this range.");
    $("#missing").innerHTML = bars((j.missing || []).map(function (m) { return { name: m.path, count: m.count }; }), 6, "None in this range.");
  }
  /* ---------- the old site, from Google Analytics (fixed history, fetched once) ---------- */
  var oldDone = false;
  async function loadOld() {
    if (oldDone || !session) return;
    var h = null;
    try { var c = JSON.parse(localStorage.getItem("rd-history:v1") || "null"); if (c && c.months) h = c; } catch (e) {}
    if (!h) {
      try {
        var r = await fetch(FN + "?history=1", { headers: { Authorization: "Bearer " + session.access_token, apikey: SB_KEY } });
        var j = await r.json(); if (r.ok && j.history) { h = j.history; try { localStorage.setItem("rd-history:v1", JSON.stringify(h)); } catch (e) {} }
      } catch (e) {}
    }
    if (!h) { $("#oldNote").textContent = "The old site's history couldn't be loaded right now."; return; }
    oldDone = true; drawOld(h);
  }
  var MONS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function drawOld(h) {
    var t = h.totals;
    $("#oldKpis").innerHTML = [
      ["Page views", t.views, "Apr 2023 to Nov 2026"],
      ["Visitors", t.users, "as Google counted them"],
      ["Visits", t.sessions, "sessions, all sources"],
      ["Engaged", t.engaged, Math.round(100 * t.engaged / t.sessions) + "% of visits lasted 10+ seconds or saw 2+ pages"]
    ].map(function (k, i) { return '<div class="kpi rv" style="--i:' + i + '"><span class="lbl">' + k[0] + '</span><span class="v">' + fmt(k[1]) + '</span><span class="d">' + esc(k[2]) + "</span></div>"; }).join("");
    drawOldChart(h);
    var max = h.pages.length ? h.pages[0].views : 1;
    $("#oldPages").innerHTML = bars(h.pages.map(function (p) { return { name: p.name, count: p.views, tag: p.path === "/creating-a-star-trail-time-lapse" ? "no page now" : "" }; }), 12, "No pages.");
    $("#oldCh").innerHTML = bars(h.channels.map(function (c) { return { name: c.name, count: c.sessions, tag: c.sessions ? Math.round(100 * c.engaged / c.sessions) + "% engaged" : "" }; }), 6, "None.");
    $("#oldCo").innerHTML = bars(h.countries.slice(0, 10).map(function (c) { return { name: c.name, count: c.users, tag: !c.engaged && c.users >= 20 ? "likely bots" : "" }; }), 10, "None.");
    $("#oldNote").textContent = h.note;
  }
  function drawOldChart(h) {
    var box = $("#oldChart"), ms = h.months, n = ms.length;
    var W = Math.max(300, box.clientWidth || 900), H = Math.max(200, Math.min(340, Math.round(window.innerHeight * 0.3))), top = 26, bot = 30, ph = H - top - bot;
    var max = Math.max(1, Math.max.apply(null, ms.map(function (m) { return Math.max(m.views, m.users); })));
    var bw = W / n, gap = Math.max(1.5, Math.min(6, bw * 0.2)), peaks = ms.map(function (m) { return m.views; }).slice().sort(function (a, b) { return b - a; }).slice(0, 3);
    var lastLbl = -99, s = '<svg viewBox="0 0 ' + W + " " + H + '" style="height:' + H + 'px" role="img" aria-label="Old site page views by month, April 2023 to November 2026">';
    ms.forEach(function (m, i) {
      var p = m.m.split("-"), mo = +p[1], hgt = ph * m.views / max, x = i * bw + gap / 2, y = top + ph - hgt, w = bw - gap, pk = peaks.indexOf(m.views) > -1 && m.views > 0;
      if (mo === 1 && i) s += '<line class="yr" x1="' + (i * bw).toFixed(1) + '" x2="' + (i * bw).toFixed(1) + '" y1="' + top + '" y2="' + (top + ph) + '"/>';
      s += '<rect class="b' + (pk ? " pk" : "") + '" style="--i:' + i + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + Math.max(m.views ? 2 : 0, hgt).toFixed(1) + '" rx="' + Math.min(4, w / 3).toFixed(1) + '" data-l="' + MONS[mo - 1] + " " + p[0] + '" data-v="' + m.views + '" data-u="' + m.users + '"/>';
      if (pk && x - lastLbl > 28) { lastLbl = x; s += '<text class="v" style="--i:' + i + '" x="' + (x + w / 2).toFixed(1) + '" y="' + (y - 7).toFixed(1) + '" text-anchor="middle">' + m.views + "</text>"; }
      if (mo === 1 || i === 0) s += '<text x="' + (x + 2).toFixed(1) + '" y="' + (H - 8) + '">' + (i === 0 ? MONS[mo - 1] + " " : "") + p[0] + "</text>";
    });
    s += '<polyline class="avg" points="' + ms.map(function (m, i) { return ((i + .5) * bw).toFixed(1) + "," + (top + ph - ph * m.users / max).toFixed(1); }).join(" ") + '"/>';
    box.innerHTML = s + "</svg>";
    var tip = $("#oldTip");
    box.onmousemove = function (e) {
      var r = e.target.closest && e.target.closest("rect"); if (!r) { tip.classList.remove("on"); return; }
      var bb = r.getBoundingClientRect(), pb = $("#oldSky").getBoundingClientRect();
      tip.textContent = r.dataset.l + ": " + r.dataset.v + " views, " + r.dataset.u + " visitors" + (r.dataset.v === "0" ? " (not tracked)" : "");
      tip.style.left = (bb.left + bb.width / 2 - pb.left) + "px"; tip.style.top = (bb.top - pb.top - 8) + "px"; tip.classList.add("on");
    };
    box.onmouseleave = function () { tip.classList.remove("on"); };
  }

  /* ---------- Midlife Survivors ---------- */
  var prevF = [];
  function renderGame(j) {
    var g = j.game, today = j.range.end, daily = g.daily || [];
    var t = daily.filter(function (d) { return d.day === today; })[0] || { n: 0, players: 0 };
    count($("#kTotal"), g.runs);
    $("#kTotalD").textContent = (j.range.days === 1 ? "today" : md(j.range.start) + " to " + md(today)) + " · " + fmt(g.allTime.runs) + " all time";
    count($("#kToday"), t.n);
    $("#kTodayD").textContent = t.players ? t.players + " player" + (t.players > 1 ? "s" : "") + " today" : "nobody yet today";
    count($("#kAvg"), g.players);
    $("#kAvgD").textContent = g.players ? g.newPlayers + " new, " + g.returning + " back" : "nobody in this range";
    count($("#kAct"), g.retired);
    $("#kActD").textContent = g.runs ? "made it to 65 · " + g.deaths + " died" : "no runs yet";
    $("#asu").hidden = true;
    drawSky({ range: j.range, daily: daily });

    // funnel of ages: everyone starts at 40
    var steps = [{ age: 40, pct: g.runs ? 100 : 0, n: g.runs }].concat(g.reach || []);
    $("#reachNote").textContent = g.runs ? "Share of " + fmt(g.runs) + " runs that lived to each birthday. Everyone starts at 40." : "";
    $("#funnel").innerHTML = steps.map(function (s, i) {
      return '<div class="fc" style="--i:' + i + '"><span class="p num" id="fp' + i + '" data-v="' + (prevF[i] || 0) + '">' + (prevF[i] || 0) + '</span><span class="tk"><i style="--h:' + s.pct + '%"></i></span><span class="a">Age ' + s.age + "<b>" + fmt(s.n) + " run" + (s.n === 1 ? "" : "s") + "</b></span></div>";
    }).join("");
    steps.forEach(function (s, i) { var el = $("#fp" + i); count(el, s.pct); prevF[i] = s.pct; var tw = function () { el.innerHTML = el.textContent.replace(/%.*$/, "") + "<small>%</small>"; }; setTimeout(tw, reduce ? 0 : 1450); });
    $("#gfacts").innerHTML = g.runs ? [
      '<div class="fact rv" style="--i:1"><span class="lbl">Median run</span><span class="v">' + g.medianMin + ' min</span><span class="d">for runs that ended in death or retirement.</span></div>',
      '<div class="fact rv" style="--i:2"><span class="lbl">Median age at the end</span><span class="v">' + g.medianAge + '</span><span class="d">Half of finished runs end before this birthday.</span></div>',
      '<div class="fact rv" style="--i:3"><span class="lbl">Oldest in range</span><span class="v">' + g.oldest + '</span><span class="d">' + (g.best ? "Best score " + fmt(g.best.score) + ", reached at " + g.best.age + "." : "") + "</span></div>"
    ].join("") : '<p class="empty">No runs in this range yet.</p>';

    // what gets them
    var kmax = g.killers.length ? g.killers[0].count : 1;
    $("#killers").innerHTML = g.killers.length ? g.killers.map(function (k, i) {
      return '<li style="--i:' + i + '"><span class="rk">' + String(i + 1).padStart(2, "0") + '</span><span class="nm">' + esc(k.name) + '<span class="pt">usually at ' + k.age + '</span></span><span class="ct">' + fmt(k.count) + '</span><span class="tr"><i style="--w:' + (100 * k.count / kmax).toFixed(1) + '%"></i></span></li>';
    }).join("") : '<li><span></span><span class="empty">No deaths in this range.</span></li>';
    $("#outcomes").innerHTML = bars(g.outcomes, 5, "No runs yet.");
    $("#chars").innerHTML = bars(g.characters, 5, "No runs yet.");

    drawClock(j);

    // devices
    drawDots((g.forms || []).map(function (f) { return { name: f.name, n: f.count }; }));
    $("#systems").innerHTML = bars((g.lag || []).map(function (l) { return { name: l.name + " · " + l.fps + " fps", count: l.count, tag: l.fps && l.fps < 45 ? "slow" : "" }; }), 6, "Not enough runs to judge frame rate.");
    $("#browsers").innerHTML = bars(g.modes, 4, "No runs yet.");

    // visits to midlifesurvivors.com
    if (j.visits) { drawSources(j.visits); $("#stack").hidden = false; }
    else {
      $("#stack").hidden = true; $("#refs").innerHTML = ""; $("#locs").innerHTML = "";
      $("#legend").innerHTML = '<p class="note">Visits to midlifesurvivors.com aren’t available: ' + esc(j.visitsError || "unknown error") + ". The GoatCounter key may only cover ramidaud.com; a key made while viewing the midlifesurvivors site would fix it.</p>";
    }
  }
})();
