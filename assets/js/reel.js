/* AI in Practice: the filmstrip picks which project the stage shows.
   Tabs pattern: arrow keys, Home and End move along the strip. Nothing plays on its own.
   window.rdReel(id) lets the router open a frame before it scrolls to it (#practice/case-ace). */
(function () {
  var reel = document.querySelector(".reel");
  if (!reel) return;
  var tabs = Array.prototype.slice.call(reel.querySelectorAll('[role="tab"]'));
  var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute("aria-controls")); });
  if (!tabs.length || panels.indexOf(null) > -1) return;

  function select(i, focusTab, animate) {
    tabs.forEach(function (t, k) {
      var on = k === i;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      panels[k].hidden = !on;
      panels[k].classList.remove("enter");
    });
    if (animate) { void panels[i].offsetWidth; panels[i].classList.add("enter"); }
    if (focusTab) {
      tabs[i].focus();
      var strip = tabs[i].parentElement;
      if (strip.scrollWidth > strip.clientWidth) tabs[i].scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    /* the splat orbit draws on scroll; nudge it once so its first frame shows */
    window.dispatchEvent(new Event("scroll"));
  }

  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { select(i, false, true); });
    t.addEventListener("keydown", function (e) {
      var n = tabs.length, j = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % n;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i - 1 + n) % n;
      else if (e.key === "Home") j = 0;
      else if (e.key === "End") j = n - 1;
      if (j === null) return;
      e.preventDefault();
      select(j, true, true);
    });
  });

  window.rdReel = function (id) {
    var k = panels.map(function (p) { return p.id; }).indexOf(id);
    if (k > -1) select(k, false, false);
  };

  var start = 0, h = location.hash.split("/").pop().replace("#", "");
  panels.forEach(function (p, k) { if (p.id === h) start = k; });
  select(start, false, false);
  reel.classList.add("ready");
})();
