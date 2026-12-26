/* Lumen Practicals · Physics · Experiments 31 and 32 (NIE A/L Physics Practical Handbook)
   31: Internal resistance and e.m.f. of a dry cell (V = E − Ir), with polarisation if the key is held.
   32: Temperature coefficient of resistance of copper with a metre bridge (Rθ = R0(1 + αθ)).
   Uses the bench and heater from px-heat.js (PX.heatKit). */
(function () {
  const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
  const sci10 = (x, dp) => { const [m, e] = x.toExponential(dp).split("e"); return m + " × 10" + String(+e).replace(/./g, ch => SUP[ch]); };
  "use strict";
  const PX = window.PX, K = PX.heatKit;
  const { room, slider, on, rnd } = K;

  /* a meter face drawn on a canvas, refreshed by draw(value) */
  function meter(R, w, h, drawFn) {
    const T = R.T, c = document.createElement("canvas"); c.width = 256; c.height = 192;
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    const g = new T.Group();
    const box = new T.Mesh(new T.BoxGeometry(w, h, 3), new T.MeshStandardMaterial({ color: 0x2b3038, roughness: .5 })); box.position.z = -1.6; g.add(box);
    const face = new T.Mesh(new T.PlaneGeometry(w - .8, h - .8), new T.MeshBasicMaterial({ map: tex })); g.add(face);
    R.scene.add(g);
    return { g, draw(v) { drawFn(c.getContext("2d"), c.width, c.height, v); tex.needsUpdate = true; R.st.invalidate(); } };
  }
  const wire = (R, pts, col) => { const T = R.T; const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2]))), 40, .16, 8), new T.MeshStandardMaterial({ color: col || 0xd62828, roughness: .6 })); R.scene.add(m); return m; };

  /* ============================================================
     31 Internal resistance and e.m.f. of a dry cell
     ============================================================ */
  PX.register({ id: "cell31", guide: guide31, build: build31 });

  function build31(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-cell31", null);
    if (!d) { d = { E: 1.52 + rnd(0, .07), r: .45 + rnd(0, .5) }; PX.store.set("px-cell31", d); }
    const S = { rh: 100, key: false, pol: 0, held: 0 };
    const RP = 10;                                                    // the 10 Ω protective resistor
    const I = () => S.key ? (d.E - S.pol) / (d.r + RP + S.rh) : 0;
    const V = () => S.key ? (d.E - S.pol) - I() * d.r : d.E - S.pol;
    // the cell, the rheostat, a 10 Ω resistor, a tap key, a milliammeter and a digital voltmeter
    const cell = new T.Group(); cell.position.set(-14, 0, 2); R.scene.add(cell);
    const cb = new T.Mesh(new T.CylinderGeometry(1.7, 1.7, 6, 24), new T.MeshStandardMaterial({ color: 0x1f6feb, roughness: .4 })); cb.position.y = 3; cell.add(cb);
    const cap = new T.Mesh(new T.CylinderGeometry(.5, .5, .6, 16), new T.MeshStandardMaterial({ color: 0xc0c6cc, metalness: .9, roughness: .3 })); cap.position.y = 6.3; cell.add(cap);
    const rhe = new T.Group(); rhe.position.set(0, 0, -6); R.scene.add(rhe);
    const coil = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 18, 24, 1, true), new T.MeshStandardMaterial({ color: 0xa87b4f, roughness: .7 })); coil.rotation.z = Math.PI / 2; coil.position.y = 3; rhe.add(coil);
    const rail = new T.Mesh(new T.BoxGeometry(18, .3, .3), new T.MeshStandardMaterial({ color: 0x9aa3ad, metalness: .9, roughness: .3 })); rail.position.y = 5.3; rhe.add(rail);
    const slide = new T.Mesh(new T.BoxGeometry(1.4, 1.6, 1.4), new T.MeshStandardMaterial({ color: 0x2b3038 })); slide.position.y = 5; rhe.add(slide);
    const res10 = new T.Mesh(new T.CylinderGeometry(.5, .5, 3, 16), new T.MeshStandardMaterial({ color: 0xd9b382, roughness: .6 })); res10.rotation.z = Math.PI / 2; res10.position.set(-6, 1, 6); R.scene.add(res10);
    const keyG = new T.Group(); keyG.position.set(6, 0, 6); R.scene.add(keyG);
    const kb = new T.Mesh(new T.BoxGeometry(5, .8, 3), new T.MeshStandardMaterial({ color: 0x5c3d24, roughness: .7 })); kb.position.y = .4; keyG.add(kb);
    const lever = new T.Mesh(new T.BoxGeometry(4, .25, .7), new T.MeshStandardMaterial({ color: 0xb87333, metalness: .9, roughness: .3 })); lever.position.set(0, 1.4, 0); lever.geometry.translate(1.6, 0, 0); lever.position.x = -1.8; keyG.add(lever);
    const mA = meter(R, 9, 7, (g, w, h, v) => {
      g.fillStyle = "#f7f5ee"; g.fillRect(0, 0, w, h); g.strokeStyle = "#222"; g.fillStyle = "#222"; g.textAlign = "center";
      for (let i = 0; i <= 200; i += 10) { const a = Math.PI * (1.15 - i / 200 * .3 * 3.0 / 3 * 2.33); const r1 = 120, r2 = i % 50 === 0 ? 100 : 110; g.lineWidth = i % 50 === 0 ? 3 : 1.5; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * r1, h + 10 - Math.sin(a) * r1); g.lineTo(w / 2 + Math.cos(a) * r2, h + 10 - Math.sin(a) * r2); g.stroke(); if (i % 50 === 0) { g.font = "bold 18px sans-serif"; g.fillText(String(i), w / 2 + Math.cos(a) * 86, h + 16 - Math.sin(a) * 86); } }
      g.font = "bold 20px sans-serif"; g.fillText("mA", w / 2, 60);
      const a = Math.PI * (1.15 - Math.min(200, v) / 200 * .7); g.strokeStyle = "#c81e1e"; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, h + 10); g.lineTo(w / 2 + Math.cos(a) * 118, h + 10 - Math.sin(a) * 118); g.stroke();
    });
    mA.g.position.set(14, 5, -2); mA.g.rotation.y = -.35;
    const vm = meter(R, 9, 5, (g, w, h, v) => { g.fillStyle = "#0b1a10"; g.fillRect(0, 0, w, h); g.fillStyle = "#7cfc9a"; g.font = "bold 64px monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(v.toFixed(3) + "V", w / 2, h / 2); });
    vm.g.position.set(-10, 4, -8); vm.g.rotation.y = .3;
    wire(R, [[-14, 6.6, 2], [-12, 9, 0], [-10, 6, -6]], 0xd62828); wire(R, [[-14, 6.6, 2], [-10, 6, 4], [-7.5, 1, 6]], 0xd62828);
    wire(R, [[-4.5, 1, 6], [0, 3, 7], [4, 1.2, 6]], 0x222222); wire(R, [[8, 1.2, 6], [12, 4, 3], [14, 2, -1]], 0x222222); wire(R, [[14, 2, -3], [10, 6, -6], [9, 5.3, -6]], 0x222222);
    wire(R, [[-9, 5.3, -6], [-12, 3, -2], [-14, .5, 2]], 0x222222);
    st.label("වියළි කෝෂය", new T.Vector3(-14, 9, 2), "tag"); st.label("ධාරා නියාමකය", new T.Vector3(0, 8, -6), "tag"); st.label("ස්පර්ශ යතුර", new T.Vector3(6, 4, 6), "tag"); st.label("10 Ω", new T.Vector3(-6, 3.5, 6), "tag");
    const o = st.orbit, VIEWS = { all: st.camera.aspect < .9 ? { theta: .15, phi: 1.0, dist: 66, target: new T.Vector3(0, 3, 0) } : { theta: .15, phi: 1.02, dist: 54, target: new T.Vector3(0, 3, 0) } };
    o.minDist = 12; o.maxDist = 160; o.panLimit = 30; Object.assign(o, VIEWS.all); o.target.copy(VIEWS.all.target); o.apply();
    st.panCenter = new T.Vector3(0, 3, 0);
    const readI = () => Math.round(I() * 1000), readV = () => Math.round(V() * 1000) / 1000;
    const readout = () => '<div><small>මිලිඇමීටරය I</small><b>' + readI() + ' mA</b></div><div><small>ඩිජිටල් වෝල්ට්මීටරය V</small><b>' + readV().toFixed(3) + ' V</b></div><div><small>යතුර</small><b>' + (S.key ? "ඔබා ඇත" : "විවෘතයි") + "</b></div>";
    st.tick(dt => {
      const s = dt / 1000;
      if (S.key) { S.held += s; S.pol = Math.min(.12, S.pol + I() * .02 * s * (S.held > 4 ? 3 : 1)); } else { S.held = 0; S.pol = Math.max(0, S.pol - .03 * s); }
      slide.position.x = -8.5 + S.rh / 100 * 17; lever.rotation.z = S.key ? -.12 : 0;
      mA.draw(readI()); vm.draw(readV());
      const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout();
      if (S.key && S.held > 6) ctx.hint("යතුර දිගු වේලාවක් ඔබා තැබීමෙන් කෝෂය ධ්‍රැවීකරණය වී වෝල්ටීයතාව අඩු වේ. පාඨාංකය ගත් පසු යතුර මුදා හරින්න.", 0);
      return true;
    });
    let justAdded = 0;
    function results() {
      const rows = ctx.results.all(), pts = rows.map(r => [r.i / 1000, r.v]);
      const fit = pts.length >= 3 ? ui.linfit(pts) : null;
      return '<div class="px-tbl"><h4>31.1 වගුව' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" +
        (rows.length ? '<div class="px-tw"><table><thead><tr><th>#</th><th>I / mA</th><th>V / V</th></tr></thead><tbody>' + rows.map((r, i) => "<tr" + (justAdded === r.ts ? ' class="new"' : "") + "><td>" + (i + 1) + "</td><td>" + r.i + "</td><td>" + r.v.toFixed(3) + "</td></tr>").join("") + "</tbody></table></div>" : '<div class="px-empty">I 25 mA බැගින් වෙනස් කරමින් පාඨාංක ගන්න.</div>') + "</div>" +
        (pts.length >= 2 ? '<div class="px-graph"><h4>V එදිරියෙන් I</h4><canvas id="pxPlot" width="640" height="440"></canvas>' + (fit ? "<p>අනුක්‍රමණය = " + fit.m.toFixed(3) + " Ω ⇒ <b class=\"px-good\">r = " + (-fit.m).toFixed(2) + " Ω</b>, අන්තඃඛණ්ඩය <b class=\"px-good\">E = " + fit.c.toFixed(3) + " V</b></p>" : "") + "</div>" : "");
    }
    function render() {
      const n = ctx.results.all().length;
      const h = ui.step(1, 1, "V හා I පාඨාංක ගැනීම",
        "ධාරා නියාමකය උපරිම ප්‍රතිරෝධයට සකසා, K යතුර විවෘතව තිබියදී වෝල්ට්මීටර පාඨාංකය සටහන් කරන්න (I = 0). ඉන් පසු K යතුර ඔබා, ධාරා නියාමකයේ ප්‍රතිරෝධය අඩු කරමින් I 25 mA බැගින් වෙනස් කර අනුරූප V පාඨාංක ගන්න. පාඨාංකය ගන්නා කෙටි කාලයට පමණක් යතුර ඔබන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" + slider("pxRh", "ධාරා නියාමකය", 0, 100, .5, S.rh, ["0 Ω", "100 Ω"]) +
        '<div class="px-row"><button type="button" class="px-btn ' + (S.key ? "warn" : "") + ' wide" id="pxKey">' + (S.key ? "යතුර මුදා හරින්න" : "K යතුර ඔබන්න") + '</button><button type="button" class="px-btn pri wide" id="pxRec">V හා I සටහන් කරන්න (' + n + ")</button></div>");
      ctx.pane.innerHTML = h + results(); justAdded = 0; wire2();
      const rows = ctx.results.all();
      ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: rows.map(r => [r.i / 1000, r.v]), color: "#1c7ed6", fit: "line" }], xLabel: "I / A", yLabel: "V / V", xRange: [0, .16], yRange: [Math.min(1.3, ...rows.map(r => r.v)) - .05, d.E + .08] });
    }
    function wire2() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      const rs = pane.querySelector("#pxRh"); if (rs) rs.oninput = () => { S.rh = +rs.value; };
      on(pane, "#pxKey", () => { S.key = !S.key; if (!S.key) ctx.hint(""); render(); });
      on(pane, "#pxRec", () => {
        const rows = ctx.results.all(), i = S.key ? readI() : 0;
        if (rows.some(r => Math.abs(r.i - i) < 12)) { ctx.hint(i === 0 ? "I = 0 පාඨාංකය දැනටමත් ඇත. යතුර ඔබා ධාරාව වෙනස් කරන්න." : "ධාරාව 25 mA පමණ වෙනස් කර ඊළඟ පාඨාංකය ගන්න", 2600); return; }
        const ts = Date.now(); ctx.results.add({ i, v: readV(), ts }); justAdded = ts;
        if (S.key) { S.key = false; ctx.hint("හොඳයි. කෝෂය ධ්‍රැවීකරණය නොවීමට යතුර මුදා හැරිණි.", 1800); }
        render();
      });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     32 Temperature coefficient of resistance with a metre bridge
     ============================================================ */
  PX.register({ id: "bridge32", guide: guide32, build: build32 });

  function build32(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-bridge32", null);
    if (!d) { d = { R0: 86 + rnd(0, 8), alpha: .0042 + rnd(0, .0002), RB: 100, t0: 28 + rnd(0, 2) }; PX.store.set("px-bridge32", d); }
    const S = { tw: d.t0, tc: d.t0, burner: false, stir: 0, jockey: 50, k2: false, speed: 1 };
    const lTrue = () => { const Rt = d.R0 * (1 + d.alpha * S.tc); return 100 * Rt / (Rt + d.RB); };
    // the metre bridge
    const base = new T.Mesh(new T.BoxGeometry(110, 1.2, 16), new T.MeshStandardMaterial({ color: 0xa87b4f, roughness: .7 })); base.position.set(0, .6, 6); R.scene.add(base);
    const scaleTex = R.kit.canvasTex(2048, 64, (g, w, h) => { g.fillStyle = "#efe6cc"; g.fillRect(0, 0, w, h); g.fillStyle = "#1d1d1d"; for (let i = 0; i <= 1000; i++) { const x = 4 + i * (w - 8) / 1000, l = i % 100 === 0 ? 40 : i % 10 === 0 ? 26 : i % 5 === 0 ? 16 : 9; g.fillRect(x, 0, 1.5, l); if (i % 100 === 0) { g.font = "bold 20px sans-serif"; g.textAlign = "center"; g.fillText(String(i / 10), x, 60); } } });
    const scale = new T.Mesh(new T.BoxGeometry(100, .2, 3), new T.MeshStandardMaterial({ map: scaleTex, roughness: .6 })); scale.position.set(0, 1.3, 9); R.scene.add(scale);
    const bw = new T.Mesh(new T.CylinderGeometry(.08, .08, 100, 8), new T.MeshStandardMaterial({ color: 0xd0d4d8, metalness: .9, roughness: .25 })); bw.rotation.z = Math.PI / 2; bw.position.set(0, 1.5, 7); R.scene.add(bw);
    const strip = new T.MeshStandardMaterial({ color: 0xb87333, metalness: .9, roughness: .3 });
    [[-52, 2], [52, 2], [0, 1]].forEach(([x, z]) => { const m = new T.Mesh(new T.BoxGeometry(x ? 4 : 30, .4, x ? 12 : 2), strip); m.position.set(x, 1.4, z); R.scene.add(m); });
    const jockey = new T.Group(); R.scene.add(jockey);
    const jb = new T.Mesh(new T.BoxGeometry(2, 1.6, 3), new T.MeshStandardMaterial({ color: 0x2b3038 })); jb.position.y = 2.6; jockey.add(jb);
    const jtip = new T.Mesh(new T.ConeGeometry(.3, 1, 10), new T.MeshStandardMaterial({ color: 0xc0c6cc, metalness: .9 })); jtip.rotation.x = Math.PI; jtip.position.y = 1.7; jockey.add(jtip);
    // resistance box, galvanometer, cell and the coil in a water bath on a heater
    const rbox = new T.Mesh(new T.BoxGeometry(14, 4, 7), new T.MeshStandardMaterial({ color: 0x3a2a1c, roughness: .6 })); rbox.position.set(-30, 2, -10); R.scene.add(rbox);
    const galv = meter(R, 8, 6, (g, w, h, v) => {
      g.fillStyle = "#f7f5ee"; g.fillRect(0, 0, w, h); g.strokeStyle = "#222"; g.fillStyle = "#222"; g.textAlign = "center";
      for (let i = -5; i <= 5; i++) { const a = Math.PI / 2 - i * .12; g.lineWidth = i ? 1.5 : 3; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 120, h + 20 - Math.sin(a) * 120); g.lineTo(w / 2 + Math.cos(a) * (i ? 108 : 100), h + 20 - Math.sin(a) * (i ? 108 : 100)); g.stroke(); }
      g.font = "bold 22px sans-serif"; g.fillText("G", w / 2, 64);
      const a = Math.PI / 2 - Math.max(-1, Math.min(1, v)) * .6; g.strokeStyle = "#c81e1e"; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, h + 20); g.lineTo(w / 2 + Math.cos(a) * 118, h + 20 - Math.sin(a) * 118); g.stroke();
    });
    galv.g.position.set(0, 4.5, -8);
    const heat = R.heater(32, -10);
    const bath = R.beaker(32, heat.top, -10, 6, 13, .8);
    const coil = new T.Mesh(new T.CylinderGeometry(1.4, 1.4, 6, 20), new T.MeshStandardMaterial({ color: 0xb87333, metalness: .7, roughness: .4 })); coil.position.set(31, heat.top + 5, -10); R.scene.add(coil);
    const th = R.thermometer(22, 110); th.g.position.set(35, heat.top + 1, -8.5);
    const stirrer = new T.Mesh(new T.TorusGeometry(4.6, .14, 6, 28), R.glass(.7)); stirrer.rotation.x = Math.PI / 2; R.scene.add(stirrer);
    wire(R, [[-52, 1.6, 2], [-46, 6, -6], [-37, 3, -10]], 0x222222); wire(R, [[52, 1.6, 2], [44, 9, -6], [31, heat.top + 9, -10]], 0x222222);
    wire(R, [[0, 1.6, 1], [0, 3, -4], [0, 2, -6.5]], 0xd62828); wire(R, [[0, 6, -8], [S.jockey - 50, 9, -2], [0, 4, 6]], 0xd62828);
    st.label("ප්‍රතිරෝධ පෙට්ටිය R<sub>B</sub>", new T.Vector3(-30, 6, -10), "tag"); st.label("ගැල්වනෝමීටරය", new T.Vector3(0, 9, -8), "tag"); st.label("තඹ දඟරය (ජලයේ)", new T.Vector3(32, heat.top + 16, -10), "tag");
    const o = st.orbit, VIEWS = {
      all: st.camera.aspect < .9 ? { theta: .1, phi: 1.0, dist: 120, target: new T.Vector3(0, 8, 0) } : { theta: .1, phi: 1.02, dist: 96, target: new T.Vector3(0, 8, 0) },
      scale: { theta: 0, phi: .75, dist: 34, target: new T.Vector3(0, 1.5, 7) }
    };
    o.minDist = 12; o.maxDist = 220; o.panLimit = 60; Object.assign(o, VIEWS.all); o.target.copy(VIEWS.all.target); o.apply();
    st.panCenter = new T.Vector3(0, 8, 0);
    ctx.views([["all", "සියල්ල"], ["scale", "මීටර කෝදුව"]], "all", k => st.fly(VIEWS[k]));
    const deflect = () => Math.max(-1, Math.min(1, (lTrue() - S.jockey) * (S.k2 ? .55 : .06)));
    const readT = () => Math.round(S.tw * 2) / 2;
    const readout = () => '<div><small>උෂ්ණත්වය θ</small><b>' + readT().toFixed(1) + ' °C</b></div><div><small>සන්තුලන දිග l</small><b>' + S.jockey.toFixed(1) + ' cm</b></div><div><small>ගැල්වනෝමීටරය</small><b>' + (Math.abs(deflect()) < .03 ? "ශුන්‍ය උත්ක්‍රමණය" : (deflect() > 0 ? "දකුණට" : "වමට")) + "</b></div><div><small>K₂</small><b>" + (S.k2 ? "වසා ඇත" : "විවෘතයි") + "</b></div>";
    st.tick(dt => {
      const s = dt / 1000 * S.speed;
      S.tw += ((S.burner ? .45 : 0) - .004 * (S.tw - d.t0)) * s; S.tw = Math.min(S.tw, 99.5);
      S.tc += (S.tw - S.tc) * Math.min(1, (.06 + (S.stir > 0 ? .35 : 0)) * s);
      if (S.stir > 0) S.stir -= dt / 1000;
      const sy = S.stir > 0 ? Math.sin(performance.now() / 120) * 2 : 0; stirrer.position.set(32, heat.top + 3 + sy, -10);
      heat.on(S.burner); th.set(S.tw); jockey.position.set(S.jockey - 50, 0, 7); galv.draw(deflect());
      bath.mat.color.setHSL(.57, .65, .7 - Math.max(0, S.tw - 30) * .0015);
      const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout();
      st.invalidate();
      return true;
    });
    let justAdded = 0;
    function results() {
      const rows = ctx.results.all(), pts = rows.map(r => [r.th, r.l / (100 - r.l)]);
      const fit = pts.length >= 3 ? ui.linfit(pts) : null;
      return '<div class="px-tbl"><h4>32.1 වගුව' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" +
        (rows.length ? '<div class="px-tw"><table><thead><tr><th>#</th><th>θ / °C</th><th>l / cm</th><th>l/(100 − l)</th></tr></thead><tbody>' + rows.map((r, i) => "<tr" + (justAdded === r.ts ? ' class="new"' : "") + "><td>" + (i + 1) + "</td><td>" + r.th.toFixed(1) + "</td><td>" + r.l.toFixed(1) + "</td><td>" + (r.l / (100 - r.l)).toFixed(4) + "</td></tr>").join("") + "</tbody></table></div>" : '<div class="px-empty">සෑම 10 °C පමණ උෂ්ණත්ව වැඩිවීමකට පසු සන්තුලන දිග l සටහන් කරන්න (පාඨාංක හයක්).</div>') + "</div>" +
        (pts.length >= 2 ? '<div class="px-graph"><h4>l/(100 − l) එදිරියෙන් θ</h4><canvas id="pxPlot" width="640" height="440"></canvas>' + (fit ? "<p>අනුක්‍රමණය = " + sci10(fit.m, 3) + ", අන්තඃඛණ්ඩය = " + fit.c.toFixed(4) + " ⇒ <b class=\"px-good\">α = අනුක්‍රමණය / අන්තඃඛණ්ඩය = " + sci10(fit.m / fit.c, 2) + " K⁻¹</b> (තඹ සම්මත අගය 4.3 × 10⁻³ K⁻¹)</p>" : "") + "</div>" : "");
    }
    function render() {
      const n = ctx.results.all().length;
      const h = ui.step(1, 1, "සන්තුලන ලක්ෂ්‍ය සෙවීම",
        "K₁ වසා K₂ විවෘතව තබා, ජලය හොඳින් කලතා, ස්පර්ශ යතුර (ජොකිය) චලනය කරමින් දළ සන්තුලන ලක්ෂ්‍යය සොයන්න. ඉන් පසු K₂ වසා නිවැරදි සන්තුලන ලක්ෂ්‍යය සොයා l මැන ගන්න. කලතමින් ජලය රත් කර සෑම 10 °C පමණ උෂ්ණත්ව වැඩිවීමකට අනුරූප සන්තුලන දිග l සටහන් කරන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" + slider("pxJ", "ජොකියේ පිහිටීම (cm)", 0, 100, .1, S.jockey, ["0", "100"]) +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxJm" aria-label="ජොකිය 0.1 cm වමට">◀ 0.1 cm</button><button type="button" class="px-btn wide" id="pxJp" aria-label="ජොකිය 0.1 cm දකුණට">0.1 cm ▶</button></div>' +
        '<div class="px-chips"><button type="button" class="px-chip" id="pxK2" aria-pressed="' + S.k2 + '">K₂ ' + (S.k2 ? "වසා ඇත (සංවේදී)" : "විවෘතයි (දළ)") + "</button>" + [1, 5, 10].map(sp => '<button type="button" class="px-chip" data-sp="' + sp + '" aria-pressed="' + (sp === S.speed) + '">×' + sp + "</button>").join("") + "</div>" +
        '<div class="px-row"><button type="button" class="px-btn ' + (S.burner ? "warn" : "") + ' wide" id="pxBurn">' + (S.burner ? "දාහකය ඉවත් කරන්න" : "දාහකය දල්වන්න") + '</button><button type="button" class="px-btn wide" id="pxStir">කලතන්න</button></div>' +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">θ හා l සටහන් කරන්න (' + n + ")</button></div>" +
        '<p class="px-tip">ඉඟිය: “මීටර කෝදුව” දසුනෙන් ජොකියේ පිහිටීම හොඳින් බලන්න. K₂ විවෘතව තිබියදී 5 kΩ ප්‍රතිරෝධකය ගැල්වනෝමීටරය ආරක්ෂා කරයි.</p>');
      ctx.pane.innerHTML = h + results(); justAdded = 0; wire3();
      const rows = ctx.results.all();
      ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: rows.map(r => [r.th, r.l / (100 - r.l)]), color: "#e8590c", fit: "line" }], xLabel: "θ / °C", yLabel: "l / (100 − l)", xRange: [0, 100], yRange: [.7, 1.4] });
    }
    function wire3() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      const js = pane.querySelector("#pxJ"), rdNow = () => { const r = pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); st.invalidate(); };
      if (js) js.oninput = () => { S.jockey = +js.value; rdNow(); };
      const nudge = dl => { S.jockey = Math.max(0, Math.min(100, Math.round((S.jockey + dl) * 10) / 10)); if (js) js.value = S.jockey; const o = js && js.closest(".px-slider")?.querySelector("output"); if (o) o.textContent = S.jockey.toFixed(1); rdNow(); };
      on(pane, "#pxJm", () => nudge(-.1)); on(pane, "#pxJp", () => nudge(.1));
      on(pane, "#pxK2", () => { S.k2 = !S.k2; render(); });
      pane.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => { S.speed = +b.dataset.sp; pane.querySelectorAll("[data-sp]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
      on(pane, "#pxBurn", () => { S.burner = !S.burner; if (!S.burner) ctx.hint("ජලය කලතා, උෂ්ණත්වය නිශ්චල වන තුරු රැඳී සිටින්න", 2600); render(); });
      on(pane, "#pxStir", () => { S.stir = 3; });
      on(pane, "#pxRec", () => {
        if (S.burner) { ctx.hint("පළමුව දාහකය ඉවත් කර ජලය කලතන්න", 2400); return; }
        if (Math.abs(S.tw - S.tc) > .4) { ctx.hint("දඟරය තවම ජලයේ උෂ්ණත්වයට පැමිණ නැත. කලතා රැඳී සිටින්න.", 2800); return; }
        if (!S.k2) { ctx.hint("K₂ වසා නිවැරදි සන්තුලන ලක්ෂ්‍යය සොයන්න", 2600); return; }
        if (Math.abs(deflect()) > .06) { ctx.hint("ගැල්වනෝමීටරය තවම උත්ක්‍රමණය වේ. ශුන්‍ය උත්ක්‍රමණය ලැබෙන තුරු ජොකිය සකසන්න.", 2800); return; }
        const rows = ctx.results.all(), t = readT();
        if (rows.some(r => Math.abs(r.th - t) < 5)) { ctx.hint("තවත් 10 °C පමණ රත් කර ඊළඟ පාඨාංකය ගන්න", 2600); return; }
        const ts = Date.now(); ctx.results.add({ th: t, l: Math.round(S.jockey * 10) / 10, ts }); justAdded = ts; render();
      });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     Guides (NIE A/L Physics Practical Handbook, Experiments 31 and 32), in Sinhala
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) භෞතික විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  function guide31() {
    return SRC + "31</div><h3>වියළි කෝෂයක අභ්‍යන්තර ප්‍රතිරෝධය සහ විද්‍යුත්ගාමක බලය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>වියළි කෝෂයක්, මිලිඇමීටරයක්, ඩිජිටල් වෝල්ට්මීටරයක්, ධාරා නියාමකයක් (0 – 100 Ω), ස්පර්ශ යතුරක්, සම්බන්ධක කම්බි සහ 10 Ω ප්‍රතිරෝධකයක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>31.1 රූපයේ පරිපථයේ කෝෂයේ විද්‍යුත්ගාමක බලය E ද, අභ්‍යන්තර ප්‍රතිරෝධය r ද, පරිපථයේ ධාරාව I ද, කෝෂයේ අග්‍ර අතර විභව අන්තරය V ද නම්,</p>" +
      '<div class="eq">E = V + Ir &nbsp;⇒&nbsp; V = −rI + E</div><p>I ට එදිරිව V ප්‍රස්තාරගත කළ විට, ප්‍රස්තාරයේ අනුක්‍රමණය = −r සහ අන්තඃඛණ්ඩය = E.</p>' +
      "<h4>ක්‍රමය</h4><p>31.1 රූපයේ පරිදි පරිපථය සකසා ධාරා නියාමකය උපරිම ප්‍රතිරෝධයට සකසන්න. K යතුර විවෘතව තිබියදී වෝල්ට්මීටරයේ පාඨාංකය නිරීක්ෂණය කර 31.1 වගුවේ සටහන් කරන්න. ඊළඟට K යතුර වසා, ධාරා නියාමකයේ ප්‍රතිරෝධය අඩු කරමින් I හි අගය වරකට 0.025 A (25 mA) බැගින් වෙනස් කරමින් අදාළ වෝල්ට්මීටර පාඨාංක මිලිඇමීටරයෙන් ලැබෙන I හි පාඨාංක සමඟ ලබා ගෙන 31.1 වගුවේ සටහන් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>I (mA)</th><td></td></tr><tr><th>V (V)</th><td></td></tr></table><p>I ට එදිරිව V ප්‍රස්තාරගත කරන්න. ප්‍රස්තාරයේ අනුක්‍රමණය හා අන්තඃඛණ්ඩය ගණනය කර සිද්ධාන්තයේ දැක්වෙන පරිදි කෝෂයේ අභ්‍යන්තර ප්‍රතිරෝධය (r) හා විද්‍යුත්ගාමක බලය (E) ලබා ගන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>උපකරණවල ආරක්ෂාව සඳහා ගත් ක්‍රියාමාර්ග හා පරීක්ෂණයේ දෝෂ අවම කිරීමට ගත් ක්‍රියාමාර්ග සාකච්ඡා කරන්න.</p>" +
      "<h4>සටහන</h4><p>දිගු වේලාවක් විශාල ධාරාවක් ලබා ගැනීම නිසා වියළි කෝෂය ධ්‍රැවීකරණය වී ඉක්මනින් විසර්ජනය වේ. උපරිම ධාරාව සීමා කිරීමට 10 Ω ප්‍රතිරෝධකය භාවිත වේ. ස්පර්ශ යතුර කෙටි කාලයක් පමණක් ධාරාව ගලා යාමට උපකාරී වේ; නමුත් හොඳ ස්පර්ශයක් සඳහා යතුර ප්‍රමාණවත් තරම් තදින් ඔබා තිබිය යුතු ය. ඩිජිටල් වෝල්ට්මීටරයක අභ්‍යන්තර ප්‍රතිරෝධය ඉතා විශාල නිසා එය හරහා යන ධාරාව නොසලකා හැරිය හැකි ය. එබැවින් කෝෂය හරහා විභව අන්තරය නිවැරදිව මැනීමට ඩිජිටල් වෝල්ට්මීටරයක් භාවිත කිරීම අවශ්‍ය ය.</p>";
  }
  function guide32() {
    return SRC + "32</div><h3>මීටර සේතුව භාවිතයෙන් ලෝහයක (Cu) ප්‍රතිරෝධයේ උෂ්ණත්ව සංගුණකය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>100 Ω පමණ ප්‍රතිරෝධයක් ඇති පරිවරණය කළ තඹ කම්බි (40 SWG) දඟරයක්, මධ්‍ය ශුන්‍ය ගැල්වනෝමීටරයක්, ස්පර්ශ යතුරක් (ජොකිය), ප්ලග් යතුරු දෙකක්, 2 V ඊයම් සංචායකයක් හෝ ශ්‍රේණිගත 1.2 V Ni-Cd කෝෂ දෙකක්, (0 – 100) °C උෂ්ණත්වමානයක්, ජල තාපකයක්, කම්බි දැලක්, තෙපාවක්, බන්සන් දාහකයක්, මීටර සේතුවක්, 5 kΩ ප්‍රතිරෝධකයක්, ප්‍රතිරෝධ පෙට්ටියක් (0 – 500 Ω), ධාරා නියාමකයක් සහ සම්බන්ධක කම්බි.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>32.1 රූපයේ පරිදි සේතුව සන්තුලනය වූ විට ප්‍රතිරෝධ පෙට්ටියේ අගය R<sub>B</sub> ද, θ °C දී දඟරයේ ප්‍රතිරෝධය R<sub>θ</sub> ද, 0 °C දී එහි ප්‍රතිරෝධය R₀ ද නම්,</p>" +
      '<div class="eq">R<sub>θ</sub>/R<sub>B</sub> = l/(100 − l) &nbsp;සහ&nbsp; R<sub>θ</sub> = R₀(1 + αθ)</div><div class="eq">l/(100 − l) = (R₀α/R<sub>B</sub>)θ + R₀/R<sub>B</sub></div>' +
      "<p>θ ට එදිරිව l/(100 − l) ප්‍රස්තාරගත කළ විට අනුක්‍රමණය = R₀α/R<sub>B</sub> හා අන්තඃඛණ්ඩය = R₀/R<sub>B</sub> වේ. එබැවින් ප්‍රතිරෝධයේ උෂ්ණත්ව සංගුණකය α = අනුක්‍රමණය / අන්තඃඛණ්ඩය.</p>" +
      "<h4>ක්‍රමය</h4><p>32.1 රූපයේ පරිදි පරිපථය සම්බන්ධ කරන්න. K₁ ස්විචය වසා K₂ විවෘතව තබා ආරම්භක උෂ්ණත්වය θ සටහන් කරන්න. ජලය හොඳින් කලතා දළ සන්තුලන ලක්ෂ්‍යය ලබා ගන්න. ඊළඟට K₂ ස්විචය වසා නිවැරදි සන්තුලන ලක්ෂ්‍යය ලබා ගන්න. l දිග මැන සටහන් කරන්න. කලතමින් ජලය රත් කර සෑම 10 °C උෂ්ණත්ව වැඩිවීමකටම අදාළ සන්තුලන දිග l ලබා ගෙන උෂ්ණත්වය (θ) සමඟ 32.1 වගුවේ සටහන් කරන්න. පාඨාංක යුගල හයක් පමණ ලබා ගන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>θ (°C)</th><td></td></tr><tr><th>l (cm)</th><td></td></tr><tr><th>l/(100 − l)</th><td></td></tr></table><p>θ ට එදිරිව l/(100 − l) ප්‍රස්තාරගත කර අනුක්‍රමණය හා අන්තඃඛණ්ඩය ලබා ගන්න. සිද්ධාන්තයේ පරිදි ප්‍රතිරෝධයේ උෂ්ණත්ව සංගුණකය (α) ගණනය කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>පරීක්ෂණයේ දී සිදු විය හැකි දෝෂ හා ඒවා වළක්වා ගැනීමට ගත යුතු ක්‍රියාමාර්ග සාකච්ඡා කරන්න. දත්ත පොතෙන් α හි සම්මත අගය ලබා ගෙන ඔබේ පරීක්ෂණාත්මක අගයේ ප්‍රතිශත දෝෂය ගණනය කර දෝෂය සාකච්ඡා කරන්න.</p>" +
      "<h4>සටහන</h4><p>කම්බි දඟරය සකස් කිරීමේ දී සෙන්ටිමීටර 10 ක් පමණ දිග, විෂ්කම්භය 2.5 cm පමණ වූ සිලින්ඩරාකාර ලී කැබැල්ලක් හා මීටර 5 ක් පමණ දිග පරිවරණය කළ තඹ කම්බියක් (40 SWG) ගන්න. කම්බිය ද්විත්ව නූලක් ලෙස නවා 32.3 රූපයේ පරිදි ලී කැබැල්ල වටා ඔතන්න.</p>";
  }
})();
