/* Lumen Practicals · Physics · Experiments 22 and 23 (NIE A/L Physics Practical Handbook)
   22: Atmospheric pressure with the Quill tube (Boyle's law): (H + x·h/L)·l = constant.
   23: Volume and temperature of a gas at constant pressure (Charles' law): l ∝ T.

   22 is exact Boyle's law with the thread's weight component; 23 heats the water with a simple
   heat balance and lets the trapped air lag behind it, so readings must be taken when it is steady. */
(function () {
  "use strict";
  const PX = window.PX;
  const D2R = Math.PI / 180;
  const f1 = x => x.toFixed(1), f3 = x => x.toFixed(3), f4 = x => x.toFixed(4);
  const slider = (id, label, min, max, step, val, ends) => '<div class="px-slider"><label><span>' + (ends ? ends[0] : "") + "</span><span>" + label + "</span><span>" + (ends ? ends[1] : "") + '</span></label><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"></div>';

  function room(ctx) {
    const T = ctx.THREE, st = ctx.stage, kit = PX.kit(T), scene = st.scene;
    const benchTex = kit.canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#cfd5dc"; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = "rgba(40,50,60," + Math.random() * .05 + ")"; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
    benchTex.wrapS = benchTex.wrapT = T.RepeatWrapping; benchTex.repeat.set(5, 3);
    const bench = new T.Mesh(new T.BoxGeometry(200, 2, 70), new T.MeshStandardMaterial({ map: benchTex, roughness: .55 }));
    bench.position.set(40, -1, 0); scene.add(bench);
    const wall = new T.Mesh(new T.PlaneGeometry(260, 140), new T.MeshStandardMaterial({ color: 0xe8ebf0, roughness: .9 }));
    wall.position.set(40, 60, -30); scene.add(wall);
    return { T, st, kit, scene, metal: new T.MeshStandardMaterial({ color: 0x9aa3ad, metalness: .85, roughness: .3 }), dark: new T.MeshStandardMaterial({ color: 0x2b3038, metalness: .5, roughness: .5 }),
      glass: op => new T.MeshPhysicalMaterial({ color: 0xf2fbff, transparent: true, opacity: op || .25, roughness: .04, envMapIntensity: 1.8, clearcoat: 1, side: T.DoubleSide, depthWrite: false }),
      mercury: new T.MeshStandardMaterial({ color: 0xd8dde3, metalness: 1, roughness: .12, envMapIntensity: 2 }) };
  }
  function scaleTex(kit, cm, labelEvery) {
    return kit.canvasTex(2048, 96, (g, w, h) => {
      g.fillStyle = "#efe6cc"; g.fillRect(0, 0, w, h); g.fillStyle = "#1d1d1d";
      const n = cm * 10;
      for (let i = 0; i <= n; i++) { const x = 4 + i * (w - 8) / n, l = i % 100 === 0 ? 46 : i % 10 === 0 ? 30 : i % 5 === 0 ? 20 : 11; g.fillRect(x, 0, i % 10 ? 1 : 2, l); if (i % (labelEvery * 10) === 0) { g.font = "bold 22px sans-serif"; g.textAlign = "center"; g.fillText(String(i / 10), x, 76); } }
    });
  }

  /* ============================================================
     22 Quill tube
     ============================================================ */
  PX.register({ id: "quill22", guide: guide22, build: build22 });

  function build22(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-quill", null);
    if (!d) { d = { Hp: 75.6 + Math.random() * .9, x: 10.0, L: 100.0, l0: 38 + Math.random() * 4 }; PX.store.set("px-quill", d); }
    const C = d.Hp * d.l0;                                         // (H + x sinθ) l = C  (cm Hg · cm)
    const lOf = th => C / (d.Hp + d.x * Math.sin(th * D2R));
    const S = { th: 0 };
    // the tube on its metre-ruler strip, hinged at the closed end on the table
    const arm = new T.Group(); arm.position.set(0, 0, 0); R.scene.add(arm);
    const strip = new T.Mesh(new T.BoxGeometry(d.L, .4, 3), new T.MeshStandardMaterial({ map: scaleTex(R.kit, 100, 10), roughness: .6 }));
    strip.position.set(d.L / 2, .2, 0); arm.add(strip);
    const tube = new T.Mesh(new T.CylinderGeometry(.42, .42, d.L, 16, 1, true), R.glass(.3)); tube.rotation.z = Math.PI / 2; tube.position.set(d.L / 2, 1.0, .6); tube.renderOrder = 6; arm.add(tube);
    const cap = new T.Mesh(new T.SphereGeometry(.42, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), R.glass(.35)); cap.rotation.z = Math.PI / 2; cap.position.set(0, 1.0, .6); arm.add(cap);
    const air = new T.Mesh(new T.CylinderGeometry(.3, .3, 1, 12), new T.MeshBasicMaterial({ color: 0xbfe3ff, transparent: true, opacity: .25, depthWrite: false })); air.rotation.z = Math.PI / 2; air.renderOrder = 4; arm.add(air);
    const hg = new T.Mesh(new T.CylinderGeometry(.33, .33, d.x, 16), R.mercury); hg.rotation.z = Math.PI / 2; arm.add(hg);
    [20, 50, 80].forEach(x => { const band = new T.Mesh(new T.TorusGeometry(1.7, .12, 6, 20), new T.MeshStandardMaterial({ color: 0x8b5e34, roughness: .8 })); band.rotation.y = Math.PI / 2; band.scale.set(1, .55, 1); band.position.set(x, .6, .3); arm.add(band); });
    // clamp stand that holds the tube near its upper end
    const stand = new T.Group(); R.scene.add(stand);
    const base = new T.Mesh(new T.BoxGeometry(14, .8, 12), R.dark); base.position.set(0, .4, -8); stand.add(base);
    const rod = new T.Mesh(new T.CylinderGeometry(.5, .5, 80, 14), R.metal); rod.position.set(0, 40, -10); stand.add(rod);
    const boss = new T.Mesh(new T.BoxGeometry(1.8, 1.8, 1.8), R.dark); stand.add(boss);
    const clampArm = new T.Mesh(new T.CylinderGeometry(.3, .3, 10, 10), R.metal); clampArm.rotation.x = Math.PI / 2; stand.add(clampArm);
    // a vertical metre ruler to measure h
    const vr = new T.Mesh(new T.BoxGeometry(100, .3, 3), new T.MeshStandardMaterial({ map: scaleTex(R.kit, 100, 10), roughness: .6 }));
    vr.rotation.z = Math.PI / 2; vr.position.set(0, 50, 6); R.scene.add(vr);
    const vfoot = new T.Mesh(new T.BoxGeometry(6, .8, 6), R.dark); vfoot.position.set(0, .4, 6); R.scene.add(vfoot);
    const hLine = new T.Mesh(new T.BoxGeometry(1, .08, .08), new T.MeshBasicMaterial({ color: 0xd61f45 })); R.scene.add(hLine);
    const lbl = { h: st.label("h", new T.Vector3(), "tag"), l: st.label("l", new T.Vector3(), "tag"), x: st.label("x", new T.Vector3(), "tag") };
    const o = st.orbit;
    const VIEWS = { all: st.camera.aspect < .9 ? { theta: .9, phi: 1.14, dist: 125, target: new T.Vector3(40, 16, 0) } : { theta: .45, phi: 1.1, dist: 165, target: new T.Vector3(45, 28, 0) }, thread: { theta: .2, phi: 1.2, dist: 45, target: new T.Vector3(40, 10, 0) } };
    o.minDist = 15; o.maxDist = 280; o.panLimit = 80; Object.assign(o, VIEWS.all); o.target.copy(VIEWS.all.target); o.apply();
    st.panCenter = new T.Vector3(45, 25, 0);
    ctx.views([["all", "සියල්ල"], ["thread", "රසදිය කඳ"]], "all", k => { const v = Object.assign({}, VIEWS[k]); if (k === "thread") { const l = lOf(S.th), c = Math.cos(S.th * D2R), s = Math.sin(S.th * D2R); v.target = new T.Vector3((l + d.x / 2) * c, (l + d.x / 2) * s + 1, 0); } st.fly(v); });

    function update() {
      const th = S.th * D2R, c = Math.cos(th), s = Math.sin(th), l = lOf(S.th);
      arm.rotation.z = th;
      air.scale.y = l; air.position.set(l / 2, 1.0, .6);
      hg.position.set(l + d.x / 2, 1.0, .6);
      const hold = 82, hx = hold * c, hy = hold * s + 1;
      stand.position.set(hx, 0, 0); boss.position.set(0, Math.max(3, hy), -10); clampArm.position.set(0, Math.max(3, hy), -5);
      const top = d.L * s;
      vr.position.set(d.L * c + 4, 50, 6); vfoot.position.set(d.L * c + 4, .4, 6);
      hLine.position.set(d.L * c + 2, top + .2, 3); hLine.scale.x = 5;
      lbl.h.set(new T.Vector3(d.L * c + 7, top / 2, 6)); lbl.l.set(new T.Vector3((l / 2) * c, (l / 2) * s + 3.5, 0)); lbl.x.set(new T.Vector3((l + d.x / 2) * c, (l + d.x / 2) * s + 3.5, 0));
      const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout();
      st.invalidate();
    }
    const hNow = () => d.L * Math.sin(S.th * D2R);
    const readout = () => '<div><small>h (මේසයේ සිට නළයේ ඉහළ කෙළවරට)</small><b>' + f1(hNow()) + ' cm</b></div><div><small>l (වායු කඳේ දිග)</small><b>' + f1(lOf(S.th)) + " cm</b></div>";

    let step = 1, justAdded = 0;
    const TOTAL = 2;
    function results() {
      const rows = ctx.results.all(), pts = rows.map(r => [r.h, 1 / r.l]);
      const fit = pts.length >= 3 ? PX.ui.linfit(pts) : null, Hm = fit ? fit.c / fit.m * d.x / d.L : null;
      return '<div class="px-tbl"><h4>22.1 වගුව' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" +
        (rows.length ? '<div class="px-tw"><table><thead><tr><th>#</th><th>h / cm</th><th>l / cm</th><th>1/l / cm⁻¹</th></tr></thead><tbody>' +
          rows.map((r, i) => "<tr" + (justAdded === r.ts ? ' class="new"' : "") + "><td>" + (i + 1) + "</td><td>" + f1(r.h) + "</td><td>" + f1(r.l) + "</td><td>" + f4(1 / r.l) + "</td></tr>").join("") + "</tbody></table></div>" +
          '<div class="px-empty" style="text-align:left">රසදිය පටියේ දිග x = ' + f1(d.x) + " cm &nbsp;·&nbsp; නළයේ දිග L = " + f1(d.L) + " cm</div>"
          : '<div class="px-empty">ආනතිය වෙනස් කරමින් h හා l පාඨාංක යුගල හයක් ගන්න.</div>') + "</div>" +
        (pts.length >= 2 ? '<div class="px-graph"><h4>1/l එදිරියෙන් h</h4><canvas id="pxPlot" width="640" height="440"></canvas>' +
          (fit ? "<p>අනුක්‍රමණය = " + fit.m.toExponential(3) + " cm⁻², අන්තඃඛණ්ඩය = " + f4(fit.c) + " cm⁻¹<br>H = (අන්තඃඛණ්ඩය / අනුක්‍රමණය) × x / L = <b class=\"px-good\">" + f1(Hm) + " cm Hg</b>" +
            (rows.length >= 6 ? " · සම්මත වායුපීඩනමානයේ අගය " + f1(d.Hp) + " cm Hg (ප්‍රතිශත දෝෂය " + (Math.abs(Hm - d.Hp) / d.Hp * 100).toFixed(1) + "%)" : "") + "</p>" : "") + "</div>" : "");
    }
    function render() {
      const h = step === 1 ? ui.step(1, TOTAL, "ආනතිය වෙනස් කරමින් පාඨාංක",
        "නළයේ සංවෘත කෙළවර මේසය මත සිටින සේ, නළය තිරසට ආනතව ආධාරකයට සවි කර ඇත. මේසයේ සිට නළයේ ඉහළ කෙළවරට උස h ද, වායු කඳේ දිග l ද මැන සටහන් කරන්න. ආධාරකය සකසා ආනතිය වෙනස් කරමින් h හි අගයන් හයක් සඳහා අනුරූප l අගයන් ලබා ගන්න.",
        slider("pxTh", "නළයේ ආනතිය", 0, 70, .5, S.th, ["තිරස්", "සිරස් දෙසට"]) +
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">h හා l සටහන් කරන්න</button></div>')
        : ui.step(2, TOTAL, "ප්‍රස්තාරය හා H", "h ට එදිරිව 1/l ප්‍රස්තාරය ඇඳ අනුක්‍රමණය හා අන්තඃඛණ්ඩය සොයා, H = (අන්තඃඛණ්ඩය / අනුක්‍රමණය) × (x / L) ලෙස වායුගෝලීය පීඩනය ගණනය කරන්න.",
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxMore">තවත් පාඨාංක ගන්න</button></div>');
      ctx.pane.innerHTML = h + results(); justAdded = 0; wire();
      const rows = ctx.results.all();
      PX.ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: rows.map(r => [r.h, 1 / r.l]), color: "#4b5bff", fit: "line" }], xLabel: "h / cm", yLabel: "1/l / cm⁻¹", xRange: [0, 100], yRange: [0, Math.max(.035, ...rows.map(r => 1 / r.l)) * 1.15] });
    }
    function wire() {
      const pane = ctx.pane, on = (id, fn) => { const b = pane.querySelector(id); if (b) b.onclick = fn; };
      on("#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      const s = pane.querySelector("#pxTh"); if (s) s.oninput = () => { S.th = +s.value; update(); };
      on("#pxRec", () => {
        const rows = ctx.results.all(), h = Math.round(hNow() * 10) / 10;
        if (rows.some(r => Math.abs(r.h - h) < 4)) { ctx.hint("මෙම h අගයට ආසන්න පාඨාංකයක් දැනටමත් ඇත. ආනතිය තවත් වෙනස් කරන්න.", 2800); return; }
        const ts = Date.now(); ctx.results.add({ h, l: Math.round(lOf(S.th) * 10) / 10, ts }); justAdded = ts;
        if (ctx.results.all().length >= 6) step = 2;
        render();
      });
      on("#pxMore", () => { step = 1; render(); });
    }
    update(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     23 Charles' law
     ============================================================ */
  PX.register({ id: "charles23", guide: guide23, build: build23 });

  function build23(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-charles", null);
    if (!d) { d = { t0: 29 + Math.random() * 2, l0: 11.5 + Math.random() }; PX.store.set("px-charles", d); }
    const lOf = ta => d.l0 * (ta + 273.15) / (d.t0 + 273.15);
    const S = { tw: d.t0, ta: d.t0, burner: false, stir: 0, speed: 1, last: d.t0 };
    // tripod, gauze, burner
    const tripod = new T.Group(); R.scene.add(tripod);
    [0, 120, 240].forEach(a => { const leg = new T.Mesh(new T.CylinderGeometry(.35, .35, 18, 8), R.metal); const r = 6, x = Math.cos(a * D2R) * r, z = Math.sin(a * D2R) * r; leg.position.set(x * .8, 9, z * .8); leg.rotation.z = -Math.cos(a * D2R) * .18; leg.rotation.x = Math.sin(a * D2R) * .18; tripod.add(leg); });
    const ring = new T.Mesh(new T.TorusGeometry(6, .4, 8, 24), R.metal); ring.rotation.x = Math.PI / 2; ring.position.y = 18; tripod.add(ring);
    const gauze = new T.Mesh(new T.BoxGeometry(14, .2, 14), new T.MeshStandardMaterial({ color: 0x8c8f94, metalness: .6, roughness: .6 })); gauze.position.y = 18.3; tripod.add(gauze);
    const burner = new T.Group(); R.scene.add(burner);
    const bBase = new T.Mesh(new T.CylinderGeometry(3, 3.4, 1.2, 20), R.dark); bBase.position.y = .6; burner.add(bBase);
    const bTube = new T.Mesh(new T.CylinderGeometry(.9, 1, 9, 16), R.metal); bTube.position.y = 5.7; burner.add(bTube);
    const flameMat = new T.MeshBasicMaterial({ color: 0x5a8dff, transparent: true, opacity: .75, depthWrite: false, blending: T.AdditiveBlending });
    const flame = new T.Mesh(new T.ConeGeometry(1.1, 5, 16, 1, true), flameMat); flame.position.y = 12.6; flame.visible = false; burner.add(flame);
    const flame2 = new T.Mesh(new T.ConeGeometry(.6, 2.6, 12, 1, true), new T.MeshBasicMaterial({ color: 0xa8d8ff, transparent: true, opacity: .9, depthWrite: false, blending: T.AdditiveBlending })); flame2.position.y = 11.6; flame2.visible = false; burner.add(flame2);
    // tall beaker of water
    const BR = 5, BH = 30, by = 18.4;
    const bprof = [[0, .05], [BR - .1, .05], [BR, .2], [BR, BH], [BR + .3, BH + .3]].map(p => new T.Vector2(p[0], p[1]));
    const beaker = new T.Mesh(new T.LatheGeometry(bprof, 40), R.glass(.18)); beaker.position.y = by; beaker.renderOrder = 7; R.scene.add(beaker);
    const water = new T.Mesh(new T.CylinderGeometry(BR - .08, BR - .08, BH - 4, 40), PX.kit(T).liquidFx(new T.MeshPhysicalMaterial({ color: 0xc4e3ff, transparent: true, opacity: .32, roughness: .05, depthWrite: false, side: T.DoubleSide }))); water.position.y = by + (BH - 4) / 2 + .1; water.renderOrder = 3; R.scene.add(water);
    // the scale, the tube (closed end at the bottom, at the scale's zero), the thermometer and a stirrer
    const sc = new T.Mesh(new T.BoxGeometry(30, .3, 1.8), new T.MeshStandardMaterial({ map: scaleTex(R.kit, 30, 5), roughness: .6 }));
    sc.rotation.z = Math.PI / 2; sc.position.set(-1.2, by + 1.5 + 15, 0); R.scene.add(sc);
    const tube = new T.Mesh(new T.CylinderGeometry(.28, .28, 31, 12, 1, true), R.glass(.35)); tube.position.set(-.4, by + 1.5 + 15.5, .6); tube.renderOrder = 6; R.scene.add(tube);
    const hgI = new T.Mesh(new T.CylinderGeometry(.22, .22, 1.6, 12), R.mercury); R.scene.add(hgI);
    const airC = new T.Mesh(new T.CylinderGeometry(.2, .2, 1, 10), new T.MeshBasicMaterial({ color: 0xbfe3ff, transparent: true, opacity: .4, depthWrite: false })); airC.renderOrder = 4; R.scene.add(airC);
    const thermo = new T.Group(); thermo.position.set(1.6, by + 1.5, .6); R.scene.add(thermo);
    const tGlass = new T.Mesh(new T.CylinderGeometry(.32, .32, 34, 12), R.glass(.35)); tGlass.position.y = 17 + 3; tGlass.renderOrder = 6; thermo.add(tGlass);
    const bulb = new T.Mesh(new T.SphereGeometry(.5, 12, 10), new T.MeshStandardMaterial({ color: 0xc81e1e, roughness: .3 })); bulb.position.y = 3; thermo.add(bulb);
    const tLiq = new T.Mesh(new T.CylinderGeometry(.12, .12, 1, 8), new T.MeshBasicMaterial({ color: 0xd62828 })); thermo.add(tLiq);
    const stirrer = new T.Group(); R.scene.add(stirrer);
    const sRod = new T.Mesh(new T.CylinderGeometry(.15, .15, 34, 8), R.glass(.6)); sRod.position.y = by + 18; stirrer.add(sRod);
    const sRing = new T.Mesh(new T.TorusGeometry(3.4, .14, 6, 24), R.glass(.6)); sRing.rotation.x = Math.PI / 2; stirrer.add(sRing);
    stirrer.position.set(0, 0, 0);
    // clamp stand holding the scale
    const cst = new T.Group(); R.scene.add(cst);
    const cBase = new T.Mesh(new T.BoxGeometry(14, .8, 10), R.dark); cBase.position.set(-14, .4, -6); cst.add(cBase);
    const cRod = new T.Mesh(new T.CylinderGeometry(.5, .5, 70, 14), R.metal); cRod.position.set(-18, 35, -8); cst.add(cRod);
    const cArm = new T.Mesh(new T.CylinderGeometry(.3, .3, 17, 10), R.metal); cArm.rotation.z = Math.PI / 2; cArm.position.set(-9.5, by + 34, -8); cst.add(cArm);
    const cArm2 = new T.Mesh(new T.CylinderGeometry(.3, .3, 8, 10), R.metal); cArm2.rotation.x = Math.PI / 2; cArm2.position.set(-1.2, by + 34, -4); cst.add(cArm2);
    const lblT = st.label("උෂ්ණත්වමානය", new T.Vector3(3.2, by + 39, .6), "tag"), lblL = st.label("l", new T.Vector3(), "tag");
    const o = st.orbit;
    const VIEWS = { all: { theta: .4, phi: 1.12, dist: st.camera.aspect < .9 ? 115 : 92, target: new T.Vector3(0, 30, 0) }, scale: { theta: .05, phi: 1.5, dist: 26, target: new T.Vector3(0, by + 10, 0) } };
    o.minDist = 12; o.maxDist = 200; o.panLimit = 40; Object.assign(o, VIEWS.all); o.target.copy(VIEWS.all.target); o.apply();
    st.panCenter = new T.Vector3(0, 30, 0);
    ctx.views([["all", "සියල්ල"], ["scale", "පරිමාණය"]], "all", k => st.fly(VIEWS[k]));

    function visuals() {
      const l = lOf(S.ta), y0 = by + 1.5;
      airC.scale.y = l; airC.position.set(-.4, y0 + l / 2, .6);
      hgI.position.set(-.4, y0 + l + .8, .6);
      const tl = Math.max(.2, (S.tw / 110) * 30); tLiq.scale.y = tl; tLiq.position.y = 3 + tl / 2;
      lblL.set(new T.Vector3(-3.6, y0 + l / 2, .6));
      flame.visible = flame2.visible = S.burner;
      water.material.color.setHSL(.56, .55, .86 - Math.max(0, S.tw - 30) * .0012);
      const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout();
      st.invalidate();
    }
    const readT = () => Math.round(S.tw * 2) / 2, readL = () => Math.round(lOf(S.ta) * 10) / 10;
    const readout = () => '<div><small>උෂ්ණත්වමානය θ</small><b>' + readT().toFixed(1) + ' °C</b></div><div><small>වායු කඳේ දිග l</small><b>' + readL().toFixed(1) + " cm</b></div><div><small>දාහකය</small><b>" + (S.burner ? "දැල්වී ඇත" : "ඉවත් කර ඇත") + "</b></div>";
    // the heat balance: the burner heats the water, the water loses a little heat, the air follows the water
    st.tick(dt => {
      const s = dt / 1000 * S.speed;
      const heat = S.burner ? .55 : 0, loss = .004 * (S.tw - d.t0);
      S.tw += (heat - loss) * s;
      const k = .06 + (S.stir > 0 ? .4 : 0);
      S.ta += (S.tw - S.ta) * Math.min(1, k * s);
      if (S.stir > 0) { S.stir -= dt / 1000; stirrer.position.y = Math.sin(performance.now() / 120) * 2.5; } else stirrer.position.y = 0;
      sRing.position.y = by + 4 + stirrer.position.y * 0;
      visuals();
      return true;
    });

    let justAdded = 0;
    function results() {
      const rows = ctx.results.all(), pts = rows.map(r => [r.th + 273, r.l]);
      const fit = pts.length >= 3 ? PX.ui.linfit(pts) : null;
      return '<div class="px-tbl"><h4>23.1 වගුව' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" +
        (rows.length ? '<div class="px-tw"><table><thead><tr><th>#</th><th>θ / °C</th><th>T / K</th><th>l / cm</th></tr></thead><tbody>' +
          rows.map((r, i) => "<tr" + (justAdded === r.ts ? ' class="new"' : "") + "><td>" + (i + 1) + "</td><td>" + r.th.toFixed(1) + "</td><td>" + (r.th + 273).toFixed(1) + "</td><td>" + r.l.toFixed(1) + "</td></tr>").join("") + "</tbody></table></div>"
          : '<div class="px-empty">සෑම 10 °C පමණ උෂ්ණත්ව වැඩිවීමකට පසු θ හා l සටහන් කරන්න.</div>') + "</div>" +
        (pts.length >= 2 ? '<div class="px-graph"><h4>l එදිරියෙන් T</h4><canvas id="pxPlot" width="640" height="440"></canvas>' +
          (fit ? "<p>සරල රේඛාව T අක්ෂය හමු වන්නේ T ≈ " + (-fit.c / fit.m).toFixed(0) + " K හි දී (අන්තඃඛණ්ඩය " + fit.c.toFixed(2) + " cm). රේඛාව මූල ලක්ෂ්‍යය ආසන්නයෙන් යන නිසා <b class=\"px-good\">l ∝ T, එනම් නියත පීඩනයේ දී V ∝ T</b> වේ.</p>" : "") + "</div>" : "");
    }
    function render() {
      const n = ctx.results.all().length;
      const h = ui.step(1, 1, "රත් කරමින් පාඨාංක ගැනීම",
        "ජලය මන්ථනය කරමින් බීකරය රත් කරන්න. උෂ්ණත්වය 10 °C පමණ වැඩි වූ විට දාහකය ඉවත් කර, ජලය කලතා, උෂ්ණත්වමානයේ පාඨාංකය නියතව තිබෙන අතර රසදිය දණ්ඩ නිශ්චල වූ විට θ හා l සටහන් කරන්න. මෙසේ පාඨාංක යුගල හයක් ලබා ගන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" +
        '<div class="px-chips">' + [1, 5, 10].map(sp => '<button type="button" class="px-chip" data-sp="' + sp + '" aria-pressed="' + (sp === S.speed) + '">×' + sp + "</button>").join("") + "</div>" +
        '<div class="px-row"><button type="button" class="px-btn ' + (S.burner ? "warn" : "") + ' wide" id="pxBurn">' + (S.burner ? "දාහකය ඉවත් කරන්න" : "දාහකය දල්වා රත් කරන්න") + '</button><button type="button" class="px-btn wide" id="pxStir">කලතන්න</button></div>' +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">θ හා l සටහන් කරන්න (' + n + ")</button></div>");
      ctx.pane.innerHTML = h + results(); justAdded = 0; wire();
      const rows = ctx.results.all();
      PX.ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: rows.map(r => [r.th + 273, r.l]), color: "#e8590c", fit: "line" }], xLabel: "T / K", yLabel: "l / cm", xRange: [0, 400], yRange: [0, d.l0 * 1.35] });
    }
    function wire() {
      const pane = ctx.pane, on = (id, fn) => { const b = pane.querySelector(id); if (b) b.onclick = fn; };
      on("#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      pane.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => { S.speed = +b.dataset.sp; render(); });
      on("#pxBurn", () => { S.burner = !S.burner; if (!S.burner) ctx.hint("ජලය කලතා, පාඨාංකය නියත වන තුරු රැඳී සිටින්න", 2600); render(); });
      on("#pxStir", () => { S.stir = 3; });
      on("#pxRec", () => {
        if (S.burner) { ctx.hint("පළමුව දාහකය ඉවත් කරන්න", 2400); return; }
        if (Math.abs(S.tw - S.ta) > .35) { ctx.hint("රසදිය දණ්ඩ තවම චලනය වෙයි. ජලය කලතා නියත වන තුරු රැඳී සිටින්න.", 3000); return; }
        const rows = ctx.results.all(), th = readT();
        if (rows.some(r => Math.abs(r.th - th) < 5)) { ctx.hint("තවත් 10 °C පමණ රත් කර ඊළඟ පාඨාංකය ගන්න", 2600); return; }
        const ts = Date.now(); ctx.results.add({ th, l: readL(), ts }); justAdded = ts; render();
      });
    }
    visuals(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     Guides (NIE A/L Physics Practical Handbook, Experiments 22 and 23)
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) භෞතික විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  function guide22() {
    return SRC + "22</div><h3>ක්විල් නළය භාවිතයෙන් වායුගෝලීය පීඩනය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>ක්විල් නළයක් (රසදිය පටියකින් වියළි වාතය කඳක් සිර කළ සිහින් වීදුරු නළයක්), මීටර කෝදුවක් සහ ආධාරකයක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>h — මේසයේ සිට නළයේ ඉහළ කෙළවරට සිරස් උස; l — වායු කඳේ දිග; L — නළයේ දිග; A — නළයේ අභ්‍යන්තර හරස්කඩ වර්ගඵලය; x — රසදිය පටියේ දිග; ρ — රසදියේ ඝනත්වය; H — වායුගෝලීය පීඩනය (cm Hg).</p>" +
      "<p>බොයිල් නියමයට අනුව p = k/V, එනම් (H + x sinθ)ρg = k / (A l). sinθ = h/L නිසා,</p>" +
      '<div class="eq">1/l = (A x ρ g / k L) h + (A H ρ g / k)</div>' +
      '<div class="eq">h ට එදිරිව 1/l ප්‍රස්තාරයේ: H = (අන්තඃඛණ්ඩය / අනුක්‍රමණය) × (x / L)</div>' +
      "<h4>ක්‍රමය</h4><p>22.1 රූපයේ දැක්වෙන පරිදි නළයේ සංවෘත කෙළවර තිරස් මේසය මත සිටින සේ නළය තිරසට ආනත වන පරිදි ආධාරකයකට සවි කරන්න. මේසයේ සිට නළයේ ඉහළ කෙළවරට ඇති උස h ද වායු කඳේ දිග l ද මැන සටහන් කර ගන්න. ආධාරකය සකසා ආනතිය වෙනස් කරමින් h හි අගයන් හයක් සඳහා අනුරූප l හි අගයන් මැන පාඨාංක පහත දැක්වෙන වගුවේ සටහන් කර ගන්න. රසදිය පටියේ දිග x ද නළයේ දිග L ද මැන සටහන් කර ගන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>h (cm)</th><th>l (cm)</th><th>1/l (cm⁻¹)</th></tr><tr><td></td><td></td><td></td></tr></table>" +
      "<p>රසදිය පටියේ දිග x = ……… cm &nbsp; · &nbsp; නළයේ දිග L = ……… cm</p>" +
      "<p>h ට එදිරිව 1/l ප්‍රස්තාරය ඇඳ අනුක්‍රමණය ගණනය කර අන්තඃඛණ්ඩය ලබා ගෙන සිද්ධාන්තයට අනුව H ගණනය කරන්න.</p>" +
      "<h4>නිගමනය</h4><p>පරීක්ෂණයෙන් ලබා ගත් ප්‍රතිඵලය අනුව H හි අගය නිගමනය කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>වායුගෝලීය පීඩනය වායුපීඩනමානයෙන් ලබා ගෙන ඔබට ලැබුණු අගයේ ප්‍රතිශත දෝෂය ගණනය කරන්න.</p>" +
      "<h4>සටහන</h4><ul><li>ක්විල් නළය සකස් කර ගැනීම සඳහා මීටරයක් පමණ දිග, දෙකෙළවර විවෘත, අභ්‍යන්තර විෂ්කම්භය 2 mm පමණ වූ සිහින් වීදුරු නළයක් ගෙන 10 cm පමණ දිග රසදිය පටක් ඇතුළු කරන්න. නළය තිරස්ව තබා රසදිය පට නළයේ මැදට එන පරිදි සකස් කර නළයේ එක් කෙළවරක් බන්සන් දාහකයට අල්ලා නළය කරකවමින් සංවෘත කරන්න. සංවෘත කෙළවර මීටර කෝදුවක ශූන්‍ය සලකුණේ පිහිටන සේ නළය මීටර කෝදුව මත තබා රබර් පටිවලින් එයට සවි කරන්න.</li>" +
      "<li>නළයේ විවෘත කෙළවර පහළට සිටින සේ තබා h හි ඍණ අගයන් සඳහා ද පාඨාංක ලබා ගත හැකි ය.</li>" +
      "<li>පරීක්ෂණයේ ප්‍රතිඵල අනුව අපේක්ෂා කළ ආකාරයේ සරල රේඛාවක් ලැබේ නම්, ප්‍රස්තාරය ඇඳීම සඳහා යොදා ගත් සමීකරණය ගොඩනැඟීමට භාවිත කළ සම්බන්ධය (බොයිල් නියමය) සත්‍ය බව ද ඉන් තහවුරු වේ.</li></ul>";
  }
  function guide23() {
    return SRC + "23</div><h3>නියත පීඩනයේ දී වායුවක පරිමාව හා උෂ්ණත්වය අතර සම්බන්ධතාව සත්‍යාපනය කිරීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>රසදිය දණ්ඩකින් සිර කළ වියළි වා කඳක් සහිත, එක් කෙළවරක් සංවෘත තුනී බිත්ති සහිත පටු ඒකාකාර වීදුරු නළයක්, (0 – 100) °C උෂ්ණත්වමානයක්, ජලය සහිත උස බීකරයක්, මන්ථයක්, තෙපාවක්, කම්බි දැලක්, බන්සන් දාහකයක්, කලම්ප ආධාරකයක්, රබර් පටි කිහිපයක් සහ මිලිමීටරවලින් ක්‍රමාංකිත පරිමාණයක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>23.1 රූපයේ දැක්වෙන නළය තුළ සිර වී ඇති වායුවේ පරිමාව V ද, එම වායුවේ කෙල්වින් උෂ්ණත්වය T ද නම්, චාල්ස් නියමයට අනුව නියත පීඩනයේ ඇති අචල වායු ස්කන්ධයක,</p>" +
      '<div class="eq">V ∝ T &nbsp;⇒&nbsp; V = kT</div><p>වායු කඳේ දිග l ද, නළයේ අභ්‍යන්තර හරස්කඩ වර්ගඵලය A ද නම්, V = lA, එබැවින්</p><div class="eq">l = (k / A) T</div>' +
      "<p>T ට එදිරිව l ප්‍රස්තාරය මූල ලක්ෂ්‍යය හරහා යන සරල රේඛාවක් නම්, වායුවක පරිමාව හා උෂ්ණත්වය අතර සම්බන්ධතාව සත්‍යාපනය වේ.</p>" +
      "<h4>ක්‍රමය</h4><p>උෂ්ණත්වමානයේ බල්බය සිහින් නළයේ වායු කඳේ මැද කොටසෙහි පිහිටන පරිදි ද, නළයේ සංවෘත කෙළවර පරිමාණයේ ශූන්‍යය හා සමපාත වන පරිදි ද උෂ්ණත්වමානය හා නළය පරිමාණයට සවි කරන්න. 23.1 රූපයේ දැක්වෙන පරිදි උපකරණ අටවා උෂ්ණත්වමානයේ පාඨාංකයත් වායු කඳේ දිගත් සටහන් කර ගන්න. ජලය හොඳින් මන්ථනය කරමින් බීකරය රත් කරන්න. උෂ්ණත්වය 10 °C කින් පමණ වැඩි වූ පසු දාහකය ඉවත් කර ජලය කලතා උෂ්ණත්වමානයේ පාඨාංකය නියතව තබා ගෙන, රසදිය දණ්ඩ නිශ්චල වූ විට නැවත උෂ්ණත්වමානයේ පාඨාංකයත් වායු කඳේ දිගත් සටහන් කර ගන්න. ඉන් පසු නැවතත් බීකරය තුළ ඇති ජලය රත් කර මන්ථනය කරමින් එහි උෂ්ණත්වය 10 °C ප්‍රමාණවලින් නංවමින් පාඨාංක හයක් මේ ආකාරයට ලබා ගන්න. පාඨාංක 23.1 වගුවේ සටහන් කර ගන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>උෂ්ණත්වය θ (°C)</th><td></td></tr><tr><th>උෂ්ණත්වය T (K)</th><td></td></tr><tr><th>වායු කඳේ දිග l (cm)</th><td></td></tr></table><p>T ට එදිරිව l ප්‍රස්තාරගත කරන්න.</p>" +
      "<h4>නිගමනය</h4><p>ප්‍රස්තාරයට අනුව නියත පීඩනයේ දී වායුවක පරිමාව හා උෂ්ණත්වය අතර සම්බන්ධතාව නිගමනය කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>ප්‍රතිඵල වඩාත් නිවැරදි කර ගැනීම සඳහා මෙහි දී ගෙන ඇති ක්‍රියාමාර්ග පරීක්ෂණය කෙරෙහි බලපාන අන්දම සාකච්ඡා කරන්න.</p>" +
      "<h4>සටහන</h4><ul><li>උෂ්ණත්වය ඉහළ යන අවස්ථාවේ දීත්, උෂ්ණත්වය පහළ බසින අවස්ථාවේ දීත් යන දෙවතාවේ දී ම වායු කඳේ දිග සටහන් කර ගැනීම වඩා යෝග්‍ය වේ. රසදිය කඳ නළයේ බිත්තියට ඇලී පැවතීමෙන් සිදු වන දෝෂය එමඟින් අවම වේ.</li>" +
      "<li>පටු ඒකාකාර නළය තුළ ඇති වායු කඳේ දිග වැඩි වන පරිදි එය 23.3 රූපයේ දැක්වෙන ආකාරයට නැමීමෙන් හෝ නළයේ කෙළවරට තුනී බිත්ති සහිත කුඩා වීදුරු බල්බයක් සම්බන්ධ කිරීමෙන් හෝ උපකරණයේ සංවේදීතාව වැඩි වන අතර පරීක්ෂණය කිරීමේ දී පාඨාංක අතර හොඳ විසිරුමක් ලබා ගත හැකි ය. එවිට Al + V = kT, එනම් l = (k/A) T − V/A.</li></ul>";
  }
})();
