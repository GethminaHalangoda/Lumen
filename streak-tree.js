/* ============================================================
   Lumen · Streak tree
   A 3D tree that grows a little with every day of the study streak.
   - Each person's tree has its own shape (seeded from their account).
   - Branches, leaves, flowers and fruit appear at set streak days.
   - The look follows the season (by month) and the time of day.
   Usage: LumenTree.open({ days, best, paused, today, seed })
   Needs three.js (lib/three.min.js), loaded on first open.
   ============================================================ */
(function () {
  "use strict";
  const ver = (() => { try { return new URL(document.currentScript.src).searchParams.get("v") || ""; } catch (e) { return ""; } })();
  let T = null, S = null;

  /* ---------- helpers ---------- */
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function hashStr(s) { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return h >>> 0; }
  function rngOf(a) { a = a >>> 0; return function () { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function loadThree() {
    if (window.THREE) return Promise.resolve();
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "lib/three.min.js" + (ver ? "?v=" + ver : ""); s.async = true;
      s.onload = () => res(); s.onerror = () => rej(new Error("Could not load the 3D library"));
      document.head.appendChild(s);
    });
  }

  /* ---------- growth stages and milestones ---------- */
  const STAGES = [[0, "Seed"], [1, "Sprout"], [3, "Seedling"], [7, "Sapling"], [14, "Young tree"], [30, "Flowering tree"], [60, "Mature tree"], [100, "Grand tree"], [200, "Old tree"], [365, "Ancient tree"]];
  const MILES = [
    [1, "Your seed sprouts"], [3, "A seedling with true leaves"], [7, "First branches"], [14, "Butterflies visit"],
    [30, "Blossom in spring and fireflies at night"], [60, "Birds come to live in it"], [100, "Fruit and a glowing lantern"],
    [200, "A swing on a low branch"], [365, "Golden leaves"]
  ];
  const stageOf = d => { let s = STAGES[0][1]; for (const [k, n] of STAGES) if (d >= k) s = n; return s; };
  // streak days -> growth 0..1 (fast at first so every early day shows, full size at a year)
  const growthOf = d => d <= 0 ? 0 : Math.min(1, Math.pow(d / 365, .5));
  const SEASONS = ["spring", "summer", "autumn", "winter"];
  const seasonNow = () => { const m = new Date().getMonth(); return m >= 2 && m <= 4 ? "spring" : m >= 5 && m <= 7 ? "summer" : m >= 8 && m <= 10 ? "autumn" : "winter"; };
  const timeNow = () => { const h = new Date().getHours() + new Date().getMinutes() / 60; return h >= 5.5 && h < 7.5 ? "dawn" : h >= 7.5 && h < 17 ? "day" : h >= 17 && h < 19 ? "dusk" : "night"; };

  /* ---------- styles ---------- */
  function css() {
    if (document.getElementById("ltCss")) return;
    const st = document.createElement("style"); st.id = "ltCss";
    st.textContent = `
.lt{position:fixed;inset:0;z-index:2000;background:#0b0e16;color:#fff;font-family:inherit;overflow:hidden;opacity:0;transition:opacity .35s ease;touch-action:none;-webkit-user-select:none;user-select:none}
.lt.on{opacity:1}
.lt canvas{position:absolute;inset:0;width:100%;height:100%;display:block;outline:none}
.lt-top{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:12px;padding:calc(env(safe-area-inset-top,0px) + 30px) 16px 26px;background:linear-gradient(rgba(5,8,16,.55),transparent);pointer-events:none}
.lt-top>*{pointer-events:auto}
.lt-x{width:42px;height:42px;border-radius:50%;border:0;display:grid;place-items:center;background:rgba(10,14,24,.45);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#fff;cursor:pointer;flex:none}
.lt-x svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.lt-ttl{flex:1;min-width:0;text-shadow:0 1px 8px rgba(0,0,0,.45)}
.lt-ttl small{display:block;font-size:.68rem;letter-spacing:.14em;text-transform:uppercase;opacity:.75;font-weight:700}
.lt-ttl b{display:block;font-size:1.25rem;font-weight:800;line-height:1.15}
.lt-days{text-align:right;text-shadow:0 1px 8px rgba(0,0,0,.45)}
.lt-days b{display:block;font-size:2rem;font-weight:800;line-height:1;font-variant-numeric:tabular-nums}
.lt-days span{font-size:.72rem;opacity:.8;font-weight:600}
.lt-msg{position:absolute;left:50%;top:calc(env(safe-area-inset-top,0px) + 100px);transform:translateX(-50%);max-width:min(88vw,420px);padding:9px 15px;border-radius:999px;background:rgba(10,14,24,.5);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);font-size:.82rem;font-weight:600;text-align:center;line-height:1.35}
.lt-msg.warn{background:rgba(70,90,160,.55)}
.lt-sheet{position:absolute;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);max-width:520px;margin:0 auto;padding:14px 14px 12px;border-radius:24px;background:rgba(12,16,28,.62);backdrop-filter:blur(18px) saturate(1.3);-webkit-backdrop-filter:blur(18px) saturate(1.3);border:1px solid rgba(255,255,255,.1);box-shadow:0 20px 50px -20px rgba(0,0,0,.6)}
.lt-next{display:flex;justify-content:space-between;gap:10px;font-size:.84rem;font-weight:600}
.lt-next span:last-child{opacity:.7;white-space:nowrap}
.lt-bar{height:7px;border-radius:9px;background:rgba(255,255,255,.12);margin:8px 0 12px;overflow:hidden}
.lt-bar i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#7ed37a,#f3d36b);transition:width .6s ease}
.lt-row{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin-bottom:8px;align-items:center}
.lt-row::-webkit-scrollbar{display:none}
.lt-row>small{font-size:.66rem;letter-spacing:.1em;text-transform:uppercase;opacity:.6;font-weight:700;flex:none;width:52px}
.lt-chip{flex:none;border:0;border-radius:999px;padding:7px 12px;font:inherit;font-size:.78rem;font-weight:700;color:#fff;background:rgba(255,255,255,.1);cursor:pointer}
.lt-chip[aria-pressed="true"]{background:#fff;color:#141824}
.lt-btns{display:flex;gap:8px;margin-top:4px}
.lt-btn{flex:1;border:0;border-radius:14px;padding:11px 12px;font:inherit;font-size:.86rem;font-weight:700;color:#fff;background:rgba(255,255,255,.12);cursor:pointer}
.lt-btn.pri{background:linear-gradient(135deg,#69c56b,#3e9d5a)}
.lt-btn:disabled{opacity:.5}
.lt-ms{margin-top:10px;display:grid;gap:6px;max-height:34vh;overflow:auto}
.lt-ms div{display:flex;align-items:center;gap:10px;font-size:.82rem;padding:7px 10px;border-radius:12px;background:rgba(255,255,255,.06)}
.lt-ms div b{width:52px;flex:none;font-variant-numeric:tabular-nums;opacity:.8}
.lt-ms div i{margin-left:auto;font-style:normal;font-weight:800}
.lt-ms div.got{background:rgba(110,200,110,.16)}
.lt-ms div.got i{color:#8fe08a}
.lt-hint{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 250px);font-size:.75rem;font-weight:600;padding:6px 12px;border-radius:999px;background:rgba(10,14,24,.45);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);opacity:.9;transition:opacity .8s;white-space:nowrap;pointer-events:none}
.lt-load{position:absolute;inset:0;display:grid;place-items:center;font-weight:700;opacity:.8}
.lt-replay{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);font-size:3.2rem;font-weight:800;text-shadow:0 4px 24px rgba(0,0,0,.5);pointer-events:none;font-variant-numeric:tabular-nums}
.lt-replay small{display:block;text-align:center;font-size:.9rem;font-weight:700;opacity:.85}
@media (min-width:900px){.lt-sheet{left:auto;right:24px;bottom:24px;width:380px}.lt-hint{bottom:28px;left:calc(50% - 200px)}}
@media (prefers-reduced-motion:reduce){.lt{transition:none}}`;
    document.head.appendChild(st);
  }

  /* ============================================================
     Tree structure: the whole grown tree is planned once from the
     seed. Every branch knows when it is born and how long it takes
     to grow, so any streak day can be drawn from the same plan.
     ============================================================ */
  function planTree(seed) {
    const rnd = rngOf(seed), V = T.Vector3, B = [];
    const UP = new V(0, 1, 0);
    function perp(d) { const a = Math.abs(d.y) < .9 ? UP : new V(1, 0, 0); return new V().crossVectors(d, a).normalize(); }
    function branch(parent, t, depth, start, dir, len, birth, gd) {
      const b = { parent, t, depth, len, birth, gd, kids: [], seed: Math.floor(rnd() * 4294967295) };
      B.push(b);
      // the shape at full length: a gently bending path
      const n = [8, 6, 4, 3, 2][depth], pts = [start.clone()];
      let p = start.clone(); const d = dir.clone();
      const bend = [.07, .16, .22, .26, .3][depth];
      for (let i = 1; i <= n; i++) {
        d.x += (rnd() - .5) * bend; d.z += (rnd() - .5) * bend; d.y += (rnd() - .5) * bend * .5;
        if (depth === 0) d.y += .06;                       // the trunk reaches for the light
        else if (depth === 1) d.y += .035;
        else d.y -= .02 * depth;                           // thin branches sag a little
        const out = new V(p.x, 0, p.z); if (depth > 0 && out.lengthSq() > 1e-6) d.addScaledVector(out.normalize(), .03);
        d.normalize(); p = p.clone().addScaledVector(d, len / n);
        if (p.y < .35 && depth > 0) p.y = .35 + (p.y - .35) * .2;
        pts.push(p);
      }
      b.curve = new T.CatmullRomCurve3(pts, false, "centripetal");
      b.full = pts;
      if (depth >= 4) return b;
      // children
      const count = depth === 0 ? 8 + Math.floor(rnd() * 3) : depth === 1 ? 6 + Math.floor(rnd() * 2) : depth === 2 ? 4 + Math.floor(rnd() * 2) : 3 + Math.floor(rnd() * 2);
      const t0 = depth === 0 ? .32 : .22, t1 = depth === 0 ? .97 : .95;
      let az = rnd() * Math.PI * 2;
      for (let k = 0; k < count; k++) {
        const tt = lerp(t0, t1, count === 1 ? .5 : k / (count - 1)) + (rnd() - .5) * .05;
        az += 2.39996 + (rnd() - .5) * .5;                  // golden-angle spiral, like real trees
        const pd = b.curve.getTangentAt(clamp(tt, 0, 1)).normalize();
        const ax = perp(pd).applyAxisAngle(pd, az);
        const ang = depth === 0 ? lerp(1.05, .55, tt) + (rnd() - .5) * .2 : (.5 + rnd() * .45);
        const cd = pd.clone().applyAxisAngle(ax, ang).normalize();
        if (depth === 0) cd.y = Math.max(cd.y, .12), cd.normalize();
        const cl = depth === 0 ? len * .62 * (1 - .55 * (tt - t0) / (t1 - t0)) * (.85 + rnd() * .3)
          : len * (.48 + rnd() * .2) * (1 - .35 * tt);
        const cgd = [0, .3, .2, .15, .1][depth + 1];
        const cb = (gd * (1 - Math.sqrt(1 - clamp(tt, 0, .999))) + .01 + rnd() * .02) * (depth === 0 ? 1 : .75);
        b.kids.push(branch(b, clamp(tt, 0, 1), depth + 1, b.curve.getPointAt(clamp(tt, 0, 1)), cd, cl, b.birth + cb, cgd));
      }
      return b;
    }
    const lean = new V((rnd() - .5) * .12, 1, (rnd() - .5) * .12).normalize();
    const trunk = branch(null, 0, 0, new V(0, 0, 0), lean, 3.4 + rnd() * .8, 0, .52);
    return { B, trunk };
  }

  /* ============================================================
     Textures made in code (no image downloads)
     ============================================================ */
  function barkTexture() {
    const W = 256, H = 512, c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d"), r = rngOf(7);
    g.fillStyle = "rgb(222,216,208)"; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { const v = 150 + r() * 90 | 0; g.fillStyle = `rgba(${v},${v - 6},${v - 12},.25)`; g.fillRect(r() * W, r() * H, 1 + r() * 3, 2 + r() * 10); }
    for (let k = 0; k < 46; k++) {
      let x = r() * W; const w = .8 + r() * 2.6, dark = .35 + r() * .35;
      for (const off of [-W, 0, W]) {
        g.beginPath(); let xx = x + off; g.moveTo(xx, 0);
        for (let y = 0; y <= H; y += 8) { xx += (r() - .5) * 3.2; g.lineTo(xx, y); }
        g.strokeStyle = `rgba(40,30,24,${dark})`; g.lineWidth = w; g.stroke();
        g.strokeStyle = "rgba(255,250,240,.18)"; g.lineWidth = w * .6; g.translate(w * .9, 0); g.stroke(); g.setTransform(1, 0, 0, 1, 0, 0);
      }
    }
    for (let i = 0; i < 70; i++) { g.fillStyle = "rgba(40,30,24,.25)"; g.fillRect(r() * W, r() * H, 6 + r() * 16, 1 + r() * 1.5); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    const b = new T.CanvasTexture(c); b.wrapS = b.wrapT = T.RepeatWrapping; b.anisotropy = 4;
    return { map: t, bump: b };
  }
  function dotTexture(soft) {
    const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(soft ? .25 : .55, soft ? "rgba(255,255,255,.55)" : "rgba(255,255,255,.95)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }
  function cloudTexture() {
    const c = document.createElement("canvas"); c.width = 256; c.height = 128; const g = c.getContext("2d"), r = rngOf(3);
    for (let i = 0; i < 26; i++) {
      const x = 40 + r() * 176, y = 60 + (r() - .5) * 30, rad = 18 + r() * 34;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }

  /* ============================================================
     Small geometries
     ============================================================ */
  function leafGeometry() {
    const P = [], Cc = [], I = [], rows = 8;
    // petiole (leaf stalk)
    P.push(-.014, 0, 0, .014, 0, 0, -.012, .1, .01, .012, .1, .01); Cc.push(.7, .7, .7, .7, .7, .7, .75, .75, .75, .75, .75, .75); I.push(0, 1, 2, 1, 3, 2);
    const base = 4;
    for (let j = 0; j <= rows; j++) {
      const t = j / rows, y = .08 + t * .92;
      const w = .34 * Math.pow(Math.sin(Math.PI * Math.min(1, .08 + t * .95)), .85) * (1 - .2 * t);
      const curl = .12 * t * t, fold = .06 * (w / .34);
      P.push(-w, y, curl + fold, 0, y, curl, w, y, curl + fold);
      const e = .82 + .06 * Math.sin(t * 9); Cc.push(e, e, e, 1.05, 1.08, 1.0, e, e, e);
      if (j < rows) {
        const a = base + j * 3, n = a + 3;
        I.push(a, a + 1, n, a + 1, n + 1, n, a + 1, a + 2, n + 1, a + 2, n + 2, n + 1);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("color", new T.Float32BufferAttribute(Cc, 3));
    g.setIndex(I); g.computeVertexNormals(); return g;
  }
  function flowerGeometry() {
    const P = [], Cc = [], I = [];
    const add = (x, y, z, r, g, b) => { P.push(x, y, z); Cc.push(r, g, b); return P.length / 3 - 1; };
    for (let k = 0; k < 5; k++) {
      const a = k / 5 * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const c = add(ca * .08, .02, sa * .08, 1, .86, .9);
      const ring = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8 * Math.PI, rr = .5, wx = Math.sin(t) * .26, lx = .08 + (1 - Math.cos(t)) * rr * .5 + .04;
        const x = ca * lx - sa * wx * (1 - Math.cos(t) * .2), z = sa * lx + ca * wx * (1 - Math.cos(t) * .2);
        ring.push(add(x, .05 + lx * lx * .35, z, 1, .97, .98));
      }
      for (let i = 0; i < 8; i++) I.push(c, ring[i], ring[i + 1]);
    }
    const cc = add(0, .09, 0, 1, .82, .25);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, a2 = (i + 1) / 8 * Math.PI * 2; const v1 = add(Math.cos(a) * .1, .05, Math.sin(a) * .1, 1, .75, .2), v2 = add(Math.cos(a2) * .1, .05, Math.sin(a2) * .1, 1, .75, .2); I.push(cc, v2, v1); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("color", new T.Float32BufferAttribute(Cc, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  function bladeGeometry() {
    const P = [], Cc = [], I = [], n = 4;
    for (let j = 0; j <= n; j++) {
      const t = j / n, w = .5 * (1 - t * .92), z = .35 * t * t;
      P.push(-w, t, z, w, t, z); const c = .45 + .55 * t; Cc.push(c, c, c, c, c, c);
      if (j < n) { const a = j * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("color", new T.Float32BufferAttribute(Cc, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  function petalGeometry() {
    const s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.6, .35, 0, 1); s.quadraticCurveTo(-.6, .35, 0, 0);
    const g = new T.ShapeGeometry(s, 5); g.translate(0, -.5, 0); return g;
  }

  /* wind sway for instanced leaves and grass, added to three's own shaders */
  function windify(mat, U, amp, ground) {
    mat.onBeforeCompile = sh => {
      sh.uniforms.uTime = U.time; sh.uniforms.uWind = U.wind;
      sh.vertexShader = "uniform float uTime;\nuniform float uWind;\n" + sh.vertexShader.replace("#include <project_vertex>", `
        vec4 mvPosition = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
          vec3 o = instanceMatrix[3].xyz;
          float h = ${ground ? "max(0.0, transformed.y)" : "length(transformed)"};
          float w = sin(uTime * 1.9 + o.x * 1.7 + o.y * 1.1) * .6 + sin(uTime * 3.7 + o.z * 2.3 + o.x) * .3 + sin(uTime * .7 + o.x * .3) * .5;
          mvPosition.xyz += vec3(w, w * .25, w * .55) * uWind * ${amp.toFixed(3)} * h * (0.6 + 0.4 * sin(o.y * 3.0 + uTime));
        #endif
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;`);
    };
    mat.customProgramCacheKey = () => "lt-wind-" + amp + "-" + ground + "-" + mat.type;
    return mat;
  }
  function glowMaterial(U, additive) {
    return new T.ShaderMaterial({
      uniforms: { uTime: U.time, uTex: { value: S.tex.dot }, uScale: { value: 1 } },
      vertexShader: `attribute float aSize; attribute float aPhase; attribute vec3 aColor; uniform float uTime; uniform float uScale; varying vec3 vC; varying float vA;
        void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv;
          float tw = aPhase < 0.0 ? 1.0 : 0.55 + 0.45 * sin(uTime * (1.3 + fract(aPhase * 7.1) * 2.2) + aPhase * 6.283);
          vA = tw; vC = aColor; gl_PointSize = min(aSize * uScale * (300.0 / -mv.z) * (0.7 + 0.3 * tw), 18.0); }`,
      fragmentShader: `uniform sampler2D uTex; varying vec3 vC; varying float vA; void main(){ vec4 t = texture2D(uTex, gl_PointCoord); gl_FragColor = vec4(vC, t.a * vA); if (gl_FragColor.a < .01) discard; }`,
      transparent: true, depthWrite: false, blending: additive ? T.AdditiveBlending : T.NormalBlending
    });
  }

  /* ============================================================
     Scene
     ============================================================ */
  function makeScene(canvas) {
    const coarse = matchMedia("(pointer: coarse)").matches;
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(40, 1, .02, 260);
    const U = { time: { value: 0 }, wind: { value: 1 } };
    S.renderer = renderer; S.scene = scene; S.camera = camera; S.U = U; S.coarse = coarse;
    S.tex = { dot: dotTexture(false), soft: dotTexture(true), cloud: cloudTexture(), bark: barkTexture() };

    // sky dome
    const skyMat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new T.Color() }, hor: { value: new T.Color() }, bot: { value: new T.Color() }, sunDir: { value: new T.Vector3(0, 1, 0) }, sunCol: { value: new T.Color() }, sunSize: { value: .9994 } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }",
      fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol; uniform float sunSize; varying vec3 vP;
        void main(){ float y = vP.y; vec3 c = y > 0.0 ? mix(hor, top, pow(clamp(y,0.0,1.0), .55)) : mix(hor, bot, pow(clamp(-y,0.0,1.0), .45));
          float d = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(sunSize, sunSize + .0004, d) * 1.4 + pow(max(d, 0.0), 220.0) * .55 + pow(max(d,0.0), 12.0) * .12);
          gl_FragColor = vec4(c, 1.0); }`
    });
    const sky = new T.Mesh(new T.SphereGeometry(200, 32, 16), skyMat); sky.renderOrder = -10; scene.add(sky); S.sky = sky;
    scene.fog = new T.Fog(0xffffff, 40, 140);

    // lights
    S.hemi = new T.HemisphereLight(0xffffff, 0x445533, .8); scene.add(S.hemi);
    S.amb = new T.AmbientLight(0xffffff, .35); scene.add(S.amb);
    const sun = new T.DirectionalLight(0xffffff, 2.2); sun.castShadow = true;
    sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .025;
    scene.add(sun); scene.add(sun.target); S.sun = sun;

    // stars (only at night)
    { const n = 900, p = new Float32Array(n * 3), sz = new Float32Array(n), ph = new Float32Array(n), col = new Float32Array(n * 3), r = rngOf(11);
      for (let i = 0; i < n; i++) { const th = r() * Math.PI * 2, y = .08 + r() * .92, rr = Math.sqrt(1 - y * y); p.set([Math.cos(th) * rr * 180, y * 180, Math.sin(th) * rr * 180], i * 3); sz[i] = 2 + r() * 4.5; ph[i] = r(); const w = .8 + r() * .2; col.set([w, w, 1], i * 3); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("aSize", new T.BufferAttribute(sz, 1)); g.setAttribute("aPhase", new T.BufferAttribute(ph, 1)); g.setAttribute("aColor", new T.BufferAttribute(col, 3));
      const m = glowMaterial(U, true); m.fog = false; S.stars = new T.Points(g, m); S.stars.renderOrder = -9; scene.add(S.stars); }
    // moon
    { const m = new T.Sprite(new T.SpriteMaterial({ map: S.tex.soft, color: 0xeef3ff, fog: false, depthWrite: false, transparent: true })); m.scale.set(16, 16, 1); scene.add(m); S.moon = m;
      const core = new T.Mesh(new T.CircleGeometry(3.2, 40), new T.MeshBasicMaterial({ color: 0xf4f6ff, fog: false })); m.add(core); S.moonCore = core; }

    // clouds below and around the floating island
    S.clouds = new T.Group(); scene.add(S.clouds);
    { const r = rngOf(5); for (let i = 0; i < 14; i++) { const sp = new T.Sprite(new T.SpriteMaterial({ map: S.tex.cloud, transparent: true, depthWrite: false, opacity: .8, fog: true })); const a = r() * Math.PI * 2, d = 16 + r() * 30; sp.position.set(Math.cos(a) * d, -3 - r() * 9, Math.sin(a) * d); const s = 14 + r() * 16; sp.scale.set(s, s * .5, 1); sp.userData.v = .05 + r() * .1; S.clouds.add(sp); } }

    makeIsland();
    S.tree = new T.Group(); scene.add(S.tree);
    S.fx = new T.Group(); scene.add(S.fx);
  }

  /* the floating island the tree grows on */
  function makeIsland() {
    const R = 7, rnd = rngOf(S.seed ^ 0x9e37);
    const g = new T.Group(); S.scene.add(g); S.island = g;
    // top surface: a gently domed disc, coloured per vertex
    const rings = 46, segs = 120, P = [], I = [], Cc = [];
    P.push(0, .02, 0); Cc.push(0, 0, 0);
    for (let i = 1; i <= rings; i++) {
      const rr = R * Math.pow(i / rings, 1.25);
      for (let j = 0; j < segs; j++) {
        const a = j / segs * Math.PI * 2, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
        const edge = i === rings ? -.05 : 0;
        const y = .02 + .22 * (1 - (rr / R) * (rr / R)) - .2 + .035 * Math.sin(x * 1.7 + z * .9) * Math.cos(z * 1.3 - x * .4) * (rr / R) + edge;
        P.push(x, y, z); Cc.push(0, 0, 0);
      }
    }
    for (let j = 0; j < segs; j++) I.push(0, 1 + (j + 1) % segs, 1 + j);
    for (let i = 1; i < rings; i++) for (let j = 0; j < segs; j++) {
      const a = 1 + (i - 1) * segs + j, b = 1 + (i - 1) * segs + (j + 1) % segs, c = 1 + i * segs + j, d = 1 + i * segs + (j + 1) % segs;
      I.push(a, b, c, b, d, c);
    }
    const top = new T.BufferGeometry(); top.setAttribute("position", new T.Float32BufferAttribute(P, 3)); top.setAttribute("color", new T.Float32BufferAttribute(Cc, 3)); top.setIndex(I); top.computeVertexNormals();
    const topM = new T.Mesh(top, new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); topM.receiveShadow = true; g.add(topM); S.ground = topM;
    // the rocky underside
    const prof = []; for (let i = 0; i <= 14; i++) { const t = i / 14; prof.push(new T.Vector2(R * (1 - Math.pow(t, 1.6)) + .02, -.25 - t * 5.2)); }
    prof.unshift(new T.Vector2(R + .01, -.17)); prof.reverse();
    const lg = new T.LatheGeometry(prof, 72), lp = lg.attributes.position, lc = [];
    const c1 = new T.Color(0x6b4a33), c2 = new T.Color(0x5a5550), c3 = new T.Color(0x3d3a38), tmp = new T.Color();
    for (let i = 0; i < lp.count; i++) {
      const x = lp.getX(i), y = lp.getY(i), z = lp.getZ(i), a = Math.atan2(z, x);
      const n = 1 + .09 * Math.sin(a * 7 + y * 2.1) + .06 * Math.sin(a * 17 - y * 3.3) + .05 * Math.sin(y * 9 + a * 3);
      if (y < -.3) { lp.setX(i, x * n); lp.setZ(i, z * n); }
      const k = clamp((-y - .2) / 1.0, 0, 1); tmp.copy(c1).lerp(c2, k).lerp(c3, clamp((-y - 2.5) / 3, 0, 1));
      const v = .9 + .2 * Math.sin(a * 23 + y * 13); lc.push(tmp.r * v, tmp.g * v, tmp.b * v);
    }
    lg.setAttribute("color", new T.Float32BufferAttribute(lc, 3)); lg.computeVertexNormals();
    const rock = new T.Mesh(lg, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })); rock.receiveShadow = true; g.add(rock);
    // rocks on top
    S.rocks = [];
    for (let i = 0; i < 7; i++) {
      const ge = new T.IcosahedronGeometry(.18 + rnd() * .3, 1), pp = ge.attributes.position;
      for (let k = 0; k < pp.count; k++) { const v = new T.Vector3().fromBufferAttribute(pp, k), f = .8 + rnd() * .35; pp.setXYZ(k, v.x * f, v.y * f * .7, v.z * f); }
      ge.computeVertexNormals(); ge.setAttribute("color", new T.Float32BufferAttribute(new Array(pp.count * 3).fill(1), 3));
      const m = new T.Mesh(ge, new T.MeshStandardMaterial({ color: 0xffffff, roughness: .95, flatShading: true, vertexColors: true }));
      m.userData.base = new T.Color(0x8a8580).offsetHSL(0, 0, (rnd() - .5) * .08);
      const a = rnd() * Math.PI * 2, d = 2.6 + rnd() * 3.6; m.position.set(Math.cos(a) * d, groundY(Math.cos(a) * d, Math.sin(a) * d) - .02, Math.sin(a) * d); m.rotation.y = rnd() * 6;
      m.castShadow = m.receiveShadow = true; g.add(m); S.rocks.push(m);
    }
    // grass blades (instanced, sway in the wind)
    const N = S.coarse ? 5200 : 8000, gm = windify(new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: T.DoubleSide }), S.U, .12, true);
    const grass = new T.InstancedMesh(bladeGeometry(), gm, N); grass.receiveShadow = true;
    S.grassData = [];
    for (let i = 0; i < N; i++) {
      const near = rnd() < .42, rr = near ? .08 + 1.4 * Math.pow(rnd(), .8) : .3 + (R - .6) * Math.sqrt(rnd()), a = rnd() * Math.PI * 2;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      S.grassData.push({ x, z, y: groundY(x, z), rot: rnd() * Math.PI * 2, w: .014 + rnd() * .016, h: near ? .03 + rnd() * .07 * Math.min(1, rr / 1.2 + .3) : .07 + rnd() * .17, tilt: (rnd() - .5) * .5, v: rnd(), r: rr });
    }
    g.add(grass); S.grass = grass;
    // ground decorations per season (flowers in grass, fallen leaves)
    S.daisies = new T.InstancedMesh(flowerGeometry(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: T.DoubleSide }), 180); S.daisies.castShadow = false; g.add(S.daisies);
    S.litter = new T.InstancedMesh(leafGeometry(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: T.DoubleSide }), 420); S.litter.receiveShadow = true; g.add(S.litter);
  }
  function groundY(x, z) { const R = 7, rr = Math.min(R, Math.hypot(x, z)); return .02 + .22 * (1 - (rr / R) * (rr / R)) - .2 + .035 * Math.sin(x * 1.7 + z * .9) * Math.cos(z * 1.3 - x * .4) * (rr / R); }

  /* ============================================================
     Building the tree for a given streak day
     ============================================================ */
  const PAL = {
    spring: { leaf: [0x8fd46a, 0x6cc04a, 0xa6dc78, 0x7ccb5a], density: .8, grass: [0x7fc65a, 0x5fae45], ground: [0x6ca84a, 0x4f8a3a] },
    summer: { leaf: [0x3f9a3c, 0x2f7d34, 0x4caa44, 0x377f2e], density: 1, grass: [0x5ca83f, 0x3f8a32], ground: [0x4f9a3a, 0x3c7a30] },
    autumn: { leaf: [0xe8a33d, 0xd9622b, 0xc0392b, 0xf2c14e, 0xb5521f, 0xd98a2b], density: .72, grass: [0xa8a24a, 0x8a8a3c], ground: [0x8f8a40, 0x6f6a32] },
    winter: { leaf: [0x8a6a45, 0x7a5a38], density: .05, grass: [0xbcae84, 0x9f936c], ground: [0xf2f6fb, 0xdde7f1] }
  };

  function disposeGroup(g) {
    g.traverse(o => { if (o.geometry && !o.userData.keepGeo) o.geometry.dispose(); if (o.material && !o.userData.keepMat) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); } });
    while (g.children.length) g.remove(g.children[0]);
  }

  function buildTree(days) {
    const u = growthOf(days), extra = days > 365 ? Math.log2(days / 365) : 0;
    const season = S.season, pal = PAL[season], wilt = S.paused ? 1 : 0;
    disposeGroup(S.tree);
    S.leafSpots = []; S.twigTips = []; S.limbs = [];
    let maxY = .05, maxR = .1;

    for (const b of S.plan.B) b.built = null;
    if (days <= 0) { buildSeed(); buildExtras(0, .12, .25); S.frame = { H: .12, R: .25 }; return; }

    const V = T.Vector3, plan = S.plan, P = [], N = [], UV = [], Cc = [], SN = [], I = [];
    const cBark = new T.Color(0xa88a72), cBarkOld = new T.Color(0x98826f), cGreen = new T.Color(season === "winter" ? 0x8a7a62 : 0x7cb94e), tmpC = new T.Color();
    const fracOf = b => { const x = clamp((u - b.birth) / b.gd, 0, 1); return 1 - (1 - x) * (1 - x); };
    const radiusAt = new Map();
    const trunkR0 = (.006 + .3 * Math.pow(u, 1.25)) * (1 + extra * .22);
    const snowy = season === "winter";

    function addBranch(b, r0) {
      const f = fracOf(b); if (f <= .002) return;
      const L = b.len * f, depth = b.depth;
      const rings = [16, 9, 6, 4, 3][depth], seg = [12, 9, 7, 5, 4][depth];
      const tip = depth === 0 ? .3 : .28;
      const base0 = P.length / 3;
      let nrm = null, prevT = null;
      const radAt = s => {
        let r = r0 * lerp(1, tip, s);
        if (depth === 0) { const h = s * L; r *= 1 + .9 * Math.exp(-h * 6 / (.25 + u * 1.2)); }
        return Math.max(r, .0016);
      };
      const ringsPts = [];
      for (let k = 0; k <= rings; k++) {
        const s = k / rings, p = clamp(s * f, 0, 1);
        const pos = b.curve.getPointAt(p), tan = b.curve.getTangentAt(p).normalize();
        if (!nrm) { const a = Math.abs(tan.y) < .9 ? new V(0, 1, 0) : new V(1, 0, 0); nrm = new V().crossVectors(tan, a).normalize(); }
        else { const q = new T.Quaternion().setFromUnitVectors(prevT, tan); nrm.applyQuaternion(q).normalize(); }
        prevT = tan.clone();
        const bin = new V().crossVectors(tan, nrm).normalize();
        const r = radAt(s);
        ringsPts.push({ pos, tan, r });
        const green = 1 - sstep(.0045, .026, r);
        tmpC.copy(cBark).lerp(cBarkOld, clamp(r * 3, 0, 1)).lerp(cGreen, green);
        const circ = Math.PI * 2 * r0, rep = Math.max(1, Math.round(r0 * 28));
        for (let j = 0; j <= seg; j++) {
          const a = j / seg * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
          let rr = r;
          if (depth === 0) rr *= 1 + .07 * Math.sin(a * 5 + s * 9 + (b.seed & 7)) * sstep(0, .25, 1 - s) + .04 * Math.sin(a * 11 - s * 20);
          const nx = nrm.x * ca + bin.x * sa, ny = nrm.y * ca + bin.y * sa, nz = nrm.z * ca + bin.z * sa;
          P.push(pos.x + nx * rr, pos.y + ny * rr, pos.z + nz * rr); N.push(nx, ny, nz);
          UV.push(j / seg * rep, s * L / (circ / rep) * .5);
          Cc.push(tmpC.r, tmpC.g, tmpC.b);
          SN.push(snowy ? sstep(.25, .75, ny) * sstep(.006, .02, r) * .95 : 0);
          if (pos.y + rr > maxY) maxY = pos.y + rr; const hz = Math.hypot(pos.x, pos.z); if (hz > maxR) maxR = hz;
        }
      }
      for (let k = 0; k < rings; k++) for (let j = 0; j < seg; j++) {
        const a = base0 + k * (seg + 1) + j, c = a + seg + 1;
        I.push(a, c, a + 1, a + 1, c, c + 1);
      }
      // close the tip
      const last = ringsPts[ringsPts.length - 1], tipI = P.length / 3;
      P.push(last.pos.x + last.tan.x * last.r * .8, last.pos.y + last.tan.y * last.r * .8, last.pos.z + last.tan.z * last.r * .8); N.push(last.tan.x, last.tan.y, last.tan.z); UV.push(0, 0);
      Cc.push(tmpC.r, tmpC.g, tmpC.b); SN.push(0);
      const lb = base0 + rings * (seg + 1);
      for (let j = 0; j < seg; j++) I.push(lb + j, tipI, lb + j + 1);

      b.built = { f, L, r0, ringsPts, radAt };
      if (depth === 1 && f > .5) S.limbs.push(b);
      // children
      let kidMax = 0;
      for (const k of b.kids) {
        if (k.t > f + 1e-4) continue;
        const kf = fracOf(k); if (kf <= .002) continue;
        kidMax = Math.max(kidMax, kf);
        const pr = radAt(k.t / f);
        const ratio = [0, .56, .52, .5, .5][k.depth];
        addBranch(k, Math.min(pr * .82, pr * ratio * (.55 + .45 * Math.sqrt(kf)) + .0015));
      }
      b.built.kidMax = kidMax;
      if (depth >= 3 || (depth === 2 && b.kids.length === 0)) S.twigTips.push(b);
    }
    addBranch(plan.trunk, trunkR0);

    const bg = new T.BufferGeometry();
    bg.setAttribute("position", new T.Float32BufferAttribute(P, 3)); bg.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
    bg.setAttribute("uv", new T.Float32BufferAttribute(UV, 2)); bg.setAttribute("color", new T.Float32BufferAttribute(Cc, 3));
    bg.setAttribute("aSnow", new T.Float32BufferAttribute(SN, 1)); bg.setIndex(I);
    const bm = new T.MeshStandardMaterial({ vertexColors: true, map: S.tex.bark.map, bumpMap: S.tex.bark.bump, bumpScale: 1.0, roughness: .9 });
    bm.onBeforeCompile = sh => {
      sh.vertexShader = "attribute float aSnow;\nvarying float vSnow;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvSnow = aSnow;");
      sh.fragmentShader = "varying float vSnow;\n" + sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93,.96,1.0), vSnow);");
    };
    const bark = new T.Mesh(bg, bm); bark.castShadow = bark.receiveShadow = true; S.tree.add(bark); S.barkMesh = bark;

    /* ---------- leaves ---------- */
    const leaves = [], flowers = [], fruit = [];
    const leafCol = new T.Color(), brown = new T.Color(0xb08a4a);
    const golden = days >= 365;
    function pickLeafColour(r, h) {
      const list = season === "winter" && days < 14 ? [0x5d8c46, 0x4f7d3c, 0x6a9a50] : pal.leaf;
      if (season === "autumn") { const k = clamp(h / Math.max(1, maxY) + (r() - .5) * .6, 0, .999); leafCol.setHex(list[Math.floor(k * list.length)]); }
      else leafCol.setHex(list[Math.floor(r() * list.length)]);
      leafCol.offsetHSL((r() - .5) * .025, (r() - .5) * .1, (r() - .5) * .08);
      if (wilt) leafCol.lerp(brown, .35);
      return leafCol;
    }
    const tmpM = new T.Matrix4(), q = new T.Quaternion(), sc = new V(), X = new V(), Y = new V(), Z = new V(), up = new V(0, 1, 0);
    function leafMatrix(pos, dir, faceUp, size, twist) {
      Y.copy(dir).normalize();
      Z.copy(faceUp).addScaledVector(Y, -faceUp.dot(Y)); if (Z.lengthSq() < 1e-6) Z.set(1, 0, 0); Z.normalize();
      Z.applyAxisAngle(Y, twist);
      X.crossVectors(Y, Z).normalize();
      tmpM.makeBasis(X, Y, Z); tmpM.scale(sc.set(size, size, size)); tmpM.setPosition(pos);
      return tmpM.clone();
    }
    const showLeaves = pal.density;
    for (const b of plan.B) {
      const bb = b.built; if (!bb) continue;
      const depth = b.depth;
      const lr = k => rngOf((b.seed ^ Math.imul(k + 1, 2654435761)) >>> 0);
      // juvenile leaves near the growing tip of trunk and limbs, fading as branches take over
      if (depth <= 1) {
        const w = depth === 0 ? 1 - sstep(.3, .58, u) : 1 - sstep(.3, .75, bb.kidMax);
        if (w > .02) {
          const n = clamp(2 + Math.floor(bb.L * (depth === 0 ? 9 : 8)), 2, depth === 0 ? 16 : 10), span = depth === 0 ? .72 : .6;
          for (let k = 0; k < n; k++) {
            const r = lr(k);
            const s = n < 4 ? clamp(1 - k * .11 - .02, .25, 1) : 1 - .02 - k * span / (n - 1), rp = bb.ringsPts, idx = s * (rp.length - 1), i0 = Math.floor(idx), i1 = Math.min(rp.length - 1, i0 + 1), fr = idx - i0;
            const pos = rp[i0].pos.clone().lerp(rp[i1].pos, fr), tan = rp[i0].tan.clone().lerp(rp[i1].tan, fr).normalize();
            const az = k * 2.39996 + r() * .4 + (k % 2 ? Math.PI : 0);
            const side = new V().crossVectors(tan, Math.abs(tan.y) < .9 ? up : new V(1, 0, 0)).normalize().applyAxisAngle(tan, az);
            const dir = side.clone().multiplyScalar(.85).addScaledVector(tan, .55 - k * .02).addScaledVector(up, -.1 - wilt * .3).normalize();
            const size = Math.min(.16, .035 + bb.L * .22) * (k === 0 ? .75 : 1) * w * (.9 + r() * .2);
            const keep = r() < (days < 14 ? 1 : showLeaves);
            if (!keep || size < .006) continue;
            leaves.push({ m: leafMatrix(pos, dir, up.clone().addScaledVector(side, .9).normalize(), size, (r() - .5) * .8), c: pickLeafColour(r, pos.y).clone(), p: pos });
          }
        }
        continue;
      }
      // mature leaves along the outer branches, at fixed spots so they stay put as the tree grows
      const sp = depth === 2 ? .075 : .056, start = depth === 2 ? .3 : .1, full = b.len;
      const stepR = rngOf(b.seed ^ 0x5eed); let li = 0;
      for (let s = start * full; s <= full; s += sp * (.8 + stepR() * .4)) {
        const r = lr(1000 + li++);
        const pair = 2, rr = r(), rr2 = r(), rr3 = r(), rr4 = r();
        if (s > bb.L) continue;
        const grow = sstep(0, .12, bb.L - s) * (depth === 4 ? sstep(0, .5, bb.f) : 1);
        const sn = s / bb.L, rp = bb.ringsPts, idx = sn * (rp.length - 1), i0 = Math.min(rp.length - 2, Math.floor(idx)), fr = idx - i0;
        const pos = rp[i0].pos.clone().lerp(rp[i0 + 1].pos, fr), tan = rp[i0].tan.clone().lerp(rp[i0 + 1].tan, fr).normalize();
        for (let pIdx = 0; pIdx < pair; pIdx++) {
          const keep = (pIdx ? rr3 : rr) < showLeaves; const az = (s * 9.1 + pIdx * Math.PI + rr2 * .8);
          const side = new V().crossVectors(tan, Math.abs(tan.y) < .9 ? up : new V(1, 0, 0)).normalize().applyAxisAngle(tan, az);
          const out = new V(pos.x, 0, pos.z).normalize();
          const dir = side.clone().multiplyScalar(.75).addScaledVector(tan, .45).addScaledVector(out, .25).addScaledVector(up, -.18 - wilt * .35).normalize();
          const size = (.095 + rr4 * .06) * grow * (golden ? 1.05 : 1);
          if (!keep || size < .01) continue;
          const c = pickLeafColour(r, pos.y).clone();
          if (golden && r() < .14) c.setHex(0xf3c64a);
          const L = { m: leafMatrix(pos.clone().addScaledVector(side, .01), dir, up.clone().addScaledVector(side, .7).addScaledVector(out, .4).normalize(), size, (r() - .5) * 1.2), c, p: pos };
          leaves.push(L);
          if (pos.y > maxY) maxY = pos.y; const hz = Math.hypot(pos.x, pos.z); if (hz > maxR) maxR = hz;
        }
      }
      // blossom on twig tips in spring (from 30 days)
      if (season === "spring" && days >= 30 && depth >= 3 && bb.f > .6) {
        const r = lr(5000);
        const n = 1 + Math.floor(r() * 3);
        for (let k = 0; k < n; k++) {
          const s = .55 + r() * .45, rp = bb.ringsPts, idx = s * (rp.length - 1), i0 = Math.min(rp.length - 2, Math.floor(idx)), fr = idx - i0;
          const pos = rp[i0].pos.clone().lerp(rp[i0 + 1].pos, fr);
          const dir = new V(r() - .5, .8 + r() * .4, r() - .5).normalize();
          const m = new T.Matrix4().compose(pos, q.setFromUnitVectors(up, dir), sc.set(1, 1, 1).multiplyScalar(.075 + r() * .03));
          const pink = r(); flowers.push({ m, c: new T.Color().setRGB(1, lerp(.72, .95, pink), lerp(.82, .97, pink)) });
        }
      }
      // fruit in summer and autumn (from 100 days)
      if ((season === "summer" || season === "autumn") && days >= 100 && depth === 3 && bb.f > .8 && lr(6000)() < .5) {
        const r = lr(6001);
        const s = .4 + r() * .4, rp = bb.ringsPts, idx = s * (rp.length - 1), i0 = Math.min(rp.length - 2, Math.floor(idx));
        const pos = rp[i0].pos.clone(); pos.y -= .07;
        fruit.push({ p: pos, s: .04 + r() * .015, c: new T.Color(season === "autumn" ? 0xd8452b : (r() < .5 ? 0xd94b2a : 0xe0782f)) });
      }
      if (depth >= 3 && bb.f > .5) S.leafSpots.push(bb.ringsPts[bb.ringsPts.length - 1].pos);
    }
    if (leaves.length) {
      const lm = windify(new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, side: T.DoubleSide, emissive: 0x0d1a08, emissiveIntensity: golden ? .3 : .15 }), S.U, .035, false);
      const ld = windify(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), S.U, .035, false);
      const im = new T.InstancedMesh(S.geo.leaf, lm, leaves.length); im.userData.keepGeo = true; im.customDepthMaterial = ld;
      leaves.forEach((l, i) => { im.setMatrixAt(i, l.m); im.setColorAt(i, l.c); });
      im.castShadow = true; im.receiveShadow = true; S.tree.add(im); S.leafMesh = im;
      S.leafList = leaves;
    } else { S.leafList = []; S.leafMesh = null; }
    if (flowers.length) {
      const fm = windify(new T.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: T.DoubleSide, emissive: 0x2a1820, emissiveIntensity: .25 }), S.U, .03, false);
      const im = new T.InstancedMesh(S.geo.flower, fm, flowers.length); im.userData.keepGeo = true;
      flowers.forEach((f, i) => { im.setMatrixAt(i, f.m); im.setColorAt(i, f.c); }); im.castShadow = true; S.tree.add(im);
    }
    if (fruit.length) {
      const fg = new T.SphereGeometry(1, 16, 12), fm = new T.MeshStandardMaterial({ roughness: .35, metalness: 0 });
      const im = new T.InstancedMesh(fg, fm, fruit.length);
      const stemG = new T.CylinderGeometry(.004, .004, .07, 5); stemG.translate(0, .035, 0);
      const stems = new T.InstancedMesh(stemG, new T.MeshStandardMaterial({ color: 0x5a4030 }), fruit.length);
      fruit.forEach((f, i) => {
        im.setMatrixAt(i, new T.Matrix4().compose(f.p, new T.Quaternion(), new V(f.s, f.s * 1.05, f.s))); im.setColorAt(i, f.c);
        stems.setMatrixAt(i, new T.Matrix4().compose(f.p.clone().add(new V(0, f.s * .8, 0)), new T.Quaternion(), new V(1, 1, 1)));
      });
      im.castShadow = true; S.tree.add(im); S.tree.add(stems);
    }

    buildExtras(days, maxY, maxR);
    S.frame = { H: Math.max(.12, maxY), R: Math.max(.12, maxR) };
  }

  /* the seed, before day one */
  function buildSeed() {
    const g = S.tree;
    const mound = new T.Mesh(new T.SphereGeometry(.16, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: 0x5b3d2a, roughness: 1 }));
    mound.scale.set(1, .32, 1); mound.position.y = groundY(0, 0) - .005; mound.receiveShadow = mound.castShadow = true; g.add(mound);
    const seed = new T.Mesh(new T.SphereGeometry(.03, 24, 16), new T.MeshStandardMaterial({ color: 0x8a5a32, roughness: .5 }));
    seed.scale.set(1, .7, 1.4); seed.rotation.set(.3, .5, .4); seed.position.set(.01, groundY(0, 0) + .045, 0); seed.castShadow = true; g.add(seed);
    const glow = new T.Sprite(new T.SpriteMaterial({ map: S.tex.soft, color: 0xffe9a8, transparent: true, depthWrite: false, opacity: .55, blending: T.AdditiveBlending }));
    glow.scale.set(.32, .32, 1); glow.position.copy(seed.position); g.add(glow); S.seedGlow = glow;
  }

  /* birds, butterflies, lantern, swing, fairy lights and other unlocks */
  function buildExtras(days, H, R) {
    disposeGroup(S.fx);
    const V = T.Vector3, r = rngOf(S.seed ^ 0x51ed), fx = S.fx;
    S.anim = [];
    const night = S.time === "night" || S.time === "dusk";
    const month = new Date().getMonth();

    // ground: daisies in spring and summer, fallen leaves in autumn
    { const n = S.season === "spring" ? 180 : S.season === "summer" ? 90 : 0, m4 = new T.Matrix4(), q = new T.Quaternion(), c = new T.Color();
      for (let i = 0; i < 180; i++) {
        if (i < n) { const a = r() * 6.283, d = .5 + Math.sqrt(r()) * 6, x = Math.cos(a) * d, z = Math.sin(a) * d;
          m4.compose(new V(x, groundY(x, z) + .07, z), q.setFromEuler(new T.Euler((r() - .5) * .4, r() * 6, (r() - .5) * .4)), new V(1, 1, 1).multiplyScalar(.045 + r() * .02));
          S.daisies.setMatrixAt(i, m4); S.daisies.setColorAt(i, c.setHex(r() < .7 ? 0xffffff : r() < .5 ? 0xffe36b : 0xc9a8ff)); }
        else S.daisies.setMatrixAt(i, m4.makeScale(0, 0, 0));
      }
      S.daisies.instanceMatrix.needsUpdate = true; if (S.daisies.instanceColor) S.daisies.instanceColor.needsUpdate = true; }
    { const n = S.season === "autumn" ? Math.round(80 + clamp(days / 60, 0, 1) * 340) : S.season === "winter" ? 0 : 0, m4 = new T.Matrix4(), c = new T.Color(), pal = PAL.autumn.leaf;
      for (let i = 0; i < 420; i++) {
        if (i < n && days > 0) { const a = r() * 6.283, d = Math.pow(r(), .7) * Math.max(1, R * 1.25 + .5), x = Math.cos(a) * d, z = Math.sin(a) * d;
          const e = new T.Euler(-Math.PI / 2 + (r() - .5) * .3, 0, r() * 6.283, "XYZ");
          m4.compose(new V(x, groundY(x, z) + .012 + r() * .01, z), new T.Quaternion().setFromEuler(e), new V(1, 1, 1).multiplyScalar(.1 + r() * .06));
          S.litter.setMatrixAt(i, m4); S.litter.setColorAt(i, c.setHex(pal[Math.floor(r() * pal.length)]).offsetHSL(0, -.1, -.08)); }
        else S.litter.setMatrixAt(i, m4.makeScale(0, 0, 0));
      }
      S.litter.instanceMatrix.needsUpdate = true; if (S.litter.instanceColor) S.litter.instanceColor.needsUpdate = true; }

    if (days <= 0) return;

    // butterflies (14+ days, day time, spring and summer)
    if (days >= 14 && !night && (S.season === "spring" || S.season === "summer")) {
      const wingShape = new T.Shape(); wingShape.moveTo(0, 0); wingShape.bezierCurveTo(.4, .5, 1, .4, .9, 0); wingShape.bezierCurveTo(1, -.4, .4, -.6, 0, 0);
      const wg = new T.ShapeGeometry(wingShape, 6);
      const cols = [0xffb13b, 0x67b7ff, 0xffffff, 0xff7aa8];
      for (let i = 0; i < 4; i++) {
        const b = new T.Group(), mat = new T.MeshStandardMaterial({ color: cols[i], side: T.DoubleSide, roughness: .6, emissive: cols[i], emissiveIntensity: .12 });
        const L = new T.Mesh(wg, mat), Rw = new T.Mesh(wg, mat); Rw.scale.x = -1; Rw.userData.keepGeo = true;
        const body = new T.Mesh(new T.CapsuleGeometry(.04, .25, 3, 6), new T.MeshStandardMaterial({ color: 0x2a2018 })); body.rotation.x = Math.PI / 2;
        const wl = new T.Group(); wl.add(L); const wr = new T.Group(); wr.add(Rw); wl.rotation.x = wr.rotation.x = -Math.PI / 2;
        b.add(body, wl, wr); b.scale.setScalar(.09); fx.add(b);
        const ph = r() * 10, rad = Math.max(.6, R * .9 + .4), hh = Math.max(.25, H * .5);
        S.anim.push(t => {
          const a = t * .35 + ph; b.position.set(Math.cos(a) * rad + Math.sin(t * 1.3 + ph) * .3, hh * (.4 + .5 * (.5 + .5 * Math.sin(t * .6 + ph * 2))), Math.sin(a * 1.1) * rad);
          b.rotation.y = -a; const f = Math.sin(t * 22 + ph) * .9; wl.rotation.z = f; wr.rotation.z = -f;
        });
      }
    }
    // birds (60+ days) circling above, then perching
    if (days >= 60 && !night) {
      for (let i = 0; i < 3; i++) {
        const b = new T.Group(), m = new T.MeshStandardMaterial({ color: 0x2b2f3a, roughness: .7 });
        const body = new T.Mesh(new T.SphereGeometry(.5, 10, 8), m); body.scale.set(.55, .5, 1.3);
        const head = new T.Mesh(new T.SphereGeometry(.28, 8, 6), m); head.position.set(0, .2, .6);
        const beak = new T.Mesh(new T.ConeGeometry(.08, .25, 6), new T.MeshStandardMaterial({ color: 0xe0a030 })); beak.rotation.x = Math.PI / 2; beak.position.set(0, .18, .9);
        const wingG = new T.BufferGeometry(); wingG.setAttribute("position", new T.Float32BufferAttribute([0, 0, .35, 0, 0, -.3, 1.3, 0, -.15], 3)); wingG.computeVertexNormals();
        const wm = new T.MeshStandardMaterial({ color: 0x343a48, side: T.DoubleSide, roughness: .7 });
        const wL = new T.Mesh(wingG, wm), wR = new T.Mesh(wingG, wm); wR.scale.x = -1; wR.userData.keepGeo = true;
        b.add(body, head, beak, wL, wR); b.scale.setScalar(.12); fx.add(b);
        const ph = i * 2.1 + r(), rad = R + 1.2 + i * .4, hh = H + .6 + i * .3;
        S.anim.push(t => { const a = t * (.45 + i * .05) + ph; b.position.set(Math.cos(a) * rad, hh + Math.sin(t * 1.4 + ph) * .25, Math.sin(a) * rad); b.rotation.y = -a; const f = Math.sin(t * 9 + ph) * .7; wL.rotation.z = f; wR.rotation.z = -f; });
      }
    }
    // fireflies at night (30+ days)
    if (days >= 30 && night && S.season !== "winter") {
      const n = 60, p = new Float32Array(n * 3), sz = new Float32Array(n), ph = new Float32Array(n), col = new Float32Array(n * 3), seeds = [];
      for (let i = 0; i < n; i++) { seeds.push([r() * 6.283, .3 + r() * (R + 1.5), .1 + r() * Math.max(.6, H * .8), r() * 10]); sz[i] = .5 + r() * .5; ph[i] = r(); col.set([1, .92, .45], i * 3); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("aSize", new T.BufferAttribute(sz, 1)); g.setAttribute("aPhase", new T.BufferAttribute(ph, 1)); g.setAttribute("aColor", new T.BufferAttribute(col, 3));
      const pts = new T.Points(g, glowMaterial(S.U, true)); pts.material.uniforms.uScale.value = .25; fx.add(pts);
      S.anim.push(t => { for (let i = 0; i < n; i++) { const s = seeds[i], a = s[0] + t * .08 + Math.sin(t * .5 + s[3]) * .3; p[i * 3] = Math.cos(a) * s[1]; p[i * 3 + 1] = s[2] + Math.sin(t * .7 + s[3]) * .25; p[i * 3 + 2] = Math.sin(a) * s[1]; } g.attributes.position.needsUpdate = true; });
    }
    // fairy lights in December (7+ days), lanterns in May (Vesak) and a lantern from 100 days
    const lights = [];
    if (month === 11 && days >= 7 && S.leafSpots.length + S.twigTips.length) {
      const cols = [[1, .55, .3], [1, .85, .4], [.5, .8, 1], [1, .45, .6], [.6, 1, .6]];
      const tips = S.twigTips.length ? S.twigTips : [];
      tips.forEach((b, i) => { const rp = b.built.ringsPts; for (let k = 1; k < rp.length; k += 2) { if (r() < .55) lights.push([rp[k].pos, cols[(i + k) % cols.length]]); } });
      const trunk = S.plan.trunk.built; if (trunk) { const rp = trunk.ringsPts; for (let k = 2; k < rp.length - 1; k++) { const a = k * 1.3; const rr = rp[k].r * 1.05; lights.push([rp[k].pos.clone().add(new V(Math.cos(a) * rr, 0, Math.sin(a) * rr)), cols[k % cols.length]]); } }
    }
    if (lights.length) {
      const n = Math.min(lights.length, 400), p = new Float32Array(n * 3), sz = new Float32Array(n), ph = new Float32Array(n), col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const [pos, c] = lights[Math.floor(i * lights.length / n)]; p.set([pos.x, pos.y, pos.z], i * 3); sz[i] = .45 + r() * .2; ph[i] = r(); col.set(c, i * 3); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("aSize", new T.BufferAttribute(sz, 1)); g.setAttribute("aPhase", new T.BufferAttribute(ph, 1)); g.setAttribute("aColor", new T.BufferAttribute(col, 3));
      const pts = new T.Points(g, glowMaterial(S.U, true)); pts.material.uniforms.uScale.value = night ? .16 : .08; fx.add(pts);
      const bulbs = new T.InstancedMesh(new T.SphereGeometry(.012, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff }), n);
      const m4 = new T.Matrix4(), c = new T.Color(); for (let i = 0; i < n; i++) { m4.makeTranslation(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); bulbs.setMatrixAt(i, m4); bulbs.setColorAt(i, c.setRGB(col[i * 3], col[i * 3 + 1], col[i * 3 + 2])); }
      fx.add(bulbs);
    }
    const lanterns = [];
    if (days >= 100 && S.limbs.length) lanterns.push([S.limbs[Math.floor(r() * S.limbs.length)], 0xffb347]);
    if (month === 4 && days >= 30 && S.limbs.length) { const cols = [0xff5a5a, 0xffd23f, 0x5ad1ff, 0xff7af0, 0x7dff8a]; for (let i = 0; i < Math.min(5, S.limbs.length); i++) lanterns.push([S.limbs[(i * 3 + 1) % S.limbs.length], cols[i]]); }
    lanterns.forEach(([limb, col], i) => {
      const bb = limb.built, rp = bb.ringsPts, at = rp[Math.floor(rp.length * (.55 + (i % 3) * .1))] || rp[rp.length - 1];
      const len = .35 + (i % 2) * .15, top = at.pos.clone(); top.y -= at.r;
      const string = new T.Mesh(new T.CylinderGeometry(.004, .004, len, 4), new T.MeshStandardMaterial({ color: 0x3a2a1a })); string.position.copy(top).add(new V(0, -len / 2, 0)); fx.add(string);
      const lan = new T.Group(); lan.position.copy(top).add(new V(0, -len - .1, 0));
      const body = new T.Mesh(new T.SphereGeometry(.1, 16, 12), new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: night ? 1.6 : .35, roughness: .6, transparent: true, opacity: .95 }));
      body.scale.set(1, .85, 1); lan.add(body);
      for (const y of [.085, -.085]) { const cap = new T.Mesh(new T.CylinderGeometry(.045, .05, .025, 12), new T.MeshStandardMaterial({ color: 0x5a3a1a })); cap.position.y = y; lan.add(cap); }
      fx.add(lan);
      if (night) { const pl = new T.PointLight(col, 1.4, 4, 1.6); pl.position.copy(lan.position); fx.add(pl); const halo = new T.Sprite(new T.SpriteMaterial({ map: S.tex.soft, color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .6 })); halo.scale.set(.7, .7, 1); halo.position.copy(lan.position); fx.add(halo); }
      const ph = r() * 6; S.anim.push(t => { lan.rotation.z = Math.sin(t * 1.1 + ph) * .05 * S.U.wind.value; });
    });
    // a swing on a low branch (200+ days)
    if (days >= 200) {
      let best = null, bs = -1;
      for (const L of S.limbs) { const rp = L.built.ringsPts, p = rp[Math.floor(rp.length * .45)].pos, horiz = Math.hypot(p.x, p.z); const sc = (p.y > 1.2 && p.y < 3.2 ? 1 : 0) * horiz; if (sc > bs) { bs = sc; best = p; } }
      if (best && bs > .5) {
        const sw = new T.Group(); sw.position.copy(best); fx.add(sw);
        const drop = best.y - groundY(best.x, best.z) - .45, out = new V(best.x, 0, best.z).normalize(), side = new V(-out.z, 0, out.x);
        const ropeM = new T.MeshStandardMaterial({ color: 0xc8b48a, roughness: .9 });
        for (const sgn of [-1, 1]) { const rope = new T.Mesh(new T.CylinderGeometry(.008, .008, drop, 5), ropeM); rope.position.copy(side.clone().multiplyScalar(sgn * .18)).add(new V(0, -drop / 2, 0)); sw.add(rope); }
        const seat = new T.Mesh(new T.BoxGeometry(.48, .03, .16), new T.MeshStandardMaterial({ color: 0x8b5a3c, roughness: .8 })); seat.position.y = -drop; seat.lookAt(seat.position.clone().add(out)); seat.rotateY(Math.PI / 2);
        seat.castShadow = true; sw.add(seat);
        S.anim.push(t => { sw.rotation.x = Math.sin(t * 1.2) * .06 * out.z; sw.rotation.z = -Math.sin(t * 1.2) * .06 * out.x; });
      }
    }
    // golden sparkles for a year-long streak
    if (days >= 365) {
      const n = 80, p = new Float32Array(n * 3), sz = new Float32Array(n), ph = new Float32Array(n), col = new Float32Array(n * 3), sd = [];
      for (let i = 0; i < n; i++) { sd.push([r() * 6.283, r() * R, r() * H, .1 + r() * .2]); sz[i] = .25 + r() * .3; ph[i] = r(); col.set([1, .85, .4], i * 3); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("aSize", new T.BufferAttribute(sz, 1)); g.setAttribute("aPhase", new T.BufferAttribute(ph, 1)); g.setAttribute("aColor", new T.BufferAttribute(col, 3));
      const pts = new T.Points(g, glowMaterial(S.U, true)); pts.material.uniforms.uScale.value = .15; fx.add(pts);
      S.anim.push(t => { for (let i = 0; i < n; i++) { const s = sd[i], y = (s[2] + t * s[3]) % (H * 1.1); p[i * 3] = Math.cos(s[0] + t * .1) * s[1]; p[i * 3 + 1] = y; p[i * 3 + 2] = Math.sin(s[0] + t * .1) * s[1]; } g.attributes.position.needsUpdate = true; });
    }
  }

  /* ---------- falling things: snow, petals, leaves ---------- */
  function buildWeather() {
    if (S.weather) { disposeGroup(S.weather); S.scene.remove(S.weather); }
    const w = new T.Group(); S.scene.add(w); S.weather = w; S.fall = null; S.snow = null;
    const r = rngOf(99);
    if (S.season === "winter") {
      const n = S.coarse ? 1200 : 2200, p = new Float32Array(n * 3), sz = new Float32Array(n), ph = new Float32Array(n), col = new Float32Array(n * 3), v = [];
      for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 9; p.set([Math.cos(a) * d, r() * 12 - 1, Math.sin(a) * d], i * 3); sz[i] = .06 + r() * .08; ph[i] = -1; col.set([1, 1, 1], i * 3); v.push(.25 + r() * .35, r() * 6.283); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("aSize", new T.BufferAttribute(sz, 1)); g.setAttribute("aPhase", new T.BufferAttribute(ph, 1)); g.setAttribute("aColor", new T.BufferAttribute(col, 3));
      const m = glowMaterial(S.U, false); const pts = new T.Points(g, m); w.add(pts); S.snow = { p, v, g, n };
    }
    if (S.shown > 0 && S.season !== "winter" && S.leafSpots.length >= 3) {
      const autumn = S.season === "autumn", spring = S.season === "spring" && S.days >= 30;
      const count = autumn ? 70 : spring ? 60 : 14;
      const geo = spring ? S.geo.petal : S.geo.leaf;
      const mat = new T.MeshStandardMaterial({ vertexColors: !spring, side: T.DoubleSide, roughness: .7, color: spring ? 0xffd6e4 : 0xffffff });
      const im = new T.InstancedMesh(geo, mat, count); im.userData.keepGeo = true; im.castShadow = true; w.add(im);
      const items = [], pal = PAL[S.season].leaf, c = new T.Color();
      for (let i = 0; i < count; i++) { items.push(newFaller(r, true)); if (!spring) im.setColorAt(i, c.setHex(pal[i % pal.length])); }
      S.fall = { im, items, r, size: spring ? .05 : .11 };
    }
  }
  function newFaller(r, initial) {
    const spots = S.leafSpots && S.leafSpots.length ? S.leafSpots : [new T.Vector3(0, S.frame ? S.frame.H : 1, 0)];
    const s = spots[Math.floor(r() * spots.length)];
    return { p: s.clone().add(new T.Vector3((r() - .5) * .3, -.05, (r() - .5) * .3)), v: .25 + r() * .35, sp: r() * 6.283, spin: new T.Vector3(r() * 3, r() * 3, r() * 3), rot: new T.Euler(r() * 6, r() * 6, r() * 6), wait: initial ? r() * 14 : r() * 6, life: 0, land: 0 };
  }

  /* ---------- season and time of day ---------- */
  const SKY = {
    day: { top: 0x4b9ae8, hor: 0xcfe6ff, bot: 0x9cb8d4, sun: 0xfff2d6, sunI: 2.4, hemi: .85, sunEl: .95 },
    dawn: { top: 0x4a5fa8, hor: 0xffb48a, bot: 0x6a6f94, sun: 0xffc48a, sunI: 1.6, hemi: .55, sunEl: .22 },
    dusk: { top: 0x3a4a8c, hor: 0xf3a07c, bot: 0x4d4560, sun: 0xff9a5a, sunI: 1.3, hemi: .45, sunEl: .14 },
    night: { top: 0x050a1c, hor: 0x1a2548, bot: 0x0b1024, sun: 0x9fb4ff, sunI: .35, hemi: .2, sunEl: .7 }
  };
  function applyLook() {
    const k = SKY[S.time], winter = S.season === "winter", sm = S.sky.material.uniforms;
    sm.top.value.setHex(k.top); sm.hor.value.setHex(k.hor); sm.bot.value.setHex(k.bot);
    if (winter && S.time === "day") { sm.top.value.setHex(0x86aed6); sm.hor.value.setHex(0xe4edf6); }
    if (S.season === "autumn" && S.time === "day") sm.hor.value.lerp(new T.Color(0xffe2b8), .35);
    S.scene.fog.color.copy(sm.hor.value);
    const night = S.time === "night";
    const az = .8, el = k.sunEl, dir = new T.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).normalize();
    sm.sunDir.value.copy(dir); sm.sunCol.value.setHex(night ? 0x000000 : k.sun).multiplyScalar(night ? 0 : 1);
    S.sun.color.setHex(k.sun); S.sun.intensity = k.sunI * (winter ? .85 : 1);
    S.hemi.intensity = k.hemi * 1.25 * (winter ? 1.15 : 1); S.amb.intensity = night ? .12 : .35; S.amb.color.copy(sm.hor.value).lerp(new T.Color(0xffffff), .6); S.hemi.color.copy(sm.top.value).lerp(new T.Color(0xffffff), .5);
    S.hemi.groundColor.setHex(winter ? 0xb8c4d0 : night ? 0x101820 : 0x5a6a40);
    S.sunDir = dir;
    S.stars.visible = night || S.time === "dusk"; S.stars.material.uniforms.uScale.value = night ? 1 : .5;
    S.moon.visible = night; S.moon.position.copy(new T.Vector3(-.6, .5, -.62).normalize().multiplyScalar(170));
    S.renderer.toneMappingExposure = night ? 1.25 : S.time === "day" ? 1.0 : 1.1;
    S.clouds.children.forEach(c => { c.material.color.setHex(night ? 0x2a3350 : S.time === "day" ? 0xffffff : 0xffc8b0); c.material.opacity = night ? .5 : .8; });
    // ground and grass colours
    const pal = PAL[S.season], gc = new T.Color(), a = new T.Color(pal.ground[0]), b = new T.Color(pal.ground[1]), soil = new T.Color(winter ? 0xe8eef5 : 0x5b3f2c);
    const pos = S.ground.geometry.attributes.position, col = S.ground.geometry.attributes.color;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), rr = Math.hypot(x, z), n = .5 + .5 * Math.sin(x * 2.3 + z * 1.1) * Math.cos(z * 2.9 - x * .7);
      gc.copy(a).lerp(b, n); gc.lerp(soil, 1 - sstep(.18, .42, rr));
      if (rr > 6.85) gc.multiplyScalar(.75);
      col.setXYZ(i, gc.r, gc.g, gc.b);
    }
    col.needsUpdate = true;
    const ga = new T.Color(pal.grass[0]), gb = new T.Color(pal.grass[1]), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    S.grassData.forEach((d, i) => {
      const hide = winter ? 0 : 1, soilHide = sstep(.32, .5, d.r);
      const h = d.h * hide * soilHide;
      e.set(d.tilt * .4, d.rot, d.tilt); m4.compose(new T.Vector3(d.x, d.y - .01, d.z), q.setFromEuler(e), new T.Vector3(d.w, Math.max(h, .0001), d.w));
      S.grass.setMatrixAt(i, m4); gc.copy(ga).lerp(gb, d.v);
      if (S.time === "night") gc.multiplyScalar(.9);
      S.grass.setColorAt(i, gc);
    });
    S.grass.instanceMatrix.needsUpdate = true; S.grass.instanceColor.needsUpdate = true;
    // snow caps on rocks
    S.rocks.forEach(m => { const p = m.geometry.attributes.position, c = m.geometry.attributes.color, nn = m.geometry.attributes.normal; const bc = m.userData.base, sw = new T.Color(0xf3f7fc); for (let i = 0; i < p.count; i++) { const s = winter ? sstep(.25, .6, nn.getY(i)) : 0; c.setXYZ(i, lerp(bc.r, sw.r, s), lerp(bc.g, sw.g, s), lerp(bc.b, sw.b, s)); } c.needsUpdate = true; });
  }

  /* ---------- camera ---------- */
  function frameFor(fr) {
    const H = fr.H, R = fr.R, size = Math.max(H, R * 2);
    const asp = S.camera ? S.camera.aspect : 1, narrow = Math.pow(Math.max(1, .8 / Math.max(.3, asp)), .85);
    return { ty: Math.max(.05, H * .5), dist: Math.max(.6, size * 1.75 + .3) * narrow };
  }
  function placeSun() {
    const fr = S.frame || { H: 1, R: 1 }, ext = Math.max(1.2, Math.max(fr.H, fr.R * 2) * .75 + .6);
    const dir = S.sunDir || new T.Vector3(.4, .9, .3);
    S.sun.position.copy(dir).multiplyScalar(ext * 3 + 4).add(new T.Vector3(0, fr.H * .4, 0)); S.sun.target.position.set(0, fr.H * .4, 0);
    const c = S.sun.shadow.camera; c.left = c.bottom = -ext; c.right = c.top = ext; c.near = .1; c.far = ext * 6 + 10; c.updateProjectionMatrix();
  }

  /* ============================================================
     Open / close and the UI
     ============================================================ */
  async function open(opts) {
    if (S) return;
    css();
    const o = Object.assign({ days: 0, best: 0, paused: false, today: false, seed: "lumen" }, opts || {});
    const root = document.createElement("div"); root.className = "lt"; root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "Streak tree");
    root.innerHTML = '<canvas aria-label="Your streak tree in 3D. Drag to look around."></canvas><div class="lt-load">Growing your tree…</div>';
    document.body.appendChild(root); requestAnimationFrame(() => root.classList.add("on"));
    S = { root, days: Math.max(0, o.days | 0), shown: Math.max(0, o.days | 0), best: o.best | 0, paused: !!o.paused, today: !!o.today, seed: hashStr(String(o.seed || "lumen")), seasonPick: "auto", timePick: "auto", alive: true };
    S.season = seasonNow(); S.time = timeNow();
    try { await loadThree(); } catch (e) { root.querySelector(".lt-load").textContent = "Could not load the 3D view. Check your connection."; setTimeout(close, 2500); return; }
    if (!S || !S.alive) return;
    T = window.THREE;
    try {
      makeScene(root.querySelector("canvas"));
      S.geo = { leaf: leafGeometry(), flower: flowerGeometry(), petal: petalGeometry() };
      S.plan = planTree(S.seed);
      rebuild(true);
    } catch (e) { console.error(e); root.querySelector(".lt-load").textContent = "Your device could not show the 3D tree."; setTimeout(close, 2500); return; }
    root.querySelector(".lt-load").remove();
    ui();
    controls();
    resize(); addEventListener("resize", resize);
    document.addEventListener("visibilitychange", vis);
    S.last = performance.now(); S.t = 0; loop();
  }
  function rebuild(snap, quick) {
    buildTree(S.shown);
    if (!quick) applyLook();
    if (!S.replaying) buildWeather();
    placeSun();
    const f = frameFor(S.frame);
    if (snap || !S.cam) S.cam = { theta: .65, phi: S.frame.H < .8 ? 1.0 : 1.2, dist: f.dist, ty: f.ty, goal: f };
    else S.cam.goal = f;
    if (snap) { S.cam.dist = f.dist; S.cam.ty = f.ty; }
  }
  function close() {
    if (!S) return;
    const s = S; s.alive = false; S = null;
    cancelAnimationFrame(s.raf);
    removeEventListener("resize", resize); document.removeEventListener("visibilitychange", vis);
    s.root.classList.remove("on");
    setTimeout(() => {
      try {
        if (s.scene) s.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); }); });
        if (s.tex) { s.tex.dot.dispose(); s.tex.soft.dispose(); s.tex.cloud.dispose(); s.tex.bark.map.dispose(); s.tex.bark.bump.dispose(); }
        if (s.geo) Object.values(s.geo).forEach(g => g.dispose());
        if (s.renderer) { s.renderer.dispose(); s.renderer.forceContextLoss(); }
      } catch (e) {}
      s.root.remove();
    }, 360);
  }
  const isOpen = () => !!S;

  function nextMile(d) { for (const m of MILES) if (d < m[0]) return m; return null; }
  function prevMileDay(d) { let p = 0; for (const m of MILES) if (d >= m[0]) p = m[0]; return p; }

  function ui() {
    const r = S.root, d = S.days;
    const top = document.createElement("div"); top.className = "lt-top";
    top.innerHTML = '<button type="button" class="lt-x" aria-label="Close the streak tree"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '<div class="lt-ttl"><small>Streak tree</small><b id="ltStage"></b></div><div class="lt-days"><b id="ltDays"></b><span id="ltDaysL"></span></div>';
    r.appendChild(top);
    top.querySelector(".lt-x").onclick = close;
    const msg = document.createElement("div"); msg.className = "lt-msg"; r.appendChild(msg);
    if (d === 0) msg.textContent = "Study for a minute today to plant your seed.";
    else if (S.paused) { msg.textContent = "Your tree is thirsty. Study today to keep it growing."; msg.classList.add("warn"); }
    else if (!S.today) msg.textContent = "Study today and your tree grows another day.";
    else msg.textContent = "Watered today. See you tomorrow.";
    setTimeout(() => { if (msg.isConnected) { msg.style.transition = "opacity 1s"; msg.style.opacity = "0"; } }, 6500);

    const sh = document.createElement("div"); sh.className = "lt-sheet";
    const sLabel = s => s[0].toUpperCase() + s.slice(1);
    sh.innerHTML = '<div class="lt-next"><span id="ltNext"></span><span id="ltTogo"></span></div><div class="lt-bar"><i id="ltBar"></i></div>' +
      '<div class="lt-row" id="ltSeason"><small>Season</small>' + ['auto'].concat(SEASONS).map(s => '<button type="button" class="lt-chip" data-s="' + s + '" aria-pressed="' + (s === "auto") + '">' + (s === "auto" ? "Now · " + sLabel(seasonNow()) : sLabel(s)) + "</button>").join("") + "</div>" +
      '<div class="lt-row" id="ltTime"><small>Time</small>' + [["auto", "Now"], ["dawn", "Dawn"], ["day", "Day"], ["dusk", "Dusk"], ["night", "Night"]].map(([k, l]) => '<button type="button" class="lt-chip" data-t="' + k + '" aria-pressed="' + (k === "auto") + '">' + l + "</button>").join("") + "</div>" +
      '<div class="lt-btns"><button type="button" class="lt-btn pri" id="ltReplay"' + (d < 2 ? " disabled" : "") + '>Replay growth</button><button type="button" class="lt-btn" id="ltMs" aria-expanded="false">Milestones</button></div>' +
      '<div class="lt-ms" id="ltMsList" hidden>' + MILES.map(([k, t]) => '<div class="' + (d >= k ? "got" : "") + '"><b>' + k + " d</b><span>" + esc(t) + "</span><i>" + (d >= k ? "✓" : k - d + " to go") + "</i></div>").join("") + "</div>";
    r.appendChild(sh);
    const hint = document.createElement("div"); hint.className = "lt-hint"; hint.textContent = "Drag to look around · pinch to zoom · tap to shake"; r.appendChild(hint);
    setTimeout(() => { hint.style.opacity = "0"; }, 5000);
    sh.querySelectorAll("[data-s]").forEach(b => b.onclick = () => {
      S.seasonPick = b.dataset.s; S.season = b.dataset.s === "auto" ? seasonNow() : b.dataset.s;
      sh.querySelectorAll("[data-s]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); rebuild(false);
    });
    sh.querySelectorAll("[data-t]").forEach(b => b.onclick = () => {
      S.timePick = b.dataset.t; S.time = b.dataset.t === "auto" ? timeNow() : b.dataset.t;
      sh.querySelectorAll("[data-t]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); rebuild(false);
    });
    sh.querySelector("#ltMs").onclick = e => { const l = sh.querySelector("#ltMsList"); l.hidden = !l.hidden; e.currentTarget.setAttribute("aria-expanded", String(!l.hidden)); resize(); };
    sh.querySelector("#ltReplay").onclick = replay;
    labels();
  }
  function labels() {
    if (!S) return;
    const d = S.shown, r = S.root;
    r.querySelector("#ltStage").textContent = stageOf(d);
    r.querySelector("#ltDays").textContent = d;
    r.querySelector("#ltDaysL").textContent = d === 1 ? "day streak" : "day streak";
    const n = nextMile(d), p = prevMileDay(d);
    r.querySelector("#ltNext").textContent = n ? n[1] + " at " + n[0] + (n[0] === 1 ? " day" : " days") : "Your tree is fully grown. Keep it golden.";
    r.querySelector("#ltTogo").textContent = n ? (n[0] - d) + " to go" : "Best " + Math.max(S.best, S.days);
    r.querySelector("#ltBar").style.width = (n ? clamp((d - p) / (n[0] - p), 0, 1) * 100 : 100) + "%";
  }
  function replay() {
    if (S.replaying || S.days < 2) return;
    const btn = S.root.querySelector("#ltReplay"); btn.disabled = true;
    const big = document.createElement("div"); big.className = "lt-replay"; S.root.appendChild(big);
    S.replaying = true; const target = S.days, dur = clamp(2500 + target * 12, 3000, 9000), t0 = performance.now();
    let lastShown = -1;
    const step = () => {
      if (!S || !S.alive) return;
      const k = clamp((performance.now() - t0) / dur, 0, 1), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const d = Math.round(e * target);
      if (d !== lastShown) { lastShown = d; S.shown = d; rebuild(false, true); labels(); big.innerHTML = d + "<small>" + esc(stageOf(d)) + "</small>"; }
      if (k < 1) setTimeout(step, 45);
      else { S.replaying = false; S.shown = target; rebuild(false, true); labels(); btn.disabled = false; big.style.transition = "opacity .8s"; big.style.opacity = "0"; setTimeout(() => big.remove(), 900); }
    };
    S.shown = 0; step();
  }

  /* orbit, pinch and tap */
  function controls() {
    const cv = S.root.querySelector("canvas"), pts = new Map();
    let lastX = 0, lastY = 0, pinch0 = 0, dist0 = 0, downT = 0, moved = 0;
    S.idle = 0; S.vel = { th: 0, ph: 0 };
    cv.addEventListener("pointerdown", e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); lastX = e.clientX; lastY = e.clientY; downT = performance.now(); moved = 0; S.idle = 0;
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); dist0 = S.cam.dist; } });
    cv.addEventListener("pointermove", e => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]); S.idle = 0;
      if (pts.size === 1) {
        const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
        S.vel.th = -dx * .006; S.vel.ph = -dy * .005; S.cam.theta += S.vel.th; S.cam.phi = clamp(S.cam.phi + S.vel.ph, .35, 1.52);
      } else if (pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); moved += 10;
        if (pinch0 > 0) S.cam.dist = clamp(dist0 * pinch0 / d, minDist(), 26);
      }
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
      if (pts.size === 0 && moved < 8 && performance.now() - downT < 350) gust();
      if (pts.size < 2) pinch0 = 0;
    };
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    cv.addEventListener("wheel", e => { e.preventDefault(); S.idle = 0; S.cam.dist = clamp(S.cam.dist * Math.exp(e.deltaY * .0012), minDist(), 26); }, { passive: false });
  }
  const minDist = () => Math.max(.18, (S.frame ? Math.max(S.frame.H, S.frame.R) : .2) * .35);
  function gust() {
    S.gust = 1.6;
    if (S.fall) for (let i = 0; i < 8; i++) { const it = S.fall.items[Math.floor(Math.random() * S.fall.items.length)]; Object.assign(it, newFaller(Math.random, false), { wait: Math.random() * .4 }); }
  }

  function resize() {
    if (!S || !S.renderer) return;
    const w = S.root.clientWidth, h = S.root.clientHeight;
    S.renderer.setSize(w, h, false); S.camera.aspect = w / h;
    const sh = S.root.querySelector(".lt-sheet"), wide = w >= 900;
    const off = sh && !wide ? Math.min(h * .2, sh.offsetHeight * .42) : 0;
    if (off > 0) S.camera.setViewOffset(w, h, 0, off, w, h); else S.camera.clearViewOffset();
    S.camera.updateProjectionMatrix();
    if (S.cam && S.frame) { const f = frameFor(S.frame); if (!S.cam.resized) { S.cam.dist = f.dist; S.cam.ty = f.ty; S.cam.resized = true; } S.cam.goal = f; }
  }
  function vis() { if (!S) return; if (!document.hidden) { S.last = performance.now(); loop(); } }

  function loop() {
    if (!S || !S.alive) return;
    cancelAnimationFrame(S.raf);
    if (document.hidden) return;
    S.raf = requestAnimationFrame(loop);
    const now = performance.now(), dt = Math.min(.05, (now - S.last) / 1000); S.last = now; S.t += dt;
    const U = S.U; U.time.value = S.t;
    S.gust = Math.max(0, (S.gust || 0) - dt * .8);
    U.wind.value = (S.season === "winter" ? .6 : 1) * (S.paused ? .7 : 1) + S.gust * 2.5 + Math.sin(S.t * .23) * .25;
    // camera: ease to framing, inertia, slow auto-turn when idle
    const c = S.cam, g = c.goal || frameFor(S.frame);
    c.ty += (g.ty - c.ty) * Math.min(1, dt * 2.5);
    if (S.replaying || c.autoDist !== false) c.dist += (Math.max(g.dist, minDist()) - c.dist) * Math.min(1, dt * (S.replaying ? 2.5 : 1.2));
    S.idle += dt;
    if (S.idle > .15) { S.vel.th *= .92; S.vel.ph *= .9; c.theta += S.vel.th * .5; c.phi = clamp(c.phi + S.vel.ph * .5, .35, 1.52); }
    if (S.idle > 4) c.theta += dt * .06;
    if (S.idle < .2) c.autoDist = false;
    if (S.replaying) c.autoDist = true;
    const sp = Math.sin(c.phi);
    S.camera.position.set(Math.cos(c.theta) * sp * c.dist, c.ty + Math.cos(c.phi) * c.dist, Math.sin(c.theta) * sp * c.dist);
    if (S.camera.position.y < .06) S.camera.position.y = .06;
    S.camera.lookAt(0, c.ty, 0);
    // gentle trunk sway
    S.tree.rotation.z = Math.sin(S.t * .9) * .004 * U.wind.value; S.tree.rotation.x = Math.sin(S.t * .7 + 1) * .003 * U.wind.value;
    if (S.seedGlow && S.seedGlow.parent) { const k = .5 + .5 * Math.sin(S.t * 2.2); S.seedGlow.material.opacity = .25 + k * .45; S.seedGlow.scale.setScalar(.22 + k * .12); }
    if (S.anim) for (const f of S.anim) f(S.t);
    S.clouds.children.forEach(cl => { const a = Math.atan2(cl.position.z, cl.position.x) + dt * cl.userData.v * .02, d = Math.hypot(cl.position.x, cl.position.z); cl.position.x = Math.cos(a) * d; cl.position.z = Math.sin(a) * d; });
    // snow
    if (S.snow) {
      const { p, v, g, n } = S.snow;
      for (let i = 0; i < n; i++) { p[i * 3 + 1] -= v[i * 2] * dt; p[i * 3] += Math.sin(S.t * .8 + v[i * 2 + 1]) * dt * .12; if (p[i * 3 + 1] < -1) { p[i * 3 + 1] = 11; } }
      g.attributes.position.needsUpdate = true;
    }
    // falling leaves and petals
    if (S.fall) {
      const { im, items, size } = S.fall, m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(size, size, size), hide = new T.Matrix4().makeScale(0, 0, 0);
      items.forEach((it, i) => {
        if (it.wait > 0) { it.wait -= dt; im.setMatrixAt(i, hide); return; }
        if (it.land > 0) { it.land += dt; if (it.land > 3) Object.assign(it, newFaller(S.fall.r, false)); }
        else {
          it.life += dt; it.p.y -= it.v * dt; it.p.x += Math.sin(S.t * 1.3 + it.sp) * dt * .25 + U.wind.value * dt * .08; it.p.z += Math.cos(S.t * 1.1 + it.sp) * dt * .2;
          it.rot.x += it.spin.x * dt; it.rot.y += it.spin.y * dt; it.rot.z += it.spin.z * dt;
          const gy = groundY(it.p.x, it.p.z) + .01; if (it.p.y <= gy) { it.p.y = gy; it.rot.set(-Math.PI / 2, 0, it.rot.z); it.land = .001; }
        }
        const fade = it.land > 0 ? 1 - sstep(2, 3, it.land) : 1;
        sc.setScalar(size * fade); m4.compose(it.p, q.setFromEuler(it.rot), sc); im.setMatrixAt(i, m4);
      });
      im.instanceMatrix.needsUpdate = true;
    }
    S.renderer.render(S.scene, S.camera);
  }

  window.LumenTree = { open, close, isOpen, _state: () => S };
})();
