/* Visit counting with GoatCounter (ramidaud.goatcounter.com): no cookies, no personal data.
   Load this before //gc.zgo.at/count.js. */
(function () {
  /* ?me=1 marks this browser as Rami's, the same as on midlifesurvivors.com: GoatCounter's own "skipgc" flag stops counting it.
     ?me=0 counts it again. Set it once per browser and device; it lasts until site data is cleared. */
  try {
    var me = /[?&]me=([01])\b/.exec(location.search);
    if (me) {
      if (me[1] === "1") localStorage.setItem("skipgc", "t"); else localStorage.removeItem("skipgc");
      history.replaceState(null, "", location.pathname + location.search.replace(/([?&])me=[01]&?/, "$1").replace(/[?&]$/, "") + location.hash);
      var say = me[1] === "1" ? "This browser won\u2019t be counted in your visits." : "This browser is counted again.";
      document.addEventListener("DOMContentLoaded", function () { var n = document.createElement("div"); n.setAttribute("role", "status"); n.textContent = say;
        n.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99;padding:12px 18px;border-radius:10px;background:#f2f1ec;color:#0b0c0e;font:500 15px/1.3 Manrope,system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.3)";
        document.body.appendChild(n); setTimeout(function () { n.remove(); }, 4000); });
    }
  } catch (e) {}
  var embedded = /[?&]embed=1\b/.test(location.search) || window.self !== window.top;
  window.goatcounter = {
    /* The home page's frame on inner pages is not a visit. */
    no_onload: embedded,
    /* Home sheets live in the hash (#practice); count each as its own page, like /sheet/practice. */
    path: function (p) {
      var h = location.hash.replace(/^#/, "").split("/")[0];
      /* window.RD_HOME: the home page, even while its address bar shows an open story's share address (work/eclipse-2017/#story-eclipse) */
      return (window.RD_HOME || location.pathname === "/" || /\/index\.html$/.test(location.pathname)) && h ? "/sheet/" + h : p;
    }
  };
  var RD = window.RD || (window.RD = {});
  RD.track = function (name, title) {
    if (embedded) return;
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: name, title: title || name, event: true }); } catch (e) {}
  };
  if (embedded) return;
  /* A new sheet opened on the home page counts as a page view. */
  var last = null;
  window.addEventListener("hashchange", function () {
    var h = location.hash.replace(/^#/, "").split("/")[0];
    if (!h || h === last || !(window.goatcounter && window.goatcounter.count)) return;
    last = h;
    try { window.goatcounter.count({ path: "/sheet/" + h, title: "Sheet: " + h }); } catch (e) {}
  });
  /* Downloads, email and links out to other sites, counted as events. */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]"); if (!a) return;
    var href = a.getAttribute("href") || "";
    if (/^mailto:/i.test(href)) return RD.track("email-click", "Email link");
    if (/\.pdf(\?|#|$)/i.test(href)) return RD.track("download-" + href.split("/").pop().split(/[?#]/)[0], "Download");
    if (/^https?:\/\//i.test(href)) {
      try { var u = new URL(href); if (u.hostname.replace(/^www\./, "") !== location.hostname.replace(/^www\./, "")) RD.track("out-" + u.hostname.replace(/^www\./, ""), "Link out"); } catch (err) {}
    }
  }, true);
})();
