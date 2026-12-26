/* Lumen Practicals · Chemistry · Experiments 5–8 (NIE A/L Chemistry Practical Handbook, Units 04 and 05)
   5: Molar volume of oxygen (KMnO₄ heated, O₂ collected by displacing water, set-up II).
   6: Relative atomic mass of magnesium from the volume of hydrogen (inverted eudiometer).
   7: Enthalpy of neutralisation (NaOH/HCl, KOH/HNO₃, NaOH/CH₃COOH, NH₄OH/HCl) in a plastic cup.
   8: Hess's law: NaOH(s) → NaOH(aq) → NaCl(aq) against HCl dilution then NaOH(s) + HCl(aq).
   The gas labs follow pV = nRT with the vapour pressure of water; the cup labs run a small heat
   balance with a slow heat loss, so the maximum temperature has to be watched for.
   Uses PX.chemBench (px-chem2.js) and exports PX.labKit (balance, burner, thermometer, stand, vessel). */
(function () {
  "use strict";
  const PX = window.PX;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const on = (pane, id, fn) => { const b = pane.querySelector(id); if (b) b.onclick = fn; };
  const R_GAS = 8.314;
  const VP = { 20: 17.5, 21: 18.7, 22: 19.8, 23: 21.1, 24: 22.4, 25: 23.8, 26: 25.2, 27: 26.7, 28: 28.3, 29: 30.0, 30: 31.8, 31: 33.7, 32: 35.7 };
  const vp = t => { const a = Math.floor(t), b = a + 1, k = t - a; return VP[a] + ((VP[b] || VP[a]) - VP[a]) * k; };      // torr
  const clock = t => { const m = Math.floor(t / 60), s = t - m * 60; return String(m).padStart(2, "0") + ":" + (s < 10 ? "0" : "") + s.toFixed(0); };
  const speedUI = (S, list) => '<div class="px-chips">' + (list || [1, 5, 20]).map(sp => '<button type="button" class="px-chip" data-sp="' + sp + '" aria-pressed="' + (sp === S.speed) + '">×' + sp + "</button>").join("") + "</div>";
  const wireSpeed = (pane, S) => pane.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => { S.speed = +b.dataset.sp; pane.querySelectorAll("[data-sp]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });

  /* ---------- shared pieces ---------- */
  function LabKit(B) {
    const T = B.T, st = B.st, scene = B.scene, kit = B.kit;
    const metal = new T.MeshStandardMaterial({ color: 0x9aa3ad, metalness: .85, roughness: .3 }), dark = new T.MeshStandardMaterial({ color: 0x2b3038, roughness: .5 });
    /** A top-pan balance with a digital display. */
    function balance(x, z, name) {
      const g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
      const base = new T.Mesh(new T.BoxGeometry(12, 2.4, 11), new T.MeshStandardMaterial({ color: 0xe9ecef, roughness: .5 })); base.position.y = 1.2; g.add(base);
      const pan = new T.Mesh(new T.CylinderGeometry(4, 4, .3, 32), metal); pan.position.y = 2.6; g.add(pan);
      const c = document.createElement("canvas"); c.width = 256; c.height = 64;
      const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
      const scr = new T.Mesh(new T.PlaneGeometry(7, 1.75), new T.MeshBasicMaterial({ map: tex })); scr.position.set(0, 1.3, 5.52); g.add(scr);
      const show = txt => { const q = c.getContext("2d"); q.fillStyle = "#0f2418"; q.fillRect(0, 0, 256, 64); q.fillStyle = "#7cfc9a"; q.font = "bold 40px monospace"; q.textAlign = "right"; q.textBaseline = "middle"; q.fillText(txt, 244, 34); tex.needsUpdate = true; st.invalidate(); };
      show("0.00 g");
      if (name) st.label(name, new T.Vector3(x, 6, z + 4), "tag");
      return { g, top: 2.75, x, z, show };
    }
    /** A Bunsen burner on its own (no tripod); the flame toggles. */
    function burner(x, z) {
      const g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
      const bb = new T.Mesh(new T.CylinderGeometry(2.2, 2.5, 1, 18), dark); bb.position.y = .5; g.add(bb);
      const bt = new T.Mesh(new T.CylinderGeometry(.7, .8, 6, 14), metal); bt.position.y = 3.8; g.add(bt);
      const fl = new T.Mesh(new T.ConeGeometry(.9, 3.8, 14, 1, true), new T.MeshBasicMaterial({ color: 0x5a8dff, transparent: true, opacity: .75, depthWrite: false, blending: T.AdditiveBlending })); fl.position.y = 8.7; fl.visible = false; g.add(fl);
      const fl2 = new T.Mesh(new T.ConeGeometry(.45, 1.8, 12, 1, true), new T.MeshBasicMaterial({ color: 0xa8d8ff, transparent: true, opacity: .9, depthWrite: false, blending: T.AdditiveBlending })); fl2.position.y = 7.7; fl2.visible = false; g.add(fl2);
      return { g, fl, tip: 10.6, on(v) { fl.visible = fl2.visible = !!v; st.invalidate(); } };
    }
    /** A thermometer with a red column; set(θ). */
    function thermometer(len, max) {
      const g = new T.Group(); scene.add(g);
      const tg = new T.Mesh(new T.CylinderGeometry(.26, .26, len, 12), B.glassMat(.6)); tg.position.y = len / 2 + .5; tg.renderOrder = 8; g.add(tg);
      const bulb = new T.Mesh(new T.SphereGeometry(.4, 12, 10), new T.MeshStandardMaterial({ color: 0xc81e1e, roughness: .3 })); bulb.position.y = .4; g.add(bulb);
      const col = new T.Mesh(new T.CylinderGeometry(.1, .1, 1, 8), new T.MeshBasicMaterial({ color: 0xd62828 })); g.add(col);
      const t = { g, set(th) { const l = Math.max(.12, Math.min(1, th / max)) * (len - 1); col.scale.y = l; col.position.y = .6 + l / 2; st.invalidate(); } };
      t.set(28); return t;
    }
    /** A retort stand: base and rod. */
    function stand(x, z, h) {
      const g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
      const b = new T.Mesh(new T.BoxGeometry(10, .8, 8), dark); b.position.y = .4; g.add(b);
      const r = new T.Mesh(new T.CylinderGeometry(.42, .42, h, 12), metal); r.position.set(-3.5, h / 2, -2.5); g.add(r);
      return g;
    }
    /** An open glass cylinder (bottle, cup or tube) with liquid; set(level in scene units). */
    function vessel(x, y, z, r, h, color, op, mat) {
      const g = new T.Group(); g.position.set(x, y, z); scene.add(g);
      const prof = [[0, .05], [r - .1, .05], [r, .2], [r, h], [r + .2, h + .2]].map(p => new T.Vector2(p[0], p[1]));
      const gl = new T.Mesh(new T.LatheGeometry(prof, 36), mat || B.glassMat(.2)); gl.renderOrder = 7; g.add(gl);
      const lm = B.liquidMat(color == null ? 0xa9d6ff : color, op == null ? .4 : op);
      const liq = new T.Mesh(new T.CylinderGeometry(r - .08, r - .08, 1, 36), lm); liq.renderOrder = 3; g.add(liq);
      const v = { g, gl, liq, mat: lm, r, h, level: 0, set(lv) { v.level = Math.max(0, lv); liq.visible = v.level > .03; liq.scale.y = Math.max(.01, v.level); liq.position.y = .1 + v.level / 2; st.invalidate(); } };
      v.set(0); return v;
    }
    const tube = pts => { const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2]))), 48, .25, 8), B.glassMat(.6)); m.renderOrder = 7; scene.add(m); return m; };
    const hose = pts => { const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2]))), 48, .35, 8), new T.MeshStandardMaterial({ color: 0x3a3a3a, roughness: .8 })); scene.add(m); return m; };
    return { balance, burner, thermometer, stand, vessel, tube, hose, metal, dark };
  }
  PX.labKit = LabKit;
  const camSet = (st, VIEWS, first) => { const o = st.orbit; o.minDist = 10; o.maxDist = 200; o.panLimit = 40; Object.assign(o, VIEWS[first]); o.target.copy(VIEWS[first].target); o.apply(); st.panCenter = VIEWS[first].target.clone(); };
  const roomRow = d => '<div><small>කාමර උෂ්ණත්වය</small><b>' + d.t.toFixed(1) + ' °C</b></div><div><small>වායුගෝලීය පීඩනය</small><b>' + d.p.toFixed(1) + " mmHg</b></div>";

  /* ============================================================
     5 Molar volume of oxygen
     ============================================================ */
  PX.register({ id: "o2_5", guide: guide5, build: build5 });

  function build5(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui, L = LabKit(B);
    let d = PX.store.get("px-o2_5", null);
    if (!d) { d = { t: 27 + Math.round(rnd(0, 6)) / 2, p: 755 + Math.round(rnd(0, 16)) / 2, tube: 24.18 + rnd(0, 1.2), kmno4: 5.02 + rnd(0, .2), cotton: .28 + rnd(0, .06) }; PX.store.set("px-o2_5", d); }
    const nMax = d.kmno4 / 158.03 / 2;                                     // mol O₂ if every bit decomposed
    const S = { step: 1, burner: false, x: 0, tt: d.t, speed: 5, dh: 6, removed: null, vMeas: null, m1: null, m2: null, busy: false };
    const molO2 = () => nMax * S.x;
    const pO2Pa = () => (d.p - vp(d.t)) / 760 * 101325;
    const vO2 = () => molO2() * R_GAS * (d.t + 273.15) / pO2Pa() * 1e6;            // cm³ at room temperature (levels equal)
    const airExp = () => 32 * ((S.tt + 273.15) / (d.t + 273.15) - 1);           // the warm air in the tube pushes extra water out
    const displaced = () => Math.max(0, (vO2() + airExp()) * (1 + S.dh * 0.7355 / d.p * (S.removed ? 0 : 1)));   // a lower beaker lowers the gas pressure, so more water leaves
    // stand, boiling tube with KMnO₄ and cotton wool, burner, delivery tube, aspirator bottle, beaker
    L.stand(-30, 0, 34);
    const clampArm = new T.Mesh(new T.BoxGeometry(6, .6, .6), L.metal); clampArm.position.set(-31, 22, -2.5); B.scene.add(clampArm);
    const bt = new T.Group(); bt.position.set(-28, 12, 0); B.scene.add(bt);
    const btG = new T.Mesh(new T.CylinderGeometry(1.25, 1.25, 16, 24, 1, true), B.glassMat(.5)); btG.position.y = 8; btG.renderOrder = 7; bt.add(btG);
    const btB = new T.Mesh(new T.SphereGeometry(1.25, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), B.glassMat(.5)); bt.add(btB);
    const solidMat = new T.MeshStandardMaterial({ color: 0x3a0f4a, roughness: .9 });
    const solid = new T.Mesh(new T.CylinderGeometry(1.12, 1.0, 2.4, 20), solidMat); solid.position.y = .6; bt.add(solid);
    const cotton = new T.Mesh(new T.CylinderGeometry(1.15, 1.15, 1.6, 16), new T.MeshStandardMaterial({ color: 0xf8f8f4, roughness: 1 })); cotton.position.y = 12.5; bt.add(cotton);
    const cork = new T.Mesh(new T.CylinderGeometry(1.35, 1.15, 1.6, 16), new T.MeshStandardMaterial({ color: 0xb08a5a, roughness: .9 })); cork.position.y = 16.4; bt.add(cork);
    const burn = L.burner(-28, 0);
    st.label("KMnO₄ සහිත තාපාංක නළය", new T.Vector3(-28, 32, 0), "tag");
    L.tube([[-28, 29.2, 0], [-26, 32, 0], [-14, 32, -2], [-10, 26, -2]]);
    const bottle = L.vessel(-8, 0, -2, 5.2, 20, 0xbfe3ff, .45); bottle.set(19);
    const stopper = new T.Mesh(new T.CylinderGeometry(2.4, 2.1, 1.6, 20), new T.MeshStandardMaterial({ color: 0x3a3a3a, roughness: .9 })); stopper.position.set(-8, 20.9, -2); B.scene.add(stopper);
    st.label("ජලය පිරවූ බෝතලය", new T.Vector3(-8, 26, 6), "tag");
    const lift = new T.Group(); B.scene.add(lift);
    const liftBox = new T.Mesh(new T.BoxGeometry(12, 1, 12), L.metal); lift.add(liftBox);
    const bk = L.vessel(0, 0, 0, 5.2, 12, 0xbfe3ff, .45); lift.add(bk.g); bk.g.position.set(0, .5, 0);
    st.label("B නළයෙන් විස්ථාපිත ජලය", new T.Vector3(12, 18, 4), "tag");
    const tubeB = { m: null, y: null };
    const bal = L.balance(30, 6, "තුලාව");
    const bubble = new T.Mesh(new T.SphereGeometry(.4, 10, 8), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .5, roughness: 0, depthWrite: false })); bubble.visible = false; B.scene.add(bubble);
    const VIEWS = { all: { theta: .15, phi: 1.12, dist: st.camera.aspect < .9 ? 104 : 80, target: new T.Vector3(-4, 14, 0) }, tube: { theta: .2, phi: 1.3, dist: 34, target: new T.Vector3(-28, 16, 0) }, water: { theta: 0, phi: 1.25, dist: 44, target: new T.Vector3(0, 12, 0) } };
    camSet(st, VIEWS, "all");
    ctx.views([["all", "සියල්ල"], ["tube", "තාපාංක නළය"], ["water", "ජල මට්ටම්"]], "all", k => st.fly(VIEWS[k]));
    const bottleLevel = () => Math.max(1, 19 - displaced() / (Math.PI * 5.1 * 5.1));
    const vis = () => {
      const ly = 6 + S.dh;                                                     // the stand under the beaker: dh is how far the beaker's water sits below the bottle's
      lift.position.set(12, 0, 2); liftBox.position.y = ly - .5; bk.g.position.y = ly;
      const bl = bottleLevel(); bottle.set(bl);
      const wv = S.removed != null ? S.removed : displaced(); bk.set(Math.min(11.5, wv / (Math.PI * 5.1 * 5.1)));
      if (tubeB.y !== ly) { tubeB.y = ly; if (tubeB.m) B.kit.dispose(tubeB.m); tubeB.m = S.removed != null ? null : L.tube([[-8, 1.2, -2], [-8, 22.4, 0], [2, 24, 1], [10, ly + 10, 2], [11, ly + 2, 2]]); }
      solidMat.color.set(new T.Color(0x3a0f4a).lerp(new T.Color(0x1f2a20), S.x));
      st.invalidate();
    };
    const rd = () => { const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); };
    const readout = () => '<div><small>විස්ථාපිත ජලය (දළ)</small><b>' + Math.round(displaced()) + ' cm³</b></div><div><small>නළයේ උෂ්ණත්වය</small><b>' + Math.round(S.tt) + " °C</b></div><div><small>මට්ටම් වෙනස</small><b>" + (Math.abs(S.dh) < .25 ? "සමානයි" : (S.dh > 0 ? "බීකරය පහළින් " : "බීකරය ඉහළින් ") + Math.abs(S.dh).toFixed(1) + " cm") + "</b></div>";
    let bubT = 0;
    st.tick(dt => {
      const s = dt / 1000 * S.speed;
      if (S.burner) S.tt = Math.min(320, S.tt + (330 - S.tt) * .08 * s); else S.tt += (d.t - S.tt) * .025 * s;
      if (S.burner && S.tt > 200) S.x = Math.min(1, S.x + .012 * (1 - S.x) * (S.tt - 200) / 120 * s);
      if (S.burner && S.tt > 200 && S.x < .99) { bubT += dt / 1000 * 2.5; const k = bubT % 1; bubble.visible = true; bubble.position.set(-8 + Math.sin(bubT * 7) * .8, 1.5 + k * (bottleLevel() - 1.5), -2); } else bubble.visible = false;
      if (S.step >= 2 && S.step <= 4) { vis(); rd(); }
      return true;
    });
    function results() {
      const rows = ctx.results.all(); if (!rows.length) return "";
      const r = rows[rows.length - 1], T2 = r.t + 273.15, pO2 = r.p - vp(r.t), V1 = pO2 * r.v * 273.15 / (760 * T2) / 1000, n = (r.m1 - r.m2) / 32;
      return '<div class="px-tbl"><h4>ප්‍රතිඵල<button type="button" id="pxClear">මකන්න</button></h4><div class="px-tw"><table><tbody>' +
        "<tr><th>රත් කිරීමට පෙර තාපාංක නළයේ හා අන්තර්ගතයේ ස්කන්ධය m₁ / g</th><td>" + r.m1.toFixed(2) + "</td></tr><tr><th>රත් කිරීමෙන් පසු ස්කන්ධය m₂ / g</th><td>" + r.m2.toFixed(2) + "</td></tr><tr><th>විස්ථාපිත ජල පරිමාව (O₂ පරිමාව) / cm³</th><td>" + r.v + "</td></tr><tr><th>උෂ්ණත්වය / °C</th><td>" + r.t.toFixed(1) + "</td></tr><tr><th>පීඩනය / mmHg</th><td>" + r.p.toFixed(1) + "</td></tr></tbody></table></div>" +
        '<div class="px-calc">(a) P<sub>O₂</sub> = ' + r.p.toFixed(1) + " − " + vp(r.t).toFixed(1) + " = " + pO2.toFixed(1) + " mmHg<br>(b) P<sub>O₂</sub> = " + (pO2 / 760 * 1.01e5).toFixed(0) + " N m⁻²<br>(c) STP හි O₂ පරිමාව = " + pO2.toFixed(1) + " × " + r.v + " × 273 / (760 × " + T2.toFixed(1) + ") = " + V1.toFixed(4) + " L<br>(d) O₂ මවුල = (" + r.m1.toFixed(2) + " − " + r.m2.toFixed(2) + ") / 32 = " + n.toFixed(4) + " mol<br>(e) <b class=\"px-good\">මවුලික පරිමාව = " + (V1 / n).toFixed(1) + " L mol⁻¹</b> (සම්මත අගය 22.4 L mol⁻¹; දෝෂය " + Math.abs((V1 / n - 22.4) / 22.4 * 100).toFixed(1) + "%)</div></div>";
    }
    const TOTAL = 6;
    function render() {
      let h;
      if (S.step === 1) h = ui.step(1, TOTAL, "KMnO₄ කිරා ගැනීම", "වියළි KMnO₄ 5 g පමණ කිරා වියළි තාපාංක නළයට දමන්න. නළයේ ඉහළට ආසන්නව කපු පුළුන් ප්ලගයක් ඇතුළු කරන්න. තාපාංක නළය, KMnO₄ හා කපු පුළුනේ මුළු ස්කන්ධය (m₁) මනින්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxW1"' + (S.busy ? " disabled" : "") + ">m₁ කිරන්න</button></div>" + '<p class="px-tip">පූර්වෝපාය: ඇස් ආවරණ පළඳින්න. වියළි KMnO₄ පමණක් භාවිත කරන්න.</p>');
      else if (S.step === 2) h = ui.step(2, TOTAL, "රත් කිරීම", "රූපයේ පරිදි උපකරණ සකසා තාපාංක නළය සෙමින් රත් කරන්න. ඔක්සිජන් වායුව නිසා විස්ථාපනය වන ජල පරිමාව 350 – 400 cm³ පමණ වන තෙක් රත් කිරීම කරගෙන යන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" + speedUI(S) +
        '<div class="px-row"><button type="button" class="px-btn ' + (S.burner ? "warn" : "") + ' wide" id="pxBurn">' + (S.burner ? "දාහකය නිවා දමන්න" : "දාහකය දල්වා රත් කරන්න") + "</button></div>" +
        (displaced() > 340 && !S.burner ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxNext">සිසිල් වීමට ඉඩ හරින්න</button></div>' : ""));
      else if (S.step === 3) h = ui.step(3, TOTAL, "කාමර උෂ්ණත්වයට සිසිල් කිරීම", "තාපාංක නළය කාමර උෂ්ණත්වයට සිසිල් වීමට ඉඩ හරින්න. නළයේ වාතය සිසිල් වන විට ජලයෙන් කොටසක් නැවත බෝතලයට ඇදී යයි.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" + speedUI(S, [5, 20, 60]) + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxNext">සිසිල් විය — m₂ කිරන්න</button></div>');
      else if (S.step === 4) h = ui.step(4, TOTAL, "ජල මට්ටම් සමාන කර B නළය ඉවත් කිරීම", "තාපාංක නළය හා අන්තර්ගතය නැවත කිරා m₂ සටහන් කර ඇත. දැන් බීකරය ඉහළ පහළ කරමින් බෝතලයේ හා බීකරයේ ජල මට්ටම් සමාන කරන්න. මට්ටම් සමාන වූ විට B පැත්තේ රබර් නළය ඉවත් කරන්න; B නළයේ ඉතිරි ජලය බීකරයට යැවීමට වග බලා ගන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" + '<div class="px-slider"><label><span>පහළ</span><span>බීකරයේ උස</span><span>ඉහළ</span></label><input type="range" id="pxDh" min="-8" max="12" step=".05" value="' + (-S.dh) + '"></div>' +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRem">B නළය ඉවත් කරන්න</button></div>');
      else if (S.step === 5) h = ui.step(5, TOTAL, "විස්ථාපිත ජල පරිමාව මැනීම", "බීකරයේ ජලය මිනුම් සිලින්ඩරයට (1 L) දමා විස්ථාපිත ජල පරිමාව මනින්න. එය ඔක්සිජන් වායුවේ පරිමාව වේ.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxMeas"' + (S.busy ? " disabled" : "") + ">මිනුම් සිලින්ඩරයෙන් මනින්න</button></div>");
      else h = ui.step(6, TOTAL, "උෂ්ණත්වය හා පීඩනය", "කාමරයේ උෂ්ණත්වය හා පීඩනය සටහන් කරන්න. ප්‍රතිඵල හා ගණනය පහතින් ඇත.",
        '<div class="px-readout">' + roomRow(d) + "</div>" + (ctx.results.all().length ? "" : '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxSave">උෂ්ණත්වය හා පීඩනය සටහන් කරන්න</button></div>') + '<div class="px-row"><button type="button" class="px-btn wide" id="pxAgain">නැවත කරන්න</button></div>');
      ctx.pane.innerHTML = h + (S.m1 != null ? '<p class="px-tip">m₁ = ' + S.m1.toFixed(2) + " g" + (S.m2 != null ? " · m₂ = " + S.m2.toFixed(2) + " g" : "") + (S.vMeas != null ? " · V = " + S.vMeas + " cm³" : "") + "</p>" : "") + results(); wire();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      wireSpeed(pane, S);
      on(pane, "#pxW1", async () => {
        S.busy = true; render(); const home = bt.position.clone();
        await st.tween(900, k => { bt.position.lerpVectors(home, new T.Vector3(30, bal.top + 1.3, 6), k); bt.position.y += Math.sin(k * Math.PI) * 8; });
        S.m1 = Math.round((d.tube + d.kmno4 + d.cotton) * 100) / 100; bal.show(S.m1.toFixed(2) + " g");
        await st.tween(900, () => {});
        await st.tween(900, k => { bt.position.lerpVectors(new T.Vector3(30, bal.top + 1.3, 6), home, k); bt.position.y += Math.sin(k * Math.PI) * 8; });
        bal.show("0.00 g"); S.busy = false; S.step = 2; st.fly(VIEWS.all); vis(); render();
      });
      on(pane, "#pxBurn", () => { S.burner = !S.burner; burn.on(S.burner); if (!S.burner && displaced() < 340) ctx.hint("විස්ථාපිත ජලය 350 – 400 cm³ පමණ වන තෙක් රත් කරන්න", 2600); render(); });
      on(pane, "#pxNext", async () => {
        if (S.step === 2) { S.step = 3; st.fly(VIEWS.tube); render(); return; }
        if (S.tt > d.t + 1.5) { ctx.hint("තාපාංක නළය තවම උණුසුම් ය (" + Math.round(S.tt) + " °C). කාමර උෂ්ණත්වයට සිසිල් වන තෙක් රැඳී සිටින්න.", 3000); return; }
        S.busy = true; const home = bt.position.clone();
        await st.tween(900, k => { bt.position.lerpVectors(home, new T.Vector3(30, bal.top + 1.3, 6), k); bt.position.y += Math.sin(k * Math.PI) * 8; });
        S.m2 = Math.round((d.tube + d.kmno4 + d.cotton - molO2() * 32) * 100) / 100; bal.show(S.m2.toFixed(2) + " g");
        await st.tween(900, () => {});
        await st.tween(900, k => { bt.position.lerpVectors(new T.Vector3(30, bal.top + 1.3, 6), home, k); bt.position.y += Math.sin(k * Math.PI) * 8; });
        bal.show("0.00 g"); S.busy = false; S.step = 4; st.fly(VIEWS.water); render();
      });
      const dh = pane.querySelector("#pxDh"); if (dh) dh.oninput = () => { S.dh = -(+dh.value); vis(); rd(); };
      on(pane, "#pxRem", () => {
        if (Math.abs(S.dh) >= .25) { ctx.hint("බෝතලයේ හා බීකරයේ ජල මට්ටම් සමාන නැත. පීඩනය වායුගෝලීය පීඩනයට සමාන වීමට මට්ටම් සමාන කරන්න.", 3200); return; }
        S.removed = displaced(); tubeB.y = null; vis(); S.step = 5; render();
      });
      on(pane, "#pxMeas", async () => {
        S.busy = true; render();
        await st.tween(1100, k => bk.set((1 - k) * S.removed / (Math.PI * 5.1 * 5.1)));
        S.vMeas = Math.round(S.removed / 2) * 2; S.busy = false; S.step = 6; render();
      });
      on(pane, "#pxSave", () => { ctx.results.add({ m1: S.m1, m2: S.m2, v: S.vMeas, t: d.t, p: d.p, ts: Date.now() }); render(); });
      on(pane, "#pxAgain", () => { Object.assign(S, { step: 1, burner: false, x: 0, tt: d.t, dh: 6, removed: null, vMeas: null, m1: null, m2: null }); burn.on(false); tubeB.y = null; vis(); render(); });
    }
    vis(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     6 Relative atomic mass of magnesium
     ============================================================ */
  PX.register({ id: "mg6", guide: guide6, build: build6 });

  function build6(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui, L = LabKit(B);
    let d = PX.store.get("px-mg6", null);
    if (!d) { d = { t: 27 + Math.round(rnd(0, 6)) / 2, p: 755 + Math.round(rnd(0, 16)) / 2 }; PX.store.set("px-mg6", d); }
    const S = { step: 1, mg: 0, x: 0, run: false, M: 9, dh: -5, speed: 5, busy: false, waitT: 0 };
    const pH2 = dh => (d.p - vp(d.t) + dh * .7355) / 760 * 101325;                // gas pressure (Pa) when the inside level sits dh cm below the outside one
    const vGas = () => S.mg / 24.305 * S.x * R_GAS * (d.t + 273.15) / pH2(S.dh) * 1e6;
    // 1 L beaker of water, inverted eudiometer (50 cm³) on a stand, balance
    const bk = L.vessel(0, 0, 0, 7.5, 16, 0xbfe3ff, .4); bk.set(13);
    st.label("ජලය සහිත 1 L බීකරය", new T.Vector3(-10, 18, 6), "tag");
    L.stand(-8, -4, 44);
    const arm = new T.Mesh(new T.BoxGeometry(9, .6, .6), L.metal); arm.position.set(-7, 22, -6.5); B.scene.add(arm);
    const eud = new T.Group(); B.scene.add(eud);
    const EH = 17, ER = 1.6, SCL = 14;
    const eg = new T.Mesh(new T.CylinderGeometry(ER, ER, EH, 24, 1, true), B.glassMat(.45)); eg.position.y = EH / 2; eg.renderOrder = 7; eud.add(eg);
    const etop = new T.Mesh(new T.SphereGeometry(ER, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), B.glassMat(.45)); etop.position.y = EH; eud.add(etop);
    const sc = B.kit.canvasTex(64, 1024, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = "rgba(15,23,42,.9)"; for (let i = 0; i <= 500; i++) { const y = 20 + i * (h - 40) / 500, l = i % 10 === 0 ? 40 : i % 5 === 0 ? 28 : 14; g.fillRect(0, y, l, i % 10 === 0 ? 3 : 2); if (i % 50 === 0) { g.font = "bold 20px sans-serif"; g.fillText(String(i / 10), 42, y + 8); } } });
    const scM = new T.Mesh(new T.CylinderGeometry(ER + .01, ER + .01, SCL, 20, 1, true, -.5, 1), new T.MeshBasicMaterial({ map: sc, transparent: true, depthWrite: false })); scM.position.y = EH - SCL / 2 - .3; scM.renderOrder = 8; eud.add(scM);
    const wIn = new T.Mesh(new T.CylinderGeometry(ER - .07, ER - .07, 1, 20), B.liquidMat(0xbfe3ff, .5)); wIn.renderOrder = 3; eud.add(wIn);
    const acid = new T.Mesh(new T.CylinderGeometry(ER - .08, ER - .08, 1, 20), B.liquidMat(0xd8f0ff, .5)); acid.renderOrder = 3; eud.add(acid); acid.visible = false;
    const stop = new T.Mesh(new T.CylinderGeometry(ER + .2, ER - .1, 1.4, 16), new T.MeshStandardMaterial({ color: 0x3a3a3a, roughness: .9 })); stop.position.y = -.5; eud.add(stop);
    const cage = new T.Mesh(new T.TorusGeometry(.5, .06, 6, 14), new T.MeshStandardMaterial({ color: 0xc0703f, metalness: .8 })); cage.position.y = 1.2; cage.rotation.x = Math.PI / 2; eud.add(cage);
    const mg = new T.Mesh(new T.BoxGeometry(.18, 1.6, .5), new T.MeshStandardMaterial({ color: 0xd9dde2, metalness: .8, roughness: .3 })); mg.position.y = 1.5; eud.add(mg);
    const bub = new T.Mesh(new T.SphereGeometry(.18, 8, 6), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .6, depthWrite: false })); bub.visible = false; eud.add(bub);
    st.label("යුඩියෝමීටරය (50 cm³)", new T.Vector3(8, 30, 0), "tag");
    const bal = L.balance(26, 6, "ඉලෙක්ට්‍රොනික තුලාව");
    const VIEWS = { all: { theta: .2, phi: 1.12, dist: st.camera.aspect < .9 ? 96 : 76, target: new T.Vector3(6, 18, 0) }, scale: { theta: .05, phi: 1.4, dist: 30, target: new T.Vector3(0, 16, 0) } };
    camSet(st, VIEWS, "all");
    ctx.views([["all", "සියල්ල"], ["scale", "පරිමාණය"]], "all", k => st.fly(VIEWS[k]));
    const OUT = .1 + 13;                                                      // the water level in the beaker
    const vis = () => {
      if (S.step < 3) return;
      // the tube is held with its mouth at height M under the water; the gas fills it from the closed top
      for (let i = 0; i < 3; i++) { const gl = vGas() / 50 * SCL; S.dh = OUT - (S.M + EH - .3 - gl); }
      const gasLen = vGas() / 50 * SCL;
      eud.rotation.z = 0; eud.position.set(0, S.M, 0);
      const wl = Math.max(.01, EH - .3 - gasLen); wIn.scale.y = wl; wIn.position.y = wl / 2;
      mg.scale.y = Math.max(.02, 1 - S.x); mg.visible = S.x < .995;
      st.invalidate();
    };
    const reading = () => Math.round(vGas() * 10) / 10;
    const readout = () => '<div><small>වායු පරිමාව (පරිමාණය)</small><b>' + reading().toFixed(1) + ' cm³</b></div><div><small>මට්ටම්</small><b>' + (Math.abs(S.dh) < .2 ? "සමානයි" : (S.dh > 0 ? "ඇතුළත මට්ටම පහළින් " : "ඇතුළත මට්ටම ඉහළින් ") + Math.abs(S.dh).toFixed(1) + " cm") + "</b></div><div><small>ප්‍රතික්‍රියාව</small><b>" + (S.run ? (S.x < .995 ? "සිදු වෙමින්" : "අවසන්") : "—") + "</b></div>";
    let bt = 0;
    st.tick(dt => {
      const s = dt / 1000 * S.speed;
      if (S.run && S.x < 1) { S.waitT += s; if (S.waitT > 20) S.x = Math.min(1, S.x + .03 * s * (1 - S.x * .9)); if (S.x > .999) { S.x = 1; if (S.step === 3) render(); } }
      if (S.run && S.waitT > 20 && S.x < 1) { bt += dt / 1000 * 3; const k = bt % 1; bub.visible = true; bub.position.set(Math.sin(bt * 9) * .3, 1.5 + k * 10, 0); } else bub.visible = false;
      if (S.step >= 3) { vis(); const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); }
      return true;
    });
    function results() {
      const rows = ctx.results.all(); if (!rows.length) return "";
      const calc = r => { const p = r.p - vp(r.t), n = p / 760 * 1.01e5 * r.v * 1e-6 / (R_GAS * (r.t + 273.15)); return { p, n, M: r.m / n }; };
      const cs = rows.map(calc), avg = cs.reduce((a, c) => a + c.M, 0) / cs.length;
      return '<div class="px-tbl"><h4>ප්‍රතිඵල<button type="button" id="pxClear">මකන්න</button></h4><div class="px-tw"><table><thead><tr><th></th>' + rows.map((r, i) => "<th>අත්හදා බැලීම " + (i + 1) + "</th>").join("") + "</tr></thead><tbody>" +
        "<tr><th>Mg ස්කන්ධය / g</th>" + rows.map(r => "<td>" + r.m.toFixed(3) + "</td>").join("") + "</tr><tr><th>H₂ පරිමාව / cm³</th>" + rows.map(r => "<td>" + r.v.toFixed(1) + "</td>").join("") + "</tr><tr><th>උෂ්ණත්වය / °C</th>" + rows.map(r => "<td>" + r.t.toFixed(1) + "</td>").join("") + "</tr><tr><th>H₂O හි ආංශික පීඩනය / torr</th>" + rows.map(r => "<td>" + vp(r.t).toFixed(1) + "</td>").join("") + "</tr>" +
        "<tr><th>P<sub>H₂</sub> / mmHg</th>" + cs.map(c => "<td>" + c.p.toFixed(1) + "</td>").join("") + "</tr><tr><th>H₂ මවුල n = PV/RT</th>" + cs.map(c => "<td>" + c.n.toExponential(3) + "</td>").join("") + "</tr><tr><th>Mg හි සාපේක්ෂ පරමාණුක ස්කන්ධය</th>" + cs.map(c => "<td>" + c.M.toFixed(1) + "</td>").join("") + "</tr></tbody></table></div>" +
        '<p class="px-tip">සාමාන්‍යය: <b class="px-good">Mg හි සාපේක්ෂ පරමාණුක ස්කන්ධය ≈ ' + avg.toFixed(1) + " g mol⁻¹</b> (සාහිත්‍ය අගය 24.3; දෝෂය " + Math.abs((avg - 24.3) / 24.3 * 100).toFixed(1) + "%)</p></div>";
    }
    const TOTAL = 5;
    function render() {
      let h;
      if (S.step === 1) h = ui.step(1, TOTAL, "Mg පටිය කිරා ගැනීම", "1.0 cm පමණ දිග (≈ 0.05 g ට අඩු) මැග්නීසියම් පටියක් කිරා එහි ස්කන්ධය සටහන් කරන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxW"' + (S.busy ? " disabled" : "") + ">Mg පටිය කිරන්න</button></div>" + '<p class="px-tip">පූර්වෝපාය: අම්ල හසුරුවන විට අත්වැසුම් පළඳින්න.</p>');
      else if (S.step === 2) h = ui.step(2, TOTAL, "අම්ලය හා ජලය එක් කර Mg සවි කිරීම", "යුඩියෝමීටරයේ පතුලට 2 mol dm⁻³ HCl 5 cm³ දමන්න. මිශ්‍ර නොවන සේ ප්‍රවේශමෙන් ජලය එක් කර නළය සම්පූර්ණයෙන් පුරවන්න. සිදුරක් සහිත කිරලක තුඩට තඹ කම්බියකින් Mg පටිය සවි කර කිරල නළයේ කටට සවි කරන්න. ඉන් පසු නළය ඉක්මනින් උඩු යටිකුරු කර එහි කෙළවර 1 L බීකරයේ ජලය යට තබන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxSet"' + (S.busy ? " disabled" : "") + ">HCl හා ජලය දමා, Mg සවි කර උඩු යටිකුරු කරන්න</button></div>");
      else if (S.step === 3) h = ui.step(3, TOTAL, "ප්‍රතික්‍රියාව", "HCl ලෝහය දක්වා විසරණය වීමෙන් ප්‍රතික්‍රියාව ආරම්භ වී, හයිඩ්‍රජන් වායුව උඩු යටිකුරු නළයේ රැඳේ. ප්‍රතික්‍රියාව නවතින තෙක් රැඳී සිටින්න.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" + speedUI(S, [1, 5, 20]) + (S.x >= 1 ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxNext">ප්‍රතික්‍රියාව නතර විය</button></div>' : ""));
      else if (S.step === 4) h = ui.step(4, TOTAL, "මට්ටම් සමාන කර පරිමාව කියවීම", "නළය ඉහළ පහළ කරමින් නළය තුළ හා බීකරයේ ජල මට්ටම් සමාන කරන්න. එවිට නළය තුළ පීඩනය වායුගෝලීය පීඩනයට සමාන වේ. ඉන් පසු වායු පරිමාව කියවන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" + '<div class="px-slider"><label><span>පහළට</span><span>යුඩියෝමීටරය</span><span>ඉහළට</span></label><input type="range" id="pxDh" min="1" max="12.5" step=".02" value="' + S.M + '"></div>' +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">පරිමාව, උෂ්ණත්වය හා පීඩනය සටහන් කරන්න</button></div>');
      else h = ui.step(5, TOTAL, "නැවත කිරීම", "පරීක්ෂණය තුන් වරක් කර සාමාන්‍යය ගන්න.", '<div class="px-readout">' + roomRow(d) + '</div><div class="px-row"><button type="button" class="px-btn pri wide" id="pxNew"' + (ctx.results.all().length >= 3 ? "" : "") + ">නව අත්හදා බැලීමක්</button></div>");
      ctx.pane.innerHTML = h + (S.mg ? '<p class="px-tip">Mg ස්කන්ධය = ' + S.mg.toFixed(3) + " g</p>" : "") + results(); wire();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      wireSpeed(pane, S);
      on(pane, "#pxW", async () => {
        S.busy = true; render();
        const strip = new T.Mesh(new T.BoxGeometry(.18, .1, 1.6), new T.MeshStandardMaterial({ color: 0xd9dde2, metalness: .8, roughness: .3 })); strip.position.set(26, bal.top + .1, 6); B.scene.add(strip);
        S.mg = Math.round(rnd(.034, .046) * 1000) / 1000; bal.show(S.mg.toFixed(3) + " g");
        await st.tween(1200, () => {}); B.kit.dispose(strip); bal.show("0.000 g");
        S.busy = false; S.step = 2; render();
      });
      on(pane, "#pxSet", async () => {
        S.busy = true; render();
        // upright on the bench with the open end up: acid at the bottom (the closed end), water on top
        eud.rotation.z = Math.PI; eud.position.set(-14, EH + .3, 6); acid.visible = true; acid.scale.y = 3; acid.position.y = EH - 1.8; wIn.scale.y = .01;
        await st.tween(900, k => { wIn.scale.y = (EH - .3) * k; wIn.position.y = (EH - .3) * k / 2; });
        await st.tween(1300, k => { eud.rotation.z = Math.PI * (1 - k); eud.position.set(-14 + 14 * k, (EH + .3) * (1 - k) + S.M * k + Math.sin(k * Math.PI) * 14, 6 - 6 * k); });
        acid.visible = false; S.M = 11; S.x = 0; S.run = true; S.waitT = 0; S.step = 3; st.fly(VIEWS.scale); vis(); render();
      });
      on(pane, "#pxNext", () => { S.step = 4; render(); });
      const dh = pane.querySelector("#pxDh"); if (dh) dh.oninput = () => { S.M = +dh.value; vis(); const r = pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); };
      on(pane, "#pxRec", () => {
        if (Math.abs(S.dh) >= .2) { ctx.hint("නළය තුළ හා බීකරයේ ජල මට්ටම් සමාන නැත. පරිමාව කියවීමට පෙර මට්ටම් සමාන කරන්න.", 3000); return; }
        ctx.results.add({ m: S.mg, v: reading(), t: d.t, p: d.p, ts: Date.now() }); S.step = 5; render();
      });
      on(pane, "#pxNew", () => { Object.assign(S, { step: 1, mg: 0, x: 0, run: false, M: 9, dh: -5 }); eud.rotation.z = Math.PI; eud.position.set(-14, EH + .3, 6); wIn.scale.y = .01; mg.scale.y = 1; mg.visible = true; st.fly(VIEWS.all); render(); });
    }
    eud.rotation.z = Math.PI; eud.position.set(-14, EH + .3, 6); wIn.scale.y = .01; render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     Cup calorimeter shared by 7 and 8
     ============================================================ */
  function Cup(B, L, x, z) {
    const T = B.T, st = B.st;
    const outer = L.vessel(x, 0, z, 5.4, 9.5, 0xbfe3ff, .0); outer.set(0);
    const cup = L.vessel(x, .4, z, 4.2, 10.5, 0xbcdcf7, .5, new T.MeshStandardMaterial({ color: 0xf4f4f0, transparent: true, opacity: .55, roughness: .6, side: T.DoubleSide, depthWrite: false }));
    const th = L.thermometer(18, 100); th.g.position.set(x + 1.6, 1.2, z + .6);
    const rod = new T.Mesh(new T.CylinderGeometry(.15, .15, 16, 8), B.glassMat(.7)); rod.renderOrder = 8; B.scene.add(rod);
    st.label("ප්ලාස්ටික් කෝප්පය", new T.Vector3(x - 8, 6, z + 4), "tag");
    const c = { cup, th, T: 28, V: 0, q: 0, rate: 0, stir: 0, room: 28, log: [], t: 0, logging: false, max: null,
      reset(room) { c.T = room; c.room = room; c.V = 0; c.q = 0; c.log = []; c.t = 0; c.logging = false; c.max = null; cup.set(0); th.set(room); },
      add(V, Tin) { c.T = c.V ? (c.T * c.V + Tin * V) / (c.V + V) : Tin; c.V += V; cup.set(Math.min(9.6, c.V / 260 * 9.6)); },
      release(J, tau) { c.q += J; c.rate = J / tau; },
      reading: () => Math.round(c.T * 5) / 5 };
    st.tick(dt => {
      const s = dt / 1000 * (c.speed || 1);
      if (c.q > 0) { const dq = Math.min(c.q, c.rate * s); c.q -= dq; if (c.V) c.T += dq / (c.V * 4.2 + 25); }
      if (c.V) c.T -= (c.T - c.room) * .0009 * s;
      if (c.logging) { c.t += s; while (c.log.length * 30 <= c.t) c.log.push(c.reading()); c.max = Math.max(...c.log); }
      if (c.stir > 0) c.stir -= dt / 1000;
      rod.position.set(x - 1.2 + (c.stir > 0 ? Math.sin(performance.now() / 90) * 1.2 : 0), 9.5, z - .4); th.set(c.T); st.invalidate();
      if (c.onTick) c.onTick();
      return true;
    });
    return c;
  }
  const logUI = c => '<div class="px-log">' + c.log.map((v, i) => "<span>" + (i * 30) + " s: " + v.toFixed(1) + "</span>").join("") + "</div>";

  /* ============================================================
     7 Enthalpy of neutralisation
     ============================================================ */
  PX.register({ id: "neut7", guide: guide7, build: build7 });
  const PAIRS = [
    { id: "a", acid: "HCl", base: "NaOH", eq: "NaOH(aq) + HCl(aq) → NaCl(aq) + H₂O(l)", dH: 57.1, ca: 0xeaf6ff, cb: 0xf4f7ff },
    { id: "b", acid: "HNO₃", base: "KOH", eq: "KOH(aq) + HNO₃(aq) → KNO₃(aq) + H₂O(l)", dH: 57.3, ca: 0xeaf6ff, cb: 0xf4f7ff },
    { id: "c", acid: "CH₃COOH", base: "NaOH", eq: "NaOH(aq) + CH₃COOH(aq) → CH₃COONa(aq) + H₂O(l)", dH: 55.6, ca: 0xf3f8ee, cb: 0xf4f7ff },
    { id: "d", acid: "HCl", base: "NH₄OH", eq: "HCl(aq) + NH₄OH(aq) → NH₄Cl(aq) + H₂O(l)", dH: 52.0, ca: 0xeaf6ff, cb: 0xf2f6fb }
  ];
  function build7(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui, L = LabKit(B);
    let d = PX.store.get("px-neut7", null);
    if (!d) { d = { t: 27 + rnd(0, 2) }; PX.store.set("px-neut7", d); }
    const cup = Cup(B, L, 0, 0);
    const cA = B.cylinder(16, -4, 0xeaf6ff, "අම්ලය 50 cm³", 20.4), bB = B.beaker(-16, 2, 3.4, 8, "භස්මය 50 cm³");
    bB.g.userData.lip = new T.Vector3(-3.5, 8.2, 0); bB.g.userData.tilt = [.25, 1.3, 1.75]; bB.g.userData.label = bB.label;
    const thB = L.thermometer(14, 100); thB.g.position.set(-14.6, .4, 2.6);
    const VIEWS = { all: { theta: .1, phi: 1.12, dist: st.camera.aspect < .9 ? 74 : 58, target: new T.Vector3(0, 9, 0) }, cup: { theta: .1, phi: 1.2, dist: 30, target: new T.Vector3(0, 10, 0) } };
    camSet(st, VIEWS, "all");
    ctx.views([["all", "සියල්ල"], ["cup", "කෝප්පය"]], "all", k => st.fly(VIEWS[k]));
    const S = { sel: 0, step: 1, tA: null, tB: null, busy: false, speed: 5 };
    cup.speed = 5; cup.reset(d.t);
    const P = () => PAIRS[S.sel];
    cup.onTick = () => { cup.speed = S.speed; const r = ctx.pane.querySelector("#pxRd"); if (r && S.step === 3) { r.innerHTML = readout(); const lg = ctx.pane.querySelector("#pxLg"); if (lg) lg.innerHTML = logUI(cup); } };
    const readout = () => '<div><small>උෂ්ණත්වමානය</small><b>' + cup.reading().toFixed(1) + ' °C</b></div><div><small>මිශ්‍ර කළ පසු කාලය</small><b>' + clock(cup.t) + "</b></div>";
    function results() {
      const rows = ctx.results.all(); if (!rows.length) return "";
      return '<div class="px-tbl"><h4>ප්‍රතිඵල<button type="button" id="pxClear">මකන්න</button></h4><div class="px-tw"><table><thead><tr><th>ප්‍රතික්‍රියාව</th><th>ආරම්භක උෂ්ණත්වය* / °C</th><th>අවසාන උෂ්ණත්වය / °C</th><th>Δt / °C</th><th>Q / J</th><th>ΔH<sub>neu</sub> / kJ mol⁻¹</th></tr></thead><tbody>' +
        rows.map(r => { const p = PAIRS.find(x => x.id === r.p), t0 = (r.tA + r.tB) / 2, dt = r.tf - t0, Q = 100 * 4.2 * dt; return "<tr><td>" + p.base + " + " + p.acid + "</td><td>" + r.tA.toFixed(1) + ", " + r.tB.toFixed(1) + " → " + t0.toFixed(1) + "</td><td>" + r.tf.toFixed(1) + "</td><td>" + dt.toFixed(1) + "</td><td>" + Q.toFixed(0) + '</td><td><b class="px-good">' + (-Q / 1000 / .1).toFixed(1) + "</b></td></tr>"; }).join("") +
        '</tbody></table></div><p class="px-tip">* ආරම්භක උෂ්ණත්ව දෙක වෙනස් නම් සාමාන්‍යය ගනු ලැබේ. Q = (100 cm³ × 1.000 g cm⁻³) × 4.2 J g⁻¹ K⁻¹ × Δt; ප්‍රතික්‍රියක මවුල = 0.050 dm³ × 2.00 mol dm⁻³ = 0.100 mol; ΔH = −Q / 0.100 mol.</p></div>';
    }
    function render() {
      let h;
      const chips = '<div class="px-chips">' + PAIRS.map((p, i) => '<button type="button" class="px-chip" data-p="' + i + '" aria-pressed="' + (i === S.sel) + '"' + (S.step > 1 ? " disabled" : "") + ">" + p.base + " + " + p.acid + (ctx.results.all().some(r => r.p === p.id) ? " ✓" : "") + "</button>").join("") + "</div>";
      if (S.step === 1) h = ui.step(1, 4, "අම්ලය කෝප්පයට", "250 cm³ බීකරයක් තුළ ප්ලාස්ටික් කෝප්පයක් තබා ඇත. අම්ල-භස්ම යුගලයක් තෝරා, 2.00 mol dm⁻³ අම්ලය 50.0 cm³ කෝප්පයට එක් කර එහි උෂ්ණත්වය මනින්න.",
        chips + '<p class="px-tip">' + P().eq + '</p><div class="px-row"><button type="button" class="px-btn pri wide" id="pxA"' + (S.busy ? " disabled" : "") + ">" + P().acid + " 50.0 cm³ කෝප්පයට දමන්න</button></div>");
      else if (S.step === 2) h = ui.step(2, 4, "භස්මයේ උෂ්ණත්වය", "2.00 mol dm⁻³ " + P().base + " 50.0 cm³ බීකරයකට මැන ගෙන එහි උෂ්ණත්වය මනින්න.",
        '<div class="px-readout"><div><small>අම්ලයේ උෂ්ණත්වය</small><b>' + S.tA.toFixed(1) + ' °C</b></div><div><small>භස්මයේ උෂ්ණත්වය</small><b>' + S.tB.toFixed(1) + " °C</b></div></div>" +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxB"' + (S.busy ? " disabled" : "") + ">භස්මය වහාම කෝප්පයට එක් කරන්න</button></div>");
      else if (S.step === 3) h = ui.step(3, 4, "සෑම තත්පර 30 කට වරක් උෂ්ණත්වය", "භස්ම ද්‍රාවණය අම්ලය සහිත කෝප්පයට වහාම එක් කර කලතන්න. උපරිම අගයට ළඟා වන තෙක් සෑම තත්පර 30 කට වරක් උෂ්ණත්වය සටහන් කරන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" + speedUI(S) + '<div id="pxLg">' + logUI(cup) + "</div>" +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxStir">කලතන්න</button><button type="button" class="px-btn pri wide" id="pxMax">උපරිම උෂ්ණත්වය සටහන් කරන්න</button></div>');
      else h = ui.step(4, 4, "ඊළඟ යුගලය", "කෝප්පය, උෂ්ණත්වමානය හා වීදුරු කූර සෝදා අනෙක් අම්ල-භස්ම යුගල සඳහා නැවත කරන්න.", '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxNext">සෝදා ඊළඟ යුගලය</button></div>');
      ctx.pane.innerHTML = h + results(); wire();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      wireSpeed(pane, S);
      pane.querySelectorAll("[data-p]").forEach(b => b.onclick = () => { S.sel = +b.dataset.p; render(); });
      on(pane, "#pxA", async () => {
        S.busy = true; render(); cup.reset(d.t);
        const into = { mouth: () => new T.Vector3(0, 11, 0), vol: 0, r: 4.1, set(v) { into.vol = v; } };
        await B.pour(cA, into, 50, P().ca, k => cup.cup.set(k * 50 / 260 * 9.6), true);
        cup.add(50, d.t + rnd(-.3, .3)); S.tA = cup.reading(); S.tB = Math.round((d.t + rnd(-.4, .4)) * 5) / 5; thB.set(S.tB); bB.set(110); bB.color(P().cb, .45);
        S.busy = false; S.step = 2; render();
      });
      on(pane, "#pxB", async () => {
        S.busy = true; render(); st.fly(VIEWS.cup);
        const into = { mouth: () => new T.Vector3(0, 11, 0), vol: 0, r: 4.1, set(v) { into.vol = v; } };
        await B.pour(bB.g, into, 0, P().cb, k => { bB.set(110 * (1 - k)); cup.cup.set((50 + 50 * k) / 260 * 9.6); }, true);
        bB.set(0); cup.add(50, S.tB); cup.release(P().dH * 100 * (1 - rnd(0, .02)), 6); cup.stir = 3;
        cup.logging = true; cup.t = 0; cup.log = [];
        S.busy = false; S.step = 3; render();
      });
      on(pane, "#pxStir", () => { cup.stir = 3; });
      on(pane, "#pxMax", () => {
        if (cup.log.length < 3 || cup.q > 50 || cup.log[cup.log.length - 1] >= cup.max && cup.log.length < 4) { ctx.hint("උෂ්ණත්වය තවම ඉහළ යයි. උපරිම අගය පසු කර එය අඩු වීමට පටන් ගන්නා තෙක් පාඨාංක ගන්න.", 3000); return; }
        ctx.results.add({ p: P().id, tA: S.tA, tB: S.tB, tf: cup.max, ts: Date.now() }); cup.logging = false; S.step = 4; render();
      });
      on(pane, "#pxNext", () => { cup.reset(d.t); const i = PAIRS.findIndex(p => !ctx.results.all().some(r => r.p === p.id)); S.sel = i < 0 ? 0 : i; S.step = 1; st.fly(VIEWS.all); render(); });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     8 Hess's law
     ============================================================ */
  PX.register({ id: "hess8", guide: guide8, build: build8 });
  const STEPS8 = ["A", "B", "C", "D"];
  function build8(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui, L = LabKit(B);
    let d = PX.store.get("px-hess8", null);
    if (!d) { d = { t: 27 + rnd(0, 2) }; PX.store.set("px-hess8", d); }
    const cup = Cup(B, L, 0, 0); cup.speed = 5; cup.reset(d.t);
    const cyl = B.cylinder(16, -4, 0xeaf6ff, "100 cm³ මිනුම් සිලින්ඩර", 20.4);
    const bal = L.balance(-22, 4, "තුලාව");
    const pellets = new T.Group(); B.scene.add(pellets);
    const pm = new T.MeshStandardMaterial({ color: 0xf7f7f2, roughness: .5 });
    for (let i = 0; i < 14; i++) { const p = new T.Mesh(new T.SphereGeometry(.42, 10, 8), pm); p.scale.y = .45; p.position.set((i % 5) * .9 - 1.8, Math.floor(i / 5) * .35, ((i * 7) % 3) * .8 - .8); pellets.add(p); }
    pellets.visible = false;
    const VIEWS = { all: { theta: .1, phi: 1.12, dist: st.camera.aspect < .9 ? 78 : 62, target: new T.Vector3(-2, 9, 0) }, cup: { theta: .1, phi: 1.2, dist: 30, target: new T.Vector3(0, 10, 0) } };
    camSet(st, VIEWS, "all");
    ctx.views([["all", "සියල්ල"], ["cup", "කෝප්පය"]], "all", k => st.fly(VIEWS[k]));
    const S = { cur: "A", phase: 0, busy: false, speed: 5, rec: PX.store.get("px-hess8-rec", {}) };
    const save = () => PX.store.set("px-hess8-rec", S.rec);
    cup.onTick = () => { cup.speed = S.speed; const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); const lg = ctx.pane.querySelector("#pxLg"); if (lg) lg.innerHTML = logUI(cup); };
    const readout = () => '<div><small>උෂ්ණත්වමානය</small><b>' + cup.reading().toFixed(1) + " °C</b></div>" + (cup.logging ? '<div><small>කාලය</small><b>' + clock(cup.t) + "</b></div>" : "");
    const into = { mouth: () => new T.Vector3(0, 11, 0), vol: 0, r: 4.1, set(v) { into.vol = v; } };
    async function pourIn(V, col, temp) { await B.pour(cyl, into, Math.min(50, V * .4), col, k => cup.cup.set((cup.V + V * k) / 260 * 9.6), true); cup.add(V, temp); }
    async function addNaOH() {
      pellets.visible = true; pellets.position.set(-22, bal.top + .2, 4); bal.show("10.00 g"); await st.tween(700, () => {});
      await st.tween(900, k => { pellets.position.set(-22 + 22 * k, bal.top + .2 + Math.sin(k * Math.PI) * 12 + k * (cup.cup.level + 1 - bal.top), 4 - 4 * k); });
      pellets.visible = false; bal.show("0.00 g");
    }
    const DH = { A: 44.5, B: 57.1, C: .35, D: 101.6 };
    function results() {
      const r = S.rec, row = (k, V, dT) => { const Q = V * 4.2 * dT; return { Q, H: -Q / 1000 / .25, Hg: -Q / 1000 / 10 }; };
      const lines = [], H = {};
      if (r.A) { const x = row("A", 125, r.A.t2 - r.A.t1); H.A = x.H; lines.push(["A", "NaOH(s) + H₂O → NaOH(aq)", "t₁ = " + r.A.t1.toFixed(1) + ", t₂ = " + r.A.t2.toFixed(1), (r.A.t2 - r.A.t1).toFixed(1), x]); }
      if (r.B) { const t0 = (r.B.t3 + r.B.t4) / 2, x = row("B", 250, r.B.t5 - t0); H.B = x.H; lines.push(["B", "NaOH(aq) + HCl(aq) → NaCl(aq) + H₂O", "t₃ = " + r.B.t3.toFixed(1) + ", t₄ = " + r.B.t4.toFixed(1) + ", t₅ = " + r.B.t5.toFixed(1), (r.B.t5 - t0).toFixed(1), x]); }
      if (r.C) { const t0 = (r.C.t6 + r.C.t7) / 2, x = row("C", 250, r.C.t8 - t0); H.C = x.H; lines.push(["C", "HCl(2 M) + H₂O → HCl(1 M)", "t₆ = " + r.C.t6.toFixed(1) + ", t₇ = " + r.C.t7.toFixed(1) + ", t₈ = " + r.C.t8.toFixed(1), (r.C.t8 - t0).toFixed(1), x]); }
      if (r.D) { const x = row("D", 250, r.D.t10 - r.D.t9); H.D = x.H; lines.push(["D", "NaOH(s) + HCl(1 M) → NaCl(aq) + H₂O", "t₉ = " + r.D.t9.toFixed(1) + ", t₁₀ = " + r.D.t10.toFixed(1), (r.D.t10 - r.D.t9).toFixed(1), x]); }
      if (!lines.length) return "";
      return '<div class="px-tbl"><h4>ප්‍රතිඵල<button type="button" id="pxClear">මකන්න</button></h4><div class="px-tw"><table><thead><tr><th></th><th>ප්‍රතික්‍රියාව</th><th>උෂ්ණත්ව / °C</th><th>Δt / °C</th><th>Q / J</th><th>ΔH / kJ mol⁻¹ NaOH</th></tr></thead><tbody>' +
        lines.map(l => "<tr><td>" + l[0] + "</td><td>" + l[1] + "</td><td>" + l[2] + "</td><td>" + l[3] + "</td><td>" + l[4].Q.toFixed(0) + "</td><td>" + l[4].H.toFixed(1) + "</td></tr>").join("") + "</tbody></table></div>" +
        '<p class="px-tip">Q = V × 1.000 g cm⁻³ × 4.2 J g⁻¹ K⁻¹ × Δt (V = ද්‍රාවණයේ මුළු පරිමාව: A හි 125 cm³, B, C, D හි 250 cm³). NaOH මවුල = 10.00 g / 40 g mol⁻¹ = 0.250 mol.</p>' +
        (H.A != null && H.B != null && H.C != null && H.D != null ? '<p class="px-tip">I මාර්ගය: ΔH₁ + ΔH₂ = ' + (H.A + H.B).toFixed(1) + " kJ mol⁻¹ · II මාර්ගය: ΔH₃ + ΔH₄ = " + (H.C + H.D).toFixed(1) + ' kJ mol⁻¹ ⇒ <b class="px-good">පරීක්ෂණාත්මක දෝෂ සීමාව තුළ මාර්ග දෙකේම එන්තැල්පි වෙනස සමාන වේ (හෙස් නියමය).</b> (උණුසුම් ද්‍රාවණයකින් තාපය වැඩිපුර හානි වන නිසා B හි අගය මඳක් අඩු විය හැකි ය.) ΔH₃ ඉතා කුඩා බව ද සලකන්න.</p>' : "") + "</div>";
    }
    function render() {
      let h; const k = S.cur, ph = S.phase;
      const done = STEPS8.filter(x => S.rec[x]).length;
      const run = '<div class="px-readout" id="pxRd">' + readout() + "</div>";
      const logging = speedUI(S) + '<div id="pxLg">' + logUI(cup) + '</div><div class="px-row"><button type="button" class="px-btn wide" id="pxStir">කලතන්න</button><button type="button" class="px-btn pri wide" id="pxMax">උපරිම උෂ්ණත්වය සටහන් කරන්න</button></div>';
      if (k === "A") h = ui.step(1, 4, "ප්‍රතික්‍රියාව A: NaOH(s) {10 g} + H₂O(l) {125 cm³}", ph === 0 ? "500 cm³ බීකරයක් තුළ ප්ලාස්ටික් කෝප්පයක් තබන්න. කෝප්පයට ආසුත ජලය 125.0 cm³ එක් කර උෂ්ණත්වය නියත වන තෙක් මැන (t₁) සටහන් කරන්න." : "ඝන NaOH 10.00 g නිවැරදිව කිරා වහාම ජලයට එක් කර වීදුරු කූරෙන් කලතන්න. උපරිම අගයට ළඟා වන තෙක් සෑම තත්පර 30 කට වරක් උෂ්ණත්වය සටහන් කරන්න (t₂).",
        run + (ph === 0 ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxGo"' + (S.busy ? " disabled" : "") + ">ජලය 125.0 cm³ දමා t₁ මනින්න</button></div>" : ph === 1 ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxGo"' + (S.busy ? " disabled" : "") + ">NaOH 10.00 g කිරා එක් කරන්න</button></div>" : logging));
      else if (k === "B") h = ui.step(2, 4, "ප්‍රතික්‍රියාව B: NaOH(aq) + HCl(aq) {2 M, 125 cm³}", ph === 0 ? "A හි සෑදූ NaOH ද්‍රාවණයේ උෂ්ණත්වය (t₃) සටහන් කරන්න (අවශ්‍ය නම් කාමර උෂ්ණත්වයට සිසිල් වීමට ඉඩ හරින්න). 2.00 mol dm⁻³ HCl 125.0 cm³ බීකරයකට මැන එහි උෂ්ණත්වය (t₄) සටහන් කරන්න." : "HCl ද්‍රාවණය කෝප්පයේ ඇති NaOH ද්‍රාවණයට එක් කර හොඳින් කලතා, උපරිම අගයට ළඟා වන තෙක් සෑම තත්පර 30 කට වරක් උෂ්ණත්වය සටහන් කරන්න (t₅).",
        run + (ph === 0 ? speedUI(S, [5, 20, 60]) + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxGo"' + (S.busy ? " disabled" : "") + ">t₃ හා t₄ සටහන් කර HCl එක් කරන්න</button></div>" : logging));
      else if (k === "C") h = ui.step(3, 4, "ප්‍රතික්‍රියාව C: HCl(aq) {2 M, 125 cm³} + H₂O(l) {125 cm³}", "කෝප්පය, උෂ්ණත්වමානය හා වීදුරු කූර ආසුත ජලයෙන් හොඳින් සෝදන්න. ආසුත ජලය 125.0 cm³ සහිත කෝප්පයට (t₆) 2.00 mol dm⁻³ HCl 125.0 cm³ (t₇) එක් කර උෂ්ණත්වය (t₈) සටහන් කරන්න.",
        run + (ph === 0 ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxGo"' + (S.busy ? " disabled" : "") + ">සෝදා, ජලය හා HCl එක් කරන්න</button></div>" : logging));
      else if (k === "D") h = ui.step(4, 4, "ප්‍රතික්‍රියාව D: NaOH(s) {10 g} + HCl(aq) {1 M, 250 cm³}", "C හි සෑදූ 1 M HCl සහිත කෝප්පයේ උෂ්ණත්වය (t₉) සටහන් කරන්න. ඝන NaOH 10.00 g නිවැරදිව කිරා වහාම එයට එක් කර කලතන්න. උපරිම අගයට ළඟා වන තෙක් සෑම තත්පර 30 කට වරක් උෂ්ණත්වය සටහන් කරන්න (t₁₀).",
        run + (ph === 0 ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxGo"' + (S.busy ? " disabled" : "") + ">t₉ සටහන් කර NaOH 10.00 g එක් කරන්න</button></div>" : logging));
      else h = ui.step(4, 4, "හෙස් නියමය", "මාර්ග දෙකේ එන්තැල්පි වෙනස්වීම් සසඳන්න.", '<div class="px-row"><button type="button" class="px-btn wide" id="pxAgain">නැවත කරන්න</button></div>');
      ctx.pane.innerHTML = h + results(); wire();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { S.rec = {}; save(); ctx.results.clear(); S.cur = "A"; S.phase = 0; cup.reset(d.t); render(); } });
      wireSpeed(pane, S);
      on(pane, "#pxStir", () => { cup.stir = 3; });
      const startLog = () => { cup.logging = true; cup.t = 0; cup.log = []; cup.stir = 3; };
      on(pane, "#pxGo", async () => {
        S.busy = true; render(); st.fly(VIEWS.cup);
        if (S.cur === "A" && S.phase === 0) { cup.reset(d.t); await pourIn(125, 0xeaf6ff, d.t); S.tmp = { t1: cup.reading() }; S.phase = 1; }
        else if (S.cur === "A") { await addNaOH(); cup.release(DH.A * 250 * (1 - rnd(0, .02)), 45); startLog(); S.phase = 2; }
        else if (S.cur === "B") { const t4 = Math.round((d.t + rnd(-.3, .3)) * 5) / 5; S.tmp = { t3: cup.reading(), t4 }; await pourIn(125, 0xeaf6ff, t4); cup.release(DH.B * 250 * (1 - rnd(0, .02)), 6); startLog(); S.phase = 1; }
        else if (S.cur === "C") { cup.reset(d.t); await pourIn(125, 0xeaf6ff, d.t); const t6 = cup.reading(), t7 = Math.round((d.t + rnd(-.3, .3)) * 5) / 5; S.tmp = { t6, t7 }; await pourIn(125, 0xeaf6ff, t7); cup.release(DH.C * 250, 4); startLog(); S.phase = 1; }
        else if (S.cur === "D") { S.tmp = { t9: cup.reading() }; await addNaOH(); cup.release(DH.D * 250 * (1 - rnd(0, .02)), 45); startLog(); S.phase = 1; }
        S.busy = false; render();
      });
      on(pane, "#pxMax", () => {
        const falling = cup.log.length >= 3 && cup.log[cup.log.length - 1] < cup.max;
        const settled = cup.q < 5 && cup.log.length >= 4;
        if (!(falling || (S.cur === "C" && settled))) { ctx.hint("උෂ්ණත්වය තවම ඉහළ යයි. උපරිම අගය පසු කර එය අඩු වීමට පටන් ගන්නා තෙක් පාඨාංක ගන්න.", 3000); return; }
        const m = cup.max;
        if (S.cur === "A") { S.rec.A = { t1: S.tmp.t1, t2: m }; S.cur = "B"; }
        else if (S.cur === "B") { S.rec.B = { t3: S.tmp.t3, t4: S.tmp.t4, t5: m }; S.cur = "C"; }
        else if (S.cur === "C") { S.rec.C = { t6: S.tmp.t6, t7: S.tmp.t7, t8: m }; S.cur = "D"; }
        else { S.rec.D = { t9: S.tmp.t9, t10: m }; S.cur = "done"; ctx.results.add(Object.assign({ ts: Date.now() }, S.rec)); }
        cup.logging = false; S.phase = 0; save(); render();
      });
      on(pane, "#pxAgain", () => { S.rec = {}; save(); S.cur = "A"; S.phase = 0; cup.reset(d.t); st.fly(VIEWS.all); render(); });
    }
    if (S.rec.D) S.cur = "done"; else if (Object.keys(S.rec).length) { S.rec = {}; save(); }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     Guides (NIE A/L Chemistry Practical Handbook, Experiments 5–8), in Sinhala
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) රසායන විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  const VPT = "<table><tr><th>උෂ්ණත්වය / °C</th><td>20</td><td>21</td><td>22</td><td>23</td><td>24</td><td>25</td><td>26</td><td>27</td><td>28</td><td>29</td><td>30</td></tr><tr><th>ජලයේ වාෂ්ප පීඩනය / torr</th><td>17.5</td><td>18.7</td><td>19.8</td><td>21.1</td><td>22.4</td><td>23.8</td><td>25.2</td><td>26.7</td><td>28.3</td><td>30.0</td><td>31.8</td></tr></table>";
  function guide5() {
    return SRC + "5</div><h3>වායුවක මවුලික පරිමාව පරීක්ෂණාත්මකව නිර්ණය කිරීම</h3>" +
      "<h4>අරමුණු</h4><p>1. විද්‍යාගාරයේ දී වායු පරිමා එකතු කර මැනීමට අවශ්‍ය කුසලතා වර්ධනය කිරීම.<br>2. විද්‍යාගාර තත්ත්ව යටතේ ඔක්සිජන් වායුව මවුලයක පරිමාව ගණනය කිරීම.</p>" +
      "<h4>හැඳින්වීම</h4><p>වායුවක සම්මත මවුලික පරිමාව යනු 0 °C හා 1 atm පීඩනයේ දී (සම්මත උෂ්ණත්වය හා පීඩනය, STP) වායු මවුලයක පරිමාව යි. වායුවක මවුලික පරිමාව උෂ්ණත්වය හා පීඩනය සමඟ වෙනස් වේ. මෙම පරීක්ෂණයේ දී ඔක්සිජන් වායුවේ මවුලික පරිමාව නිර්ණය කෙරේ. පරීක්ෂණය සඳහා ඔක්සිජන් පහත ප්‍රතික්‍රියාවෙන් ලබා ගත හැකි ය.</p>" +
      '<div class="eq">2KMnO₄(s) → K₂MnO₄(s) + MnO₂(s) + O₂(g)</div><p>මෙම ප්‍රතික්‍රියාවේ එකම වායුමය ඵලය ඔක්සිජන් ය. එබැවින් ප්‍රතික්‍රියාවේ දී සිදු වන ස්කන්ධ හානියෙන් ඔක්සිජන් ස්කන්ධය ද, ජල විස්ථාපන ක්‍රමයෙන් ඔක්සිජන් පරිමාව ද සෙවිය හැකි ය. වියළි ඔක්සිජන්හි පීඩනය (P<sub>O₂</sub>) ඩෝල්ටන්ගේ ආංශික පීඩන නියමයෙන් ගණනය කෙරේ:</p>' +
      '<div class="eq">P<sub>total</sub> = P<sub>O₂</sub> + P<sub>H₂O</sub> &nbsp;හෝ&nbsp; P<sub>O₂</sub> = P<sub>total</sub> − P<sub>H₂O</sub></div><p>මෙහි P<sub>total</sub> වායුගෝලීය පීඩනය ද, P<sub>H₂O</sub> පහත වගුවේ දී ඇති ජලයේ වාෂ්ප පීඩනය ද වේ.</p>' + VPT +
      '<p>ඉන් පසු සංයුක්ත වායු සමීකරණයෙන් STP හි ඔක්සිජන් පරිමාව සෙවිය හැකි ය: P₁V₁/T₁ = P₂V₂/T₂ (P₁, V₁, T₁ STP තත්ත්ව ද, P₂ (P<sub>O₂</sub>), V₂ (මනින ලද ඔක්සිජන් පරිමාව) හා T₂ (කාමර උෂ්ණත්වය) විද්‍යාගාර තත්ත්ව ද වේ). STP හි V₁ ගණනය කළ පසු, නිපදවූ ඔක්සිජන් මවුල ගණන ඇසුරින් මවුලික පරිමාව ගණනය කළ හැකි ය.</p><div class="eq">ඔක්සිජන්හි මවුලික පරිමාව = STP හි ඔක්සිජන් පරිමාව (L) / ඔක්සිජන් මවුල ගණන (mol)</div>' +
      "<h4>උපකරණ හා රසායන ද්‍රව්‍ය</h4><p>මිනුම් සිලින්ඩරයක් (1 L), 1 L බීකරයක්, කිරලක් සහිත තාපාංක නළයක්, නිර්ගම නළයක්, කිරලක් සහිත වීදුරු බෝතලයක්, රබර් නළ, තාපාංක නළ කලම්ප, ආධාරක, බන්සන් දාහකයක්, උෂ්ණත්වමානයක්, බැරෝමීටරයක්, ඉහළ තැටි තුලාවක්, කපු පුළුන් සහ පොටෑසියම් පර්මැංගනේට් (KMnO₄).</p>" +
      "<h4>පූර්වෝපාය</h4><p>ඇස් ආවරණ පළඳින්න. වියළි KMnO₄ භාවිත කිරීමට වග බලා ගන්න.</p>" +
      "<h4>ක්‍රමය</h4><p>• වියළි KMnO₄ 5 g පමණ කිරා වියළි තාපාංක නළයට දමන්න.<br>• තාපාංක නළයේ ඉහළට ආසන්නව කපු පුළුන් ප්ලගයක් ඇතුළු කරන්න.<br>• තාපාංක නළය, KMnO₄ හා කපු පුළුනේ මුළු ස්කන්ධය (m₁) මනින්න.<br>• රූපයේ පරිදි උපකරණ සකසා තාපාංක නළය සෙමින් රත් කරන්න.<br>• ඔක්සිජන් වායුව නිසා විස්ථාපනය වන ජල ප්‍රමාණය 350 – 400 cm³ පමණ වන තෙක් රත් කිරීම කරගෙන යන්න. ඉන් පසු තාපාංක නළය කාමර උෂ්ණත්වයට සිසිල් වීමට ඉඩ හරින්න.<br>• තාපාංක නළයේ හා එහි අන්තර්ගතයේ මුළු ස්කන්ධය නැවත මනින්න (m₂).<br>• බහාලුම් දෙකේ ජල මට්ටම් සමාන වූ විට B පැත්තේ රබර් නළය ඉවත් කරන්න. B නළයේ ඉතිරි ජලය බීකරයට යැවීමට වග බලා ගන්න.<br>• විස්ථාපිත ජල පරිමාව මිනුම් සිලින්ඩරයෙන් මනින්න.<br>• කාමරයේ උෂ්ණත්වය හා පීඩනය සටහන් කරන්න.</p>" +
      "<h4>ප්‍රතිඵල</h4><table><tr><th>රත් කිරීමට පෙර තාපාංක නළයේ හා අන්තර්ගතයේ ස්කන්ධය (m₁) / g</th><td></td></tr><tr><th>රත් කිරීමෙන් පසු ස්කන්ධය (m₂) / g</th><td></td></tr><tr><th>විස්ථාපිත ජල පරිමාව (ඔක්සිජන් පරිමාව) / ml</th><td></td></tr><tr><th>උෂ්ණත්වය / °C</th><td></td></tr><tr><th>පීඩනය / mmHg</th><td></td></tr></table>" +
      "<h4>ගණනය</h4><p>(a) මුළු පීඩනයෙන් ජලයේ වාෂ්ප පීඩනය අඩු කර වියළි O₂ හි පීඩනය (P<sub>O₂</sub>) ගණනය කරන්න (II සැකසුම භාවිත කරයි නම්). කාමර උෂ්ණත්වයේ දී ජලයේ වාෂ්ප පීඩනය වගුවෙන් ලබා ගන්න.<br>(b) මෙම පීඩනය mmHg සිට N m⁻² වලට හරවන්න (760.0 mmHg = 1.01 × 10⁵ N m⁻²).<br>(c) සංයුක්ත වායු සමීකරණය භාවිතයෙන් STP හි ඔක්සිජන් පරිමාව ගණනය කරන්න.<br>(d) පරීක්ෂණයේ දී නිපදවූ ඔක්සිජන් මවුල = (m₁ − m₂) / 32 g mol⁻¹<br>(e) ඔක්සිජන්හි මවුලික පරිමාව = STP හි පරිමාව (L) / ඔක්සිජන් මවුල</p>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>1. (a) තාපාංක නළයට කපු පුළුන් ඇතුළු කරන්නේ ඇයි? (b) අන්තර්ගතය කිරීමට පෙර තාපාංක නළය කාමර උෂ්ණත්වයට සිසිල් වීමට ඉඩ දීම වැදගත් වන්නේ ඇයි? (c) B නළය ඉවත් කිරීමට පෙර ජල මට්ටම් සමාන කිරීම වැදගත් වන්නේ ඇයි?<br>2. පොත් අගය සමඟ සසඳා ප්‍රතිශත දෝෂය ගණනය කරන්න.</p>";
  }
  function guide6() {
    return SRC + "6</div><h3>හයිඩ්‍රජන්වල මවුලික පරිමාව භාවිතයෙන් මැග්නීසියම්වල සාපේක්ෂ පරමාණුක ස්කන්ධය පරීක්ෂණාත්මකව නිර්ණය කිරීම</h3>" +
      "<h4>අරමුණ</h4><p>ලෝහවල සාපේක්ෂ පරමාණුක ස්කන්ධය නිර්ණය කිරීමේ කුසලතාව වර්ධනය කිරීම.</p>" +
      "<h4>හැඳින්වීම</h4><p>වායු ඇතුළත් රසායනික ප්‍රතික්‍රියාවල ස්ටොයිකියෝමිතික සම්බන්ධතා සෙවීමට වායු පරිමා මිනුම් පහසු ක්‍රමයකි. ඇතැම් ලෝහ අම්ල සමඟ ප්‍රතික්‍රියා කරන විට හයිඩ්‍රජන් වායුව පිට වේ. මෙම පරීක්ෂණයේ දී මැග්නීසියම් තනුක HCl සමඟ ප්‍රතික්‍රියා කිරීමෙන් නිපදවෙන හයිඩ්‍රජන් ප්‍රමාණය භාවිතයෙන් මැග්නීසියම්හි සාපේක්ෂ පරමාණුක ස්කන්ධය ගණනය කෙරේ.</p>" +
      '<div class="eq">Mg(s) + 2HCl(aq) → MgCl₂(aq) + H₂(g)</div>' +
      "<p>පිට වන හයිඩ්‍රජන් වායුව, ද්‍රවයක් (සාමාන්‍යයෙන් ජලය) විස්ථාපනය කිරීමෙන්, දිගු සිහින් අංශක කළ වීදුරු නළයක (යුඩියෝමීටරයක) හෝ බියුරෙට්ටුවක එකතු කෙරේ. වායුවේ උෂ්ණත්වය, එය ස්පර්ශ වන ජලයේ උෂ්ණත්වයට සමාන ලෙස ගනු ලැබේ. යුඩියෝමීටරය තුළ ජල මට්ටම පිටත ජල මට්ටමට සමාන වන සේ සකස් කෙරේ; එවිට යුඩියෝමීටරය තුළ පීඩනය වායුගෝලීය පීඩනයට සමාන වේ. හයිඩ්‍රජන් ජලය මත එකතු කළ නිසා ද ජලයට සැලකිය යුතු වාෂ්ප පීඩනයක් ඇති නිසා ද, පිරිසිදු (වියළි) හයිඩ්‍රජන්හි පීඩනය ලබා ගැනීමට ජලයේ වාෂ්ප පීඩනය අඩු කළ යුතු ය:</p>" +
      '<div class="eq">P<sub>total</sub> = P<sub>H₂</sub> + P<sub>H₂O</sub> &nbsp;⇒&nbsp; P<sub>H₂</sub> = P<sub>total</sub> − P<sub>H₂O</sub></div>' + VPT +
      '<p>හයිඩ්‍රජන් පරිමාව (V) දන්නා නිසා එකතු වූ හයිඩ්‍රජන් මවුල ගණන (n) පරිපූර්ණ වායු සමීකරණයෙන් ගණනය කළ හැකි ය: n = PV/RT (මෙහි P<sub>H₂</sub> භාවිත කරන්න; R = 8.314 J K⁻¹ mol⁻¹). Mg හා H₂ අතර ස්ටොයිකියෝමිතිය 1 : 1 නිසා ප්‍රතික්‍රියා කළ Mg මවුල ගණන ද එයම වේ.</p><div class="eq">Mg හි මවුලික ස්කන්ධය = Mg පටියේ ස්කන්ධය (g) / Mg මවුල ගණන (mol)</div>' +
      "<h4>උපකරණ හා රසායන ද්‍රව්‍ය</h4><p>යුඩියෝමීටරයක්/බියුරෙට්ටුවක්, 1 L බීකරයක්, බියුරෙට්ටු කලම්ප, ආධාරක, උෂ්ණත්වමානයක්, බැරෝමීටරයක්; මැග්නීසියම් පටි, තඹ කම්බි කැබැල්ලක්, 2 M HCl.</p>" +
      "<h4>පූර්වෝපාය</h4><p>අම්ල හසුරුවන විට අත්වැසුම් පළඳින්න.</p>" +
      "<h4>ක්‍රමය</h4><p>• 10 cm³ අංශක කළ සිලින්ඩරයේ පතුලට 2 mol dm⁻³ HCl 5 cm³ දමන්න.<br>• HCl මත මිශ්‍ර නොවන සේ ප්‍රවේශමෙන් ජලය වත් කර සිලින්ඩරය සම්පූර්ණයෙන්ම ද්‍රවයෙන් පුරවන්න.<br>• සිදුරක් සහිත කිරලක සිහින් කෙළවරට 1.0 cm මැග්නීසියම් පටියක් (≈ 0.05 g) සවි කර මෙම කිරල අංශක කළ සිලින්ඩරයේ මුදුනට සවි කරන්න.<br>• සිලින්ඩරය ඉක්මනින් උඩු යටිකුරු කර එහි කෙළවර ජලයෙන් පිරවූ 1 L බීකරයේ ජලය යට තබන්න.<br>• HCl ලෝහය දක්වා විසරණය වීමෙන් ප්‍රතික්‍රියාව ආරම්භ වන අතර වායුව උඩු යටිකුරු සිලින්ඩරයේ රැඳේ. ප්‍රතික්‍රියාව නතර වූ විට සිලින්ඩරයේ හා බීකරයේ ජල මට්ටම් සමාන කර වායු පරිමාව මනින්න. පරීක්ෂණය තුන් වරක් නැවත කරන්න.</p>" +
      '<p class="warn">සටහන: Mg 0.05 g ක් කාමර තත්ත්ව යටතේ හයිඩ්‍රජන් 50 cm³ පමණ ලබා දෙන නිසා, මෙම පරීක්ෂණාගාරයේ අත්පොතේ රූපයේ දැක්වෙන පරිදි 50 cm³ යුඩියෝමීටරයක් (උඩු යටිකුරු කළ බියුරෙට්ටුවක් ද භාවිත කළ හැකි ය) භාවිත කෙරේ.</p>' +
      "<h4>ප්‍රතිඵල</h4><table><tr><th></th><th>අත්හදා බැලීම 1</th><th>2</th><th>3</th><th>සාමාන්‍යය</th></tr><tr><th>Mg ස්කන්ධය / g</th><td></td><td></td><td></td><td></td></tr><tr><th>H₂ වායු පරිමාව / cm³</th><td></td><td></td><td></td><td></td></tr><tr><th>උෂ්ණත්වය / °C</th><td></td><td></td><td></td><td></td></tr><tr><th>H₂O හි ආංශික පීඩනය / torr</th><td></td><td></td><td></td><td></td></tr></table>" +
      "<h4>ගණනය</h4><p>(a) මුළු පීඩනයෙන් ජලයේ වාෂ්ප පීඩනය අඩු කර වියළි H₂ හි පීඩනය (P<sub>H₂</sub>) ගණනය කරන්න.<br>(b) මෙම පීඩනය mmHg සිට N m⁻² වලට හරවන්න (760.0 mmHg = 1.01 × 10⁵ N m⁻²).<br>(c) පරිපූර්ණ වායු සමීකරණය භාවිතයෙන් ඔබේ පරීක්ෂණයේ දී නිපදවූ H₂ මවුල ගණන (n) ගණනය කරන්න. වායු නියතය (R) හි ඒකකවලට ගැළපෙන නිවැරදි ඒකක භාවිත කරන්න.<br>(d) Mg හා H₂ අතර ස්ටොයිකියෝමිතිය භාවිතයෙන් Mg මවුල ගණන සොයා Mg හි සාපේක්ෂ පරමාණුක ස්කන්ධය (g/mol) ගණනය කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>• දෝෂ ඇති විය හැකි මූලාශ්‍ර සාකච්ඡා කරන්න.<br>• සාහිත්‍ය අගය සමඟ සසඳා ප්‍රතිශත දෝෂය ගණනය කරන්න.</p>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>1. මෙම පරීක්ෂණයට භාවිත කළ හැකි වෙනත් ලෝහ හේතු සහිතව සඳහන් කරන්න.<br>2. තඹ කම්බි කැබැල්ල නිපදවෙන H₂ ප්‍රමාණයට බලපායි ද? හේතු දක්වන්න.<br>3. පිත්තල කැබැල්ලක Cu හා Zn ප්‍රතිශත ගණනය කිරීමට මෙම සැකසුම භාවිත කළ හැකි ද? කෙටියෙන් පැහැදිලි කරන්න.</p>";
  }
  function guide7() {
    return SRC + "7</div><h3>අම්ල - භස්ම උදාසීනීකරණ එන්තැල්පිය පරීක්ෂණාත්මකව නිර්ණය කිරීම</h3><p>(NaOH හා HCl, KOH හා HNO₃, NaOH හා CH₃COOH, NH₄OH හා HCl)</p>" +
      "<h4>අරමුණු</h4><p>1. රසායනික ප්‍රතික්‍රියාවල දී සිදු වන උෂ්ණත්ව වෙනස්වීම් මනින ආකාරය ඉගෙනීම.<br>2. අම්ල-භස්ම ප්‍රතික්‍රියාවල උදාසීනීකරණ එන්තැල්පිය පරීක්ෂණාත්මකව නිර්ණය කිරීම.</p>" +
      "<h4>හැඳින්වීම</h4><p>බොහෝ භෞතික හා රසායනික වෙනස්වීම් සිදු වන්නේ නියත පීඩනයක් යටතේ ය. නියත පීඩනයේ දී තාපය එන්තැල්පි වෙනසට (ΔH) සමාන වේ. විශිෂ්ට තාපය c හා ස්කන්ධය m දන්නා ද්‍රව්‍යයක උෂ්ණත්වය Δt කින් වෙනස් වන විට අවශෝෂණය කළ හෝ මුදා හළ තාපය,</p>" +
      '<div class="eq">Q = mcΔt &nbsp;·&nbsp; ΔH = −Q / ප්‍රතික්‍රියකයේ (සීමාකාරී) මවුල ගණන</div>' +
      "<h4>උපකරණ හා රසායන ද්‍රව්‍ය</h4><p>ප්ලාස්ටික් කෝප්ප (හෝ බීකර) (100/200 cm³), 250/500 cm³ බීකරයක්, උෂ්ණත්වමානයක්, වීදුරු කූරක්; 2.0 mol dm⁻³ NaOH ~250 cm³, 2.0 mol dm⁻³ HCl ~250 cm³, 2.00 mol dm⁻³ HNO₃ ~100 cm³, 2.00 mol dm⁻³ KOH ~100 cm³, 2.00 mol dm⁻³ CH₃COOH ~100 cm³, 2.00 mol dm⁻³ NH₄OH ~100 cm³.</p>" +
      "<h4>ක්‍රමය</h4><p><b>HCl හා NaOH</b><br>• රූපයේ පරිදි 250 cm³ බීකරයක් තුළ ප්ලාස්ටික් කෝප්පයක් තබන්න.<br>• කෝප්පයට 2.00 mol dm⁻³ HCl 50.0 cm³ එක් කර උෂ්ණත්වය මනින්න.<br>• 2.00 mol dm⁻³ NaOH 50.0 cm³ බීකරයකට මාරු කර උෂ්ණත්වය මනින්න.<br>• ඉහත NaOH ද්‍රාවණය HCl සහිත ප්ලාස්ටික් කෝප්පයට වහාම එක් කර උපරිම අගයට ළඟා වන තෙක් සෑම තත්පර 30 කට වරක් උෂ්ණත්වය සටහන් කරන්න.<br>අනෙක් අම්ල-භස්ම යුගල සඳහා ඉහත ක්‍රියාවලිය නැවත කරන්න. සෑම පරීක්ෂණයකටම පෙර ප්ලාස්ටික් කෝප්පය, උෂ්ණත්වමානය හා වීදුරු කූර පිරිසිදු කිරීමට වග බලා ගන්න.</p>" +
      "<h4>පරීක්ෂණාත්මක ප්‍රතිඵල</h4><table><tr><th>ප්‍රතික්‍රියාව</th><th>අම්ලයේ හා භස්මයේ ආරම්භක උෂ්ණත්වය / °C*</th><th>ද්‍රාවණයේ අවසාන උෂ්ණත්වය / °C</th><th>Δt / °C</th></tr><tr><td>NaOH + HCl</td><td></td><td></td><td></td></tr><tr><td>KOH + HNO₃</td><td></td><td></td><td></td></tr><tr><td>NaOH + CH₃COOH</td><td></td><td></td><td></td></tr><tr><td>HCl + NH₄OH</td><td></td><td></td><td></td></tr></table><p>* ද්‍රාවණවල ආරම්භක උෂ්ණත්ව වෙනස් නම් සාමාන්‍යය ගන්න.</p>" +
      "<h4>ගණනය</h4><p>• එක් එක් අවස්ථාවේ ප්‍රතික්‍රියකවල මවුල ප්‍රමාණ ගණනය කරන්න.<br>• එක් එක් ප්‍රතික්‍රියාවේ දී මුදා හළ තාපය ගණනය කරන්න. ජලයේ විශිෂ්ට තාප ධාරිතාව 4.2 J g⁻¹ K⁻¹, ජලයේ ඝනත්වය 1.000 g cm⁻³.</p>" +
      '<div class="eq">Q = (100 cm³ × 1.000 g cm⁻³) × 4.2 J g⁻¹ K⁻¹ × Δt</div><p>ΔH = −Q / ප්‍රතික්‍රියකයේ (සීමාකාරී) මවුල ගණන භාවිතයෙන් එක් එක් ප්‍රතික්‍රියාවේ ΔH<sub>neu</sub> kJ mol⁻¹ වලින් ගණනය කරන්න.</p>' +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>1. මෙම පරීක්ෂණයේ ඇති විය හැකි දෝෂ මූලාශ්‍ර සාකච්ඡා කරන්න.<br>2. Q ඉදිරියේ ඇති සෘණ ලකුණේ අර්ථය කුමක් ද?<br>3. ඔබට 2.00 mol dm⁻³ NH₄OH ද්‍රාවණයක් සපයා ඇතැයි සිතන්න. එම ද්‍රාවණය සමඟ පරීක්ෂණයක් නොකර HCl(aq) + NH₄OH(aq) → NH₄Cl(aq) + H₂O(l) ප්‍රතික්‍රියාවේ එන්තැල්පිය ඇස්තමේන්තු කරන ආකාරය පැහැදිලි කර, පරීක්ෂණයෙන් ලැබුණු අගය සමඟ සසඳන්න.</p>";
  }
  function guide8() {
    return SRC + "8</div><h3>හෙස් නියමය පරීක්ෂණාත්මකව සත්‍යාපනය කිරීම</h3>" +
      "<h4>අරමුණු</h4><p>1. ප්‍රතික්‍රියක A සිට ඵල B දක්වා වෙනස් මාර්ග දෙකකින් සිදු කරන තාපදායක ප්‍රතික්‍රියාවක එන්තැල්පි වෙනස්වීම් නිර්ණය කිරීම.<br>2. ඉහත පද්ධතිය භාවිතයෙන් හෙස් නියමය හඳුනා ගැනීම.</p>" +
      "<h4>හැඳින්වීම</h4><p>හෙස් නියමයට අනුව, “ආරම්භක අවස්ථාවේ සිට අවසාන අවස්ථාවට යාමේ දී ගත් මාර්ගය කුමක් වුව ද ΔH හි අගය සමාන වේ; එනම් එය මාර්ගයෙන් ස්වායත්ත ය.” මෙම පරීක්ෂණයේ දී (පරිවාරකයක් ලෙස සලකන) ප්ලාස්ටික් කෝප්පයක් භාවිතයෙන් ප්‍රතික්‍රියා කිහිපයක දී මුදා හරින තාපය මනිනු ලැබේ. භාවිත කරන මාර්ග දෙක:</p>" +
      '<p><b>I මාර්ගය</b><br>A. NaOH(s) {10 g} + H₂O(l) {125 cm³} → NaOH(aq) : ΔH₁<br>B. NaOH(aq) {2 M, 125 cm³} + HCl(aq) {2 M, 125 cm³} → NaCl(aq) + H₂O(l) : ΔH₂<br><b>II මාර්ගය</b><br>C. HCl(aq) {2 M, 125 cm³} + H₂O(l) {125 cm³} → HCl(aq) {1 M, 250 cm³} : ΔH₃<br>D. NaOH(s) {10 g} + HCl(aq) {1 M, 250 cm³} → NaCl(aq) + H₂O(l) : ΔH₄</p>' +
      '<p>ද්‍රාවණ තනුක නිසා ඒවාට ජලයේ තාප ගුණ ඇතැයි උපකල්පනය කෙරේ (1.00 cm³ ජලය = 1.00 g, c = 4.2 J g⁻¹ K⁻¹). කෝප්පයට තාපය හානි නොවන බව ද උපකල්පනය කෙරේ (Q<sub>calorimeter</sub> = 0). එබැවින් Q<sub>reaction</sub> = −Q<sub>water</sub>.</p><div class="eq">Q = mcΔT &nbsp;·&nbsp; ΔH = −Q / ප්‍රතික්‍රියකයේ (සීමාකාරී) මවුල ගණන</div>' +
      "<h4>උපකරණ හා රසායන ද්‍රව්‍ය</h4><p>250/500 cm³ බීකරයක්, උෂ්ණත්වමානයක්, වීදුරු කූරක්, තුලාවක්, 100 cm³ අංශක කළ සිලින්ඩර දෙකක්, ප්ලාස්ටික් කෝප්පයක් (100/200 cm³); ඝන NaOH කැට ~40 g, 1.00 mol dm⁻³ NaOH ~250 cm³, 2.00 mol dm⁻³ HCl ~500 cm³, ආසුත ජලය.</p>" +
      "<h4>ක්‍රමය</h4><p><b>I මාර්ගය — ප්‍රතික්‍රියාව A</b><br>i. රූපයේ පරිදි 500 cm³ බීකරයක් තුළ ප්ලාස්ටික් කෝප්පයක් තබන්න.<br>ii. කෝප්පයට ආසුත ජලය 125.0 cm³ එක් කර උෂ්ණත්වය නියත අගයකට පැමිණෙන තෙක් මනින්න (t₁).<br>iii. ඝන සෝඩියම් හයිඩ්‍රොක්සයිඩ් 10.00 g නිවැරදිව කිරා වහාම ඉහත කෝප්පයේ ජලයට එක් කර වීදුරු කූරෙන් කලතන්න. උපරිම අගයට ළඟා වන තෙක් සෑම තත්පර 30 කට වරක් උෂ්ණත්වය සටහන් කරන්න (t₂).</p>" +
      "<p><b>ප්‍රතික්‍රියාව B</b><br>i. 2.00 mol dm⁻³ HCl 125.0 cm³ බීකරයකට මැන උෂ්ණත්වය සටහන් කරන්න.<br>ii. A ප්‍රතික්‍රියාවේ සකස් කළ NaOH ද්‍රාවණය 125.0 cm³ සහිත කෝප්පයට ඉහත HCl ද්‍රාවණය එක් කරන්න (t₃ – NaOH, t₄ – HCl).<br>iii. හොඳින් කලතා උපරිම අගයට ළඟා වන තෙක් සෑම තත්පර 30 කට වරක් උෂ්ණත්වය සටහන් කරන්න (t₅).</p>" +
      "<p><b>ප්‍රතික්‍රියාව C</b><br>i. කෝප්පය, උෂ්ණත්වමානය හා වීදුරු කූර ආසුත ජලයෙන් හොඳින් සෝදන්න.<br>ii. 2.00 mol dm⁻³ HCl 125.0 cm³ (t₇) මැන, ආසුත ජලය 125.0 cm³ (t₆) සහිත ප්ලාස්ටික් කෝප්පයට එක් කර උෂ්ණත්වය සටහන් කරන්න (t₈).</p>" +
      "<p><b>II මාර්ගය — ප්‍රතික්‍රියාව D</b><br>i. ඝන සෝඩියම් හයිඩ්‍රොක්සයිඩ් 10.00 g නිවැරදිව කිරා වහාම C හි විස්තර කළ කෝප්පයට එක් කරන්න (t₉).<br>ii. වීදුරු කූරෙන් කලතන්න. උපරිම අගයට ළඟා වන තෙක් සෑම තත්පර 30 කට වරක් උෂ්ණත්වය සටහන් කරන්න (t₁₀).</p>" +
      "<h4>පරීක්ෂණාත්මක ප්‍රතිඵල</h4><table><tr><th>A</th><td>NaOH ස්කන්ධය 10.00 g · t₁ · t₂ · Δt = t₂ − t₁</td></tr><tr><th>B</th><td>t₃ · t₄ · t₅ · Δt = t₅ − (t₃ + t₄)/2</td></tr><tr><th>C</th><td>t₆ · t₇ · t₈ · Δt = t₈ − (t₆ + t₇)/2</td></tr><tr><th>D</th><td>NaOH ස්කන්ධය · t₉ · t₁₀ · Δt = t₁₀ − t₉</td></tr></table>" +
      "<h4>ගණනය</h4><p>• එක් එක් අවස්ථාවේ HCl හා NaOH මවුල ප්‍රමාණ ගණනය කර සීමාකාරී ප්‍රතික්‍රියකය සොයන්න.<br>• A, B, C හා D එක් එක් ප්‍රතික්‍රියාවේ දී මුදා හළ තාපය ගණනය කරන්න: Q = (V cm³ × 1.000 g cm⁻³) × 4.2 J g⁻¹ K⁻¹ × Δt (V යනු ද්‍රාවණයේ මුළු පරිමාව යි).<br>• එක් එක් පියවරට අදාළ එන්තැල්පි වෙනස්වීම් (ΔH₁, ΔH₂, ΔH₃, ΔH₄) kJ g⁻¹ NaOH හා kJ mol⁻¹ NaOH වලින් ගණනය කරන්න.</p>" +
      '<p><b>හෙස් නියමය පෙන්වීම:</b> මාර්ග දෙක අතර සම්බන්ධතාව හෙස් නියමයට අනුකූලව පෙන්වන්න. ඔබ පහත දෑ නිරීක්ෂණය කළ යුතු ය:</p><div class="eq">ΔH₁ + ΔH₂ = ΔH₃ + ΔH₄</div>' +
      "<h4>සටහන</h4><p>කෝප්ප කැලරිමීටරය අවශෝෂණය කරන තාපය නොසලකා හැරීමේ උපකල්පනය නිසා එන්තැල්පිය නිර්ණයේ සැලකිය යුතු දෝෂයක් ඇති වේ. කෝප්පයේ තාප ධාරිතාව සරල පරීක්ෂණයකින් සොයා එය ගණනයට ඇතුළත් කිරීමෙන් මෙය වළක්වා ගත හැකි ය: කෝප්පයට ආසුත ජලය 100.0 cm³ දමා උෂ්ණත්වය (t₁₁) මනින්න; 80 °C පමණට රත් කළ ජලය 100.0 cm³ (t₁₂) වහාම එයට එක් කර කලතා, මිනිත්තු 5 ක් පමණ සෑම තත්පර 30 කට වරක් උෂ්ණත්වය සටහන් කර නියත අගය (t₁₃) ලබා ගන්න. Q₁ (උණු ජලය දුන් තාපය) = Q<sub>c</sub> (කැලරිමීටරය) + Q₂ (සීතල ජලය) මගින් C<sub>c</sub> ගණනය කර, Q<sub>rxn</sub> = −[(mcΔt) + C<sub>c</sub>Δt] ලෙස නව එන්තැල්පි අගයන් ගණනය කර සසඳන්න.</p>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>1. පරීක්ෂණයේ දෝෂ අවම කරන්නේ කෙසේ ද?<br>2. A, B, C හා D ප්‍රතික්‍රියාවල සම්මත එන්තැල්පි අගයන් සමඟ ඔබේ ඇස්තමේන්තු සසඳා අපගමනය සාකච්ඡා කරන්න. ΔH₃ හි අගය ගැන අදහස් දක්වන්න.<br>3. සම්මත උත්පාදන එන්තැල්පි භාවිතයෙන් සියලු ප්‍රතික්‍රියාවල “සත්‍ය” ΔH<sub>rxn</sub> ගණනය කරන්න.<br>4. P. NaOH(s) → NaOH(aq), Q. NaOH(s) + HCl(aq) → NaCl(aq) + H₂O(l), R. NaOH(aq) + HCl(aq) → NaCl(aq) + H₂O(l) යන ප්‍රතික්‍රියා භාවිතයෙන් හෙස් නියමය පෙන්වීමට පරීක්ෂණ ක්‍රමයක් සකසන්න.</p>";
  }
})();
