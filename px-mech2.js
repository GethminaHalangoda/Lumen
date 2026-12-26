/* Lumen Practicals · Physics · Experiments 5–9 (NIE A/L Physics Practical Handbook)
   5: Parallelogram of forces, and using it to find the mass of a body.
   6: Mass of a body by the principle of moments (y = (m/m0) x).
   7: Relative density of a liquid (coconut oil) with a U tube.
   8: Relative density of a liquid with Hare's apparatus.
   9: Density of a liquid with a weighted test tube (l against m).
   Uses the bench from px-heat.js (PX.heatKit). */
(function () {
  "use strict";
  const PX = window.PX, K = PX.heatKit;
  const { room, slider, on, rnd } = K;
  const G0 = 9.81, D2R = Math.PI / 180;
  const camSet = (st, VIEWS, first) => { const o = st.orbit; o.minDist = 8; o.maxDist = 200; o.panLimit = 40; Object.assign(o, VIEWS[first]); o.target.copy(VIEWS[first].target); o.apply(); st.panCenter = VIEWS[first].target.clone(); };
  const tube = (R, pts, r, mat) => { const T = R.T; const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2]))), 64, r, 10), mat); R.scene.add(m); return m; };
  const clearBtn = rows => rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "";
  const wireClear = (ctx, render, extra) => on(ctx.pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); extra && extra(); render(); } });
  /** A scale stick with cm marks (canvas texture). */
  const ruler = (R, len, w) => R.kit.canvasTex(128, 1024, (g, W, H) => { g.fillStyle = "#f3e7c6"; g.fillRect(0, 0, W, H); g.fillStyle = "#1d1d1d"; for (let i = 0; i <= len * 10; i++) { const y = H - 6 - i * (H - 12) / (len * 10), L = i % 10 === 0 ? 64 : i % 5 === 0 ? 44 : 26; g.fillRect(0, y, L, i % 10 === 0 ? 3 : 2); if (i % 10 === 0) { g.font = "bold 26px sans-serif"; g.fillText(String(i / 10), 70, y + 9); } } });

  /* ============================================================
     5 Parallelogram of forces
     ============================================================ */
  PX.register({ id: "pgram5", guide: guide5, build: build5 });
  function build5(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-pgram5", null);
    if (!d || d.unk < 100) { d = { pan: 10, unk: 122 + Math.round(rnd(0, 26)) }; PX.store.set("px-pgram5", d); }   // the body balances with the usual w₁ and w₂
    const S = { w1: 100, w2: 120, w3: 150, phase: 1, step: 1, marked: null, scale: 20, run1: null, run2: null, busy: false };
    /* the board with its paper, two grooved pulleys, and three pans on strings of fixed length */
    const PZ = -8.8, RP = 1.6, FLOOR = .55, STR = 45, MID = 9;       // pulley groove radius; length of each side string and of the middle one
    const wood = new T.MeshStandardMaterial({ color: 0xa67c50, roughness: .8 }), brass = new T.MeshStandardMaterial({ color: 0xc79a45, metalness: .9, roughness: .28 }), steel = new T.MeshStandardMaterial({ color: 0xb4bbc4, metalness: .9, roughness: .25 });
    const add = (g, m, x, y, z, to) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); (to || R.scene).add(o); return o; };
    add(new T.BoxGeometry(44, 42, 1), wood, 0, 27, -10.6);
    [-17, 17].forEach(x => { add(new T.BoxGeometry(2, 47, 1.2), wood, x, 23.5, -11.8); add(new T.BoxGeometry(2.4, 1, 13), wood, x, .5, -14); });
    const W0 = 34, H0 = 28, PY = 26;                                 // the paper
    add(new T.BoxGeometry(W0, H0, .06), new T.MeshStandardMaterial({ color: 0xf4f2ea, roughness: .95 }), 0, PY, -10.05);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(q => { add(new T.SphereGeometry(.42, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), brass, q[0] * (W0 / 2 - 1.2), PY + q[1] * (H0 / 2 - 1.2), -10).rotation.x = Math.PI / 2; });
    const PA = new T.Vector3(-19, 44, PZ), PB = new T.Vector3(19, 44, PZ);
    const wheelG = new T.LatheGeometry([[.3, -.35], [1.05, -.2], [1.35, -.36], [1.92, -.36], [1.92, -.24], [RP - .06, -.05], [RP - .06, .05], [1.92, .24], [1.92, .36], [1.35, .36], [1.05, .2], [.3, .35]].map(p => new T.Vector2(p[0], p[1])), 56);
    const wheels = [PA, PB].map(p => {
      const w = new T.Group(); w.position.copy(p); R.scene.add(w);
      add(wheelG, steel, 0, 0, 0, w).rotation.x = Math.PI / 2;
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, h = add(new T.CylinderGeometry(.2, .2, .44, 16), R.dark, Math.cos(a) * .72, Math.sin(a) * .72, 0, w); h.rotation.x = Math.PI / 2; }
      add(new T.CylinderGeometry(.24, .24, 2.2, 18), brass, p.x, p.y, PZ - .7).rotation.x = Math.PI / 2;
      add(new T.CylinderGeometry(.42, .42, .22, 6), brass, p.x, p.y, PZ + .48).rotation.x = Math.PI / 2;
      add(new T.BoxGeometry(1.5, 4.4, .3), steel, p.x, p.y - .6, -9.95);
      return w;
    });
    const sMat = new T.MeshStandardMaterial({ color: 0x1d2026, roughness: .8 });
    const strs = [0, 1, 2, 3, 4].map(() => add(new T.CylinderGeometry(.08, .08, 1, 8), sMat, 0, 0, 0));
    const UP = new T.Vector3(0, 1, 0), seg = (m, a, b) => { const dir = new T.Vector3().subVectors(b, a), L = Math.max(.001, dir.length()); m.scale.y = L; m.position.copy(a).addScaledVector(dir, .5); m.quaternion.setFromUnitVectors(UP, dir.normalize()); };
    // the string that lies in each groove: short links, as many as the wrap needs
    const NARC = 14, arcs = [0, 1].map(() => Array.from({ length: NARC }, () => add(new T.CylinderGeometry(.08, .08, 1, 8), sMat, 0, 0, 0)));
    const WCOL = [0x8b929b, 0xc08f3f, 0x8b929b];
    const slotted = (() => { const s = new T.Shape(); s.absarc(0, 0, 1.45, .13, Math.PI * 2 - .13); s.lineTo(.18, -.18); s.absarc(0, 0, .2, Math.PI * 2 - .8, .8, true); s.lineTo(1.43, .18); const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 40 }); g.rotateX(-Math.PI / 2); return g; })();
    const DISCS = [100, 50, 20, 10, 5, 2, 1];                        // the slotted masses in the box, in grams
    const pans = [0, 1, 2].map(i => {
      const g = new T.Group(); R.scene.add(g);
      add(new T.LatheGeometry([[0, -.12], [2, -.12], [2.25, .02], [2.3, .16], [2.2, .16], [2.1, .06], [0, .06]].map(p => new T.Vector2(p[0], p[1])), 56), steel, 0, 0, 0, g);
      add(new T.CylinderGeometry(.09, .09, 3.6, 12), steel, 0, 1.8, 0, g);
      const hook = add(new T.TorusGeometry(.3, .08, 10, 24, Math.PI * 1.5), steel, 0, 3.85, 0, g); hook.rotation.z = -Math.PI * .75;
      const mat = new T.MeshStandardMaterial({ color: WCOL[i], metalness: .85, roughness: .3 }), pile = new T.Group(); g.add(pile);
      const discs = Array.from({ length: 7 }, (_, k) => { const m = add(slotted, mat, 0, 0, 0, pile); m.rotation.y = k * 2.2; return m; });
      g.userData = { load(w) { let y = .08, n = 0, left = w; for (const v of DISCS) while (left >= v && n < discs.length) { left -= v; const m = discs[n++], h = v >= 50 ? .34 + v / 180 : .22, r = v >= 50 ? 1 : .55 + v / 60; m.visible = true; m.scale.set(r, h - .03, r); m.position.y = y; y += h; } for (; n < discs.length; n++) discs[n].visible = false; }, pile };
      return g;
    });
    const stoneG = new T.IcosahedronGeometry(1.35, 3); { const p = stoneG.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 2.7 + 1) * Math.cos(v.y * 3.1) * Math.sin(v.z * 2.3 + 2); v.multiplyScalar(1 + n * .13); p.setXYZ(i, v.x * 1.15, v.y * .82, v.z); } stoneG.computeVertexNormals(); }
    const stone = add(stoneG, new T.MeshStandardMaterial({ color: 0x7d776b, roughness: .92 }), 0, 1.15, 0, pans[2]); stone.visible = false;
    const knot = add(new T.SphereGeometry(.3, 20, 14), sMat, 0, 0, 0);
    const mirror = add(new T.BoxGeometry(6, .8, .14), new T.MeshStandardMaterial({ color: 0xe8f0f4, metalness: 1, roughness: .03 }), 0, 0, 0); mirror.visible = false;
    st.label("w₁", PA.clone().add(new T.Vector3(-3.4, 1.5, 1)), "tag"); st.label("w₂", PB.clone().add(new T.Vector3(3.4, 1.5, 1)), "tag");
    camSet(st, { all: { theta: .16, phi: 1.4, dist: st.camera.aspect < .9 ? 96 : 74, target: new T.Vector3(0, 25, -6) } }, "all");
    const W3 = () => S.phase === 1 ? S.w3 : d.unk;                     // the middle load (the body, w₃′, in the second run)
    const loads = () => [S.w1 + d.pan, S.w2 + d.pan, W3() + d.pan];
    /** Where the knot rests, and whether a parallelogram can be drawn there.
        ok · edge (balanced, but not over the paper) · side (w₃ is too light for the difference between w₁ and w₂: the knot is pulled to a pulley) · drop (w₃ is too heavy: its pan sinks to the bench) */
    const rest = () => {
      const [a, b, c] = loads(), c1 = (a * a + c * c - b * b) / (2 * a * c), c2 = (b * b + c * c - a * a) / (2 * b * c), low = FLOOR + MID;
      if (c >= a + b) return { k: "drop", x: 19 * (b - a) / (a + b), y: low };
      // both strings must rise from the knot to their pulleys, so neither may lean past the horizontal
      if (c1 < .06 || c2 < .06) return b > a ? { k: "side", x: PB.x - 3.1, y: PB.y - 1.1 } : { k: "side", x: PA.x + 3.1, y: PA.y - 1.1 };
      const p = Math.acos(c1), q = Math.acos(c2), A = [PA.x + RP * Math.cos(p), PA.y + RP * Math.sin(p)], Bq = [PB.x - RP * Math.cos(q), PB.y + RP * Math.sin(q)];
      // A + s(sin p, -cos p) = B + r(-sin q, -cos q)
      const dx = Bq[0] - A[0], dy = Bq[1] - A[1], det = Math.sin(p) * Math.cos(q) + Math.cos(p) * Math.sin(q), s = (dx * Math.cos(q) - dy * Math.sin(q)) / det;
      const x = A[0] + s * Math.sin(p), y = A[1] - s * Math.cos(p);
      if (y < low) return { k: "drop", x, y: low };
      const inside = Math.abs(x) < W0 / 2 - 2 && y < PY + H0 / 2 - 2 && y > PY - H0 / 2 + 3;
      return { k: inside ? "ok" : "edge", x, y, ang: [p, q] };
    };
    const angles = () => { const r = rest(); return r.k === "ok" ? r.ang : null; };
    const WHY = {
      side: "w₃ අනෙක් භාර දෙකේ වෙනසට වඩා ප්‍රමාණවත් තරම් විශාල නොවන නිසා ගැටය බර වැඩි පැත්තේ කප්පිය වෙත ඇදී යයි; සමතුලිතතාවක් නොලැබේ. w₁ හා w₂ ආසන්න අගයන්ට ගන්න, නැතහොත් w₃ වැඩි කරන්න.",
      drop: "w₃ අනෙක් භාර දෙකට වඩා බර වැඩි නිසා මැද තැටිය මේසය මත රැඳේ; සමතුලිතතාවක් නොලැබේ. w₃ අඩු කරන්න, නැතහොත් w₁ හා w₂ වැඩි කරන්න.",
      edge: "සමතුලිත වුවත් ගැටය කඩදාසියේ සීමාවෙන් පිටත ය. තන්තුවල දිශා සලකුණු කළ හැකි වන සේ භාර වෙනස් කරන්න."
    };
    let wob = 0, wt = 0, run = false; const cur = new T.Vector3(0, 0, PZ), aim = new T.Vector3(0, 0, PZ), O = new T.Vector3();
    /** Lay every string from the knot, over its pulley and down to its pan. */
    const lay = () => {
      O.copy(cur); O.y += Math.sin(wt / 120) * wob;
      knot.position.copy(O);
      [[PA, 1], [PB, -1]].forEach(([P, s], i) => {
        const D = Math.max(RP + .02, Math.hypot(O.x - P.x, O.y - P.y)), phi = Math.atan2(O.y - P.y, (O.x - P.x) * s), be = Math.acos(RP / D), a0 = phi + be;     // mirrored so that both sides read the same
        const pt = a => new T.Vector3(P.x + s * RP * Math.cos(a), P.y + RP * Math.sin(a), PZ);
        seg(strs[i], O, pt(a0));
        for (let k = 0; k < NARC; k++) seg(arcs[i][k], pt(a0 + (Math.PI - a0) * k / NARC), pt(a0 + (Math.PI - a0) * (k + 1) / NARC));
        const h = Math.max(FLOOR + 4.1, P.y - (STR - Math.sqrt(Math.max(0, D * D - RP * RP)) - RP * (Math.PI - a0))), top = pt(Math.PI), end = top.clone().setY(h);
        seg(strs[2 + i], top, end); pans[i].position.set(end.x, h - 4.1, PZ); wheels[i].rotation.z = -s * h / RP;
      });
      const y3 = Math.max(FLOOR, O.y - MID); pans[2].position.set(O.x, y3, PZ); seg(strs[4], O, new T.Vector3(O.x, y3 + 4.1, PZ));
      st.invalidate();
    };
    /** Move to the resting place for these loads (gliding, unless it is the first time). */
    const vis = now => {
      const r = rest(); aim.set(r.x, r.y, PZ); if (now) cur.copy(aim);
      [S.w1, S.w2, W3()].forEach((w, i) => pans[i].userData.load(w)); pans[2].userData.pile.visible = S.phase === 1; stone.visible = S.phase === 2;
      lay(); if (!run && (wob || cur.distanceTo(aim) > .01)) { run = true; st.tick(step); }
      return aim.clone();
    };
    const step = dt => {
      wt += dt; cur.lerp(aim, 1 - Math.exp(-dt / 130)); if (cur.distanceTo(aim) < .02) cur.copy(aim);
      wob = wob > .01 ? wob * Math.pow(.15, dt / 1000) : 0; lay();
      run = wob > 0 || !cur.equals(aim); return run;
    };
    vis(true);
    // the construction on paper (2D canvas)
    function drawCon(cv, run) {
      if (!cv || !run) return; const g = cv.getContext("2d"), W = cv.width, H = cv.height;
      g.fillStyle = "#fbfbf7"; g.fillRect(0, 0, W, H);
      const O = { x: W / 2, y: H * .88 }, s = run.scale;
      // draw as large as fits: heavy loads on a small scale would run off the sheet
      const hi = (run.f1 * Math.cos(run.a1) + run.f2 * Math.cos(run.a2)) / s, wd = Math.max(run.f1 * Math.sin(run.a1), run.f2 * Math.sin(run.a2)) / s, cm = Math.min(40, (O.y - 34) / hi, (W / 2 - 40) / wd);
      g.strokeStyle = "rgba(0,0,0,.07)"; g.lineWidth = 1; for (let x = O.x % cm; x < W; x += cm) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = O.y % cm; y < H; y += cm) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      const A = { x: O.x - Math.sin(run.a1) * run.f1 / s * cm, y: O.y - Math.cos(run.a1) * run.f1 / s * cm }, B = { x: O.x + Math.sin(run.a2) * run.f2 / s * cm, y: O.y - Math.cos(run.a2) * run.f2 / s * cm }, C = { x: A.x + B.x - O.x, y: A.y + B.y - O.y };
      g.lineWidth = 3; g.strokeStyle = "#1c7ed6"; g.beginPath(); g.moveTo(O.x, O.y); g.lineTo(A.x, A.y); g.moveTo(O.x, O.y); g.lineTo(B.x, B.y); g.stroke();
      g.setLineDash([8, 6]); g.strokeStyle = "#555"; g.beginPath(); g.moveTo(A.x, A.y); g.lineTo(C.x, C.y); g.lineTo(B.x, B.y); g.stroke(); g.setLineDash([]);
      g.strokeStyle = "#e8590c"; g.lineWidth = 4; g.beginPath(); g.moveTo(O.x, O.y); g.lineTo(C.x, C.y); g.stroke();
      g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(O.x, O.y); g.lineTo(O.x, 6); g.stroke();
      g.fillStyle = "#111"; g.font = "bold 22px sans-serif"; [["O", O], ["A", A], ["B", B], ["C", C]].forEach(([n, p]) => g.fillText(n, p.x + 6, p.y - 6));
    }
    const runOf = () => { const ag = angles(), [f1, f2, f3] = loads(), s = S.scale; const OA = f1 / s, OB = f2 / s, OC = Math.sqrt(OA * OA + OB * OB + 2 * OA * OB * Math.cos(ag[0] + ag[1])); const tilt = Math.atan2(OA * Math.sin(ag[0]) - OB * Math.sin(ag[1]), OA * Math.cos(ag[0]) + OB * Math.cos(ag[1])) / D2R; return { a1: ag[0], a2: ag[1], f1, f2, f3, scale: s, OA, OB, OC: Math.round((OC + rnd(-.04, .04)) * 10) / 10, tilt }; };
    function results() {
      let o = "";
      if (S.run1) o += '<div class="px-tbl"><h4>1 වන පරීක්ෂණය · බල සමාන්තරාස්‍ර නියමය</h4><canvas id="pxCon1" class="px-scale" width="720" height="420"></canvas><div class="px-calc">පරිමාණය: 1 cm = ' + S.run1.scale + " g · w₁ = " + S.run1.f1 + " g ⇒ OA = " + S.run1.OA.toFixed(2) + " cm · w₂ = " + S.run1.f2 + " g ⇒ OB = " + S.run1.OB.toFixed(2) + " cm<br>විකර්ණය OC = " + S.run1.OC.toFixed(1) + " cm ⇒ OC × පරිමාණය = " + (S.run1.OC * S.run1.scale).toFixed(0) + " g · w₃ = " + S.run1.f3 + " g · OC සිරසින් " + Math.abs(S.run1.tilt).toFixed(1) + "° " + (Math.abs((S.run1.OC * S.run1.scale - S.run1.f3) / S.run1.f3) < .04 && Math.abs(S.run1.tilt) < 3 ? '<br><b class="px-good">OC × පරිමාණය ≈ w₃ හා OC සිරස් වේ ⇒ බල සමාන්තරාස්‍ර නියමය සත්‍යාපනය වේ.</b>' : "") + "</div></div>";
      if (S.run2) o += '<div class="px-tbl"><h4>2 වන පරීක්ෂණය · වස්තුවේ ස්කන්ධය</h4><canvas id="pxCon2" class="px-scale" width="720" height="420"></canvas><div class="px-calc">OC′ = ' + S.run2.OC.toFixed(1) + " cm ⇒ OC′ × පරිමාණය = " + (S.run2.OC * S.run2.scale).toFixed(0) + " g (වස්තුව + තැටිය) ⇒ <b class=\"px-good\">වස්තුවේ ස්කන්ධය ≈ " + (S.run2.OC * S.run2.scale - d.pan).toFixed(0) + " g</b><br>ත්‍රිදණ්ඩ තුලාවෙන්: " + d.unk + " g ⇒ ප්‍රතිශත දෝෂය " + Math.abs((S.run2.OC * S.run2.scale - d.pan - d.unk) / d.unk * 100).toFixed(1) + "%</div></div>";
      return o;
    }
    const W = [50, 80, 100, 120, 150, 200];
    function render() {
      let h; const where = rest().k, ag = where === "ok";
      const chips = (k, lbl) => '<div class="px-chips"><span style="align-self:center;font-weight:700">' + lbl + "</span>" + W.map(w => '<button type="button" class="px-chip" data-w="' + k + ":" + w + '" aria-pressed="' + (S[k] === w) + '">' + w + " g</button>").join("") + "</div>";
      if (S.step === 1) h = ui.step(1, 4, S.phase === 1 ? "භාර තැබීම" : "වස්තුව (w₃′) තැබීම", S.phase === 1 ? "කඩදාසිය පුවරුවට සවි කර w₁, w₂ හා w₃ භාර තැටි මත තබන්න. මැද භාරය මඳක් පහළට අදිනු ලැබ නිදහස් කළ විට එය මුල් පිහිටීමට නැවත පැමිණේ දැයි පරීක්ෂා කරන්න (ඝර්ෂණය පරීක්ෂාව)." : "භාරය ඉවත් කර මැද තැටිය මත දී ඇති වස්තුව (w₃′) තබන්න. w₁ හා w₂ වෙනස් නොකර පෙර පරිදි පරීක්ෂණය නැවත කරන්න.",
        (S.phase === 1 ? chips("w1", "w₁") + chips("w2", "w₂") + chips("w3", "w₃") : "") + (S.phase === 2 && !ag ? chips("w1", "w₁") + chips("w2", "w₂") : "") + (ag ? "" : '<p class="px-tip">' + WHY[where] + "</p>") +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxPull">මැද භාරය අදිමින් නිදහස් කරන්න</button><button type="button" class="px-btn pri wide" id="pxNext"' + (ag ? "" : " disabled") + ">ඉදිරියට</button></div>");
      else if (S.step === 2) h = ui.step(2, 4, "තන්තුවල දිශා සලකුණු කිරීම", "සමචතුරස්‍රය තන්තුවලට ලම්බකව තබා හෝ තල දර්පණ තීරුව තන්තුව යටින් තබා තන්තුව එහි ම ප්‍රතිබිම්බය වසන තෙක් සකසා, එක් එක් තන්තුවේ ප්‍රක්ෂේපණය කඩදාසිය මත තිත් දෙකකින් සලකුණු කරන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxMark"' + (S.busy ? " disabled" : "") + ">තන්තු තුනම සලකුණු කරන්න</button></div>");
      else if (S.step === 3) h = ui.step(3, 4, "සමාන්තරාස්‍රය ගොඩනැගීම", "කඩදාසිය පුවරුවෙන් ඉවත් කර තිත් හරහා රේඛා අඳින්න. තැටිවල ස්කන්ධය (" + d.pan + " g බැගින්) මැන අදාළ භාරවලට එකතු කරන්න. සුදුසු පරිමාණයක් තෝරා w₁ හා w₂ ට සමානුපාතික දිගින් OA හා OB අඳින්න; OACB සමාන්තරාස්‍රය සම්පූර්ණ කර OC විකර්ණය මනින්න.",
        '<div class="px-chips"><span style="align-self:center;font-weight:700">පරිමාණය 1 cm =</span>' + [10, 20, 25].map(s => '<button type="button" class="px-chip" data-s="' + s + '" aria-pressed="' + (S.scale === s) + '">' + s + " g</button>").join("") + '</div><div class="px-row"><button type="button" class="px-btn pri wide" id="pxDraw">සමාන්තරාස්‍රය අඳින්න</button></div>');
      else h = ui.step(4, 4, S.phase === 1 ? "දෙවන පරීක්ෂණය" : "අවසන්", S.phase === 1 ? "දැන් මැද භාරය ඉවත් කර දී ඇති වස්තුව එම තැටිය මත තබා, එම පරිමාණයම භාවිතයෙන් OA′C′B′ සමාන්තරාස්‍රය ගොඩනගා OC′ මැන වස්තුවේ ස්කන්ධය සොයන්න." : "ප්‍රතිඵල පහතින් ඇත. වස්තුවේ ස්කන්ධය තුලාවෙන් මැන ප්‍රතිශත දෝෂය සොයන්න.",
        '<div class="px-row">' + (S.phase === 1 ? '<button type="button" class="px-btn pri wide" id="pxPhase2">වස්තුව තබන්න</button>' : '<button type="button" class="px-btn wide" id="pxAgain">නැවත කරන්න</button>') + "</div>");
      ctx.pane.innerHTML = h + results(); wire(); vis(); drawCon(ctx.pane.querySelector("#pxCon1"), S.run1); drawCon(ctx.pane.querySelector("#pxCon2"), S.run2);
    }
    function wire() {
      const pane = ctx.pane;
      pane.querySelectorAll("[data-w]").forEach(b => b.onclick = () => { const [k, v] = b.dataset.w.split(":"); S[k] = +v; render(); });
      pane.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { S.scale = +b.dataset.s; render(); });
      on(pane, "#pxPull", () => { wob = 2.4; wt = 0; vis(); ctx.hint("මැද තැටිය මුල් පිහිටීමට නැවත පැමිණේ ⇒ ඝර්ෂණය නොසැලකිය හැකි තරම් ය.", 2600); });
      on(pane, "#pxNext", () => { S.step = 2; render(); });
      on(pane, "#pxMark", async () => { S.busy = true; render(); const O = vis(); mirror.visible = true; for (const p of [PA, PB, O.clone().setY(O.y - 10)]) { const from = mirror.position.clone(); await st.tween(500, k => mirror.position.lerpVectors(from, O.clone().lerp(p, .5).setZ(-9.4), k)); } mirror.visible = false; S.busy = false; S.step = 3; render(); });
      on(pane, "#pxDraw", () => { const run = runOf(); if (S.phase === 1) S.run1 = run; else S.run2 = run; ctx.results.add({ ph: S.phase, OC: run.OC, ts: Date.now() }); S.step = 4; render(); });
      on(pane, "#pxPhase2", () => { S.phase = 2; S.step = 1; render(); });
      on(pane, "#pxAgain", () => { S.phase = 1; S.step = 1; S.run1 = S.run2 = null; render(); });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     6 Mass by the principle of moments
     ============================================================ */
  PX.register({ id: "moment6", guide: guide6, build: build6 });
  function build6(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-moment6", null);
    if (!d) { d = { m: 58 + Math.round(rnd(0, 14) * 10) / 10, g: 50 + rnd(-.4, .4) }; PX.store.set("px-moment6", d); }
    const m0 = 50, S = { x: 20, y: 25 };
    const U = .5;                                                    // 1 cm of the ruler = 0.5 scene units
    const block = new T.Mesh(new T.BoxGeometry(8, 8, 10), new T.MeshStandardMaterial({ color: 0xa87b4f, roughness: .8 })); block.position.set(0, 4, 0); R.scene.add(block);
    const edge = new T.Mesh(new T.ConeGeometry(1, 2.4, 3), R.metal); edge.rotation.z = Math.PI; edge.position.set(0, 9.2, 0); R.scene.add(edge);
    const rul = new T.Group(); rul.position.set(0, 10.6, 0); R.scene.add(rul);
    const tex = R.kit.canvasTex(2048, 64, (g, w) => { g.fillStyle = "#f3e7c6"; g.fillRect(0, 0, w, 64); g.fillStyle = "#1d1d1d"; for (let i = 0; i <= 1000; i++) { const x = 4 + i * (w - 8) / 1000; g.fillRect(x, 0, 1.5, i % 100 === 0 ? 30 : i % 10 === 0 ? 20 : i % 5 === 0 ? 13 : 8); if (i % 100 === 0) { g.font = "bold 20px sans-serif"; g.fillText(String(i / 10), x - 6, 56); } } });
    const rb = new T.Mesh(new T.BoxGeometry(100 * U, .4, 3), [new T.MeshStandardMaterial({ color: 0xe9d9ad }), new T.MeshStandardMaterial({ color: 0xe9d9ad }), new T.MeshStandardMaterial({ map: tex }), new T.MeshStandardMaterial({ color: 0xe9d9ad }), new T.MeshStandardMaterial({ color: 0xe9d9ad }), new T.MeshStandardMaterial({ color: 0xe9d9ad })]); rb.position.x = (50 - d.g) * U; rul.add(rb);
    const hang = (col, geo) => { const g = new T.Group(); rul.add(g); const s = new T.Mesh(new T.CylinderGeometry(.05, .05, 5, 6), new T.MeshStandardMaterial({ color: 0xeeeeee })); s.position.y = -2.5; g.add(s); const b = new T.Mesh(geo, new T.MeshStandardMaterial({ color: col, roughness: .6, metalness: .3 })); b.position.y = -6; g.add(b); return g; };
    const known = hang(0x8a6a3a, new T.CylinderGeometry(1.2, 1.2, 2, 20)), body = hang(0x7a7468, new T.DodecahedronGeometry(1.4));
    st.label("50 g", new T.Vector3(-12, 2, 3), "tag"); st.label("නොදන්නා ස්කන්ධය m", new T.Vector3(12, 2, 3), "tag");
    camSet(st, { all: { theta: 0, phi: 1.3, dist: st.camera.aspect < .9 ? 74 : 56, target: new T.Vector3(0, 8, 0) } }, "all");
    const torque = () => m0 * S.y - d.m * S.x;                       // g·cm about the knife edge (ruler's own weight acts at the edge)
    let tilt = 0;
    st.tick(dt => { const tg = Math.max(-.18, Math.min(.18, torque() * .0006)); tilt += (tg - tilt) * Math.min(1, dt / 140); rul.rotation.z = tilt; known.position.x = -S.y * U; body.position.x = S.x * U; known.rotation.z = -tilt; body.rotation.z = -tilt; st.invalidate(); return true; });
    const bal = () => Math.abs(torque()) < m0 * .06;
    const readout = () => '<div><small>x (දන්නා නොවන ස්කන්ධයට)</small><b>' + S.x.toFixed(1) + ' cm</b></div><div><small>y (50 g ට)</small><b>' + S.y.toFixed(1) + ' cm</b></div><div><small>කෝදුව</small><b>' + (bal() ? "තිරස් (සමතුලිතයි)" : torque() > 0 ? "50 g පැත්ත පහළට" : "m පැත්ත පහළට") + "</b></div>";
    let just = 0;
    function results() {
      const rows = ctx.results.all().slice().sort((a, b) => a.x - b.x), fit = rows.length >= 3 ? ui.linfit(rows.map(r => [r.x, r.y])) : null;
      return '<div class="px-tbl"><h4>6.1 වගුව' + clearBtn(rows) + '</h4>' + (rows.length ? '<div class="px-tw"><table><thead><tr><th>x / cm</th>' + rows.map(r => "<th>" + r.x.toFixed(1) + "</th>").join("") + "</tr></thead><tbody><tr><td>y / cm</td>" + rows.map(r => "<td" + (r.ts === just ? ' class="new"' : "") + ">" + r.y.toFixed(1) + "</td>").join("") + "</tr></tbody></table></div>" : '<div class="px-empty">x හි අගයන් හයක් සඳහා කෝදුව තිරස් වන y සොයන්න.</div>') + "</div>" +
        (rows.length >= 2 ? '<div class="px-graph"><h4>y එදිරියෙන් x</h4><canvas id="pxPlot" width="640" height="440"></canvas>' + (fit ? "<p>අනුක්‍රමණය = " + fit.m.toFixed(3) + ' ⇒ <b class="px-good">m = අනුක්‍රමණය × m₀ = ' + (fit.m * m0).toFixed(1) + " g</b> (තුලාවෙන් " + d.m.toFixed(1) + " g)</p>" : "") + "</div>" : "");
    }
    function render() {
      const h = ui.step(1, 1, "සමතුලිත ලක්ෂ්‍ය සෙවීම", "පිහි දාරය ආධාරකය මත තබා මීටර කෝදුව එය මත තිරස්ව සමතුලිත කර ඇත. දන්නා ස්කන්ධය m₀ හා නොදන්නා ස්කන්ධය m පිහි දාරයේ ප්‍රතිවිරුද්ධ පැතිවලින් එල්ලා, x දිග තෝරා ගත් අගයක තබාගෙන කෝදුව තිරස් වන තෙක් y දිග සකසන්න. x හා y මනින්න. x හි තවත් තෝරාගත් අගයන් පහක් සඳහා නැවත කරන්න. පාඨාංක ගන්නා විට පිහි දාරය මත කෝදුවේ සමතුලිත ලක්ෂ්‍යය වෙනස් නොවන සේ සැලකිලිමත් වන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + '</div><div class="px-chips"><span style="align-self:center;font-weight:700">x =</span>' + [10, 15, 20, 25, 30, 35].map(x => '<button type="button" class="px-chip" data-x="' + x + '" aria-pressed="' + (S.x === x) + '">' + x + " cm</button>").join("") + "</div>" +
        slider("pxY", "y (cm)", 0, 49, .1, S.y, ["0", "49"]) + '<div class="px-row"><button type="button" class="px-btn wide" id="pxYm">◀ 0.1 cm</button><button type="button" class="px-btn wide" id="pxYp">0.1 cm ▶</button></div>' +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">x හා y සටහන් කරන්න (' + ctx.results.all().length + "/6)</button></div>");
      ctx.pane.innerHTML = h + results(); just = 0; wire();
      const rows = ctx.results.all();
      ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: rows.map(r => [r.x, r.y]), color: "#1c7ed6", fit: "line" }], xLabel: "x / cm", yLabel: "y / cm", xRange: [0, 40], yRange: [0, 50] });
    }
    const rd = () => { const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); };
    function wire() {
      const pane = ctx.pane; wireClear(ctx, render);
      pane.querySelectorAll("[data-x]").forEach(b => b.onclick = () => { S.x = +b.dataset.x; render(); });
      const ys = pane.querySelector("#pxY"); if (ys) ys.oninput = () => { S.y = +ys.value; rd(); };
      const nudge = dv => { S.y = Math.max(0, Math.min(49, Math.round((S.y + dv) * 10) / 10)); if (ys) ys.value = S.y; rd(); };
      on(pane, "#pxYm", () => nudge(-.1)); on(pane, "#pxYp", () => nudge(.1));
      on(pane, "#pxRec", () => {
        if (!bal()) { ctx.hint("කෝදුව තවම තිරස් නැත. y සකසන්න.", 2400); return; }
        if (ctx.results.all().some(r => r.x === S.x)) { ctx.hint("මෙම x අගය දැනටමත් ඇත. වෙනත් x අගයක් තෝරන්න.", 2400); return; }
        just = Date.now(); ctx.results.add({ x: S.x, y: S.y, ts: just }); render();
      });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     7 U tube, 8 Hare's apparatus (shared: two liquid columns read with a set square)
     ============================================================ */
  PX.register({ id: "utube7", guide: guide7, build: build7 });
  function build7(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-utube7", null);
    if (!d) { d = { rho: .915 + rnd(0, .012), L0: 18 + rnd(0, 2) }; PX.store.set("px-utube7", d); }
    const S = { water: false, oil: 0, busy: false };
    const U = .7, x0 = -4, x1 = 4, BOT = 6;                          // scene: 1 cm = 0.7 units, limbs at x0 and x1
    const glassM = R.glass(.55);
    tube(R, [[x0, BOT + 34 * U, 0], [x0, BOT + 4, 0], [x0, BOT, 0], [0, BOT - 3, 0], [x1, BOT, 0], [x1, BOT + 4, 0], [x1, BOT + 34 * U, 0]], .9, glassM);
    const wMat = R.water(.75, 0x9cc9f2), oMat = R.water(.8, 0xf2d27a);
    const col = mat => { const m = new T.Mesh(new T.CylinderGeometry(.78, .78, 1, 16), mat); R.scene.add(m); return m; };
    const wL = col(wMat), wR = col(wMat), oR = col(oMat);
    const bend = new T.Mesh(new T.TorusGeometry(4, .78, 10, 24, Math.PI), wMat); bend.rotation.z = Math.PI; bend.position.set(0, BOT, 0); R.scene.add(bend); bend.scale.set(1, .75, 1);
    const stTex = ruler(R, 50);
    [x0 - 3, x1 + 3].forEach(x => { const r = new T.Mesh(new T.BoxGeometry(1.6, 50 * U, .3), new T.MeshStandardMaterial({ map: stTex })); r.position.set(x, BOT - 2 + 25 * U, -.6); R.scene.add(r); });
    const sq = new T.Mesh(new T.BoxGeometry(5, .2, 3), new T.MeshStandardMaterial({ color: 0x3a6ea5, transparent: true, opacity: .8 })); sq.visible = false; R.scene.add(sq);
    st.label("ජලය", new T.Vector3(x0 - 6, 10, 0), "tag"); st.label("පොල් තෙල්", new T.Vector3(x1 + 7, 24, 0), "tag");
    camSet(st, { all: { theta: 0, phi: 1.45, dist: st.camera.aspect < .9 ? 58 : 44, target: new T.Vector3(0, 18, 0) } }, "all");
    const yScene = cm => BOT - 2 + cm * U;                              // a scale reading (cm) to scene height
    const levels = () => { const hl = S.oil, dl = d.rho * hl / 2; return { z: d.L0 - dl, x: d.L0 + dl, y: d.L0 - dl + hl, hl }; };
    const vis = () => {
      const Lv = levels(), base = 2.6;
      wL.visible = wR.visible = bend.visible = S.water; oR.visible = S.oil > 0;
      const yb = yScene(base), xS = yScene(Lv.x), zS = yScene(Lv.z), yS = yScene(Lv.y);
      wL.scale.y = xS - yb; wL.position.set(x0, (xS + yb) / 2, 0); wR.scale.y = Math.max(.01, zS - yb); wR.position.set(x1, (zS + yb) / 2, 0);
      oR.scale.y = Math.max(.01, yS - zS); oR.position.set(x1, (yS + zS) / 2, 0); st.invalidate();
    };
    const rdv = v => Math.round((v + rnd(-.04, .04)) * 10) / 10;
    let just = 0;
    function results() {
      const rows = ctx.results.all(), pts = rows.map(r => [r.y - r.z, r.x - r.z]), fit = pts.length >= 3 ? ui.linfit(pts) : null;
      return '<div class="px-tbl"><h4>7.1 වගුව' + clearBtn(rows) + "</h4>" + (rows.length ? '<div class="px-tw"><table><thead><tr><th>#</th><th>x / cm</th><th>y / cm</th><th>z / cm</th><th>h<sub>l</sub> = y − z</th><th>h<sub>w</sub> = x − z</th></tr></thead><tbody>' + rows.map((r, i) => "<tr" + (r.ts === just ? ' class="new"' : "") + "><td>" + (i + 1) + "</td><td>" + r.x.toFixed(1) + "</td><td>" + r.y.toFixed(1) + "</td><td>" + r.z.toFixed(1) + "</td><td>" + (r.y - r.z).toFixed(1) + "</td><td>" + (r.x - r.z).toFixed(1) + "</td></tr>").join("") + "</tbody></table></div>" : '<div class="px-empty">පොල් තෙල් ටිකෙන් ටික එක් කරමින් x, y හා z පාඨාංක කුලක හයක් පමණ ගන්න.</div>') + "</div>" +
        (pts.length >= 2 ? '<div class="px-graph"><h4>h<sub>w</sub> එදිරියෙන් h<sub>l</sub></h4><canvas id="pxPlot" width="640" height="440"></canvas>' + (fit ? '<p>අනුක්‍රමණය = ρ<sub>l</sub>/ρ<sub>w</sub> ⇒ <b class="px-good">සාපේක්ෂ ඝනත්වය = ' + fit.m.toFixed(3) + "</b></p>" : "") + "</div>" : "");
    }
    function render() {
      let h;
      if (!S.water) h = ui.step(1, 2, "ද්‍රව U නළයට දැමීම", "U නළය ආධාරකයට සිරස්ව සවි කර, එහි සිරස් බාහු අසල අර්ධ මීටර කෝදු සවි කර ඇත. පළමුව U නළයේ එක් බාහුවකට ජලය (වැඩි ඝනත්වය ඇති ද්‍රවය) දමන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxW">පළමුව ජලය දමන්න</button><button type="button" class="px-btn wide" id="pxO1">පළමුව පොල් තෙල් දමන්න</button></div>');
      else h = ui.step(2, 2, "පොල් තෙල් එක් කරමින් පාඨාංක ගැනීම", "අනෙක් බාහුවට පොල් තෙල් ප්‍රමාණයක් දමන්න. සමචතුරස්‍රය භාවිතයෙන් ජල මාවකයට (x), තෙල් මාවකයට (y) හා තෙල් / ජල අතුරු මුහුණතට (z) අදාළ පාඨාංක නිවැරදිව ලබා ගන්න. පොල් තෙල් කුඩා ප්‍රමාණවලින් එක් කරමින් x, y හා z කුලක හයක් පමණ ලබා ගන්න.",
        '<div class="px-readout"><div><small>එක් කළ තෙල් කඳ</small><b>' + S.oil.toFixed(0) + ' cm</b></div><div><small>අතුරු මුහුණත</small><b>' + (levels().z < 6 ? "වක්‍ර කොටසට ළඟයි!" : "සිරස් බාහුවේ") + "</b></div></div>" +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxAdd"' + (S.busy ? " disabled" : "") + '>පොල් තෙල් ස්වල්පයක් එක් කරන්න</button><button type="button" class="px-btn pri wide" id="pxRec"' + (S.busy || !S.oil ? " disabled" : "") + ">x, y, z කියවන්න</button></div>" +
        '<p class="px-tip">ඉඟිය: අතුරු මුහුණත U නළයේ වක්‍ර කොටසට ඇතුළු නොවන සේ තෙල් දමන්න.</p>');
      ctx.pane.innerHTML = h + results(); just = 0; wire(); vis();
      const rows = ctx.results.all();
      ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: rows.map(r => [r.y - r.z, r.x - r.z]), color: "#e8590c", fit: "line" }], xLabel: "h_l / cm", yLabel: "h_w / cm", xRange: [0, 32], yRange: [0, 30] });
    }
    function wire() {
      const pane = ctx.pane; wireClear(ctx, render, () => { S.oil = 0; });
      on(pane, "#pxO1", () => ctx.hint("අඩු ඝනත්වය ඇති පොල් තෙල් පළමුව දැමුවහොත්, ජලය දමන විට පොල් තෙල් ජල මාවකය මතට ලිස්සා පරීක්ෂණාත්මක දෝෂ ඇති වේ. එබැවින් ජලය පළමුව දැමිය යුතු ය.", 5200));
      on(pane, "#pxW", async () => { S.water = true; render(); });
      on(pane, "#pxAdd", async () => { if (levels().z < 6.5 || S.oil >= 28) { ctx.hint("තවත් තෙල් එක් කළහොත් අතුරු මුහුණත වක්‍ර කොටසට ඇතුළු වේ. පාඨාංක ප්‍රමාණවත් ය.", 3000); return; } S.busy = true; render(); const o0 = S.oil; await st.tween(900, k => { S.oil = o0 + 4.5 * k; vis(); }); S.oil = o0 + 4.5; S.busy = false; render(); });
      on(pane, "#pxRec", async () => {
        const Lv = levels(), rows = ctx.results.all();
        if (rows.some(r => Math.abs((r.y - r.z) - Lv.hl) < 1)) { ctx.hint("තවත් තෙල් එක් කර ඊළඟ පාඨාංක කුලකය ගන්න", 2400); return; }
        S.busy = true; render(); sq.visible = true;
        for (const [x, v] of [[x0, Lv.x], [x1, Lv.y], [x1, Lv.z]]) { await st.tween(450, k => sq.position.set(x + 1.4, yScene(v), .8)); await st.tween(250, () => {}); }
        sq.visible = false; just = Date.now(); ctx.results.add({ x: rdv(Lv.x), y: rdv(Lv.y), z: rdv(Lv.z), ts: just }); S.busy = false; render();
      });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  PX.register({ id: "hare8", guide: guide8, build: build8 });
  function build8(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-hare8", null);
    if (!d) { d = { rho: 1.11 + rnd(0, .03) }; PX.store.set("px-hare8", d); }
    const S = { dp: 0, clip: false, busy: false };                     // dp: suction in cm of water
    const U = .6, xa = -5, xb = 5, B0 = 9;
    const bw = R.beaker(xa - .5, 0, 0, 4, 9, .7), bl = R.beaker(xb + .5, 0, 0, 4, 9, .7, 0x4f9fd8);
    const gm = R.glass(.55);
    tube(R, [[xa, 2, 0], [xa, B0 + 46 * U, 0]], .55, gm); tube(R, [[xb, 2, 0], [xb, B0 + 46 * U, 0]], .55, gm);
    tube(R, [[xa, B0 + 46 * U, 0], [xa, B0 + 46 * U + 3, 0], [0, B0 + 46 * U + 5, 0], [xb, B0 + 46 * U + 3, 0], [xb, B0 + 46 * U, 0]], .55, gm);
    const hose = tube(R, [[0, B0 + 46 * U + 5, 0], [0, B0 + 46 * U + 9, 0], [6, B0 + 46 * U + 12, 0]], .45, new T.MeshStandardMaterial({ color: 0x3a3a3a }));
    const clip = new T.Mesh(new T.BoxGeometry(2.2, .5, 1.2), new T.MeshStandardMaterial({ color: 0xd62828 })); clip.position.set(0, B0 + 46 * U + 8, 0); R.scene.add(clip);
    const wc = new T.Mesh(new T.CylinderGeometry(.45, .45, 1, 12), R.water(.75, 0x9cc9f2)), lc = new T.Mesh(new T.CylinderGeometry(.45, .45, 1, 12), R.water(.8, 0x4f9fd8)); R.scene.add(wc, lc);
    const stTex = ruler(R, 50);
    [xa - 2.6, xb + 2.6].forEach(x => { const r = new T.Mesh(new T.BoxGeometry(1.6, 50 * U, .3), new T.MeshStandardMaterial({ map: stTex })); r.position.set(x, 9 - .2 + 25 * U - 2.4, -.6); R.scene.add(r); });
    st.label("ජලය", new T.Vector3(xa - 4, 11, 0), "tag"); st.label("CuSO₄ ද්‍රාවණය", new T.Vector3(xb + 6, 11, 0), "tag"); st.label("කලිපය", new T.Vector3(3, B0 + 46 * U + 9, 0), "tag");
    camSet(st, { all: { theta: 0, phi: 1.45, dist: st.camera.aspect < .9 ? 66 : 50, target: new T.Vector3(0, 22, 0) } }, "all");
    const surf = 0 + .1 + 9 * .7;                                       // the liquid surface in each beaker (scene)
    const hw = () => S.dp, hl = () => S.dp / d.rho;
    const vis = () => { const tw = surf + hw() * U, tl = surf + hl() * U; wc.scale.y = Math.max(.01, tw - 1); wc.position.set(xa, (tw + 1) / 2, 0); lc.scale.y = Math.max(.01, tl - 1); lc.position.set(xb, (tl + 1) / 2, 0); clip.material.color.set(S.clip ? 0xd62828 : 0x888888); st.invalidate(); };
    const rdv = v => Math.round((v + rnd(-.05, .05)) * 10) / 10;
    let just = 0;
    function results() {
      const rows = ctx.results.all(), fit = rows.length >= 3 ? ui.linfit(rows.map(r => [r.hl, r.hw])) : null;
      return '<div class="px-tbl"><h4>8.1 වගුව' + clearBtn(rows) + "</h4>" + (rows.length ? '<div class="px-tw"><table><thead><tr><th>ජල කඳේ උස h<sub>w</sub> / cm</th>' + rows.map(r => "<th>" + r.hw.toFixed(1) + "</th>").join("") + "</tr></thead><tbody><tr><td>ද්‍රව කඳේ උස h<sub>l</sub> / cm</td>" + rows.map(r => "<td" + (r.ts === just ? ' class="new"' : "") + ">" + r.hl.toFixed(1) + "</td>").join("") + "</tr></tbody></table></div>" : '<div class="px-empty">කලිපය ටිකක් ලිහිල් කර නැවත තද කරමින් h<sub>w</sub> හා h<sub>l</sub> අගයන් කුලකයක් ගන්න.</div>') + "</div>" +
        (rows.length >= 2 ? '<div class="px-graph"><h4>h<sub>w</sub> එදිරියෙන් h<sub>l</sub></h4><canvas id="pxPlot" width="640" height="440"></canvas>' + (fit ? '<p>අනුක්‍රමණය = ρ<sub>l</sub>/ρ<sub>w</sub> ⇒ <b class="px-good">ද්‍රවයේ සාපේක්ෂ ඝනත්වය = ' + fit.m.toFixed(3) + "</b></p>" : "") + "</div>" : "");
    }
    function render() {
      const h = ui.step(1, 1, "කඳන් උස මැනීම", "8.1 රූපයේ පරිදි හෙයාර් උපකරණයේ බාහු ජල හා ද්‍රව බීකරවල ගිලෙන සේ සකසා ඇත. කලිපය විවෘත කර මුඛයෙන් හෝ සිරින්ජයෙන් වාතය උරා ඉවත් කර ජල කඳක් හා ද්‍රව කඳක් සාදා (අඩු ඝනත්වය ඇති ද්‍රව කඳ උපරිම උසට පැමිණෙන තෙක්) කලිපය වසන්න. සමචතුරස්‍රයේ උදව්වෙන් පරිමාණ භාවිතයෙන් ජල කඳේ උස h<sub>w</sub> හා ද්‍රව කඳේ උස h<sub>l</sub> මැන සටහන් කරන්න. කලිපය ටිකක් ලිහිල් කර නැවත තද කරමින් h<sub>w</sub> හා h<sub>l</sub> අගයන් කුලකයක් ලබා ගන්න.",
        '<div class="px-readout"><div><small>කලිපය</small><b>' + (S.clip ? "වසා ඇත" : "විවෘතයි") + '</b></div><div><small>ජල කඳ</small><b>' + hw().toFixed(0) + " cm පමණ</b></div></div>" +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxSuck"' + (S.busy ? " disabled" : "") + '>සිරින්ජයෙන් වාතය උරා කලිපය වසන්න</button><button type="button" class="px-btn wide" id="pxLoose"' + (S.busy || !S.clip ? " disabled" : "") + ">කලිපය ටිකක් ලිහිල් කර තද කරන්න</button></div>" +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec"' + (S.busy || !S.clip ? " disabled" : "") + ">h<sub>w</sub> හා h<sub>l</sub> මනින්න (" + ctx.results.all().length + ")</button></div>");
      ctx.pane.innerHTML = h + results(); just = 0; wire(); vis();
      const rows = ctx.results.all();
      ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: rows.map(r => [r.hl, r.hw]), color: "#1c7ed6", fit: "line" }], xLabel: "h_l / cm", yLabel: "h_w / cm", xRange: [0, 45], yRange: [0, 50] });
    }
    function wire() {
      const pane = ctx.pane; wireClear(ctx, render);
      on(pane, "#pxSuck", async () => { S.busy = true; S.clip = false; render(); const p0 = S.dp; await st.tween(1400, k => { S.dp = p0 + (44 - p0) * k; vis(); }); S.clip = true; S.busy = false; render(); });
      on(pane, "#pxLoose", async () => { if (S.dp < 12) { ctx.hint("කඳන් ඉතා කෙටි ය. නැවත වාතය උරන්න.", 2400); return; } S.busy = true; render(); const p0 = S.dp; await st.tween(700, k => { S.dp = p0 - (5 + rnd(0, 1.5)) * k; vis(); }); S.busy = false; render(); });
      on(pane, "#pxRec", () => { if (ctx.results.all().some(r => Math.abs(r.hw - hw()) < 1)) { ctx.hint("කලිපය ටිකක් ලිහිල් කර කඳන්වල උස වෙනස් කරන්න", 2400); return; } just = Date.now(); ctx.results.add({ hw: rdv(hw()), hl: rdv(hl()), ts: just }); render(); });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     9 Weighted test tube
     ============================================================ */
  PX.register({ id: "float9", guide: guide9, build: build9 });
  function build9(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-float9", null);
    if (!d) { d = { rho: 1.09 + rnd(0, .04), dia: 2.48 + rnd(0, .05), M: 36 + rnd(0, 4), V: 2.8 + rnd(0, .5) }; PX.store.set("px-float9", d); }
    const A = Math.PI * d.dia * d.dia / 4, lOf = m => (d.M + m) / (d.rho * A) - d.V / A;
    const S = { prep: false, m: 0, dia: [], busy: false };
    const U = 1.4;
    const jar = R.beaker(0, 0, 0, 4.6, 26, .9, 0xd6ecff);
    const liqTop = .1 + 26 * .9;
    const tb = new T.Group(); R.scene.add(tb);
    const tg = new T.Mesh(new T.CylinderGeometry(d.dia / 2 * U, d.dia / 2 * U, 16 * U, 24, 1, true), R.glass(.6)); tg.position.y = 8 * U; tb.add(tg);
    const tbB = new T.Mesh(new T.SphereGeometry(d.dia / 2 * U, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), R.glass(.6)); tb.add(tbB);
    const shot = new T.Mesh(new T.SphereGeometry(d.dia / 2 * U * .9, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new T.MeshStandardMaterial({ color: 0x5b6068, metalness: .6, roughness: .5 })); tb.add(shot);
    const wax = new T.Mesh(new T.CylinderGeometry(d.dia / 2 * U * .95, d.dia / 2 * U * .95, .6, 20), new T.MeshStandardMaterial({ color: 0xf3ead2, roughness: .8 })); wax.position.y = .3; tb.add(wax);
    const strip = new T.Mesh(new T.PlaneGeometry(.9, 15 * U), new T.MeshBasicMaterial({ map: ruler(R, 15), transparent: true })); strip.position.set(0, 7.5 * U + .6, d.dia / 2 * U - .15); tb.add(strip);
    const unitG = new T.Group(); tb.add(unitG);
    st.label("සෝඩියම් ක්ලෝරයිඩ් ද්‍රාවණය", new T.Vector3(-9, 12, 0), "tag");
    camSet(st, { all: { theta: 0, phi: 1.35, dist: st.camera.aspect < .9 ? 62 : 46, target: new T.Vector3(0, 16, 0) }, tube: { theta: 0, phi: 1.5, dist: 18, target: new T.Vector3(0, liqTop, 0) } }, "all");
    ctx.views([["all", "සියල්ල"], ["tube", "පරිමාණය"]], "all", k => st.fly(k === "all" ? { theta: 0, phi: 1.35, dist: st.camera.aspect < .9 ? 62 : 46, target: new T.Vector3(0, 16, 0) } : { theta: 0, phi: 1.5, dist: 18, target: new T.Vector3(0, liqTop, 0) }));
    let bob = 0;
    const vis = () => { tb.visible = S.prep; const l = lOf(S.m); tb.position.set(0, liqTop - .6 - l * U, 0); while (unitG.children.length) R.kit.dispose(unitG.children[0]); for (let i = 0; i < S.m / 5; i++) { const u = new T.Mesh(new T.CylinderGeometry(.8, .8, .45, 16), new T.MeshStandardMaterial({ color: 0xc9a24a, metalness: .8 })); u.position.y = .9 + i * .5; unitG.add(u); } st.invalidate(); };
    const rdl = () => Math.round((lOf(S.m) + rnd(-.03, .03)) * 10) / 10;
    let just = 0;
    function results() {
      const rows = ctx.results.all(), fit = rows.length >= 3 ? ui.linfit(rows.map(r => [r.m, r.l])) : null, dm = S.dia.length >= 3 ? S.dia.reduce((a, b) => a + b, 0) / S.dia.length : null;
      return '<div class="px-tbl"><h4>9.1 වගුව' + clearBtn(rows) + "</h4>" + (rows.length ? '<div class="px-tw"><table><thead><tr><th>m / g</th>' + rows.map(r => "<th>" + r.m + "</th>").join("") + "</tr></thead><tbody><tr><td>l / cm</td>" + rows.map(r => "<td" + (r.ts === just ? ' class="new"' : "") + ">" + r.l.toFixed(1) + "</td>").join("") + "</tr></tbody></table></div>" : '<div class="px-empty">ස්කන්ධ ඒකක එක් කරමින් l සටහන් කරන්න.</div>') +
        (S.dia.length ? '<p class="px-tip">9.2 වගුව · නළයේ බාහිර විෂ්කම්භය: ' + S.dia.map(x => x.toFixed(2)).join(", ") + " cm" + (dm ? " ⇒ මධ්‍යන්‍යය " + dm.toFixed(3) + " cm" : "") + "</p>" : "") + "</div>" +
        (rows.length >= 2 ? '<div class="px-graph"><h4>l එදිරියෙන් m</h4><canvas id="pxPlot" width="640" height="440"></canvas>' + (fit ? "<p>අනුක්‍රමණය G = " + fit.m.toFixed(4) + " cm g⁻¹" + (dm ? ' ⇒ ρ = 4 / (πd²G) ⇒ <b class="px-good">ρ = ' + (4 / (Math.PI * dm * dm * fit.m)).toFixed(3) + " g cm⁻³ = " + (4000 / (Math.PI * dm * dm * fit.m)).toFixed(0) + " kg m⁻³</b>" : " — d ද මනින්න.") + "</p>" : "") + "</div>" : "");
    }
    function render() {
      let h;
      if (!S.prep) h = ui.step(1, 2, "නළය සකස් කිරීම", "ද්‍රවයේ සිරස්ව පාවීමට අවශ්‍ය අවම ඊයම් බෝල ප්‍රමාණය තාපාංක නළයට දමන්න. ඊයම් බෝල සම්පූර්ණයෙන් වැසෙන තෙක් (නළයේ අර්ධ ගෝලාකාර කොටස පිරෙන සේ) ඉටි වත් කරන්න. පරිමාණයේ ශුන්‍යය සිලින්ඩරාකාර කොටසේ පහළ කෙළවරින් ආරම්භ වන සේ කඩදාසි තීරුව නළයේ ඇතුළත බිත්තියට අලවන්න. උස භාජනය ද්‍රවයෙන් (සෝඩියම් ක්ලෝරයිඩ්) පුරවන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxPrep">නළය සකසා ද්‍රවයේ පාවීමට තබන්න</button></div>');
      else h = ui.step(2, 2, "m හා l පාඨාංක", "නළය ද්‍රවයේ සිරස්ව පාවීමට සලස්වා, ද්‍රවයේ ගිලී ඇති නළයේ දිග l සටහන් කරන්න. නළයට එක් ස්කන්ධ ඒකකයක් (m) දමා අනුරූප l සටහන් කරන්න. m වැඩි කරමින් අගයන් හයක් පමණ ලබා ගන්න. ව’නියර කැලිපරයෙන් නළයේ ස්ථාන තුනක, එක් එක් ස්ථානයේ එකිනෙකට ලම්බක පාඨාංක දෙක බැගින් ගෙන බාහිර විෂ්කම්භය මනින්න.",
        '<div class="px-readout"><div><small>නළය තුළ එක් කළ ස්කන්ධය m</small><b>' + S.m + ' g</b></div><div><small>ගිලී ඇති දිග l</small><b>' + (Math.round(lOf(S.m) * 10) / 10).toFixed(1) + " cm</b></div></div>" +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxAdd"' + (S.m >= 30 ? " disabled" : "") + '>+ 5 g ඒකකයක් දමන්න</button><button type="button" class="px-btn pri wide" id="pxRec">m හා l සටහන් කරන්න</button></div>' +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxDia"' + (S.dia.length >= 6 ? " disabled" : "") + ">වර්නියරයෙන් විෂ්කම්භය (" + S.dia.length + "/6)</button></div>" + '<p class="px-tip">ඉඟිය: “පරිමාණය” දසුනෙන් ද්‍රව මට්ටමේ පාඨාංකය බලන්න.</p>');
      ctx.pane.innerHTML = h + results(); just = 0; wire(); vis();
      const rows = ctx.results.all();
      ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: rows.map(r => [r.m, r.l]), color: "#7048e8", fit: "line" }], xLabel: "m / g", yLabel: "l / cm", xRange: [0, 35], yRange: [0, 15] });
    }
    function wire() {
      const pane = ctx.pane; wireClear(ctx, render, () => { S.m = 0; S.dia = []; });
      on(pane, "#pxPrep", () => { S.prep = true; render(); });
      on(pane, "#pxAdd", () => { S.m += 5; render(); });
      on(pane, "#pxRec", () => { if (ctx.results.all().some(r => r.m === S.m)) { ctx.hint("මෙම m අගය දැනටමත් ඇත. තවත් ඒකකයක් දමන්න.", 2400); return; } just = Date.now(); ctx.results.add({ m: S.m, l: rdl(), ts: just }); render(); });
      on(pane, "#pxDia", () => { S.dia.push(Math.round((d.dia + rnd(-.01, .01)) * 100) / 100); render(); });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     Guides (NIE A/L Physics Practical Handbook, Experiments 5–9), in Sinhala
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) භෞතික විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  function guide5() {
    return SRC + "5</div><h3>බල සමාන්තරාස්‍ර නියමය සත්‍යාපනය කිරීම සහ එය භාවිතයෙන් දෙන ලද වස්තුවක ස්කන්ධය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>බල සමාන්තරාස්‍ර උපකරණය, ස්කන්ධය නොදන්නා වස්තුවක් (කුඩා ගලක් හෝ වීදුරු මූඩියක්), දන්නා භාර තුනක්, සමචතුරස්‍රයක් හෝ කෙටි තල දර්පණ තීරුවක්, අර්ධ මීටර කෝදුවක්, අල්පෙනෙති, A4 සුදු කඩදාසියක් සහ ත්‍රිදණ්ඩ තුලාවක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p><b>බල සමාන්තරාස්‍ර නියමය සත්‍යාපනය:</b> සුදුසු පරිමාණයක් භාවිතයෙන් OABC සමාන්තරාස්‍රය ගොඩනැගූ පසු, OC විකර්ණයේ දිග හා පරිමාණ අගයේ ගුණිතය w₃ භාරයේ අගයට සමාන නම් හා OC විකර්ණය සිරස්ව පවතී නම් බල සමාන්තරාස්‍ර නියමය සත්‍යාපනය වේ.</p><p><b>වස්තුවක ස්කන්ධය (w₃′ භාරය) සෙවීම:</b> OA′C′B′ සමාන්තරාස්‍රය සුදුසු පරිමාණයකින් ගොඩනැගූ පසු, OC′ විකර්ණයේ දිග හා පරිමාණ අගයේ ගුණිතය w₃′ හි ස්කන්ධයේ අගයට සමාන වේ.</p>" +
      "<h4>ක්‍රමය</h4><p>කඩදාසිය පුවරුවට සවි කරන්න. w₁, w₂ හා w₃ භාර තුලා තැටි මත තබන්න. මැද භාරය මඳක් පහළට ඇද නිදහස් කර එය මුල් පිහිටීමට නැවත පැමිණේ දැයි පරීක්ෂා කරන්න. සමචතුරස්‍රය තන්තුවලට ලම්බකව තබා හෝ තල දර්පණ තීරුව තන්තුව යටින් තබා තන්තුව එහි ම ප්‍රතිබිම්බය වසන තෙක් සකසා, එක් එක් තන්තුවේ ප්‍රක්ෂේපණය කඩදාසිය මත තිත් දෙකකින් සලකුණු කරන්න. කඩදාසිය පුවරුවෙන් ඉවත් කර තිත් හරහා රේඛා අඳින්න. තැටිවල ස්කන්ධ මැන අදාළ භාරවලට එකතු කරන්න. සුදුසු පරිමාණයක් තෝරා w₁ හා w₂ හි අගයන්ට සමානුපාතික දිගින් OA හා OB අඳින්න. OACB සමාන්තරාස්‍රය සම්පූර්ණ කර OC විකර්ණයේ දිග මනින්න. ඉහත සිද්ධාන්තයට අනුව බල සමාන්තරාස්‍ර නියමයේ වලංගුභාවය තහවුරු කරන්න.</p><p>w₂ භාරය ඉවත් කර දී ඇති වස්තුව (w භාරය) එම තැටිය මත තබන්න. පෙර පරිදි පරීක්ෂණය නැවත කර, එම පරිමාණයම භාවිතයෙන් OA′B′C′ සමාන්තරාස්‍රය ගොඩනගා OC′ විකර්ණයේ දිග මනින්න. සිද්ධාන්තයට අනුව දී ඇති වස්තුවේ ස්කන්ධය අපෝහනය කරන්න.</p><p class=\"warn\">සටහන: අත්පොතේ සිද්ධාන්තයට අනුව (OC′ × පරිමාණය = w₃′ හි ස්කන්ධය) මෙම පරීක්ෂණාගාරයේ දී වස්තුව මැද තැටිය මත w₃′ ලෙස තබනු ලැබේ.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><p>භාවිත කළ පරිමාණය = ......; OC විකර්ණයේ දිග = ...... cm; OC′ විකර්ණයේ දිග = ...... cm. සිද්ධාන්තයට අනුව වස්තුවේ ස්කන්ධය ගණනය කරන්න.</p>" +
      "<h4>ප්‍රතිඵලය</h4><p>පළමු පරීක්ෂණයේ ප්‍රතිඵලවලින් බල සමාන්තරාස්‍ර නියමය තහවුරු කරන්න. දෙවන පරීක්ෂණයේ ප්‍රතිඵලයෙන් ලැබුණු දී ඇති වස්තුවේ ස්කන්ධය සටහන් කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>තුලාවක් භාවිතයෙන් වස්තුවේ ස්කන්ධය මැන, පරීක්ෂණයෙන් ලැබුණු අගයේ ප්‍රතිශත දෝෂය සොයන්න. අපගමනයක් ඇත්නම් හේතු දක්වන්න.</p>" +
      "<h4>සටහන</h4><p><b>බල සමාන්තරාස්‍ර නියමය:</b> ලක්ෂ්‍යයක් මත ක්‍රියා කරන බල දෙකක් විශාලත්වයෙන් හා දිශාවෙන් සමාන්තරාස්‍රයක යාබද පාද දෙකකින් නිරූපණය කළ හැකි නම්, එම බල දෙකේ සම්ප්‍රයුක්තය විශාලත්වයෙන් හා දිශාවෙන් එම කෝණ ලක්ෂ්‍යය හරහා යන සමාන්තරාස්‍රයේ විකර්ණයෙන් නිරූපණය වේ.</p><p>සමාන්තරාස්‍ර නියම උපකරණයේ තැටි මත භාර තැබූ පසු ඝර්ෂණය පරීක්ෂා කිරීමට මැද තැටියේ භාරය පහළට ඇද නිදහස් කෙරේ. තැටිය මුල් පිහිටීමට නැවත නොපැමිණේ නම් ඝර්ෂණය ඇති බව පෙන්වන අතර ලිහිසි තෙලක් යෙදීමෙන් එය අවම කළ හැකි ය. තන්තුවලට බරක් ඇත්නම් ඒවායේ බර අදාළ භාරවලට එකතු වී ප්‍රතිඵලවල නිරවද්‍යතාව අඩු වේ; තන්තු බර රහිත වීම පරීක්ෂණයේ ප්‍රතිඵලවල නිරවද්‍යතාවට උපකාරී වේ.</p>";
  }
  function guide6() {
    return SRC + "6</div><h3>ඝූර්ණ පිළිබඳ මූලධර්මය භාවිතයෙන් වස්තුවක ස්කන්ධය නිර්ණය කිරීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>මීටර කෝදුවක්, පිහි දාරයක්, 50 g භාරයක්, වීදුරු මූඩියක් හෝ කුඩා ගලක් (ස්කන්ධය 50 g පමණ), නූල් කැබැල්ලක් සහ ලී කුට්ටියක් (3\" × 4\").</p>" +
      "<h4>සිද්ධාන්තය</h4><p>m₀g — දන්නා භාරය; mg — නොදන්නා වස්තුවේ බර. සමතුලිත පිහිටීමේ දී, ඝූර්ණ මූලධර්මයට අනුව,</p><div class=\"eq\">m₀g × y = mg × x &nbsp;⇒&nbsp; y = (m/m₀) x</div><p>x ට එදිරිව y ප්‍රස්තාරයේ අනුක්‍රමණය = m/m₀ ⇒ m = අනුක්‍රමණය × m₀</p>" +
      "<h4>ක්‍රමය</h4><p>පිහි දාරය ආධාරකය මත තබා එය මත මීටර කෝදුව තිරස්ව සමතුලිත කරන්න. 6.1 රූපයේ පරිදි දන්නා ස්කන්ධය m₀ හා නොදන්නා ස්කන්ධය m පිහි දාරයේ ප්‍රතිවිරුද්ධ පැතිවලින් එල්ලා, x දිග තෝරා ගත් අගයක තබාගෙන කෝදුව තිරස්ව සමතුලිත වන තෙක් y දිග සකසන්න. x හා y හි අගයන් මනින්න. පාඨාංකවල හොඳ ව්‍යාප්තියක් ලැබෙන සේ x හි තෝරාගත් තවත් අගයන් පහක් සඳහා පරීක්ෂණය නැවත කරන්න. පාඨාංක 6.1 වගුවේ ඇතුළත් කරන්න. පාඨාංක ගන්නා විට පිහි දාරය මත කෝදුවේ සමතුලිත ලක්ෂ්‍යය මුල් පිහිටීමේ ම නොවෙනස්ව තබා ගැනීමට සැලකිලිමත් වන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>x (cm)</th><td></td></tr><tr><th>y (cm)</th><td></td></tr></table><p>x ට එදිරිව y ප්‍රස්තාරගත කරන්න. ප්‍රස්තාරයේ අනුක්‍රමණය ගණනය කර සිද්ධාන්තය භාවිතයෙන් දී ඇති වස්තුවේ ස්කන්ධය සොයන්න.</p>" +
      "<h4>ප්‍රතිඵලය</h4><p>පරීක්ෂණයේ ප්‍රතිඵලවලින් ලැබුණු වස්තුවේ ස්කන්ධය සටහන් කරන්න.</p><h4>සාකච්ඡාව</h4><p>තුලාවක් භාවිතයෙන් වස්තුවේ ස්කන්ධය මැන පරීක්ෂණාත්මක අගයේ ප්‍රතිශත දෝෂය ගණනය කරන්න. අපගමනයක් ඇත්නම් හේතු සහිතව පැහැදිලි කරන්න.</p>";
  }
  function guide7() {
    return SRC + "7</div><h3>U නළය භාවිතයෙන් ද්‍රවයක සාපේක්ෂ ඝනත්වය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>U නළයක්, අර්ධ මීටර කෝදු දෙකක්, පොල් තෙල්, ජලය, කලම්ප ආධාරක සහ සමචතුරස්‍රයක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>පොදු අතුරු මුහුණතේ මට්ටමේ සිට ජල කඳේ උස h<sub>w</sub> ද, ද්‍රව කඳේ උස h<sub>l</sub> ද, ජලයේ හා ද්‍රවයේ ඝනත්ව පිළිවෙළින් ρ<sub>w</sub> හා ρ<sub>l</sub> ද, වායුගෝලීය පීඩනය p₀ ද නම්,</p>" +
      '<div class="eq">p₀ + h<sub>w</sub>ρ<sub>w</sub>g = p₀ + h<sub>l</sub>ρ<sub>l</sub>g &nbsp;⇒&nbsp; h<sub>w</sub> = (ρ<sub>l</sub>/ρ<sub>w</sub>) h<sub>l</sub></div><p>h<sub>l</sub> ට එදිරිව h<sub>w</sub> ප්‍රස්තාරයේ අනුක්‍රමණය = ρ<sub>l</sub>/ρ<sub>w</sub> = ද්‍රවයේ සාපේක්ෂ ඝනත්වය.</p>' +
      "<h4>ක්‍රමය</h4><p>U නළය ආධාරකයට සිරස්ව සවි කරන්න. සිරස් බාහු අසලින් අර්ධ මීටර කෝදු ආධාරකයට සවි කරන්න. U නළයේ එක් බාහුවකට ජලය (වැඩි ඝනත්වය ඇති ද්‍රවය) ප්‍රමාණයක් දමා, ඉන් පසු අනෙක් බාහුවට පොල් තෙල් ප්‍රමාණයක් දමන්න. සමචතුරස්‍රය භාවිතයෙන් ජල මාවකයට හා ද්‍රව මාවකයට අදාළ පාඨාංක (x හා y) ද, ඉන් පසු තෙල් / ජල අතුරු මුහුණතට අදාළ පාඨාංකය (z) ද නිවැරදිව ලබා ගන්න. පොල් තෙල් (අඩු ඝනත්වය ඇති) කුඩා ප්‍රමාණවලින් එහි බාහුවට එක් කරමින් x, y හා z පාඨාංක කුලක හයක් පමණ ලබා ගන්න. පාඨාංක 7.1 වගුවේ ඇතුළත් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>x (cm)</th><td></td></tr><tr><th>y (cm)</th><td></td></tr><tr><th>z (cm)</th><td></td></tr><tr><th>h<sub>l</sub> = (y − z) (cm)</th><td></td></tr><tr><th>h<sub>w</sub> = (x − z) (cm)</th><td></td></tr></table><p>h<sub>l</sub> ට එදිරිව h<sub>w</sub> ප්‍රස්තාරගත කරන්න. ප්‍රස්තාරයේ අනුක්‍රමණය ගණනය කර එයින් ද්‍රවයේ සාපේක්ෂ ඝනත්වය ලබා ගන්න.</p>" +
      "<h4>ප්‍රතිඵල</h4><p>පරීක්ෂණයේ ප්‍රතිඵල භාවිතයෙන් ද්‍රවයේ සාපේක්ෂ ඝනත්වයේ අගය අපෝහනය කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>ද්‍රව මාවකයේ පතුලට අදාළ පාඨාංකය නිවැරදිව නිර්ණය කිරීමට සමචතුරස්‍රය භාවිත කළ හැකි ය. අඩු ඝනත්වය ඇති ද්‍රවය (පොල් තෙල්) පළමුව U නළයට දැමුවහොත්, ජලය දමන විට පොල් තෙල් ජල මාවකය මතට ලිස්සා පරීක්ෂණාත්මක දෝෂ ඇති කරයි. එබැවින් වැඩි ඝනත්වය ඇති ද්‍රවය (ජලය) පළමුව U නළයට දැමිය යුතු ය.</p><h4>සටහන</h4><p>පොල් තෙල් දමන විට පොදු අතුරු මුහුණත U නළයේ වක්‍ර කොටසට ඇතුළු වීම වැළැක්වීමට සැලකිලිමත් විය යුතු ය.</p>";
  }
  function guide8() {
    return SRC + "8</div><h3>හෙයාර් උපකරණය භාවිතයෙන් ද්‍රවයක සාපේක්ෂ ඝනත්වය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>හෙයාර් උපකරණයක්, 15 cm පමණ ප්ලාස්ටික් සිරින්ජයක්, ජලය සහ කොපර් සල්ෆේට් ද්‍රාවණයක් හෝ වෙනත් සුදුසු ද්‍රාවණයක්, අර්ධ මීටර කෝදුවක් සහ සමචතුරස්‍රයක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>h<sub>w</sub> — බීකරයේ ජල මට්ටමට ඉහළින් ජල කඳේ උස; h<sub>l</sub> — බීකරයේ ද්‍රව මට්ටමට ඉහළින් ද්‍රව කඳේ උස; ρ<sub>w</sub> — ජලයේ ඝනත්වය; ρ<sub>l</sub> — ද්‍රවයේ ඝනත්වය. වායුගෝලීය පීඩනය p₀ හා නළයේ වාතයේ පීඩනය p නම්,</p>" +
      '<div class="eq">p₀ = p + h<sub>w</sub>ρ<sub>w</sub>g = p + h<sub>l</sub>ρ<sub>l</sub>g &nbsp;⇒&nbsp; h<sub>w</sub> = (ρ<sub>l</sub>/ρ<sub>w</sub>) h<sub>l</sub></div><p>h<sub>l</sub> ට එදිරිව h<sub>w</sub> ප්‍රස්තාරයේ අනුක්‍රමණය = ρ<sub>l</sub>/ρ<sub>w</sub> = ද්‍රවයේ සාපේක්ෂ ඝනත්වය.</p>' +
      "<h4>ක්‍රමය</h4><p>8.1 රූපයේ පරිදි හෙයාර් උපකරණයේ බාහුවල කෙළවර ජල හා ද්‍රව බීකරවල ගිලෙන සේ සකසන්න. කලිපය විවෘත කර, මුඛයෙන් හෝ සිරින්ජයෙන් වාතය උරා ඉවත් කර අදාළ බාහුවල ජල කඳක් හා ද්‍රව කඳක් සාදා (අඩු ඝනත්වය ඇති ද්‍රව කඳ උපරිම උසට පැමිණෙන තෙක්) කලිපය වසන්න. එක් එක් දර්ශකයේ තුඩ අදාළ ද්‍රව මට්ටම ස්පර්ශ කරන තෙක් සකසන්න. සමචතුරස්‍රයේ උදව්වෙන් හා පරිමාණ භාවිතයෙන් ජල කඳේ උස h<sub>w</sub> හා ද්‍රව කඳේ උස h<sub>l</sub> මැන සටහන් කරන්න. කලිපය මඳක් ලිහිල් කරමින් හා නැවත තද කරමින් h<sub>w</sub> හා h<sub>l</sub> අගයන් කුලකයක් ලබා ගෙන 8.1 වගුවේ සටහන් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>ජල කඳේ උස (cm)</th><td></td></tr><tr><th>ද්‍රව කඳේ උස (cm)</th><td></td></tr></table><p>h<sub>l</sub> ට එදිරිව h<sub>w</sub> ප්‍රස්තාරගත කරන්න. ප්‍රස්තාරයේ අනුක්‍රමණය ගණනය කර එය භාවිතයෙන් ද්‍රවයේ සාපේක්ෂ ඝනත්වය ලබා ගන්න.</p>" +
      "<h4>නිගමනය</h4><p>පරීක්ෂණාත්මක ප්‍රතිඵලවලින් ලැබුණු ද්‍රවයේ සාපේක්ෂ ඝනත්වයේ අගය නිගමනය කරන්න.</p><h4>සාකච්ඡාව</h4><p>ද්‍රව කඳන්වල උස නිවැරදිව මැනීමට සරල මිනුම් උපකරණ භාවිත කරන ක්‍රමවේදය සඳහන් කරන්න.</p>" +
      "<h4>සටහන</h4><p>දර්ශක සහිත හෙයාර් උපකරණයක් මෙම පරීක්ෂණයට භාවිත කරයි නම් සිද්ධාන්තය මෙන්ම පාඨාංක ලබා ගන්නා ක්‍රමය ද ඊට අනුව වෙනස් කළ යුතු ය. ජල හා ද්‍රව කඳන් නිශ්චල වූ පසු දර්ශකවල තුඩු බීකරවල ජල හා ද්‍රව පෘෂ්ඨ ස්පර්ශ වන සේ සකසා, එක් එක් දර්ශකයේ තුඩේ සිට ජල කඳේ උස h′<sub>w</sub> හා ද්‍රව කඳේ උස h′<sub>l</sub> මනින්න. එවිට (h′<sub>w</sub> + x₁)ρ<sub>w</sub> = (h′<sub>l</sub> + x₂)ρ<sub>l</sub> වන අතර h′<sub>l</sub> ට එදිරිව h′<sub>w</sub> ප්‍රස්තාරයේ අනුක්‍රමණය = ρ<sub>l</sub>/ρ<sub>w</sub> = ද්‍රවයේ සාපේක්ෂ ඝනත්වය වේ.</p>";
  }
  function guide9() {
    return SRC + "9</div><h3>බර යෙදූ පරීක්ෂා නළයක් භාවිතයෙන් ද්‍රවයක ඝනත්වය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>තාපාංක නළයක්, උස භාජනයක්, ස්කන්ධ ඒකක කිහිපයක්, ව’නියර කැලිපරයක්, මිලිමීටරවලින් සලකුණු කළ ප්‍රස්තාර කඩදාසි තීරුවක්, සෝඩියම් ක්ලෝරයිඩ් ද්‍රාවණයක් ප්‍රමාණවත් තරම්, ඊයම් බෝල / කුඩා යකඩ බෝල (බයිසිකල්) සහ ඉටි ස්වල්පයක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>V — නළයේ ඉටියෙන් පිරුණු කොටසේ පරිමාව; M — නළයේ හා එහි අන්තර්ගතයේ ස්කන්ධය; A — නළයේ සිලින්ඩරාකාර කොටසේ බාහිර හරස්කඩ වර්ගඵලය; m — නළයට ඇතුළු කළ අමතර ස්කන්ධය; ρ — ද්‍රවයේ ඝනත්වය; l — නළය ද්‍රවයේ පාවෙන විට ද්‍රවයේ ගිලී ඇති සිලින්ඩරාකාර කොටසේ දිග (ඉටි මට්ටමට ඉහළින්). ප්ලාවන මූලධර්මයට අනුව,</p>" +
      '<div class="eq">(M + m)g = (V + Al)ρg &nbsp;⇒&nbsp; l = (1/Aρ) m + (1/A)(M/ρ − V)</div><p>l ට එදිරිව m ප්‍රස්තාරයේ අනුක්‍රමණය G නම් G = 1/Aρ. නළයේ බාහිර විෂ්කම්භය d නම් A = πd²/4, එබැවින් ρ = 4/(πd²G).</p>' +
      "<h4>ක්‍රමය</h4><p>නළය ද්‍රවයේ සිරස්ව පාවීමට අවශ්‍ය අවම ඊයම් බෝල ප්‍රමාණය දමන්න. ඊයම් බෝල සම්පූර්ණයෙන් වැසෙන තෙක් නළයට ඉටි වත් කරන්න (නළයේ ගෝලාකාර කොටස ඉටියෙන් පිරිය යුතු ය). පරිමාණයේ ශුන්‍යය සිලින්ඩරාකාර කොටසේ පහළ කෙළවරින් ආරම්භ වන සේ කඩදාසි තීරුව ඇතුළත බිත්තියට අලවන්න (9.1 රූපය). උස භාජනය ද්‍රවයෙන් (සෝඩියම් ක්ලෝරයිඩ්) පුරවා, නළය එහි සිරස්ව පාවීමට සලස්වා, ද්‍රවයේ ගිලී ඇති නළයේ දිග l සටහන් කරන්න. නළයට එක් ස්කන්ධ ඒකකයක් (m) ඇතුළු කර අනුරූප l අගය සටහන් කරන්න. m වැඩි කරමින් අගයන් හයක් පමණ ලබා ගෙන 9.1 වගුවේ සටහන් කරන්න. නළයේ වෙනස් ස්ථාන තුනක, එක් එක් ස්ථානයේ එකිනෙකට ලම්බක පාඨාංක තුන බැගින් ගනිමින් ව’නියර කැලිපරයෙන් නළයේ බාහිර විෂ්කම්භය මනින්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>m (g)</th><td></td></tr><tr><th>l (cm)</th><td></td></tr></table><p>9.2 වගුව: තෝරාගත් ස්ථානවල නළයේ බාහිර විෂ්කම්භය (cm) — (i), (ii), (iii) හා මධ්‍යන්‍යය. l ට එදිරිව m ප්‍රස්තාරගත කරන්න. ප්‍රස්තාරයේ අනුක්‍රමණය ගණනය කර සිද්ධාන්තයේ පැහැදිලි කළ පරිදි ද්‍රවයේ ඝනත්වය ගණනය කරන්න.</p>" +
      "<h4>ප්‍රතිඵලය</h4><p>ප්‍රතිඵල භාවිතයෙන් ද්‍රවයේ ඝනත්වය සොයන්න.</p><h4>සාකච්ඡාව</h4><p>පරීක්ෂණයේ දී ලැබෙන ප්‍රතිඵලවල නිරවද්‍යතාව වැඩි කිරීමට ගත යුතු පූර්වෝපායන් සාකච්ඡා කරන්න.</p>" +
      "<h4>සටහන</h4><p>කුඩා අගයක සිට බර එක් කරමින්, නළයේ විවෘත කෙළවර ද්‍රව මට්ටමට පැමිණෙන තෙක් නළය ගිල්වීමට ඇතුළු කළ හැකි උපරිම ස්කන්ධය පළමුව නිර්ණය කරන්න. මෙම උපරිම ස්කන්ධය සමාන අගයන් හයකට බෙදා, වරකට එම අගයට සමාන ස්කන්ධයක් නළයට එක් කරමින් පාඨාංක ගන්න; එමඟින් පාඨාංකවල හොඳ ව්‍යාප්තියක් ලැබේ. නළය සිරස්ව පාවීමට ප්‍රමාණවත් ඊයම් බෝල දමා ඒවා සම්පූර්ණයෙන් වැසෙන සේ ඉටි වත් කෙරේ. 9.1 රූපයේ පරිදි නළයේ අර්ධ ගෝලාකාර කොටස සම්පූර්ණයෙන් පිරෙන සේ ඉටි වත් කිරීමට සැලකිලිමත් විය යුතු ය. පරීක්ෂණය සඳහා භාර පෙට්ටියක් භාවිත කරන විට එක් කළ භාර ඉවත් කිරීමට සිදු විය හැකි ය; සමාන ස්කන්ධ ඒකක සකස් කර ගැනීමෙන් මෙම අපහසුව මඟහරවා ගත හැකි ය.</p>";
  }
})();
