/* sidenotes for standalone pages: <span class="sn">text</span> becomes a numbered button and a card */
(function () {
  var open = null;
  function setOpen(b, expanded) {
    var card = b.nextSibling;
    b.setAttribute("aria-expanded", String(expanded)); card.classList.toggle("open", expanded);
    Array.prototype.forEach.call(card.querySelectorAll("a[href],button"), function (control) { control.tabIndex = expanded ? 0 : -1; });
    card.querySelector(".sn-x").setAttribute("aria-hidden", String(!expanded));
  }
  function close(f) { if (!open) return; var b = open; open = null; setOpen(b, false); if (f) b.focus(); }
  function place(b) { var c = b.nextSibling, w = c.offsetWidth, r = b.parentNode.getBoundingClientRect(), vw = document.documentElement.clientWidth, x = Math.max(16, Math.min(r.left - 24, vw - w - 16));
    c.style.left = (x - r.left) + "px"; c.style.top = ""; c.style.bottom = ""; var h = c.offsetHeight, br = b.getBoundingClientRect();
    if (br.bottom + h + 16 > innerHeight && br.top - h - 16 > 56) { c.style.top = "auto"; c.style.bottom = "1.5em"; } }
  Array.prototype.forEach.call(document.querySelectorAll(".sn"), function (sn, i) { var n = i + 1, id = "sn-" + n;
    var c = document.createElement("span"); c.className = "sn-card"; c.id = id; c.setAttribute("role", "note");
    var lab = document.createElement("span"); lab.className = "sn-n"; lab.textContent = "Sidenote " + n; c.appendChild(lab);
    while (sn.firstChild) c.appendChild(sn.firstChild);
    var x = document.createElement("button"); x.type = "button"; x.className = "sn-x"; x.setAttribute("aria-label", "Close sidenote " + n); x.textContent = "×"; c.appendChild(x);
    var b = document.createElement("button"); b.type = "button"; b.className = "sn-ref"; b.textContent = n; b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", id); b.setAttribute("aria-label", "Sidenote " + n);
    sn.classList.add("sn-on"); sn.appendChild(b); sn.appendChild(c); setOpen(b, false);
    b.addEventListener("click", function (e) { e.stopPropagation(); if (open === b) { close(); return; } close(); open = b; setOpen(b, true); place(b); });
    x.addEventListener("click", function (e) { e.stopPropagation(); close(true); });
    c.addEventListener("click", function (e) { e.stopPropagation(); }); });
  document.addEventListener("click", function () { close(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && open) close(true); });
  addEventListener("resize", function () { if (open) place(open); });
})();
