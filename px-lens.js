/* Lumen Practicals · Physics · Experiments 21.1 and 21.2 (NIE A/L Physics Practical Handbook)
   21.1: images of a convex lens by the no-parallax method, focal length from 1/v against 1/u.
   21.2: images of a concave lens by no-parallax with a plane mirror strip, focal length.

   Images are placed exactly where the lens formula puts them and drawn as real 3D objects at that depth,
   so moving the eye sideways shows true parallax: the tips move together only when the search pin is
   at the image. Distances follow the handbook's sign convention (real object: u +; real image: v −). */
(function () {
  "use strict";
  const PX = window.PX;
  const H = 14;                                  // height of the principal axis above the table (cm)

  function lensData() {
    let d = PX.store.get("px-lens", null);
    if (!d || !d.fv) { d = { fv: 14 + Math.random() * 4, fc: 18 + Math.random() * 6 }; PX.store.set("px-lens", d); }
    return d;
  }

  /* ============================================================
     The optical bench
     ============================================================ */
  function Bench(ctx, kind, focal) {
    const T = ctx.THREE, st = ctx.stage, kit = PX.kit(T), scene = st.scene;
    const wood = kit.canvasTex(512, 256, (g, w, h) => { g.fillStyle = "#c9a477"; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.strokeStyle = "rgba(110,70,35," + (.04 + Math.random() * .06) + ")"; g.lineWidth = 1 + Math.random() * 3; g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 6, w * .7, y - 6, w, y + 3); g.stroke(); } });
    wood.wrapS = wood.wrapT = T.RepeatWrapping; wood.repeat.set(3, 1);
    const table = new T.Mesh(new T.BoxGeometry(240, 2, 60), new T.MeshStandardMaterial({ map: wood, roughness: .7 }));
    table.position.set(12, -1, 0); scene.add(table);
    // chalk line along the axis
    const chalk = new T.Mesh(new T.PlaneGeometry(200, .25), new T.MeshBasicMaterial({ color: 0xf4f4f0, transparent: true, opacity: .85 }));
    chalk.rotation.x = -Math.PI / 2; chalk.position.set(25, .02, 0); scene.add(chalk);
    // metre ruler (two of them end to end) in front of the line
    const rulerTex = kit.canvasTex(2048, 96, (g, w, h) => {
      g.fillStyle = "#f2ead2"; g.fillRect(0, 0, w, h); g.fillStyle = "#1d1d1d";
      for (let i = 0; i <= 1000; i++) { const x = 4 + i * (w - 8) / 1000, l = i % 100 === 0 ? 44 : i % 50 === 0 ? 34 : i % 10 === 0 ? 26 : 12; g.fillRect(x, 0, i % 10 ? 1 : 2, l); if (i % 100 === 0) { g.font = "bold 22px sans-serif"; g.textAlign = "center"; g.fillText(String(i / 10), x, 74); } }
    });
    [[-50, 0], [50, 100]].forEach(([x]) => { const r = new T.Mesh(new T.BoxGeometry(100, .3, 3.2), new T.MeshStandardMaterial({ map: rulerTex, roughness: .6 })); r.position.set(x + 50 - 50 + (x === -50 ? 0 : 0), .15, 5); r.position.x = x === -50 ? -50 + 50 - 50 : 50; scene.add(r); });

    const metal = new T.MeshStandardMaterial({ color: 0x9aa3ad, metalness: .85, roughness: .3 });
    const dark = new T.MeshStandardMaterial({ color: 0x2b3038, metalness: .5, roughness: .5 });

    /** A stand: a heavy base and a rod up to height h. */
    function stand(x, h, col) {
      const g = new T.Group();
      const b = new T.Mesh(new T.CylinderGeometry(2.2, 2.6, .9, 24), dark); b.position.y = .45; g.add(b);
      const rod = new T.Mesh(new T.CylinderGeometry(.22, .22, h, 12), metal); rod.position.y = h / 2; g.add(rod);
      const sh = kit.shadow(7, 7, .25); sh.position.y = .02; g.add(sh);
      g.position.x = x; scene.add(g); return g;
    }
    /** An optical pin with its point at the axis: up (tip pointing up, below the axis) or down (hanging from above). */
    const shaftGeo = new T.CylinderGeometry(.045, .045, 5.5, 8); shaftGeo.translate(0, -2.75 - .35, 0);
    const tipGeo = new T.ConeGeometry(.045, .35, 8); tipGeo.translate(0, -.175, 0);
    const beadGeo = new T.SphereGeometry(.24, 14, 10);
    function pinMesh(color, mat) {
      const g = new T.Group();                                  // origin at the point; the pin extends downward
      const m = mat || new T.MeshStandardMaterial({ color, metalness: .35, roughness: .35 });
      const sh = new T.Mesh(shaftGeo, m); g.add(sh);
      const tp = new T.Mesh(tipGeo, m); g.add(tp);
      const bd = new T.Mesh(beadGeo, new T.MeshStandardMaterial({ color, roughness: .3 })); bd.position.y = -6.1; g.add(bd);
      return g;
    }
    function pinOnStand(x, color, hanging) {
      const g = new T.Group();
      const base = new T.Mesh(new T.CylinderGeometry(1.6, 1.9, .7, 20), dark); base.position.y = .35; g.add(base);
      const rodH = hanging ? H + 8 : H - 6.8;
      const rod = new T.Mesh(new T.CylinderGeometry(.18, .18, rodH, 10), metal); rod.position.y = rodH / 2; g.add(rod); if (hanging) rod.position.z = base.position.z = -1.7;      // the rod stands behind the pin, clear of the line of sight
      const cork = new T.Mesh(new T.CylinderGeometry(.5, .5, .9, 12), new T.MeshStandardMaterial({ color: 0xb7834f, roughness: .8 }));
      const pin = pinMesh(color);
      if (hanging) { const arm = new T.Mesh(new T.BoxGeometry(.3, .3, 1.8), metal); arm.position.set(0, H + 7.6, -.8); g.add(arm); cork.position.set(0, H + 6.9, 0); pin.rotation.x = Math.PI; pin.position.set(0, H, 0); }
      else { cork.position.set(0, H - 6.6, 0); pin.position.set(0, H, 0); }
      g.add(cork, pin);
      const sh = kit.shadow(5, 5, .22); sh.position.y = .02; g.add(sh);
      g.position.x = x; scene.add(g);
      g.userData.pin = pin;
      return g;
    }
    /** A ghost (image) pin: same pin, seen through the lens or in the mirror. */
    function ghostPin(color, inverted) {
      const mat = new T.MeshStandardMaterial({ color: 0xb9c2cc, metalness: .6, roughness: .35, transparent: true, opacity: .92 });
      const g = pinMesh(color, mat);
      g.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .92; } });
      if (inverted) g.rotation.x = Math.PI;
      scene.add(g); return g;
    }
    // the lens on its stand
    const lensStand = stand(0, H - 3.2);
    // a solid lens of revolution: thickness t(r) across the aperture (thick middle = convex, thin middle = concave)
    const R = 3.4, t = kind === "convex" ? r => .07 + .78 * (1 - (r / R) * (r / R)) : r => .1 + .55 * (r / R) * (r / R);
    const prof = [];
    for (let i = 0; i <= 18; i++) { const r = i / 18 * R; prof.push(new T.Vector2(r, t(r))); }
    for (let i = 18; i >= 0; i--) { const r = i / 18 * R; prof.push(new T.Vector2(r, -t(r))); }
    const lg = new T.LatheGeometry(prof, 48); lg.rotateZ(Math.PI / 2);
    /* The lens is real: whatever is behind it is drawn through it. An ideal lens moves every point (x, y) to (x, y) / (1 + s x / f)
       (s: the side of the eye), so one extra matrix in front of the camera gives the exact picture for any eye position:
       upright and enlarged close up, upside down further away, smaller through a concave lens. */
    const view = { tex: null, n: 0 }, LU = { tx: { value: null }, bx: { value: new T.Vector4(0, 0, 1, 1) }, rs: { value: new T.Vector2(1, 1) }, ok: { value: 0 } };
    const lensMat = new T.ShaderMaterial({ uniforms: LU,
      vertexShader: "varying vec3 n, v; varying float rr; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -p.xyz; rr = length(position.yz); gl_Position = projectionMatrix * p; }",
      fragmentShader: `uniform sampler2D tx; uniform vec4 bx; uniform vec2 rs; uniform float ok; varying vec3 n, v; varying float rr;
        void main(){ vec3 N = normalize(n), V = normalize(v); if (dot(N, V) < 0.) N = -N; float c = max(dot(N, V), 0.), f = .04 + .96 * pow(1. - c, 5.);
          vec2 q = ((gl_FragCoord.xy / rs * 2. - 1.) - bx.xy) / bx.zw * .5 + .5; vec3 col = mix(vec3(.72, .82, .88), texture2D(tx, clamp(q, .002, .998)).rgb, ok) * vec3(.965, .99, .995);
          vec3 r = reflect(-V, N); float sky = mix(.35, .95, smoothstep(-.3, .8, r.y)); col = mix(col, vec3(sky * .92, sky * .97, sky), f * .75);
          col += smoothstep(.988, .998, dot(r, normalize(vec3(-.45, .75, .5)))) * .55; col = mix(col, vec3(.45, .66, .66), smoothstep(${(3.4 * .93).toFixed(3)}, ${(3.4).toFixed(3)}, rr) * .55);
          gl_FragColor = vec4(col, 1.); }` });
    const lensMesh = new T.Mesh(lg, lensMat);
    lensMesh.position.set(0, H, 0); scene.add(lensMesh);
    const rim = new T.Mesh(new T.TorusGeometry(3.45, .16, 8, 40), dark); rim.rotation.y = Math.PI / 2; rim.position.set(0, H, 0); scene.add(rim);
    const clamp = new T.Mesh(new T.BoxGeometry(.5, 1.2, .6), dark); clamp.position.set(0, H - 3.6, 0); scene.add(clamp);
    const pc = new T.PerspectiveCamera(); pc.matrixAutoUpdate = false; const M = new T.Matrix4(), A = new T.Matrix4(), Z = new T.Matrix4(), Vi = new T.Matrix4(), p4 = new T.Vector4(), siz = new T.Vector2(), at0 = new T.Vector2(0, 0), LC = new T.Vector3(0, H, 0);
    function through(R, scene, cam) {
      cam.updateMatrixWorld(); const E = cam.position.x - LC.x; LU.ok.value = 0; R.getDrawingBufferSize(siz); LU.rs.value.copy(siz); if (Math.abs(E) < 1.2 || !lensMesh.visible) return;
      Vi.copy(cam.matrixWorld).invert(); A.multiplyMatrices(cam.projectionMatrix, Vi);
      // the part of the screen the lens covers
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let i = 0; i < 24; i++) { const a = i / 12 * Math.PI; p4.set(LC.x + (i < 12 ? -.9 : .9), LC.y + Math.cos(a) * 3.6, LC.z + Math.sin(a) * 3.6, 1).applyMatrix4(A); if (p4.w < .2) return; x0 = Math.min(x0, p4.x / p4.w); x1 = Math.max(x1, p4.x / p4.w); y0 = Math.min(y0, p4.y / p4.w); y1 = Math.max(y1, p4.y / p4.w); }
      if (x1 < -1 || x0 > 1 || y1 < -1 || y0 > 1) return; x0 = Math.max(x0, -1); x1 = Math.min(x1, 1); y0 = Math.max(y0, -1); y1 = Math.min(y1, 1);
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = (x1 - x0) / 2 + .002, hy = (y1 - y0) / 2 + .002, lite = st.lookTier && st.lookTier() >= 2;
      const n = Math.min(lite ? 256 : 640, siz.x, siz.y) & ~1; if (n !== view.n) { if (view.tex) view.tex.dispose(); view.n = n; view.tex = new T.FramebufferTexture(n, n); view.tex.minFilter = view.tex.magFilter = T.LinearFilter; LU.tx.value = view.tex; }
      const s = Math.sign(E), k = s / focal, k2 = .02;
      M.set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, k, 0, 0, 1).multiply(Z.makeTranslation(-LC.x, -LC.y, -LC.z)).premultiply(Z.makeTranslation(LC.x, LC.y, LC.z)); A.multiply(M);
      const keep = [R.autoClear, R.shadowMap.autoUpdate, R.shadowMap.needsUpdate, lensMesh.visible, rim.visible]; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false; lensMesh.visible = rim.visible = false; hide.forEach(o => { o.userData.was = o.visible; o.visible = false; });
      const bg = scene.background, pr = R.getPixelRatio(); R.setViewport(0, 0, n / pr, n / pr); R.setScissor(0, 0, n / pr, n / pr); R.setScissorTest(true);
      pc.matrixWorld.copy(cam.matrixWorld); pc.matrix.copy(cam.matrixWorld); pc.position.copy(cam.position); pc.quaternion.copy(cam.quaternion);
      // two parts: what lies beyond the point conjugate to the eye is seen upside down, what lies nearer is not
      for (const sg of [-1, 1]) {
        const e = A.elements, w = [e[3], e[7], e[11], e[15]].map(v => v * sg), X = [e[0], e[4], e[8], e[12]].map((v, i) => (v * sg - cx * w[i]) / hx), Y = [e[1], e[5], e[9], e[13]].map((v, i) => (v * sg - cy * w[i]) / hy);
        const u = [-s * k2, 0, 0, s * LC.x * k2], d = sg < 0 ? w.map((v, i) => v - u[i]) : w.map((v, i) => u[i] - v);       // depth grows with distance behind the lens; nothing in front of the lens is drawn
        pc.projectionMatrix.set(X[0], X[1], X[2], X[3], Y[0], Y[1], Y[2], Y[3], d[0], d[1], d[2], d[3], w[0], w[1], w[2], w[3]).multiply(cam.matrixWorld); pc.projectionMatrixInverse.copy(pc.projectionMatrix).invert();
        R.autoClear = sg < 0; if (sg > 0) { scene.background = null; R.clearDepth(); } R.render(scene, pc); scene.background = bg;
      }
      R.copyFramebufferToTexture(at0, view.tex); LU.bx.value.set(cx, cy, hx, hy); LU.ok.value = 1;
      R.setScissorTest(false); R.setViewport(0, 0, siz.x / pr, siz.y / pr); [R.autoClear, R.shadowMap.autoUpdate, R.shadowMap.needsUpdate, lensMesh.visible, rim.visible] = keep; hide.forEach(o => { o.visible = o.userData.was; });
    }
    const hide = []; st.before = through;
    // background screen behind the object
    const screen = new T.Mesh(new T.BoxGeometry(.4, 18, 22), new T.MeshStandardMaterial({ color: 0xf6f6f2, roughness: .9 }));
    screen.position.set(-80, 9, 0); scene.add(screen);
    const sfoot = new T.Mesh(new T.BoxGeometry(4, .6, 22), dark); sfoot.position.set(-80, .3, 0); scene.add(sfoot);

    return { T, st, kit, scene, stand, pinOnStand, ghostPin, pinMesh, screen, metal, dark, lensMesh };
  }

  /* ---------- eye view: the camera becomes the eye on the axis, beyond the image ---------- */
  function EyeView(ctx, getPose) {
    const st = ctx.stage, o = st.orbit;
    let on = false;
    return {
      get on() { return on; },
      async enter() {
        if (on) return; on = true; o.enabled = false;
        const p = getPose(), fromP = st.camera.position.clone(), fromL = o.target.clone(), look = fromL.clone();
        const z0 = st.zoom || 1;
        await st.tween(900, k => { st.camera.position.lerpVectors(fromP, p.pos, k); look.lerpVectors(fromL, p.look, k); st.camera.lookAt(look); st.setZoom(z0 + (p.zoom - z0) * k); });
      },
      leave() { if (!on) return; on = false; st.setZoom(1); o.enabled = true; o.apply(); st.invalidate(); },
      update() { if (!on) return; const p = getPose(); st.camera.position.copy(p.pos); st.camera.lookAt(p.look); st.invalidate(); }
    };
  }

  const slider = (id, label, min, max, step, val, ends) => '<div class="px-slider"><label><span>' + (ends ? ends[0] : "") + "</span><span>" + label + "</span><span>" + (ends ? ends[1] : "") + '</span></label><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"></div>';
  const f1 = x => x.toFixed(1), f4 = x => x.toFixed(4);

  /* ============================================================
     21.1 Convex lens
     ============================================================ */
  PX.register({ id: "lens211", guide: guide211, build: build211 });

  function build211(ctx) {
    const f = lensData().fv, B = Bench(ctx, "convex", f), T = B.T, st = B.st, ui = PX.ui;
    const S = { u: 30, p: 60, eyeX: 0, screenD: 6, est: null, rec: [] };
    const O = B.pinOnStand(-S.u, 0xe11d48, false), P = B.pinOnStand(S.p, 0x2563eb, false);
    const img = B.ghostPin(0xe11d48, true); img.visible = false;       // the picture of O is now formed by the lens itself; this only marks its place
    const lblO = st.label("O", new T.Vector3(), "tag"), lblP = st.label("P", new T.Vector3(), "tag"), lblI = st.label("I", new T.Vector3(), "tag");
    const vOf = u => u * f / (u - f);                              // image distance (real) for an object at u > f
    const eye = EyeView(ctx, () => { const v = vOf(S.u), xe = Math.max(v, S.p) + 34; return { pos: new T.Vector3(xe, H + .15, S.eyeX), look: new T.Vector3(Math.min(v, S.p), H, 0), zoom: .13 }; });
    const o = st.orbit;
    const VIEWS = { bench: st.camera.aspect < .9 ? { theta: -.95, phi: 1.1, dist: 112, target: new T.Vector3(-6, 8, 0) } : { theta: .55, phi: 1.12, dist: 120, target: new T.Vector3(0, 8, 0) } };   // phones: look along the bench so it fills the tall screen
    o.minDist = 20; o.maxDist = 220; o.panLimit = 70; Object.assign(o, VIEWS.bench); o.target.copy(VIEWS.bench.target); o.apply();
    st.panCenter = new T.Vector3(10, 8, 0);
    ctx.views([["bench", "මේසය"], ["eye", "ඇසින්"]], "bench", async k => { if (k === "eye") { await eye.enter(); update(); render(); } else { eye.leave(); update(); render(); st.fly(VIEWS.bench); } });

    function update() {
      const v = vOf(S.u), m = v / S.u;
      O.position.x = -S.u; P.position.x = S.p;
      img.position.set(v, H, 0); img.scale.set(Math.min(3, m), Math.min(3, m), Math.min(3, m));
      lblO.set(new T.Vector3(-S.u, H + 2.2, 0)); lblO.visible(!eye.on); lblP.set(new T.Vector3(S.p, H - 8.5, 0)); lblI.set(new T.Vector3(v, H + Math.min(3, m) * 6.6 + 1.2, 0)); lblI.visible(eye.on && S.u > f + .5);
      eye.update(); st.invalidate();
      const r = ctx.pane.querySelector("#pxUV"); if (r) r.innerHTML = readout();
    }
    const readout = () => '<div><small>u (O සිට කාචයට)</small><b>' + f1(S.u) + ' cm</b></div><div><small>P සිට කාචයට</small><b>' + f1(S.p) + " cm</b></div>";

    let step = 1, justAdded = 0;
    const TOTAL = 3;
    function results() {
      const rows = ctx.results.all();
      const pts = rows.map(r => [1 / r.u, 1 / r.v]);
      const fit = pts.length >= 3 ? PX.ui.linfit(pts) : null;
      return '<div class="px-tbl"><h4>21.1.1 වගුව' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" +
        (rows.length ? '<div class="px-tw"><table><thead><tr><th>#</th><th>u / cm</th><th>v / cm</th><th>1/u / cm⁻¹</th><th>1/v / cm⁻¹</th></tr></thead><tbody>' +
          rows.map((r, i) => "<tr" + (justAdded === r.ts ? ' class="new"' : "") + "><td>" + (i + 1) + "</td><td>+" + f1(r.u) + "</td><td>" + f1(r.v) + "</td><td>" + f4(1 / r.u) + "</td><td>" + f4(1 / r.v) + "</td></tr>").join("") + "</tbody></table></div>"
          : '<div class="px-empty">u හා v පාඨාංක යුගල හයක් පමණ ගන්න.</div>') + "</div>" +
        (pts.length >= 2 ? '<div class="px-graph"><h4>1/v එදිරියෙන් 1/u</h4><canvas id="pxPlot" width="640" height="440"></canvas>' +
          (fit ? '<p>අන්තඃඛණ්ඩය c = ' + fit.c.toFixed(4) + " cm⁻¹ &nbsp;⇒&nbsp; f = 1/c = " + (1 / fit.c).toFixed(1) + " cm. <b class=\"px-good\">කාචයේ නාභීය දුර ≈ " + Math.abs(1 / fit.c).toFixed(1) + " cm</b> (අනුක්‍රමණය " + fit.m.toFixed(2) + ")</p>" : "<p>අන්තඃඛණ්ඩය සඳහා තවත් පාඨාංක ගන්න.</p>") + "</div>" : "");
    }
    function render() {
      let h = "";
      if (step === 1) {
        h = ui.step(1, TOTAL, "ආසන්න නාභීය දුර",
          "කාචය ඈත වස්තුවක් දෙසට යොමු කර, එහි පැහැදිලි ප්‍රතිබිම්බයක් තිරයක් මත ලබා ගන්න. කාචය සහ තිරය අතර දුර මීටර කෝදුවෙන් මැන කාචයේ ආසන්න නාභීය දුර සොයා ගන්න.",
          slider("pxScr", "තිරය කාචයේ සිට ඇති දුර", 6, 30, .5, S.screenD) +
          '<canvas id="pxScrView" width="560" height="220" style="width:100%;border-radius:14px;background:#111"></canvas>' +
          '<div class="px-readout"><div><small>කාචය – තිරය දුර</small><b id="pxScrD">' + f1(S.screenD) + ' cm</b></div></div>' +
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxEst">මෙම දුර ආසන්න නාභීය දුර ලෙස සටහන් කරන්න</button></div>');
      } else if (step === 2) {
        h = ui.step(2, TOTAL, "ප්‍රතිබිම්බය සම්පාත ක්‍රමයෙන් සෙවීම",
          "O අල්පෙනෙත්ත ආසන්න නාභීය දුරට වඩා මඳක් ඈතින් තබන්න. කාචයේ අනෙක් පසින් ඇස තබා යටිකුරු ප්‍රතිබිම්බය (I) බලන්න. P අල්පෙනෙත්තේ තුඩ I හි තුඩ සමඟ සම්පාත වන තෙක් P ඉදිරියට හෝ පිටුපසට ගෙනයන්න. ඇස පැත්තට චලනය කළ විට තුඩු දෙක සාපේක්ෂ චලිතයකින් තොරව එකට චලනය විය යුතු ය.",
          (S.est ? '<p class="px-tip">ආසන්න නාභීය දුර ≈ ' + f1(S.est) + " cm</p>" : "") +
          slider("pxU", "O අල්පෙනෙත්ත (u)", 18, 70, .5, S.u) + slider("pxP", "P අල්පෙනෙත්ත", 15, 125, .1, S.p) +
          slider("pxEye", "ඇස පැත්තට චලනය කරන්න (සම්පාතය පරීක්ෂාව)", -2, 2, .02, S.eyeX, ["වමට", "දකුණට"]) +
          '<div class="px-readout" id="pxUV">' + readout() + "</div>" +
          '<div class="px-row">' + (eye.on ? "" : '<button type="button" class="px-btn" id="pxEyeBtn">ඇසින් බලන්න</button>') + '<button type="button" class="px-btn pri wide" id="pxRec">u හා v සටහන් කරන්න</button></div>');
      } else {
        h = ui.step(3, TOTAL, "ප්‍රස්තාරය හා ගණනය", "1/u ට එදිරිව 1/v ප්‍රස්තාරගත කරන්න (නව කාටීසියානු ලකුණු සම්මුතිය: තාත්වික වස්තුවට u ධන, තාත්වික ප්‍රතිබිම්බයට v ඍණ). ප්‍රස්තාරයේ අන්තඃඛණ්ඩය 1/f වේ.",
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxMore">තවත් පාඨාංක ගන්න</button></div>');
      }
      ctx.pane.innerHTML = h + results(); justAdded = 0; wire();
      if (step === 1) drawScreen();
      const rows = ctx.results.all();
      PX.ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: rows.map(r => [1 / r.u, 1 / r.v]), color: "#4b5bff", fit: "line" }], xLabel: "1/u / cm⁻¹", yLabel: "1/v / cm⁻¹", xRange: [0, .07], yRange: [-.09, 0] });
    }
    /** The distant window seen on the screen, blurred until the screen is at the focal length. */
    function drawScreen() {
      const cv = ctx.pane.querySelector("#pxScrView"); if (!cv) return;
      const g = cv.getContext("2d"), W = cv.width, Hh = cv.height, blur = Math.min(26, Math.abs(S.screenD - f) * 2.6);
      g.fillStyle = "#f4f2ea"; g.fillRect(0, 0, W, Hh);
      g.save(); g.filter = "blur(" + blur.toFixed(1) + "px)"; g.translate(W / 2, Hh / 2); g.rotate(Math.PI);
      g.fillStyle = "#9fb7cf"; g.fillRect(-90, -70, 180, 140); g.fillStyle = "#e9f1f8"; g.fillRect(-80, -60, 75, 55); g.fillRect(5, -60, 75, 55); g.fillRect(-80, 5, 75, 55); g.fillRect(5, 5, 75, 55);
      g.fillStyle = "#3f7a46"; g.beginPath(); g.arc(130, 20, 40, 0, Math.PI * 2); g.fill();
      g.restore();
      const d = ctx.pane.querySelector("#pxScrD"); if (d) d.textContent = f1(S.screenD) + " cm";
    }
    function wire() {
      const pane = ctx.pane, on = (id, fn) => { const b = pane.querySelector(id); if (b) b.onclick = fn; }, inp = (id, fn) => { const s = pane.querySelector(id); if (s) s.oninput = () => fn(+s.value); };
      on("#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      inp("#pxScr", v => { S.screenD = v; drawScreen(); });
      on("#pxEst", () => { S.est = S.screenD; S.u = Math.round((S.est + 8) * 2) / 2; step = 2; render(); update(); ctx.scrollPane(); });
      inp("#pxU", v => { S.u = v; update(); }); inp("#pxP", v => { S.p = v; update(); }); inp("#pxEye", v => { S.eyeX = v; update(); });
      on("#pxEyeBtn", async () => { ctx.setViewBtn("eye"); await eye.enter(); update(); render(); });
      on("#pxRec", () => {
        if (S.u <= f + .5) { ctx.hint("O අල්පෙනෙත්ත නාභියට ඉතා ආසන්නයි. ප්‍රතිබිම්බය පැහැදිලිව නොපෙනේ. u වැඩි කරන්න.", 3200); return; }
        const v = vOf(S.u);
        if (Math.abs(S.p - v) > 1.5) { ctx.hint("I හා P අතර තවම සාපේක්ෂ චලිතයක් (පරාලක්ෂය) ඇත. ඇස පැත්තට චලනය කර බලන්න.", 3200); return; }
        const ts = Date.now(); ctx.results.add({ u: Math.round(S.u * 10) / 10, v: -Math.round(S.p * 10) / 10, ts }); justAdded = ts;
        if (ctx.results.all().length >= 6) step = 3;
        render();
      });
      on("#pxMore", () => { step = 2; render(); });
    }
    update(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     21.2 Concave lens with a plane mirror strip
     ============================================================ */
  PX.register({ id: "lens212", guide: guide212, build: build212 });

  function build212(ctx) {
    const f = lensData().fc, B = Bench(ctx, "concave", -f), T = B.T, st = B.st, ui = PX.ui;
    const Y = 10;                                                  // lens to mirror (constant)
    const S = { u: 30, x: 20, eyeX: 0, mirror: false };
    const O = B.pinOnStand(-S.u, 0xe11d48, true), P = B.pinOnStand(Y + S.x, 0x2563eb, false);
    P.visible = false;
    const img = B.ghostPin(0xe11d48, true); img.visible = false;    // formed by the lens itself
    const imgP = B.ghostPin(0x2563eb, false);                      // the image of P in the mirror
    // mirror strip below the axis, facing the eye, covering the lower half of the lens
    const mirror = new T.Group();
    const mGlass = new T.Mesh(new T.BoxGeometry(.25, H - 2, 8), new T.MeshPhysicalMaterial({ color: 0xdfe8ef, metalness: .9, roughness: .05, transparent: true, opacity: .42, envMapIntensity: 2.2, depthWrite: false }));
    mGlass.position.y = (H - 2) / 2 + 1; mGlass.renderOrder = 4; mirror.add(mGlass);
    const mBack = new T.Mesh(new T.BoxGeometry(.2, H - 2, 8), new T.MeshStandardMaterial({ color: 0xb7c2cc, metalness: .9, roughness: .15, envMapIntensity: 2 })); mBack.position.set(-.25, (H - 2) / 2 + 1, 0); mirror.add(mBack);
    const mFoot = new T.Mesh(new T.BoxGeometry(2.4, .6, 8), B.dark); mFoot.position.y = .3; mirror.add(mFoot);
    mirror.position.x = Y; mirror.visible = false; B.scene.add(mirror);
    // the mirror image of P is only seen in the mirror: below the axis, through the glass
    const below = [new T.Plane(new T.Vector3(0, -1, 0), H + .02)];
    imgP.traverse(m => { if (m.material) { m.material.clippingPlanes = below; m.material.depthTest = false; } });
    imgP.renderOrder = 6;
    const lblO = st.label("O", new T.Vector3(), "tag"), lblP = st.label("P", new T.Vector3(), "tag"), lblM = st.label("M", new T.Vector3(Y, 2, 4.5), "tag");
    lblM.visible(false); lblP.visible(false);
    const vOf = u => u * f / (u + f);                              // virtual image distance (same side as the object)
    const eye = EyeView(ctx, () => ({ pos: new T.Vector3(Y + Math.max(S.x, 8) + 34, H + .1, S.eyeX), look: new T.Vector3(Y - S.x * .5, H, 0), zoom: .15 }));
    const o = st.orbit;
    const VIEWS = { bench: st.camera.aspect < .9 ? { theta: -.95, phi: 1.1, dist: 104, target: new T.Vector3(-10, 8, 0) } : { theta: .6, phi: 1.12, dist: 105, target: new T.Vector3(-5, 8, 0) } };
    o.minDist = 20; o.maxDist = 220; o.panLimit = 70; Object.assign(o, VIEWS.bench); o.target.copy(VIEWS.bench.target); o.apply();
    st.panCenter = new T.Vector3(-5, 8, 0);
    ctx.views([["bench", "මේසය"], ["eye", "ඇසින්"]], "bench", async k => { if (k === "eye") { await eye.enter(); update(); render(); } else { eye.leave(); update(); render(); st.fly(VIEWS.bench); } });

    function update() {
      const v = vOf(S.u), m = v / S.u;
      O.position.x = -S.u; P.position.x = Y + S.x; P.visible = S.mirror; mirror.visible = S.mirror;
      img.position.set(-v, H, 0); img.scale.setScalar(m); img.rotation.x = Math.PI;
      imgP.position.set(Y - S.x, H, 0); imgP.visible = S.mirror;
      lblO.set(new T.Vector3(-S.u, H + 2.4, 0)); lblO.visible(!eye.on); lblP.set(new T.Vector3(Y + S.x, H - 8.5, 0)); lblP.visible(S.mirror); lblM.visible(S.mirror);
      eye.update(); st.invalidate();
      const r = ctx.pane.querySelector("#pxUV"); if (r) r.innerHTML = readout();
    }
    const readout = () => '<div><small>u</small><b>' + f1(S.u) + ' cm</b></div><div><small>y (කාචය – දර්පණය)</small><b>' + f1(Y) + ' cm</b></div><div><small>x (දර්පණය – P)</small><b>' + f1(S.x) + " cm</b></div>";

    let step = 1, justAdded = 0;
    const TOTAL = 3;
    function results() {
      const rows = ctx.results.all();
      const pts = rows.map(r => [1 / r.u, 1 / (r.x - Y)]);
      const fit = pts.length >= 3 ? PX.ui.linfit(pts) : null;
      return '<div class="px-tbl"><h4>21.2.1 වගුව' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" +
        (rows.length ? '<div class="px-tw"><table><thead><tr><th>#</th><th>u / cm</th><th>1/u</th><th>x / cm</th><th>v = x − y</th><th>1/v</th></tr></thead><tbody>' +
          rows.map((r, i) => "<tr" + (justAdded === r.ts ? ' class="new"' : "") + "><td>" + (i + 1) + "</td><td>" + f1(r.u) + "</td><td>" + f4(1 / r.u) + "</td><td>" + f1(r.x) + "</td><td>" + f1(r.x - Y) + "</td><td>" + f4(1 / (r.x - Y)) + "</td></tr>").join("") + "</tbody></table></div>"
          : '<div class="px-empty">y නියතව තබා u හා x පාඨාංක හයක් පමණ ගන්න.</div>') + "</div>" +
        (pts.length >= 2 ? '<div class="px-graph"><h4>1/v එදිරියෙන් 1/u</h4><canvas id="pxPlot" width="640" height="440"></canvas>' +
          (fit ? "<p>අනුක්‍රමණය m = " + fit.m.toFixed(2) + ", අන්තඃඛණ්ඩය c = " + fit.c.toFixed(4) + " cm⁻¹ &nbsp;⇒&nbsp; <b class=\"px-good\">f = 1/c ≈ " + (1 / fit.c).toFixed(1) + " cm</b></p>" : "<p>අන්තඃඛණ්ඩය සඳහා තවත් පාඨාංක ගන්න.</p>") + "</div>" : "");
    }
    function render() {
      let h = "";
      if (step === 1) {
        h = ui.step(1, TOTAL, "කාචය හා වස්තුව",
          "කාචයේ එක් පසෙක, වස්තුව (O) ලෙස අල්පෙනෙත්තක් එහි තුඩ ප්‍රධාන අක්ෂය ස්පර්ශ වන සේ අක්ෂයට ඉහළින් තබන්න. අනෙක් පසින් රේඛාව ඔස්සේ බලා උඩුකුරු කුඩා ප්‍රතිබිම්බය හා වස්තුව කාචයේ මැද ඒක රේඛීය දැයි බලන්න.",
          slider("pxU", "O අල්පෙනෙත්ත (u)", 8, 70, .5, S.u) +
          '<div class="px-row">' + (eye.on ? "" : '<button type="button" class="px-btn" id="pxEyeBtn">ඇසින් බලන්න</button>') + '<button type="button" class="px-btn pri wide" id="pxGo">ඊළඟ: දර්පණ තීරුව හා P</button></div>');
      } else if (step === 2) {
        h = ui.step(2, TOTAL, "සම්පාත ක්‍රමය (දර්පණය සමඟ)",
          "වස්තුව ඇති පැත්තට විරුද්ධ පැත්තේ, කාචයෙන් අඩක් වැසෙන සේ ප්‍රධාන අක්ෂයට පහළින් දර්පණ තීරුව (M) තබා ඇත. P අල්පෙනෙත්ත එහි තුඩ ප්‍රධාන අක්ෂය ස්පර්ශ වන සේ තබන්න. කාචය තුළින් පෙනෙන I ප්‍රතිබිම්බයේ තුඩත්, දර්පණය තුළින් පෙනෙන I′ ප්‍රතිබිම්බයේ තුඩත් සම්පාත වන තුරු දර්පණය හා P අතර දුර (x) වෙනස් කරන්න.",
          slider("pxU", "O අල්පෙනෙත්ත (u)", 8, 70, .5, S.u) + slider("pxX", "P අල්පෙනෙත්ත (x)", 1, 40, .1, S.x) +
          slider("pxEye", "ඇස පැත්තට චලනය කරන්න (සම්පාතය පරීක්ෂාව)", -2, 2, .02, S.eyeX, ["වමට", "දකුණට"]) +
          '<div class="px-readout" id="pxUV">' + readout() + "</div>" +
          '<div class="px-row">' + (eye.on ? "" : '<button type="button" class="px-btn" id="pxEyeBtn">ඇසින් බලන්න</button>') + '<button type="button" class="px-btn pri wide" id="pxRec">u හා x සටහන් කරන්න</button></div>');
      } else {
        h = ui.step(3, TOTAL, "ප්‍රස්තාරය හා ගණනය", "v = x − y ලෙස ගෙන 1/u ට එදිරිව 1/v ප්‍රස්තාරගත කරන්න. ප්‍රස්තාරයේ අන්තඃඛණ්ඩය c = 1/f වේ.",
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxMore">තවත් පාඨාංක ගන්න</button></div>');
      }
      ctx.pane.innerHTML = h + results(); justAdded = 0; wire();
      const rows = ctx.results.all();
      PX.ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: rows.map(r => [1 / r.u, 1 / (r.x - Y)]), color: "#4b5bff", fit: "line" }], xLabel: "1/u / cm⁻¹", yLabel: "1/v / cm⁻¹", xRange: [0, .14], yRange: [0, .2] });
    }
    function wire() {
      const pane = ctx.pane, on = (id, fn) => { const b = pane.querySelector(id); if (b) b.onclick = fn; }, inp = (id, fn) => { const s = pane.querySelector(id); if (s) s.oninput = () => fn(+s.value); };
      on("#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      inp("#pxU", v => { S.u = v; update(); }); inp("#pxX", v => { S.x = v; update(); }); inp("#pxEye", v => { S.eyeX = v; update(); });
      on("#pxEyeBtn", async () => { ctx.setViewBtn("eye"); await eye.enter(); update(); render(); });
      on("#pxGo", async () => { S.mirror = true; S.x = 4; update(); step = 2; render(); ctx.scrollPane(); if (!eye.on) { ctx.setViewBtn("eye"); await eye.enter(); render(); } });
      on("#pxRec", () => {
        const v = vOf(S.u);
        if (Math.abs((S.x - Y) - v) > 1.2) { ctx.hint("I හා I′ තුඩු තවම සම්පාත නැත. ඇස පැත්තට චලනය කර සාපේක්ෂ චලිතය බලන්න.", 3200); return; }
        const ts = Date.now(); ctx.results.add({ u: Math.round(S.u * 10) / 10, x: Math.round(S.x * 10) / 10, ts }); justAdded = ts;
        if (ctx.results.all().length >= 6) step = 3;
        render();
      });
      on("#pxMore", () => { step = 2; render(); });
    }
    update(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     Guides (NIE A/L Physics Practical Handbook, Experiments 21.1 and 21.2)
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) භෞතික විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  function guide211() {
    return SRC + "21.1</div><h3>උත්තල කාචයක ප්‍රතිබිම්බවල පිහිටුම් සම්පාත ක්‍රමයෙන් ලබා ගැනීම සහ එමඟින් කාචයේ නාභීය දුර සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>ආධාරකයක නැංවූ උත්තල කාචයක්, ආධාරක සවි කළ ප්‍රකාශ අල්පෙනෙත්ති දෙකක්, මීටර කෝදුවක් සහ පසුබිම් තිරයක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>උත්තල කාචයක් සඳහා වස්තු දුර u ද, ප්‍රතිබිම්බ දුර v ද, කාචයේ නාභීය දුර f ද නම්,</p>" +
      '<div class="eq">1/v − 1/u = 1/f &nbsp;&nbsp; ⇒ &nbsp;&nbsp; 1/v = 1/u + 1/f</div>' +
      "<p>ලකුණු සම්මුතිය (නව කාටීසියානු) යොදා 1/u ට එදිරිව 1/v ප්‍රස්තාරගත කළ විට ලැබෙන ප්‍රස්තාරයේ අන්තඃඛණ්ඩය 1/f වේ. මේ අනුව කාචයේ නාභීය දුර ගණනය කර ගත හැකි ය. (තාත්වික ප්‍රතිබිම්බ සඳහා u හි අගය + ද v හි අගය − ද වේ. එවිට 1/u හි අගය + ද 1/v හි අගය − ද වේ.)</p>" +
      "<h4>ක්‍රමය</h4><ol>" +
      "<li>දී ඇති උත්තල කාචය ඈත පිහිටි වස්තුවලට යොමු කොට තිරය මත පැහැදිලි ප්‍රතිබිම්බයක් ලබා ගන්න. කාචයත් තිරයත් අතර දුර මීටර කෝදුවෙන් මැන කාචයේ දළ නාභීය දුර සොයා ගන්න.</li>" +
      "<li>මීටර කෝදුව ආධාරයෙන් මේසය මත රට හුණුවලින් රේඛාවක් අඳින්න. එම රේඛාවේ මැද පෙදෙසේ, එම රේඛාවට ලම්බව ආධාරකය මත නැංවූ කාචය තබන්න.</li>" +
      "<li>කාචයෙන් එක් පසෙක, එම රේඛාව මත කලින් සොයා ගත් නාභීය දුරට වඩා මඳක් දුරින් සිටින සේ ද, අල්පෙනෙත්ත තුඩ කාචයේ ප්‍රකාශ අක්ෂය සමාන උසින් සිටින සේ ද, ආධාරකය මත නැංවූ ප්‍රකාශ අල්පෙනෙත්තක් වස්තුව (O) ලෙස තබන්න. පසුබිම් තිරය වස්තුවට වඩා දුරින් එම පැත්තේම තබන්න.</li>" +
      "<li>අනෙක් පැත්තේ දුරින් ඇස තබා වස්තුවේ යටිකුරු පැහැදිලි ප්‍රතිබිම්බයක් (I) පෙනේ දැයි නිරීක්ෂණය කරන්න. එසේ නොපෙනේ නම් වස්තුව තවත් කාචයෙන් ඈතට ගෙන ගොස් ප්‍රතිබිම්බය ඇසට පෙනෙන සේ සකසා ගන්න (21.1.2 රූපය පරිදි x ≥ විශද දෘෂ්ටියේ අවම දුර විය යුතු ය).</li>" +
      "<li>රේඛාව ඔස්සේම ඇස තබා යටිකුරු ප්‍රතිබිම්බය එම රේඛාව ඔස්සේ සිරස්ව පිහිටා ඇති දැයි තහවුරු කර ගන්න. එසේ නොපෙනේ නම් ආධාරකය සමඟ කාචය සුළු වශයෙන් භ්‍රමණය කිරීමෙන් එම රේඛාවට කාචයේ තලය නිවැරදිව ලම්බ වන සේ සකස් කරන්න.</li>" +
      "<li>දැන් අනෙක් ප්‍රකාශ අල්පෙනෙත්ත (P) 21.1.2 රූපයේ දැක්වෙන පරිදි අක්ෂය මත තබා එහි තුඩ ප්‍රධාන අක්ෂය මත පිහිටන සේ සකසන්න. I ප්‍රතිබිම්බයේ තුඩ, P හි තුඩ සමඟ සම්පාත වන සේ P ඉදිරියට හෝ පිටුපසට සීරුමාරු කරන්න. සම්පාත අවස්ථාවේ අක්ෂයේ දෙපසට ඇස තිරස්ව චලනය කරන විට I හා P හි තුඩු එකිනෙක සාපේක්ෂ චලිතයකින් තොරව එකට චලනය වන සේ පෙනේ.</li>" +
      "<li>දැන් කාචය හා වස්තුව අතර දුර u ද, කාචය හා ප්‍රතිබිම්බය අතර දුර v ද මීටර කෝදුව භාවිතයෙන් මැන ගන්න. වස්තු දුර සුදුසු ලෙස වෙනස් කරමින් u හා v සඳහා තවත් පාඨාංක යුගල පහක් ලබා ගෙන 21.1.1 වගුවේ සටහන් කරන්න (නව කාටීසියානු ලකුණු සම්මුතිය අනුව ලකුණ ද සමඟ).</li></ol>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>u (cm)</th><th>v (cm)</th><th>1/u (cm⁻¹)</th><th>1/v (cm⁻¹)</th></tr><tr><td></td><td></td><td></td><td></td></tr></table>" +
      "<p>1/u ට එදිරිව 1/v ප්‍රස්තාරගත කරන්න. සිද්ධාන්තයට අනුව ප්‍රස්තාරයේ අන්තඃඛණ්ඩය ඇසුරෙන් කාචයේ නාභීය දුර ගණනය කරන්න.</p>" +
      "<h4>නිගමනය</h4><p>ඉහත ගණනයෙන් ලද අගය නාභීය දුර ලෙස නිගමනය කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>කාචයේ නාභීය දුර වඩා නිවැරදිව සොයා ගැනීම සඳහා ඔබට භාවිත කළ හැකි උපක්‍රම හා දෝෂ අවම කර ගැනීමට ගත හැකි ක්‍රියාමාර්ග සාකච්ඡා කරන්න.</p>" +
      "<h4>සටහන</h4><ul><li>O වස්තුව කාචයේ නාභි ලක්ෂ්‍යයට ආසන්නව තැබුව හොත් ඇති වන ප්‍රතිබිම්බය කාචයට ඉතා ඈතින් පිහිටන හෙයින් ඇසට එය නොපෙනිය හැකි ය (ප්‍රතිබිම්බය හොඳින් පෙනීමට එය ඇසට ඉදිරියෙන් විශද දෘෂ්ටියේ අවම දුරින් වත් තිබිය යුතු ය). එම නිසා වස්තු දුර සුදුසු ලෙස සැකසීමට වග බලා ගත යුතු ය.</li>" +
      "<li>ප්‍රස්තාරය ඇඳිය යුත්තේ u සමඟ නොව 1/u සමඟ හෙයින් ප්‍රස්තාරයේ ලක්ෂ්‍යවල හොඳ විසිරුමක් සඳහා 1/u හි අගයන් දළ වශයෙන් සමාන අන්තරවලින් සිටින සේ u අගයන් තෝරා ගත යුතු ය. උදා: u = 25 (1/u = 0.04), 28 (0.0357), 32 (0.0312), 40 (0.025), 50 (0.02), 65 (0.0154).</li>" +
      "<li>උත්තල කාචයක තාත්වික ප්‍රතිබිම්බ ඒවායේ වස්තු සමඟ හුවමාරු කළ හැකි හෙයින් (ප්‍රතිබද්ධ ලක්ෂ්‍ය) u හා v සඳහා පාඨාංක යුගල හුවමාරු කොට පාඨාංක ලෙස භාවිත කළ හැකි ය.</li></ul>";
  }
  function guide212() {
    return SRC + "21.2</div><h3>අවතල කාචයක ප්‍රතිබිම්බවල පිහිටුම් සම්පාත ක්‍රමයෙන් ලබා ගැනීම සහ එමඟින් කාචයේ නාභීය දුර සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>ආධාරකයක නැංවූ අවතල කාචයක්, ප්‍රකාශ අල්පෙනෙත්ති දෙකක්, තල දර්පණ තීරුවක්, මීටර කෝදුවක් සහ පසුබිම් තිරයක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>අවතල කාචයක් සඳහා වස්තු දුර u ද, ප්‍රතිබිම්බ දුර v ද, කාචයේ නාභීය දුර f ද නම්, පොදු කාච සූත්‍රයට අනුව,</p>" +
      '<div class="eq">1/v − 1/u = 1/f &nbsp;&nbsp; ⇒ &nbsp;&nbsp; 1/v = 1/u + 1/f</div>' +
      "<p>ලකුණු සම්මුතිය (නව කාටීසියානු) යොදා 1/u ට එදිරිව 1/v ප්‍රස්තාරගත කළ විට ලැබෙන ප්‍රස්තාරයේ අන්තඃඛණ්ඩය c = 1/f වේ. මේ අනුව කාචයේ නාභීය දුර ගණනය කළ හැකි ය.</p>" +
      "<h4>ක්‍රමය</h4><ol>" +
      "<li>මීටර කෝදුව ආධාරයෙන් මේසය මත රට හුණුවලින් රේඛාවක් අඳින්න. එම රේඛාවේ මැද පෙදෙසේ, එම රේඛාවට කාචයේ තලය ලම්බව සිටින සේ ආධාරකය මත නැංවූ කාචය තබන්න.</li>" +
      "<li>කාචයේ එක් පසෙක, වස්තුව (O) ලෙස ආධාරකයක නැංවූ අල්පෙනෙත්තක්, එහි තුඩ කාචයේ ප්‍රධාන අක්ෂය සමඟ ස්පර්ශව සිටින සේ අක්ෂයට ඉහළින් 21.2.1 රූපයේ දැක්වෙන පරිදි තබන්න. පසුබිම් තිරය වස්තුවට වඩා දුරින් එම පැත්තේම තබන්න.</li>" +
      "<li>දැන් වස්තුව ඇති පැත්තට විරුද්ධ පැත්තේ ඈතින් මේසය මත ඇඳි රේඛාව ඔස්සේ ඇස තබා, උඩුකුරු කුඩා ප්‍රතිබිම්බය හා වස්තුව කාචයේ මැද ඒක රේඛීය වන සේ පෙනේ දැයි බලන්න. එසේ නොවේ නම් ආධාරකය සමඟ කාචය සුළු වශයෙන් භ්‍රමණය කොට (කාචයේ තලය ප්‍රධාන අක්ෂයට ලම්බක වන සේ) ප්‍රතිබිම්බය කාචයේ ප්‍රකාශ අක්ෂය මත ලබා ගන්න.</li>" +
      "<li>දැන් රූපසටහනේ දැක්වෙන ලෙස වස්තුව ඇති පැත්තට විරුද්ධ පැත්තේ, කාචයේ ප්‍රධාන අක්ෂයට පහළින් කාචයෙන් අර්ධයක් වැසෙන ලෙස, මේසය මත ඇඳ ඇති රේඛාවට ලම්බව ආධාරකය මඟින් (M) දර්පණ තීරුව තබන්න.</li>" +
      "<li>ඉන් පසු කාචයේ ප්‍රධාන අක්ෂයට තුඩ ස්පර්ශ වන ලෙස මේසය මත ඇඳි රේඛාව මත P දෙවන ප්‍රකාශ අල්පෙනෙත්ත ආධාරකයක් භාවිතයෙන් පිහිටුවන්න. රූපයේ දැක්වෙන ලෙස ඇස තබා කාචය තුළ පෙනෙන I කුඩා උඩුකුරු ප්‍රතිබිම්බයේ තුඩත්, M දර්පණය තුළින් පෙනෙන I′ ප්‍රතිබිම්බයේ තුඩත් සම්පාත වන සේ දර්පණය හා P අල්පෙනෙත්ත අතර දුර වෙනස් කරන්න.</li>" +
      "<li>වස්තු දුර u ද, කාචය හා දර්පණය අතර දුර y ද, දර්පණය හා P අල්පෙනෙත්ත අතර දුර x ද මනින්න. u අභිමත ලෙස වෙනස් කරමින් y හි අගය නියතව තබා තවත් අවස්ථා පහක් සඳහා ප්‍රතිබිම්බය හා සම්පාත වන දුර x මැන ප්‍රතිඵල පහත දැක්වෙන ආකාරයේ වගුවක සටහන් කර ගන්න.</li></ol>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>u (cm)</th><th>1/u (cm⁻¹)</th><th>x (cm)</th><th>v = x − y (cm)</th><th>1/v (cm⁻¹)</th></tr><tr><td></td><td></td><td></td><td></td><td></td></tr></table>" +
      "<p>1/u ට එදිරිව 1/v ප්‍රස්තාරගත කරන්න. සිද්ධාන්තය භාවිතයෙන් ප්‍රස්තාරයේ අන්තඃඛණ්ඩය ඇසුරෙන් කාචයේ නාභීය දුර ගණනය කරන්න. (ප්‍රස්තාරයේ අනුක්‍රමණය (m) සොයා, ප්‍රස්තාරය මත සුදුසු ලක්ෂ්‍යයක x, y ඛණ්ඩාංක ලබා ගෙන, y = mx + c ට ආදේශ කර c ගණනය කරන්න.)</p>" +
      "<h4>නිගමනය</h4><p>ඉහත ගණනය කිරීම්වලින් ලැබෙන අගය කාචයේ නාභීය දුර ලෙස නිගමනය කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>දෝෂ අවම කර, කාචයේ නාභීය දුර වඩාත් නිවැරදිව සෙවීම සඳහා ගත යුතු ක්‍රියාමාර්ග සාකච්ඡා කරන්න.</p>" +
      "<h4>සටහන</h4><p>පරීක්ෂණ අංක 21.1 හි සටහන කියවන්න. u අගයන් තෝරා ගැනීමට එම යෝජනා භාවිත කළ හැකි ය. තාත්වික වස්තුවල සියලු පිහිටුම් සඳහා ප්‍රතිබිම්බ ප්‍රකාශ කේන්ද්‍රය හා නාභිය අතර ලැබෙන හෙයින් u අගයන් පුළුල්ව විසිරෙන සේ තෝරා ගන්න.</p>";
  }
})();
