/* Lumen Practicals · Chemistry · Experiments 31 and 32 (NIE A/L Chemistry Practical Handbook, Unit 11)
   31: Effect of concentration on the rate of the reaction between Na2S2O3 and HNO3 (the disappearing "X").
   32: Order of the reaction between Fe3+ and I- with respect to Fe3+ (and I-), the iodine clock.

   Volumes are the handbook's own tables. The kinetics follow the accepted rate laws with a little
   run-to-run scatter so students find the orders from their own readings:
   31: rate = k[S2O3^2-]  (first order in thiosulfate, zero order in HNO3, acid in excess)
   32: rate = k[Fe3+][I-]^2 */
(function () {
  "use strict";
  const PX = window.PX;

  /* ============================================================
     A lab bench with beakers, measuring cylinders and pouring
     ============================================================ */
  function Bench(ctx) {
    const T = ctx.THREE, st = ctx.stage, kit = PX.kit(T), scene = st.scene;
    const benchTex = kit.canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#cfd5dc"; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = "rgba(40,50,60," + Math.random() * .05 + ")"; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
    benchTex.wrapS = benchTex.wrapT = T.RepeatWrapping; benchTex.repeat.set(4, 3);
    const bench = new T.Mesh(new T.BoxGeometry(110, 2, 60), new T.MeshStandardMaterial({ map: benchTex, roughness: .55 }));
    bench.position.set(4, -1, 0); scene.add(bench);
    const wall = new T.Mesh(new T.PlaneGeometry(140, 70), new T.MeshStandardMaterial({ color: 0xe8ebf0, roughness: .9 }));
    wall.position.set(4, 34, -26); scene.add(wall);

    const glassMat = op => new T.MeshPhysicalMaterial({ color: 0xf2fbff, transparent: true, opacity: (op || .18) * .7, roughness: .04, metalness: 0, envMapIntensity: 1.1, clearcoat: 1, clearcoatRoughness: .04, side: T.DoubleSide, depthWrite: false });
    const liquidMat = (color, op) => kit.liquidFx(new T.MeshPhysicalMaterial({ color, transparent: true, opacity: op == null ? .45 : op, roughness: .1, metalness: 0, envMapIntensity: 1.1, depthWrite: false, side: T.DoubleSide }));

    /** A beaker (radius r, height h) with liquid you can fill, colour and cloud. */
    function beaker(x, z, r, h, name) {
      const g = new T.Group(); g.position.set(x, 0, z);
      const prof = [[0, .05], [r - .1, .05], [r, .18], [r, h], [r + .25, h + .25]].map(p => new T.Vector2(p[0], p[1]));
      const gl = new T.Mesh(new T.LatheGeometry(prof, 40), glassMat(.17)); gl.renderOrder = 6; g.add(gl);
      // graduation marks
      const tick = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75, depthWrite: false });
      for (let k = 1; k <= 4; k++) { const m = new T.Mesh(new T.BoxGeometry(.7, .04, .02), tick); m.position.set(0, k * h / 5, r + .01); m.renderOrder = 7; g.add(m); }
      const mat = liquidMat(0xeaf6ff, .38);
      const body = new T.Mesh(new T.CylinderGeometry(r - .06, r - .06, 1, 40, 1, true), mat); body.renderOrder = 3;
      const top = new T.Mesh(new T.CircleGeometry(r - .06, 40), mat); top.rotation.x = -Math.PI / 2; top.renderOrder = 4;
      const bottom = new T.Mesh(new T.CircleGeometry(r - .06, 40), mat); bottom.rotation.x = -Math.PI / 2; bottom.position.y = .07; bottom.renderOrder = 3;
      g.add(body, top, bottom);
      const sh = kit.shadow(r * 3.2, r * 3.2, .22); sh.position.y = .02; g.add(sh);
      scene.add(g);
      const b = {
        g, r, h, vol: 0, mat,
        mouth: () => new T.Vector3(g.position.x, h + .4, g.position.z),
        set(v) { b.vol = Math.max(0, v); const hh = Math.max(.001, b.vol / (Math.PI * (r - .06) * (r - .06))); const on = b.vol > .05; body.visible = top.visible = bottom.visible = on; body.scale.y = hh; body.position.y = .07 + hh / 2; top.position.y = .07 + hh; st.invalidate(); },
        color(hex, op) { mat.color.set(hex); if (op != null) mat.opacity = op; st.invalidate(); }
      };
      if (name) b.label = st.label(name, new T.Vector3(x, h + 2.2, z), "tag");
      return b;
    }

    /** A 50 cm3 measuring cylinder with a label; set(v) shows the liquid level. */
    function cylinder(x, z, color, name, ly) {
      const g = new T.Group();
      const prof = [[0, .05], [1.25, .05], [1.3, .15], [1.3, 17.6], [1.55, 17.9]].map(p => new T.Vector2(p[0], p[1]));
      const gl = new T.Mesh(new T.LatheGeometry(prof, 28), glassMat(.2)); gl.position.y = .6; gl.renderOrder = 7; g.add(gl);
      const ft = new T.Mesh(new T.CylinderGeometry(2.4, 2.6, .6, 6), new T.MeshStandardMaterial({ color: 0x334155, roughness: .5 })); ft.position.y = .3; g.add(ft);
      const scaleTex = kit.canvasTex(64, 512, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = "rgba(15,23,42,.85)"; for (let i = 0; i <= 50; i++) { const y = h - 8 - i * (h - 16) / 50; c.fillRect(0, y, i % 10 === 0 ? 40 : i % 5 === 0 ? 28 : 16, i % 10 === 0 ? 3 : 2); } });
      const sc = new T.Mesh(new T.CylinderGeometry(1.31, 1.31, 16.4, 20, 1, true, -0.5, 1.0), new T.MeshBasicMaterial({ map: scaleTex, transparent: true, depthWrite: false }));
      sc.position.y = .7 + 8.4; sc.renderOrder = 8; g.add(sc);
      const liq = new T.Mesh(new T.CylinderGeometry(1.24, 1.24, 1, 24), liquidMat(color, .55)); liq.renderOrder = 3; liq.visible = false; g.add(liq);
      g.userData.set = v => { const hh = v / 50 * 16.2; liq.visible = v > .05; liq.scale.y = Math.max(.001, hh); liq.position.y = .75 + hh / 2; st.invalidate(); };
      g.add(kit.shadow(6, 6, .2));
      g.position.set(x, 0, z); scene.add(g);
      g.userData.color = color;
      g.userData.label = st.label(name, new T.Vector3(x, ly || 20.4, z), "tag");
      g.userData.home = g.position.clone();
      return g;
    }

    /**
     * Liquid that really fills its vessel. prof = inside radius against height [[r, y], ...].
     * slice(y0, y1): a level layer; tilt(vol, a): the vessel leans by a, the surface stays level; angle(vol): the lean at which vol just reaches the lip.
     */
    function fluid(mat, prof) {
      const N = 40, ROW = 20, lo = prof[0][1], H = prof[prof.length - 1][1], RL = prof[prof.length - 1][0], R = Math.max(...prof.map(p => p[0]));
      const rOf = y => { if (y <= lo) return prof[0][0]; for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const a = prof[i - 1], b = prof[i]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1] || 1); } return RL; };
      const cum = [0], CN = 200; for (let i = 1; i <= CN; i++) { const q = rOf(lo + (H - lo) * (i - .5) / CN); cum.push(cum[i - 1] + Math.PI * q * q * (H - lo) / CN); }
      const volAt = y => { const s = Math.min(CN, Math.max(0, (y - lo) / (H - lo) * CN)), i = Math.min(CN - 1, Math.floor(s)); return cum[i] + (cum[i + 1] - cum[i]) * (s - i); };
      const hAt = v => { let a = lo, b = H; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (volAt(m) < v) a = m; else b = m; } return (a + b) / 2; };
      const mesh = new T.Mesh(new T.BufferGeometry(), mat); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.visible = false;
      const cs = [], sn = []; for (let j = 0; j < N; j++) { cs.push(Math.cos(j / N * Math.PI * 2)); sn.push(Math.sin(j / N * Math.PI * 2)); }
      const make = (rings, gaps) => { const g = new T.BufferGeometry(), ix = []; g.setAttribute("position", new T.BufferAttribute(new Float32Array(rings * N * 3), 3)); for (let i = 0; i < rings - 1; i++) if (!gaps.includes(i)) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N; ix.push(a, a + N, b, b, a + N, b + N); } g.setIndex(ix); return g; };
      const done = g => { g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.attributes.normal.needsUpdate = true; if (mesh.geometry !== g) mesh.geometry = g; mesh.visible = true; st.invalidate(); };
      let gs = null, gt = null;
      // the top of the liquid as a height above every point of the floor: the level plane, or the wall where the glass closes in above it
      const wall = q => { let y = lo; for (let i = 0; i < prof.length; i++) if (prof[i][0] >= q - 1e-6) y = prof[i][1]; else if (i && prof[i - 1][0] > q) y = prof[i - 1][1] + (prof[i][1] - prof[i - 1][1]) * (prof[i - 1][0] - q) / (prof[i - 1][0] - prof[i][0]); return y; };
      const rad = []; for (let i = 0; i <= 14; i++) rad.push(R * i / 14); if (RL < R * .8) rad.push(RL, RL * 1.002); rad.sort((a, b) => a - b);
      const wl = rad.map(wall), area = rad.map((q, i) => { const a = i ? (rad[i - 1] + q) / 2 : 0, b = i < rad.length - 1 ? (rad[i + 1] + q) / 2 : R; return Math.PI * (b * b - a * a) / N; });
      const volOf = (d, tn) => { let v = 0; for (let i = 0; i < rad.length; i++) for (let j = 0; j < N; j++) v += Math.max(0, Math.min(d - rad[i] * cs[j] * tn, wl[i]) - lo) * area[i]; return v; };
      const f = {
        mesh, hAt, volAt, H,
        off() { mesh.visible = false; st.invalidate(); },
        slice(y0, y1) {
          if (y1 - y0 < .02) return f.off();
          gs = gs || make(ROW + 5, [1, ROW + 2]); const p = gs.attributes.position.array; let n = 0;
          const ring = (q, y) => { for (let j = 0; j < N; j++) { p[n++] = q * cs[j]; p[n++] = y; p[n++] = -q * sn[j]; } };
          ring(.001, y0); ring(rOf(y0), y0); for (let i = 0; i <= ROW; i++) { const y = y0 + (y1 - y0) * i / ROW; ring(rOf(y), y); } ring(rOf(y1), y1); ring(.001, y1); done(gs);
        },
        tilt(vol, a) {
          if (vol < .05) return f.off();
          const tn = Math.tan(a); let x = lo - R * Math.abs(tn) - 1, y = H + R * Math.abs(tn) + 1; for (let i = 0; i < 22; i++) { const m = (x + y) / 2; if (volOf(m, tn) < vol) x = m; else y = m; }
          const d = (x + y) / 2, M = rad.length; gt = gt || make(M + 2, [M - 1]); const p = gt.attributes.position.array; let n = 0;
          for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { p[n++] = rad[i] * cs[j]; p[n++] = Math.max(lo, Math.min(d - rad[i] * cs[j] * tn, wl[i])); p[n++] = -rad[i] * sn[j]; }
          for (let j = 0; j < N; j++) { p[n++] = R * cs[j]; p[n++] = p[((M - 1) * N + j) * 3 + 1]; p[n++] = -R * sn[j]; } for (let j = 0; j < N; j++) { p[n++] = R * cs[j]; p[n++] = lo; p[n++] = -R * sn[j]; } done(gt);
        },
        angle(vol) { let a = 0, b = 1.56; for (let i = 0; i < 16; i++) { const m = (a + b) / 2, tn = Math.tan(m); if (volOf(H - RL * tn, tn) > vol) a = m; else b = m; } return (a + b) / 2; }
      };
      return f;
    }

    /** Pour from a vessel whose liquid is a fluid(): it leans just enough for the liquid to reach the lip. userData.tl = { f, per (volume units per cm3), start(), end() } */
    async function pourLevel(cyl, vessel, vol, color, onFlow, sp) {
      const tl = cyl.userData.tl, F = tl.f, U = vol * tl.per, home = cyl.position.clone(), LIP = cyl.userData.lip, m = vessel.mouth(), sg = LIP.x > 0 ? -1 : 1;
      const lipAt = new T.Vector3(m.x + .3 * sg, m.y + .9, m.z), full = F.angle(U), first = Math.min(.25, full * .7), lab = cyl.userData.label;
      const pose = a => { const c = Math.cos(a), s = Math.sin(a); return new T.Vector3(lipAt.x - (LIP.x * c - LIP.y * s), lipAt.y - (LIP.x * s + LIP.y * c), lipAt.z); };
      const lean = (a, u) => { cyl.rotation.z = a * sg; F.tilt(u, a * sg); }, p0 = pose(first * sg); p0.y += 5;       // comes in from above, so the glasses never touch
      if (lab) lab.visible(false); tl.start && tl.start();
      await st.tween(800 * sp, k => { lean(first * k, U); cyl.position.lerpVectors(home, p0, k); cyl.position.y += Math.sin(k * Math.PI) * 3; });
      await st.tween(600 * sp, k => { const a = first + (full - first) * k; lean(a, U); cyl.position.copy(pose(a * sg)); cyl.position.y += 5 * (1 - k); });
      const stream = new T.Mesh(new T.CylinderGeometry(.13, .09, 1, 10), liquidMat(color, .7)); stream.renderOrder = 4; scene.add(stream);
      const v0 = vessel.vol; let a = full;
      await st.tween((900 + vol * 20) * sp, k => {
        const u = U * (1 - k); if (u > .05) a = F.angle(u); lean(a, u); cyl.position.copy(pose(a * sg)); vessel.set(v0 + vol * k); if (onFlow) onFlow(k);
        const top = lipAt.y, end = vessel.level ? vessel.level() : m.y - 6; stream.position.set(lipAt.x - .15 * sg, (top + end) / 2, lipAt.z); stream.scale.y = Math.max(.05, top - end);
      }, k => k);
      kit.dispose(stream); F.off(); const last = a;
      await st.tween(500 * sp, k => { const q = last + (first - last) * k; cyl.rotation.z = q * sg; cyl.position.copy(pose(q * sg)); cyl.position.y += 5 * k; });
      await st.tween(700 * sp, k => { cyl.position.lerpVectors(p0, home, k); cyl.position.y += Math.sin(k * Math.PI) * 3; cyl.rotation.z = first * sg * (1 - k); });
      cyl.rotation.z = 0; cyl.position.copy(home); tl.end && tl.end(); if (lab) lab.visible(true);
    }

    /** Pour vol from a cylinder (or a beaker group) into a vessel; onFlow(k) runs while it pours. */
    async function pour(cyl, vessel, vol, color, onFlow, fast) {
      const sp = fast ? .6 : 1;
      if (cyl.userData.tl) return pourLevel(cyl, vessel, vol, color, onFlow, sp);
      cyl.userData.set && cyl.userData.set(vol);
      const home = cyl.position.clone();
      const LIP = cyl.userData.lip || new T.Vector3(-1.45, 18.5, 0);
      const m = vessel.mouth(), side = LIP.x > 0 ? -1 : 1, lipAt = new T.Vector3(m.x + .35 * side, m.y + 1.1, m.z);
      const pose = a => { const c = Math.cos(a), s = Math.sin(a); return new T.Vector3(lipAt.x - (LIP.x * c - LIP.y * s), lipAt.y - (LIP.x * s + LIP.y * c), lipAt.z); };
      const tilt = cyl.userData.tilt || [.35, 1.9, 2.2];
      const p0 = pose(tilt[0]);
      if (cyl.userData.label) cyl.userData.label.visible(false);
      await st.tween(700 * sp, k => { cyl.position.lerpVectors(home, p0, k); cyl.position.y += Math.sin(k * Math.PI) * 2; cyl.rotation.z = tilt[0] * k; });
      await st.tween(500 * sp, k => { const a = tilt[0] + k * (tilt[1] - tilt[0]); cyl.rotation.z = a; cyl.position.copy(pose(a)); });
      const stream = new T.Mesh(new T.CylinderGeometry(0.09, 0.07, 1, 8), new T.MeshPhysicalMaterial({ color, transparent: true, opacity: .55, roughness: .05, depthWrite: false }));
      stream.renderOrder = 4; scene.add(stream);
      const v0 = vessel.vol;
      await st.tween((900 + vol * 22) * sp, k => {
        const a = tilt[1] + k * (tilt[2] - tilt[1]); cyl.rotation.z = a; cyl.position.copy(pose(a));
        cyl.userData.set && cyl.userData.set(vol * (1 - k));
        vessel.set(v0 + vol * k);
        if (onFlow) onFlow(k);
        const topY = lipAt.y - .1, end = vessel.level ? vessel.level() : .07 + vessel.vol / (Math.PI * vessel.r * vessel.r);
        stream.position.set(lipAt.x - .1 * side, (topY + end) / 2, lipAt.z); stream.scale.y = Math.max(.05, topY - end);
      }, k => k);
      kit.dispose(stream);
      await st.tween(500 * sp, k => { const a = tilt[2] - k * (tilt[2] - tilt[0]); cyl.rotation.z = a; cyl.position.copy(pose(a)); });
      await st.tween(650 * sp, k => { cyl.position.lerpVectors(p0, home, k); cyl.position.y += Math.sin(k * Math.PI) * 2; cyl.rotation.z = tilt[0] * (1 - k); });
      cyl.rotation.z = 0; cyl.position.copy(home);
      if (cyl.userData.label) cyl.userData.label.visible(true);
    }
    return { T, st, kit, scene, glassMat, liquidMat, beaker, cylinder, pour, fluid };
  }

  PX.chemBench = Bench;                                      // shared with px-chem3.js

  /* ---------- shared: a run with a stopwatch at a chosen speed ---------- */
  const clock = t => { const m = Math.floor(t / 60), s = t - m * 60; return String(m).padStart(2, "0") + ":" + (s < 10 ? "0" : "") + s.toFixed(1); };
  function fitOrder(pts) {                       // slope of lg y vs lg x
    const xs = pts.map(p => Math.log10(p[0])), ys = pts.map(p => Math.log10(p[1])), n = xs.length;
    const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
    let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) * (xs[i] - mx); }
    return sxx ? sxy / sxx : 0;
  }
  const orderName = m => Math.abs(m) < .25 ? "ශූන්‍ය පෙළ (0)" : Math.abs(m - 1) < .25 ? "පළමු පෙළ (1)" : Math.abs(m - 2) < .3 ? "දෙවන පෙළ (2)" : "පෙළ ≈ " + m.toFixed(1);
  /** 1/t against volume for one or two series, with a fitted line or curve. */
  function plot(cv, series, xLabel) {
    if (!cv) return;
    const g = cv.getContext("2d"), css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue("--ink").trim() || "#14171f", muted = css.getPropertyValue("--muted").trim() || "#667085";
    const W = cv.width, H = cv.height, L = 78, R = 20, Tp = 20, B = 62;
    g.clearRect(0, 0, W, H);
    const all = series.flatMap(s => s.pts); if (!all.length) return;
    const x1 = Math.max(...all.map(p => p[0])) * 1.12, y1 = Math.max(...all.map(p => p[1])) * 1.15;
    const X = x => L + x / x1 * (W - L - R), Y = y => H - B - y / y1 * (H - Tp - B);
    g.strokeStyle = muted; g.globalAlpha = .25; g.lineWidth = 1.5;
    for (let i = 0; i <= 5; i++) { g.beginPath(); g.moveTo(L, Y(y1 * i / 5)); g.lineTo(W - R, Y(y1 * i / 5)); g.stroke(); }
    g.globalAlpha = 1; g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.moveTo(L, Tp); g.lineTo(L, H - B); g.lineTo(W - R, H - B); g.stroke();
    g.fillStyle = muted; g.font = "600 19px system-ui, sans-serif"; g.textAlign = "right"; g.textBaseline = "middle";
    for (let i = 0; i <= 5; i++) g.fillText((y1 * i / 5).toFixed(y1 < 10 ? 1 : 0), L - 8, Y(y1 * i / 5));
    g.textAlign = "center"; g.textBaseline = "top";
    for (let i = 0; i <= 5; i++) g.fillText((x1 * i / 5).toFixed(x1 < 5 ? 1 : 0), X(x1 * i / 5), H - B + 8);
    g.fillStyle = ink; g.font = "700 19px system-ui, sans-serif"; g.fillText(xLabel, (L + W - R) / 2, H - 28);
    g.save(); g.translate(20, (Tp + H - B) / 2); g.rotate(-Math.PI / 2); g.fillText("1/t / 10⁻³ s⁻¹", 0, -8); g.restore();
    series.forEach(s => {
      if (s.pts.length >= 2) {
        const m = fitOrder(s.pts), k = s.pts.reduce((a, p) => a + p[1] / Math.pow(p[0], m), 0) / s.pts.length;
        g.strokeStyle = s.color; g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath();
        for (let i = 0; i <= 40; i++) { const x = x1 * .02 + (x1 * .98 - x1 * .02) * i / 40, y = k * Math.pow(x, m); if (i) g.lineTo(X(x), Y(y)); else g.moveTo(X(x), Y(y)); }
        g.stroke(); g.setLineDash([]);
      }
      g.fillStyle = s.color; s.pts.forEach(p => { g.beginPath(); g.arc(X(p[0]), Y(p[1]), 7, 0, Math.PI * 2); g.fill(); });
    });
  }

  /* ============================================================
     Experiment 31: Na2S2O3 + HNO3, the disappearing "X"
     ============================================================ */
  const T31 = {
    A: { name: "31.1 වගුව: Na₂S₂O₃ පරිමාව වෙනස් කිරීම", rows: [[25, 5, 0], [20, 5, 5], [15, 5, 10], [10, 5, 15], [5, 5, 20]] },
    B: { name: "31.2 වගුව: HNO₃ පරිමාව වෙනස් කිරීම", rows: [[25, 5, 0], [25, 4, 1], [25, 3, 2], [25, 2, 3], [25, 1, 4]] }
  };
  PX.register({ id: "thio31", guide: guide31, build: build31 });

  function build31(ctx) {
    const B = Bench(ctx), T = B.T, st = B.st, ui = PX.ui;
    // white paper with a black X under the beaker
    const paper = new T.Mesh(new T.PlaneGeometry(14, 14), new T.MeshStandardMaterial({
      map: B.kit.canvasTex(512, 512, (g, W) => { g.fillStyle = "#fbfbf7"; g.fillRect(0, 0, W, W); g.strokeStyle = "#111"; g.lineWidth = 26; g.lineCap = "round"; g.beginPath(); g.moveTo(W * .41, W * .41); g.lineTo(W * .59, W * .59); g.moveTo(W * .59, W * .41); g.lineTo(W * .41, W * .59); g.stroke(); }), roughness: .95
    }));
    paper.rotation.x = -Math.PI / 2; paper.position.set(0, .01, 2); st.scene.add(paper);
    const bk = B.beaker(0, 2, 2.8, 7.4, "බීකරය");
    const cThio = B.cylinder(9, -3, 0xf3f7ff, "Na₂S₂O₃", 20.4), cAcid = B.cylinder(14, -3, 0xeaf3ff, "HNO₃", 22.4), cWater = B.cylinder(19, -3, 0xdff1ff, "ජලය", 20.4);
    const o = st.orbit;
    const VIEWS = {
      bench: st.camera.aspect < .9 ? { theta: .3, phi: 1.05, dist: 50, target: new T.Vector3(9, 6, 0) } : { theta: .32, phi: 1.05, dist: 46, target: new T.Vector3(8, 6, 0) },
      top: { theta: 0, phi: .001, dist: 17, target: new T.Vector3(0, 0, 2) }
    };
    o.minDist = 8; o.maxDist = 110; o.panLimit = 30;
    Object.assign(o, { theta: VIEWS.bench.theta, phi: VIEWS.bench.phi, dist: VIEWS.bench.dist }); o.target.copy(VIEWS.bench.target); o.apply();
    st.panCenter = new T.Vector3(8, 6, 0);
    const fly = k => { ctx.setViewBtn(k); o.minPhi = k === "top" ? .001 : .2; if (bk.label) bk.label.visible(k !== "top"); return st.fly(VIEWS[k]); };
    ctx.views([["bench", "මේසය"], ["top", "ඉහළින් (X)"]], "bench", k => fly(k));

    let series = "A", row = 0, step = 1, busy = false, run = null, speed = 1, result = null, justAdded = 0;
    const done = () => new Set(ctx.results.all().map(r => r.s + r.i));
    function nextRow() { const d = done(); for (const s of ["A", "B"]) for (let i = 0; i < 5; i++) if (!d.has(s + i)) return [s, i]; return [series, 0]; }
    [series, row] = nextRow();
    const vols = () => T31[series].rows[row];
    function reset() { bk.set(0); bk.color(0xeaf6ff, .38); run = null; result = null; ctx.watch(null); }

    function startRun() {
      const [vt, va] = vols();
      const tX = 34 * (25 / vt) * Math.pow(5 / va, 0.0) * (1 + (Math.random() * 2 - 1) * .04);
      run = { t: 0, tX, stopped: false };
      step = 3; render();
      fly("top");
      st.tick(dt => {
        if (!run) return false;
        const realS = dt / 1000;
        if (!run.stopped) run.t += realS * speed;
        const S = Math.min(1.25, Math.pow(Math.max(0, run.t / run.tX), 1.7));
        // the solution clouds with yellowish-white sulfur until the X can't be seen
        const op = .3 + .69 * Math.min(1, S), c = new T.Color(0xeaf6ff).lerp(new T.Color(0xeee0a0), Math.min(1, S));
        bk.color(c, op);
        if (!run.stopped) ctx.watch(clock(run.t) + "<small>විරාම ඝටිකාව · ×" + speed + "</small>");
        if (run.stopped && S >= 1.2) return false;
      });
    }
    function stop() { if (!run || run.stopped) return; run.stopped = true; result = { s: series, i: row, t: +run.t.toFixed(1), frac: run.t / run.tX }; ctx.watch(clock(run.t) + "<small>නවතා ඇත</small>"); step = 4; render(); }

    const TOTAL = 4;
    function tables() {
      const rows = ctx.results.all();
      const part = s => {
        const rs = rows.filter(r => r.s === s).sort((a, b) => a.i - b.i);
        return '<div class="px-tbl"><h4>' + T31[s].name + "</h4>" + (rs.length ? '<div class="px-tw"><table><thead><tr><th>#</th><th>Na₂S₂O₃ / cm³</th><th>HNO₃ / cm³</th><th>ජලය / cm³</th><th>t / s</th><th>1/t / 10⁻³ s⁻¹</th></tr></thead><tbody>' +
          rs.map(r => { const v = T31[s].rows[r.i]; return "<tr" + (justAdded === r.ts ? ' class="new"' : "") + "><td>" + (r.i + 1) + "</td><td>" + v[0].toFixed(1) + "</td><td>" + v[1].toFixed(1) + "</td><td>" + v[2].toFixed(1) + "</td><td>" + r.t.toFixed(1) + "</td><td>" + (1000 / r.t).toFixed(2) + "</td></tr>"; }).join("") + "</tbody></table></div>"
          : '<div class="px-empty">තවම පාඨාංක නැත.</div>') + "</div>";
      };
      const pa = rows.filter(r => r.s === "A").map(r => [T31.A.rows[r.i][0], 1000 / r.t]), pb = rows.filter(r => r.s === "B").map(r => [T31.B.rows[r.i][1], 1000 / r.t]);
      const ma = pa.length >= 2 ? fitOrder(pa) : null, mb = pb.length >= 2 ? fitOrder(pb) : null;
      const graph = (pa.length >= 2 || pb.length >= 2) ? '<div class="px-graph"><h4>ප්‍රස්තාරය: 1/t එදිරියෙන් සාපේක්ෂ සාන්ද්‍රණය</h4><canvas id="pxPlotA" width="640" height="400"></canvas>' +
        "<p>" + (ma != null ? "Na₂S₂O₃ සම්බන්ධයෙන්: <b class=\"px-good\">" + orderName(ma) + "</b> (lg–lg අනුක්‍රමණය " + ma.toFixed(2) + "). " : "") +
        (mb != null ? "HNO₃ සම්බන්ධයෙන්: <b class=\"px-good\">" + orderName(mb) + "</b> (අනුක්‍රමණය " + mb.toFixed(2) + "). " : "") +
        (ma != null && mb != null ? "<br>ශීඝ්‍රතා ප්‍රකාශනය: <b>ශීඝ්‍රතාව = k[S₂O₃²⁻]" + (Math.round(ma) === 1 ? "" : "<sup>" + Math.round(ma) + "</sup>") + (Math.round(mb) ? "[H⁺]" + (Math.round(mb) === 1 ? "" : "<sup>" + Math.round(mb) + "</sup>") : "") + "</b>" : "") +
        '</p><p style="font-size:.78rem;color:var(--muted)">● Na₂S₂O₃ (31.1) &nbsp; ● HNO₃ (31.2)</p></div>' : "";
      return part("A") + part("B") + graph;
    }
    function render() {
      let h = "";
      const v = vols(), d = done();
      if (step === 1 || step === 2) {
        h = ui.step(step, TOTAL, step === 1 ? "මිශ්‍රණය සකස් කිරීම" : "අම්ලය එක් කර ඝටිකාව ආරම්භ කිරීම",
          step === 1 ? "“X” ලකුණ සහිත කඩදාසිය මත බීකරය තබා ඇත. වගුවට අනුව Na₂S₂O₃ ද්‍රාවණය සහ ආසුත ජලය බීකරයට දමන්න."
            : "දැන් HNO₃ අම්ල පරිමාව එක් කරන්න. අම්ලය එක් කරන මොහොතේම විරාම ඝටිකාව ආරම්භ වේ.",
          (step === 1 ? '<div class="px-chips">' + ["A", "B"].map(s => '<button type="button" class="px-chip" data-s="' + s + '" aria-pressed="' + (s === series) + '"' + (busy || bk.vol > 0 ? " disabled" : "") + ">" + (s === "A" ? "31.1 · Na₂S₂O₃ වෙනස්" : "31.2 · HNO₃ වෙනස්") + "</button>").join("") + "</div>" +
            '<div class="px-chips">' + [0, 1, 2, 3, 4].map(i => '<button type="button" class="px-chip" data-r="' + i + '" aria-pressed="' + (i === row) + '"' + (busy || bk.vol > 0 ? " disabled" : "") + ">පරීක්ෂණය " + (i + 1) + (d.has(series + i) ? '<span class="ok">✓</span>' : "") + "</button>").join("") + "</div>" : "") +
          '<div class="px-readout"><div><small>0.15 mol dm⁻³ Na₂S₂O₃</small><b>' + v[0].toFixed(1) + ' cm³</b></div><div><small>ආසුත ජලය</small><b>' + v[2].toFixed(1) + ' cm³</b></div><div><small>3.0 mol dm⁻³ HNO₃</small><b>' + v[1].toFixed(1) + " cm³</b></div></div>" +
          (step === 1 ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxPour"' + (busy ? " disabled" : "") + ">Na₂S₂O₃" + (v[2] ? " හා ජලය" : "") + " දමන්න</button></div>"
            : '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxAcid"' + (busy ? " disabled" : "") + ">HNO₃ එක් කර ඝටිකාව ආරම්භ කරන්න</button></div>"));
      } else if (step === 3) {
        h = ui.step(3, TOTAL, "“X” ලකුණ අතුරුදහන් වන තුරු",
          "සල්ෆර් සෑදීම නිසා ද්‍රාවණය අවර්ණ සිට කහ පැහැති මීදුම් ස්වභාවයට පත් වේ. බීකරයේ ඉහළ සිට (නියත උසක සිට) “X” ලකුණ දෙස බලා, එය නොපෙනී යන මොහොතේ ඝටිකාව නවත්වන්න.",
          '<div class="px-chips">' + [1, 2, 5].map(s => '<button type="button" class="px-chip" data-sp="' + s + '" aria-pressed="' + (s === speed) + '">×' + s + "</button>").join("") + "</div>" +
          '<div class="px-row"><button type="button" class="px-btn warn wide" id="pxStop">“X” නොපෙනේ · ඝටිකාව නවත්වන්න</button></div>');
      } else if (step === 4 && result) {
        const early = result.frac < .9, late = result.frac > 1.15;
        h = ui.step(4, TOTAL, "ප්‍රතිඵලය",
          (series === "A" ? "31.1" : "31.2") + " වගුව · පරීක්ෂණය " + (row + 1) + " සඳහා “X” ලකුණ අතුරුදහන් වීමට ගත වූ කාලය.",
          '<div class="px-readout"><div><small>කාලය t</small><b>' + result.t.toFixed(1) + ' s</b></div><div><small>1/t</small><b>' + (1000 / result.t).toFixed(2) + "×10⁻³ s⁻¹</b></div></div>" +
          (early ? '<p class="px-tip">“X” ලකුණ තවම පැහැදිලිව පෙනුණි. නැවත කිරීම වඩා හොඳයි.</p>' : late ? '<p class="px-tip">“X” ලකුණ අතුරුදහන් වී සෑහෙන වේලාවකට පසු නවතා ඇත.</p>' : '<p class="px-tip px-good">හොඳයි!</p>') +
          '<div class="px-row"><button type="button" class="px-btn" id="pxRedo">නැවත කරන්න</button><button type="button" class="px-btn pri wide" id="pxAdd">වගුවට එක් කර ඊළඟට</button></div>');
      }
      ctx.pane.innerHTML = h + tables(); wire();
      const rows = ctx.results.all();
      plot(ctx.pane.querySelector("#pxPlotA"), [
        { pts: rows.filter(r => r.s === "A").map(r => [T31.A.rows[r.i][0] / 25, 1000 / r.t]), color: "#4b5bff" },
        { pts: rows.filter(r => r.s === "B").map(r => [T31.B.rows[r.i][1] / 5, 1000 / r.t]), color: "#e8590c" }
      ], "සාපේක්ෂ සාන්ද්‍රණය (V / V_උපරිම)");
      justAdded = 0;
    }
    function wire() {
      const pane = ctx.pane, on = (id, f) => { const b = pane.querySelector(id); if (b) b.onclick = f; };
      pane.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { series = b.dataset.s; row = 0; const d = done(); for (let i = 0; i < 5; i++) if (!d.has(series + i)) { row = i; break; } render(); });
      pane.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { row = +b.dataset.r; render(); });
      pane.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => { speed = +b.dataset.sp; render(); });
      on("#pxPour", async () => {
        const v = vols(); busy = true; render(); fly("bench");
        await B.pour(cThio, bk, v[0], 0xf3f7ff);
        if (v[2] > 0) await B.pour(cWater, bk, v[2], 0xdff1ff);
        busy = false; step = 2; render();
      });
      on("#pxAcid", async () => {
        const v = vols(); busy = true; render();
        let started = false;
        await B.pour(cAcid, bk, v[1], 0xeaf3ff, k => { if (!started && k > .02) { started = true; startRun(); } });
        busy = false;
      });
      on("#pxStop", stop);
      on("#pxRedo", () => { reset(); step = 1; fly("bench"); render(); ctx.scrollPane(); });
      on("#pxAdd", () => {
        const ts = Date.now(); ctx.results.add({ s: result.s, i: result.i, t: result.t, ts }); justAdded = ts;
        reset(); [series, row] = nextRow(); step = 1; fly("bench"); render();
      });
    }
    reset(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() { run = null; } };
  }

  /* ============================================================
     Experiment 32: Fe3+ + I-, the iodine clock
     ============================================================ */
  const T32 = {
    A: { name: "A: Fe³⁺ සම්බන්ධයෙන් පෙළ", rows: [[0, 25, 10], [5, 20, 10], [10, 15, 10], [15, 10, 10], [20, 5, 10]] },
    B: { name: "B: I⁻ සම්බන්ධයෙන් පෙළ", rows: [[0, 25, 10], [2, 25, 8], [4, 25, 6], [6, 25, 4], [8, 25, 2]] }
  };
  PX.register({ id: "clock32", guide: guide32, build: build32 });

  function build32(ctx) {
    const B = Bench(ctx), T = B.T, st = B.st, ui = PX.ui;
    const bI = B.beaker(-3.5, 2, 2.8, 7.4, "බීකරය I"), bII = B.beaker(3.5, 2, 2.8, 7.4, "බීකරය II");
    const cFe = B.cylinder(10, -3.5, 0xf6e7a6, "Fe³⁺", 20.4), cW = B.cylinder(14.5, -3.5, 0xdff1ff, "ජලය", 22.4),
      cKI = B.cylinder(19, -3.5, 0xf4f7ff, "KI", 20.4), cTS = B.cylinder(23.5, -3.5, 0xf0f4ff, "S₂O₃²⁻ + පිෂ්ටය", 22.4);
    // pouring a beaker: its lip and tilt
    bI.g.userData.lip = new T.Vector3(2.9, 7.6, 0); bI.g.userData.tilt = [-.25, -1.25, -1.75]; bI.g.userData.label = bI.label;
    bI.g.userData.set = v => bI.set(v);
    const o = st.orbit;
    const VIEWS = {
      bench: st.camera.aspect < .9 ? { theta: .25, phi: 1.08, dist: 56, target: new T.Vector3(10, 6, 0) } : { theta: .28, phi: 1.08, dist: 50, target: new T.Vector3(9, 6, 0) },
      mix: { theta: .1, phi: 1.2, dist: 22, target: new T.Vector3(3.5, 4, 2) }
    };
    o.minDist = 8; o.maxDist = 110; o.panLimit = 30;
    Object.assign(o, { theta: VIEWS.bench.theta, phi: VIEWS.bench.phi, dist: VIEWS.bench.dist }); o.target.copy(VIEWS.bench.target); o.apply();
    st.panCenter = new T.Vector3(9, 6, 0);
    const fly = k => { ctx.setViewBtn(k); return st.fly(VIEWS[k]); };
    ctx.views([["bench", "මේසය"], ["mix", "බීකරය II"]], "bench", k => fly(k));

    let series = "A", row = 0, step = 1, busy = false, run = null, speed = 1, result = null, justAdded = 0;
    const done = () => new Set(ctx.results.all().map(r => r.s + r.i));
    function nextRow() { const d = done(); for (const s of ["A", "B"]) for (let i = 0; i < 5; i++) if (!d.has(s + i)) return [s, i]; return [series, 0]; }
    [series, row] = nextRow();
    const vols = () => T32[series].rows[row];                 // [water, Fe3+, KI]; thiosulfate + starch is always 15.0
    const HOME_I = bI.g.position.clone();
    function reset() { bI.set(0); bII.set(0); bI.color(0xf6efc4, .4); bII.color(0xeef5ff, .38); bI.g.position.copy(HOME_I); bI.g.rotation.set(0, 0, 0); bII.g.rotation.set(0, 0, 0); run = null; result = null; ctx.watch(null); }

    function startRun() {
      const [, vFe, vKI] = vols();
      const tB = 24 * (25 / vFe) * Math.pow(10 / vKI, 2) * (1 + (Math.random() * 2 - 1) * .04);
      run = { t: 0, tB, stopped: false, slowed: false, swirl: 0 };
      step = 3; render(); fly("mix");
      st.tick(dt => {
        if (!run) return false;
        const realS = dt / 1000;
        let sp = speed;
        if (!run.stopped && run.t > run.tB * .88 && sp > 1) { sp = 1; if (!run.slowed) { run.slowed = true; ctx.hint("ඝටිකාව සාමාන්‍ය වේගයට", 1800); } }
        if (!run.stopped) run.t += realS * sp;
        // swirl the mixture for the first seconds
        run.swirl += realS;
        const sw = run.swirl < 3 ? Math.sin(run.swirl * 11) * .06 * (1 - run.swirl / 3) : 0;
        bII.g.rotation.set(sw * .6, 0, sw);
        // pale yellow-brown, then the sudden blue-black of starch-iodine
        const blue = Math.min(1, Math.max(0, (run.t - run.tB) / .35));
        const c = new T.Color(0xf3e7b8).lerp(new T.Color(0x0b1240), blue);
        bII.color(c, .45 + .52 * blue);
        if (!run.stopped) ctx.watch(clock(run.t) + "<small>විරාම ඝටිකාව · ×" + sp + "</small>");
        if (run.stopped && blue >= 1 && run.swirl > 3) return false;
      });
    }
    function stop() { if (!run || run.stopped) return; run.stopped = true; result = { s: series, i: row, t: +run.t.toFixed(1), d: run.t - run.tB }; ctx.watch(clock(run.t) + "<small>නවතා ඇත</small>"); step = 4; render(); }

    const S2O3 = .006 * 15 / 50;                                 // mol dm-3 in the mixture (constant)
    const kOf = r => { const v = T32[r.s].rows[r.i], fe = .10 * v[1] / 50, io = 3.0 * v[2] / 50, rate = .5 * S2O3 / r.t; return rate / (fe * io * io); };
    const TOTAL = 4;
    function tables() {
      const rows = ctx.results.all();
      const part = s => {
        const rs = rows.filter(r => r.s === s).sort((a, b) => a.i - b.i);
        return '<div class="px-tbl"><h4>' + T32[s].name + "</h4>" + (rs.length ? '<div class="px-tw"><table><thead><tr><th>#</th><th>ජලය</th><th>Fe³⁺</th><th>KI</th><th>S₂O₃²⁻</th><th>t / s</th><th>1/t ×10⁻³</th></tr></thead><tbody>' +
          rs.map(r => { const v = T32[s].rows[r.i]; return "<tr" + (justAdded === r.ts ? ' class="new"' : "") + "><td>" + (r.i + 1) + "</td><td>" + v[0].toFixed(1) + "</td><td>" + v[1].toFixed(1) + "</td><td>" + v[2].toFixed(1) + "</td><td>15.0</td><td>" + r.t.toFixed(1) + "</td><td>" + (1000 / r.t).toFixed(2) + "</td></tr>"; }).join("") + "</tbody></table></div>"
          : '<div class="px-empty">තවම පාඨාංක නැත.</div>') + "</div>";
      };
      const pa = rows.filter(r => r.s === "A").map(r => [T32.A.rows[r.i][1], 1000 / r.t]), pb = rows.filter(r => r.s === "B").map(r => [T32.B.rows[r.i][2], 1000 / r.t]);
      const a = pa.length >= 2 ? fitOrder(pa) : null, b = pb.length >= 2 ? fitOrder(pb) : null;
      const ks = rows.map(kOf), km = ks.length ? ks.reduce((x, y) => x + y, 0) / ks.length : 0;
      const graph = (pa.length >= 2 || pb.length >= 2) ? '<div class="px-graph"><h4>ප්‍රස්තාරය: 1/t එදිරියෙන් පරිමාව</h4><canvas id="pxPlotB" width="640" height="400"></canvas>' +
        "<p>" + (a != null ? "Fe³⁺ සම්බන්ධයෙන් a: <b class=\"px-good\">" + orderName(a) + "</b> (" + a.toFixed(2) + "). " : "") + (b != null ? "I⁻ සම්බන්ධයෙන් b: <b class=\"px-good\">" + orderName(b) + "</b> (" + b.toFixed(2) + "). " : "") +
        (a != null && b != null ? "<br>ශීඝ්‍රතා ප්‍රකාශනය: <b>ශීඝ්‍රතාව = k[Fe³⁺]" + (Math.round(a) === 1 ? "" : "<sup>" + Math.round(a) + "</sup>") + "[I⁻]" + (Math.round(b) === 1 ? "" : "<sup>" + Math.round(b) + "</sup>") + "</b>, k ≈ " + km.toExponential(2) + " mol⁻² dm⁶ s⁻¹" : "") +
        '</p><p style="font-size:.78rem;color:var(--muted)">● Fe³⁺ (A) &nbsp; ● KI (B)</p></div>' : "";
      return part("A") + part("B") + graph;
    }
    function render() {
      let h = "";
      const v = vols(), d = done();
      if (step === 1 || step === 2) {
        h = ui.step(step, TOTAL, step === 1 ? "බීකර I හා II සකස් කිරීම" : "මිශ්‍ර කර ඝටිකාව ආරම්භ කිරීම",
          step === 1 ? "වගුවට අනුව බීකරය I ට ආම්ලික Fe³⁺ ද්‍රාවණය සහ ජලය ද, බීකරය II ට KI ද්‍රාවණය සහ පිෂ්ටය සහිත S₂O₃²⁻ ද්‍රාවණය ද දමන්න."
            : "බීකරය I හි අන්තර්ගතය බීකරය II ට එක් කරන මොහොතේම විරාම ඝටිකාව ආරම්භ වේ. මිශ්‍රණය කැළඹී, නිල් පැහැය මුලින්ම දිස් වන මොහොතේ ඝටිකාව නවත්වන්න.",
          (step === 1 ? '<div class="px-chips">' + ["A", "B"].map(s => '<button type="button" class="px-chip" data-s="' + s + '" aria-pressed="' + (s === series) + '"' + (busy || bI.vol > 0 || bII.vol > 0 ? " disabled" : "") + ">" + (s === "A" ? "A · Fe³⁺ වෙනස්" : "B · KI වෙනස්") + "</button>").join("") + "</div>" +
            '<div class="px-chips">' + [0, 1, 2, 3, 4].map(i => '<button type="button" class="px-chip" data-r="' + i + '" aria-pressed="' + (i === row) + '"' + (busy || bI.vol > 0 || bII.vol > 0 ? " disabled" : "") + ">පරීක්ෂණය " + (i + 1) + (d.has(series + i) ? '<span class="ok">✓</span>' : "") + "</button>").join("") + "</div>" : "") +
          '<div class="px-readout"><div><small>I · ආම්ලික 0.10 M Fe³⁺</small><b>' + v[1].toFixed(1) + ' cm³</b></div><div><small>I · ජලය</small><b>' + v[0].toFixed(1) + ' cm³</b></div><div><small>II · 3.0 M KI</small><b>' + v[2].toFixed(1) + ' cm³</b></div><div><small>II · S₂O₃²⁻ + පිෂ්ටය</small><b>15.0 cm³</b></div></div>' +
          (step === 1 ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxPrep"' + (busy ? " disabled" : "") + ">බීකර දෙක සකස් කරන්න</button></div>"
            : '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxMix"' + (busy ? " disabled" : "") + ">I, II ට එක් කර ඝටිකාව ආරම්භ කරන්න</button></div>"));
      } else if (step === 3) {
        h = ui.step(3, TOTAL, "නිල් පැහැය දිස් වන තුරු",
          "Fe³⁺ මඟින් I⁻ ඔක්සිකරණය වී සෑදෙන I₂, S₂O₃²⁻ සමඟ ක්ෂණිකව ප්‍රතික්‍රියා කරයි. සියලු S₂O₃²⁻ වැය වූ විගස I₂ පිෂ්ටය සමඟ නිල් පැහැති සංකීර්ණයක් සාදයි. නිල් පැහැය මුලින්ම දිස් වන මොහොතේ ඝටිකාව නවත්වන්න.",
          '<div class="px-chips">' + [1, 5, 20].map(s => '<button type="button" class="px-chip" data-sp="' + s + '" aria-pressed="' + (s === speed) + '">×' + s + "</button>").join("") + "</div>" +
          '<div class="px-row"><button type="button" class="px-btn warn wide" id="pxStop">නිල් පැහැයයි · ඝටිකාව නවත්වන්න</button></div>');
      } else if (step === 4 && result) {
        const early = result.d < -.5, late = result.d > 2.5;
        h = ui.step(4, TOTAL, "ප්‍රතිඵලය",
          (series === "A" ? "A" : "B") + " කොටස · පරීක්ෂණය " + (row + 1) + " සඳහා නිල් පැහැය දිස් වීමට ගත වූ කාලය.",
          '<div class="px-readout"><div><small>කාලය t</small><b>' + result.t.toFixed(1) + ' s</b></div><div><small>1/t</small><b>' + (1000 / result.t).toFixed(2) + "×10⁻³ s⁻¹</b></div></div>" +
          (early ? '<p class="px-tip">නිල් පැහැය දිස් වීමට පෙර ඝටිකාව නවතා ඇත. නැවත කරන්න.</p>' : late ? '<p class="px-tip">නිල් පැහැය දිස් වී සෑහෙන වේලාවකට පසු නවතා ඇත.</p>' : '<p class="px-tip px-good">හොඳයි!</p>') +
          '<div class="px-row"><button type="button" class="px-btn" id="pxRedo">නැවත කරන්න</button><button type="button" class="px-btn pri wide" id="pxAdd">වගුවට එක් කර ඊළඟට</button></div>');
      }
      ctx.pane.innerHTML = h + tables(); wire();
      const rows = ctx.results.all();
      plot(ctx.pane.querySelector("#pxPlotB"), [
        { pts: rows.filter(r => r.s === "A").map(r => [T32.A.rows[r.i][1], 1000 / r.t]), color: "#4b5bff" },
        { pts: rows.filter(r => r.s === "B").map(r => [T32.B.rows[r.i][2], 1000 / r.t]), color: "#e8590c" }
      ], "පරිමාව / cm³");
      justAdded = 0;
    }
    function wire() {
      const pane = ctx.pane, on = (id, f) => { const b = pane.querySelector(id); if (b) b.onclick = f; };
      pane.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { series = b.dataset.s; row = 0; const d = done(); for (let i = 0; i < 5; i++) if (!d.has(series + i)) { row = i; break; } render(); });
      pane.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { row = +b.dataset.r; render(); });
      pane.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => { speed = +b.dataset.sp; if (run) run.slowed = false; render(); });
      on("#pxPrep", async () => {
        const [vw, vFe, vKI] = vols(); busy = true; render(); fly("bench");
        await B.pour(cFe, bI, vFe, 0xf6e7a6, null, true);
        if (vw > 0) await B.pour(cW, bI, vw, 0xdff1ff, null, true);
        await B.pour(cKI, bII, vKI, 0xf4f7ff, null, true);
        await B.pour(cTS, bII, 15, 0xf0f4ff, null, true);
        bI.color(0xf6efc4, .4);
        busy = false; step = 2; render();
      });
      on("#pxMix", async () => {
        busy = true; render(); fly("mix");
        let started = false;
        const total = bI.vol;
        await B.pour(bI.g, bII, total, 0xf3e7b8, k => { bI.set(total * (1 - k)); if (!started && k > .02) { started = true; startRun(); } }, true);
        bI.set(0); busy = false;
      });
      on("#pxStop", stop);
      on("#pxRedo", () => { reset(); step = 1; fly("bench"); render(); ctx.scrollPane(); });
      on("#pxAdd", () => {
        const ts = Date.now(); ctx.results.add({ s: result.s, i: result.i, t: result.t, ts }); justAdded = ts;
        reset(); [series, row] = nextRow(); step = 1; fly("bench"); render();
      });
    }
    reset(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() { run = null; } };
  }

  /* ============================================================
     Guides (NIE A/L Chemistry Practical Handbook, Unit 11), in Sinhala
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) රසායන විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — 11 ඒකකය: රසායනික චාලක විද්‍යාව, පරීක්ෂණ අංක ';
  function guide31() {
    const tr = (rows, hl) => rows.map((r, i) => "<tr><td>" + (i + 1) + "</td><td>" + r[0].toFixed(1) + "</td><td>" + r[1].toFixed(1) + "</td><td>" + r[2].toFixed(1) + "</td><td></td><td></td></tr>").join("");
    const head = "<tr><th>පරීක්ෂණය</th><th>0.15 mol dm⁻³ Na₂S₂O₃ / cm³</th><th>3.0 mol dm⁻³ HNO₃ / cm³</th><th>ආසුත ජලය / cm³</th><th>“X” අතුරුදහන් වීමට කාලය</th><th>ශීඝ්‍රතාව</th></tr>";
    return SRC + "31</div>" +
      "<h3>සෝඩියම් තයෝසල්ෆේට් සහ නයිට්‍රික් අම්ලය අතර ප්‍රතික්‍රියාවේ ශීඝ්‍රතාව කෙරෙහි ප්‍රතික්‍රියක සාන්ද්‍රණයේ බලපෑම පරීක්ෂණාත්මකව නිර්ණය කිරීම</h3>" +
      "<h4>අරමුණු</h4><ol><li>ප්‍රතික්‍රියාවක ශීඝ්‍රතාව කෙරෙහි ප්‍රතික්‍රියකවල සාන්ද්‍රණයේ බලපෑම විමර්ශනය කිරීම.</li><li>ප්‍රතික්‍රියාවේ පෙළ නිර්ණය කර ප්‍රතික්‍රියාව සඳහා ශීඝ්‍රතා සමීකරණය ලිවීම.</li></ol>" +
      "<h4>පූර්ව ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>Na₂S₂O₃ සහ HNO₃ අතර ප්‍රතික්‍රියාව සඳහා තුලිත රසායනික සමීකරණය ලියන්න.</li><li>ඉහත ප්‍රතික්‍රියාවේ නිරීක්ෂණ මොනවා ද?</li></ol>" +
      "<h4>හැඳින්වීම</h4><p>මෙම පරීක්ෂණයේ දී Na₂S₂O₃ සහ HNO₃ අතර ප්‍රතික්‍රියාව භාවිත කෙරේ.</p>" +
      '<div class="eq">Na₂S₂O₃(aq) + 2HNO₃(aq) → S(s) + 2NaNO₃(aq) + SO₂(g) + H₂O(l)</div>' +
      "<p>ඉහත අරමුණු විමර්ශනය කිරීම සඳහා, ප්‍රතික්‍රියාවේ ඵලයක් ලෙස නියත ඝන සල්ෆර් ප්‍රමාණයක් සෑදීමට ගත වන කාලය මැනීම පහසු ය. එබැවින් ඝන සල්ෆර් සෑදීමේ ශීඝ්‍රතාව ඉහත ප්‍රතික්‍රියාවේ ශීඝ්‍රතාව ලෙස සැලකිය හැකි ය. ප්‍රතිඵල විශ්ලේෂණය කර ප්‍රතික්‍රියාවේ පෙළ නිර්ණය කිරීමෙන් ප්‍රතික්‍රියාවේ ශීඝ්‍රතා ප්‍රකාශනය ව්‍යුත්පන්න කළ හැකි ය.</p>" +
      '<div class="eq">ශීඝ්‍රතාව ∝ 1/t &nbsp;&nbsp;·&nbsp;&nbsp; ශීඝ්‍රතාව = k[S₂O₃²⁻]<sup>x</sup>[H⁺]<sup>y</sup></div>' +
      "<h4>අවශ්‍ය උපකරණ හා රසායන ද්‍රව්‍ය</h4><table><tr><th>උපකරණ</th><th>රසායන ද්‍රව්‍ය</th></tr><tr><td>බීකර<br>කළු පැහැයෙන් “X” ලකුණක් සහිත සුදු කඩදාසියක්<br>විරාම ඝටිකාවක්</td><td>3.0 mol dm⁻³ HNO₃ අම්ල ද්‍රාවණය<br>40 g dm⁻³ (නැතහොත් 0.15 mol dm⁻³) සෝඩියම් තයෝසල්ෆේට් ද්‍රාවණය</td></tr></table>" +
      "<h4>ක්‍රමය</h4><p>“X” ලකුණ සහිත කඩදාසිය මත බීකරය තබන්න. 31.1 සහ 31.2 වගුවලට අනුව Na₂S₂O₃ පරිමාව බීකරයට එක් කර, ඉන් පසු HNO₃ පරිමාව එක් කිරීමෙන් ප්‍රතික්‍රියාව ආරම්භ කරන්න. සෑම පරීක්ෂණයකදීම අම්ලය එක් කරන මොහොතේම විරාම ඝටිකාව ආරම්භ කිරීම වැදගත් ය. “X” ලකුණ අතුරුදහන් වීමට ගත වන කාලය මනින්න. සල්ෆර් සෑදීම නිසා වර්ණය අවර්ණ සිට කහ පැහැති මීදුම් ස්වභාවයට වෙනස් වේ.</p>" +
      "<p><b>31.1 වගුව</b> — Na₂S₂O₃ පරිමාව වෙනස් කිරීමෙන් ශීඝ්‍රතාව නිර්ණය කිරීම</p><table>" + head + tr(T31.A.rows) + "</table>" +
      "<p><b>31.2 වගුව</b> — HNO₃ පරිමාව වෙනස් කිරීමෙන් ශීඝ්‍රතාව නිර්ණය කිරීම</p><table>" + head + tr(T31.B.rows) + "</table>" +
      "<p><b>සටහන:</b> “X” ලකුණ බීකරයේ නියත උසක සිට නිරීක්ෂණය කිරීම අවශ්‍ය ය.</p>" +
      "<h4>ගණනය හා ප්‍රස්තාරය</h4><p>ඉහත දත්ත භාවිතයෙන් [HNO₃(aq)] සහ [Na₂S₂O₃(aq)] සම්බන්ධයෙන් ප්‍රතික්‍රියාවේ පෙළ නිර්ණය කර ශීඝ්‍රතා ප්‍රකාශනය ලියන්න. ඉහත දත්ත භාවිතයෙන් සුදුසු ප්‍රස්තාරයක් ඇඳ ඒ පිළිබඳ අදහස් දක්වන්න.</p>" +
      "<ul><li>මිශ්‍රණයේ මුළු පරිමාව (30.0 cm³) නියත නිසා, එක් එක් ප්‍රතික්‍රියකයේ සාන්ද්‍රණය එහි පරිමාවට අනුලෝමව සමානුපාතික වේ. එබැවින් 1/t එදිරියෙන් පරිමාව ප්‍රස්තාරය ඇඳිය හැකි ය.</li>" +
      "<li>1/t එදිරියෙන් Na₂S₂O₃ පරිමාව, මූල ලක්ෂ්‍යය හරහා යන සරල රේඛාවක් නම් Na₂S₂O₃ සම්බන්ධයෙන් ප්‍රතික්‍රියාව පළමු පෙළ වේ.</li>" +
      "<li>HNO₃ පරිමාව වෙනස් කළ ද 1/t නොවෙනස්ව පවතී නම්, HNO₃ සම්බන්ධයෙන් ප්‍රතික්‍රියාව ශූන්‍ය පෙළ වේ.</li></ul>" +
      "<h4>පශ්චාත් ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>Na₂S₂O₃ සාන්ද්‍රණයට සාපේක්ෂව HNO₃ සාන්ද්‍රණය ඉහළ මට්ටමක තබා ගැනීමට හේතු මොනවා ද?</li><li>පහත ප්‍රස්තාර අඳින්න: 1/t එදිරියෙන් [Na₂S₂O₃] සහ t එදිරියෙන් [Na₂S₂O₃].</li></ol>" +
      "<h4>සැලකිය යුතු කරුණු</h4><ul><li>ආරක්ෂිත ඇස් කණ්ණාඩි පළඳින්න. HNO₃ දාහක අම්ලයකි; සමේ ගැටුණහොත් වහාම ජලයෙන් සෝදන්න.</li><li>ප්‍රතික්‍රියාවේ දී SO₂ වායුව පිට වන නිසා හොඳින් වාතාශ්‍රය ඇති තැනක පරීක්ෂණය කරන්න.</li><li>සියලු පරීක්ෂණ එකම උෂ්ණත්වයේ දී, එකම බීකරය සහ එකම “X” ලකුණ භාවිතයෙන් කරන්න.</li></ul>";
  }
  function guide32() {
    const tr = rows => rows.map((r, i) => "<tr><td>" + (i + 1) + "</td><td>" + r[0].toFixed(1) + "</td><td>" + r[1].toFixed(1) + "</td><td>" + r[2].toFixed(1) + "</td><td>15.0</td><td></td></tr>").join("");
    const head = "<tr><th>පරීක්ෂණය</th><th>ජලය / cm³</th><th>ආම්ලික 0.10 mol dm⁻³ Fe³⁺ / cm³</th><th>3.0 mol dm⁻³ KI / cm³</th><th>0.006 mol dm⁻³ S₂O₃²⁻ + පිෂ්ටය / cm³</th><th>නිල් පැහැය දිස් වීමට කාලය (t)</th></tr>";
    return SRC + "32</div>" +
      "<h3>Fe³⁺ හා I⁻ අතර ප්‍රතික්‍රියාව සඳහා Fe³⁺ වලට සාපේක්ෂව ප්‍රතික්‍රියාවේ පෙළ පරීක්ෂණාත්මකව නිර්ණය කිරීම</h3>" +
      "<h4>අරමුණ</h4><p>ප්‍රතික්‍රියාවක පෙළ සහ ශීඝ්‍රතා ප්‍රකාශනය පරීක්ෂණාත්මකව නිර්ණය කිරීම.</p>" +
      "<h4>පූර්ව ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>ප්‍රතික්‍රියාවක ශීඝ්‍රතා නියමය R = k[A]²[B] නම්,<br>(a) ප්‍රතික්‍රියාවේ සමස්ත පෙළ කුමක් ද?<br>(b) A හා B දෙකෙහිම සාන්ද්‍රණ දෙගුණ කළහොත් ප්‍රතික්‍රියා ශීඝ්‍රතාවට එය බලපාන්නේ කෙසේ ද?<br>(c) නියත උෂ්ණත්වයේ දී B හි සාන්ද්‍රණය නියතව තබා A හි සාන්ද්‍රණය දෙගුණ කළ විට k (ශීඝ්‍රතා නියතය) හි අගයට බලපාන්නේ කෙසේ ද?</li></ol>" +
      "<h4>හැඳින්වීම</h4><p>මෙම පරීක්ෂණයේ දී පහත ප්‍රතික්‍රියාවේ චාලක විද්‍යාව විමර්ශනය කෙරේ.</p>" +
      '<div class="eq">2I⁻(aq) + 2Fe³⁺(aq) → I₂(aq) + 2Fe²⁺(aq)<br>ශීඝ්‍රතාව = k[Fe³⁺(aq)]<sup>a</sup>[I⁻(aq)]<sup>b</sup></div>' +
      "<p>ඉහත ප්‍රතික්‍රියාවේ Fe³⁺ සාන්ද්‍රණයේ වෙනස මැනීම පහසු කාර්යයක් නොවේ. එහෙත් සුදුසු ක්‍රමයක් ගැන සිතිය හැකි ය: ප්‍රතික්‍රියාවේ දී සෑදෙන I₂(aq), Fe³⁺ හෝ I⁻ කෙරෙහි කිසිදු බලපෑමක් නැති දෙවන ප්‍රතික්‍රියකයක් සමඟ ප්‍රතික්‍රියා කිරීමට ඉඩ හැරිය හැකි ය. ඒ සඳහා තයෝසල්ෆේට්, S₂O₃²⁻(aq) දෙවන ප්‍රතික්‍රියකයක් ලෙස භාවිත කළ හැකි ය.</p>" +
      '<div class="eq">2I⁻(aq) + 2Fe³⁺(aq) → I₂(aq) + 2Fe²⁺(aq) &nbsp; (සෙමින්)<br>I₂(aq) + 2S₂O₃²⁻(aq) → 2I⁻(aq) + S₄O₆²⁻(aq) &nbsp; (වේගයෙන්)</div>' +
      "<p>මිශ්‍රණයට පිෂ්ටය එක් කිරීමෙන් දෙවන ප්‍රතික්‍රියාවේ S₂O₃²⁻(aq) “ඔරලෝසුවක්” (දර්ශකයක්) ලෙස ක්‍රියා කරයි. සියලු S₂O₃²⁻(aq) වැය වූ විගස මිශ්‍රණය නිල් පැහැයට හැරේ. නිල් පැහැය දිස් වන මොහොතේ දී Fe³⁺ හි ආරම්භක සාන්ද්‍රණයේ අඩු වීම, මිශ්‍රණයේ S₂O₃²⁻(aq) හි ආරම්භක සාන්ද්‍රණයට සමාන වේ. එබැවින් ආරම්භක ශීඝ්‍රතාව,</p>" +
      '<div class="eq">ශීඝ්‍රතාව = −½ d[Fe³⁺]/dt = ½ [S₂O₃²⁻]ᵢ / t</div>' +
      "<p>මෙහි [S₂O₃²⁻]ᵢ යනු S₂O₃²⁻(aq) හි ආරම්භක (නියත) සාන්ද්‍රණය වන අතර t යනු නිල් පැහැය දිස් වීමට ගත වන කාලය (තත්පර) යි. තයෝසල්ෆේට්හි ආරම්භක සාන්ද්‍රණය Fe³⁺(aq) සහ I⁻(aq) අයනවල සාන්ද්‍රණවලට වඩා ප්‍රමාණවත් ලෙස අඩු නම් පමණක් ඉහත සම්බන්ධය වලංගු වේ.</p>" +
      "<h4>අවශ්‍ය උපකරණ හා රසායන ද්‍රව්‍ය</h4><table><tr><th>උපකරණ</th><th>රසායන ද්‍රව්‍ය</th></tr><tr><td>බීකර<br>මිනුම් සරා<br>විරාම ඝටිකාවක්</td><td>ආම්ලික 0.10 mol dm⁻³ ඇමෝනියම් අයන් (III) සල්ෆේට් ද්‍රාවණය<br>3.0 mol dm⁻³ පොටෑසියම් අයඩයිඩ් ද්‍රාවණය<br>0.006 mol dm⁻³ සෝඩියම් තයෝසල්ෆේට් ද්‍රාවණය<br>පිෂ්ට ද්‍රාවණය<br>ආසුත ජලය</td></tr></table>" +
      "<p><b>සටහන:</b> අවශ්‍ය ප්‍රතික්‍රියක ස්කන්ධය 1.00 mol dm⁻³ H₂SO₄ හි දිය කිරීමෙන් ආම්ලික ඇමෝනියම් අයන් (III) ද්‍රාවණය සාදා ගනී. පිෂ්ටය 5 g පමණ උණු ජලය 100 cm³ ක දිය කිරීමෙන් පිෂ්ට ද්‍රාවණය සාදා ගනී.</p>" +
      "<h4>ක්‍රමය</h4><p>අවර්ණ ආම්ලික Fe³⁺(aq) ද්‍රාවණයක්, සෝඩියම් තයෝසල්ෆේට්, පොටෑසියම් අයඩයිඩ් සහ පිෂ්ට ද්‍රාවණ බිංදු 5 ක් පමණ අඩංගු අවර්ණ ද්‍රාවණයක් සමඟ මිශ්‍ර කිරීමෙන් ප්‍රතික්‍රියාව ආරම්භ කෙරේ.</p>" +
      "<p><b>A. Fe³⁺(aq) සම්බන්ධයෙන් ප්‍රතික්‍රියා පෙළ</b></p><p>1. පහත වගුවේ දැක්වෙන ද්‍රාවණ 100 cm³ බීකරවලට එක් කර A පරීක්ෂණය සඳහා මිශ්‍රණ සකස් කරන්න.<br>බීකරය I: Fe³⁺(aq) ද්‍රාවණය, තනුක H₂SO₄ (ජලය) &nbsp;·&nbsp; බීකරය II: I⁻(aq) + S₂O₃²⁻(aq) + පිෂ්ටය</p><table>" + head + tr(T32.A.rows) + "</table>" +
      "<p>බීකරය I හි අන්තර්ගතය බීකරය II ට එක් කරන අතරම විරාම ඝටිකාව ආරම්භ කර, ද්‍රාවණ මිශ්‍ර වන තුරු කැළඹන්න. නිල් පැහැය මුලින්ම දිස් වන මොහොතේ ඝටිකාව නවත්වා කාලය t සටහන් කරන්න. පරීක්ෂණ 5 සඳහාම මෙම පියවර නැවත කරන්න.</p>" +
      "<p><b>B. I⁻(aq) සම්බන්ධයෙන් ප්‍රතික්‍රියා පෙළ</b></p><p>මෙම කොටස A කොටස මෙන්ම සිදු කරන අතර, ෆෙරික් අයන සාන්ද්‍රණය නියතව තබා අයඩයිඩ් අයන සාන්ද්‍රණය පහත වගුවේ පරිදි වෙනස් කෙරේ.</p><table>" + head + tr(T32.B.rows) + "</table>" +
      "<h4>ගණනය</h4><ol><li>සියලු පරීක්ෂණවල නියතව පවතින [S₂O₃²⁻(aq)] ගණනය කරන්න.</li><li>A හා B වගුවල එක් එක් පරීක්ෂණය සඳහා [Fe³⁺(aq)] සහ [I⁻(aq)] වෙන වෙනම ගණනය කරන්න.</li><li>කාල දත්ත භාවිතයෙන් ආරම්භක ප්‍රතික්‍රියා ශීඝ්‍රතාව ගණනය කරන්න. ගණනය කළ ශීඝ්‍රතාව 1/t මඟින් පහසුවෙන් ලබා ගත හැකි බව පෙනේ.</li><li>1/t එදිරියෙන් [Fe³⁺(aq)] සහ 1/t එදිරියෙන් [I⁻(aq)] ප්‍රස්තාර වෙන වෙනම ඇඳ, ප්‍රස්තාරවල හැඩය පිළිබඳ අදහස් දක්වන්න.</li><li>ලබාගත් දත්ත භාවිතයෙන් a, b සහ k හි අගයන් නිර්ණය කර ප්‍රතික්‍රියාවේ ශීඝ්‍රතා ප්‍රකාශනය ලියන්න.</li></ol>" +
      "<p><b>සටහන:</b> ගණනය කළ ආරම්භක ශීඝ්‍රතා අගයන් මනින ලද කාලයේ පරස්පරයට අනුලෝමව සමානුපාතික නිසා 1/t අගයන් ප්‍රතික්‍රියා ශීඝ්‍රතා ලෙස භාවිත කළ හැකි ය. තවද මිශ්‍රණයේ මුළු පරිමාව (50.0 cm³) සියලු පරීක්ෂණවල නියත නිසා, අදාළ ප්‍රභේදවල සාන්ද්‍රණ ඒවායේ පරිමාවලට (V) අනුලෝමව සමානුපාතික වේ. එබැවින් 1/t එදිරියෙන් V ප්‍රස්තාරවලින් එක් එක් ප්‍රතික්‍රියකය සම්බන්ධයෙන් පෙළ පහසුවෙන් ලබා ගත හැකි ය.</p>" +
      "<h4>පශ්චාත් ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>I⁻ මඟින් උත්ප්‍රේරණය වන H₂O₂ වියෝජනය සඳහා රසායනික සමීකරණය ලියන්න.</li><li>2A + B → C ප්‍රතික්‍රියාවේ A හෝ B හි සාන්ද්‍රණය දෙගුණ කළ විට ප්‍රතික්‍රියා ශීඝ්‍රතාව හතර ගුණයක් වන බව සොයා ගන්නා ලදී. ප්‍රතික්‍රියාව සඳහා ශීඝ්‍රතා නියමය ලියන්න.</li><li>ද්‍රව්‍යයක සාන්ද්‍රණය දෙගුණ කළ විට, එම ප්‍රතික්‍රියකය සම්බන්ධයෙන් පෙළ (a) 0 (b) 1 (c) 2 නම් ශීඝ්‍රතාවට ඇති වන බලපෑම කුමක් ද?</li><li>Fe³⁺ හා S₂O₃²⁻ එකට එක් කළ හැකි ද? හේතු දක්වන්න.</li><li>H₂SO₄ හා S₂O₃²⁻ එකට එක් කළ හැකි ද? හේතු දක්වන්න.</li><li>A පරීක්ෂණයේ දී KI සාන්ද්‍රණය අනෙක් ද්‍රාවණවලට වඩා ඉහළ මට්ටමක තබා ගැනීමට හේතුව කුමක් ද?</li><li>මිශ්‍රණයට ජලය එක් කරන්නේ ඇයි?</li></ol>";
  }
})();
