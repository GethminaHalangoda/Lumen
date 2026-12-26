/* Lumen Practicals · Physics · Experiments 38 and 39 (NIE A/L Physics Practical Handbook)
   38: Young's modulus of steel with two wires, a main scale and a vernier (e = gl·m / AY).
   39: Coefficient of viscosity of water by capillary flow (Poiseuille: V/t = πr⁴ρg·h / 8ηl).
   Exports PX.mechKit: a travelling-microscope eyepiece view used here and by px-surf.js.
   Uses the bench from px-heat.js (PX.heatKit). */
(function () {
  "use strict";
  const PX = window.PX, K = PX.heatKit;
  const { room, slider, speedChips, on, rnd } = K;
  const G = 9.81;

  /* ---------- the travelling microscope: an eyepiece view with cross-wires ---------- */
  /** HTML for a microscope control: the eyepiece, the scale reading, a coarse slider and fine buttons. */
  const scopeUI = (id, label, val, min, max) =>
    '<div class="px-graph" style="margin:8px 0"><canvas id="' + id + 'Cv" width="400" height="400" style="width:240px;height:240px;max-width:100%;display:block;margin:0 auto;border-radius:50%"></canvas></div>' +
    '<div class="px-readout"><div><small>' + label + '</small><b id="' + id + 'Rd">' + val.toFixed(3) + " cm</b></div></div>" +
    slider(id, label + " (දළ)", min, max, .005, val, [min.toFixed(1), max.toFixed(1)]) +
    '<div class="px-row"><button type="button" class="px-btn wide" id="' + id + 'M">◀ 0.001 cm</button><button type="button" class="px-btn wide" id="' + id + 'P">0.001 cm ▶</button></div>';
  /**
   * Wire a microscope control. get()/set(v) hold its reading (cm); draw(g, W, H, at) paints what is in view,
   * where at(x) gives the screen position of a world coordinate x (cm) along the scale (the image is inverted).
   */
  function scopeWire(pane, id, field, get, set, draw) {
    const cv = pane.querySelector("#" + id + "Cv"), rdEl = pane.querySelector("#" + id + "Rd"), sl = pane.querySelector("#" + id);
    const paint = () => {
      if (!cv) return;
      const g = cv.getContext("2d"), W = cv.width, H = cv.height, P = W / field, v = get();
      g.save(); g.clearRect(0, 0, W, H); g.beginPath(); g.arc(W / 2, H / 2, W / 2, 0, Math.PI * 2); g.clip();
      g.fillStyle = "#eef2f5"; g.fillRect(0, 0, W, H);
      draw(g, W, H, x => W / 2 - (x - v) * P, P);
      g.strokeStyle = "rgba(20,20,20,.85)"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke();
      const rg = g.createRadialGradient(W / 2, H / 2, W * .3, W / 2, H / 2, W / 2); rg.addColorStop(0, "rgba(0,0,0,0)"); rg.addColorStop(1, "rgba(0,0,0,.55)"); g.fillStyle = rg; g.fillRect(0, 0, W, H);
      g.restore();
      if (rdEl) rdEl.textContent = v.toFixed(3) + " cm";
    };
    if (sl) sl.oninput = () => { set(+sl.value); paint(); };
    const nudge = d => { set(Math.round((get() + d) * 1000) / 1000); if (sl) sl.value = get(); paint(); };
    on(pane, "#" + id + "M", () => nudge(-.001)); on(pane, "#" + id + "P", () => nudge(.001));
    paint();
    return paint;
  }
  PX.mechKit = { scopeUI, scopeWire, G };

  /* ============================================================
     38 Young's modulus of steel
     ============================================================ */
  PX.register({ id: "young38", guide: guide38, build: build38 });

  function build38(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-young38", null);
    if (!d) { d = { l: 2.985 + rnd(0, .03), dia: .498 + rnd(0, .008), Y: 2.0e11 * (1 + rnd(-.04, .04)), s0: 3.4 + rnd(0, 1.2), kink: .03 + rnd(0, .03) }; PX.store.set("px-young38", d); }
    const A = Math.PI * Math.pow(d.dia / 2 * 1e-3, 2);
    const S = { set: false, m: 0, phase: "add", maxKink: 0, wob: 0, mic: [], lMeas: null };
    const ext = m => G * d.l * m / (A * d.Y) * 1000;                                       // mm
    const kinkAt = m => d.kink * (1 - Math.exp(-m / .5));
    const reading = () => d.s0 + ext(S.m) + Math.max(kinkAt(S.m), S.maxKink) + S.wob;
    // support, wires, scales, dead load and pan
    const beam = new T.Mesh(new T.BoxGeometry(24, 3, 8), new T.MeshStandardMaterial({ color: 0x6b4a2f, roughness: .7 })); beam.position.set(0, 66, -2); R.scene.add(beam);
    st.label("දෘඪ ආධාරකය", new T.Vector3(0, 70, -2), "tag");
    const steel = new T.MeshStandardMaterial({ color: 0xc8ccd2, metalness: .95, roughness: .25 });
    const wP = new T.Mesh(new T.CylinderGeometry(.08, .08, 1, 8), steel), wQ = new T.Mesh(new T.CylinderGeometry(.08, .08, 1, 8), steel); R.scene.add(wP, wQ);
    const mainTex = R.kit.canvasTex(128, 1024, (g, w, h) => { g.fillStyle = "#f4f1e6"; g.fillRect(0, 0, w, h); g.fillStyle = "#151515"; for (let i = 0; i <= 100; i++) { const y = 12 + i * (h - 24) / 100, L = i % 10 === 0 ? 70 : i % 5 === 0 ? 48 : 30; g.fillRect(w - L, y, L, 2.5); if (i % 10 === 0) { g.font = "bold 22px sans-serif"; g.fillText(String(10 - i / 10), 4, y + 8); } } });
    const mainS = new T.Mesh(new T.BoxGeometry(2.6, 14, .4), new T.MeshStandardMaterial({ map: mainTex, roughness: .6 })); R.scene.add(mainS);
    const vernTex = R.kit.canvasTex(128, 256, (g, w, h) => { g.fillStyle = "#e4dfcf"; g.fillRect(0, 0, w, h); g.fillStyle = "#151515"; for (let i = 0; i <= 10; i++) { const y = 30 + i * 18.9, L = i % 5 === 0 ? 50 : 32; g.fillRect(0, y, L, 2.5); if (i % 5 === 0) { g.font = "bold 20px sans-serif"; g.fillText(String(i), 58, y + 8); } } });
    const vern = new T.Mesh(new T.BoxGeometry(2.4, 4, .4), new T.MeshStandardMaterial({ map: vernTex, roughness: .6 })); R.scene.add(vern);
    const dead = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 4, 20), new T.MeshStandardMaterial({ color: 0x3c4048, metalness: .6, roughness: .4 })); R.scene.add(dead); dead.visible = false;
    const pan = new T.Group(); R.scene.add(pan); pan.visible = false;
    const panPlate = new T.Mesh(new T.CylinderGeometry(3.4, 3.4, .3, 28), R.metal); pan.add(panPlate);
    const hanger = new T.Mesh(new T.CylinderGeometry(.12, .12, 6, 8), R.metal); hanger.position.y = 3; pan.add(hanger);
    const slots = []; for (let i = 0; i < 5; i++) { const s = new T.Mesh(new T.CylinderGeometry(2.8, 2.8, .9, 28), new T.MeshStandardMaterial({ color: 0x8a6a3a, metalness: .7, roughness: .35 })); s.visible = false; R.scene.add(s); slots.push(s); }
    const stack = []; for (let i = 0; i < 5; i++) { const s = new T.Mesh(new T.CylinderGeometry(2.8, 2.8, .9, 28), new T.MeshStandardMaterial({ color: 0x8a6a3a, metalness: .7, roughness: .35 })); s.position.set(14, .45 + i * .95, 4); R.scene.add(s); stack.push(s); }
    st.label("½ kg භාර", new T.Vector3(14, 7.5, 4), "tag");
    const lP = st.label("P (මූලික පරිමාණය)", new T.Vector3(-7, 30, 0), "tag"), lQ = st.label("Q (වර්නියරය හා තැටිය)", new T.Vector3(8, 30, 0), "tag");
    const vis = () => {
      const dy = (reading() - d.s0) * .9;                                                     // the extension, drawn larger so it can be seen
      const yP = 14, yQ = 14 - dy;
      wP.scale.y = 64.5 - yP; wP.position.set(-2, (64.5 + yP) / 2, 0); wQ.scale.y = 64.5 - yQ; wQ.position.set(2, (64.5 + yQ) / 2, 0);
      mainS.position.set(-.4, 18, .6); vern.position.set(2.8, 14 - dy + 2, .6);
      dead.position.set(-2, yP - 6, 0); pan.position.set(2, yQ - 9, 0);
      const n = Math.round(S.m / .5); slots.forEach((s, i) => { s.visible = i < n; s.position.set(2, yQ - 9 + .6 + i * .95, 0); }); stack.forEach((s, i) => s.visible = i >= n);
      st.invalidate();
    };
    const VIEWS = { all: { theta: .3, phi: 1.3, dist: st.camera.aspect < .9 ? 130 : 105, target: new T.Vector3(2, 34, 0) }, scale: { theta: 0, phi: 1.5, dist: 18, target: new T.Vector3(1, 16, 0) } };
    const o = st.orbit; o.minDist = 8; o.maxDist = 200; o.maxPhi = 1.6; o.panLimit = 40; Object.assign(o, VIEWS.all); o.target.copy(VIEWS.all.target); o.apply(); st.panCenter = VIEWS.all.target.clone();
    ctx.views([["all", "සියල්ල"], ["scale", "වර්නියරය"]], "all", k => st.fly(VIEWS[k]));
    st.tick(() => { if (S.wobEnd) { const left = (S.wobEnd - performance.now()) / 1400; if (left <= 0) { S.wob = 0; S.wobEnd = 0; } else S.wob = .08 * left * left * Math.sin(performance.now() / 70); vis(); const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); } return true; });
    const rd = () => Math.round(reading() * 100) / 100;
    const readout = () => '<div><small>පරිමාණ පාඨාංකය</small><b>' + rd().toFixed(2) + ' mm</b></div><div><small>තැටියේ භාරය</small><b>' + S.m.toFixed(1) + " kg</b></div><div><small>අවස්ථාව</small><b>" + (S.phase === "add" ? "භාර එකතු කිරීම" : "භාර ඉවත් කිරීම") + "</b></div>";
    let tab = PX.store.get("px-young38-tab", null) || { add: {}, rem: {} };
    const save = () => PX.store.set("px-young38-tab", tab);
    const W8 = [0, .5, 1, 1.5, 2, 2.5];
    function calc() {
      const z1 = tab.add[0], z2 = tab.rem[0];
      const rows = W8.map(m => { const a = tab.add[m], r = tab.rem[m]; const ea = a != null && z1 != null ? a - z1 : null, er = r != null && z2 != null ? r - z2 : null; return { m, a, r, ea, er, mean: ea != null && er != null ? (ea + er) / 2 : null }; });
      const fa = rows.filter(r => r.ea != null), fr = rows.filter(r => r.er != null);
      const ga = fa.length >= 3 ? ui.linfit(fa.map(r => [r.m, r.ea])) : null, gr = fr.length >= 3 ? ui.linfit(fr.map(r => [r.m, r.er])) : null;
      return { rows, ga, gr };
    }
    function results() {
      const c = calc(), dm = S.mic.length ? S.mic.reduce((a, b) => a + b, 0) / S.mic.length : null;
      let out = '<div class="px-tbl"><h4>38.1 වගුව' + (Object.keys(tab.add).length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + '</h4><div class="px-tw"><table><thead><tr><th>භාරය / kg</th><th>පාඨාංකය (එකතු කරන විට) / mm</th><th>පාඨාංකය (ඉවත් කරන විට) / mm</th><th>විතතිය (එකතු) / mm</th><th>විතතිය (ඉවත්) / mm</th><th>මධ්‍යන්‍ය e / mm</th></tr></thead><tbody>' +
        c.rows.map(r => "<tr><td>" + r.m + "</td><td>" + (r.a != null ? r.a.toFixed(2) : "") + "</td><td>" + (r.r != null ? r.r.toFixed(2) : "") + "</td><td>" + (r.ea != null ? r.ea.toFixed(2) : "") + "</td><td>" + (r.er != null ? r.er.toFixed(2) : "") + "</td><td>" + (r.mean != null ? r.mean.toFixed(3) : "") + "</td></tr>").join("") + "</tbody></table></div>";
      if (S.mic.length) out += '<p class="px-tip">කම්බියේ විෂ්කම්භය: ' + S.mic.map(x => x.toFixed(3)).join(", ") + " mm" + (dm ? " ⇒ මධ්‍යන්‍යය = " + dm.toFixed(3) + " mm, A = " + (Math.PI * Math.pow(dm / 2e3, 2)).toExponential(3) + " m²" : "") + "</p>";
      if (S.lMeas) out += '<p class="px-tip">Q කම්බියේ දිග (ආධාරකයේ සිට වර්නියරය දක්වා) l = ' + (S.lMeas * 1000).toFixed(0) + " mm = " + S.lMeas.toFixed(3) + " m</p>";
      out += "</div>";
      if (c.ga || c.gr) {
        const gm = c.ga && c.gr ? (c.ga.m + c.gr.m) / 2 : (c.ga || c.gr).m;
        out += '<div class="px-graph"><h4>e එදිරියෙන් m (එකතු කිරීම · ඉවත් කිරීම)</h4><canvas id="pxPlot" width="640" height="440"></canvas><p>අනුක්‍රමණය' + (c.ga ? " (එකතු) = " + c.ga.m.toFixed(3) : "") + (c.gr ? ", (ඉවත්) = " + c.gr.m.toFixed(3) : "") + " mm kg⁻¹" +
          (c.ga && c.gr && dm && S.lMeas ? " ⇒ මධ්‍යන්‍යය = " + (gm * 1e-3).toExponential(3) + " m kg⁻¹. Y = g l / (A × අනුක්‍රමණය) ⇒ <b class=\"px-good\">Y = " + (10 * S.lMeas / (Math.PI * Math.pow(dm / 2e3, 2) * gm * 1e-3)).toExponential(2) + " N m⁻²</b> (g = 10 m s⁻²; වානේ සම්මත අගය ≈ 2.0 × 10¹¹ N m⁻²)" : " — Y ගණනය සඳහා දිග l හා විෂ්කම්භය ද මනින්න.") + "</p></div>";
      }
      return out;
    }
    let step = S.set ? 2 : 1;
    function render() {
      let h;
      if (step === 1) h = ui.step(1, 3, "කම්බි සකස් කිරීම", "කම්බි නැමීම්වලින් තොරව තබා ගැනීම සඳහා, මූලික පරිමාණය (M) සවි කර ඇති P කම්බියෙන් නියත භාරයක් එල්ලන්න. වර්නියර පරිමාණය (V) සවි කර ඇති Q කම්බියෙන් භාර තැටිය එල්ලන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxSet">නියත භාරය හා තැටිය එල්ලන්න</button></div>');
      else if (step === 2) {
        const left = W8.filter(m => (S.phase === "add" ? tab.add : tab.rem)[m] == null);
        h = ui.step(2, 3, "භාර එකතු කරමින් හා ඉවත් කරමින් පාඨාංක ගැනීම",
          "වර්නියරය භාවිතයෙන් පරිමාණ පාඨාංකය සටහන් කරන්න. ඉන් පසු තැටියට ½ kg බැගින් භාර එකතු කරමින් එක් එක් මුළු භාරයට අනුරූප පරිමාණ පාඨාංකය ලබා ගන්න. පාඨාංක පහක් හයක් ලබා ගත් පසු භාර එකතු කළ පිළිවෙළටම ½ kg බැගින් ඉවත් කරමින්, භාරය ආරම්භක අගයට පැමිණෙන තෙක් පාඨාංක ගන්න.",
          '<div class="px-readout" id="pxRd">' + readout() + "</div>" +
          '<div class="px-row"><button type="button" class="px-btn wide" id="pxAdd"' + (S.phase !== "add" || S.m >= 2.5 ? " disabled" : "") + '>+ ½ kg එකතු කරන්න</button><button type="button" class="px-btn wide" id="pxRem"' + (S.phase !== "rem" || S.m <= 0 ? " disabled" : "") + ">− ½ kg ඉවත් කරන්න</button></div>" +
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">' + S.m.toFixed(1) + " kg පාඨාංකය සටහන් කරන්න</button></div>" +
          (left.length === 0 && S.phase === "rem" ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxNext">දිග හා විෂ්කම්භය මැනීමට යන්න</button></div>' : "") +
          '<p class="px-tip">ඉඟිය: “වර්නියරය” දසුනෙන් පරිමාණ දෙක බලන්න. භාරයක් තැබූ විගස කම්බිය කම්පනය වේ; එය නිශ්චල වූ පසු පාඨාංකය ගන්න.</p>');
      } else h = ui.step(3, 3, "දිග හා විෂ්කම්භය මැනීම", "මීටර කෝදුව භාවිතයෙන් ආධාරකයේ සිට වර්නියරය දක්වා Q කම්බියේ දිග මැන සටහන් කරන්න. මයික්‍රෝමීටර ඉස්කුරුප්පු ආමානය භාවිතයෙන් Q කම්බියේ විෂ්කම්භය ස්ථාන තුනක, සෑම ස්ථානයකම එකිනෙකට ලම්බක දිශා දෙකකට පාඨාංක දෙක බැගින් මැන සටහන් කරන්න.",
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxLen"' + (S.lMeas ? " disabled" : "") + '>මීටර කෝදුවෙන් l මනින්න</button><button type="button" class="px-btn wide" id="pxMic"' + (S.mic.length >= 6 ? " disabled" : "") + ">විෂ්කම්භය මනින්න (" + S.mic.length + "/6)</button></div>" +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxAgain">භාර පාඨාංක නැවත ගන්න</button></div>');
      ctx.pane.innerHTML = h + results(); wire();
      const c = calc();
      ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: c.rows.filter(r => r.ea != null).map(r => [r.m, r.ea]), color: "#1c7ed6", fit: "line" }, { pts: c.rows.filter(r => r.er != null).map(r => [r.m, r.er]), color: "#e8590c", fit: "line" }], xLabel: "m / kg", yLabel: "e / mm", xRange: [0, 3], yRange: [0, 2.6] });
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { tab = { add: {}, rem: {} }; save(); S.phase = "add"; S.m = 0; S.maxKink = 0; vis(); render(); } });
      on(pane, "#pxSet", async () => { dead.visible = pan.visible = true; vis(); S.set = true; step = 2; st.fly(VIEWS.scale); render(); });
      const move = dm => {
        S.m = Math.round((S.m + dm) * 10) / 10; S.maxKink = Math.max(S.maxKink, kinkAt(S.m)); S.wobEnd = performance.now() + 1400; vis(); render();
      };
      on(pane, "#pxAdd", () => { if (tab.add[S.m] == null) { ctx.hint("පළමුව මෙම භාරයට අදාළ පාඨාංකය සටහන් කරන්න", 2400); return; } move(.5); });
      on(pane, "#pxRem", () => { if (tab.rem[S.m] == null) { ctx.hint("පළමුව මෙම භාරයට අදාළ පාඨාංකය සටහන් කරන්න", 2400); return; } move(-.5); });
      on(pane, "#pxRec", () => {
        if (S.wobEnd) { ctx.hint("කම්බිය තවම කම්පනය වේ. නිශ්චල වන තුරු රැඳී සිටින්න.", 2200); return; }
        const col = S.phase === "add" ? tab.add : tab.rem;
        col[S.m] = rd(); save(); ctx.results.add({ ph: S.phase, m: S.m, r: rd(), ts: Date.now() });
        if (S.phase === "add" && S.m >= 2.5) { S.phase = "rem"; ctx.hint("භාර හයම තබන ලදී. දැන් එකතු කළ පිළිවෙළටම ½ kg බැගින් ඉවත් කරන්න.", 3000); }
        render();
      });
      on(pane, "#pxNext", () => { step = 3; st.fly(VIEWS.all); render(); });
      on(pane, "#pxAgain", () => { tab = { add: {}, rem: {} }; save(); S.phase = "add"; S.m = 0; S.maxKink = 0; vis(); step = 2; st.fly(VIEWS.scale); render(); });
      on(pane, "#pxLen", () => { S.lMeas = Math.round(d.l * 1000) / 1000; render(); });
      on(pane, "#pxMic", () => { S.mic.push(Math.round((d.dia + rnd(-.004, .004)) * 1000) / 1000); render(); });
    }
    vis(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     39 Viscosity of water by capillary flow (Poiseuille)
     ============================================================ */
  PX.register({ id: "visc39", guide: guide39, build: build39 });

  function build39(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-visc39", null);
    if (!d) { d = { r: .0395 + rnd(0, .003), l: 24.6 + rnd(0, .8), eta: 8.4e-4 * (1 + rnd(-.03, .03)), x0: 4 + rnd(0, 3), y0: 6 + rnd(0, 3), ell: 1 + rnd(-.01, .01) }; PX.store.set("px-visc39", d); }
    const S = { wash: 0, tilt: .6 + rnd(0, .4), h: 20, tap: false, run: null, speed: 5, V: 0, scope: { x: d.x0 - .05, y: d.y0 - .05 }, dx: [], dy: [] };
    const flow = h => { const r = d.r / 100, base = Math.PI * Math.pow(r, 4) * 1000 * G * (h / 100) / (8 * d.eta * d.l / 100) * 1e6; return h > 42 ? base * (1 - .012 * Math.pow(h - 42, 1.3)) : base; };   // cm³ s⁻¹ (bends when the flow turns turbulent)
    // stand, capillary, constant-pressure apparatus, measuring cylinder
    const stand = new T.Mesh(new T.CylinderGeometry(.5, .5, 60, 12), R.metal); stand.position.set(-26, 30, -6); R.scene.add(stand);
    const sb = new T.Mesh(new T.BoxGeometry(14, .8, 12), R.dark); sb.position.set(-24, .4, -4); R.scene.add(sb);
    const cap = new T.Group(); cap.position.set(-4, 20, 0); R.scene.add(cap);
    const capT = new T.Mesh(new T.CylinderGeometry(.35, .35, 25, 14), R.glass(.6)); capT.rotation.z = Math.PI / 2; cap.add(capT);
    const bore = new T.Mesh(new T.CylinderGeometry(.08, .08, 25, 8), R.water(.7)); bore.rotation.z = Math.PI / 2; cap.add(bore);
    const thread = new T.Mesh(new T.CylinderGeometry(.04, .04, 3, 6), new T.MeshStandardMaterial({ color: 0xf5f1e6 })); thread.position.set(12.6, -1.5, 0); cap.add(thread);
    const lvl = new T.Mesh(new T.BoxGeometry(5, .8, .8), new T.MeshStandardMaterial({ color: 0x2f9e44, roughness: .5 })); lvl.position.set(0, .7, 0); cap.add(lvl);
    st.label("කේශික නළය (l ≈ 25 cm)", new T.Vector3(-4, 24, 0), "tag");
    const tank = new T.Group(); R.scene.add(tank);
    const tk = new T.Mesh(new T.CylinderGeometry(4, 4, 12, 28, 1, true), R.glass(.35)); tk.position.y = 6; tank.add(tk);
    const tw = new T.Mesh(new T.CylinderGeometry(3.85, 3.85, 1, 28), R.water(.45)); tw.scale.y = 8; tw.position.y = 4.1; tank.add(tw);
    const tapM = new T.Mesh(new T.BoxGeometry(1.6, .5, .5), new T.MeshStandardMaterial({ color: 0x1e40af })); tapM.position.set(4.6, 1, 0); tank.add(tapM);
    const tLbl = st.label("නියත පීඩන උපකරණය", new T.Vector3(-36, 40, -6), "tag");
    const tube = { m: null, y: null };
    const hose = () => { if (tube.y === tank.position.y) return; tube.y = tank.position.y; if (tube.m) R.kit.dispose(tube.m); tube.m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-31.4, tank.position.y + 1, -6), new T.Vector3(-27, tank.position.y - 2, -4), new T.Vector3(-22, 21, -1), new T.Vector3(-16.4, 20, 0)]), 40, .4, 8), new T.MeshStandardMaterial({ color: 0x3a3a3a, roughness: .8 })); R.scene.add(tube.m); };
    const cyl = new T.Group(); cyl.position.set(9.5, 0, 0); R.scene.add(cyl);
    const cg = new T.Mesh(new T.CylinderGeometry(1.7, 1.7, 16, 24, 1, true), R.glass(.3)); cg.position.y = 8.6; cyl.add(cg);
    const cft = new T.Mesh(new T.CylinderGeometry(2.6, 2.8, .6, 6), R.dark); cft.position.y = .3; cyl.add(cft);
    const cw = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 1, 24), R.water(.5)); cw.position.y = .7; cyl.add(cw); cw.visible = false;
    st.label("මිනුම් සිලින්ඩරය (100 cm³)", new T.Vector3(9.5, 19, 0), "tag");
    const drop = new T.Mesh(new T.SphereGeometry(.2, 10, 8), R.water(.8)); R.scene.add(drop); drop.visible = false;
    const vis = () => {
      tank.position.set(-36, 20 + S.h * .5 - 8, -6); tLbl.set(new T.Vector3(-36, tank.position.y + 15, -6)); hose();
      cap.rotation.z = S.tilt * .02; lvl.material.color.set(Math.abs(S.tilt) < .1 ? 0x2f9e44 : 0xe8590c);
      cw.visible = S.V > .05; cw.scale.y = Math.max(.01, S.V / 100 * 15.4); cw.position.y = .7 + cw.scale.y / 2;
      tapM.rotation.z = S.tap ? Math.PI / 2 : 0; st.invalidate();
    };
    const VIEWS = { all: { theta: .25, phi: 1.2, dist: st.camera.aspect < .9 ? 104 : 82, target: new T.Vector3(-12, 18, 0) }, end: { theta: .1, phi: 1.3, dist: 30, target: new T.Vector3(8, 14, 0) } };
    const o = st.orbit; o.minDist = 10; o.maxDist = 200; o.panLimit = 40; Object.assign(o, VIEWS.all); o.target.copy(VIEWS.all.target); o.apply(); st.panCenter = VIEWS.all.target.clone();
    ctx.views([["all", "සියල්ල"], ["end", "සිලින්ඩරය"]], "all", k => st.fly(VIEWS[k]));
    const clock = t => { const m = Math.floor(t / 60), s = t - m * 60; return String(m).padStart(2, "0") + ":" + (s < 10 ? "0" : "") + s.toFixed(1); };
    let dropT = 0;
    st.tick(dt => {
      const s = dt / 1000;
      if (S.tap && Math.abs(S.tilt) < .1) {
        dropT += s * Math.max(.8, flow(S.h) * 6) * Math.min(S.speed, 3); const k = dropT % 1;
        drop.visible = true; drop.position.set(8.6, 18.2 - k * (17.4 - (cw.visible ? cw.scale.y : 0)), 0);
        if (S.run && !S.run.stopped) { S.run.t += s * S.speed; S.V += flow(S.h) * s * S.speed; vis(); ctx.watch(clock(S.run.t) + "<small>විරාම ඝටිකාව · ×" + S.speed + "</small>"); const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); }
        st.invalidate();
      } else drop.visible = false;
      return true;
    });
    const readout = () => '<div><small>පීඩන ශීර්ෂය h</small><b>' + S.h.toFixed(1) + ' cm</b></div><div><small>එකතු වූ ජල පරිමාව</small><b>' + (Math.round(S.V * 2) / 2).toFixed(1) + ' cm³</b></div><div><small>කාලය t</small><b>' + (S.run ? S.run.t.toFixed(1) : "0.0") + " s</b></div>";
    let step = 1, justAdded = 0;
    const rad = () => { if (S.dx.length < 2 || S.dy.length < 2) return null; const d1 = Math.abs(S.dx[1] - S.dx[0]), d2 = Math.abs(S.dy[1] - S.dy[0]); return { d1, d2, r: (d1 + d2) / 4 }; };
    function results() {
      const rows = ctx.results.all().slice().sort((a, b) => a.h - b.h), pts = rows.map(r => [r.h, r.V / r.t]), lin = pts.filter(p => p[0] <= 42);
      const fit = lin.length >= 3 ? ui.linfit(lin) : null, rr = rad();
      let out = '<div class="px-tbl"><h4>39.1 වගුව' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" +
        (rows.length ? '<div class="px-tw"><table><thead><tr><th>h / cm</th><th>V / cm³</th><th>t / s</th><th>V/t / cm³ s⁻¹</th></tr></thead><tbody>' + rows.map(r => "<tr" + (justAdded === r.ts ? ' class="new"' : "") + "><td>" + r.h.toFixed(1) + "</td><td>" + r.V.toFixed(1) + "</td><td>" + r.t.toFixed(1) + "</td><td>" + (r.V / r.t).toFixed(4) + "</td></tr>").join("") + "</tbody></table></div>" : '<div class="px-empty">විවිධ h අගයන් සඳහා මිනිත්තු 3 ක් පමණ ජලය එකතු කර V හා t සටහන් කරන්න.</div>') +
        (rr ? '<p class="px-tip">කේශික නළයේ දිග l = ' + d.l.toFixed(1) + " cm · d₁ = " + rr.d1.toFixed(3) + " cm, d₂ = " + rr.d2.toFixed(3) + " cm ⇒ මධ්‍යන්‍ය අරය r = " + rr.r.toFixed(4) + " cm</p>" : "") + "</div>";
      if (pts.length >= 2) out += '<div class="px-graph"><h4>V/t එදිරියෙන් h</h4><canvas id="pxPlot" width="640" height="440"></canvas><p>' + (fit ? "ඍජු කොටසේ අනුක්‍රමණය = " + fit.m.toFixed(5) + " cm² s⁻¹" + (rr ? " ⇒ η = πr⁴ρg / (8l × අනුක්‍රමණය) ⇒ <b class=\"px-good\">η = " + (Math.PI * Math.pow(rr.r / 100, 4) * 1000 * G / (8 * d.l / 100 * fit.m * 1e-4)).toExponential(2) + " Pa s</b> (ජලය, 28 °C ≈ 8.4 × 10⁻⁴ Pa s)" : " — η සඳහා අභ්‍යන්තර විෂ්කම්භය ද මනින්න.") : "") + "</p></div>";
      return out;
    }
    function render() {
      let h;
      if (step === 1) h = ui.step(1, 4, "කේශික නළය සේදීම", "කේශික නළය පළමුව සෝඩියම් හයිඩ්‍රොක්සයිඩ් ද්‍රාවණයෙන් ද, දෙවනුව තනුක අම්ල ද්‍රාවණයෙන් ද, අවසානයේ නළ ජලයෙන් ද හොඳින් සෝදන්න.",
        '<div class="px-chips">' + ["NaOH ද්‍රාවණය", "තනුක අම්ලය", "ජලය"].map((n, i) => '<button type="button" class="px-chip" data-w="' + i + '" aria-pressed="' + (S.wash > i) + '"' + (S.wash !== i ? " disabled" : "") + ">" + (i + 1) + ". " + n + (S.wash > i ? " ✓" : "") + "</button>").join("") + "</div>");
      else if (step === 2) h = ui.step(2, 4, "නළය තිරස් කිරීම", "රබර් නළයකින් කේශික නළය නියත පීඩන උපකරණයට සම්බන්ධ කර, ස්ප්‍රීතු මට්ටම භාවිතයෙන් නළය තිරස්ව තබමින් ආධාරකයට සවි කරන්න. නළයේ විවෘත කෙළවර අසල කපු නූල් කැබැල්ලක් ගැට ගසන්න.",
        '<div class="px-readout"><div><small>ස්ප්‍රීතු මට්ටම</small><b id="pxLv">' + (Math.abs(S.tilt) < .1 ? "තිරස් ✓" : "ඇල වී ඇත") + "</b></div></div>" + slider("pxTilt", "නළයේ ආනතිය", -1, 1, .01, S.tilt, ["◢", "◣"]) +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxLvOk">තිරස් බව තහවුරු කරන්න</button></div>');
      else if (step === 3) h = ui.step(3, 4, "V, t හා h මැනීම", "කරාමය විවෘත කර, නළයෙන් ජලය සෙමින් බිංදු ලෙස ගලන පරිදි නියත පීඩන උපකරණය සකසන්න. නළයේ විවෘත කෙළවර යටට මිනුම් සිලින්ඩරය තබන අතරම විරාම ඝටිකාව ආරම්භ කරන්න. මිනිත්තු 3 ක් පමණ ජලය එකතු කර, එකතු වූ පරිමාව හා ගත වූ කාලය සටහන් කරන්න. මීටර කෝදුවෙන් පීඩන ශීර්ෂයේ උස h මනින්න. h වෙනස් කරමින් තවත් පාඨාංක ගන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" + slider("pxH", "පීඩන ශීර්ෂය h (cm)", 10, 55, .5, S.h, ["10", "55"]) + speedChips(S) +
        '<div class="px-row"><button type="button" class="px-btn ' + (S.tap ? "warn" : "") + ' wide" id="pxTap">' + (S.tap ? "කරාමය වසන්න" : "කරාමය විවෘත කරන්න") + "</button>" + (S.run && !S.run.stopped ? '<button type="button" class="px-btn pri wide" id="pxStop">සිලින්ඩරය ඉවත් කර ඝටිකාව නවත්වන්න</button>' : '<button type="button" class="px-btn pri wide" id="pxGo">සිලින්ඩරය තබා ඝටිකාව ආරම්භ කරන්න</button>') + "</div>" +
        (S.run && S.run.stopped ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">h, V හා t සටහන් කරන්න</button></div>' : "") +
        (ctx.results.all().length >= 4 ? '<div class="px-row"><button type="button" class="px-btn wide" id="pxNext">l හා විෂ්කම්භය මැනීමට යන්න</button></div>' : ""));
      else {
        const nxt = S.dx.length < 2 ? "x" : "y";
        h = ui.step(4, 4, "අභ්‍යන්තර විෂ්කම්භය මැනීම", "මීටර කෝදුවෙන් කේශික නළයේ දිග මනින්න (l = " + d.l.toFixed(1) + " cm). චල අණ්වීක්ෂය භාවිතයෙන් නළයේ අභ්‍යන්තර විෂ්කම්භය එකිනෙකට ලම්බක දිශා දෙකකට මනින්න: සිරස් හරස් කම්බිය කුහරයේ එක් දාරයක් හා ඊළඟට අනෙක් දාරය මත තබා පාඨාංක ගන්න.",
          (nxt === "x" || S.dy.length < 2 ? scopeUI("pxSc", nxt === "x" ? "තිරස් පාඨාංකය" : "සිරස් පාඨාංකය", S.scope[nxt], (nxt === "x" ? d.x0 : d.y0) - .5, (nxt === "x" ? d.x0 : d.y0) + .5) +
            '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxEdge">' + (nxt === "x" ? "x" + (S.dx.length + 1) : "y" + (S.dy.length + 1)) + " සටහන් කරන්න</button></div>" : '<p class="px-tip">✓ විෂ්කම්භ දෙකම මනින ලදී.</p>') +
          '<p class="px-tip">' + (S.dx.length ? "x₁ = " + S.dx.map(v => v.toFixed(3)).join(", x₂ = ") : "") + (S.dy.length ? " · y₁ = " + S.dy.map(v => v.toFixed(3)).join(", y₂ = ") : "") + "</p>");
      }
      ctx.pane.innerHTML = h + results(); justAdded = 0; wire();
      const rows = ctx.results.all();
      ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: rows.map(r => [r.h, r.V / r.t]), color: "#1c7ed6", fit: "line" }], xLabel: "h / cm", yLabel: "V/t / cm³ s⁻¹", xRange: [0, 60] });
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      pane.querySelectorAll("[data-w]").forEach(b => b.onclick = async () => { S.wash++; render(); if (S.wash === 3) { await st.tween(500, () => {}); step = 2; render(); } });
      const ts = pane.querySelector("#pxTilt"); if (ts) ts.oninput = () => { S.tilt = +ts.value; const l = pane.querySelector("#pxLv"); if (l) l.textContent = Math.abs(S.tilt) < .1 ? "තිරස් ✓" : "ඇල වී ඇත"; vis(); };
      on(pane, "#pxLvOk", () => { if (Math.abs(S.tilt) >= .1) { ctx.hint("ස්ප්‍රීතු මට්ටමේ බුබුල මැදට පැමිණෙන තුරු නළය සකසන්න", 2600); return; } step = 3; st.fly(VIEWS.all); render(); });
      const hs = pane.querySelector("#pxH"); if (hs) hs.oninput = () => { if (S.run && !S.run.stopped) { hs.value = S.h; ctx.hint("මිනුමක් අතරතුර h වෙනස් නොකරන්න", 2200); return; } S.h = +hs.value; vis(); const r = pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); };
      pane.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => { S.speed = +b.dataset.sp; pane.querySelectorAll("[data-sp]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
      on(pane, "#pxTap", () => { S.tap = !S.tap; if (!S.tap && S.run && !S.run.stopped) { S.run.stopped = true; } vis(); render(); });
      on(pane, "#pxGo", () => { if (!S.tap) { ctx.hint("පළමුව කරාමය විවෘත කර ජලය බිංදු ලෙස ගලන්නට ඉඩ දෙන්න", 2600); return; } S.V = 0; S.run = { t: 0, stopped: false }; st.fly(VIEWS.end); vis(); render(); });
      on(pane, "#pxStop", () => { S.run.stopped = true; ctx.watch(clock(S.run.t) + "<small>නවතා ඇත</small>"); render(); });
      on(pane, "#pxRec", () => {
        if (S.run.t < 150) { ctx.hint("ප්‍රමාණවත් ජල පරිමාවක් සඳහා මිනිත්තු 3 ක් පමණ ජලය එකතු කරන්න", 2800); return; }
        const rows = ctx.results.all();
        if (rows.some(r => Math.abs(r.h - S.h) < 2)) { ctx.hint("මෙම h අගය දැනටමත් ඇත. පීඩන ශීර්ෂය වෙනස් කරන්න.", 2400); return; }
        const t = Date.now(); ctx.results.add({ h: S.h, V: Math.round(S.V * 2) / 2, t: Math.round(S.run.t * 10) / 10, ts: t }); justAdded = t;
        S.run = null; S.V = 0; ctx.watch(null); vis(); render();
      });
      on(pane, "#pxNext", () => { S.tap = false; vis(); step = 4; render(); });
      const nxt = S.dx.length < 2 ? "x" : "y", cen = nxt === "x" ? d.x0 : d.y0, rr = d.r * (nxt === "x" ? d.ell : 1 / d.ell);
      if (pane.querySelector("#pxScCv")) scopeWire(pane, "pxSc", .25, () => S.scope[nxt], v => { S.scope[nxt] = v; }, (g, W, H, at) => {
        // the end of the tube seen end-on: glass annulus and the dark bore
        const c = at(cen), P = W / .25;
        g.fillStyle = "#c9d6df"; g.beginPath(); nxt === "x" ? g.arc(c, H / 2, .2 * P, 0, Math.PI * 2) : g.arc(W / 2, c, .2 * P, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#3b4752"; g.beginPath(); nxt === "x" ? g.ellipse(c, H / 2, rr * P, d.r * P, 0, 0, Math.PI * 2) : g.ellipse(W / 2, c, d.r * P, rr * P, 0, 0, Math.PI * 2); g.fill();
      });
      on(pane, "#pxEdge", () => {
        const v = S.scope[nxt], cen2 = nxt === "x" ? d.x0 : d.y0, r2 = d.r * (nxt === "x" ? d.ell : 1 / d.ell);
        const near = Math.min(Math.abs(v - (cen2 - r2)), Math.abs(v - (cen2 + r2)));
        if (near > .002) { ctx.hint("හරස් කම්බිය කුහරයේ දාරය මත හරියටම තබන්න (0.001 cm බොත්තම් භාවිත කරන්න)", 2800); return; }
        const arr = nxt === "x" ? S.dx : S.dy;
        if (arr.length && Math.abs(arr[0] - v) < .01) { ctx.hint("දැන් කුහරයේ අනෙක් දාරය මත හරස් කම්බිය තබන්න", 2600); return; }
        arr.push(v); render();
      });
    }
    vis(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() { ctx.watch(null); } };
  }

  /* ============================================================
     Guides (NIE A/L Physics Practical Handbook, Experiments 38 and 39), in Sinhala
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) භෞතික විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  function guide38() {
    return SRC + "38</div><h3>කම්බියක ආකාරයෙන් ඇති ලෝහයක (වානේ) යං මාපාංකය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>එකම දෘඪ ආධාරකයකින් එල්ලා ඇති, දිග 3 m පමණ හා විෂ්කම්භය 0.5 mm පමණ වූ ඒකාකාර වානේ කම්බි දෙකක්, එක් කම්බියකට සවි කළ mm වලින් ක්‍රමාංකනය කළ මූලික පරිමාණය (M) හා අනෙක් කම්බියට සවි කළ වර්නියර පරිමාණය (V), භාර දැරීමට තැටියක්, මීටර කෝදුවක්, මයික්‍රෝමීටර ඉස්කුරුප්පු ආමානයක් සහ ½ kg භාර කට්ටලයක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>එල්ලා ඇති භාරය mg ද, කම්බියේ හරස්කඩ වර්ගඵලය A ද, කම්බියේ විතතිය e ද, කම්බියේ මුල් දිග l ද නම්,</p>" +
      '<div class="eq">යං මාපාංකය Y = ආතන්‍ය ප්‍රත්‍යාබලය / ආතන්‍ය වික්‍රියාව = (mg/A) / (e/l)</div><div class="eq">e = (gl / AY) · m</div><p>m ට එදිරිව e ප්‍රස්තාරයේ අනුක්‍රමණය = gl / AY වේ.</p>' +
      "<h4>ක්‍රමය</h4><p>38.1 රූපයේ පරිදි, නැමීම්වලින් තොරව තබා ගැනීම සඳහා මූලික පරිමාණය සවි කර ඇති P කම්බියෙන් නියත භාරයක් එල්ලන්න. වර්නියර පරිමාණය සවි කර ඇති Q කම්බියෙන් තැටිය එල්ලන්න.</p>" +
      "<p>වර්නියරය භාවිතයෙන් පරිමාණ පාඨාංකය නිරීක්ෂණය කර සටහන් කරන්න. දැන් තැටිය මත මුලින් ½ kg ක් තබා නැවත පරිමාණ පාඨාංකය ලබා ගන්න. වරකට ½ kg බැගින් භාරය වැඩි කරමින් එක් එක් මුළු භාරයට අදාළ පරිමාණ පාඨාංකය ලබා ගන්න. මේ ආකාරයට පාඨාංක පහක් හයක් ලබා ගත් පසු, එකතු කළ භාර එම පිළිවෙළටම වරකට ½ kg බැගින් ඉවත් කරමින්, භාරය ආරම්භක අගයට පැමිණෙන තෙක් පරිමාණ පාඨාංක ලබා ගන්න. සියලු පාඨාංක 38.1 වගුවේ ඇතුළත් කරන්න.</p>" +
      "<p>මීටර කෝදුව භාවිතයෙන් ආධාරකයේ සිට වර්නියරය දක්වා Q කම්බියේ දිග මැන සටහන් කරන්න. මයික්‍රෝමීටර ඉස්කුරුප්පු ආමානය භාවිතයෙන් Q කම්බියේ හරස්කඩේ විෂ්කම්භය වෙනස් ස්ථාන තුනක දී, සෑම ස්ථානයකම එකිනෙකට ලම්බක දිශා දෙකකට පාඨාංක දෙක බැගින් ගෙන සටහන් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>තැටියේ භාරය (kg)</th><th>පරිමාණ පාඨාංකය (mm): එකතු කරන විට / ඉවත් කරන විට</th><th>විතතිය (mm): එකතු / ඉවත්</th><th>මධ්‍යන්‍ය විතතිය e (mm)</th></tr><tr><td>0, ½, 1, 1½, 2, 2½</td><td></td><td></td><td></td></tr></table>" +
      "<p>කම්බියේ විෂ්කම්භය = (i) ... (vi) ... mm; මධ්‍යන්‍ය විෂ්කම්භය = ... mm = ... m; හරස්කඩ වර්ගඵලය = ... m²; Q කම්බියේ දිග l = ... mm = ... m.</p>" +
      "<p>භාර එකතු කරන විට හා ඉවත් කරන විට ලැබුණු ප්‍රතිඵල වලින් m ට එදිරිව e හි වෙනම ප්‍රස්තාර එකම අක්ෂ මත අඳින්න. ප්‍රස්තාර දෙකේ අනුක්‍රමණ සොයා, අනුක්‍රමණ දෙකේ මධ්‍යන්‍යය භාවිතයෙන් සිද්ධාන්තයේ පැහැදිලි කළ පරිදි කම්බියේ ලෝහයේ යං මාපාංකය ගණනය කරන්න. (g = 10 m s⁻² ලෙස ගෙන, A වර්ග මීටරවලට හරවා, අනුක්‍රමණය සඳහා ප්‍රකාශනයෙන් Y ගණනය කරන්න.)</p>" +
      "<h4>නිගමනය</h4><p>ප්‍රතිඵලවලින් ලැබුණු අගය කම්බියේ ද්‍රව්‍යයේ යං මාපාංකය ලෙස නිගමනය කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>දත්ත පොතකින් Y හි සම්මත අගය ලබා ගෙන, පරීක්ෂණයෙන් ලැබුණු අගය සමඟ සසඳා දෝෂය හා ප්‍රතිශත දෝෂය සොයන්න.</p>" +
      "<h4>සටහන</h4><p>කම්බි දෙකම එකම ද්‍රව්‍යයේ එකම කම්බියකින් ගත් ඒවා වන අතර එකම දෘඪ ආධාරකයකින් එල්ලා ඇති නිසා ආධාරකය නැමීම නිසා හා උෂ්ණත්ව වෙනස්වීම් නිසා ඇති වන දෝෂ අවම වේ. භාර ඉවත් කරමින් පාඨාංක ගැනීමෙන් ප්‍රත්‍යාස්ථ සීමාව ඉක්මවා ඇත්දැයි තහවුරු කර ගත හැකි ය. භාර එකතු කරන විට කම්බියේ ඇති නැමීම් හා ගැට සෘජු වී විතතියක් ලෙස නිරීක්ෂණය විය හැකි ය; එවැනි දෝෂ භාර ඉවත් කරන විට හඳුනා ගෙන නිවැරදි කළ හැකි ය. දෝෂ අවම කිරීමට ඔබ ගන්නා පූර්වෝපායන් සාකච්ඡා කරන්න.</p>";
  }
  function guide39() {
    return SRC + "39</div><h3>කේශික ප්‍රවාහ ක්‍රමයෙන් ද්‍රවයක (ජලයේ) දුස්ස්‍රාවිතා සංගුණකය සෙවීම (පොයිසෙල් සූත්‍රය ඇසුරෙන්)</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>දිග 25 cm පමණ වූ කේශික නළයක්, නියත පීඩන උපකරණයක්, මිනුම් සිලින්ඩරයක් (100 ml), මීටර කෝදුවක්, ආධාරකයක්, විරාම ඝටිකාවක්, චල අණ්වීක්ෂයක්, කපු නූලක්, නයිට්‍රික් අම්ල හා සෝඩියම් හයිඩ්‍රොක්සයිඩ් ද්‍රාවණ කුඩා ප්‍රමාණ, සම්බන්ධක රබර් නළ සහ ස්ප්‍රීතු මට්ටමක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>දිග l හා අරය r වූ කේශික නළයක් හරහා p පීඩනයක් යටතේ t කාලයක දී ගලා යන ද්‍රව පරිමාව V නම්, පොයිසෙල් සූත්‍රයට අනුව,</p>" +
      '<div class="eq">V/t = πpr⁴ / 8ηl</div><p>ද්‍රව මට්ටම් අතර උස h ද, ද්‍රවයේ ඝනත්වය ρ ද, ගුරුත්වජ ත්වරණය g ද නම් p = hρg වේ. එබැවින්,</p><div class="eq">V/t = (πρgr⁴ / 8ηl) · h</div><p>h ට එදිරිව V/t ප්‍රස්තාරය (39.2 රූපය) මූල ලක්ෂ්‍යය හරහා යන සරල රේඛාවකි.</p>' +
      "<h4>ක්‍රමය</h4><p>කේශික නළය පළමුව සෝඩියම් හයිඩ්‍රොක්සයිඩ් ද්‍රාවණයෙන් ද, දෙවනුව තනුක අම්ල ද්‍රාවණයෙන් ද, අවසානයේ නළ ජලයෙන් ද සෝදන්න. 39.1 රූපයේ පරිදි රබර් නළයකින් කේශික නළය නියත පීඩන උපකරණයට සම්බන්ධ කර, ස්ප්‍රීතු මට්ටම භාවිතයෙන් තිරස් කරමින් නළය ආධාරකයට සවි කරන්න. නළයේ විවෘත කෙළවර අසල කපු නූල් කැබැල්ලක් සවි කර, කරාමය විවෘත කර නළයෙන් ජලය සෙමින් බිංදු ලෙස ගලන පරිදි නියත පීඩන උපකරණය සකසන්න.</p>" +
      "<p>විරාම ඝටිකාව ආරම්භ කරන අවස්ථාවේම නළයේ විවෘත කෙළවර යටට මිනුම් සිලින්ඩරය තබන්න. සිලින්ඩරයේ ප්‍රමාණවත් ද්‍රව (ජල) ප්‍රමාණයක් එකතු වන තෙක් මිනිත්තු 3 ක් පමණ නිශ්චිත කාලයක් ජලය එකතු කර, එකතු වූ පරිමාව හා ගත වූ කාලය සටහන් කරන්න. මීටර කෝදුව භාවිතයෙන් ද්‍රව පීඩන ශීර්ෂයේ උස (h) මනින්න. පීඩන ශීර්ෂය වෙනස් කරමින් විවිධ h අගයන් සඳහා තවත් පාඨාංක ලබා ගෙන සියල්ල 39.1 වගුවේ සටහන් කරන්න. මීටර කෝදුවෙන් කේශික නළයේ දිග මනින්න. චල අණ්වීක්ෂය භාවිතයෙන් නළයේ අභ්‍යන්තර විෂ්කම්භය එකිනෙකට ලම්බක දිශා දෙකකට මනින්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>h (cm)</th><th>V (cm³)</th><th>V/t (m³ s⁻¹)</th></tr><tr><td></td><td></td><td></td></tr></table><p>ද්‍රවය (ජලය) ගලා ගිය කාලය t = ... s; කේශික නළයේ මුළු දිග l = ... cm; විෂ්කම්භය d₁ = ... cm; ලම්බක දිශාවට විෂ්කම්භය d₂ = ... cm; මධ්‍යන්‍ය විෂ්කම්භය (d₁ + d₂)/2 = ... cm; කේශික නළයේ මධ්‍යන්‍ය අරය r = ... cm.</p><p>සිද්ධාන්තයේ ප්‍රකාශනය භාවිතයෙන් ද්‍රවයේ (ජලයේ) දුස්ස්‍රාවිතා සංගුණකය ගණනය කරන්න.</p>" +
      "<h4>නිගමනය</h4><p>ගණනයෙන් ලැබුණු අගය ජලයේ දුස්ස්‍රාවිතා සංගුණකය ලෙස නිගමනය කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>ජලයේ දුස්ස්‍රාවිතා සංගුණකයේ සම්මත අගය ඔබේ පරීක්ෂණාත්මක අගය සමඟ සසඳා ප්‍රතිශත දෝෂය ගණනය කරන්න.</p>" +
      "<h4>සටහන</h4><p>නළයට රසදිය කඳක් ඇතුළු කර, එහි දිග චල අණ්වීක්ෂයෙන් මැන, රසදිය කඳේ ස්කන්ධය ත්‍රිදණ්ඩ තුලාවෙන් මැන, අදාළ සූත්‍ර භාවිතයෙන් අරය ගණනය කිරීමෙන් නළයේ අභ්‍යන්තර අරය සඳහා වඩාත් නිවැරදි අගයක් ලබා ගත හැකි ය. ප්‍රකාශනයේ r⁴ ඇති නිසා සහ r දශම සංඛ්‍යාවක් නිසා, වඩාත්ම නිවැරදිව මැනිය යුතු රාශිය r වේ. h හි විශාල අගයන් සඳහා h ට එදිරිව V/t ප්‍රස්තාරය වක්‍රයක් බවට පත් වේ නම්, එයට හේතුව ද්‍රවයේ ප්‍රවාහ ප්‍රවේගය අවධි ප්‍රවේගය ඉක්මවා යාම විය හැකි ය; එබැවින් අනුක්‍රමණය සෙවීමට ප්‍රස්තාරයේ සරල රේඛීය කොටස භාවිත කළ යුතු ය. කේශික නළයේ කෙළවර කපු නූලක් එල්ලීමේ අරමුණ ජලය ගලා නොගොස් පෘෂ්ඨික ආතතිය නිසා ජල ස්තරයක් සෑදී පීඩන අන්තරයක් ඇති වීම වැළැක්වීම යි.</p>";
  }
})();
