/* Lumen Practicals · Physics · Experiment 18 (NIE A/L Physics Practical Handbook)
   Refractive index of the material of a prism by the critical angle method.

   Optics are traced exactly in the plane of the paper (units: cm). The pin O touches face AB, so its light
   enters the glass in every direction inside the refraction cone. A ray reflects at face AC (totally when its
   angle of incidence is at least the critical angle c, only partly below it, with Fresnel reflectance) and
   leaves through face BC to the eye. Moving the eye from C towards B, the image of O dims sharply where the
   angle at AC falls below c: "the image just begins to disappear". The construction then gives OŜR = 2c. */
(function () {
  "use strict";
  const PX = window.PX;
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;

  /* ---------- prisms (unknown to the student until measured) ---------- */
  const PRISMS = [
    { key: "A", n: 1.517, type: "කිරීට වීදුරු (crown glass)", tint: 0xe4f4ff },
    { key: "B", n: 1.620, type: "ෆ්ලින්ට් වීදුරු (flint glass)", tint: 0xfdf6e3 },
    { key: "C", n: 1.490, type: "ඇක්‍රිලික් / පර්ස්පෙක්ස් (acrylic)", tint: 0xeef9f1 }
  ];

  /* ---------- 2D geometry on the paper: points are {x, z} (cm), z towards the student ---------- */
  const L = 6, PH = 2.6, PIN_H = 4.3, CZ = -3.2;                 // prism side, prism height, pin height, prism centre z
  const Rc = L / Math.sqrt(3);
  const P = (x, z) => ({ x, z });
  const add = (a, b) => P(a.x + b.x, a.z + b.z), sub = (a, b) => P(a.x - b.x, a.z - b.z), mul = (a, k) => P(a.x * k, a.z * k);
  const dot = (a, b) => a.x * b.x + a.z * b.z, len = a => Math.hypot(a.x, a.z), unit = a => mul(a, 1 / len(a));
  const rot = (v, t) => P(v.x * Math.cos(t) - v.z * Math.sin(t), v.x * Math.sin(t) + v.z * Math.cos(t));
  const A = P(0, CZ - Rc), B = P(-L / 2, CZ + Rc / 2), C = P(L / 2, CZ + Rc / 2), G = P(0, CZ);
  const outN = (a, b) => { const e = unit(sub(b, a)); let n = P(e.z, -e.x); if (dot(n, sub(G, a)) > 0) n = mul(n, -1); return n; };
  const nAB = outN(A, B), nAC = outN(A, C), nBC = outN(B, C);
  /** Ray p + t d against segment a-b: {t, u} or null. */
  function hit(p, d, a, b) {
    const e = sub(b, a), den = d.x * (-e.z) + d.z * e.x;
    if (Math.abs(den) < 1e-12) return null;
    const w = sub(a, p), t = (w.x * (-e.z) + w.z * e.x) / den, u = (d.x * w.z - d.z * w.x) / den;
    return { t, u };
  }
  function lineX(p1, p2, p3, p4) {             // intersection of two infinite lines
    const d1 = sub(p2, p1), d2 = sub(p4, p3), den = d1.x * d2.z - d1.z * d2.x;
    if (Math.abs(den) < 1e-12) return null;
    const t = ((p3.x - p1.x) * d2.z - (p3.z - p1.z) * d2.x) / den;
    return add(p1, mul(d1, t));
  }
  /** Fresnel reflectance (unpolarised) from medium n1 into n2 at incidence i. */
  function fresnelR(n1, n2, i) {
    const s = n1 / n2 * Math.sin(i);
    if (s >= 1) return 1;
    const ci = Math.cos(i), ct = Math.sqrt(1 - s * s);
    const rs = (n1 * ci - n2 * ct) / (n1 * ci + n2 * ct), rp = (n1 * ct - n2 * ci) / (n1 * ct + n2 * ci);
    return (rs * rs + rp * rp) / 2;
  }
  const pointOnAB = s => add(A, mul(sub(B, A), s));
  const pinO = s => add(pointOnAB(s), mul(nAB, 0.045));          // touching the face

  /** Every ray from O that reflects at AC and leaves through BC, ordered from end C towards end B. */
  function traceAll(s, n) {
    const O = pointOnAB(s), c = Math.asin(1 / n), out = [];
    const inward = mul(nAB, -1);
    for (let k = -2000; k <= 2000; k++) {
      const phi = k / 2000 * (c - 1e-4);
      const d = rot(inward, phi);
      const h1 = hit(O, d, A, C); if (!h1 || h1.t <= 1e-6 || h1.u <= 0.002 || h1.u >= 0.998) continue;
      const S = add(O, mul(d, h1.t)), th = Math.acos(Math.min(1, dot(d, nAC)));
      const d2 = sub(d, mul(nAC, 2 * dot(d, nAC)));
      const h2 = hit(S, d2, B, C); if (!h2 || h2.t <= 1e-6 || h2.u <= 0.002 || h2.u >= 0.998) continue;
      const R = add(S, mul(d2, h2.t));
      const ci = dot(d2, nBC), i3 = Math.acos(Math.min(1, ci));
      const st = n * Math.sin(i3); if (st >= 0.999) continue;
      // Snell at BC (vector form)
      const tang = unit(sub(d2, mul(nBC, ci)));
      const dOut = add(mul(nBC, Math.sqrt(1 - st * st)), mul(tang, st));
      const i1 = Math.asin(Math.min(1, n * Math.sin(Math.abs(phi))));        // angle of incidence in air at AB
      const T1 = 1 - fresnelR(1, n, i1), Rf = fresnelR(n, 1, th), T3 = 1 - fresnelR(n, 1, i3);
      out.push({ phi, th, S, R, dOut, uR: h2.u, b: T1 * Rf * T3, Rf });
    }
    // u along BC runs from B (0) to C (1): "from C towards B" means decreasing u
    out.sort((a, b) => b.uR - a.uR);
    return out;
  }

  /* ============================================================ */
  PX.register({
    id: "prism",
    guide,
    afterGuide(el) { const f = el.querySelector("#pxFig18"); if (f) f.innerHTML = figure(); },
    build
  });

  function build(ctx) {
    const T = ctx.THREE, st = ctx.stage, kit = PX.kit(T), ui = PX.ui;
    const scene = st.scene;
    const V = (p, y) => new T.Vector3(p.x, y || 0, p.z);

    /* ---------- the bench ---------- */
    const bench = new T.Mesh(new T.PlaneGeometry(220, 160), new T.MeshStandardMaterial({ color: 0x6b4f3a, roughness: .85 }));
    bench.rotation.x = -Math.PI / 2; bench.position.y = -1.6; scene.add(bench);
    const woodTex = kit.canvasTex(512, 384, (g, w, h) => {
      g.fillStyle = "#d9b98f"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) { g.strokeStyle = "rgba(120,80,40," + (0.04 + Math.random() * .06) + ")"; g.lineWidth = 1 + Math.random() * 3; g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 8 * Math.random(), w * .7, y - 8 * Math.random(), w, y + 4); g.stroke(); }
    });
    const board = new T.Mesh(new T.BoxGeometry(38, 1.5, 28), [
      new T.MeshStandardMaterial({ color: 0xc9a675, roughness: .7 }), new T.MeshStandardMaterial({ color: 0xc9a675, roughness: .7 }),
      new T.MeshStandardMaterial({ map: woodTex, roughness: .65 }), new T.MeshStandardMaterial({ color: 0xb8925f }),
      new T.MeshStandardMaterial({ color: 0xc9a675, roughness: .7 }), new T.MeshStandardMaterial({ color: 0xc9a675, roughness: .7 })
    ]);
    board.position.y = -0.76; scene.add(board);
    const paperTex = kit.canvasTex(1024, 724, (g, w, h) => {
      g.fillStyle = "#fbfbf8"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { g.fillStyle = "rgba(0,0,0," + Math.random() * .025 + ")"; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    });
    const paper = new T.Mesh(new T.PlaneGeometry(29.7, 21), new T.MeshStandardMaterial({ map: paperTex, roughness: .95 }));
    paper.rotation.x = -Math.PI / 2; paper.position.set(0, 0.005, 0); scene.add(paper);
    // drawing pins at the corners
    const tackMat = new T.MeshStandardMaterial({ color: 0xd43f3f, roughness: .35, metalness: .1 });
    [[-14, -9.7], [14, -9.7], [-14, 9.7], [14, 9.7]].forEach(([x, z]) => {
      const t = new T.Mesh(new T.CylinderGeometry(0.42, 0.48, 0.18, 20), tackMat); t.position.set(x, 0.1, z); scene.add(t);
    });
    // protractor and ruler resting beside the paper (decoration that becomes useful at the end)
    const ruler = new T.Mesh(new T.BoxGeometry(26, 0.12, 3), new T.MeshStandardMaterial({
      map: kit.canvasTex(1024, 104, (g, w, h) => {
        g.fillStyle = "#f3f1e6"; g.fillRect(0, 0, w, h); g.fillStyle = "#222";
        for (let i = 0; i <= 300; i++) { const x = 12 + i * (w - 24) / 300, l = i % 10 === 0 ? 34 : i % 5 === 0 ? 24 : 14; g.fillRect(x, 0, 1.4, l); if (i % 10 === 0) { g.font = "bold 18px sans-serif"; g.fillText(String(i / 10), x - 5, 58); } }
      }), roughness: .5, transparent: true, opacity: .96
    }));
    ruler.position.set(-17.2, 0.07, 0); ruler.rotation.y = Math.PI / 2; scene.add(ruler);

    /* ---------- prism ---------- */
    let prismIdx = 0;
    const shape = new T.Shape([new T.Vector2(A.x, -A.z), new T.Vector2(B.x, -B.z), new T.Vector2(C.x, -C.z)]);
    const pgeo = new T.ExtrudeGeometry(shape, { depth: PH, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 });
    pgeo.rotateX(-Math.PI / 2);
    const glass = new T.MeshPhysicalMaterial({ color: PRISMS[0].tint, transparent: true, opacity: .26, roughness: .03, metalness: 0, ior: 1.5, envMapIntensity: 1.6, clearcoat: 1, clearcoatRoughness: .05, depthWrite: false, side: T.DoubleSide });
    const prism = new T.Group();
    const pmesh = new T.Mesh(pgeo, glass); pmesh.renderOrder = 5; prism.add(pmesh);
    const edges = new T.LineSegments(new T.EdgesGeometry(pgeo, 30), new T.LineBasicMaterial({ color: 0x6aa3c4, transparent: true, opacity: .85 }));
    edges.renderOrder = 6; prism.add(edges);
    const pShadow = kit.shadow(L * 1.7, L * 1.7, .22); pShadow.position.set(G.x, 0.01, G.z); prism.add(pShadow);
    scene.add(prism);

    /* ---------- pins ---------- */
    const shaftGeo = new T.CylinderGeometry(0.032, 0.032, PIN_H, 10); shaftGeo.translate(0, PIN_H / 2, 0);
    const headGeo = new T.SphereGeometry(0.19, 20, 14);
    const metal = new T.MeshStandardMaterial({ color: 0xc8ccd4, metalness: .95, roughness: .25 });
    function makePin(color) {
      const g = new T.Group();
      const shaft = new T.Mesh(shaftGeo, metal.clone());
      const head = new T.Mesh(headGeo, new T.MeshStandardMaterial({ color, roughness: .25, metalness: .05 }));
      head.position.y = PIN_H;
      g.add(shaft, head);
      g.userData = { shaft, head };
      return g;
    }
    const pinOb = makePin(0xe11d48), pinP = makePin(0x2563eb), pinQ = makePin(0x16a34a), ghost = makePin(0xe11d48);
    [pinOb, pinP, pinQ, ghost].forEach(p => { p.visible = false; scene.add(p); });
    ghost.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.depthWrite = false; } });
    ghost.renderOrder = 4;
    ghost.userData.shaft.scale.set(2.2, 1, 2.2); ghost.userData.shaft.material.color.setHex(0x475569); ghost.userData.shaft.material.metalness = .4;
    const clipBelow = [new T.Plane(new T.Vector3(0, -1, 0), PH)];   // keep y <= PH (seen through the glass)
    const clipAbove = [new T.Plane(new T.Vector3(0, 1, 0), -PH)];   // keep y >= PH (seen over the prism)
    ghost.traverse(o => { if (o.material) o.material.clippingPlanes = clipBelow; });
    function setClip(pin, planes) { pin.traverse(o => { if (o.material) { o.material.clippingPlanes = planes; o.material.needsUpdate = true; } }); }

    /* ---------- eye marker and ray path ---------- */
    const eye = new T.Group();
    const ball = new T.Mesh(new T.SphereGeometry(0.55, 24, 18), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .3 }));
    const iris = new T.Mesh(new T.CircleGeometry(0.28, 24), new T.MeshStandardMaterial({ color: 0x2d6cdf, roughness: .4 }));
    const pupil = new T.Mesh(new T.CircleGeometry(0.13, 20), new T.MeshBasicMaterial({ color: 0x0b0f19 }));
    iris.position.z = 0.54; pupil.position.z = 0.545; eye.add(ball, iris, pupil); eye.visible = false; scene.add(eye);
    let rayGroup = null;
    function drawRays(r) {
      if (rayGroup) { kit.dispose(rayGroup); rayGroup = null; }
      if (!r || !showRays) { st.invalidate(); return; }
      rayGroup = new T.Group();
      const h = 1.3, O = pinO(oS);
      const pts = [V(O, h), V(r.S, h), V(r.R, h), V(add(r.R, mul(r.dOut, 13)), h)];
      const mat = new T.LineBasicMaterial({ color: 0xff3b5c, transparent: true, opacity: .95, depthTest: false });
      const geo = new T.BufferGeometry().setFromPoints(pts);
      const line = new T.Line(geo, mat); line.renderOrder = 9; rayGroup.add(line);
      // the normal at S, dashed
      const nm = new T.LineDashedMaterial({ color: 0x334155, dashSize: .25, gapSize: .18, transparent: true, opacity: .8, depthTest: false });
      const ng = new T.BufferGeometry().setFromPoints([V(add(r.S, mul(nAC, 1.6)), h), V(add(r.S, mul(nAC, -2.2)), h)]);
      const nl = new T.Line(ng, nm); nl.computeLineDistances(); nl.renderOrder = 9; rayGroup.add(nl);
      scene.add(rayGroup); st.invalidate();
    }

    /* ---------- labels ---------- */
    const lbl = {};
    function vLabel(k, p, off) { const q = add(p, mul(unit(sub(p, G)), off || 0.75)); lbl[k] = st.label(k, V(q, 0.05), "pt"); return lbl[k]; }

    /* ---------- state ---------- */
    let step = 1, oS = 0.36, rays = [], ri = 0, showRays = true, viewMode = "3d", cstep = 0;
    let marks = null, construct = null, pq = null, chosen = null;
    st.panCenter = new T.Vector3(0, 0, 0);
    const o = st.orbit; o.target.set(0, 0, -1.5); const D3 = st.camera.aspect < 0.9 ? 31 : 40;
    o.theta = 0.0; o.phi = 0.82; o.dist = D3; o.minDist = 8; o.maxDist = 70; o.panLimit = 14; o.apply();

    ctx.views([["3d", "3D"], ["top", "ඉහළින්"], ["eye", "ඇසින්", true]], "3d", setMode);
    function setMode(m) {
      if (m === viewMode) return;
      const was = viewMode; viewMode = m; ctx.setViewBtn(m);
      if (step === 3) render();                                   // the "look with your eye" button follows the view
      if (was === "eye") leaveEye();
      if (m === "eye") return enterEye();
      o.enabled = true; o.minPhi = m === "top" ? 0.001 : 0.12;
      st.fly(m === "top" ? { theta: 0, phi: 0.001, dist: 30, target: new T.Vector3(0, 0, -0.5) } : { theta: 0.0, phi: 0.82, dist: D3, target: new T.Vector3(0, 0, -1.5) });
    }

    /* ---------- eye view: the camera is the student's eye, low over the paper ---------- */
    const EYE_D = 14, EYE_H = 1.5;
    function eyePose(r) {
      const E = add(r.R, mul(r.dOut, EYE_D));
      return { pos: V(E, EYE_H), look: V(r.R, 1.15) };
    }
    function enterEye() {
      o.enabled = false;
      const z0 = st.zoom || 1;
      st.tween(900, k => { st.zoom = z0 + (0.52 - z0) * k; st.setZoom(st.zoom); });
      setClip(pinOb, clipAbove);
      eye.visible = false; drawRays(null);
      const r = rays[ri]; if (!r) return;
      const to = eyePose(r), fromP = st.camera.position.clone(), fromL = o.target.clone();
      const look = new T.Vector3();
      st.tween(900, k => {
        st.camera.position.lerpVectors(fromP, to.pos, k);
        look.lerpVectors(fromL, to.look, k);
        st.camera.lookAt(look);
      }).then(() => { updateEye(); ctx.hint("ඇස C සිට B දෙසට ගෙන යන්න. ප්‍රතිබිම්බය අඳුරු වීමට පටන් ගන්නා තැන සොයන්න.", 4200); });
      updateGhost();
    }
    function leaveEye() {
      setClip(pinOb, null);
      st.setZoom(1);
      ghost.visible = false;
      const tgt = o.target.clone();
      o.apply(); o.target.copy(tgt);
      if (step >= 3 && step <= 4) { eye.visible = true; drawRays(rays[ri]); }
      st.invalidate();
    }
    function updateEye() {
      const r = rays[ri]; if (!r) return;
      if (viewMode === "eye") { const p = eyePose(r); st.camera.position.copy(p.pos); st.camera.lookAt(p.look); }
      else {
        const E = add(r.R, mul(r.dOut, EYE_D * .55));
        eye.position.copy(V(E, EYE_H)); eye.lookAt(V(r.R, EYE_H)); eye.visible = step >= 3 && step <= 4;
        drawRays(r);
      }
      updateGhost();
      st.invalidate();
    }
    /** The image of O seen by reflection in AC: brightness from the Fresnel optics, placed along the line of sight. */
    function updateGhost() {
      const r = rays[ri];
      if (!r || viewMode !== "eye") { ghost.visible = false; return; }
      const I = mirrorInAC(pinO(oS));
      const along = len(sub(I, r.R));
      const p = sub(r.R, mul(r.dOut, along));
      ghost.position.copy(V(p, 0));
      const op = Math.pow(Math.min(1, Math.max(0, (r.b - 0.035) / 0.62)), 0.85);
      ghost.visible = op > 0.004;
      ghost.traverse(m => { if (m.material) { m.material.opacity = op; } });
      // a faint cool tint where the reflection is only partial
      ghost.userData.head.material.color.setHex(r.Rf >= 1 ? 0xe11d48 : 0xc25a7a);
    }
    const mirrorInAC = p => { const d = dot(sub(p, A), nAC); return sub(p, mul(nAC, 2 * d)); };

    /* ---------- pointer: place / drag O on face AB ---------- */
    function sFromPoint(pt) { const ab = sub(B, A); return dot(sub(P(pt.x, pt.z), A), ab) / dot(ab, ab); }
    const S_MIN = 0.2, S_MAX = 0.52;
    st.onTap = ndc => {
      if (step !== 2) return;
      const pt = st.onPlane(ndc, PH * .5); if (!pt) return;
      const q = P(pt.x, pt.z), s = sFromPoint(q), foot = pointOnAB(Math.min(1, Math.max(0, s)));
      if (len(sub(q, foot)) > 2.2) { ctx.hint("O අල්පෙනෙත්ත AB මුහුණත අසල තට්ටු කරන්න"); return; }
      placeO(s, true);
    };
    st.onGrab = ndc => {
      if (step !== 2 || !pinOb.visible) return null;
      const pt = st.onPlane(ndc, PH * .5); if (!pt) return null;
      if (len(sub(P(pt.x, pt.z), pinO(oS))) > 1.1) return null;
      return { move(n) { const p2 = st.onPlane(n, PH * .5); if (p2) placeO(sFromPoint(P(p2.x, p2.z)), false); }, up() {} };
    };
    function placeO(s, drop) {
      const clamped = Math.min(S_MAX, Math.max(S_MIN, s));
      if (s < S_MIN - .05 || s > S_MAX + .05) ctx.hint("මෙම පරීක්ෂණයට O අල්පෙනෙත්ත A කෙළවරට වඩා ආසන්නව තබන්න");
      oS = clamped;
      const O = pinO(oS);
      pinOb.visible = true;
      if (drop) {
        const y0 = 3;
        st.tween(420, k => { pinOb.position.set(O.x, y0 * (1 - k), O.z); }, k => 1 - Math.pow(1 - k, 3));
      } else pinOb.position.set(O.x, 0, O.z);
      if (lbl.O) lbl.O.set(V(add(O, mul(nAB, 0.7)), PIN_H + .5)); else lbl.O = st.label("O", V(add(O, mul(nAB, 0.7)), PIN_H + .5), "tag");
      lbl.O.visible(true);
      rays = traceAll(oS, PRISMS[prismIdx].n); ri = 0;
      ctx.enableView("eye", true);
      render();
      st.invalidate();
    }

    /* ---------- outline & steps ---------- */
    let outline = null;
    function drawOutline() {
      if (outline) { kit.dispose(outline); outline = null; }
      outline = new T.Group();
      [[A, B], [B, C], [C, A]].forEach(([a, b]) => outline.add(kit.ink(V(a), V(b), { w: .05 })));
      outline.children.forEach(g => g.userData.progress(0));
      scene.add(outline);
      const segs = outline.children;
      return st.tween(1300, k => { segs.forEach((g, i) => g.userData.progress(Math.min(1, Math.max(0, k * 3 - i)))); });
    }

    function clearConstruction() {
      [marks, construct, pq].forEach(g => g && kit.dispose(g));
      marks = construct = pq = null;
      ["X", "I", "R", "S", "P", "Q", "∠"].forEach(k => { if (lbl[k]) { lbl[k].remove(); delete lbl[k]; } });
      if (protractor) protractor.visible = false;
    }

    async function reset(full) {
      clearConstruction();
      pinOb.visible = pinP.visible = pinQ.visible = ghost.visible = eye.visible = false;
      drawRays(null);
      if (lbl.O) lbl.O.visible(false);
      prism.visible = true; prism.position.y = 0; glass.opacity = .26; edges.material.opacity = .85;
      ctx.enableView("eye", false);
      if (viewMode !== "3d") setMode("3d");
      if (full) { if (outline) { kit.dispose(outline); outline = null; } ["A", "B", "C"].forEach(k => { if (lbl[k]) { lbl[k].remove(); delete lbl[k]; } }); }
      chosen = null; cstep = 0;
    }

    function setPrism(i) {
      prismIdx = i; glass.color.setHex(PRISMS[i].tint);
      st.invalidate();
    }

    async function markEdges() {
      await drawOutline();
      vLabel("A", A); vLabel("B", B); vLabel("C", C);
      step = 2; render();
      ctx.hint("O අල්පෙනෙත්ත AB මුහුණත අසල තට්ටු කර සිටුවන්න", 4000);
    }

    function startSighting() {
      if (!rays.length) return;
      step = 3; ri = 0;
      ctx.enableView("eye", true);
      render();
      setMode("eye");
    }

    function placePQ() {
      const r = rays[ri]; if (!r) return;
      chosen = r;
      // as far apart as possible inside the paper
      let far = 2.6;
      while (far < 14) { const q = add(r.R, mul(r.dOut, far + .2)); if (Math.abs(q.x) > 13.8 || q.z > 9.6) break; far += .2; }
      const pP = add(r.R, mul(r.dOut, 2.4)), pQ = add(r.R, mul(r.dOut, far));
      pq = { P: pP, Q: pQ };
      [[pinP, pP], [pinQ, pQ]].forEach(([pin, at], i) => {
        pin.visible = true; pin.position.set(at.x, 3, at.z);
        setTimeout(() => st.tween(420, k => pin.position.set(at.x, 3 * (1 - k), at.z), k => 1 - Math.pow(1 - k, 3)), i * 260);
      });
      lbl.P = st.label("P", V(add(pP, P(0.55, 0)), PIN_H + .5), "tag");
      lbl.Q = st.label("Q", V(add(pQ, P(0.55, 0)), PIN_H + .5), "tag");
      pq.group = null;
      step = 4; render();
      setMode("3d");
      setTimeout(() => { eye.visible = true; updateEye(); }, 950);
    }

    async function removeAll() {
      step = 5; render();
      eye.visible = false; drawRays(null); ghost.visible = false;
      ctx.enableView("eye", false);
      // pencil marks where the pins stood
      marks = new T.Group();
      const ring = (p, col) => { const m = new T.Mesh(new T.RingGeometry(0.1, 0.16, 20), new T.MeshBasicMaterial({ color: col, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.copy(V(p, 0.02)); marks.add(m); };
      ring(pinO(oS), 0x2b2f38); ring(pq.P, 0x2b2f38); ring(pq.Q, 0x2b2f38);
      scene.add(marks);
      const pins = [pinOb, pinP, pinQ];
      await st.tween(900, k => {
        prism.position.y = k * 6; glass.opacity = .26 * (1 - k); edges.material.opacity = .85 * (1 - k);
        pins.forEach(p => { p.position.y = k * 7; p.traverse(m => { if (m.material) { m.material.transparent = true; m.material.opacity = 1 - k; } }); });
      });
      prism.visible = false; pins.forEach(p => { p.visible = false; p.traverse(m => { if (m.material) { m.material.opacity = 1; m.material.transparent = false; } }); });
      lbl.O.set(V(add(pinO(oS), mul(nAB, 0.6)), 0.05)); lbl.O.el.className = "px-lbl pt";
      lbl.P.set(V(add(pq.P, P(0.5, 0)), 0.05)); lbl.P.el.className = "px-lbl pt";
      lbl.Q.set(V(add(pq.Q, P(0.5, 0)), 0.05)); lbl.Q.el.className = "px-lbl pt";
      setMode("top");
      construct = new T.Group(); scene.add(construct);
      cstep = 0; step = 6; render();
    }

    /* ---------- construction, one line at a time ---------- */
    let geo = null;
    function constructionGeometry() {
      const O = pinO(oS), I = mirrorInAC(O), X = add(O, mul(sub(I, O), .5));
      const R = lineX(pq.Q, pq.P, B, C), S = lineX(R, I, A, C);
      return { O, I, X, R, S, P: pq.P, Q: pq.Q };
    }
    async function drawLine(a, b, opt) {
      const g = kit.ink(V(a), V(b), opt); g.userData.progress(0); construct.add(g);
      await st.tween(opt && opt.ms || 700, k => g.userData.progress(k));
      return g;
    }
    async function nextLine() {
      geo = geo || constructionGeometry();
      const g = geo, btn = ctx.pane.querySelector("#pxNext"); if (btn) btn.disabled = true;
      if (cstep === 0) {
        await drawLine(g.O, g.I, { w: .035, dash: .28, gap: .18 });
        lbl.X = st.label("X", V(add(g.X, mul(unit(sub(g.X, G)), .55)), .05), "pt");
        lbl.I = st.label("I", V(add(g.I, mul(nAC, .55)), .05), "pt");
        const tick = (p) => { const t = new T.Mesh(new T.CircleGeometry(.09, 14), new T.MeshBasicMaterial({ color: 0x2b2f38 })); t.rotation.x = -Math.PI / 2; t.position.copy(V(p, .021)); construct.add(t); };
        tick(g.X); tick(g.I);
      } else if (cstep === 1) {
        await drawLine(g.Q, g.R, { w: .04, ms: 900 });
        lbl.R = st.label("R", V(add(g.R, P(.1, .55)), .05), "pt");
      } else if (cstep === 2) {
        await drawLine(g.R, g.S, { w: .04 });
        await drawLine(g.S, g.I, { w: .035, dash: .22, gap: .16, ms: 500 });
        lbl.S = st.label("S", V(add(g.S, mul(nAC, .6)), .05), "pt");
      } else if (cstep === 3) {
        await drawLine(g.O, g.S, { w: .04 });
      }
      cstep++;
      if (cstep >= 4) { step = 7; await showProtractor(); }
      render();
    }

    /* ---------- protractor and the reading ---------- */
    let protractor = null, reading = null;
    const protTex = kit.canvasTex(1024, 540, (g, w, h) => {
      const cx = w / 2, cy = h - 20, r = 480;
      g.clearRect(0, 0, w, h);
      g.fillStyle = "rgba(225,240,255,0.55)"; g.beginPath(); g.moveTo(cx - r, cy); g.arc(cx, cy, r, Math.PI, 0); g.closePath(); g.fill();
      g.strokeStyle = "rgba(20,40,80,.9)"; g.fillStyle = "rgba(20,40,80,.95)"; g.textAlign = "center"; g.textBaseline = "middle";
      // two scales, as on a real protractor: outer from the right, inner from the left
      for (let a = 0; a <= 180; a++) {
        const t = a * D2R, l = a % 10 === 0 ? 46 : a % 5 === 0 ? 32 : 18;
        g.lineWidth = a % 10 === 0 ? 3 : 1.6;
        g.beginPath(); g.moveTo(cx + Math.cos(t) * r, cy - Math.sin(t) * r); g.lineTo(cx + Math.cos(t) * (r - l), cy - Math.sin(t) * (r - l)); g.stroke();
        if (a % 10 === 0) {
          g.font = "bold 25px sans-serif"; g.fillStyle = "rgba(20,40,80,.95)";
          g.fillText(String(a), cx + Math.cos(t) * (r - 70), cy - Math.sin(t) * (r - 70));
          g.font = "bold 19px sans-serif"; g.fillStyle = "rgba(185,28,28,.9)";
          g.fillText(String(180 - a), cx + Math.cos(t) * (r - 104), cy - Math.sin(t) * (r - 104));
        }
      }
      g.lineWidth = 2; g.beginPath(); g.moveTo(cx - r, cy); g.lineTo(cx + r, cy); g.stroke();
      g.beginPath(); g.arc(cx, cy, 10, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy - 40); g.stroke();
    });
    async function showProtractor() {
      const g = geo;
      const rp = 3.4;
      if (!protractor) {
        const geoP = new T.PlaneGeometry(rp * 2 * 1024 / 960, rp * 540 / 480);
        // move the plane so the canvas centre-bottom (the protractor centre) sits at the origin
        geoP.translate(0, (rp * 540 / 480) / 2 - (20 / 540) * (rp * 540 / 480), 0);
        protractor = new T.Mesh(geoP, new T.MeshBasicMaterial({ map: protTex, transparent: true, depthWrite: false, side: T.DoubleSide }));
        protractor.renderOrder = 8;
        scene.add(protractor);
      }
      // base line along SO, the scale opens towards R
      const dirSO = unit(sub(g.O, g.S)), dirSR = unit(sub(g.R, g.S));
      const baseAng = Math.atan2(dirSO.z, dirSO.x);
      const cross = dirSO.x * dirSR.z - dirSO.z * dirSR.x;      // which side R lies (used for the arc)
      // the base line lies along SO and the half circle opens towards R; turn it round if R is on the other side
      const side = dot(dirSR, P(dirSO.z, -dirSO.x)) >= 0;
      protractor.position.copy(V(g.S, 0.03));
      protractor.rotation.set(-Math.PI / 2, 0, 0);
      protractor.rotateZ(-(side ? baseAng : baseAng + Math.PI));
      protractor.visible = true;
      protractor.material.opacity = 0;
      await st.tween(500, k => { protractor.material.opacity = k; });
      // the angle, measured on the paper
      const ang = Math.acos(Math.max(-1, Math.min(1, dot(dirSO, dirSR)))) * R2D;
      const read = Math.round(ang * 2) / 2;                       // a protractor reads to 0.5°
      reading = { ang: read, c: read / 2, n: 1 / Math.sin(read / 2 * D2R) };
      // arc
      const arcPts = [], steps = 40;
      for (let i = 0; i <= steps; i++) { const t = i / steps; const d = unit(add(mul(dirSO, Math.cos(ang * D2R * t) ), mul(P(-dirSO.z, dirSO.x), (cross < 0 ? -1 : 1) * Math.sin(ang * D2R * t)))); arcPts.push(V(add(g.S, mul(d, 1.2)), .04)); }
      const arc = new T.Line(new T.BufferGeometry().setFromPoints(arcPts), new T.LineBasicMaterial({ color: 0xe11d48 }));
      arc.renderOrder = 9; construct.add(arc);
      const mid = unit(add(dirSO, dirSR));
      lbl["∠"] = st.label("OŜR = " + read.toFixed(1) + "°", V(add(g.S, mul(mid, 2.2)), .05), "tag");
      st.fly({ theta: 0, phi: 0.001, dist: 17, target: V(g.S, 0) }, 900);
    }

    /* ---------- the panel ---------- */
    const TOTAL = 7;
    function table() {
      const rows = ctx.results.all();
      const body = rows.map((r, i) => '<tr' + (i === rows.length - 1 && justAdded ? ' class="new"' : "") + "><td>" + (i + 1) + "</td><td>" + r.p + "</td><td>" + r.ang.toFixed(1) + "°</td><td>" + r.c.toFixed(2) + "°</td><td><b>" + r.n.toFixed(3) + "</b></td></tr>").join("");
      const byP = {};
      rows.forEach(r => { (byP[r.p] = byP[r.p] || []).push(r.n); });
      const foot = Object.keys(byP).sort().map(k => { const a = byP[k], m = a.reduce((s, x) => s + x, 0) / a.length; return "<tr><td colspan=\"4\">ප්‍රිස්මය " + k + " · මධ්‍යන්‍යය (" + a.length + ")</td><td>" + m.toFixed(3) + "</td></tr>"; }).join("");
      return '<div class="px-tbl"><h4>පාඨාංක හා ගණනය' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" +
        (rows.length ? '<div class="px-tw"><table><thead><tr><th>#</th><th>ප්‍රිස්මය</th><th>OŜR</th><th>c</th><th>n = 1/sin c</th></tr></thead><tbody>' + body + "</tbody><tfoot>" + foot + "</tfoot></table></div>"
          : '<div class="px-empty">පරීක්ෂණය අවසන් කළ විට ඔබේ පාඨාංක මෙහි සටහන් වේ.</div>') + "</div>";
    }
    let justAdded = false;
    function render() {
      let h = "";
      const pr = PRISMS[prismIdx];
      if (step === 1) {
        h = ui.step(1, TOTAL, "උපකරණ සූදානම් කිරීම",
          "සුදු කඩදාසිය සිත්තම් පුවරුව මත පෝරු කටු මඟින් සවි කර ඇත. පරීක්ෂා කිරීමට ප්‍රිස්මයක් තෝරා, එය කඩදාසිය මත තබා එහි දාර පැන්සලකින් සලකුණු කරන්න.",
          '<div class="px-chips">' + PRISMS.map((p, i) => '<button type="button" class="px-chip" data-pr="' + i + '" aria-pressed="' + (i === prismIdx) + '">ප්‍රිස්මය ' + p.key + "</button>").join("") + "</div>" +
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxGo">දාර සලකුණු කරන්න</button></div>');
      } else if (step === 2) {
        h = ui.step(2, TOTAL, "O අල්පෙනෙත්ත සිටුවීම",
          "ප්‍රිස්මයේ AB මුහුණත සමඟ ස්පර්ශ වන සේ O අල්පෙනෙත්ත සිරස්ව සිටුවන්න. AB මුහුණත අසල තට්ටු කරන්න; ස්ථානය වෙනස් කිරීමට අල්පෙනෙත්ත ඇදගෙන යන්න.",
          '<p class="px-tip">O අල්පෙනෙත්ත AB පෘෂ්ඨය හා ස්පර්ශව නොතිබුණහොත් AB මුහුණතේ දී වර්තනයක් සිදු වන නිසා පරීක්ෂණය දෝෂ සහිත වේ.</p>' +
          '<div class="px-row">' + (pinOb.visible ? "" : '<button type="button" class="px-btn" id="pxAutoO">මා වෙනුවෙන් සිටුවන්න</button>') +
          '<button type="button" class="px-btn pri wide" id="pxGo"' + (pinOb.visible ? "" : " disabled") + ">ප්‍රතිබිම්බය නිරීක්ෂණය කරන්න</button></div>");
      } else if (step === 3) {
        const n = rays.length;
        h = ui.step(3, TOTAL, "ප්‍රතිබිම්බය පෙනී-නොපෙනී යන සීමාව",
          "ප්‍රිස්මයේ BC මුහුණත තුළින් AC මුහුණත දෙස බලා O අල්පෙනෙත්තේ ප්‍රතිබිම්බය නිරීක්ෂණය කරන්න. ඇස BC මුහුණතෙහි C කෙළවර සිට B කෙළවර දෙසට සෙමින් ගෙන යන්න. ප්‍රතිබිම්බය අඳුරු වී නොපෙනී යාමට පටන් ගන්නා මොහොත සොයා ගන්න.",
          '<div class="px-slider"><label><span>C කෙළවර</span><span>ඇසේ පිහිටීම</span><span>B කෙළවර</span></label>' +
          '<input type="range" id="pxEye" min="0" max="' + (n - 1) + '" step="1" value="' + ri + '" aria-label="ඇසේ පිහිටීම"></div>' +
          '<div class="px-fine"><button type="button" class="px-btn sm" data-fine="-1">◀ සියුම්ව</button><button type="button" class="px-btn sm" data-fine="1">සියුම්ව ▶</button></div>' +
          '<p class="px-tip">ප්‍රිස්මයට ඉහළින් පෙනෙන්නේ සැබෑ O අල්පෙනෙත්තේ හිසයි. පහළින්, වීදුරුව තුළින් පෙනෙන්නේ AC මුහුණතෙන් පරාවර්තනය වූ ප්‍රතිබිම්බයයි.</p>' +
          '<div class="px-row">' + (viewMode !== "eye" ? '<button type="button" class="px-btn" id="pxEyeView">ඇසින් බලන්න</button>' : "") + '<button type="button" class="px-btn pri wide" id="pxGo">මෙම සීමාවේ P හා Q සිටුවන්න</button></div>');
      } else if (step === 4) {
        h = ui.step(4, TOTAL, "P හා Q අල්පෙනෙත්ති",
          "ප්‍රතිබිම්බය පෙනී-නොපෙනී යන සීමාවේ දී එය සමඟ ඒක රේඛීයව සිටින සේ P හා Q අල්පෙනෙත්ති, එකිනෙකට හැකි තරම් දුරින් සිරස්ව සිටුවා ඇත. දසුන කරකවා කිරණයේ ගමන් මඟ බලන්න.",
          '<div class="px-row"><button type="button" class="px-chip" id="pxRays" aria-pressed="' + showRays + '">කිරණ පෙන්වන්න</button></div>' +
          '<div class="px-row"><button type="button" class="px-btn" id="pxBack">නැවත බලන්න</button><button type="button" class="px-btn pri wide" id="pxGo">ප්‍රිස්මය හා අල්පෙනෙත්ති ඉවත් කරන්න</button></div>');
      } else if (step === 5) {
        h = ui.step(5, TOTAL, "ප්‍රිස්මය ඉවත් කිරීම", "ප්‍රිස්මය සහ අල්පෙනෙත්ති ඉවත් කරමින්...", "");
      } else if (step === 6) {
        const texts = [
          "O සිට AC ට ලම්බව රේඛාවක් ඇඳ, OX = XI වන සේ එම රේඛාව මත I ප්‍රතිබිම්බයේ පිහිටීම සලකුණු කරන්න.",
          "P හා Q අල්පෙනෙත්තිවල පාද යා කරන රේඛාව දික් කර, එය BC ඡේදනය කරන R ලක්ෂ්‍යය ලබා ගන්න.",
          "R සහ I යා කර, එය AC ඡේදනය වන S ලක්ෂ්‍යය ලබා ගන්න.",
          "OS යා කරන්න."
        ];
        h = ui.step(6, TOTAL, "කඩදාසිය මත නිර්මාණය (" + Math.min(cstep + 1, 4) + " / 4)", texts[Math.min(cstep, 3)],
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxNext">' + (cstep < 3 ? "මෙම රේඛාව අඳින්න" : "OS අඳින්න") + "</button></div>");
      } else if (step === 7 && reading) {
        const added = !!chosen && chosen.added;
        h = ui.step(7, TOTAL, "OŜR මැනීම හා ගණනය",
          "කෝණමානය S මත තබා OŜR කෝණය මනින්න. පරාවර්තනයේ දී පතන කෝණය අවධි කෝණයට සමාන වන නිසා OŜR = 2c වේ.",
          '<div class="px-readout"><div><small>OŜR</small><b>' + reading.ang.toFixed(1) + '°</b></div><div><small>c = OŜR / 2</small><b>' + reading.c.toFixed(2) + '°</b></div><div><small>n = 1 / sin c</small><b>' + reading.n.toFixed(3) + "</b></div></div>" +
          '<div class="px-calc">2c = ' + reading.ang.toFixed(1) + "° &nbsp;⇒&nbsp; c = " + reading.c.toFixed(2) + "°<br><span class=\"m\">ₐn<sub>g</sub> = 1 / sin c = 1 / sin " + reading.c.toFixed(2) + "° = <b>" + reading.n.toFixed(3) + "</b></span>" +
          (added ? '<br><span class="px-good">ප්‍රිස්මය ' + pr.key + " · " + pr.type + " · සැබෑ අගය ≈ " + pr.n.toFixed(3) + " (දෝෂය " + (Math.abs(reading.n - pr.n) / pr.n * 100).toFixed(1) + "%)</span>" : "") + "</div>" +
          '<div class="px-row">' + (added ? '<button type="button" class="px-btn" id="pxAgain">O වෙනත් තැනක තබා නැවත</button><button type="button" class="px-btn pri" id="pxOther">වෙනත් ප්‍රිස්මයක්</button>'
            : '<button type="button" class="px-btn pri wide" id="pxAdd">පාඨාංකය වගුවට එක් කරන්න</button>') + "</div>");
      }
      ctx.pane.innerHTML = h + table();
      justAdded = false;
      wire();
    }
    function wire() {
      const pane = ctx.pane, on = (id, f) => { const b = pane.querySelector(id); if (b) b.onclick = f; };
      pane.querySelectorAll("[data-pr]").forEach(b => b.onclick = () => { setPrism(+b.dataset.pr); render(); });
      on("#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      if (step === 1) on("#pxGo", () => { pane.querySelector("#pxGo").disabled = true; markEdges(); });
      if (step === 2) { on("#pxAutoO", () => placeO(0.36, true)); on("#pxGo", startSighting); }
      if (step === 3) {
        const sl = pane.querySelector("#pxEye");
        sl.oninput = () => { ri = +sl.value; updateEye(); };
        pane.querySelectorAll("[data-fine]").forEach(b => b.onclick = () => { ri = Math.max(0, Math.min(rays.length - 1, ri + (+b.dataset.fine) * 5)); sl.value = ri; updateEye(); });
        on("#pxEyeView", () => { setMode("eye"); render(); });
        on("#pxGo", placePQ);
      }
      if (step === 4) {
        on("#pxRays", () => { showRays = !showRays; drawRays(rays[ri]); render(); });
        on("#pxBack", () => { [pinP, pinQ].forEach(p => p.visible = false); ["P", "Q"].forEach(k => { if (lbl[k]) { lbl[k].remove(); delete lbl[k]; } }); pq = null; step = 3; render(); setMode("eye"); });
        on("#pxGo", removeAll);
      }
      if (step === 6) on("#pxNext", nextLine);
      if (step === 7) {
        on("#pxAdd", () => {
          chosen.added = true; justAdded = true;
          ctx.results.add({ p: PRISMS[prismIdx].key, ang: reading.ang, c: reading.c, n: reading.n, t: Date.now() });
          render();
          const t = ctx.pane.querySelector(".px-tbl"); if (t) t.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
        on("#pxAgain", async () => { geo = null; reading = null; await reset(false); step = 2; render(); ctx.scrollPane(); });
        on("#pxOther", async () => { geo = null; reading = null; await reset(true); setPrism((prismIdx + 1) % PRISMS.length); step = 1; render(); ctx.scrollPane(); });
      }
    }

    // the image direction depends on the theme only through the background; nothing else to watch
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    st.invalidate();
    return { dispose() { st.onTap = st.onGrab = null; } };
  }

  /* ============================================================
     Guide (NIE A/L Physics Practical Handbook, Experiment 18)
     ============================================================ */
  function guide() {
    return '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) භෞතික විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක 18</div>' +
      "<h3>අවධි කෝණ ක්‍රමයෙන් ප්‍රිස්මයක් තනා ඇති ද්‍රව්‍යයෙහි වර්තන අංකය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4>" +
      "<p>සමපාද වීදුරු ප්‍රිස්මයක්, සිත්තම් පුවරුවක්, පෝරු කටු, සුදු කඩදාසියක්, ප්‍රකාශ අල්පෙනෙත්ති කිහිපයක්, කෝදුවක් සහ කෝණමානයක්.</p>" +
      "<h4>සිද්ධාන්තය</h4>" +
      "<p>මාධ්‍ය දෙකක් වෙන් කෙරෙන අතුරු මුහුණතක් සඳහා අවධි කෝණය c නම්, විරල මාධ්‍යයට සාපේක්ෂව ඝනතර මාධ්‍යයේ වර්තන අංකය,</p>" +
      '<div class="eq">ₐn<sub>g</sub> = 1 / sin c</div>' +
      "<p>ඝනතර මාධ්‍යයේ සිට විරල මාධ්‍යය දෙසට ගමන් කරන ආලෝක කිරණයක පතන කෝණය අවධි කෝණයට වඩා වැඩි වූ විට එය පූර්ණ අභ්‍යන්තර පරාවර්තනයට ලක් වේ. පතන කෝණය අවධි කෝණයට වඩා අඩු වූ විට ආලෝකයෙන් වැඩි කොටසක් වර්තනය වී පිට වන අතර පරාවර්තනය වන්නේ සුළු කොටසක් පමණි. එබැවින් AC මුහුණතෙන් පරාවර්තනය වී සෑදෙන O හි ප්‍රතිබිම්බය, පතන කෝණය c ට අඩු වන සීමාවේ දී හදිසියේ අඳුරු වී නොපෙනී යයි.</p>" +
      '<figure><div id="pxFig18"></div><figcaption>18.1 රූපය</figcaption></figure>' +
      "<h4>ක්‍රමය</h4>" +
      "<ol>" +
      "<li>සිත්තම් පුවරුව මත පෝරු කටු මඟින් සුදු කඩදාසිය සවි කරන්න. කඩදාසිය මත ප්‍රිස්මය තබා එහි දාර පැන්සලකින් සලකුණු කරන්න.</li>" +
      "<li>ප්‍රිස්මයේ එක් මුහුණතක් (AB) සමඟ ස්පර්ශ වන සේ අල්පෙනෙත්තක් (O) සිරස්ව සිටුවන්න.</li>" +
      "<li>ප්‍රිස්මයේ BC මුහුණත තුළින් AC මුහුණත දෙස බලා O අල්පෙනෙත්තේ ප්‍රතිබිම්බය නිරීක්ෂණය කරන්න.</li>" +
      "<li>ප්‍රිස්මයේ BC මුහුණතෙහි C කෙළවර සිට B කෙළවර දෙසට ඇස ගෙන යන්න. එම ප්‍රතිබිම්බය පෙනී-නොපෙනී යන සීමාවේ දී එය සමඟ ඒක රේඛීයව සිටින සේ අල්පෙනෙත්ති දෙකක් (P හා Q) එකිනෙකට හැකි තරම් දුරින් පිහිටන සේ සිරස්ව සිටුවන්න.</li>" +
      "<li>දැන් ප්‍රිස්මය සහ අල්පෙනෙත්ති ඉවත් කර, කඩදාසිය මත පහත පියවරවලට අනුව නිර්මාණය කරන්න.<ol type=\"i\">" +
      "<li>O සිට AC ට ලම්බව රේඛාවක් ඇඳ, OX = XI වන සේ එම රේඛාව මත I ප්‍රතිබිම්බයේ පිහිටීම සලකුණු කරන්න.</li>" +
      "<li>P හා Q අල්පෙනෙත්තිවල පාද යා කරන රේඛාව දික් කර, එය BC ඡේදනය කරන R ලක්ෂ්‍යය ලබා ගන්න.</li>" +
      "<li>R සහ I යා කර, එය AC ඡේදනය වන S ලක්ෂ්‍යය ලබා ගන්න.</li>" +
      "<li>OS යා කරන්න.</li>" +
      "<li>OŜR කෝණය මනින්න.</li></ol></li>" +
      "</ol>" +
      "<h4>පාඨාංක හා ගණනය</h4>" +
      "<p>OŜR = ……………</p>" +
      "<p>S හි දී පතන කෝණය අවධි කෝණයට සමාන වන අතර, පතන හා පරාවර්තන කෝණ සමාන නිසා OŜR = 2c වේ. ඒ අනුව c හි අගය සොයා, ඉහත සඳහන් සිද්ධාන්තයට අනුව ₐn<sub>g</sub> ගණනය කරන්න.</p>" +
      '<div class="eq">c = OŜR / 2 &nbsp;&nbsp;·&nbsp;&nbsp; ₐn<sub>g</sub> = 1 / sin c</div>' +
      "<h4>නිගමනය</h4>" +
      "<p>ගණනය කිරීමෙන් ඔබට ලැබුණු අගය අනුව ප්‍රිස්මය තනා ඇති ද්‍රව්‍යයෙහි වර්තන අංකය කොපමණ වේ දැයි නිගමනය කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4>" +
      "<p>අවධි කෝණය c නිවැරදිව සොයා ගැනීම සඳහා ගත යුතු ක්‍රියාමාර්ග සාකච්ඡා කරන්න.</p>" +
      "<ul><li>ප්‍රතිබිම්බය පෙනී-නොපෙනී යන සීමාව සෙමින්, කිහිප වරක් නිරීක්ෂණය කර තහවුරු කර ගන්න.</li>" +
      "<li>P හා Q අල්පෙනෙත්ති හැකි තරම් දුරින් සිටුවීමෙන් රේඛාවේ දිශාවේ දෝෂය අඩු වේ.</li>" +
      "<li>අල්පෙනෙත්ති සිරස්ව සිටුවා, ඒවායේ පාද (පහළ කොටස්) ඒක රේඛීය වන සේ ඇස කඩදාසියට ආසන්න මට්ටමක තබා බලන්න.</li>" +
      "<li>O අල්පෙනෙත්තේ විවිධ පිහිටීම් සඳහා පරීක්ෂණය නැවත කර c හි මධ්‍යන්‍ය අගය ගන්න.</li></ul>" +
      "<h4>සටහන</h4>" +
      "<ul><li>ප්‍රිස්මයේ AB පෘෂ්ඨය හා ස්පර්ශව සිටින සේ O අල්පෙනෙත්ත සිටුවිය යුතු ය. එසේ නැත හොත් AB මුහුණතෙන් වර්තනයක් සිදු වන නිසා පරීක්ෂණය දෝෂ සහිත වේ. O අල්පෙනෙත්තේ හිස ප්‍රිස්මයේ ඉහළ පෘෂ්ඨයට වඩා පහළින් පිහිටන්නේ නම්, O අල්පෙනෙත්තේ හිස ඉවත් කිරීමෙන් අල්පෙනෙත්ත AB පෘෂ්ඨය සමඟ ස්පර්ශ වන සේ සිටුවිය හැකි ය.</li>" +
      "<li>ප්‍රිස්මයේ AC මුහුණත හා ස්පර්ශ වන සේ ජල බිඳකින් තෙත් කළ අණ්වීක්ෂ කදාවක් තබා පෙර පරිදි පරීක්ෂණය සිදු කිරීමෙන් අවධි කෝණය සෙවිය හැකි ය. මෙහි දී ලැබෙන අවධි කෝණයේ අගය ජල / වීදුරු අතුරු මුහුණත සඳහා අවධි කෝණය යි.</li></ul>";
  }

  /** Figure 18.1, drawn from the same geometry the lab uses. */
  function figure() {
    const s = 0.36, n = 1.517, rays = traceAll(s, n), c = Math.asin(1 / n);
    let r = rays[0];
    for (const x of rays) if (Math.abs(x.th - c) < Math.abs(r.th - c)) r = x;
    const O = pinO(s), I = (() => { const d = dot(sub(O, A), nAC); return sub(O, mul(nAC, 2 * d)); })();
    const Pp = add(r.R, mul(r.dOut, 2.4)), Qp = add(r.R, mul(r.dOut, 6));
    const Xp = add(O, mul(sub(I, O), .5));
    const pts = [A, B, C, O, I, Pp, Qp];
    const minX = Math.min(...pts.map(p => p.x)) - 1.2, maxX = Math.max(...pts.map(p => p.x)) + 1.2;
    const minZ = Math.min(...pts.map(p => p.z)) - 1, maxZ = Math.max(...pts.map(p => p.z)) + 1;
    const k = 300 / (maxX - minX), W = 300, H = (maxZ - minZ) * k;
    const X = p => ((p.x - minX) * k).toFixed(1), Y = p => ((p.z - minZ) * k).toFixed(1);
    const ln = (a, b, extra) => '<line x1="' + X(a) + '" y1="' + Y(a) + '" x2="' + X(b) + '" y2="' + Y(b) + '" ' + (extra || "") + "/>";
    const t = (p, txt, dx, dy) => '<text x="' + (+X(p) + (dx || 0)) + '" y="' + (+Y(p) + (dy || 0)) + '">' + txt + "</text>";
    const dot0 = (p, col) => '<circle cx="' + X(p) + '" cy="' + Y(p) + '" r="3.2" fill="' + (col || "currentColor") + '"/>';
    return '<svg viewBox="0 0 ' + W + " " + H.toFixed(0) + '" style="color:var(--ink)" font-family="Times New Roman,serif" font-style="italic" font-size="13" fill="currentColor" stroke="currentColor">' +
      '<polygon points="' + [A, B, C].map(p => X(p) + "," + Y(p)).join(" ") + '" fill="rgba(120,170,220,.16)" stroke-width="1.6"/>' +
      '<g stroke-width="1.3">' + ln(O, r.S, 'stroke="#e11d48"') + ln(r.S, r.R, 'stroke="#e11d48"') + ln(r.R, Qp, 'stroke="#e11d48"') + "</g>" +
      '<g stroke-width="1" stroke-dasharray="4 3" opacity=".75">' + ln(O, I) + ln(r.S, I) + "</g>" +
      '<g stroke="none">' + dot0(O, "#e11d48") + dot0(Pp, "#2563eb") + dot0(Qp, "#16a34a") + dot0(I) + dot0(r.S) + dot0(r.R) + dot0(Xp) +
      t(A, "A", -4, -6) + t(B, "B", -14, 10) + t(C, "C", 6, 10) + t(O, "O", -16, 0) + t(I, "I", 6, -2) + t(r.S, "S", 6, -4) + t(r.R, "R", 4, 14) + t(Pp, "P", 7, 4) + t(Qp, "Q", 7, 4) + t(Xp, "X", 2, -6) + "</g></svg>";
  }
})();
