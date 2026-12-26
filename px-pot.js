/* Lumen Practicals · Physics · Experiments 33 and 34 (NIE A/L Physics Practical Handbook)
   33: Comparing the e.m.f.s of two cells (Leclanché and Daniell) with the potentiometer, E1/E2 = l1/l2.
   34: Internal resistance of a dry cell with the potentiometer, 1/l = (Kr/E)(1/R) + K/E.
   Uses the bench from px-heat.js (PX.heatKit) and exports PX.elecKit (meters, wires, keys) for px-semi.js. */
(function () {
  "use strict";
  const PX = window.PX, K = PX.heatKit;
  const { room, slider, on, rnd } = K;

  /* ---------- shared electrical pieces ---------- */
  /** A meter: a dark case with a canvas face, redrawn by draw(value). */
  function meter(R, w, h, drawFn) {
    const T = R.T, c = document.createElement("canvas"); c.width = 256; c.height = 192;
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    const g = new T.Group();
    const box = new T.Mesh(new T.BoxGeometry(w, h, 3), new T.MeshStandardMaterial({ color: 0x2b3038, roughness: .5 })); box.position.z = -1.6; g.add(box);
    const face = new T.Mesh(new T.PlaneGeometry(w - .8, h - .8), new T.MeshBasicMaterial({ map: tex })); g.add(face);
    R.scene.add(g);
    let last = null;
    return { g, draw(v) { const key = typeof v === "number" ? Math.round(v * 1000) : JSON.stringify(v); if (key === last) return; last = key; drawFn(c.getContext("2d"), c.width, c.height, v); tex.needsUpdate = true; R.st.invalidate(); } };
  }
  /** A centre-zero galvanometer face (v from −1 to 1). */
  const galvFace = (g, w, h, v) => {
    g.fillStyle = "#f7f5ee"; g.fillRect(0, 0, w, h); g.strokeStyle = "#222"; g.fillStyle = "#222"; g.textAlign = "center";
    for (let i = -10; i <= 10; i++) { const a = Math.PI / 2 - i * .065; const L = i % 5 === 0 ? 22 : 12; g.lineWidth = i ? 1.6 : 3.4; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 122, h + 24 - Math.sin(a) * 122); g.lineTo(w / 2 + Math.cos(a) * (122 - L), h + 24 - Math.sin(a) * (122 - L)); g.stroke(); }
    g.font = "bold 26px sans-serif"; g.fillText("G", w / 2, 70);
    const a = Math.PI / 2 - Math.max(-1, Math.min(1, v)) * .66; g.strokeStyle = "#c81e1e"; g.lineWidth = 3.4; g.beginPath(); g.moveTo(w / 2, h + 24); g.lineTo(w / 2 + Math.cos(a) * 124, h + 24 - Math.sin(a) * 124); g.stroke();
  };
  /** A moving-coil meter with a scale 0..max (v in the same units). */
  const needleFace = (unit, max, major) => (g, w, h, v) => {
    g.fillStyle = "#f7f5ee"; g.fillRect(0, 0, w, h); g.strokeStyle = "#222"; g.fillStyle = "#222"; g.textAlign = "center"; g.textBaseline = "middle";
    const ang = x => Math.PI * (.85 - .7 * x / max);
    const n = 50;
    for (let i = 0; i <= n; i++) { const x = max * i / n, a = ang(x), big = i % (n / (max / major)) === 0; g.lineWidth = big ? 3 : 1.4; const r2 = big ? 98 : 108; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 120, h + 12 - Math.sin(a) * 120); g.lineTo(w / 2 + Math.cos(a) * r2, h + 12 - Math.sin(a) * r2); g.stroke(); if (big) { g.font = "bold 17px sans-serif"; g.fillText(String(+x.toFixed(2)), w / 2 + Math.cos(a) * 84, h + 12 - Math.sin(a) * 84); } }
    g.font = "bold 22px sans-serif"; g.fillText(unit, w / 2, 70);
    const a = ang(Math.max(0, Math.min(max * 1.02, v))); g.strokeStyle = "#c81e1e"; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, h + 12); g.lineTo(w / 2 + Math.cos(a) * 122, h + 12 - Math.sin(a) * 122); g.stroke();
  };
  const digiFace = (unit, dp) => (g, w, h, v) => { g.fillStyle = "#0b1a10"; g.fillRect(0, 0, w, h); g.fillStyle = "#7cfc9a"; g.font = "bold 58px monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(v.toFixed(dp) + unit, w / 2, h / 2); };
  const wire = (R, pts, col, r) => { const T = R.T; const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2]))), 48, r || .16, 8), new T.MeshStandardMaterial({ color: col || 0xd62828, roughness: .6 })); R.scene.add(m); return m; };
  /** A plug or tap key on a wooden base; set(closed). */
  function key(R, x, z, name) {
    const T = R.T, g = new T.Group(); g.position.set(x, 0, z); R.scene.add(g);
    const base = new T.Mesh(new T.BoxGeometry(5, .8, 3), new T.MeshStandardMaterial({ color: 0x5c3d24, roughness: .7 })); base.position.y = .4; g.add(base);
    const lever = new T.Mesh(new T.BoxGeometry(4, .25, .7), new T.MeshStandardMaterial({ color: 0xb87333, metalness: .9, roughness: .3 })); lever.geometry.translate(1.8, 0, 0); lever.position.set(-1.8, 1.4, 0); g.add(lever);
    if (name) R.st.label(name, new T.Vector3(x, 3.6, z), "tag");
    return { g, set(c) { lever.rotation.z = c ? -.13 : .32; R.st.invalidate(); } };
  }
  /** A wooden resistance box with brass plugs. */
  function resBox(R, x, z, name) {
    const T = R.T, g = new T.Group(); g.position.set(x, 0, z); R.scene.add(g);
    const b = new T.Mesh(new T.BoxGeometry(14, 4, 7), new T.MeshStandardMaterial({ color: 0x3a2a1c, roughness: .6 })); b.position.y = 2; g.add(b);
    const top = new T.Mesh(new T.BoxGeometry(13.4, .3, 6.4), new T.MeshStandardMaterial({ color: 0x15171c, roughness: .4 })); top.position.y = 4.1; g.add(top);
    const brass = new T.MeshStandardMaterial({ color: 0xc9a24a, metalness: .9, roughness: .3 });
    for (let i = 0; i < 6; i++) { const p = new T.Mesh(new T.CylinderGeometry(.35, .35, 1.4, 12), brass); p.position.set(-5 + i * 2, 4.8, 0); g.add(p); const h = new T.Mesh(new T.CylinderGeometry(.5, .5, .5, 12), new T.MeshStandardMaterial({ color: 0x111111 })); h.position.set(-5 + i * 2, 5.6, 0); g.add(h); }
    if (name) R.st.label(name, new T.Vector3(x, 8, z), "tag");
    return g;
  }
  /** A 1 m potentiometer wire on a board, a scale, and a sliding jockey. */
  function potBoard(R) {
    const T = R.T;
    const base = new T.Mesh(new T.BoxGeometry(110, 1.2, 16), new T.MeshStandardMaterial({ color: 0xa87b4f, roughness: .7 })); base.position.set(0, .6, 6); R.scene.add(base);
    const scaleTex = R.kit.canvasTex(2048, 64, (g, w) => { g.fillStyle = "#efe6cc"; g.fillRect(0, 0, w, 64); g.fillStyle = "#1d1d1d"; for (let i = 0; i <= 1000; i++) { const x = 4 + i * (w - 8) / 1000, l = i % 100 === 0 ? 40 : i % 10 === 0 ? 26 : i % 5 === 0 ? 16 : 9; g.fillRect(x, 0, 1.5, l); if (i % 100 === 0) { g.font = "bold 20px sans-serif"; g.textAlign = "center"; g.fillText(String(i / 10), x, 60); } } });
    const scale = new T.Mesh(new T.BoxGeometry(100, .2, 3), new T.MeshStandardMaterial({ map: scaleTex, roughness: .6 })); scale.position.set(0, 1.3, 9); R.scene.add(scale);
    const bw = new T.Mesh(new T.CylinderGeometry(.08, .08, 100, 8), new T.MeshStandardMaterial({ color: 0xd0d4d8, metalness: .9, roughness: .25 })); bw.rotation.z = Math.PI / 2; bw.position.set(0, 1.5, 7); R.scene.add(bw);
    const strip = new T.MeshStandardMaterial({ color: 0xb87333, metalness: .9, roughness: .3 });
    [-52, 52].forEach(x => { const m = new T.Mesh(new T.BoxGeometry(4, .4, 6), strip); m.position.set(x, 1.4, 6); R.scene.add(m); });
    const jockey = new T.Group(); R.scene.add(jockey);
    const jb = new T.Mesh(new T.BoxGeometry(2, 1.6, 3), new T.MeshStandardMaterial({ color: 0x2b3038 })); jb.position.y = 2.6; jockey.add(jb);
    const jt = new T.Mesh(new T.ConeGeometry(.3, 1, 10), new T.MeshStandardMaterial({ color: 0xc0c6cc, metalness: .9 })); jt.rotation.x = Math.PI; jt.position.y = 1.7; jockey.add(jt);
    R.st.label("A", new T.Vector3(-52, 4, 6), "tag"); R.st.label("B", new T.Vector3(52, 4, 6), "tag");
    return { jockey, set(l) { jockey.position.set(l - 50, 0, 7); R.st.invalidate(); } };
  }
  /** The jockey controls: slider and ±0.1 cm buttons. */
  const jockeyUI = l => slider("pxJ", "ජොකියේ පිහිටීම l (cm)", 0, 100, .1, l, ["A · 0", "100 · B"]) +
    '<div class="px-row"><button type="button" class="px-btn wide" id="pxJm" aria-label="ජොකිය 0.1 cm A දෙසට">◀ 0.1 cm</button><button type="button" class="px-btn wide" id="pxJp" aria-label="ජොකිය 0.1 cm B දෙසට">0.1 cm ▶</button></div>';
  function wireJockey(pane, S, refresh) {
    const js = pane.querySelector("#pxJ");
    if (js) js.oninput = () => { S.l = +js.value; refresh(); };
    const nudge = d => { S.l = Math.max(0, Math.min(100, Math.round((S.l + d) * 10) / 10)); if (js) js.value = S.l; refresh(); };
    on(pane, "#pxJm", () => nudge(-.1)); on(pane, "#pxJp", () => nudge(.1));
  }
  const camera = (st, T, views, first) => {
    const o = st.orbit; o.minDist = 12; o.maxDist = 220; o.panLimit = 60; Object.assign(o, views[first]); o.target.copy(views[first].target); o.apply();
    st.panCenter = views[first].target.clone();
  };

  PX.elecKit = { meter, galvFace, needleFace, digiFace, wire, key, resBox, camera };

  /* ---------- the driver circuit: a 2 V accumulator across the 1 m wire ---------- */
  function driver(R, d) {
    const T = R.T;
    const acc = new T.Group(); acc.position.set(-30, 0, -12); R.scene.add(acc);
    const ab = new T.Mesh(new T.BoxGeometry(10, 8, 7), new T.MeshStandardMaterial({ color: 0x1b1d22, roughness: .5 })); ab.position.y = 4; acc.add(ab);
    [[-2.6, 0xd62828], [2.6, 0x222222]].forEach(([x, c]) => { const t = new T.Mesh(new T.CylinderGeometry(.6, .6, 1.2, 14), new T.MeshStandardMaterial({ color: c, metalness: .4 })); t.position.set(x, 8.6, 0); acc.add(t); });
    R.st.label("E₀ = 2 V සංචායකය", new T.Vector3(-30, 12, -12), "tag");
    wire(R, [[-32.6, 9, -12], [-44, 9, -6], [-52, 2, 4]], 0xd62828);
    wire(R, [[-27.4, 9, -12], [-14, 8, -14], [-6, 1.2, -14]], 0x222222);
    wire(R, [[4, 1.2, -14], [30, 6, -8], [52, 2, 4]], 0x222222);
    const k1 = key(R, -1, -14, "K₁");
    const galv = meter(R, 9, 7, galvFace); galv.g.position.set(16, 5, -9); galv.g.rotation.y = -.2;
    R.st.label("ගැල්වනෝමීටරය", new T.Vector3(16, 10.5, -9), "tag");
    return { k1, galv };
  }

  /* ============================================================
     33 Comparing the e.m.f.s of two cells
     ============================================================ */
  PX.register({ id: "pot33", guide: guide33, build: build33 });

  function build33(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-pot33", null);
    if (!d) { d = { E0: 2.02 + rnd(0, .04), E1: 1.46 + rnd(0, .06), E2: 1.08 + rnd(0, .02), Rw: 4 }; PX.store.set("px-pot33", d); }
    const S = { l: 50, k1: false, k2: false, sw: 1, rb: 0, chkA: false, chkB: false, touch: "" };
    const board = potBoard(R), dr = driver(R, d);
    // the two cells and the two-way switch
    const lec = new T.Group(); lec.position.set(-38, 0, 14); R.scene.add(lec);
    const jar = new T.Mesh(new T.CylinderGeometry(3.2, 3.2, 9, 28, 1, true), R.glass(.4)); jar.position.y = 4.5; lec.add(jar);
    const sal = new T.Mesh(new T.CylinderGeometry(3.05, 3.05, 6, 28), R.water(.35, 0xeef4ee)); sal.position.y = 3.1; lec.add(sal);
    const pot = new T.Mesh(new T.CylinderGeometry(1.4, 1.4, 8, 20), new T.MeshStandardMaterial({ color: 0x8a5a3c, roughness: .9 })); pot.position.y = 4.6; lec.add(pot);
    const rod = new T.Mesh(new T.CylinderGeometry(.45, .45, 10.5, 12), new T.MeshStandardMaterial({ color: 0x2a2a2a, roughness: .5 })); rod.position.y = 5.4; lec.add(rod);
    const zn = new T.Mesh(new T.CylinderGeometry(.3, .3, 9.5, 10), new T.MeshStandardMaterial({ color: 0xb3bcc6, metalness: .7 })); zn.position.set(2.2, 5, 0); lec.add(zn);
    st.label("E₁ · ලෙක්ලාන්ෂේ කෝෂය", new T.Vector3(-38, 12.5, 14), "tag");
    const dan = new T.Group(); dan.position.set(-24, 0, 16); R.scene.add(dan);
    const cu = new T.Mesh(new T.CylinderGeometry(3, 3, 9, 28), new T.MeshStandardMaterial({ color: 0xc97b4a, metalness: .85, roughness: .3 })); cu.position.y = 4.5; dan.add(cu);
    const pp = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 1, 20), new T.MeshStandardMaterial({ color: 0xd9b48a, roughness: .9 })); pp.position.y = 9.4; dan.add(pp);
    const znr = new T.Mesh(new T.CylinderGeometry(.5, .5, 3, 12), new T.MeshStandardMaterial({ color: 0xb3bcc6, metalness: .7 })); znr.position.y = 10.6; dan.add(znr);
    st.label("E₂ · ඩැනියල් කෝෂය", new T.Vector3(-24, 14, 16), "tag");
    const two = new T.Group(); two.position.set(-28, 0, 4); R.scene.add(two);
    const tb = new T.Mesh(new T.BoxGeometry(6, .8, 4), new T.MeshStandardMaterial({ color: 0x5c3d24 })); tb.position.y = .4; two.add(tb);
    const tl = new T.Mesh(new T.BoxGeometry(3.4, .25, .6), new T.MeshStandardMaterial({ color: 0xb87333, metalness: .9, roughness: .3 })); tl.geometry.translate(1.5, 0, 0); tl.position.set(0, 1.3, 0); two.add(tl);
    st.label("ද්විමාර්ග ස්විචය", new T.Vector3(-28, 3.6, 4), "tag");
    wire(R, [[-52, 2, 6], [-46, 6, 12], [-38, 10.6, 14]], 0xd62828); wire(R, [[-52, 2, 7], [-36, 9, 20], [-24, 12, 16]], 0xd62828);
    wire(R, [[-35.8, 9.6, 14], [-32, 4, 8], [-30, 1.3, 4]], 0x222222); wire(R, [[-24, 9, 13], [-26, 4, 7], [-26, 1.3, 4]], 0x222222);
    wire(R, [[-28, 1.3, 2], [-10, 5, -4], [12, 3, -9]], 0x222222);
    const rs = new T.Mesh(new T.CylinderGeometry(.5, .5, 3, 16), new T.MeshStandardMaterial({ color: 0xd9b382, roughness: .6 })); rs.rotation.z = Math.PI / 2; rs.position.set(-2, 3.3, -2); R.scene.add(rs);
    st.label("5 kΩ", new T.Vector3(-2, 5.8, -2), "tag");
    const k2 = key(R, 6, -2, "K₂");
    resBox(R, -44, -12, "ප්‍රතිරෝධ පෙට්ටිය");
    wire(R, [[20, 3, -9], [10, 10, 4], [0, 3.4, 7]], 0xd62828);
    camera(st, T, {
      all: st.camera.aspect < .9 ? { theta: .1, phi: 1.0, dist: 130, target: new T.Vector3(-4, 6, 2) } : { theta: .1, phi: 1.0, dist: 104, target: new T.Vector3(-4, 6, 2) }
    }, "all");
    const VIEWS = { all: { theta: .1, phi: 1.0, dist: st.camera.aspect < .9 ? 130 : 104, target: new T.Vector3(-4, 6, 2) }, scale: { theta: 0, phi: .75, dist: 34, target: new T.Vector3(0, 1.5, 7) }, cells: { theta: .5, phi: 1.05, dist: 46, target: new T.Vector3(-30, 6, 10) } };
    ctx.views([["all", "සියල්ල"], ["scale", "කම්බිය"], ["cells", "කෝෂ"]], "all", k => st.fly(VIEWS[k]));

    const kOf = () => d.E0 * d.Rw / (d.Rw + .05 + S.rb) / 100;        // V per cm along the wire
    const E = () => S.sw === 1 ? d.E1 : d.E2;
    const balance = () => E() / kOf();
    const deflect = l => !S.k1 ? 0 : Math.max(-1, Math.min(1, (kOf() * l - E()) * (S.k2 ? 9 : .55)));
    let shown = 0;
    const gRead = () => { const v = deflect(S.l); return Math.abs(v) < .02 ? "ශුන්‍ය උත්ක්‍රමණය" : v > 0 ? "දකුණට" : "වමට"; };
    const readout = () => '<div><small>ජොකිය l</small><b>' + S.l.toFixed(1) + ' cm</b></div><div><small>ගැල්වනෝමීටරය</small><b>' + (S.k1 ? gRead() : "—") + '</b></div><div><small>ස්විචය</small><b>' + (S.sw === 1 ? "E₁" : "E₂") + "</b></div><div><small>K₂</small><b>" + (S.k2 ? "වසා ඇත" : "විවෘතයි") + "</b></div>";
    st.tick(dt => {
      const target = S.touch === "A" ? deflect(0) : S.touch === "B" ? deflect(100) : deflect(S.l);
      shown += (target - shown) * Math.min(1, dt / 120);
      dr.galv.draw(shown); board.set(S.touch === "A" ? 0 : S.touch === "B" ? 100 : S.l);
      tl.rotation.y = S.sw === 1 ? .45 : -.45; dr.k1.set(S.k1); k2.set(S.k2);
      return true;
    });
    let step = 1, justAdded = 0;
    function results() {
      const rows = ctx.results.all(), pts = rows.filter(r => r.l1 && r.l2).map(r => [r.l2, r.l1]);
      const fit = pts.length >= 3 ? ui.linfit(pts) : null;
      const avg = rows.filter(r => r.l1 && r.l2).map(r => r.l1 / r.l2);
      return '<div class="px-tbl"><h4>පාඨාංක' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" +
        (rows.length ? '<div class="px-tw"><table><thead><tr><th>#</th><th>ප්‍රතිරෝධ පෙට්ටිය / Ω</th><th>l₁ / cm</th><th>l₂ / cm</th><th>E₁/E₂ = l₁/l₂</th></tr></thead><tbody>' + rows.map((r, i) => "<tr" + (justAdded === r.ts ? ' class="new"' : "") + "><td>" + (i + 1) + "</td><td>" + (+r.rb).toFixed(1) + "</td><td>" + (r.l1 ? r.l1.toFixed(1) : "") + "</td><td>" + (r.l2 ? r.l2.toFixed(1) : "") + "</td><td>" + (r.l1 && r.l2 ? (r.l1 / r.l2).toFixed(3) : "") + "</td></tr>").join("") + "</tbody></table></div>" +
          (avg.length ? '<p class="px-tip">E₁ : E₂ = <b class="px-good">' + (avg.reduce((a, b) => a + b, 0) / avg.length).toFixed(3) + " : 1</b></p>" : "") : '<div class="px-empty">E₁ හා E₂ සඳහා සන්තුලන දිග l₁ හා l₂ සොයන්න.</div>') + "</div>" +
        (pts.length >= 2 ? '<div class="px-graph"><h4>l₁ එදිරියෙන් l₂ (ප්‍රස්තාර ක්‍රමය)</h4><canvas id="pxPlot" width="640" height="440"></canvas>' + (fit ? "<p>අනුක්‍රමණය = <b class=\"px-good\">E₁/E₂ = " + fit.m.toFixed(3) + "</b></p>" : "") + "</div>" : "");
    }
    const cur = () => S.pend;
    function render() {
      let h;
      const keys = '<div class="px-chips"><button type="button" class="px-chip" id="pxK1" aria-pressed="' + S.k1 + '">K₁ ' + (S.k1 ? "වසා ඇත" : "විවෘතයි") + '</button><button type="button" class="px-chip" id="pxK2" aria-pressed="' + S.k2 + '">K₂ ' + (S.k2 ? "වසා ඇත (සංවේදී)" : "විවෘතයි (5 kΩ ආරක්ෂිතයි)") + '</button><button type="button" class="px-chip" id="pxSw">ද්විමාර්ග ස්විචය → ' + (S.sw === 1 ? "E₁" : "E₂") + "</button></div>";
      if (step === 1) h = ui.step(1, 2, "පරිපථය පරීක්ෂා කිරීම",
        "K₁ යතුර වසා K₂ විවෘතව තබන්න. ද්විමාර්ග ස්විචය E₁ ට සම්බන්ධ කරන්න. ස්පර්ශ යතුරෙන් පළමුව කම්බියේ A කෙළවර ද, ඉන් පසු B කෙළවර ද ස්පර්ශ කර ගැල්වනෝමීටරයේ උත්ක්‍රමණ දිශා නිරීක්ෂණය කරන්න. උත්ක්‍රමණ දෙක ප්‍රතිවිරුද්ධ දිශාවලට නම් පරිපථය නිවැරදි ය.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" + keys +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxTA">A කෙළවර ස්පර්ශ කරන්න</button><button type="button" class="px-btn wide" id="pxTB">B කෙළවර ස්පර්ශ කරන්න</button></div>' +
        (S.chkA && S.chkB ? '<p class="px-tip">✓ A හි දී උත්ක්‍රමණය වමට ද B හි දී දකුණට ද වේ. පරිපථය නිවැරදි ය.</p><div class="px-row"><button type="button" class="px-btn pri wide" id="pxGo">සන්තුලන ලක්ෂ්‍ය සෙවීමට යන්න</button></div>' : ""));
      else {
        const c = cur();
        h = ui.step(2, 2, "සන්තුලන දිග l₁ හා l₂ සෙවීම",
          "K₂ විවෘතව තබා ජොකිය චලනය කරමින් දළ සන්තුලන ලක්ෂ්‍යය සොයන්න. ඉන් පසු K₂ වසා නිවැරදි සන්තුලන ලක්ෂ්‍යය සොයා l₁ මනින්න. ද්විමාර්ග ස්විචය E₂ ට මාරු කර එලෙසම l₂ ලබා ගන්න." + (c ? " (l₁ = " + c.l1.toFixed(1) + " cm සටහන් කර ඇත; දැන් E₂ සඳහා l₂ සොයන්න.)" : ""),
          '<div class="px-readout" id="pxRd">' + readout() + "</div>" + keys + jockeyUI(S.l) +
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">' + (S.sw === 1 ? "l₁ සටහන් කරන්න" : "l₂ සටහන් කරන්න") + "</button></div>" +
          '<p class="px-tip">ප්‍රස්තාර ක්‍රමය (සටහන): ප්‍රතිරෝධ පෙට්ටියෙන් ධාවක පරිපථයට ප්‍රතිරෝධයක් එක් කර, l₁ හා l₂ යුගල කිහිපයක් ලබා ගන්න.</p><div class="px-chips">' +
          [0, .3, .6, .9, 1.2].map(v => '<button type="button" class="px-chip" data-rb="' + v + '" aria-pressed="' + (v === S.rb) + '">' + v.toFixed(1) + " Ω</button>").join("") + "</div>");
      }
      ctx.pane.innerHTML = h + results(); justAdded = 0; wire2();
      const rows = ctx.results.all().filter(r => r.l1 && r.l2);
      ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: rows.map(r => [r.l2, r.l1]), color: "#1c7ed6", fit: "line" }], xLabel: "l₂ / cm", yLabel: "l₁ / cm", xRange: [0, 100], yRange: [0, 100] });
    }
    const rd = () => { const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); st.invalidate(); };
    function wire2() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      on(pane, "#pxK1", () => { S.k1 = !S.k1; render(); });
      on(pane, "#pxK2", () => { S.k2 = !S.k2; if (S.k2 && Math.abs(deflect(S.l)) > .9 && step === 2) ctx.hint("දළ සන්තුලන ලක්ෂ්‍යය සොයා ගැනීමට පෙර K₂ වැසීමෙන් ගැල්වනෝමීටරයට හානි විය හැක. පළමුව K₂ විවෘතව දළ ලක්ෂ්‍යය සොයන්න.", 3600); render(); });
      on(pane, "#pxSw", () => { S.sw = S.sw === 1 ? 2 : 1; render(); });
      const touch = async which => {
        if (!S.k1) { ctx.hint("පළමුව K₁ යතුර වසන්න", 2200); return; }
        S.touch = which; rd();
        await st.tween(1300, () => {});
        if (which === "A") S.chkA = true; else S.chkB = true;
        S.touch = ""; render();
      };
      on(pane, "#pxTA", () => touch("A")); on(pane, "#pxTB", () => touch("B"));
      on(pane, "#pxGo", () => { step = 2; st.fly(VIEWS.scale); render(); });
      wireJockey(pane, S, rd);
      pane.querySelectorAll("[data-rb]").forEach(b => b.onclick = () => { if (cur()) { ctx.hint("පළමුව මෙම යුගලයේ l₂ ද සටහන් කරන්න", 2400); return; } S.rb = +b.dataset.rb; render(); });
      on(pane, "#pxRec", () => {
        if (!S.k1) { ctx.hint("K₁ වසා ඇති බව තහවුරු කරන්න", 2200); return; }
        if (!S.k2) { ctx.hint("නිවැරදි සන්තුලන ලක්ෂ්‍යය සඳහා K₂ වසන්න", 2400); return; }
        if (Math.abs(deflect(S.l)) > .05) { ctx.hint("ගැල්වනෝමීටරය තවම උත්ක්‍රමණය වේ. ශුන්‍ය උත්ක්‍රමණය ලැබෙන තුරු ජොකිය සකසන්න.", 2800); return; }
        const l = Math.round(S.l * 10) / 10, ts = Date.now();
        if (S.sw === 1) {
          S.pend = { rb: S.rb, l1: l };
          ctx.hint("l₁ = " + l.toFixed(1) + " cm සටහන් විය. දැන් ද්විමාර්ග ස්විචය E₂ ට මාරු කරන්න.", 2600); S.k2 = false;
        } else {
          if (!S.pend) { ctx.hint("පළමුව E₁ සඳහා l₁ සොයන්න", 2400); return; }
          ctx.results.add({ rb: S.pend.rb, l1: S.pend.l1, l2: l, ts }); S.pend = null; justAdded = ts;
          S.k2 = false; S.sw = 1;
        }
        render();
      });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     34 Internal resistance of a cell with the potentiometer
     ============================================================ */
  PX.register({ id: "pot34", guide: guide34, build: build34 });

  function build34(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-pot34", null);
    if (!d) { d = { E0: 2.02 + rnd(0, .04), E: 1.5 + rnd(0, .07), r: 1.6 + rnd(0, 1.2), Rw: 4 }; PX.store.set("px-pot34", d); }
    const S = { l: 50, k1: false, k2: false, k3: false, R: 50, held: 0, pol: 0 };
    const board = potBoard(R), dr = driver(R, d);
    const cell = new T.Group(); cell.position.set(-34, 0, 16); R.scene.add(cell);
    const cb = new T.Mesh(new T.CylinderGeometry(1.7, 1.7, 6, 24), new T.MeshStandardMaterial({ color: 0x1f6feb, roughness: .4 })); cb.position.y = 3; cell.add(cb);
    const cp = new T.Mesh(new T.CylinderGeometry(.5, .5, .6, 16), new T.MeshStandardMaterial({ color: 0xc0c6cc, metalness: .9, roughness: .3 })); cp.position.y = 6.3; cell.add(cp);
    st.label("වියළි කෝෂය (E, r)", new T.Vector3(-34, 9, 16), "tag");
    resBox(R, -14, 20, "R (0 – 50 Ω)");
    const k2 = key(R, -24, 24, "K₂"), k3 = key(R, 6, -2, "K₃");
    const rs = new T.Mesh(new T.CylinderGeometry(.5, .5, 3, 16), new T.MeshStandardMaterial({ color: 0xd9b382, roughness: .6 })); rs.rotation.z = Math.PI / 2; rs.position.set(-2, 3.3, -2); R.scene.add(rs);
    st.label("5 kΩ", new T.Vector3(-2, 5.8, -2), "tag");
    wire(R, [[-52, 2, 6], [-44, 7, 12], [-34, 6.6, 16]], 0xd62828); wire(R, [[-34, 6.6, 16], [-28, 6, 20], [-21, 4, 20]], 0xd62828);
    wire(R, [[-7, 4, 20], [-14, 8, 26], [-21.5, 1.2, 24]], 0x222222); wire(R, [[-26.5, 1.2, 24], [-32, 3, 20], [-34, .4, 16]], 0x222222);
    wire(R, [[-34, .4, 15], [-18, 4, 6], [-3.5, 3.3, -2]], 0x222222); wire(R, [[-.5, 3.3, -2], [8, 5, -6], [12, 3, -9]], 0x222222);
    wire(R, [[20, 3, -9], [10, 10, 4], [0, 3.4, 7]], 0xd62828);
    const VIEWS = { all: { theta: .1, phi: 1.0, dist: st.camera.aspect < .9 ? 130 : 104, target: new T.Vector3(-4, 6, 4) }, scale: { theta: 0, phi: .75, dist: 34, target: new T.Vector3(0, 1.5, 7) } };
    camera(st, T, VIEWS, "all");
    ctx.views([["all", "සියල්ල"], ["scale", "කම්බිය"]], "all", k => st.fly(VIEWS[k]));
    const kOf = () => d.E0 * d.Rw / (d.Rw + .05) / 100;
    const Ecell = () => d.E - S.pol;
    const V = () => S.k2 ? Ecell() * S.R / (S.R + d.r) : Ecell();
    const deflect = l => !S.k1 ? 0 : Math.max(-1, Math.min(1, (kOf() * l - V()) * (S.k3 ? 9 : .55)));
    let shown = 0;
    const gRead = () => { const v = deflect(S.l); return Math.abs(v) < .02 ? "ශුන්‍ය උත්ක්‍රමණය" : v > 0 ? "දකුණට" : "වමට"; };
    const readout = () => '<div><small>ජොකිය l</small><b>' + S.l.toFixed(1) + ' cm</b></div><div><small>ගැල්වනෝමීටරය</small><b>' + (S.k1 ? gRead() : "—") + '</b></div><div><small>R</small><b>' + S.R + " Ω</b></div><div><small>K₂ / K₃</small><b>" + (S.k2 ? "වසා" : "විවෘත") + " / " + (S.k3 ? "වසා" : "විවෘත") + "</b></div>";
    st.tick(dt => {
      const s = dt / 1000;
      if (S.k2) { S.held += s; S.pol = Math.min(.03, S.pol + (S.held > 8 ? .003 : .0004) * s); } else { S.held = 0; S.pol = Math.max(0, S.pol - .004 * s); }
      shown += (deflect(S.l) - shown) * Math.min(1, dt / 120);
      dr.galv.draw(shown); board.set(S.l); dr.k1.set(S.k1); k2.set(S.k2); k3.set(S.k3);
      if (S.k2 && S.held > 8) ctx.hint("K₂ දිගු වේලාවක් වසා තැබීමෙන් කෝෂය විසර්ජනය වේ. පාඨාංකය ගන්නා විට පමණක් K₂ වසන්න.", 0);
      return true;
    });
    let justAdded = 0;
    function results() {
      const rows = ctx.results.all().slice().sort((a, b) => b.R - a.R), pts = rows.map(r => [1 / r.R, 1 / r.l]);
      const fit = pts.length >= 3 ? ui.linfit(pts) : null;
      return '<div class="px-tbl"><h4>34.1 වගුව' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" +
        (rows.length ? '<div class="px-tw"><table><thead><tr><th>R / Ω</th><th>l / cm</th><th>1/R / Ω⁻¹</th><th>1/l / cm⁻¹</th></tr></thead><tbody>' + rows.map(r => "<tr" + (justAdded === r.ts ? ' class="new"' : "") + "><td>" + r.R + "</td><td>" + r.l.toFixed(1) + "</td><td>" + (1 / r.R).toFixed(4) + "</td><td>" + (1 / r.l).toFixed(5) + "</td></tr>").join("") + "</tbody></table></div>" : '<div class="px-empty">R = 50 Ω සිට 5 Ω බැගින් අඩු කරමින් (20 Ω තෙක්) සන්තුලන දිග l සොයන්න.</div>') + "</div>" +
        (pts.length >= 2 ? '<div class="px-graph"><h4>1/l එදිරියෙන් 1/R</h4><canvas id="pxPlot" width="640" height="440"></canvas>' + (fit ? "<p>අනුක්‍රමණය = " + fit.m.toFixed(4) + " Ω cm⁻¹, අන්තඃඛණ්ඩය = " + fit.c.toFixed(5) + " cm⁻¹ ⇒ <b class=\"px-good\">r = අනුක්‍රමණය / අන්තඃඛණ්ඩය = " + (fit.m / fit.c).toFixed(2) + " Ω</b></p>" : "") + "</div>" : "");
    }
    function render() {
      const keys = '<div class="px-chips"><button type="button" class="px-chip" id="pxK1" aria-pressed="' + S.k1 + '">K₁ ' + (S.k1 ? "වසා ඇත" : "විවෘතයි") + '</button><button type="button" class="px-chip" id="pxK2" aria-pressed="' + S.k2 + '">K₂ ' + (S.k2 ? "වසා ඇත" : "විවෘතයි") + '</button><button type="button" class="px-chip" id="pxK3" aria-pressed="' + S.k3 + '">K₃ ' + (S.k3 ? "වසා ඇත (5 kΩ ඉවතට)" : "විවෘතයි (5 kΩ ශ්‍රේණිගතව)") + "</button></div>";
      const h = ui.step(1, 1, "R වෙනස් කරමින් සන්තුලන දිග l සෙවීම",
        "ප්‍රතිරෝධ පෙට්ටියෙන් R = 50 Ω ලබා දෙන්න. K₁ හා K₂ වසා K₃ විවෘතව තබා ජොකියෙන් දළ සන්තුලන ලක්ෂ්‍යය සොයන්න. ඉන් පසු K₃ වසා (ආරක්ෂක ප්‍රතිරෝධකය ඉවත් කර) නිවැරදි සන්තුලන ලක්ෂ්‍යය සොයා l මනින්න. R වරකට 5 Ω බැගින් අඩු කරමින් එක් එක් R සඳහා l සොයන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" + keys +
        '<div class="px-chips">' + [50, 45, 40, 35, 30, 25, 20].map(v => '<button type="button" class="px-chip" data-r="' + v + '" aria-pressed="' + (v === S.R) + '">' + v + " Ω</button>").join("") + "</div>" + jockeyUI(S.l) +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">R හා l සටහන් කරන්න (' + ctx.results.all().length + ")</button></div>" +
        '<p class="px-tip">සටහන: පාඨාංක ගන්නා විට පමණක් K₂ හොඳින් වසන්න. R අගය 20 Ω ට වඩා අඩු කළහොත් කෝෂය ඉක්මනින් විසර්ජනය වේ.</p>');
      ctx.pane.innerHTML = h + results(); justAdded = 0; wire2();
      const rows = ctx.results.all();
      const ys = rows.map(r => 1 / r.l);
      ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: rows.map(r => [1 / r.R, 1 / r.l]), color: "#e8590c", fit: "line" }], xLabel: "1/R / Ω⁻¹", yLabel: "1/l / cm⁻¹", xRange: [0, .06], yRange: ys.length ? [Math.min(...ys) - .001, Math.max(...ys) + .0004] : [0, 1] });
    }
    const rd = () => { const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); st.invalidate(); };
    function wire2() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      on(pane, "#pxK1", () => { S.k1 = !S.k1; render(); });
      on(pane, "#pxK2", () => { S.k2 = !S.k2; if (!S.k2) ctx.hint(""); render(); });
      on(pane, "#pxK3", () => { S.k3 = !S.k3; if (S.k3 && Math.abs(deflect(S.l)) > .9) ctx.hint("දළ සන්තුලන ලක්ෂ්‍යය සොයා ගැනීමට පෙර ආරක්ෂක ප්‍රතිරෝධකය ඉවත් කිරීමෙන් ගැල්වනෝමීටරයට හානි විය හැක.", 3400); render(); });
      pane.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { S.R = +b.dataset.r; S.k3 = false; render(); });
      wireJockey(pane, S, rd);
      on(pane, "#pxRec", () => {
        if (!S.k1) { ctx.hint("K₁ වසා ඇති බව තහවුරු කරන්න", 2200); return; }
        if (!S.k2) { ctx.hint("කෝෂය R හරහා ධාරාවක් සපයන පරිදි K₂ වසන්න", 2600); return; }
        if (!S.k3) { ctx.hint("නිවැරදි සන්තුලන ලක්ෂ්‍යය සඳහා K₃ වසා ආරක්ෂක ප්‍රතිරෝධකය ඉවත් කරන්න", 2800); return; }
        if (Math.abs(deflect(S.l)) > .05) { ctx.hint("ගැල්වනෝමීටරය තවම උත්ක්‍රමණය වේ. ශුන්‍ය උත්ක්‍රමණය ලැබෙන තුරු ජොකිය සකසන්න.", 2800); return; }
        const rows = ctx.results.all();
        if (rows.some(r => r.R === S.R)) { ctx.hint("මෙම R අගය දැනටමත් ඇත. R 5 Ω කින් අඩු කරන්න.", 2400); return; }
        const ts = Date.now(); ctx.results.add({ R: S.R, l: Math.round(S.l * 10) / 10, ts }); justAdded = ts;
        S.k2 = false; S.k3 = false; ctx.hint("හොඳයි. K₂ හා K₃ විවෘත කරන ලදී. ඊළඟට R අඩු කරන්න.", 2200);
        render();
      });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     Guides (NIE A/L Physics Practical Handbook, Experiments 33 and 34), in Sinhala
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) භෞතික විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  function guide33() {
    return SRC + "33</div><h3>විභවමානය භාවිතයෙන් කෝෂ දෙකක විද්‍යුත්ගාමක බල සංසන්දනය කිරීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>විභවමානයක්, 2 V ඊයම් අම්ල සංචායකයක් හෝ ශ්‍රේණිගතව සම්බන්ධ කළ 1.2 V Ni-Cd කෝෂ දෙකක්, ලෙක්ලාන්ෂේ කෝෂයක්, ඩැනියල් කෝෂයක්, මධ්‍ය ශුන්‍ය ගැල්වනෝමීටරයක්, ද්විමාර්ග ස්විචයක්, ප්ලග් යතුරු දෙකක්, 5 kΩ ආරක්ෂක ප්‍රතිරෝධකයක්, ස්පර්ශ යතුරක් (ජොකිය) සහ සම්බන්ධක කම්බි.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>33.1 රූපයේ පරිදි ද්විමාර්ග ස්විචය E₁ කෝෂයට සම්බන්ධ කළ විට සන්තුලන දිග l₁ ද, එම ස්විචය E₂ කෝෂයට සම්බන්ධ කළ විට සන්තුලන දිග l₂ ද නම්,</p>" +
      '<div class="eq">E₁ / E₂ = l₁ / l₂</div>' +
      "<h4>ක්‍රමය</h4><p>33.1 රූපයේ පරිදි පරිපථය සකසන්න. K₁ යතුර වසා K₂ විවෘතව තබන්න. ද්විමාර්ග ස්විචය E₁ කෝෂයට සම්බන්ධ කරන්න. ස්පර්ශ යතුරෙන් පළමුව කම්බියේ A කෙළවර ස්පර්ශ කර ගැල්වනෝමීටරය G හි උත්ක්‍රමණ දිශාව නිරීක්ෂණය කරන්න; ඉන් පසු කම්බියේ B කෙළවර ස්පර්ශ කර නැවත උත්ක්‍රමණ දිශාව නිරීක්ෂණය කරන්න. උත්ක්‍රමණ දෙක ප්‍රතිවිරුද්ධ දිශාවලට නම් පරිපථය නිවැරදි බව තහවුරු වේ. එසේ නොවේ නම් සටහනේ සඳහන් දෝෂ ගැන සැලකිලිමත් වී පරිපථය නිවැරදි කරන්න.</p>" +
      "<p>දැන් සුපුරුදු පරිදි, පළමුව K₂ විවෘතව තබා දළ සන්තුලන ලක්ෂ්‍යය ද, ඉන් පසු K₂ වසා නිවැරදි සන්තුලන ලක්ෂ්‍යය ද සොයා E₁ කෝෂයට අදාළ සන්තුලන දිග l₁ මැන සටහන් කරන්න. ද්විමාර්ග ස්විචය E₂ කෝෂයට සම්බන්ධ කර එම ක්‍රියාවලිය නැවත කර අදාළ සන්තුලන දිග l₂ නිවැරදිව ලබා ගෙන සටහන් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>l₁</th><td>............ cm</td></tr><tr><th>l₂</th><td>............ cm</td></tr></table><p>l₁ හා l₂ හි අගයන් ආදේශ කර E₁ ට E₂ හි අනුපාතය ගණනය කරන්න.</p>" +
      "<h4>ප්‍රතිඵල</h4><p>ගණනයෙන් ලැබෙන E₁ : E₂ අනුපාතය නිගමනය කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>පරීක්ෂණයේ දී උපකරණවල ආරක්ෂාව සඳහා ගත් පූර්වෝපායන් ද, ඇති විය හැකි දෝෂ හා ඒවා අවම කිරීමට ගත යුතු ක්‍රියාමාර්ග ද සාකච්ඡා කරන්න.</p>" +
      "<h4>සටහන</h4><p>පරිපථය සකස් කළ පසු K₁ වසා, ද්විමාර්ග ස්විචය E₁ හෝ E₂ කෝෂයට සම්බන්ධ කර, ස්පර්ශ යතුරෙන් පළමුව A කෙළවර ද ඉන් පසු B කෙළවර ද ස්පර්ශ කර පරිපථය පරීක්ෂා කරනු ලැබේ. අවස්ථා දෙකේ දී ම ගැල්වනෝමීටරය එකම දිශාවට උත්ක්‍රමණය වේ නම් එයට හේතු පහත ඒවායින් එකක් විය හැකි ය.</p>" +
      "<p>(i) E₁ හා E₂ කෝෂවල ධන අග්‍ර විභවමාන කෝෂය E₀ හි ධන අග්‍රයට සම්බන්ධ කිරීම වෙනුවට ඒවායේ සෘණ අග්‍ර සම්බන්ධ කර තිබීම.<br>(ii) විභවමාන පරිපථයේ ලිහිල් සම්බන්ධතාවක් තිබීම.<br>(iii) විභවමාන කෝෂය E₀ විසර්ජනය වී එහි විද්‍යුත්ගාමක බලය E₁ හා E₂ ට වඩා අඩු වී තිබීම.</p>" +
      "<p>ස්පර්ශ යතුර A හා B කෙළවර ස්පර්ශ කළ විට ගැල්වනෝමීටරය කිසිසේත් උත්ක්‍රමණය නොවේ නම් E₁ හා E₂ පරිපථවල විසන්ධි වීම් ඇත්දැයි පරීක්ෂා කර දෝෂ නිවැරදි කරන්න.</p>" +
      "<p>ප්‍රස්තාර ක්‍රමයකින් කෝෂ දෙකේ විද්‍යුත්ගාමක බලවල අනුපාතය වඩාත් නිවැරදිව ලබා ගත හැකි ය. මේ සඳහා විභවමාන පරිපථයට ප්‍රතිරෝධ පෙට්ටියක් සම්බන්ධ කර, පෙට්ටියෙන් විවිධ ප්‍රතිරෝධ ලබා දෙමින් l₁ හා l₂ හි අනුරූප පාඨාංක කුලක ලබා ගනු ලැබේ. එවිට l₁ = (E₁/E₂) l₂ වන නිසා l₂ ට එදිරිව l₁ ප්‍රස්තාරගත කළ විට ප්‍රස්තාරයේ අනුක්‍රමණයෙන් E₁/E₂ ලැබේ.</p>" +
      "<p>විභවමාන කම්බිවල දිග 2 m, 4 m, 8 m ආදී ලෙස විවිධ වේ. මීටර කෝදුවෙන් මනින විට විභවමාන කම්බියේ දිග පිළිබඳ සැලකිලිමත් වීම අත්‍යවශ්‍ය ය.</p>";
  }
  function guide34() {
    return SRC + "34</div><h3>විභවමානය භාවිතයෙන් කෝෂයක අභ්‍යන්තර ප්‍රතිරෝධය සෙවීම</h3>" +
      "<h4>උපකරණ</h4><p>විභවමානයක්, 2 V සංචායකයක් හෝ ශ්‍රේණිගතව සම්බන්ධ කළ 1.2 V Ni-Cd කෝෂ දෙකක්, වියළි කෝෂයක්, (0 – 50) Ω ප්‍රතිරෝධ පෙට්ටියක්, ස්පර්ශ යතුරක් (තට්ටු යතුරක්), ස්පර්ශ යතුරක් (ජොකිය), මධ්‍ය ශුන්‍ය ගැල්වනෝමීටරයක් සහ සම්බන්ධක කම්බි.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>විද්‍යුත්ගාමක බලය E හා අභ්‍යන්තර ප්‍රතිරෝධය r වූ කෝෂයක් බාහිර ප්‍රතිරෝධයක් R හරහා ධාරාවක් යවන විට කෝෂයේ අග්‍ර අතර විභව අන්තරය V නම්,</p>" +
      '<div class="eq">V = IR, &nbsp; E = I(R + r) &nbsp;⇒&nbsp; V = ER / (R + r)</div><p>V විභවමාන කම්බිය මත සන්තුලනය වන විට සන්තුලන දිග l නම් V = Kl වේ. එබැවින්,</p>' +
      '<div class="eq">ER / (R + r) = Kl &nbsp;⇒&nbsp; 1/l = (Kr/E)(1/R) + K/E</div>' +
      "<p>1/R ට එදිරිව 1/l ප්‍රස්තාරගත කළ විට අනුක්‍රමණය = Kr/E හා අන්තඃඛණ්ඩය = K/E වේ. එබැවින් r = අනුක්‍රමණය / අන්තඃඛණ්ඩය.</p>" +
      "<h4>ක්‍රමය</h4><p>34.1 රූපයේ පරිදි පරිපථය සකසන්න. 33 වන පරීක්ෂණයේ දී මෙන් පරිපථයේ නිවැරදිභාවය පරීක්ෂා කරන්න. ප්‍රතිරෝධ පෙට්ටියෙන් R = 50 Ω ලබා දෙන්න. K₁ හා K₂ යතුරු වසා K₃ විවෘතව තබා ස්පර්ශ යතුර භාවිතයෙන් පළමුව කම්බිය මත දළ සන්තුලන ලක්ෂ්‍යය සොයන්න. ඊළඟට ආරක්ෂක ප්‍රතිරෝධකය විසන්ධි කර නිවැරදි සන්තුලන ලක්ෂ්‍යය ලබා ගන්න. කෝෂයේ අග්‍ර අතර විභව අන්තරය V ට අදාළ සන්තුලන දිග l මනින්න. R හි අගය වරකට 5 Ω බැගින් අඩු කරමින් එක් එක් R අගයට අදාළ සන්තුලන දිග l ලබා ගන්න. සියලු අගයන් 34.1 වගුවේ සටහන් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>R (Ω)</th><td></td></tr><tr><th>l (cm)</th><td></td></tr><tr><th>1/R (Ω⁻¹)</th><td></td></tr><tr><th>1/l (cm⁻¹)</th><td></td></tr></table><p>1/R ට එදිරිව 1/l ප්‍රස්තාරගත කරන්න. ප්‍රස්තාරයේ අනුක්‍රමණය හා අන්තඃඛණ්ඩය ලබා ගෙන r = අනුක්‍රමණය / අන්තඃඛණ්ඩය මගින් r ගණනය කරන්න.</p>" +
      "<h4>නිගමනය</h4><p>ගණනයෙන් ලැබෙන අභ්‍යන්තර ප්‍රතිරෝධය r හි අගය නිගමනය කරන්න.</p>" +
      "<h4>සටහන</h4><p>පාඨාංක ගන්නා විට පමණක් K₂ යතුර හොඳින් වසන්න. R හි අවම අගය 20 Ω ට වඩා අඩු කළහොත් කෝෂය කෙටි කාලයක් තුළ විසර්ජනය වේ.</p>";
  }
})();
