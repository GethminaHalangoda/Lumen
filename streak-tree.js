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
  const STAGES = [[0, "Seed"], [1, "Sprout"], [2, "Seedling"], [4, "Sapling"], [7, "Young tree"], [14, "Flowering tree"], [21, "Mature tree"], [30, "Grand tree"], [45, "Old tree"], [60, "Ancient tree"]];
  const MILES = [
    [1, "Your seed sprouts"], [2, "A seedling with true leaves"], [4, "First branches"], [7, "Butterflies visit"],
    [14, "Blossom in spring and fireflies at night"], [21, "Birds come to live in it"], [30, "Fruit and a glowing lantern"],
    [45, "A swing on a low branch"], [60, "Golden leaves"]
  ];
  const stageOf = d => { let s = STAGES[0][1]; for (const [k, n] of STAGES) if (d >= k) s = n; return s; };
  // streak days -> growth 0..1 (fast at first so every early day shows, full size at a year)
  const FULL = 60;                                    // days to a fully grown tree
  const growthOf = d => d <= 0 ? 0 : Math.min(1, Math.pow(d / FULL, .5));
    const seasonNow = () => { const m = typeof window.__ltMonth === "number" ? window.__ltMonth : new Date().getMonth(); return m >= 2 && m <= 4 ? "spring" : m >= 5 && m <= 7 ? "summer" : m >= 8 && m <= 10 ? "autumn" : "winter"; };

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
.lt-x{width:42px;height:42px;border-radius:50%;border:0;display:grid;place-items:center;background:rgba(10,14,24,.66);color:#fff;cursor:pointer;flex:none}
.lt-x svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.lt-ttl{flex:1;min-width:0;text-shadow:0 1px 8px rgba(0,0,0,.45)}
.lt-ttl small{display:block;font-size:.68rem;letter-spacing:.14em;text-transform:uppercase;opacity:.75;font-weight:700}
.lt-ttl b{display:block;font-size:1.25rem;font-weight:800;line-height:1.15}
.lt-days{text-align:right;text-shadow:0 1px 8px rgba(0,0,0,.45)}
.lt-days b{display:block;font-size:2rem;font-weight:800;line-height:1;font-variant-numeric:tabular-nums}
.lt-days span{font-size:.72rem;opacity:.8;font-weight:600}
.lt-msg{position:absolute;left:50%;top:calc(env(safe-area-inset-top,0px) + 100px);transform:translateX(-50%);max-width:min(88vw,420px);padding:9px 15px;border-radius:999px;background:rgba(10,14,24,.72);font-size:.82rem;font-weight:600;text-align:center;line-height:1.35}
.lt-msg.warn{background:rgba(56,72,132,.9)}
.lt-sheet{position:absolute;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);max-width:520px;margin:0 auto;padding:14px 14px 12px;border-radius:24px;background:rgba(12,16,28,.84);border:1px solid rgba(255,255,255,.1);box-shadow:0 20px 50px -20px rgba(0,0,0,.6)}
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
.lt-ms[hidden]{display:none}
.lt-ms div{display:flex;align-items:center;gap:10px;font-size:.82rem;padding:7px 10px;border-radius:12px;background:rgba(255,255,255,.06)}
.lt-ms div b{width:52px;flex:none;font-variant-numeric:tabular-nums;opacity:.8}
.lt-ms div i{margin-left:auto;font-style:normal;font-weight:800}
.lt-ms div.got{background:rgba(110,200,110,.16)}
.lt-ms div.got i{color:#8fe08a}
.lt-hint{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 250px);font-size:.75rem;font-weight:600;padding:6px 12px;border-radius:999px;background:rgba(10,14,24,.66);opacity:.9;transition:opacity .8s;white-space:nowrap;pointer-events:none}
.lt-load{position:absolute;inset:0;display:grid;place-items:center;font-weight:700;opacity:.8}
.lt-btn[data-k="go"]{background:linear-gradient(135deg,#4fb3e8,#2f86c9);}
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
      const n = [9, 6, 4, 3, 2][depth], pts = [start.clone()];
      let p = start.clone(); const d = dir.clone();
      const bend = [.2, .2, .24, .28, .3][depth], ph = (b.seed & 1023) / 163, sway = depth === 0 ? .17 : 0;
      for (let i = 1; i <= n; i++) {
        d.x += (rnd() - .5) * bend; d.z += (rnd() - .5) * bend; d.y += (rnd() - .5) * bend * .5;
        if (depth === 0) { d.y += .1; d.x += Math.cos(ph) * sway * Math.cos(i / n * 4.4 + .4); d.z += Math.sin(ph) * sway * Math.cos(i / n * 4.4 + .4); }                       // the trunk reaches for the light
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
  // Bark: upright plates split by dark cracks. Repeats without a seam in both directions.
  function barkTexture() {
    const W = 256, H = 256, c = document.createElement("canvas"), c2 = document.createElement("canvas"); c.width = c2.width = W; c.height = c2.height = H;
    const r = rngOf(7), G = 64, tab = new Float32Array(G * G); for (let i = 0; i < tab.length; i++) tab[i] = r();
    const noise = (x, y, px, py) => {                     // smooth noise that wraps after px, py cells
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
      const at = (a, b) => tab[((b % py + py) % py) * G + (a % px + px) % px];
      return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v;
    };
    const g = c.getContext("2d"), g2 = c2.getContext("2d"), im = g.createImageData(W, H), ib = g2.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H, wob = noise(u * 6, v * 5, 6, 5) - .5;
      const a = Math.abs(noise(u * 11 + wob * 1.5, v * 3, 11, 3) * 2 - 1), b = Math.abs(noise(u * 22 + wob * 2, v * 7 + 9, 22, 7) * 2 - 1);
      const crack = Math.min(1, a * 2.6) * (.55 + .45 * Math.min(1, b * 2.4)), fine = noise(u * 60, v * 24, 60, 24), broad = noise(u * 5 + 3, v * 4 + 7, 5, 4);
      const k = crack * (.8 + .2 * fine), l = .5 + .46 * k + (broad - .5) * .14, i = (y * W + x) * 4;
      im.data[i] = clamp(l * 236, 0, 255); im.data[i + 1] = clamp(l * 224 + 2, 0, 255); im.data[i + 2] = clamp(l * 208 + 6, 0, 255); im.data[i + 3] = 255;
      ib.data[i] = ib.data[i + 1] = ib.data[i + 2] = k * 255; ib.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); g2.putImageData(ib, 0, 0);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    const b = new T.CanvasTexture(c2); b.wrapS = b.wrapT = T.RepeatWrapping; b.anisotropy = 2;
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
  // a folded, pointed leaf in 8 triangles: there are thousands of them, so every triangle counts
  function leafGeometry() {
    const P = [0, 0, 0], Cc = [.7, .72, .66], I = [];
    [[.36, .2, .035, .07], [.7, .19, .085, .05]].forEach(([y, w, z, f]) => { P.push(-w, y, z + f, 0, y, z, w, y, z + f); Cc.push(.86, .86, .84, 1.06, 1.08, 1, .86, .86, .84); });
    P.push(0, 1, .16); Cc.push(.95, .95, .9);
    I.push(0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 5, 4, 2, 3, 5, 3, 6, 5, 4, 5, 7, 5, 6, 7);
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
  // one tuft: six thin blades that lean outwards. The normals point up, so grass is lit like the ground it grows from.
  function tuftGeometry() {
    const P = [], N = [], Cc = [], I = [], r = rngOf(77);
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * 6.283 + r(), d = .12 + r() * .42, h = .62 + r() * .38, w = .042 + r() * .022, lean = .16 + r() * .34, t = a + 1.57 + (r() - .5);
      const x = Math.cos(a) * d, z = Math.sin(a) * d, sx = Math.cos(t) * w, sz = Math.sin(t) * w, ox = Math.cos(a) * lean, oz = Math.sin(a) * lean, b = P.length / 3;
      P.push(x - sx, 0, z - sz, x + sx, 0, z + sz, x + ox * .3 - sx * .75, h * .55, z + oz * .3 - sz * .75, x + ox * .3 + sx * .75, h * .55, z + oz * .3 + sz * .75, x + ox, h, z + oz);
      for (let i = 0; i < 5; i++) { N.push(0, 1, 0); const c = [.6, .6, .92, .92, 1.22][i]; Cc.push(c, c, c * .96); }
      I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4);
    }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("color", new T.Float32BufferAttribute(Cc, 3)); g.setIndex(I); return g;
  }
  // several meshes of one group become a single mesh (one draw call); each part keeps its own colour
  function bake(group, parts, mat) {
    const P = [], N = [], C = [], c = new T.Color(1, 1, 1);
    for (const m of parts) {
      m.updateMatrix(); const g0 = m.geometry.clone().applyMatrix4(m.matrix), g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal, k = g.attributes.color, col = m.material.vertexColors ? c : m.material.color;
      for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(col.r * (k ? k.getX(i) : 1), col.g * (k ? k.getY(i) : 1), col.b * (k ? k.getZ(i) : 1)); }
      group.remove(m); m.geometry.dispose(); g0.dispose(); if (g !== g0) g.dispose();
    }
    const out = new T.BufferGeometry(); out.setAttribute("position", new T.Float32BufferAttribute(P, 3)); out.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); out.setAttribute("color", new T.Float32BufferAttribute(C, 3));
    const mesh = new T.Mesh(out, mat); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); return mesh;
  }
  function petalGeometry() {
    const s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.6, .35, 0, 1); s.quadraticCurveTo(-.6, .35, 0, 0);
    const g = new T.ShapeGeometry(s, 5); g.translate(0, -.5, 0); return g;
  }

  /* wind for instanced leaves and grass, added to three's own shaders. Grass bends from its root in slow
     waves that travel across the meadow; leaves flutter around their stalk. */
  function windify(mat, U, amp, ground) {
    mat.onBeforeCompile = sh => {
      sh.uniforms.uTime = U.time; sh.uniforms.uWind = U.wind;
      sh.vertexShader = "uniform float uTime;\nuniform float uWind;\n" + sh.vertexShader.replace("#include <project_vertex>", `
        vec4 mvPosition = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
          vec3 o = instanceMatrix[3].xyz;` + (ground ? `
          float bend = transformed.y * transformed.y * length(instanceMatrix[1].xyz);
          float wave = sin(uTime * 1.5 - o.x * .9 - o.z * .55) * .5 + sin(uTime * .8 - o.x * .32 + o.z * .4) * .35 + sin(uTime * 3.4 + o.x * 5.0 + o.z * 4.0) * .12 + .35;
          mvPosition.xyz += vec3(wave, -abs(wave) * .22, wave * .6) * uWind * ${amp.toFixed(3)} * bend;` : `
          float w = sin(uTime * 1.7 + o.x * 1.7 + o.y * 1.1) * .7 + sin(uTime * 3.3 + o.z * 2.3 + o.x) * .3;
          mvPosition.xyz += vec3(w, w * .25, w * .55) * uWind * ${amp.toFixed(3)} * transformed.y;`) + `
        #endif
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;`);
      if (ground) sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;");   // both sides of a blade are lit the same
    };
    mat.customProgramCacheKey = () => "lt-wind2-" + amp + "-" + ground + "-" + mat.type;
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
     Scene: a meadow that runs to hills on the horizon, lit by a
     sun (or moon) that follows the real clock, with image-based
     light from the sky so every material sits in the same light.
     ============================================================ */
  function makeScene(canvas) {
    const coarse = matchMedia("(pointer: coarse)").matches;
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    S.maxPR = Math.min(devicePixelRatio || 1, 1.5); S.level = 0;
    renderer.setPixelRatio(S.maxPR);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = !!S.video;              // the page redraws the shadows itself, see tick()
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(40, 1, .02, 400);
    const U = { time: { value: 0 }, wind: { value: 1 } };
    S.renderer = renderer; S.scene = scene; S.camera = camera; S.U = U; S.coarse = coarse;
    S.tex = { dot: dotTexture(false), soft: dotTexture(true), cloud: cloudTexture(), bark: barkTexture(), grass: grassTexture() };
    S.pmrem = new T.PMREMGenerator(renderer);

    // sky dome: gradient plus sun glow and a little haze at the horizon
    const skyMat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new T.Color() }, hor: { value: new T.Color() }, bot: { value: new T.Color() }, sunDir: { value: new T.Vector3(0, 1, 0) }, sunCol: { value: new T.Color() }, sunSize: { value: .99965 }, glow: { value: 1 } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }",
      fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol; uniform float sunSize; uniform float glow; varying vec3 vP;
        void main(){ vec3 v = normalize(vP); float y = v.y;
          vec3 c = y > 0.0 ? mix(hor, top, pow(clamp(y,0.0,1.0), .45)) : mix(hor, bot, pow(clamp(-y * 4.0,0.0,1.0), .6));
          float d = dot(v, normalize(sunDir));
          c += sunCol * (smoothstep(sunSize, sunSize + .00025, d) * 6.0 + pow(max(d, 0.0), 400.0) * 1.2 + pow(max(d, 0.0), 24.0) * .35 * glow + pow(max(d, 0.0), 4.0) * .12 * glow * (1.0 - abs(y)));
          gl_FragColor = vec4(c, 1.0); }`
    });
    const sky = new T.Mesh(new T.SphereGeometry(300, 24, 16), skyMat); sky.renderOrder = 10;   // drawn after everything solid, so hidden sky costs nothing
    scene.add(sky); S.sky = sky;
    S.envScene = new T.Scene(); S.envScene.add(new T.Mesh(new T.SphereGeometry(10, 32, 16), skyMat));
    scene.fog = new T.FogExp2(0xffffff, .012);

    // lights: one key light (the sun by day, the moon by night) plus soft sky fill
    S.hemi = new T.HemisphereLight(0xffffff, 0x445533, .25); scene.add(S.hemi);
    const sun = new T.DirectionalLight(0xffffff, 3); sun.castShadow = true;
    const sm = S.video ? 4096 : 1024; sun.shadow.mapSize.set(sm, sm); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 1.6;
    scene.add(sun); scene.add(sun.target); S.sun = sun;

    // stars
    { const n = 1200, p = new Float32Array(n * 3), sz = new Float32Array(n), ph = new Float32Array(n), col = new Float32Array(n * 3), r = rngOf(11);
      for (let i = 0; i < n; i++) { const th = r() * Math.PI * 2, y = .05 + r() * .95, rr = Math.sqrt(1 - y * y); p.set([Math.cos(th) * rr * 280, y * 280, Math.sin(th) * rr * 280], i * 3); sz[i] = 2 + r() * 4; ph[i] = r(); const w = .75 + r() * .25; col.set([w, w, 1], i * 3); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("aSize", new T.BufferAttribute(sz, 1)); g.setAttribute("aPhase", new T.BufferAttribute(ph, 1)); g.setAttribute("aColor", new T.BufferAttribute(col, 3));
      const m = glowMaterial(U, true); m.fog = false; S.stars = new T.Points(g, m); S.stars.renderOrder = -9; scene.add(S.stars); }
    // moon: a lit disc with a soft halo
    { const g = new T.Group(); scene.add(g); S.moon = g;
      const disc = new T.Mesh(new T.SphereGeometry(4.2, 32, 16), new T.MeshBasicMaterial({ color: 0xf2f4ff, fog: false })); g.add(disc);
      const halo = new T.Sprite(new T.SpriteMaterial({ map: S.tex.soft, color: 0x9fb2e8, fog: false, depthWrite: false, transparent: true, opacity: .55, blending: T.AdditiveBlending })); halo.scale.set(40, 40, 1); g.add(halo); }

    // high clouds
    S.clouds = new T.Group(); scene.add(S.clouds);
    { const r = rngOf(5); for (let i = 0; i < 10; i++) { const sp = new T.Sprite(new T.SpriteMaterial({ map: S.tex.cloud, transparent: true, depthWrite: false, opacity: .85, fog: false })); const a = r() * Math.PI * 2, d = 120 + r() * 120; sp.position.set(Math.cos(a) * d, 28 + r() * 40, Math.sin(a) * d); const s = 60 + r() * 70; sp.scale.set(s, s * .42, 1); sp.userData.v = .3 + r() * .5; S.clouds.add(sp); } }

    makeGround();
    makeLamp();
    S.tree = new T.Group(); scene.add(S.tree);
    S.fx = new T.Group(); scene.add(S.fx);
  }

  function grassTexture() {
    const W = 256, c = document.createElement("canvas"); c.width = c.height = W;
    const g = c.getContext("2d"), r = rngOf(21);
    g.fillStyle = "rgb(228,228,228)"; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 3200; i++) {
      const x = r() * W, y = r() * W, l = 3 + r() * 7, a = -Math.PI / 2 + (r() - .5) * 1.1, v = 140 + r() * 115 | 0;
      g.strokeStyle = `rgba(${v},${v},${v},.55)`; g.lineWidth = .8 + r() * 1.2;
      for (const ox of x < 12 ? [0, W] : x > W - 12 ? [0, -W] : [0]) for (const oy of y < 12 ? [0, W] : y > W - 12 ? [0, -W] : [0]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); }
    }
    for (let i = 0; i < 70; i++) { const v = 90 + r() * 50 | 0; g.fillStyle = `rgba(${v},${v - 8},${v - 16},.35)`; g.beginPath(); g.arc(r() * W, r() * W, 1 + r() * 3, 0, 7); g.fill(); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }

  // ground height: flat around the tree, gentle swells further out, hills along the horizon
  function groundY(x, z) {
    const r = Math.hypot(x, z), a = Math.atan2(z, x);
    const swell = .04 * Math.sin(x * 1.3 + z * .7) * Math.cos(z * 1.1 - x * .5) * sstep(.6, 3, r) + .25 * Math.sin(x * .21 + 1.3) * Math.cos(z * .17 - .4) * sstep(4, 14, r);
    const hills = sstep(38, 120, r) * (3.2 + 1.8 * Math.sin(a * 3 + 1.3) + 1.1 * Math.sin(a * 7 - .4) + .7 * Math.sin(a * 13 + 2.1));
    return swell + hills;
  }

  function makeGround() {
    const rnd = rngOf(S.seed ^ 0x9e37);
    const g = new T.Group(); S.scene.add(g); S.island = g;
    const rings = S.coarse ? 46 : 70, segs = S.coarse ? 84 : 144, Rmax = 140, P = [], I = [], Cc = [], UVs = [];
    P.push(0, groundY(0, 0), 0); Cc.push(0, 0, 0); UVs.push(0, 0);
    for (let i = 1; i <= rings; i++) {
      const rr = Rmax * Math.pow(i / rings, 2.2);
      for (let j = 0; j < segs; j++) {
        const a = j / segs * Math.PI * 2, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
        P.push(x, groundY(x, z), z); Cc.push(0, 0, 0); UVs.push(x / 1.4, z / 1.4);
      }
    }
    for (let j = 0; j < segs; j++) I.push(0, 1 + (j + 1) % segs, 1 + j);
    for (let i = 1; i < rings; i++) for (let j = 0; j < segs; j++) {
      const a = 1 + (i - 1) * segs + j, b = 1 + (i - 1) * segs + (j + 1) % segs, c = 1 + i * segs + j, d = 1 + i * segs + (j + 1) % segs;
      I.push(a, b, c, b, d, c);
    }
    const top = new T.BufferGeometry(); top.setAttribute("position", new T.Float32BufferAttribute(P, 3)); top.setAttribute("color", new T.Float32BufferAttribute(Cc, 3)); top.setAttribute("uv", new T.Float32BufferAttribute(UVs, 2)); top.setIndex(I); top.computeVertexNormals();
    const topM = new T.Mesh(top, new T.MeshLambertMaterial({ vertexColors: true, map: S.tex.grass })); topM.receiveShadow = true; g.add(topM); S.ground = topM;
    // rocks
    S.rocks = [];
    for (let i = 0; i < 9; i++) {
      const ge = new T.IcosahedronGeometry(.16 + rnd() * .32, 3), pp = ge.attributes.position;
      for (let k = 0; k < pp.count; k++) { const v = new T.Vector3().fromBufferAttribute(pp, k), n = 1 + .18 * Math.sin(v.x * 9 + i) * Math.cos(v.z * 8 - i) + .08 * Math.sin(v.y * 17); pp.setXYZ(k, v.x * n, v.y * n * .62, v.z * n); }
      ge.computeVertexNormals(); ge.setAttribute("color", new T.Float32BufferAttribute(new Array(pp.count * 3).fill(1), 3));
      const m = new T.Mesh(ge, new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }));
      m.userData.base = new T.Color(0x6e6a64).offsetHSL(0, 0, (rnd() - .5) * .08);
      const a = rnd() * Math.PI * 2, d = 2.4 + rnd() * 4; m.position.set(Math.cos(a) * d, groundY(Math.cos(a) * d, Math.sin(a) * d) - .05, Math.sin(a) * d); m.rotation.y = rnd() * 6;
      g.add(m); S.rocks.push(m);
    }
    { const cols = []; S.rocks.forEach(m => { const n = m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; for (let i = 0; i < n; i++) cols.push(m.userData.base); }); const one = bake(g, S.rocks, new T.MeshLambertMaterial({ vertexColors: true })); one.userData.cols = cols; S.rocks = [one]; }
    // grass: tufts, thick around the tree and thinning out into the textured meadow, in clumps with gaps between them
    const N = S.video ? 9000 : S.coarse ? 1600 : 4200, gm = windify(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), S.U, .3, true);
    const grass = new T.InstancedMesh(tuftGeometry(), gm, N); grass.receiveShadow = true;
    S.grassData = [];
    const far = S.video ? 12 : 8.5;
    for (let i = 0; i < N; i++) {
      const near = rnd() < .3; let rr, a, x, z, clump;
      for (let k = 0; k < 4; k++) {
        rr = near ? .1 + 1.7 * Math.pow(rnd(), .75) : .5 + (far - .5) * Math.pow(rnd(), .62); a = rnd() * Math.PI * 2; x = Math.cos(a) * rr; z = Math.sin(a) * rr;
        clump = .5 + .5 * Math.sin(x * 1.9 + Math.sin(z * 1.3) * 1.2) * Math.cos(z * 1.7 - Math.sin(x * 1.1)); if (rnd() < .3 + clump) break;
      }
      const edge = 1 - sstep(far * .62, far, rr);
      S.grassData.push({ x, z, y: groundY(x, z), rot: rnd() * Math.PI * 2, h: (near ? .05 + rnd() * .07 * Math.min(1, rr / 1.1 + .25) : .09 + rnd() * .1 + clump * .06) * (.35 + .65 * edge), wide: .85 + rnd() * .5, tilt: (rnd() - .5) * .25, v: rnd(), r: rr });
    }
    g.add(grass); S.grass = grass;
    // distant trees on the hills (conifers stay green in winter, broadleaf trees go bare)
    const merge = list => {
      const pos = [], nor = [];
      for (const g0 of list) { const g1 = g0.index ? g0.toNonIndexed() : g0; pos.push(...g1.attributes.position.array); nor.push(...g1.attributes.normal.array); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); return g;
    };
    const lumpy = (r, x, y, z) => { const g0 = new T.SphereGeometry(r, S.coarse ? 6 : 8, S.coarse ? 4 : 6), pp = g0.attributes.position; for (let k = 0; k < pp.count; k++) { const v = new T.Vector3().fromBufferAttribute(pp, k), n = 1 + .1 * Math.sin(v.x * 5 + v.y * 3) * Math.cos(v.z * 4); pp.setXYZ(k, v.x * n + x, v.y * n * .9 + y, v.z * n + z); } g0.computeVertexNormals(); return g0; };
    const conG = merge([0, 1, 2].map(k => { const c = new T.ConeGeometry(1.15 - k * .3, 1.7, 7); c.translate(0, 1.3 + k * .85, 0); return c; }));
    const brG = merge([lumpy(1.15, 0, 2.6, 0), lumpy(.85, .7, 2.3, .2), lumpy(.8, -.6, 2.4, -.3), lumpy(.75, .1, 3.2, .4), lumpy(.7, -.2, 2.2, .7)]);
    const trG = new T.CylinderGeometry(.12, .16, 1.2, 6); trG.translate(0, .6, 0);
    const n = S.coarse ? 48 : 90, con = new T.InstancedMesh(conG, new T.MeshLambertMaterial(), n), br = new T.InstancedMesh(brG, new T.MeshLambertMaterial(), n), tr = new T.InstancedMesh(trG, new T.MeshLambertMaterial({ color: 0x4a3a2e }), n * 2);
    S.far = { con, br, spots: [] };
    const m4 = new T.Matrix4(), q = new T.Quaternion();
    for (let i = 0; i < n * 2; i++) {
      const a = rnd() * Math.PI * 2, d = 34 + Math.pow(rnd(), .8) * 70, x = Math.cos(a) * d, z = Math.sin(a) * d, y = groundY(x, z) - .2, s = .8 + rnd() * .9;
      S.far.spots.push({ x, y, z, s, kind: i % 2, v: rnd() });
      m4.compose(new T.Vector3(x, y, z), q, new T.Vector3(s, s, s)); tr.setMatrixAt(i, m4);
    }
    g.add(con, br, tr);
    // ground decorations per season
    S.daisies = new T.InstancedMesh(flowerGeometry(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 180); g.add(S.daisies);
    S.litter = new T.InstancedMesh(leafGeometry(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 420); S.litter.receiveShadow = true; g.add(S.litter);
  }

  /* an old street lamp off to one side; it switches on at dusk */
  function makeLamp() {
    const a = 2.35, d = 3.4, x = Math.cos(a) * d, z = Math.sin(a) * d, y0 = groundY(x, z);
    const L = new T.Group(); L.position.set(x, y0, z); S.scene.add(L); S.lamp = L;
    const metal = new T.MeshStandardMaterial({ color: 0x1f2328, metalness: .85, roughness: .42 });
    const add = (geo, yy, mat) => { const m = new T.Mesh(geo, mat || metal); m.position.y = yy; m.castShadow = true; m.receiveShadow = true; L.add(m); return m; };
    add(new T.CylinderGeometry(.13, .19, .38, 20), .19);
    add(new T.CylinderGeometry(.16, .16, .05, 20), .05);
    add(new T.TorusGeometry(.085, .022, 8, 20), .52).rotation.x = Math.PI / 2;
    add(new T.CylinderGeometry(.04, .055, 2.9, 14), 1.8);
    for (const yy of [1.2, 3.2]) { const t = add(new T.TorusGeometry(.055, .015, 8, 18), yy); t.rotation.x = Math.PI / 2; t.castShadow = yy < 2; }
    add(new T.CylinderGeometry(.09, .05, .14, 12), 3.33).castShadow = false;
    // lantern: four posts, glass, bulb and a roof
    const glass = new T.MeshPhysicalMaterial({ color: 0xfff2d8, roughness: .08, transmission: 0, transparent: true, opacity: .32, emissive: 0xffc070, emissiveIntensity: 0, depthWrite: false });
    const gl = add(new T.CylinderGeometry(.2, .14, .42, 4, 1, true), 3.62, glass); gl.rotation.y = Math.PI / 4; gl.castShadow = false; gl.renderOrder = 5;
    for (let k = 0; k < 4; k++) { const p = add(new T.BoxGeometry(.018, .44, .018), 3.62); p.castShadow = false; const ang = k * Math.PI / 2; p.position.x = Math.cos(ang) * .17; p.position.z = Math.sin(ang) * .17; p.rotation.z = Math.cos(ang) * -.13; p.rotation.x = Math.sin(ang) * .13; }
    { const pl = add(new T.CylinderGeometry(.15, .15, .03, 4), 3.4); pl.rotation.y = Math.PI / 4; pl.castShadow = false; }
    const roof = add(new T.ConeGeometry(.3, .24, 4), 3.95); roof.rotation.y = Math.PI / 4;
    add(new T.SphereGeometry(.035, 12, 8), 4.1);
    const bulb = add(new T.SphereGeometry(.055, 16, 12), 3.6, new T.MeshBasicMaterial({ color: 0x8a8070 })); bulb.castShadow = false;
    const halo = new T.Sprite(new T.SpriteMaterial({ map: S.tex.soft, color: 0xffc27a, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 })); halo.scale.set(1.6, 1.6, 1); halo.position.y = 3.6; L.add(halo);
    const spot = new T.SpotLight(0xffc887, 0, 16, .95, .65, 1.6); spot.position.set(0, 3.55, 0); spot.castShadow = true;
    spot.shadow.mapSize.set(S.video ? 2048 : S.coarse ? 512 : 1024, S.video ? 2048 : S.coarse ? 512 : 1024); spot.shadow.bias = -.0006; spot.shadow.normalBias = .02; spot.shadow.camera.near = .2; spot.shadow.camera.far = 16;
    L.add(spot); const tgt = new T.Object3D(); tgt.position.set(-x * .45, 0, -z * .45); L.add(tgt); spot.target = tgt; S.lampTgt = tgt;
    const fill = new T.PointLight(0xffc887, 0, 5, 2); fill.position.y = 3.6; L.add(fill);
    { const mm = metal.clone(); mm.color.setHex(0xffffff); mm.vertexColors = true; bake(L, L.children.filter(m => m.isMesh && m.material === metal), mm); }
    S.lampParts = { glass, bulb, halo, spot, fill };
  }

  /* ============================================================
     Building the tree for a given streak day
     ============================================================ */
  const PAL = {
    spring: { leaf: [0x86b85a, 0x6aa246, 0x98c46a, 0x76ad50], density: .82, grass: [0x84ad52, 0x6a9442], ground: [0x7aa24c, 0x64903e] },
    summer: { leaf: [0x3f7a32, 0x31672b, 0x4a8638, 0x386f2c], density: 1, grass: [0x6c9a44, 0x557f36], ground: [0x6f9a46, 0x5a843a] },
    autumn: { leaf: [0xd8953a, 0xc9602a, 0xa83b26, 0xe0b64a, 0xa8521f, 0xc9822b], density: .72, grass: [0xa49c56, 0x888246], ground: [0x98904a, 0x7c763c] },
    winter: { leaf: [0x8a6a45, 0x7a5a38], density: .05, grass: [0xbcae84, 0x9f936c], ground: [0xf2f6fb, 0xdde7f1] }
  };

  function disposeGroup(g) {
    g.traverse(o => {
      if (o.geometry && !o.userData.keepGeo) o.geometry.dispose();
      if (o.material && !o.userData.keepMat) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); }
      if (o.isInstancedMesh) o.dispose();            // frees the instance matrix and colour buffers on the GPU
      if (o.isLight && o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; }
    });
    while (g.children.length) g.remove(g.children[0]);
  }

  function buildTree(days) {
    const u = growthOf(days), extra = days > FULL ? Math.log2(days / FULL) * .6 : 0;
    const season = S.season, pal = PAL[season], wilt = S.paused ? 1 : 0;
    disposeGroup(S.tree);
    S.leafSpots = []; S.twigTips = []; S.limbs = [];
    let maxY = .05, maxR = .1;

    for (const b of S.plan.B) b.built = null;
    if (days <= 0) { buildSeed(); buildExtras(0, .12, .25); S.frame = { H: .16, R: .25 }; return; }

    const V = T.Vector3, plan = S.plan, P = [], N = [], UV = [], Cc = [], SN = [], I = [];
    const cBark = new T.Color(0xc9a78c), cBarkOld = new T.Color(0xc0a289), cGreen = new T.Color(season === "winter" ? 0x8a7a62 : 0x7cb94e), tmpC = new T.Color(), cMoss = new T.Color(0x6d7f3e);
    const fracOf = b => { const x = clamp((u - b.birth) / b.gd, 0, 1); return 1 - (1 - x) * (1 - x); };
    const radiusAt = new Map();
    const trunkR0 = (.006 + .25 * Math.pow(u, 1.25)) * (1 + extra * .22);
    const snowy = season === "winter";

    // the trunk is not a tube: roots pull its foot outwards, old ridges twist up it, and it has a few burls
    const tr = rngOf(plan.trunk.seed ^ 0x7a11), grown = sstep(.12, .6, u), rootN = 5 + Math.floor(tr() * 2), roots = [], burls = [];
    for (let k = 0; k < rootN; k++) roots.push({ a: (k + (tr() - .5) * .55) / rootN * 6.283, w: .75 + tr() * .5 });
    for (let k = 0; k < 3; k++) burls.push({ a: tr() * 6.283, h: .35 + tr() * 1.3, s: .05 + tr() * .07 });
    const twist = (tr() - .5) * 3, rp0 = tr() * 6, foot = .1 + u * .3;
    const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    function trunkShape(a, h, s) {                          // how far the surface sits from a plain tube, by angle and height
      const t = a + twist * s; let k = 1 + (.075 * Math.sin(t * 3 + rp0) + .05 * Math.sin(t * 5 - rp0 * 2 + s * 5) + .025 * Math.sin(t * 9 + s * 13)) * grown;
      const fl = Math.exp(-h / foot); let lobe = 0;
      for (const o of roots) { const d = angDiff(a, o.a) / .42; lobe += o.w * Math.exp(-d * d); }
      k += fl * (.28 + .95 * lobe * (.3 + .7 * grown));
      for (const o of burls) { const da = angDiff(a, o.a) / .6, dh = (h - o.h * (.4 + .6 * u)) / .24; k += o.s * 1.3 * grown * Math.exp(-da * da - dh * dh); }
      return k;
    }
    function gridNormals(base, rings, seg) {                // real normals for shaped surfaces, without a seam
      const at = (k, j, o) => P[(base + k * (seg + 1) + j) * 3 + o];
      for (let k = 0; k <= rings; k++) for (let j = 0; j <= seg; j++) {
        const jl = j === 0 ? seg - 1 : j - 1, jr = j === seg ? 1 : j + 1, ku = Math.min(rings, k + 1), kd = Math.max(0, k - 1);
        const ax = at(k, jr, 0) - at(k, jl, 0), ay = at(k, jr, 1) - at(k, jl, 1), az = at(k, jr, 2) - at(k, jl, 2), bx = at(ku, j, 0) - at(kd, j, 0), by = at(ku, j, 1) - at(kd, j, 1), bz = at(ku, j, 2) - at(kd, j, 2);
        let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const i = (base + k * (seg + 1) + j) * 3;
        if (x * N[i] + y * N[i + 1] + z * N[i + 2] < 0) { x = -x; y = -y; z = -z; }
        const l = Math.hypot(x, y, z) || 1; N[i] = x / l; N[i + 1] = y / l; N[i + 2] = z / l;
      }
    }
    function addBranch(b, r0, pr0) {
      const f = fracOf(b); if (f <= .002) return;
      const L = b.len * f, depth = b.depth, trunk = depth === 0;
      const rings = [30, 9, 5, 3, 2][depth], seg = [26, 9, 6, 4, 3][depth];
      const base0 = P.length / 3;
      let nrm = null, prevT = null;
      const radAt = s => {
        let r = r0 * (trunk ? lerp(1, .26, Math.pow(s, .85)) : lerp(1, .26, s));
        if (!trunk) { const d = s * L / pr0; r *= d < 1 ? lerp(.55, 1.32, d) : 1 + .32 * Math.exp((1 - d) * 1.1); }      // slim inside the parent, a collar where it comes out
        return Math.max(r, .0016);
      };
      const ringsPts = [];
      for (let k = 0; k <= rings; k++) {
        const s = trunk ? Math.pow(k / rings, 1.5) : k / rings, p = clamp(s * f, 0, 1);      // more rings near the foot of the trunk
        const pos = b.curve.getPointAt(p), tan = b.curve.getTangentAt(p).normalize();
        if (!nrm) { const a = Math.abs(tan.y) < .9 ? new V(0, 1, 0) : new V(1, 0, 0); nrm = new V().crossVectors(tan, a).normalize(); }
        else { const q = new T.Quaternion().setFromUnitVectors(prevT, tan); nrm.applyQuaternion(q).normalize(); }
        prevT = tan.clone();
        const bin = new V().crossVectors(tan, nrm).normalize();
        const r = radAt(s), h = s * L;
        if (trunk && k === 0) pos.y -= Math.min(.1, r0 * .5);          // starts below the ground: no gap under the tree
        ringsPts.push({ pos, tan, r });
        const green = 1 - sstep(.0045, .026, r);
        const rep = trunk ? 3 : Math.max(1, Math.round(r0 * 24)), circ = Math.PI * 2 * r0;
        for (let j = 0; j <= seg; j++) {
          const a = j / seg * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), rr = trunk ? r * trunkShape(j === seg ? 0 : a, h, s) : r;
          const nx = nrm.x * ca + bin.x * sa, ny = nrm.y * ca + bin.y * sa, nz = nrm.z * ca + bin.z * sa;
          P.push(pos.x + nx * rr, pos.y + ny * rr, pos.z + nz * rr); N.push(nx, ny, nz);
          UV.push(j / seg * rep + (trunk ? twist * s * .25 : 0), h / (circ / rep) * (trunk ? .42 : .5));
          tmpC.copy(cBark).lerp(cBarkOld, clamp(r * 3, 0, 1)).lerp(cGreen, green);
          if (trunk) { const low = Math.exp(-h / (foot * 1.4)); tmpC.multiplyScalar(1 - .22 * low); if (!snowy) tmpC.lerp(cMoss, clamp(low * 1.1 * (.5 + .5 * Math.sin(a + rp0)) * grown, 0, .55)); }
          Cc.push(tmpC.r, tmpC.g, tmpC.b);
          SN.push(snowy ? Math.max(sstep(.25, .75, ny) * sstep(.006, .02, r) * .95, trunk ? .9 * Math.exp(-h / .07) : 0) : 0);
          if (pos.y + rr > maxY) maxY = pos.y + rr; const hz = Math.hypot(pos.x, pos.z); if (hz > maxR) maxR = hz;
        }
      }
      if (trunk) gridNormals(base0, rings, seg);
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
        const ratio = [0, .6, .54, .5, .5][k.depth];
        addBranch(k, Math.min(pr * .8, pr * ratio * (.55 + .45 * Math.sqrt(kf)) + .0015), pr);
      }
      b.built.kidMax = kidMax;
      if (depth >= 3 || (depth === 2 && b.kids.length === 0)) S.twigTips.push(b);
    }
    // roots run out of the foot of the trunk along the ground and dive under the grass
    function addRoots(r0) {
      if (grown < .15) return;
      const K = 8, G = 7;
      for (const o of roots) {
        const len = r0 * (snowy ? .72 : 1) * (2.6 + o.w * 1.7) * (.4 + .6 * grown), w0 = r0 * .3 * o.w, base = P.length / 3; let a = o.a, x = 0, z = 0; const bend = (o.w - 1) * 2.2;
        // the trunk's own frame decides where angle 0 points
        const t0 = plan.trunk.curve.getTangentAt(0).normalize(), n0 = new V().crossVectors(t0, Math.abs(t0.y) < .9 ? new V(0, 1, 0) : new V(1, 0, 0)).normalize(), b0 = new V().crossVectors(t0, n0).normalize();
        const dir = n0.multiplyScalar(Math.cos(a)).addScaledVector(b0, Math.sin(a)); a = Math.atan2(dir.z, dir.x);
        x = Math.cos(a) * r0 * .75; z = Math.sin(a) * r0 * .75;
        for (let k = 0; k <= K; k++) {
          const s = k / K, r = Math.max(.002, w0 * Math.pow(1 - s, .8)), ang = a + bend * s * s + Math.sin(s * 5 + o.w * 9) * .18, dx = Math.cos(ang), dz = Math.sin(ang);
          if (k) { x += dx * len / K; z += dz * len / K; }
          const y = groundY(x, z) + r * .35 + r0 * .28 * Math.pow(1 - s, 3) - s * s * w0 * .35;
          for (let j = 0; j <= G; j++) {
            const q = j / G * 6.283, ca = Math.cos(q), sa = Math.sin(q);
            P.push(x - dz * ca * r, y + sa * r, z + dx * ca * r); N.push(-dz * ca, sa, dx * ca); UV.push(j / G, s * len * 1.6);
            tmpC.copy(cBarkOld).multiplyScalar(.8); if (!snowy) tmpC.lerp(cMoss, .22 * o.w); Cc.push(tmpC.r, tmpC.g, tmpC.b); SN.push(snowy ? Math.max(sstep(-.2, .45, sa), sstep(.35, .8, s)) * .97 : 0);
          }
        }
        gridNormals(base, K, G);
        for (let k = 0; k < K; k++) for (let j = 0; j < G; j++) { const p = base + k * (G + 1) + j, c = p + G + 1; I.push(p, c, p + 1, p + 1, c, c + 1); }
      }
    }
    addBranch(plan.trunk, trunkR0); addRoots(trunkR0);
    S.footR = trunkR0 * 2;                                  // the watering can keeps clear of this

    const bg = new T.BufferGeometry();
    bg.setAttribute("position", new T.Float32BufferAttribute(P, 3)); bg.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
    bg.setAttribute("uv", new T.Float32BufferAttribute(UV, 2)); bg.setAttribute("color", new T.Float32BufferAttribute(Cc, 3));
    bg.setAttribute("aSnow", new T.Float32BufferAttribute(SN, 1)); bg.setIndex(I);
    const bm = new T.MeshLambertMaterial({ vertexColors: true, map: S.tex.bark.map, bumpMap: S.tex.bark.bump, bumpScale: 2.2, side: T.DoubleSide });
    bm.onBeforeCompile = sh => {
      sh.vertexShader = "attribute float aSnow;\nvarying float vSnow;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvSnow = aSnow;");
      sh.fragmentShader = "varying float vSnow;\n" + sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93,.96,1.0), vSnow);");
    };
    const bark = new T.Mesh(bg, bm); bark.castShadow = bark.receiveShadow = true; S.tree.add(bark); S.barkMesh = bark;

    /* ---------- leaves ---------- */
    const leaves = [], flowers = [], fruit = [];
    const leafCol = new T.Color(), brown = new T.Color(0xb08a4a);
    const golden = days >= 60;
    function pickLeafColour(r, h) {
      const list = season === "winter" && days < 7 ? [0x5d8c46, 0x4f7d3c, 0x6a9a50] : pal.leaf;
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
            const keep = r() < (days < 7 ? 1 : showLeaves);
            if (!keep || size < .006) continue;
            leaves.push({ m: leafMatrix(pos, dir, up.clone().addScaledVector(side, .9).normalize(), size, (r() - .5) * .8), c: pickLeafColour(r, pos.y).clone(), p: pos });
          }
        }
        continue;
      }
      // mature leaves along the outer branches, at fixed spots so they stay put as the tree grows
      const sp = (depth === 2 ? .066 : .049) * (S.video ? .78 : S.coarse ? 1.75 : 1), start = depth === 2 ? .3 : .1, full = b.len;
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
          const size = (.108 + rr4 * .066) * (S.coarse ? 1.27 : 1) * grow * (golden ? 1.05 : 1);
          if (!keep || size < .01) continue;
          const c = pickLeafColour(r, pos.y).clone();
          if (golden && r() < .14) c.setHex(0xf3c64a);
          const L = { m: leafMatrix(pos.clone().addScaledVector(side, .01), dir, up.clone().addScaledVector(side, .7).addScaledVector(out, .4).normalize(), size, (r() - .5) * 1.2), c, p: pos };
          leaves.push(L);
          if (pos.y > maxY) maxY = pos.y; const hz = Math.hypot(pos.x, pos.z); if (hz > maxR) maxR = hz;
        }
      }
      // blossom on twig tips in spring (from 30 days)
      if (season === "spring" && days >= 14 && depth >= 3 && bb.f > .6) {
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
      if ((season === "summer" || season === "autumn") && days >= 30 && depth === 3 && bb.f > .8 && lr(6000)() < .5) {
        const r = lr(6001);
        const s = .4 + r() * .4, rp = bb.ringsPts, idx = s * (rp.length - 1), i0 = Math.min(rp.length - 2, Math.floor(idx));
        const pos = rp[i0].pos.clone(); pos.y -= .07;
        fruit.push({ p: pos, s: .04 + r() * .015, c: new T.Color(season === "autumn" ? 0xd8452b : (r() < .5 ? 0xd94b2a : 0xe0782f)) });
      }
      if (depth >= 3 && bb.f > .5) S.leafSpots.push(bb.ringsPts[bb.ringsPts.length - 1].pos);
    }
    if (leaves.length) {
      const lm = windify(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x1c3010, emissiveIntensity: golden ? .4 : .3 }), S.U, .035, false);
      const ld = windify(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), S.U, .035, false);
      const im = new T.InstancedMesh(S.geo.leaf, lm, leaves.length); im.userData.keepGeo = true; im.customDepthMaterial = ld;
      leaves.forEach((l, i) => { im.setMatrixAt(i, l.m); im.setColorAt(i, l.c); });
      im.castShadow = true; im.receiveShadow = true; S.tree.add(im); S.leafMesh = im;
      S.leafList = leaves;
    } else { S.leafList = []; S.leafMesh = null; }
    if (flowers.length) {
      const fm = windify(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x2a1820, emissiveIntensity: .25 }), S.U, .03, false);
      const im = new T.InstancedMesh(S.geo.flower, fm, flowers.length); im.userData.keepGeo = true;
      flowers.forEach((f, i) => { im.setMatrixAt(i, f.m); im.setColorAt(i, f.c); }); im.castShadow = true; S.tree.add(im);
    }
    if (fruit.length) {
      const fg = new T.SphereGeometry(1, 10, 8), fm = new T.MeshStandardMaterial({ roughness: .35, metalness: 0 });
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

  /* the seed, before day one: an acorn pressed a little into the ground, with two fallen oak leaves.
     The acorn is modelled one unit long, tip at y = 0, and then scaled, leaned over and set down. */
  function buildSeed() {
    const g = S.tree, V = T.Vector3, r = rngOf(S.seed ^ 0xac02), up = new V(0, 1, 0), acorn = new T.Group(), c = new T.Color(), add = (geo, mat) => { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; acorn.add(m); return m; };
    // the nut: round shoulders, a small point at the tip, and fine streaks from tip to cap
    const pts = [[0, -.075], [.014, -.068], [.022, -.04], [.05, -.012]].map(p => new T.Vector2(p[0], p[1])); for (let k = 1; k <= 26; k++) { const y = k / 26 * .95; pts.push(new T.Vector2(y < .6 ? .05 + .31 * Math.pow(Math.sin(y / .6 * Math.PI / 2), .72) : .36 - .03 * Math.pow((y - .6) / .35, 2), y)); }
    const nut = new T.LatheGeometry(pts, 72), np = nut.attributes.position, nc = new Float32Array(np.count * 3), dark = new T.Color(0x5e3210), mid = new T.Color(0xa7662a), pale = new T.Color(0xd9ac6c);
    const line = [...Array(72)].map(() => r());
    for (let k = 0; k < np.count; k++) { const y = np.getY(k), a = Math.floor(k / pts.length) % 72; c.copy(mid).lerp(dark, line[a] * .5 + (y < .05 ? .4 : 0)).lerp(pale, sstep(.5, .85, y) * .5 + (line[(a * 7) % 72] > .8 ? .14 : 0)); nc.set([c.r, c.g, c.b], k * 3); }
    nut.setAttribute("color", new T.BufferAttribute(nc, 3)); add(nut, new T.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: 0 }));
    // the cup: a dome with a rolled rim, covered in rows of overlapping scales
    const R = .425, y0 = .7, top = .4, cupAt = a => new V(Math.cos(a) * R * (a < .25 ? .97 + a * .12 : 1), y0 + Math.pow(Math.sin(a), .92) * top, 0);
    const cp = [new T.Vector2(.33, y0 + .03), new T.Vector2(.39, y0 - .012)]; for (let k = 0; k <= 16; k++) { const p = cupAt(k / 16 * Math.PI / 2); cp.push(new T.Vector2(Math.max(0, p.x), p.y)); }
    add(new T.LatheGeometry(cp, 48), new T.MeshStandardMaterial({ color: 0x5a432b, roughness: .95, side: T.DoubleSide }));
    const list = []; for (let row = 0; row < 11; row++) { const a = .05 + row / 11 * 1.42, p = cupAt(a), q = cupAt(a + .02), n = Math.max(5, Math.round(p.x / R * 30)), sl = q.sub(p).normalize(); for (let k = 0; k < n; k++) { const th = (k + (row & 1) * .5) / n * 6.2832, rot = new T.Quaternion().setFromAxisAngle(up, th), dn = sl.clone().negate().applyQuaternion(rot), out = new V(-dn.x, 0, -dn.z); const nrm = new V(sl.y, -sl.x, 0).normalize().applyQuaternion(rot), side = new V().crossVectors(dn, nrm).normalize(); const w = 6.2832 * p.x / n * .62; const m = new T.Matrix4().makeBasis(side.multiplyScalar(w), dn.clone().multiplyScalar(.056), nrm.clone().multiplyScalar(.02)); m.setPosition(p.clone().applyQuaternion(rot).addScaledVector(nrm, .008 + r() * .004)); list.push(m); } }
    const sc = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshStandardMaterial({ roughness: .9 }), list.length); list.forEach((m, k) => { sc.setMatrixAt(k, m); sc.setColorAt(k, c.setHex(0x8a6a45).lerp(dark, r() * .45).lerp(pale, r() * .22)); }); sc.castShadow = sc.receiveShadow = true; acorn.add(sc);
    // the stalk it hung from
    add(new T.TubeGeometry(new T.CatmullRomCurve3([new V(0, 1.06, 0), new V(.01, 1.17, 0), new V(.05, 1.28, .02), new V(.12, 1.36, .03)]), 14, .034, 10), new T.MeshStandardMaterial({ color: 0x6b5030, roughness: .9 })); const knob = add(new T.SphereGeometry(.043, 12, 8), new T.MeshStandardMaterial({ color: 0x7d6240, roughness: .95 })); knob.position.set(.125, 1.365, .03); knob.scale.y = .6;
    const size = .14, base = groundY(0, 0); acorn.scale.setScalar(size); acorn.rotation.set(-.5, 0.92, .5, "YXZ"); acorn.position.set(.012, base - .008, -.018); g.add(acorn);
    // two oak leaves with rounded lobes and pale veins
    const look = { spring: [0x6f8f3a, 0x9a7a3c], summer: [0x5f8a34, 0x7f8f3c], autumn: [0xc0682a, 0xa8481f], winter: [0x8a5a34, 0x74492a] }[S.season] || [0x8a5a34, 0x74492a], NU = 96, NV = 12;
    [[.112, .03, .55, .2, .004], [-.02, -.075, 2.6, .19, .003]].forEach((L, n) => {
      const pos = [], col = [], idx = [], len = L[3], main = new T.Color(look[n]), vein = main.clone().lerp(new T.Color(0xf0dca8), .5);
      for (let u = 0; u <= NU; u++) { const s = u / NU, blade = s < .12 ? .012 : .012 + .3 * Math.pow(Math.sin(Math.PI * Math.min(.995, Math.pow((s - .12) / .88, 1.25))), .6) * (.5 + .5 * Math.pow(Math.abs(Math.sin(s * Math.PI * 4.4 - .5)), .55)); for (let v = 0; v <= NV; v++) { const w = v / NV * 2 - 1, near = Math.abs(((s * 5.2 - Math.abs(w) * .55) % 1 + 1) % 1 - .5); pos.push((s - .5) * len, L[4] + len * (.05 * w * w * blade * 2 + .07 * Math.pow(s - .4, 2) + .012 * Math.sin(s * 19 + w * 3)) + (Math.abs(w) < .1 ? -.0006 : 0), w * blade * len); c.copy(main).lerp(dark, .12 + .25 * Math.abs(w) * r()).lerp(vein, Math.abs(w) < .1 ? .9 : near < .06 ? .45 : 0); col.push(c.r, c.g, c.b); if (u && v) { const k = u * (NV + 1) + v; idx.push(k - NV - 2, k - 1, k, k - NV - 2, k, k - NV - 1); } } }
      const lg = new T.BufferGeometry(); lg.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); lg.setAttribute("color", new T.Float32BufferAttribute(col, 3)); lg.setIndex(idx); lg.computeVertexNormals();
      const m = new T.Mesh(lg, new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: T.DoubleSide })); m.position.set(L[0], groundY(L[0], L[1]), L[1]); m.rotation.y = L[2]; m.castShadow = m.receiveShadow = true; g.add(m);
    });
    const glow = new T.Sprite(new T.SpriteMaterial({ map: S.tex.soft, color: 0xffe2a0, transparent: true, depthWrite: false, depthTest: false, opacity: .1, blending: T.AdditiveBlending }));
    glow.scale.set(.36, .36, 1); glow.position.set(-.01, base + .07, -.01); g.add(glow); S.seedGlow = glow;
  }

  /* birds, butterflies, lantern, swing, fairy lights and other unlocks */
  function buildExtras(days, H, R) {
    if (S.only) return;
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
    { const n = S.season === "autumn" ? Math.round(80 + clamp(days / 21, 0, 1) * 340) : S.season === "winter" ? 0 : 0, m4 = new T.Matrix4(), c = new T.Color(), pal = PAL.autumn.leaf;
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
    if (days >= 7 && !night && (S.season === "spring" || S.season === "summer")) {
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
    if (days >= 21 && !night) {
      for (let i = 0; i < 3; i++) {
        const b = new T.Group(), m = new T.MeshStandardMaterial({ color: 0x2b2f3a, roughness: .7 });
        const body = new T.Mesh(new T.SphereGeometry(.5, 10, 8), m); body.scale.set(.55, .5, 1.3);
        const head = new T.Mesh(new T.SphereGeometry(.28, 8, 6), m); head.position.set(0, .2, .6);
        const beak = new T.Mesh(new T.ConeGeometry(.08, .25, 6), new T.MeshStandardMaterial({ color: 0xe0a030 })); beak.rotation.x = Math.PI / 2; beak.position.set(0, .18, .9);
        const wingG = new T.BufferGeometry(); wingG.setAttribute("position", new T.Float32BufferAttribute([0, 0, .35, 0, 0, -.3, 1.3, 0, -.15], 3)); wingG.computeVertexNormals();
        const wm = new T.MeshStandardMaterial({ color: 0x343a48, side: T.DoubleSide, roughness: .7 });
        const wL = new T.Mesh(wingG, wm), wR = new T.Mesh(wingG, wm); wR.scale.x = -1; wR.userData.keepGeo = true;
        bake(b, [body, head, beak], S.birdMat || (S.birdMat = new T.MeshLambertMaterial({ vertexColors: true }))).userData.keepMat = true; b.add(wL, wR); b.scale.setScalar(.12); fx.add(b);
        const ph = i * 2.1 + r(), rad = R + 1.2 + i * .4, hh = H + .6 + i * .3;
        S.anim.push(t => { const a = t * (.45 + i * .05) + ph; b.position.set(Math.cos(a) * rad, hh + Math.sin(t * 1.4 + ph) * .25, Math.sin(a) * rad); b.rotation.y = -a; const f = Math.sin(t * 9 + ph) * .7; wL.rotation.z = f; wR.rotation.z = -f; });
      }
    }
    // fireflies at night (30+ days)
    if (days >= 14 && night && S.season !== "winter") {
      const n = 60, p = new Float32Array(n * 3), sz = new Float32Array(n), ph = new Float32Array(n), col = new Float32Array(n * 3), seeds = [];
      for (let i = 0; i < n; i++) { seeds.push([r() * 6.283, .3 + r() * (R + 1.5), .1 + r() * Math.max(.6, H * .8), r() * 10]); sz[i] = .5 + r() * .5; ph[i] = r(); col.set([1, .92, .45], i * 3); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("aSize", new T.BufferAttribute(sz, 1)); g.setAttribute("aPhase", new T.BufferAttribute(ph, 1)); g.setAttribute("aColor", new T.BufferAttribute(col, 3));
      const pts = new T.Points(g, glowMaterial(S.U, true)); pts.material.uniforms.uScale.value = .25; fx.add(pts);
      S.anim.push(t => { for (let i = 0; i < n; i++) { const s = seeds[i], a = s[0] + t * .08 + Math.sin(t * .5 + s[3]) * .3; p[i * 3] = Math.cos(a) * s[1]; p[i * 3 + 1] = s[2] + Math.sin(t * .7 + s[3]) * .25; p[i * 3 + 2] = Math.sin(a) * s[1]; } g.attributes.position.needsUpdate = true; });
    }
    // fairy lights in December (7+ days), lanterns in May (Vesak) and a lantern from 100 days
    const lights = [];
    if (month === 11 && days >= 3 && S.leafSpots.length + S.twigTips.length) {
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
    if (days >= 30 && S.limbs.length) lanterns.push([S.limbs[Math.floor(r() * S.limbs.length)], 0xffb347]);
    if (month === 4 && days >= 14 && S.limbs.length) { const cols = [0xff5a5a, 0xffd23f, 0x5ad1ff, 0xff7af0, 0x7dff8a]; for (let i = 0; i < Math.min(5, S.limbs.length); i++) lanterns.push([S.limbs[(i * 3 + 1) % S.limbs.length], cols[i]]); }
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
    if (days >= 45) {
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
    if (days >= 60) {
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
      const n = S.coarse ? 700 : 1100, p = new Float32Array(n * 3), sz = new Float32Array(n), ph = new Float32Array(n), col = new Float32Array(n * 3), v = [];
      for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 9; p.set([Math.cos(a) * d, r() * 12 - 1, Math.sin(a) * d], i * 3); sz[i] = .06 + r() * .08; ph[i] = -1; col.set([1, 1, 1], i * 3); v.push(.25 + r() * .35, r() * 6.283); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("aSize", new T.BufferAttribute(sz, 1)); g.setAttribute("aPhase", new T.BufferAttribute(ph, 1)); g.setAttribute("aColor", new T.BufferAttribute(col, 3));
      const m = glowMaterial(S.U, false); const pts = new T.Points(g, m); w.add(pts); S.snow = { p, v, g, n };
    }
    if (S.shown > 0 && S.season !== "winter" && S.leafSpots.length >= 3) {
      const autumn = S.season === "autumn", spring = S.season === "spring" && S.shown >= 14;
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

  /* ---------- sun, moon and sky follow the real clock ---------- */
  function skyNow() {
    const now = new Date(), h = typeof window.__ltHour === "number" ? window.__ltHour : now.getHours() + now.getMinutes() / 60;   // __ltHour: testing only
    const k = (h - 6.1) / 12.2;                     // 0 at sunrise, 1 at sunset (about 6:05 and 18:17 in Sri Lanka)
    const sun = new T.Vector3(Math.cos(Math.PI * k), Math.sin(Math.PI * k), -.32).normalize();
    const moon = new T.Vector3(Math.cos(Math.PI * (k - 1)), Math.sin(Math.PI * (k - 1)) * .9, .38).normalize();
    const e = sun.y;
    return { sun, moon, e, time: e > .26 ? "day" : e > -.1 ? (h < 12 ? "dawn" : "dusk") : "night" };
  }
  const SKYP = {
    night: { top: 0x02050f, hor: 0x111c36, bot: 0x05080f },
    twi: { top: 0x1f2d5e, hor: 0xc98468, bot: 0x2c2633 },
    gold: { top: 0x4a76b6, hor: 0xf3bd8c, bot: 0x7c7266 },
    day: { top: 0x3b7bcc, hor: 0xc4dbee, bot: 0x9aaab8 }
  };
  function skyColours(e) {
    const c = (k, a, b, t) => new T.Color(SKYP[a][k]).lerp(new T.Color(SKYP[b][k]), clamp(t, 0, 1));
    const pick = k => e >= .3 ? new T.Color(SKYP.day[k]) : e >= .08 ? c(k, "gold", "day", (e - .08) / .22) : e >= -.06 ? c(k, "twi", "gold", (e + .06) / .14) : c(k, "night", "twi", (e + .2) / .14);
    return { top: pick("top"), hor: pick("hor"), bot: pick("bot") };
  }

  function applyLook() {
    const sk = skyNow(), e = sk.e, winter = S.season === "winter", sm = S.sky.material.uniforms;
    S.time = sk.time;
    const col = skyColours(e);
    if (winter && e > .2) { col.top.lerp(new T.Color(0x7fa6cf), .5); col.hor.lerp(new T.Color(0xe2eaf3), .5); }
    if (S.season === "autumn" && e > .2) col.hor.lerp(new T.Color(0xf0dcc0), .25);
    sm.top.value.copy(col.top); sm.hor.value.copy(col.hor); sm.bot.value.copy(col.bot);
    const sunUp = e > -.02;
    sm.sunDir.value.copy(sunUp ? sk.sun : sk.moon);
    const sunCol = new T.Color(0xfff1dc).lerp(new T.Color(0xff9a5a), 1 - sstep(.02, .3, e));
    sm.sunCol.value.copy(sunUp ? sunCol : new T.Color(0x000000)); sm.glow.value = sunUp ? 1 : 0;
    // key light: the sun by day, the moon by night, so shadows always fall away from what you see in the sky
    if (sunUp) { S.lightDir = sk.sun.clone(); S.sun.color.copy(sunCol); S.sun.intensity = .25 + 3.1 * sstep(-.02, .32, e) * (winter ? .85 : 1); }
    else { S.lightDir = sk.moon.clone(); S.sun.color.setHex(0xa9bcff); S.sun.intensity = .55 * sstep(-.02, -.16, e); }
    if (S.lightDir.y < .12) { S.lightDir.y = .12; S.lightDir.normalize(); }
    S.sun.castShadow = S.sun.intensity > .08;
    S.hemi.color.copy(col.top).lerp(new T.Color(0xffffff), .6); S.hemi.groundColor.setHex(winter ? 0xc4cdd8 : 0x9a9c80);
    S.hemi.intensity = lerp(.45, 1.7, sstep(-.06, .3, e));
    S.scene.fog.color.copy(col.hor); S.scene.fog.density = e > 0 ? .017 : .02;
    S.renderer.toneMappingExposure = e > .2 ? 1 : e > -.06 ? 1.15 : 1.7;
    const night = e < -.05;
    S.stars.visible = e < .02; S.stars.material.uniforms.uScale.value = sstep(.02, -.15, e);
    S.moon.visible = sk.moon.y > .02 && e < .15; S.moon.position.copy(sk.moon).multiplyScalar(260);
    S.clouds.children.forEach(c => { c.material.color.copy(col.hor).lerp(new T.Color(0xffffff), e > .2 ? .75 : .25).multiplyScalar(night ? .35 : 1); c.material.opacity = night ? .35 : .85; });
    // image-based light from the same sky
    if (!S.envRT || S.envKey === undefined || Math.abs(e - S.envKey) > .035 || S.envSeason !== S.season) {
      const old = S.envRT; S.envRT = S.pmrem.fromScene(S.envScene, .04); S.scene.environment = S.envRT.texture; if (old) old.dispose();
      S.envKey = e; S.envSeason = S.season;
    }
    // street lamp
    const on = e < .05, lp = S.lampParts;
    const lk = S.lamp.scale.x || 1;          // a smaller lamp hangs lower, so it needs less light for the same glow on the ground
    lp.spot.intensity = on ? 42 * Math.pow(lk, 1.6) : 0; lp.fill.intensity = on ? 2.2 * lk * lk : 0; lp.spot.castShadow = on;
    lp.glass.emissiveIntensity = on ? 2.4 : 0; lp.bulb.material.color.setHex(on ? 0xfff2d0 : 0x8a8070); lp.halo.material.opacity = on ? .9 : 0;
    // ground, grass, rocks and the far trees (only when the season changes)
    if (S.groundSeason === S.season) return;
    S.groundSeason = S.season;
    const pal = PAL[S.season], gc = new T.Color(), a = new T.Color(pal.ground[0]), b = new T.Color(pal.ground[1]), soil = new T.Color(winter ? 0xe8eef5 : 0x86694a);
    const pos = S.ground.geometry.attributes.position, cl = S.ground.geometry.attributes.color;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), rr = Math.hypot(x, z), n = .5 + .5 * Math.sin(x * .9 + z * .5) * Math.cos(z * 1.2 - x * .3), n2 = .5 + .5 * Math.sin(x * .07 + 2) * Math.cos(z * .05);
      gc.copy(a).lerp(b, n * .6 + n2 * .4); if (!winter) gc.multiplyScalar(.86); gc.lerp(soil, (1 - sstep(.12, .75, rr)) * .7 * (.6 + n * .6));
      cl.setXYZ(i, gc.r, gc.g, gc.b);
    }
    cl.needsUpdate = true;
    const ga = new T.Color(pal.grass[0]), gb = new T.Color(pal.grass[1]), m4 = new T.Matrix4(), q = new T.Quaternion(), eu = new T.Euler();
    S.grassData.forEach((d, i) => {
      const h = Math.max(d.h * (winter ? .0 : 1) * sstep(.06, .3, d.r), .0001);
      eu.set(d.tilt * .4, d.rot, d.tilt); m4.compose(new T.Vector3(d.x, d.y - .006, d.z), q.setFromEuler(eu), new T.Vector3(h * d.wide, h, h * d.wide));
      S.grass.setMatrixAt(i, m4); gc.copy(ga).lerp(gb, d.v).offsetHSL((d.v - .5) * .02, 0, (d.v - .5) * .05); S.grass.setColorAt(i, gc);
    });
    S.grass.instanceMatrix.needsUpdate = true; S.grass.instanceColor.needsUpdate = true;
    S.rocks.forEach(m => { const p = m.geometry.attributes.position, c = m.geometry.attributes.color, nn = m.geometry.attributes.normal, sw = new T.Color(0xf3f7fc); for (let i = 0; i < p.count; i++) { const bc = m.userData.cols[i], s = winter ? sstep(.25, .6, nn.getY(i)) : 0; c.setXYZ(i, lerp(bc.r, sw.r, s), lerp(bc.g, sw.g, s), lerp(bc.b, sw.b, s)); } c.needsUpdate = true; });
    const far = S.far, conC = new T.Color(winter ? 0x2f4a3a : 0x2c4a30), brPal = { spring: [0x6f9a4a, 0x86aa58], summer: [0x3e6a32, 0x4d7a3a], autumn: [0xb8742e, 0xa8502a, 0xc8a040], winter: [0x6e6258, 0x7a6e64] }[S.season];
    let ci = 0, bi = 0;
    far.spots.forEach(sp => {
      if (sp.kind === 0) { m4.compose(new T.Vector3(sp.x, sp.y, sp.z), q.identity(), new T.Vector3(sp.s, sp.s * (.9 + sp.v * .4), sp.s)); far.con.setMatrixAt(ci, m4); far.con.setColorAt(ci, gc.copy(conC).offsetHSL(0, 0, (sp.v - .5) * .06)); ci++; }
      else { const w = winter ? .7 : 1; m4.compose(new T.Vector3(sp.x, sp.y, sp.z), q.identity(), new T.Vector3(sp.s * w, sp.s * w * (.85 + sp.v * .3), sp.s * w)); far.br.setMatrixAt(bi, m4); far.br.setColorAt(bi, gc.setHex(brPal[Math.floor(sp.v * brPal.length)])); bi++; }
    });
    far.con.instanceMatrix.needsUpdate = far.br.instanceMatrix.needsUpdate = true; far.con.instanceColor.needsUpdate = far.br.instanceColor.needsUpdate = true;
  }

  /* ---------- camera ---------- */
  function frameFor(fr) {
    const H = fr.H, R = fr.R, size = Math.max(H, R * 2);
    const asp = S.camera ? S.camera.aspect : 1, narrow = Math.pow(Math.max(1, .8 / Math.max(.3, asp)), .85);
    return { ty: Math.max(.05, H * .5), dist: Math.max(.6, size * 1.75 + .3) * narrow };
  }
  function placeSun() {
    const fr = S.frame || { H: 1, R: 1 }, ext = Math.max(4.6, Math.max(fr.H, fr.R * 2) * .75 + .6);
    const dir = S.lightDir || new T.Vector3(.4, .9, .3);
    S.sun.position.copy(dir).multiplyScalar(ext * 3 + 4).add(new T.Vector3(0, fr.H * .4, 0)); S.sun.target.position.set(0, fr.H * .4, 0);
    const c = S.sun.shadow.camera; c.left = c.bottom = -ext; c.right = c.top = ext; c.near = .1; c.far = ext * 6 + 10; c.updateProjectionMatrix(); S.renderer.shadowMap.needsUpdate = true;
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
    S = { root, days: Math.max(0, o.days | 0), shown: Math.max(0, o.days | 0), best: o.best | 0, paused: !!o.paused, today: !!o.today, seed: hashStr(String(o.seed || "lumen")), alive: true };
    S.season = seasonNow();
    try { await loadThree(); } catch (e) { root.querySelector(".lt-load").textContent = "Could not load the 3D view. Check your connection."; setTimeout(close, 2500); return; }
    if (!S || !S.alive) return;
    T = window.THREE;
    await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
    if (!S || !S.alive) return;
    try {
      makeScene(root.querySelector("canvas"));
      S.geo = { leaf: leafGeometry(), flower: flowerGeometry(), petal: petalGeometry() };
      S.plan = planTree(S.seed);
      rebuild(true); resize();
      const s0 = S; if (S.renderer.compileAsync) await Promise.race([S.renderer.compileAsync(S.scene, S.camera), new Promise(r => setTimeout(r, 2500))]);
      if (S !== s0) return;
    } catch (e) { if (!S) return; console.error(e); root.querySelector(".lt-load").textContent = "Your device could not show the 3D tree."; setTimeout(close, 2500); return; }
    root.querySelector(".lt-load").remove();
    ui();
    controls();
    resize(); addEventListener("resize", resize);
    document.addEventListener("visibilitychange", vis);
    // the sky follows the clock while the tree is open
    S.clock = setInterval(() => { if (!S) return; const was = S.time, seas = S.season; S.season = seasonNow(); const now = skyNow().time; if (now !== was || seas !== S.season) rebuild(false); else { applyLook(); placeSun(); } }, 120000);
    S.last = performance.now(); S.t = 0; loop();
  }
  // keep the lamp at the left edge of the starting view on any screen shape; smaller beside a small plant
  function placeLamp() {
    const fr = S.frame || { H: 1, R: 1 }, f = frameFor(fr), th = .65, phi = fr.H < .8 ? 1.1 : 1.3;
    const Dh = f.dist * Math.sin(phi), asp = S.camera.aspect || 1;
    const halfH = Math.atan(Math.tan(T.MathUtils.degToRad(S.camera.fov / 2)) * asp);
    const u = new T.Vector3(Math.cos(th), 0, Math.sin(th)), left = new T.Vector3(-Math.sin(th), 0, Math.cos(th));
    const p = u.multiplyScalar(-Dh * .12).addScaledVector(left, Dh * 1.12 * Math.tan(halfH * .8));
    const sc = clamp(Math.max(fr.H, fr.R * 2) * .35, .45, 1);
    S.lamp.position.set(p.x, groundY(p.x, p.z), p.z); S.lamp.scale.setScalar(sc);
    S.lampTgt.position.set(-p.x * .45 / sc, 0, -p.z * .45 / sc);
    S.lampParts.spot.distance = 16 * sc; S.lampParts.fill.distance = 5 * sc;
  }
  function rebuild(snap) {
    S.time = skyNow().time;
    buildTree(S.shown);
    placeLamp();
    applyLook();
    buildWeather();
    placeSun();
    const f = frameFor(S.frame);
    if (snap || !S.cam) S.cam = { theta: .65, phi: S.frame.H < .8 ? 1.1 : 1.3, dist: f.dist, ty: f.ty, goal: f };
    else S.cam.goal = f;
    if (snap) { S.cam.dist = f.dist; S.cam.ty = f.ty; }
  }
  function close() {
    if (!S) return;
    const s = S; s.alive = false; S = null;
    cancelAnimationFrame(s.raf); clearInterval(s.clock);
    removeEventListener("resize", resize); document.removeEventListener("visibilitychange", vis);
    s.root.classList.remove("on");
    setTimeout(() => {
      try {
        if (s.scene) s.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); }); });
        if (s.tex) { s.tex.dot.dispose(); s.tex.soft.dispose(); s.tex.cloud.dispose(); s.tex.bark.map.dispose(); s.tex.bark.bump.dispose(); s.tex.grass.dispose(); }
        if (s.geo) Object.values(s.geo).forEach(g => g.dispose());
        if (s.envRT) s.envRT.dispose(); if (s.pmrem) s.pmrem.dispose();
        if (s.renderer) { s.renderer.dispose(); s.renderer.forceContextLoss(); }
      } catch (e) {}
      s.root.remove();
    }, 360);
  }
  const isOpen = () => !!S;
  /** Only the tree itself, for another 3D scene (the view from the lab window). */
  function grow(o) {
    if (S || !window.THREE) return null; T = window.THREE;
    try {
      S = { only: 1, coarse: true, days: o.days | 0, shown: Math.max(0, o.days | 0), paused: !!o.paused, seed: hashStr(String(o.seed || "lumen")), season: seasonNow(), U: { time: { value: 0 }, wind: { value: 0 } }, tree: new T.Group(), fx: new T.Group() };
      S.tex = { dot: dotTexture(false), soft: dotTexture(true), bark: barkTexture() }; S.geo = { leaf: leafGeometry(), flower: flowerGeometry(), petal: petalGeometry() }; S.plan = planTree(S.seed); buildTree(S.shown);
      const s = S; return { group: s.tree, H: s.frame.H, R: s.frame.R, dispose() { s.tree.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); s.tex.dot.dispose(); s.tex.soft.dispose(); s.tex.bark.map.dispose(); s.tex.bark.bump.dispose(); Object.values(s.geo).forEach(g => g.dispose()); } };
    } finally { S = null; }
  }

  /* ---------- watering: once a day, after studying ---------- */
  const WKEY = "lumen-tree-watered";
  const dayKey = () => { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
  const wateredToday = () => { try { return localStorage.getItem(WKEY) === dayKey(); } catch (e) { return false; } };
  function waterState() {
    if (!S.today) return S.days === 0 ? ["Study 1 minute to plant your seed", "need"] : ["Study 1 minute to water it", "need"];
    if (wateredToday()) return ["Watered today ✓", "done"];
    return ["Water your tree", "go"];
  }
  function waterBtn() {
    const b = S.root.querySelector("#ltWater"); if (!b) return;
    const [t, k] = waterState(); b.textContent = t; b.dataset.k = k; b.classList.toggle("pri", k === "go"); b.disabled = k === "done" || !!S.watering;
  }
  function say(text, warn) {
    const m = S.root.querySelector(".lt-msg"); if (!m) return;
    m.textContent = text; m.classList.toggle("warn", !!warn); m.style.transition = "opacity .3s"; m.style.opacity = "1";
    clearTimeout(S.sayT); S.sayT = setTimeout(() => { if (m.isConnected) { m.style.transition = "opacity 1s"; m.style.opacity = "0"; } }, 5000);
  }
  function water() {
    const k = S.root.querySelector("#ltWater").dataset.k;
    if (k === "need") { say(S.days === 0 ? "Study for at least a minute today and your seed gets planted." : "Study for at least a minute today, then come back to water your tree.", true); return; }
    if (k !== "go" || S.watering) return;
    S.watering = true; waterBtn();
    const V = T.Vector3, H0 = S.frame ? S.frame.H : 1, sc = clamp(H0 * .36, .5, 1.5), foot = S.footR && S.shown > 0 ? S.footR : 0;
    const junk = [], keep = o => { junk.push(o); return o; };
    // a small enamel can: lathe-turned body, rim, spout with a rose, two handles
    const can = new T.Group(), paint = keep(new T.MeshStandardMaterial({ color: 0x3c8f6a, metalness: .25, roughness: .42 })), brass = keep(new T.MeshStandardMaterial({ color: 0xc9a45c, metalness: .7, roughness: .35 }));
    const add = (geo, mat, x, y, rz, ry) => { const m = new T.Mesh(keep(geo), mat); m.position.set(x, y, 0); m.rotation.set(0, ry || 0, rz || 0); m.castShadow = true; can.add(m); return m; };
    add(new T.LatheGeometry([[0, -.1], [.098, -.1], [.105, -.092], [.1, .03], [.088, .075], [.062, .098], [.064, .112], [.054, .112], [.05, .095]].map(p => new T.Vector2(p[0], p[1])), 26), paint, 0, 0);
    paint.side = T.DoubleSide;
    add(new T.TorusGeometry(.1045, .006, 6, 28), brass, 0, -.088).rotation.x = Math.PI / 2; add(new T.TorusGeometry(.06, .006, 6, 24), brass, 0, .11).rotation.x = Math.PI / 2;
    const spoutC = new T.CatmullRomCurve3([new V(.085, -.05, 0), new V(.15, -.02, 0), new V(.21, .07, 0), new V(.285, .125, 0)]);
    add(new T.TubeGeometry(spoutC, 14, .0135, 9), paint, 0, 0);
    const rose = add(new T.CylinderGeometry(.036, .014, .034, 16), brass, .298, .134, -.94);
    add(new T.TorusGeometry(.082, .0095, 8, 22, Math.PI * 1.1), paint, -.085, .0, Math.PI * .5);
    add(new T.TorusGeometry(.066, .008, 8, 20, Math.PI), paint, 0, .1);
    const slim = S.camera.aspect < .9, th = S.cam.theta + (slim ? .62 : 1.2), side = new V(Math.cos(th), 0, Math.sin(th)), across = new V(-side.z, 0, side.x), g0 = groundY(0, 0);
    can.rotation.y = Math.atan2(side.z, -side.x); S.scene.add(can);
    const home = side.clone().multiplyScalar(foot + .62 * sc).add(new V(0, g0 + .5 * sc, 0));
    // water: stretched drops that follow their own fall, rings where they land, and soil that darkens
    const N = 110, water = keep(new T.MeshBasicMaterial({ color: 0xcfeaff, transparent: true, opacity: .78, depthWrite: false })), hide = new T.Matrix4().makeScale(0, 0, 0);
    const drops = new T.InstancedMesh(keep(new T.SphereGeometry(1, 6, 5)), water, N); drops.frustumCulled = false; S.scene.add(drops);
    const R = 26, ringM = keep(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })), ringG = keep(new T.RingGeometry(.78, 1, 18)); ringG.rotateX(-Math.PI / 2);
    const rings = new T.InstancedMesh(ringG, ringM, R); rings.frustumCulled = false; S.scene.add(rings);
    for (let i = 0; i < N; i++) drops.setMatrixAt(i, hide); for (let i = 0; i < R; i++) { rings.setMatrixAt(i, hide); rings.setColorAt(i, new T.Color(0)); }
    const wetG = keep(new T.PlaneGeometry(1, 1)); wetG.rotateX(-Math.PI / 2);
    const wet = new T.Mesh(wetG, keep(new T.MeshBasicMaterial({ map: S.tex.soft, color: 0x1d1208, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
    const spot = side.clone().multiplyScalar(foot * .95 + .02 * sc); wet.position.set(spot.x, groundY(spot.x, spot.z) + .012, spot.z); wet.renderOrder = 1; S.scene.add(wet);
    // thank-you sparkles that climb around the tree afterwards
    const M = 46, sp = new Float32Array(M * 3), sz = new Float32Array(M), ph = new Float32Array(M), col = new Float32Array(M * 3), seeds = [];
    for (let i = 0; i < M; i++) { seeds.push([Math.random() * 6.283, Math.random(), .5 + Math.random() * .8]); sz[i] = .5 + Math.random() * .6; ph[i] = Math.random(); col.set(i % 3 ? [.72, 1, .62] : [1, .9, .5], i * 3); sp[i * 3 + 1] = -99; }
    const sg = keep(new T.BufferGeometry()); sg.setAttribute("position", new T.BufferAttribute(sp, 3)); sg.setAttribute("aSize", new T.BufferAttribute(sz, 1)); sg.setAttribute("aPhase", new T.BufferAttribute(ph, 1)); sg.setAttribute("aColor", new T.BufferAttribute(col, 3));
    const spark = new T.Points(sg, keep(glowMaterial(S.U, true))); spark.material.uniforms.uScale.value = .28; spark.frustumCulled = false; S.scene.add(spark);

    const D = [], Q = []; for (let i = 0; i < N; i++) D.push({ on: false, p: new V(), v: new V(), s: 1 }); for (let i = 0; i < R; i++) Q.push({ t: 9, x: 0, z: 0, s: 1 });
    const G = 6.2, m4 = new T.Matrix4(), q = new T.Quaternion(), up = new V(0, 1, 0), dir = new V(), scl = new V(), tip = new V(), white = new T.Color(); let ringAt = 0, due = 0, t = 0;
    const keepCam = S.cam.goal; S.cam.goal = { ty: .42 * sc, dist: Math.max(1.25, 2.6 * sc + foot * 1.7) * (slim ? 1.45 : 1) }; S.cam.autoDist = true;
    const POUR = 1.25, STOP = 3.9, END = 6;
    S.waterFx = dt => {
      t += dt; const c = S.cam;
      if (t < 3.5) c.phi += (1.3 - c.phi) * Math.min(1, dt * 1.6);
      // the can floats in, tips, pours, straightens and leaves
      const come = sstep(0, .75, t), go = sstep(4.35, 5.05, t), tilt = sstep(.7, 1.3, t) * (1 - sstep(STOP, 4.5, t));
      can.position.copy(home).addScaledVector(side, (1 - come) * .7 * sc + go * .7 * sc); can.position.y += ((1 - come) * .45 + go * .5) * sc + Math.sin(t * 2.1) * .012 * sc + tilt * .05 * sc;
      can.scale.setScalar(sc * Math.max(.001, Math.min(come * 1.15, 1) * (1 - go))); can.rotation.z = -.82 * tilt + Math.sin(t * 5.2) * .02 * tilt; can.visible = go < 1;
      can.updateMatrixWorld(true); rose.getWorldPosition(tip);
      if (t > POUR && t < STOP) {
        due += dt * 170;
        const fall = Math.sqrt(2 * Math.max(.05, tip.y - g0) / G), travel = Math.max(0, tip.x * side.x + tip.z * side.z - foot * .92);
        while (due >= 1) {
          due--; const d = D.find(x => !x.on); if (!d) { due = 0; break; }
          d.on = true; d.s = .7 + Math.random() * .6; d.p.copy(tip).addScaledVector(across, (Math.random() - .5) * .05 * sc); d.p.y += (Math.random() - .5) * .03 * sc;
          d.v.copy(side).multiplyScalar(-travel / fall * (.72 + Math.random() * .5)).addScaledVector(across, (Math.random() - .5) * .42 * sc); d.v.y = -.1 - Math.random() * .2;
          d.p.addScaledVector(d.v, Math.random() * dt);
        }
      }
      D.forEach((d, i) => {
        if (!d.on) { drops.setMatrixAt(i, hide); return; }
        d.v.y -= G * dt; d.p.addScaledVector(d.v, dt);
        const gy = groundY(d.p.x, d.p.z);
        if (d.p.y < gy + .01) { d.on = false; drops.setMatrixAt(i, hide); if (Math.random() < .28) { const r = Q[ringAt++ % R]; r.t = 0; r.x = d.p.x; r.z = d.p.z; r.s = .7 + Math.random() * .7; } return; }
        const sp0 = d.v.length(); dir.copy(d.v).divideScalar(sp0); const w = .0082 * sc * d.s;
        drops.setMatrixAt(i, m4.compose(d.p, q.setFromUnitVectors(up, dir), scl.set(w, w * (1.6 + sp0 * 1.5), w)));
      });
      Q.forEach((r, i) => {
        r.t += dt; const k = r.t / .5; if (k >= 1) { rings.setMatrixAt(i, hide); return; }
        const w = (.012 + .062 * Math.sqrt(k)) * sc * r.s; rings.setMatrixAt(i, m4.compose(dir.set(r.x, groundY(r.x, r.z) + .022, r.z), q.identity(), scl.set(w, 1, w))); rings.setColorAt(i, white.setScalar((1 - k) * .8));
      });
      drops.instanceMatrix.needsUpdate = rings.instanceMatrix.needsUpdate = rings.instanceColor.needsUpdate = true;
      const damp = sstep(POUR + .3, STOP, t); wet.material.opacity = .62 * damp * (1 - sstep(5, END, t)); wet.scale.setScalar((.35 + .95 * damp) * sc + foot * .5);
      if (t > 3.4) {
        const k = t - 3.4; spark.material.uniforms.uScale.value = .28 * sstep(0, .5, k) * (1 - sstep(1.7, 2.6, k));
        for (let i = 0; i < M; i++) { const e = seeds[i], y = (e[1] * .35 + k * .34 * e[2]) * H0, rad = foot * .7 + (.1 + .3 * e[1]) * Math.min(1.6, H0) * (.5 + y / H0); sp[i * 3] = Math.cos(e[0] + k * 1.5) * rad; sp[i * 3 + 1] = g0 + y; sp[i * 3 + 2] = Math.sin(e[0] + k * 1.5) * rad; }
        sg.attributes.position.needsUpdate = true;
        const b = Math.sin(Math.min(1, k / 1.3) * Math.PI); S.tree.scale.set(1 + b * .012, 1 + b * .022, 1 + b * .012);      // the tree stretches a little
      }
      if (!S.wetDone && t > 3.5) { S.wetDone = true; S.gust = .5; S.cam.goal = keepCam; S.cam.autoDist = true; try { localStorage.setItem(WKEY, dayKey()); } catch (e) {} }
      if (t > END) {
        [can, drops, rings, wet, spark].forEach(o => S.scene.remove(o)); drops.dispose(); rings.dispose(); junk.forEach(o => o.dispose());
        S.tree.scale.set(1, 1, 1); S.waterFx = null; S.watering = false; S.wetDone = false;
        window.dispatchEvent(new Event("lumen-tree-watered"));
        waterBtn(); say("Your tree loved that. See you tomorrow.");
      }
    };
  }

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
    const sh = document.createElement("div"); sh.className = "lt-sheet";
    sh.innerHTML = '<div class="lt-next"><span id="ltNext"></span><span id="ltTogo"></span></div><div class="lt-bar"><i id="ltBar"></i></div>' +
      '<div class="lt-btns"><button type="button" class="lt-btn" id="ltWater"></button><button type="button" class="lt-btn" id="ltMs" aria-expanded="false">Milestones</button>' + (window.LumenSend ? '<button type="button" class="lt-btn" id="ltSend">' + LumenSend.ICON + "Send</button>" : "") + "</div>" +
      '<div class="lt-ms" id="ltMsList" hidden>' + MILES.map(([k, t]) => '<div class="' + (d >= k ? "got" : "") + '"><b>' + k + " d</b><span>" + esc(t) + "</span><i>" + (d >= k ? "✓" : k - d + " to go") + "</i></div>").join("") + "</div>";
    r.appendChild(sh);
    const hint = document.createElement("div"); hint.className = "lt-hint"; hint.textContent = "Drag to look around · pinch to zoom · tap to shake"; r.appendChild(hint);
    setTimeout(() => { hint.style.opacity = "0"; }, 5000);
    sh.querySelector("#ltMs").onclick = e => { const l = sh.querySelector("#ltMsList"); l.hidden = !l.hidden; e.currentTarget.setAttribute("aria-expanded", String(!l.hidden)); resize(); };
    sh.querySelector("#ltWater").onclick = water; { const b = sh.querySelector("#ltSend"); if (b) b.onclick = () => LumenSend.tree(); }
    waterBtn(); labels();
    if (d === 0) say(S.today ? "Your seed is planted. Water it to help it sprout." : "Study for a minute today to plant your seed.");
    else if (S.paused) say("Your tree is thirsty. Study today to keep it growing.", true);
    else if (!S.today) say("Study today, then water your tree so it grows another day.");
    else if (!wateredToday()) say("You studied today. Give your tree some water.");
    else say("Watered today. See you tomorrow.");
  }
  function labels() {
    if (!S) return;
    const d = S.shown, r = S.root;
    r.querySelector("#ltStage").textContent = stageOf(d);
    r.querySelector("#ltDays").textContent = d;
    r.querySelector("#ltDaysL").textContent = "day streak";
    const n = nextMile(d), p = prevMileDay(d);
    r.querySelector("#ltNext").textContent = n ? n[1] + " at " + n[0] + (n[0] === 1 ? " day" : " days") : "Your tree is fully grown. Keep it golden.";
    r.querySelector("#ltTogo").textContent = n ? (n[0] - d) + " to go" : "Best " + Math.max(S.best, S.days);
    r.querySelector("#ltBar").style.width = (n ? clamp((d - p) / (n[0] - p), 0, 1) * 100 : 100) + "%";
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
    if (S.cam && S.frame) { const f = frameFor(S.frame); if (!S.cam.resized) { S.cam.dist = f.dist; S.cam.ty = f.ty; S.cam.resized = true; placeLamp(); } S.cam.goal = f; }
  }
  function vis() { if (!S) return; if (!document.hidden) { S.last = performance.now(); loop(); } }

  function loop() {
    if (!S || !S.alive) return;
    cancelAnimationFrame(S.raf);
    if (document.hidden) return;
    S.raf = requestAnimationFrame(loop);
    const now = performance.now(), dt = Math.min(.05, (now - S.last) / 1000); pace(now - S.last); S.last = now;
    tick(dt);
  }
  function tick(dt) {
    S.t += dt;
    const U = S.U; U.time.value = S.t;
    S.gust = Math.max(0, (S.gust || 0) - dt * .8);
    U.wind.value = (S.season === "winter" ? .6 : 1) * (S.paused ? .7 : 1) + S.gust * 2.5 + Math.sin(S.t * .23) * .25;
    // camera: ease to framing, inertia, slow auto-turn when idle (a video render drives the camera itself)
    if (S.vcam) { S.camera.position.copy(S.vcam.pos); S.camera.lookAt(S.vcam.target); }
    else {
    const c = S.cam, g = c.goal || frameFor(S.frame);
    c.ty += (g.ty - c.ty) * Math.min(1, dt * 2.5);
    if (c.autoDist !== false) c.dist += (Math.max(g.dist, minDist()) - c.dist) * Math.min(1, dt * 1.6);
    S.idle += dt;
    if (S.idle > .15) { S.vel.th *= .92; S.vel.ph *= .9; c.theta += S.vel.th * .5; c.phi = clamp(c.phi + S.vel.ph * .5, .35, 1.52); }
    if (S.idle > 4) c.theta += dt * .06;
    if (S.idle < .2) c.autoDist = false;
    
    const sp = Math.sin(c.phi);
    S.camera.position.set(Math.cos(c.theta) * sp * c.dist, c.ty + Math.cos(c.phi) * c.dist, Math.sin(c.theta) * sp * c.dist);
    if (S.camera.position.y < .06) S.camera.position.y = .06;
    S.camera.lookAt(0, c.ty, 0);
    }
    if (S.waterFx) S.waterFx(dt);
    // gentle trunk sway
    S.tree.rotation.z = Math.sin(S.t * .9) * .004 * U.wind.value; S.tree.rotation.x = Math.sin(S.t * .7 + 1) * .003 * U.wind.value;
    if (S.seedGlow && S.seedGlow.parent) { const k = .5 + .5 * Math.sin(S.t * 2.2); S.seedGlow.material.opacity = .05 + k * .13; S.seedGlow.scale.setScalar(.34 + k * .08); }
    if (S.anim) for (const f of S.anim) f(S.t);
    S.clouds.children.forEach(cl => { const a = Math.atan2(cl.position.z, cl.position.x) + dt * cl.userData.v * .004, d = Math.hypot(cl.position.x, cl.position.z); cl.position.x = Math.cos(a) * d; cl.position.z = Math.sin(a) * d; });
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
    if (!S.video) { S.shT = (S.shT || 0) - dt; if (S.shT <= 0) { S.renderer.shadowMap.needsUpdate = true; S.shT = [.09, .16, .5][S.level]; } }
    S.renderer.render(S.scene, S.camera);
  }
  /* Slow device: draw fewer pixels until it runs smoothly again. Measured, not guessed from the device. */
  function pace(gap) {
    if (S.video || gap > 250 || S.t < 2.5) return;            // a pause or the first moments say nothing about speed
    S.gapN = (S.gapN || 0) + 1; S.gapS = (S.gapS || 0) + gap;
    if (S.gapN < 40) return;
    const avg = S.gapS / S.gapN; S.gapN = S.gapS = 0;
    if (avg > 18.5 && S.level < 2) { S.level++; S.renderer.setPixelRatio(S.maxPR * [1, .86, .72][S.level]); resize(); }
  }

  /* ---------- offline renderer for promo videos: every frame is stepped and drawn on demand ---------- */
  async function video(canvas, o) {
    o = Object.assign({ days: 0, seed: "lumen", width: 1920, height: 1080, season: null, hour: 12 }, o || {});
    window.__ltHour = o.hour;
    S = { root: canvas.parentElement || document.body, days: o.days, shown: o.days, best: 0, paused: false, today: true, seed: hashStr(String(o.seed)), alive: true, video: true };
    S.season = o.season || seasonNow();
    await loadThree(); T = window.THREE;
    makeScene(canvas);
    S.renderer.setPixelRatio(1); S.renderer.setSize(o.width, o.height, false);
    S.camera.aspect = o.width / o.height; S.camera.updateProjectionMatrix();
    S.geo = { leaf: leafGeometry(), flower: flowerGeometry(), petal: petalGeometry() };
    S.plan = planTree(S.seed);
    S.idle = -1e9; S.vel = { th: 0, ph: 0 }; S.t = 0; S.last = 0;
    rebuild(true);
    S.vcam = { pos: new T.Vector3(4, 2, 4), target: new T.Vector3(0, 1, 0) };
    const api = {
      T, S,
      days(d) { S.shown = d; S.days = d; S.time = skyNow().time; buildTree(d); placeSun(); },
      season(s) { S.season = s; S.time = skyNow().time; buildTree(S.shown); applyLook(); buildWeather(); placeSun(); },
      hour(h) { window.__ltHour = h; const was = S.time; S.time = skyNow().time; applyLook(); placeSun(); if (was !== S.time) buildTree(S.shown); },
      weather() { buildWeather(); },
      lamp(x, z, sc) { S.lamp.position.set(x, groundY(x, z), z); S.lamp.scale.setScalar(sc); S.lampTgt.position.set(-x * .45 / sc, 0, -z * .45 / sc); S.lampParts.spot.distance = 16 * sc; S.lampParts.fill.distance = 5 * sc; },
      cam(px, py, pz, tx, ty, tz) { S.vcam.pos.set(px, py, pz); S.vcam.target.set(tx, ty, tz); },
      frame: () => S.frame,
      gust(k) { S.gust = k; },
      step(dt) { tick(dt); }
    };
    return api;
  }

  /** The tree exactly as it is on the screen now, drawn once more at w x h pixels. Returns a copy; the screen does not change. */
  function photo(w, h) {
    if (!S || !S.renderer || !S.cam) throw new Error("the tree is not open");
    const r = S.renderer, c = S.camera, asp = c.aspect, view = c.view ? Object.assign({}, c.view) : null, pos = c.position.clone(), old = frameFor(S.frame).dist, zoom = S.cam.dist / Math.max(old, minDist()), ty = S.cam.ty;
    const out = document.createElement("canvas"); out.width = w; out.height = h;
    try {
      r.setPixelRatio(1); r.setSize(w, h, false); c.aspect = w / h; c.setViewOffset(w, h, 0, h * .055, w, h); c.updateProjectionMatrix();
      const dist = Math.max(frameFor(S.frame).dist * .92, minDist()) * Math.min(1.6, zoom), sp = Math.sin(S.cam.phi); c.position.set(Math.cos(S.cam.theta) * sp * dist, Math.max(.06, ty + Math.cos(S.cam.phi) * dist), Math.sin(S.cam.theta) * sp * dist); c.lookAt(0, ty, 0);
      r.shadowMap.needsUpdate = true; r.render(S.scene, c); out.getContext("2d").drawImage(r.domElement, 0, 0, w, h);          // copied in the same turn, before the browser clears the drawing
    } finally {
      c.aspect = asp; if (view && view.enabled) c.setViewOffset(view.fullWidth, view.fullHeight, view.offsetX, view.offsetY, view.width, view.height); else c.clearViewOffset(); c.position.copy(pos); c.lookAt(0, ty, 0);
      r.setPixelRatio(S.maxPR * [1, .86, .72][S.level]); resize(); r.shadowMap.needsUpdate = true; r.render(S.scene, c); S.last = performance.now(); S.gapN = S.gapS = 0;
    }
    return { canvas: out, days: S.shown, stage: stageOf(S.shown) };
  }

  window.LumenTree = { grow, open, close, isOpen, video, photo, days: () => S ? S.shown : 0, _state: () => S };
})();
