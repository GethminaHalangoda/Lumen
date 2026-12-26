/* Lumen Practicals · Chemistry · Experiments 14 and 19 (NIE A/L Chemistry Practical Handbook, Unit 06)
   14: Standardising a thiosulphate solution with KIO₃ and KI (iodine titration, starch near the end point).
   19: Concentration of an Fe²⁺ solution with acidified KMnO₄ (self-indicating titration).
   Uses PX.chemBench (px-chem2.js), PX.chemKit (px-chem4.js: the burette) and PX.labKit (px-chem6.js: the balance). */
(function () {
  "use strict";
  const PX = window.PX, CK = PX.chemKit;
  const { Titrator, flowUI, lerpHex, on, rnd } = CK;
  const camSet = (st, VIEWS, first) => { const o = st.orbit; o.minDist = 10; o.maxDist = 200; o.panLimit = 40; Object.assign(o, VIEWS[first]); o.target.copy(VIEWS[first].target); o.apply(); st.panCenter = VIEWS[first].target.clone(); };
  /** Recolour the liquid in a Titrator's burette (and its drop), e.g. purple for KMnO₄. */
  function tint(B, tt, color) {
    const stand = tt.flask.parent; const want = 0xd8ecff;
    stand.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === want) { o.material.color.set(color); o.material.opacity = .8; } });
    B.scene.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === "SphereGeometry" && o.material && o.material.color && o.material.color.getHex() === want) o.material.color.set(color); });
  }
  /** A pipette that carries liquid from a beaker to the flask. */
  function pipette(B) {
    const T = B.T, g = new T.Group(); B.scene.add(g);
    const gl = new T.Mesh(new T.CylinderGeometry(.18, .18, 16, 10), B.glassMat(.5)); g.add(gl);
    const bulb = new T.Mesh(new T.SphereGeometry(.8, 14, 10), B.glassMat(.5)); bulb.scale.y = 1.8; bulb.position.y = 1; g.add(bulb);
    const liqMat = B.liquidMat(0xeef2f7, .6); const liq = new T.Mesh(new T.SphereGeometry(.7, 14, 10), liqMat); liq.scale.y = 1.7; liq.position.y = 1; liq.visible = false; g.add(liq);
    return { g, async carry(from, to, color, onEmpty) {
      const home = g.position.clone(), st = B.st;
      liqMat.color.set(color);
      await st.tween(650, k => g.position.lerpVectors(home, from, k));
      liq.visible = true;
      await st.tween(950, k => { g.position.lerpVectors(from, to, k); g.position.y += Math.sin(k * Math.PI) * 8; });
      await st.tween(800, k => onEmpty && onEmpty(k));
      liq.visible = false;
      await st.tween(650, k => { g.position.lerpVectors(to, home, k); g.position.y += Math.sin(k * Math.PI) * 6; });
    } };
  }
  const flowWire = (pane, tt) => {
    pane.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { tt.flow = +b.dataset.f; tt.visuals(); pane.querySelectorAll("[data-f]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
    on(pane, "#pxDrop", () => { tt.flow = 0; tt.va = Math.min(49 - tt.r0, tt.va + .05); tt.visuals(); tt.onFlow && tt.onFlow(); pane.querySelectorAll("[data-f]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.f === "0"))); });
  };
  const trialTable = (rows, head, calc) => '<div class="px-tbl"><h4>ප්‍රතිඵල' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" +
    (rows.length ? '<div class="px-tw"><table><thead><tr><th></th>' + rows.map((r, i) => "<th>අත්හදා බැලීම " + (i + 1) + "</th>").join("") + "<th>සාමාන්‍යය</th></tr></thead><tbody><tr><td>" + head + "</td>" + rows.map(r => "<td>" + r.v.toFixed(2) + "</td>").join("") + "<td>" + (rows.reduce((a, r) => a + r.v, 0) / rows.length).toFixed(2) + "</td></tr></tbody></table></div>" + calc(rows.reduce((a, r) => a + r.v, 0) / rows.length) : '<div class="px-empty">සමගාමී පාඨාංක (0.1 cm³ ට අඩු වෙනසක්) ලැබෙන තෙක් අනුමාපනය තුන් වරක් කරන්න.</div>') + "</div>";

  /* ============================================================
     14 Standardising thiosulphate with KIO₃ and KI
     ============================================================ */
  PX.register({ id: "thio14", guide: guide14, build: build14 });

  function build14(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui;
    let d = PX.store.get("px-thio14", null);
    if (!d) { d = { c: .46 + rnd(0, .08) }; PX.store.set("px-thio14", d); }
    const cIO3 = .0200, nI2 = 3 * cIO3 * .025, vEnd = 2 * nI2 / d.c * 1000;
    const tt = Titrator(B, 8, 0, "Na₂S₂O₃ (≈ 0.5 M)");
    const S = { step: 1, starch: false, busy: false, early: false, ki: false };
    tt.colourFn = va => {
      if (!S.ki) return { c: new T.Color(0xf4f7ff), op: .38, k: 0 };
      const f = Math.max(0, 1 - va / vEnd);
      if (S.starch) return f > .0008 ? { c: lerpHex(0x8fa8e8, 0x141a52, Math.min(1, f * 25), T), op: .55 + Math.min(.4, f * 12), k: 1 } : { c: new T.Color(0xf6f8fb), op: .35, k: 0 };
      return { c: f > .25 ? lerpHex(0xe9b43a, 0x7a3a0c, (f - .25) / .75, T) : lerpHex(0xf7f4e6, 0xe9c84a, f / .25, T), op: .4 + .45 * f, k: f };
    };
    const bk = B.beaker(-14, 4, 3.4, 8, "KIO₃ (0.0200 M)"); bk.set(180); bk.color(0xf4f7ff, .4);
    const cA = B.cylinder(-24, -6, 0xf4f7ff, "තනුක H₂SO₄", 20.4), cK = B.cylinder(-30, -2, 0xf4f7ff, "KI (0.5 M)", 22.4);
    const pip = pipette(B); pip.g.position.set(-14, 24, 4);
    const VIEWS = { bench: { theta: -.3, phi: 1.15, dist: st.camera.aspect < .9 ? 86 : 70, target: new T.Vector3(-6, 18, 0) }, flask: { theta: -.2, phi: 1.3, dist: 26, target: new T.Vector3(8, 6, 0) } };
    camSet(st, VIEWS, "bench");
    ctx.views([["bench", "සියල්ල"], ["flask", "ප්ලාස්කුව"]], "bench", k => st.fly(VIEWS[k]));
    const readout = () => '<div><small>බියුරෙට්ටු පාඨාංකය</small><b>' + tt.reading().toFixed(2) + ' cm³</b></div><div><small>ආරම්භක පාඨාංකය</small><b>' + tt.r0.toFixed(2) + " cm³</b></div>";
    tt.onFlow = () => { const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); };
    const calc = v => { const n = 2 * nI2; return '<div class="px-calc">(i) IO₃⁻ + 5I⁻ + 6H⁺ → 3I₂ + 3H₂O ⇒ I₂ මවුල = 3 × 0.0200 × 25.0/1000 = ' + nI2.toExponential(2) + " mol<br>(ii) 2S₂O₃²⁻ + I₂ → S₄O₆²⁻ + 2I⁻ ⇒ S₂O₃²⁻ මවුල = 2 × " + nI2.toExponential(2) + " = " + n.toExponential(2) + " mol<br>(iii) <b class=\"px-good\">[S₂O₃²⁻] = " + n.toExponential(2) + " / (" + v.toFixed(2) + "/1000) = " + (n / v * 1000).toFixed(3) + " mol dm⁻³</b></div>"; };
    function render() {
      let h;
      const flow = '<div class="px-readout" id="pxRd">' + readout() + "</div>" + flowUI(tt);
      if (S.step === 1) h = ui.step(1, 4, "ප්ලාස්කුව සකස් කිරීම", "25 cm³ පිපෙට්ටුව KIO₃ ද්‍රාවණයෙන් සෝදා, KIO₃ ද්‍රාවණය 25.0 cm³ අනුමාපන ප්ලාස්කුවකට මාරු කරන්න. තනුක සල්ෆියුරික් අම්ලය 20 cm³ ද, ඉන් පසු KI ද්‍රාවණය 10 cm³ ද එක් කරන්න. බියුරෙට්ටුව Na₂S₂O₃ ද්‍රාවණයෙන් සෝදා සලකුණ දක්වා පුරවා ඇත.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxPrep"' + (S.busy ? " disabled" : "") + ">KIO₃ 25.0 cm³, H₂SO₄ 20 cm³ හා KI 10 cm³ එක් කරන්න</button></div>");
      else if (S.step === 2) h = ui.step(2, 4, "ලා කහ පැහැය තෙක් අනුමාපනය", "අනුමාපන ප්ලාස්කුව සුදු පෝසිලේන් ටයිලය මත තබා, ප්ලාස්කුවේ අන්තර්ගතයේ වර්ණය ලා කහ පැහැ වන තෙක් Na₂S₂O₃ සෙමින් එක් කරන්න.",
        flow + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxStarch">පිෂ්ට බිංදු කිහිපයක් එක් කරන්න</button></div>');
      else if (S.step === 3) h = ui.step(3, 4, "අවර්ණ වන තෙක් බිංදුවෙන් බිංදුව", "තද නිල් ද්‍රාවණය අවර්ණ වන අන්ත ලක්ෂ්‍යය දක්වා Na₂S₂O₃ බිංදුවෙන් බිංදුව එක් කරන්න.",
        flow + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxEnd">අන්ත ලක්ෂ්‍යය සටහන් කරන්න</button></div>' + (S.early ? '<p class="px-tip">සටහන: පිෂ්ට ඉක්මනින් එක් කළ නිසා අයඩින්-පිෂ්ට සංකීර්ණය සෙමින් විඝටනය වී අන්ත ලක්ෂ්‍යය පැහැදිලි නොවිය හැකි ය.</p>' : ""));
      else h = ui.step(4, 4, "නැවත අනුමාපනය", "අනුමාපනය තුන් වරක් නැවත කර සාමාන්‍යය ගන්න.", '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxNew">නව අනුමාපනයක්</button></div>');
      ctx.pane.innerHTML = h + trialTable(ctx.results.all(), "බියුරෙට්ටු පාඨාංකය (භාවිත වූ පරිමාව) / cm³", calc); wire();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      flowWire(pane, tt);
      on(pane, "#pxPrep", async () => {
        S.busy = true; render(); tt.fill(Math.round(rnd(.1, 1) * 20) / 20); tt.setFlask(0, null);
        await pip.carry(new T.Vector3(-14, 13, 4), new T.Vector3(8, 19, 0), 0xf4f7ff, k => { tt.vol0 = 25 * k; tt.empty = false; tt.visuals(); });
        const into = { mouth: () => new T.Vector3(8, 10.2, 0), vol: 0, r: 3, set() {} };
        await B.pour(cA, into, 20, 0xf4f7ff, k => { tt.vol0 = 25 + 20 * k; tt.visuals(); }, true);
        S.starch = false; tt.setFlask(45, null); tt.empty = false;
        S.ki = true;
        await B.pour(cK, into, 10, 0xf4f7ff, k => { tt.vol0 = 45 + 10 * k; tt.visuals(); }, true);
        tt.setFlask(55, () => 7); tt.ind = true; tt.visuals();
        S.busy = false; S.step = 2; st.fly(VIEWS.flask); render();
      });
      on(pane, "#pxStarch", () => {
        tt.flow = 0; const f = 1 - tt.va / vEnd;
        if (f > .3) { S.early = true; ctx.hint("ද්‍රාවණය තවම දුඹුරු පැහැයෙන් යුක්ත ය. පිෂ්ට එක් කළ යුත්තේ ලා කහ පැහැ වූ පසු (අන්ත ලක්ෂ්‍යය ආසන්නයේ) ය.", 3400); }
        S.starch = true; tt.visuals(); S.step = 3; render();
      });
      on(pane, "#pxEnd", () => {
        tt.flow = 0; tt.visuals();
        if (tt.colour().k > 0) { ctx.hint("ද්‍රාවණය තවම නිල් පැහැයෙන් යුක්ත ය. අවර්ණ වන තෙක් බිංදුවෙන් බිංදුව එක් කරන්න.", 2800); return; }
        const v = Math.round(tt.va * 20) / 20;
        if (v - vEnd > .2) ctx.hint("අන්ත ලක්ෂ්‍යය ඉක්මවා ගොස් ඇත (" + (v - vEnd).toFixed(2) + " cm³ අමතරව). අන්ත ලක්ෂ්‍යය ආසන්නයේ බිංදුවෙන් බිංදුව එක් කරන්න.", 3600);
        ctx.results.add({ v, ts: Date.now() }); S.step = 4; render();
      });
      on(pane, "#pxNew", () => { tt.flow = 0; tt.fill(.5); tt.setFlask(0, null); S.step = 1; S.starch = false; S.early = false; S.ki = false; st.fly(VIEWS.bench); render(); });
    }
    tt.fill(.5); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     19 Fe²⁺ with acidified KMnO₄
     ============================================================ */
  PX.register({ id: "fe19", guide: guide19, build: build19 });

  function build19(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui, L = PX.labKit(B);
    let d = PX.store.get("px-fe19", null);
    if (!d) { d = { m: 3.45 + rnd(0, .12), pur: .985 + rnd(0, .01) }; PX.store.set("px-fe19", d); }
    const m = Math.round(d.m * 1000) / 1000, cFe = m * d.pur / 278.01 / .1, cMn = .0200, vEnd = cFe * 25 / 5 / cMn;
    const tt = Titrator(B, 12, 0, "KMnO₄ (0.0200 M)"); tint(B, tt, 0x7a1a7a);
    tt.colourFn = va => { const x = (va - vEnd) / .12; return x <= 0 ? { c: new T.Color(0xf4f6ea), op: .35, k: 0 } : { c: lerpHex(0xf4c6dc, 0xc2185b, Math.min(1, x / 3), T), op: .4 + .3 * Math.min(1, x / 3), k: Math.min(1, x) }; };
    const bal = L.balance(-30, 8, "තුලාව");
    // the 100 cm³ volumetric flask with a mark on its neck
    const vf = new T.Group(); vf.position.set(-12, 0, 2); B.scene.add(vf);
    const prof = [[0, .05], [3.3, .05], [3.9, 1.6], [3.6, 4.8], [.9, 7.4], [.9, 16], [1.1, 16.3]].map(p => new T.Vector2(p[0], p[1]));
    const vg = new T.Mesh(new T.LatheGeometry(prof, 40), B.glassMat(.28)); vg.renderOrder = 7; vf.add(vg);
    const mark = new T.Mesh(new T.TorusGeometry(.92, .04, 6, 28), new T.MeshBasicMaterial({ color: 0x111111 })); mark.rotation.x = Math.PI / 2; mark.position.y = 12; vf.add(mark);
    const vMat = B.liquidMat(0xeef6e2, .45);
    const bulbL = new T.Mesh(new T.SphereGeometry(3.6, 28, 18), vMat); bulbL.scale.y = .78; bulbL.position.y = 3; bulbL.renderOrder = 3; vf.add(bulbL); bulbL.visible = false;
    const neckL = new T.Mesh(new T.CylinderGeometry(.84, .84, 1, 18), vMat); neckL.renderOrder = 3; vf.add(neckL); neckL.visible = false;
    const salt = new T.Mesh(new T.CylinderGeometry(1.6, 1.8, .6, 20), new T.MeshStandardMaterial({ color: 0xcfe6b8, roughness: .9 })); salt.position.y = .35; vf.add(salt); salt.visible = false;
    st.label("100 cm³ පරිමාමිතික ෆ්ලාස්කුව", new T.Vector3(-12, 19, 2), "tag");
    const cA = B.cylinder(-24, -8, 0xf4f7ff, "2 M H₂SO₄", 20.4), cP = B.cylinder(-32, 6, 0xfafaf0, "සාන්ද්‍ර H₃PO₄", 22.4);
    const pip = pipette(B); pip.g.position.set(-12, 30, 2);
    const VIEWS = { bench: { theta: -.25, phi: 1.12, dist: st.camera.aspect < .9 ? 92 : 74, target: new T.Vector3(-6, 16, 0) }, vflask: { theta: 0, phi: 1.4, dist: 24, target: new T.Vector3(-12, 11, 2) }, flask: { theta: -.2, phi: 1.3, dist: 26, target: new T.Vector3(12, 6, 0) } };
    camSet(st, VIEWS, "bench");
    ctx.views([["bench", "සියල්ල"], ["vflask", "පරිමාමිතික ෆ්ලාස්කුව"], ["flask", "අනුමාපන ප්ලාස්කුව"]], "bench", k => st.fly(VIEWS[k]));
    // volume in the volumetric flask: the bulb holds 88 cm³, the neck holds the rest up to 100 at the mark
    const S = { step: 1, vol: 0, dissolved: 0, busy: false, mixed: false, pinkT: 0 };
    const vfVis = () => {
      bulbL.visible = S.vol > .5; const kb = Math.min(1, S.vol / 88); bulbL.scale.set(.3 + .7 * Math.cbrt(kb), .78 * Math.cbrt(kb), .3 + .7 * Math.cbrt(kb)); bulbL.position.y = .2 + 2.8 * Math.cbrt(kb);
      const neck = Math.max(0, S.vol - 88) / 12 * 6.3; neckL.visible = neck > .02; neckL.scale.y = Math.max(.01, neck); neckL.position.y = 5.7 + neck / 2;
      vMat.color.set(lerpHex(0xf7faf2, 0xdfeecc, S.dissolved, T)); salt.visible = S.dissolved < 1 && S.step >= 2; salt.scale.y = 1 - S.dissolved * .95; st.invalidate();
    };
    const readVf = () => S.vol;
    const readout = () => '<div><small>බියුරෙට්ටු පාඨාංකය</small><b>' + tt.reading().toFixed(2) + ' cm³</b></div><div><small>ආරම්භක පාඨාංකය</small><b>' + tt.r0.toFixed(2) + " cm³</b></div>";
    tt.onFlow = () => { const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); };
    const calc = v => { const nMn = cMn * v / 1000, nFe = 5 * nMn; return '<div class="px-calc">(i) MnO₄⁻ + 8H⁺ + 5Fe²⁺ → Mn²⁺ + 5Fe³⁺ + 4H₂O<br>(ii) MnO₄⁻ මවුල = 0.0200 × ' + v.toFixed(2) + "/1000 = " + nMn.toExponential(3) + " mol<br>(iii) Fe²⁺ මවුල (25.00 cm³ තුළ) = 5 × " + nMn.toExponential(3) + " = " + nFe.toExponential(3) + ' mol ⇒ <b class="px-good">[Fe²⁺] = ' + (nFe / .025).toFixed(4) + " mol dm⁻³</b> (කිරූ FeSO₄·7H₂O " + m.toFixed(3) + " g ⇒ ≈ " + (m / 278.01 / .1).toFixed(4) + " mol dm⁻³)</div>"; };
    function render() {
      let h; const TOT = 5;
      if (S.step === 1) h = ui.step(1, TOT, "FeSO₄ කිරා ගැනීම", "FeSO₄ (නැවුම් ඇසුරුමකින්) 3.5 g පමණ කිරා 100 cm³ පරිමාමිතික ෆ්ලාස්කුවකට මාරු කරන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxW"' + (S.busy ? " disabled" : "") + ">FeSO₄ 3.5 g පමණ කිරා ෆ්ලාස්කුවට දමන්න</button></div>");
      else if (S.step === 2) h = ui.step(2, TOT, "H₂SO₄ හි දිය කිරීම", "සියලු ලවණ සම්පූර්ණයෙන්ම දිය වන තෙක් කරකවමින් 2 mol dm⁻³ H₂SO₄ 50 cm³ කුඩා ප්‍රමාණවලින් එක් කරන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxAcid"' + (S.busy ? " disabled" : "") + ">H₂SO₄ ටිකෙන් ටික එක් කර කරකවන්න</button></div>");
      else if (S.step === 3) h = ui.step(3, TOT, "සලකුණ දක්වා තනුක කිරීම", "ආසුත ජලය 100 cm³ සලකුණ දක්වා එක් කර ඒකාකාරව මිශ්‍ර කරන්න. සලකුණ ආසන්නයේ බිංදුවෙන් බිංදුව එක් කර මාවකයේ පතුල සලකුණ මත තබන්න.",
        '<div class="px-readout" id="pxVf"><div><small>ෆ්ලාස්කුවේ පරිමාව</small><b>' + (S.vol >= 99.5 && S.vol <= 100.05 ? "සලකුණ මත" : S.vol > 100.05 ? "සලකුණ ඉක්මවා ඇත!" : "සලකුණට පහළින්") + "</b></div></div>" +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxWfast"' + (S.busy ? " disabled" : "") + '>ආසුත ජලය වත් කරන්න</button><button type="button" class="px-btn wide" id="pxWdrop"' + (S.busy ? " disabled" : "") + ">බිංදුවක් එක් කරන්න</button></div>" +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxMix"' + (S.busy ? " disabled" : "") + ">පියන වසා උඩු යටිකුරු කරමින් මිශ්‍ර කරන්න</button></div>");
      else if (S.step === 4) h = ui.step(4, TOT, "අනුමාපන ප්ලාස්කුව සකස් කිරීම", "Fe²⁺ ද්‍රාවණය 25.00 cm³ අනුමාපන ප්ලාස්කුවකට මාරු කරන්න. 2 mol dm⁻³ H₂SO₄ 25 cm³ හා සාන්ද්‍ර H₃PO₄ 5 cm³ එක් කරන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxPip"' + (S.busy ? " disabled" : "") + ">Fe²⁺ 25.00 cm³, H₂SO₄ 25 cm³ හා H₃PO₄ 5 cm³ එක් කරන්න</button></div>");
      else h = ui.step(5, TOT, "KMnO₄ සමඟ අනුමාපනය", "තත්පර 30 කට වඩා ස්ථායීව පවතින ලා රෝස පැහැයක් ප්ලාස්කුවේ ද්‍රාවණයට ලැබෙන තෙක් බියුරෙට්ටුවේ KMnO₄ එක් කරන්න. එම අවස්ථාවේ බියුරෙට්ටු පාඨාංකය සටහන් කරන්න. පාඨාංක අතර වෙනස 0.1 cm³ ට අඩු වන තෙක් තුන් වරක් නැවත කර සාමාන්‍යය ගන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" + flowUI(tt) + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxEnd">අන්ත ලක්ෂ්‍යය සටහන් කරන්න</button><button type="button" class="px-btn wide" id="pxNew">නව අනුමාපනයක්</button></div>' +
        '<p class="px-tip">ඉඟිය: KMnO₄ තද වර්ණවත් නිසා බියුරෙට්ටුවේ මාවකයේ ඉහළ මට්ටම කියවන්න. KMnO₄ තමාම දර්ශකය ලෙස ක්‍රියා කරයි (ස්වයං දර්ශක අනුමාපනය).</p>');
      ctx.pane.innerHTML = h + trialTable(ctx.results.all(), "භාවිත වූ KMnO₄ පරිමාව / cm³", calc); wire();
    }
    const rdVf = () => { const r = ctx.pane.querySelector("#pxVf"); if (r) r.innerHTML = '<div><small>ෆ්ලාස්කුවේ පරිමාව</small><b>' + (S.vol >= 99.5 && S.vol <= 100.05 ? "සලකුණ මත" : S.vol > 100.05 ? "සලකුණ ඉක්මවා ඇත!" : "සලකුණට පහළින්") + "</b></div>"; };
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      flowWire(pane, tt);
      on(pane, "#pxW", async () => {
        S.busy = true; render();
        bal.show(m.toFixed(3) + " g"); await st.tween(1200, () => {}); bal.show("0.000 g");
        S.step = 2; vfVis(); S.busy = false; st.fly(VIEWS.vflask); render();
      });
      on(pane, "#pxAcid", async () => {
        S.busy = true; render();
        const into = { mouth: () => new T.Vector3(-12, 16.3, 2), vol: 0, r: 1, set() {} };
        for (let i = 0; i < 2; i++) {
          await B.pour(cA, into, 25, 0xf4f7ff, k => { S.vol = 25 * i + 25 * k; vfVis(); }, true);
          await st.tween(900, k => { vf.rotation.y = Math.sin(k * Math.PI * 6) * .3; S.dissolved = Math.min(1, (i + k) / 2); vfVis(); });
        }
        vf.rotation.y = 0; S.busy = false; S.step = 3; render();
      });
      on(pane, "#pxWfast", async () => {
        if (S.vol > 98) { ctx.hint("සලකුණට ඉතා ආසන්නයි. දැන් බිංදුවෙන් බිංදුව එක් කරන්න.", 2400); return; }
        S.busy = true; render(); const v0 = S.vol, add = Math.min(97.6 + rnd(0, .4), 100) - v0;
        await st.tween(1400, k => { S.vol = v0 + add * k; vfVis(); });
        S.busy = false; render();
      });
      on(pane, "#pxWdrop", () => { S.vol = Math.round((S.vol + .05) * 100) / 100; vfVis(); rdVf(); if (S.vol > 100.05) ctx.hint("සලකුණ ඉක්මවා ගොස් ඇත. ද්‍රාවණයේ සාන්ද්‍රණය නිවැරදි නොවේ; නැවත සකස් කළ යුතු ය.", 3200); });
      on(pane, "#pxMix", async () => {
        if (S.vol > 100.05) { S.vol = 0; S.dissolved = 0; S.step = 1; vfVis(); salt.visible = false; ctx.hint("සලකුණ ඉක්මවූ ද්‍රාවණය ඉවත් කරන ලදී. FeSO₄ නැවත කිරා ආරම්භ කරන්න.", 3000); render(); return; }
        if (S.vol < 99.5) { ctx.hint("මාවකයේ පතුල සලකුණ මත වන තෙක් ජලය එක් කරන්න", 2400); return; }
        S.busy = true; render();
        await st.tween(1600, k => { vf.rotation.z = Math.sin(k * Math.PI * 3) * Math.PI * .9; }); vf.rotation.z = 0;
        S.mixed = true; S.busy = false; S.step = 4; st.fly(VIEWS.bench); render();
      });
      on(pane, "#pxPip", async () => {
        S.busy = true; render(); tt.fill(Math.round(rnd(.1, 1) * 20) / 20); tt.setFlask(0, null);
        await pip.carry(new T.Vector3(-12, 18, 2), new T.Vector3(12, 19, 0), 0xeef6e2, k => { tt.vol0 = 25 * k; tt.empty = false; tt.visuals(); });
        S.vol -= 25; vfVis();
        const into = { mouth: () => new T.Vector3(12, 10.2, 0), vol: 0, r: 3, set() {} };
        await B.pour(cA, into, 25, 0xf4f7ff, k => { tt.vol0 = 25 + 25 * k; tt.visuals(); }, true);
        await B.pour(cP, into, 5, 0xfafaf0, k => { tt.vol0 = 50 + 5 * k; tt.visuals(); }, true);
        tt.setFlask(55, () => 1); tt.ind = true; tt.visuals();
        S.busy = false; S.step = 5; st.fly(VIEWS.flask); render();
      });
      on(pane, "#pxEnd", () => {
        tt.flow = 0; tt.visuals();
        if (tt.colour().k <= .05) { ctx.hint("ස්ථායී රෝස පැහැයක් තවම නැත. බිංදුවෙන් බිංදුව KMnO₄ එක් කරන්න.", 2800); return; }
        const v = Math.round(tt.va * 20) / 20;
        if (v - vEnd > .2) ctx.hint("අන්ත ලක්ෂ්‍යය ඉක්මවා ගොස් ඇත (" + (v - vEnd).toFixed(2) + " cm³ අමතරව); රෝස පැහැය තද වැඩි ය.", 3600);
        ctx.results.add({ v, ts: Date.now() }); render();
      });
      on(pane, "#pxNew", async () => {
        if (S.vol < 25) { ctx.hint("ෆ්ලාස්කුවේ Fe²⁺ ද්‍රාවණය ප්‍රමාණවත් නැත. නව ද්‍රාවණයක් සකස් කරන්න.", 2600); S.step = 1; S.vol = 0; S.dissolved = 0; vfVis(); render(); return; }
        tt.flow = 0; S.step = 4; render();
      });
    }
    tt.fill(.5); vfVis(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /** A volumetric flask with a mark on its neck; cap = its volume in cm³ (the 3D size is the same for any cap). */
  function volFlask(B, x, z, cap, label) {
    const T = B.T, st = B.st, vf = new T.Group(); vf.position.set(x, 0, z); B.scene.add(vf);
    const prof = [[0, .05], [3.3, .05], [3.9, 1.6], [3.6, 4.8], [.9, 7.4], [.9, 16], [1.1, 16.3]].map(p => new T.Vector2(p[0], p[1]));
    const vg = new T.Mesh(new T.LatheGeometry(prof, 40), B.glassMat(.28)); vg.renderOrder = 7; vf.add(vg);
    const mark = new T.Mesh(new T.TorusGeometry(.92, .04, 6, 28), new T.MeshBasicMaterial({ color: 0x111111 })); mark.rotation.x = Math.PI / 2; mark.position.y = 12; vf.add(mark);
    const mat = B.liquidMat(0xeef6e2, .45);
    const bulb = new T.Mesh(new T.SphereGeometry(3.6, 28, 18), mat); bulb.renderOrder = 3; vf.add(bulb); bulb.visible = false;
    const neck = new T.Mesh(new T.CylinderGeometry(.84, .84, 1, 18), mat); neck.renderOrder = 3; vf.add(neck); neck.visible = false;
    const salt = new T.Mesh(new T.CylinderGeometry(1.6, 1.8, .6, 20), new T.MeshStandardMaterial({ color: 0xf4f4ee, roughness: .9 })); salt.position.y = .35; vf.add(salt); salt.visible = false;
    if (label) st.label(label, new T.Vector3(x, 19, z), "tag");
    const f = { g: vf, cap, vol: 0, dissolved: 0, salt: false, mat,
      vis() {
        const b = .88 * cap, kb = Math.min(1, f.vol / b); bulb.visible = f.vol > cap * .005; bulb.scale.set(.3 + .7 * Math.cbrt(kb), .78 * Math.cbrt(kb), .3 + .7 * Math.cbrt(kb)); bulb.position.y = .2 + 2.8 * Math.cbrt(kb);
        const n = Math.max(0, f.vol - b) / (cap - b) * 6.3; neck.visible = n > .02; neck.scale.y = Math.max(.01, n); neck.position.y = 5.7 + n / 2;
        salt.visible = f.salt && f.dissolved < 1; salt.scale.y = 1 - f.dissolved * .95; st.invalidate();
      },
      state: () => f.vol >= cap * .995 && f.vol <= cap * 1.0005 ? "සලකුණ මත" : f.vol > cap * 1.0005 ? "සලකුණ ඉක්මවා ඇත!" : "සලකුණට පහළින්",
      mouth: () => new T.Vector3(x, 16.3, z) };
    return f;
  }

  /* ============================================================
     20 KMnO₄ standardised with an oxalate primary standard
     ============================================================ */
  PX.register({ id: "mno20", guide: guide20, build: build20 });

  function build20(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui, L = PX.labKit(B);
    let d = PX.store.get("px-mno20", null);
    if (!d) { d = { c: .0185 + rnd(0, .003), m: 1.668 + rnd(0, .014) }; PX.store.set("px-mno20", d); }
    const m = Math.round(d.m * 1000) / 1000, cOx = m / 134.0 / .25, vEnd = cOx * 25 * 2 / 5 / d.c;
    const tt = Titrator(B, 12, 0, "KMnO₄ (≈ 0.02 M)"); tint(B, tt, 0x7a1a7a);
    const S = { step: 1, busy: false, hot: 0 };
    tt.colourFn = va => { const x = (va - vEnd) / .12; return x <= 0 ? { c: new T.Color(0xf4f6f4), op: .35, k: 0 } : { c: lerpHex(0xf4c6dc, 0xc2185b, Math.min(1, x / 3), T), op: .4 + .3 * Math.min(1, x / 3), k: Math.min(1, x) }; };
    const bal = L.balance(-30, 8, "තුලාව");
    const vf = volFlask(B, -12, 2, 250, "250 cm³ පරිමාමිතික ෆ්ලාස්කුව"); vf.mat.color.set(0xf6f8f4);
    const cA = B.cylinder(-24, -8, 0xf4f7ff, "2 M H₂SO₄", 20.4);
    const burn = L.burner(26, 6);
    const thermo = L.thermometer(9, 100); thermo.g.visible = false;
    const pip = pipette(B); pip.g.position.set(-12, 30, 2);
    const VIEWS = { bench: { theta: -.25, phi: 1.12, dist: st.camera.aspect < .9 ? 92 : 74, target: new T.Vector3(-4, 16, 0) }, vflask: { theta: 0, phi: 1.4, dist: 24, target: new T.Vector3(-12, 11, 2) }, flask: { theta: -.2, phi: 1.3, dist: 30, target: new T.Vector3(16, 7, 2) } };
    camSet(st, VIEWS, "bench");
    ctx.views([["bench", "සියල්ල"], ["vflask", "පරිමාමිතික ෆ්ලාස්කුව"], ["flask", "අනුමාපන ප්ලාස්කුව"]], "bench", k => st.fly(VIEWS[k]));
    // the titration flask cools: θ falls from 70 °C towards the room's 28 °C; below 55 °C the reaction is too slow
    const theta = () => 28 + 42 * Math.exp(-(performance.now() - S.hot) / 90000);
    const warm = () => S.hot && theta() >= 55;
    const readout = () => '<div><small>බියුරෙට්ටු පාඨාංකය</small><b>' + tt.reading().toFixed(2) + ' cm³</b></div><div><small>ආරම්භක පාඨාංකය</small><b>' + tt.r0.toFixed(2) + "</b></div><div><small>ප්ලාස්කුවේ උෂ්ණත්වය</small><b>" + (S.hot ? theta().toFixed(0) : "28") + " °C</b></div>";
    tt.onFlow = () => { const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); if (tt.flow > 0 && !warm()) { tt.flow = 0; tt.visuals(); ctx.hint("ද්‍රාවණය සිසිල් වී ඇත; කාමර උෂ්ණත්වයේ දී ප්‍රතික්‍රියාව ඉතා සෙමින් සිදු වේ. නැවත උණුසුම් කරන්න.", 3200); render(); } };
    const calc = v => { const nOx = cOx * .025, nMn = nOx * 2 / 5; return '<div class="px-calc">(i) 2MnO₄⁻ + 5C₂O₄²⁻ + 16H⁺ → 2Mn²⁺ + 10CO₂ + 8H₂O<br>(ii) [C₂O₄²⁻] = ' + m.toFixed(3) + " g ÷ 134.0 g mol⁻¹ ÷ 0.250 dm³ = " + cOx.toFixed(4) + " mol dm⁻³<br>(iii) C₂O₄²⁻ මවුල (25.00 cm³) = " + nOx.toExponential(3) + " mol ⇒ MnO₄⁻ මවුල = 2/5 × " + nOx.toExponential(3) + " = " + nMn.toExponential(3) + ' mol<br>(iv) <b class="px-good">[MnO₄⁻] = ' + nMn.toExponential(3) + " ÷ (" + v.toFixed(2) + "/1000) = " + (nMn / v * 1000).toFixed(4) + " mol dm⁻³</b></div>"; };
    function render() {
      let h; const TOT = 6, b = S.busy ? " disabled" : "";
      if (S.step === 1) h = ui.step(1, TOT, "Na₂C₂O₄ කිරා ගැනීම", "0.050 mol dm⁻³ ද්‍රාවණ 250 cm³ සඳහා අවශ්‍ය Na₂C₂O₄ ප්‍රමාණය = 0.050 × 0.250 × 134 = 1.675 g. පිරිසිදු වියළි ඔරලෝසු වීදුරුවක් මත එය නිවැරදිව කිරා පුනීලයක් හරහා 250 cm³ පරිමාමිතික ෆ්ලාස්කුවට මාරු කරන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxW"' + b + ">Na₂C₂O₄ 1.675 g පමණ කිරා ෆ්ලාස්කුවට දමන්න</button></div>");
      else if (S.step === 2) h = ui.step(2, TOT, "දිය කිරීම", "ආසුත ජලය ස්වල්පයක් එක් කර සියලු ලවණ සම්පූර්ණයෙන්ම දිය වන තෙක් කරකවන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxDis"' + b + ">ආසුත ජලය ස්වල්පයක් එක් කර කරකවන්න</button></div>");
      else if (S.step === 3) h = ui.step(3, TOT, "250 cm³ සලකුණ දක්වා", "ආසුත ජලය 250 cm³ සලකුණ දක්වා එක් කරන්න. සලකුණ ආසන්නයේ බිංදුවෙන් බිංදුව එක් කර මාවකයේ පතුල සලකුණ මත තබන්න. ඉන් පසු පියන වසා හොඳින් මිශ්‍ර කරන්න.",
        '<div class="px-readout" id="pxVf"><div><small>ෆ්ලාස්කුවේ පරිමාව</small><b>' + vf.state() + "</b></div></div>" +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxWfast"' + b + '>ආසුත ජලය වත් කරන්න</button><button type="button" class="px-btn wide" id="pxWdrop"' + b + ">බිංදුවක් එක් කරන්න</button></div>" +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxMix"' + b + ">පියන වසා උඩු යටිකුරු කරමින් මිශ්‍ර කරන්න</button></div>");
      else if (S.step === 4) h = ui.step(4, TOT, "අනුමාපන ප්ලාස්කුව", "පිපෙට්ටුවෙන් ඔක්සලේට් ද්‍රාවණය 25.00 cm³ අනුමාපන ප්ලාස්කුවට ගෙන තනුක H₂SO₄ 15 cm³ එක් කරන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxPip"' + b + ">ඔක්සලේට් 25.00 cm³ හා H₂SO₄ 15 cm³ එක් කරන්න</button></div>");
      else if (S.step === 5) h = ui.step(5, TOT, "උණුසුම් කිරීම", "කාමර උෂ්ණත්වයේ දී මෙම ප්‍රතික්‍රියාව සෙමින් සිදු වන නිසා ප්ලාස්කුවේ ද්‍රාවණය 60 – 70 °C පමණ දක්වා උණුසුම් කරන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxHeat"' + b + ">ප්ලාස්කුව 70 °C පමණ දක්වා උණුසුම් කරන්න</button></div>");
      else h = ui.step(6, TOT, "KMnO₄ සමඟ අනුමාපනය", "බියුරෙට්ටුව KMnO₄ ද්‍රාවණයෙන් පුරවා ඇත. ප්ලාස්කුවේ ද්‍රාවණය උණුසුම්ව තබා ගනිමින්, තත්පර 30 කට වඩා ස්ථායී ලා රෝස පැහැයක් ලැබෙන තෙක් KMnO₄ එක් කරන්න. අන්ත ලක්ෂ්‍ය අතර වෙනස 0.1 cm³ ට අඩු වන තෙක් තුන් වරක් නැවත කර සාමාන්‍යය ගන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" + flowUI(tt) + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxEnd">අන්ත ලක්ෂ්‍යය සටහන් කරන්න</button><button type="button" class="px-btn wide" id="pxRe">නැවත උණුසුම් කරන්න</button></div><div class="px-row"><button type="button" class="px-btn wide" id="pxNew">නව අනුමාපනයක්</button></div>' +
        '<p class="px-tip">ඉඟිය: KMnO₄ තද වර්ණවත් නිසා බියුරෙට්ටුවේ මාවකයේ ඉහළ මට්ටම කියවන්න. MnO₄⁻ (දම්) Mn²⁺ (අවර්ණ) බවට ඔක්සිහරණය වන නිසා KMnO₄ තමාම දර්ශකය වේ.</p>');
      ctx.pane.innerHTML = h + trialTable(ctx.results.all(), "භාවිත වූ KMnO₄ පරිමාව / cm³", calc); wire();
    }
    const rdVf = () => { const r = ctx.pane.querySelector("#pxVf"); if (r) r.innerHTML = '<div><small>ෆ්ලාස්කුවේ පරිමාව</small><b>' + vf.state() + "</b></div>"; };
    async function heat() {
      const f = tt.flask, home = f.position.clone(), at = new T.Vector3(14, 11.2, 6);
      thermo.g.visible = true;
      await st.tween(800, k => { f.position.lerpVectors(home, at, k); f.position.y += Math.sin(k * Math.PI) * 5; thermo.g.position.set(12 + f.position.x, f.position.y + 1, f.position.z); });
      burn.on(true); await st.tween(2200, k => { thermo.set(28 + 42 * k); }); burn.on(false);
      await st.tween(800, k => { f.position.lerpVectors(at, home, k); f.position.y += Math.sin(k * Math.PI) * 5; thermo.g.position.set(12 + f.position.x, f.position.y + 1, f.position.z); });
      f.position.copy(home); S.hot = performance.now();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      flowWire(pane, tt);
      on(pane, "#pxW", async () => { S.busy = true; render(); bal.show(m.toFixed(3) + " g"); await st.tween(1200, () => {}); bal.show("0.000 g"); vf.salt = true; vf.vis(); S.step = 2; S.busy = false; st.fly(VIEWS.vflask); render(); });
      on(pane, "#pxDis", async () => {
        S.busy = true; render(); const v0 = vf.vol;
        await st.tween(1000, k => { vf.vol = v0 + 100 * k; vf.vis(); });
        await st.tween(1400, k => { vf.g.rotation.y = Math.sin(k * Math.PI * 6) * .3; vf.dissolved = k; vf.vis(); }); vf.g.rotation.y = 0;
        S.busy = false; S.step = 3; render();
      });
      on(pane, "#pxWfast", async () => {
        if (vf.vol > 245) { ctx.hint("සලකුණට ඉතා ආසන්නයි. දැන් බිංදුවෙන් බිංදුව එක් කරන්න.", 2400); return; }
        S.busy = true; render(); const v0 = vf.vol, add = 244 + rnd(0, 1) - v0;
        await st.tween(1400, k => { vf.vol = v0 + add * k; vf.vis(); }); S.busy = false; render();
      });
      on(pane, "#pxWdrop", () => { vf.vol = Math.round((vf.vol + .05) * 100) / 100; vf.vis(); rdVf(); if (vf.vol > 250.125) ctx.hint("සලකුණ ඉක්මවා ගොස් ඇත. සාන්ද්‍රණය නිවැරදි නොවේ; නැවත සකස් කළ යුතු ය.", 3200); });
      on(pane, "#pxMix", async () => {
        if (vf.vol > 250.125) { vf.vol = 0; vf.dissolved = 0; vf.salt = false; vf.vis(); S.step = 1; ctx.hint("සලකුණ ඉක්මවූ ද්‍රාවණය ඉවත් කරන ලදී. නැවත කිරා ආරම්භ කරන්න.", 3000); render(); return; }
        if (vf.vol < 248.75) { ctx.hint("මාවකයේ පතුල සලකුණ මත වන තෙක් ජලය එක් කරන්න", 2400); return; }
        S.busy = true; render(); await st.tween(1600, k => { vf.g.rotation.z = Math.sin(k * Math.PI * 3) * Math.PI * .9; }); vf.g.rotation.z = 0;
        S.busy = false; S.step = 4; st.fly(VIEWS.bench); render();
      });
      on(pane, "#pxPip", async () => {
        S.busy = true; render(); tt.fill(Math.round(rnd(.1, 1) * 20) / 20); tt.setFlask(0, null);
        await pip.carry(new T.Vector3(-12, 18, 2), new T.Vector3(12, 19, 0), 0xf6f8f4, k => { tt.vol0 = 25 * k; tt.empty = false; tt.visuals(); });
        vf.vol -= 25; vf.vis();
        await B.pour(cA, { mouth: () => new T.Vector3(12, 10.2, 0), vol: 0, r: 3, set() {} }, 15, 0xf4f7ff, k => { tt.vol0 = 25 + 15 * k; tt.visuals(); }, true);
        tt.setFlask(40, () => 1); tt.ind = true; tt.visuals(); S.hot = 0;
        S.busy = false; S.step = 5; st.fly(VIEWS.flask); render();
      });
      const doHeat = async () => { S.busy = true; render(); tt.flow = 0; tt.visuals(); await heat(); S.busy = false; S.step = 6; render(); };
      on(pane, "#pxHeat", doHeat); on(pane, "#pxRe", doHeat);
      on(pane, "#pxEnd", () => {
        tt.flow = 0; tt.visuals();
        if (tt.colour().k <= .05) { ctx.hint("ස්ථායී ලා රෝස පැහැයක් තවම නැත. බිංදුවෙන් බිංදුව KMnO₄ එක් කරන්න.", 2800); return; }
        const v = Math.round(tt.va * 20) / 20;
        if (v - vEnd > .2) ctx.hint("අන්ත ලක්ෂ්‍යය ඉක්මවා ගොස් ඇත (" + (v - vEnd).toFixed(2) + " cm³ අමතරව).", 3600);
        ctx.results.add({ v, ts: Date.now() }); render();
      });
      on(pane, "#pxNew", () => { if (vf.vol < 25) { ctx.hint("ඔක්සලේට් ද්‍රාවණය ප්‍රමාණවත් නැත. නව ද්‍රාවණයක් සකස් කරන්න.", 2600); vf.vol = 0; vf.dissolved = 0; vf.salt = false; vf.vis(); S.step = 1; render(); return; } tt.flow = 0; S.step = 4; render(); });
    }
    tt.fill(.5); vf.vis(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }
  PX.titKit = { tint, pipette, flowWire, trialTable, volFlask, camSet };

  function guide20() {
    return SRC + "20</div><h3>ආම්ලිකෘත සම්මත K₂C₂O₄ ද්‍රාවණයක් මඟින් KMnO₄ ද්‍රාවණයක සාන්ද්‍රණය නිර්ණය කිරීම</h3>" +
      "<h4>අරමුණු</h4><p>පහත දෑ සඳහා අවශ්‍ය දැනුම ලබා දීම:<br>1. ප්‍රාථමික සම්මත ද්‍රාවණයක් දන්නා සාන්ද්‍රණයකින් පිළියෙල කිරීම<br>2. රෙඩොක්ස් අනුමාපනය මගින් MnO₄⁻ අයන ද්‍රාවණයක සාන්ද්‍රණය නිර්ණය කිරීම</p>" +
      "<h4>පූර්ව විද්‍යාගාර ප්‍රශ්න</h4><p>1. K₂C₂O₄ ප්‍රාථමික සම්මතයක් ලෙස භාවිත කරන්නේ ඇයි දැයි පැහැදිලි කරන්න.<br>2. ප්‍රාථමික සම්මතයක ගුණ ලැයිස්තුගත කරන්න.<br>3. ඔබ දන්නා ප්‍රාථමික සම්මත නම් කරන්න.<br>4. ආම්ලික මාධ්‍යයේ Mn හි වඩාත් ස්ථායී ඔක්සිකරණ අවස්ථාව කුමක් ද?</p>" +
      "<h4>හැඳින්වීම</h4><p>පොටෑසියම් පර්මැංගනේට් ප්‍රබල ඔක්සිකාරකයකි. MnO₄⁻ අයන නිසා එයට තද දම් පැහැයක් ඇති අතර Mn²⁺ අයනය බවට ඔක්සිහරණය වූ විට එය අවර්ණ වේ. මෙම වර්ණ වෙනස බොහෝ අවස්ථාවල අනුමාපනයක අන්ත ලක්ෂ්‍යය නිර්ණය කිරීමට භාවිත වේ. KMnO₄ ප්‍රාථමික සම්මතයක් නොවන නිසා එහි සත්‍ය සාන්ද්‍රණය සෙවීමට Na₂C₂O₄ වැනි ප්‍රාථමික සම්මතයකින් MnO₄⁻ ද්‍රාවණය අනුමාපනය කිරීම වැදගත් ය. මෙම පරීක්ෂණයේ රෙඩොක්ස් ප්‍රතික්‍රියාව පහත දැක්වේ.</p>" +
      '<div class="eq">2MnO₄⁻(aq) + 5C₂O₄²⁻(aq) + 16H⁺(aq) → 2Mn²⁺(aq) + 10CO₂(g) + 8H₂O(l)</div>' +
      "<h4>උපකරණ හා රසායන ද්‍රව්‍ය</h4><p>අනුමාපන ප්ලාස්කු, පරිමාමිතික ෆ්ලාස්කුවක් (250 cm³), බියුරෙට්ටුවක්, පිපෙට්ටුවක්, සුදු පෝසිලේන් ටයිලයක්, ඔරලෝසු වීදුරුවක්; Na₂C₂O₄ ද්‍රාවණය (0.050 mol dm⁻³), KMnO₄ ද්‍රාවණය (≈ 0.02 mol dm⁻³), H₂SO₄ අම්ලය (2 mol dm⁻³), ආසුත ජලය.</p>" +
      "<h4>ක්‍රමය</h4><p><b>සම්මත ඔක්සලේට් ද්‍රාවණය පිළියෙල කිරීම</b> (K₂C₂O₄ නොමැති නම් ඔක්සලික් අම්ලය): 0.050 mol dm⁻³ ද්‍රාවණ 250 cm³ ක් සෑදීමට අවශ්‍ය Na₂C₂O₄ හෝ H₂C₂O₄ ප්‍රමාණය ගණනය කර නිවැරදිව කිරා ගන්න. පිරිසිදු හා වියළි ඔරලෝසු වීදුරුවක් භාවිත කිරීමට වග බලා ගන්න. පුනීලයක් භාවිතයෙන් එය 250 cm³ පරිමාමිතික ෆ්ලාස්කුවට මාරු කරන්න. ආසුත ජලය ස්වල්පයක් එක් කර සියලු ලවණ සම්පූර්ණයෙන්ම දිය වන තෙක් කරකවන්න. ඉන් පසු 250 cm³ සලකුණ දක්වා ආසුත ජලය එක් කර ඔක්සලේට් අයනවල 0.050 mol dm⁻³ ද්‍රාවණය සාදා ගන්න.</p>" +
      "<p><b>අනුමාපනය:</b> පිපෙට්ටුවක් භාවිතයෙන් ඔක්සලේට් ද්‍රාවණය 25.00 cm³ අනුමාපන ප්ලාස්කුවට මැන ගන්න. තනුක H₂SO₄ 15 cm³ එක් කරන්න. ද්‍රාවණය උණුසුම් කරන්න. ඉන් පසු බියුරෙට්ටුව KMnO₄ ද්‍රාවණයෙන් පුරවා, අනුමාපන ප්ලාස්කුවේ අන්තර්ගතය තත්පර 30 කට වඩා ස්ථායී රෝස පැහැයක් ගන්නා තෙක් අනුමාපනය කරන්න. මෙම ප්‍රතික්‍රියාව කාමර උෂ්ණත්වයේ දී සෙමින් සිදු වන නිසා KMnO₄ එක් කරන අතරතුර අනුමාපන ප්ලාස්කුවේ අන්තර්ගතය උණුසුම්ව තබා ගැනීමට වග බලා ගන්න. අන්ත ලක්ෂ්‍යවල බියුරෙට්ටු පාඨාංක අතර වෙනස 0.1 cm³ ට අඩු වන තෙක් අනුමාපනය තුන් වරක් නැවත කරන්න. ගණනය සඳහා සාමාන්‍ය පාඨාංකය ගන්න.</p>" +
      "<h4>ප්‍රතිඵල</h4><table><tr><th></th><th>අත්හදා බැලීම 1</th><th>2</th><th>3</th><th>සාමාන්‍යය</th></tr><tr><th>භාවිත වූ KMnO₄ පරිමාව (cm³)</th><td></td><td></td><td></td><td></td></tr></table>" +
      "<h4>ගණනය</h4><p>MnO₄⁻ අයන ද්‍රාවණයේ සාන්ද්‍රණය ගණනය කරන්න.</p>";
  }

  /* ============================================================
     Guides (NIE A/L Chemistry Practical Handbook, Experiments 14 and 19), in Sinhala
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) රසායන විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  function guide14() {
    return SRC + "14</div><h3>KIO₃ හා KI භාවිත කර තයෝසල්ෆේට් ද්‍රාවණයක් ප්‍රමාණීකරණය කිරීම</h3>" +
      "<h4>අරමුණ</h4><p>රෙඩොක්ස් අනුමාපන සිදු කිරීමට අවශ්‍ය දැනුම ලබා දීම.</p>" +
      "<h4>පූර්ව විද්‍යාගාර ප්‍රශ්න</h4><p>1. ප්‍රාථමික සම්මතයක් ලෙස භාවිත කිරීමට සංයෝගයකට තිබිය යුතු අත්‍යවශ්‍ය ලක්ෂණ මොනවා ද?<br>2. ප්‍රාථමික සම්මත ලෙස බහුලව භාවිත වන රසායනික සංයෝග ලැයිස්තුගත කරන්න.</p>" +
      "<h4>හැඳින්වීම</h4><p>ආම්ලික කළ සම්මත පොටෑසියම් අයඩේට් ද්‍රාවණයක දන්නා පරිමාවකට වැඩිපුර පොටෑසියම් අයඩයිඩ් එක් කළ විට නිපදවෙන අයඩින්, සෝඩියම් තයෝසල්ෆේට් ද්‍රාවණයකින් අනුමාපනය කිරීමෙන් එම ද්‍රාවණය පහසුවෙන් ප්‍රමාණීකරණය කළ හැකි ය.</p>" +
      '<div class="eq">IO₃⁻(aq) + 5I⁻(aq) + 6H⁺(aq) → 3I₂(aq) + 3H₂O(l)</div><p>අයඩින් සාමාන්‍යයෙන් පිෂ්ට දර්ශකය ලෙස යොදා ගනිමින් සම්මත සෝඩියම් තයෝසල්ෆේට් ද්‍රාවණයකින් අනුමාපනය කෙරේ:</p><div class="eq">2S₂O₃²⁻(aq) + I₂(aq) → S₄O₆²⁻(aq) + 2I⁻(aq)</div><p>සම්මත පොටෑසියම් අයඩේට් ද්‍රාවණයේ සාන්ද්‍රණය දන්නා නිසා අයඩින් ප්‍රමාණය ගණනය කළ හැකි ය. එය අනුමාපන පාඨාංකය සමඟ සංයෝජනය කිරීමෙන් තයෝසල්ෆේට් ද්‍රාවණයේ සාන්ද්‍රණය ගණනය කළ හැකි ය.</p>' +
      "<h4>උපකරණ හා රසායන ද්‍රව්‍ය</h4><p>අනුමාපන ප්ලාස්කු, වීදුරු කූරු, පුනීලයක්, බියුරෙට්ටුවක්, පිපෙට්ටුවක්, සුදු ටයිලයක්; තනුක H₂SO₄ (1 mol dm⁻³), ජලය, පිෂ්ට දර්ශකය, සම්මත KIO₃ ද්‍රාවණය (0.02 mol dm⁻³), KI ද්‍රාවණය (0.5 mol dm⁻³), Na₂S₂O₃ ද්‍රාවණය (ආසන්න වශයෙන් 0.5 mol dm⁻³).</p>" +
      "<h4>පූර්වෝපාය</h4><p>සම්මත ද්‍රාවණය සාදන විට වියළි KIO₃ භාවිත කිරීමට වග බලා ගන්න.</p>" +
      "<h4>ක්‍රමය</h4><p>• 25 cm³ පිපෙට්ටුව KIO₃ ද්‍රාවණයෙන් සෝදා, KIO₃ ද්‍රාවණය 25.0 cm³ අනුමාපන ප්ලාස්කුවකට මාරු කරන්න.<br>• තනුක සල්ෆියුරික් අම්ලය 20 cm³ ද, ඉන් පසු KI ද්‍රාවණය 10 cm³ ද එක් කරන්න.<br>• බියුරෙට්ටුව Na₂S₂O₃ ද්‍රාවණයෙන් සෝදා සලකුණ දක්වා පුරවන්න.<br>• අනුමාපන ප්ලාස්කුව සුදු පෝසිලේන් ටයිලය මත තබා, අනුමාපන ප්ලාස්කුවේ අන්තර්ගතයේ වර්ණය ලා කහ පැහැ වන තෙක් Na₂S₂O₃ ද්‍රාවණය සෙමින් එක් කරන්න.<br>• පිෂ්ට ද්‍රාවණය බිංදු කිහිපයක් එක් කර තද නිල් වර්ණ ද්‍රාවණයක් සෑදීම නිරීක්ෂණය කරන්න.<br>• ද්‍රාවණය අවර්ණ වන අන්ත ලක්ෂ්‍යය දක්වා Na₂S₂O₃ ද්‍රාවණය බිංදුවෙන් බිංදුව එක් කිරීම කරගෙන යන්න. බියුරෙට්ටු පාඨාංකය සටහන් කර අනුමාපනය තුන් වරක් නැවත කරන්න.</p>" +
      "<h4>ප්‍රතිඵල</h4><table><tr><th></th><th>අත්හදා බැලීම 1</th><th>2</th><th>3</th><th>සාමාන්‍යය</th></tr><tr><th>බියුරෙට්ටු පාඨාංකය (cm³)</th><td></td><td></td><td></td><td></td></tr></table>" +
      "<h4>ගණනය</h4><p>(i) KI, KIO₃ ද්‍රාවණය සමඟ ප්‍රතික්‍රියා කළ විට නිපදවූ I₂ මවුල ගණන ගණනය කරන්න.<br>(ii) අනුමාපනය කළ ද්‍රාවණයේ S₂O₃²⁻ අයන මවුල ගණන ගණනය කරන්න.<br>(iii) ද්‍රාවණයේ S₂O₃²⁻ අයනවල සාන්ද්‍රණය ගණනය කරන්න.</p>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>1. මෙම පරීක්ෂණයේ තනුක H₂SO₄ හි කාර්යය කුමක් ද?<br>2. පිෂ්ට දර්ශකය අන්ත ලක්ෂ්‍යය ආසන්නයේ එක් කරන්නේ ඇයි?<br>3. පිපෙට්ටුව, බියුරෙට්ටුව හා කේතු ප්ලාස්කුව යන අනුමාපන උපකරණ තුනෙන් එහි අඩංගු කළ යුතු ද්‍රාවණයෙන් නොසේදිය යුත්තේ කුමක් ද? හේතු දෙන්න.<br>4. මෙම පරීක්ෂණයට සජලීය KIO₃ භාවිත කළ නොහැක්කේ ඇයි?<br>5. KIO₃ ද්‍රාවණය වෙනුවට අයඩින් ජනනය කිරීමට විකල්ප ක්‍රමයක් දෙන්න.</p>";
  }
  function guide19() {
    return SRC + "19</div><h3>ආම්ලිකෘත පොටෑසියම් පර්මැංගනේට් භාවිතයෙන් ෆෙරස් අයන ද්‍රාවණයක සාන්ද්‍රණය නිර්ණය කිරීම</h3>" +
      "<h4>අරමුණු</h4><p>පහත දෑ පිළිබඳ අවශ්‍ය දැනුම ලබා දීම:<br>1. ස්වයං දර්ශක අනුමාපනය<br>2. පරිමාමිතික ෆ්ලාස්කුවක් භාවිතයෙන් දී ඇති පරිමාවක Fe²⁺ අයන ද්‍රාවණයක් පිළියෙල කිරීම<br>3. රෙඩොක්ස් අනුමාපනය භාවිතයෙන් Fe²⁺ අයන ද්‍රාවණයේ සාන්ද්‍රණය නිර්ණය කිරීම</p>" +
      "<h4>පූර්ව විද්‍යාගාර ප්‍රශ්න</h4><p>1. ජලීය මාධ්‍යයේ Fe³⁺ හා Fe²⁺ අයනවල වර්ණ මොනවා ද?<br>2. විද්‍යාගාරයේ දී 0.02 mol dm⁻³ KMnO₄ ද්‍රාවණයක් 250 cm³ පිළියෙල කරන ආකාරය පැහැදිලි කරන්න.</p>" +
      "<h4>හැඳින්වීම</h4><p>රෙඩොක්ස් අනුමාපනවල වර්ණවත් සංයෝග ඇතුළත් වන විට අනුමාපිතය, අනුමාපකය හෝ එක් විශේෂයක් අන්ත ලක්ෂ්‍යය ලබා ගැනීමට දර්ශකය ලෙස ක්‍රියා කළ හැකි ය. Fe²⁺ අයන MnO₄⁻ අයන ද්‍රාවණයක් සමඟ අනුමාපනය කිරීමේ දී සිදු වන ප්‍රතික්‍රියා පහත දැක්වේ.</p>" +
      '<div class="eq">MnO₄⁻(aq) + 8H⁺(aq) + 5e → Mn²⁺(aq) + 4H₂O(l)<br>Fe²⁺(aq) → Fe³⁺(aq) + e</div><p>අන්ත ලක්ෂ්‍යයේ දී ද්‍රාවණයේ ඇති සියලු Fe²⁺ අයන Fe³⁺ අයන බවට ඔක්සිකරණය වී ඇත. එබැවින් තවදුරටත් KMnO₄ එක් කිරීමෙන් දම් වර්ණයක් ඇති වේ (KMnO₄ හි තනුක ද්‍රාවණවල මෙය රෝස පැහැයක් ලෙස පෙනේ).</p>' +
      "<h4>උපකරණ හා රසායන ද්‍රව්‍ය</h4><p>අනුමාපන ප්ලාස්කු, පරිමාමිතික ෆ්ලාස්කුවක් (100 cm³), බියුරෙට්ටුවක්, පිපෙට්ටුවක්, සුදු පෝසිලේන් ටයිලයක්; FeSO₄ ඝන (නැවුම් ඇසුරුම) / ෆෙරස් ඇමෝනියම් සල්ෆේට්, KMnO₄ ද්‍රාවණය (0.02 mol dm⁻³), H₂SO₄ (2 mol dm⁻³), සාන්ද්‍ර H₃PO₄, ආසුත ජලය.</p>" +
      "<h4>ක්‍රමය</h4><p>• Fe²⁺ අයන ද්‍රාවණය පිළියෙල කිරීම: FeSO₄ 3.5 g පමණ මැන 100 cm³ පරිමාමිතික ෆ්ලාස්කුවකට මාරු කරන්න. සියලු ලවණ සම්පූර්ණයෙන්ම දිය වන තෙක් කරකවමින් 2 mol dm⁻³ H₂SO₄ 50 cm³ කුඩා ප්‍රමාණවලින් එක් කරන්න. ඉන් පසු පරිමාමිතික ෆ්ලාස්කුවේ 100 cm³ සලකුණ දක්වා ආසුත ජලය එක් කර ඒකාකාරව මිශ්‍ර කරන්න.<br>• Fe²⁺ අයන ද්‍රාවණය 25.00 cm³ අනුමාපන ප්ලාස්කුවකට මාරු කරන්න. 2 mol dm⁻³ H₂SO₄ 25 cm³ හා සාන්ද්‍ර H₃PO₄ 5 cm³ එක් කරන්න.<br>• තත්පර 30 කට වඩා ස්ථායී රෝස පැහැයක් අනුමාපන ප්ලාස්කුවේ ද්‍රාවණයට ලැබෙන තෙක් බියුරෙට්ටුවේ ඇති KMnO₄ ද්‍රාවණයෙන් Fe²⁺ අයන අනුමාපනය කරන්න. මෙම අවස්ථාවේ බියුරෙට්ටු පාඨාංකය සටහන් කරන්න.<br>• අන්ත ලක්ෂ්‍යවල බියුරෙට්ටු පාඨාංක අතර වෙනස 0.1 cm³ ට අඩු වන තෙක් පරීක්ෂණය තුන් වරක් නැවත කළ යුතු ය. ඉන් පසු ගණනය සඳහා සාමාන්‍ය පාඨාංකය ගත යුතු ය.</p>" +
      "<h4>ප්‍රතිඵල</h4><table><tr><th></th><th>අත්හදා බැලීම 1</th><th>2</th><th>3</th><th>සාමාන්‍යය</th></tr><tr><th>භාවිත වූ KMnO₄ පරිමාව (cm³)</th><td></td><td></td><td></td><td></td></tr></table>" +
      "<h4>ගණනය</h4><p>(i) මෙම අනුමාපනය සඳහා තුලිත රෙඩොක්ස් ප්‍රතික්‍රියාව ලියන්න.<br>(ii) මෙම අනුමාපනයේ දී භාවිත වූ KMnO₄ මවුල ගණනය කරන්න.<br>(iii) Fe²⁺ අයන ද්‍රාවණයේ සාන්ද්‍රණය ගණනය කරන්න.</p>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>1. FeSO₄ බහාලුම නැවුම් ඇසුරුමක් බව ඔබ දැන ගන්නේ කෙසේ ද?<br>2. Fe²⁺ අයන ද්‍රාවණය පිළියෙල කරන විට තනුක H₂SO₄ එක් කරන්නේ ඇයි?<br>3. මෙම අනුමාපනයේ සාන්ද්‍ර H₃PO₄ හි කාර්යය කුමක් ද?<br>4. මෙම පරීක්ෂණයේ ඇති විය හැකි දෝෂ මූලාශ්‍ර සාකච්ඡා කරන්න.<br>5. මෙම පරීක්ෂණයට අනුව “ස්වයං දර්ශකය” යන පදය පැහැදිලි කරන්න.<br>6. Fe²⁺ හා Fe³⁺ අයන මිශ්‍රණයක එක් එක් විශේෂයේ සාන්ද්‍රණය සෙවීමට මෙම පරීක්ෂණය වෙනස් කරන්නේ කෙසේ ද?</p>";
  }
})();
