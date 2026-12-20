/* 360 panorama viewer. Plain JS + WebGL, no library.
   RDPano.mount(container, { src, poster, yaw, pitch, label }) returns a viewer with:
     .load(src, yaw, pitch)   swap to another panorama in the same viewer
     .look(yaw, pitch, fov)   point the view from code (degrees; fov in radians, optional)
     .onready                 optional callback, called each time a panorama has been uploaded
     .gyro()                  ask to follow the phone's motion (iOS shows its own permission prompt)
     .destroy()               stop, free the GPU texture, remove the canvas
   The panorama image is only requested when mount() or load() runs, so nothing heavy loads until someone opens it.
   Drag (mouse, touch, pen) to look around, wheel or pinch to zoom, arrow keys and +/- when the container has focus.
   Without WebGL the poster (or the flat panorama) is shown as a plain image instead. */
(function () {
  var VS = "attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}";
  var FS = [
    "precision highp float;varying vec2 v;uniform sampler2D t;uniform float yaw,pitch,fov,asp;",
    "const float PI=3.14159265;",
    "void main(){",
    " float f=tan(fov*.5);",
    " vec3 d=normalize(vec3(v.x*f*asp,v.y*f,-1.));",
    " float cp=cos(pitch),sp=sin(pitch);",
    " d=vec3(d.x,d.y*cp-d.z*sp,d.y*sp+d.z*cp);",
    " float cy=cos(yaw),sy=sin(yaw);",
    " d=vec3(d.x*cy-d.z*sy,d.y,d.x*sy+d.z*cy);",
    " float lon=atan(d.x,-d.z),lat=asin(clamp(d.y,-1.,1.));",
    " gl_FragColor=texture2D(t,vec2(lon/(2.*PI)+.5,.5-lat/PI));",
    "}"].join("\n");
  var MINF = 0.6, MAXF = 1.75; /* field of view limits, radians (about 34 to 100 degrees) */
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }

  function mount(el, o) {
    o = o || {};
    var canvas = document.createElement("canvas");
    canvas.className = "pano-canvas";
    canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:none;cursor:grab";
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", (o.label || "360 panorama") + ". Use the arrow keys to look around and plus or minus to zoom.");
    canvas.tabIndex = 0;
    var gl = canvas.getContext("webgl", { antialias: false, preserveDrawingBuffer: false });
    if (!gl) return fallback(el, o);
    el.appendChild(canvas);

    var prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (s) {
      var sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); gl.attachShader(prog, sh);
    });
    gl.linkProgram(prog); gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var ap = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ["yaw", "pitch", "fov", "asp"].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
    var tex = gl.createTexture();
    var maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;

    var st = { yaw: 0, pitch: 0, fov: 1.4, ready: false, dirty: true, raf: 0, gone: false, gyro: null };

    function size() {
      var r = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.max(1, Math.round(canvas.clientWidth * r)), h = Math.max(1, Math.round(canvas.clientHeight * r));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; st.dirty = true; }
    }
    function draw() {
      st.raf = 0;
      if (st.gone) return;
      size();
      if (!st.ready || !st.dirty) return;
      st.dirty = false;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(U.yaw, st.yaw); gl.uniform1f(U.pitch, st.pitch);
      gl.uniform1f(U.fov, st.fov); gl.uniform1f(U.asp, canvas.width / canvas.height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function kick() { st.dirty = true; if (!st.raf) st.raf = requestAnimationFrame(draw); }

    function upload(img) {
      var src = img;
      if (img.naturalWidth > maxTex) { /* older phones: shrink to what the GPU can hold */
        var c = document.createElement("canvas"); c.width = maxTex; c.height = maxTex / 2;
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); src = c;
      }
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
      var pot = (src.width & (src.width - 1)) === 0 && (src.height & (src.height - 1)) === 0;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, pot ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (pot) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
      else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      st.ready = true; el.classList.remove("pano-loading"); kick();
      if (api && api.onready) api.onready();
    }
    function load(src, yaw, pitch) {
      st.yaw = (yaw || 0) * Math.PI / 180; st.pitch = (pitch || 0) * Math.PI / 180;
      el.classList.add("pano-loading");
      var img = new Image();
      img.decoding = "async";
      img.onload = function () { if (!st.gone) upload(img); };
      img.onerror = function () { el.classList.remove("pano-loading"); el.classList.add("pano-error"); };
      img.src = src;
    }

    /* pointer drag + pinch */
    var pts = {}, last = null, pinch0 = 0, fov0 = st.fov;
    function count() { return Object.keys(pts).length; }
    function dist() { var k = Object.keys(pts), a = pts[k[0]], b = pts[k[1]]; return Math.hypot(a.x - b.x, a.y - b.y); }
    canvas.addEventListener("pointerdown", function (e) {
      canvas.setPointerCapture(e.pointerId); pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      canvas.style.cursor = "grabbing";
      if (count() === 2) { pinch0 = dist(); fov0 = st.fov; }
      last = { x: e.clientX, y: e.clientY };
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!pts[e.pointerId]) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (count() === 2) { st.fov = clamp(fov0 * pinch0 / Math.max(1, dist()), MINF, MAXF); kick(); return; }
      var k = st.fov / Math.max(1, canvas.clientHeight); /* radians per CSS pixel: drag speed follows zoom */
      st.yaw -= (e.clientX - last.x) * k; st.pitch = clamp(st.pitch + (e.clientY - last.y) * k, -1.5, 1.5);
      last = { x: e.clientX, y: e.clientY }; kick();
    });
    function up(e) { delete pts[e.pointerId]; if (!count()) canvas.style.cursor = "grab"; var k = Object.keys(pts); if (k.length) last = pts[k[0]]; }
    canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", function (e) { e.preventDefault(); st.fov = clamp(st.fov * Math.exp(e.deltaY * 0.0015), MINF, MAXF); kick(); }, { passive: false });
    canvas.addEventListener("keydown", function (e) {
      var s = 0.08, h = true;
      if (e.key === "ArrowLeft") st.yaw -= s; else if (e.key === "ArrowRight") st.yaw += s;
      else if (e.key === "ArrowUp") st.pitch = clamp(st.pitch + s, -1.5, 1.5); else if (e.key === "ArrowDown") st.pitch = clamp(st.pitch - s, -1.5, 1.5);
      else if (e.key === "+" || e.key === "=") st.fov = clamp(st.fov * 0.9, MINF, MAXF); else if (e.key === "-") st.fov = clamp(st.fov / 0.9, MINF, MAXF);
      else h = false;
      if (h) { e.preventDefault(); kick(); }
    });
    var ro = window.ResizeObserver ? new ResizeObserver(kick) : null;
    if (ro) ro.observe(canvas); else window.addEventListener("resize", kick);

    /* phone motion, only after someone asks for it */
    function onOrient(e) {
      if (e.alpha == null) return;
      var g = st.gyro;
      if (!g.base) g.base = { a: e.alpha, b: e.beta, yaw: st.yaw, pitch: st.pitch };
      var da = e.alpha - g.base.a, db = e.beta - g.base.b;
      if (da > 180) da -= 360; if (da < -180) da += 360;
      st.yaw = g.base.yaw - da * Math.PI / 180;
      st.pitch = clamp(g.base.pitch + db * Math.PI / 180, -1.5, 1.5); kick();
    }
    function gyro() {
      if (st.gyro) { window.removeEventListener("deviceorientation", onOrient); st.gyro = null; return Promise.resolve(false); }
      var ask = window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission ? DeviceOrientationEvent.requestPermission() : Promise.resolve("granted");
      return ask.then(function (r) {
        if (r !== "granted") return false;
        st.gyro = {}; window.addEventListener("deviceorientation", onOrient); return true;
      }).catch(function () { return false; });
    }

    if (o.src) load(o.src, o.yaw, o.pitch);
    /* look(yawDeg, pitchDeg, fovRad): point the view from code, as the scroll-driven NASA 360 story does. fov is optional. */
    function look(yaw, pitch, fov) {
      st.yaw = yaw * Math.PI / 180; st.pitch = clamp(pitch * Math.PI / 180, -1.5, 1.5);
      if (fov != null) st.fov = fov;
      kick();
    }
    var api = {
      load: load, look: look, gyro: gyro, canvas: canvas, onready: null,
      destroy: function () {
        st.gone = true; if (st.raf) cancelAnimationFrame(st.raf);
        if (ro) ro.disconnect(); window.removeEventListener("resize", kick);
        if (st.gyro) window.removeEventListener("deviceorientation", onOrient);
        gl.deleteTexture(tex); gl.deleteBuffer(buf); gl.deleteProgram(prog);
        var lose = gl.getExtension("WEBGL_lose_context"); if (lose) lose.loseContext();
        canvas.remove();
      }
    };
    return api;
  }

  function fallback(el, o) {
    var img = document.createElement("img");
    img.src = o.poster || o.src; img.alt = o.label || "360 panorama";
    img.style.cssText = "display:block;width:100%;height:100%;object-fit:contain";
    el.appendChild(img);
    return { load: function (src) { img.src = src; }, gyro: function () { return Promise.resolve(false); }, destroy: function () { img.remove(); } };
  }

  window.RDPano = { mount: mount };
})();
