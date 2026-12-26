/* Lumen Practicals · Biology · Experiments 6 and 8 (NIE A/L Biology Practical Handbook, drawings in Appendix 02)
    6: Rate of photosynthesis from the oxygen released, with the Audus apparatus (light intensity and CO2 concentration).
    8: Rate of respiration and respiratory quotient of germinating seeds, with two respirometers.
   Scenes are built in centimetres, so every scale can be read off the model.
   Uses PX.bio (px-bio.js), PX.chemBench, PX.glassware and PX.labKit. */
(function () {
  "use strict";
  const PX = window.PX, on = PX.bio.on, SRC = PX.bio.SRC, rnd = (a, b) => a + Math.random() * (b - a);
  const btn = (id, txt, pri, off) => '<button type="button" class="px-btn wide' + (pri ? " pri" : "") + '" id="' + id + '"' + (off ? " disabled" : "") + ">" + txt + "</button>";
  const ask = (id, label, step) => '<label class="px-in-row"><span>' + label + '</span><input class="px-in" id="' + id + '" type="number" inputmode="decimal" step="' + (step || "any") + '" placeholder="?"></label>';
  const num = (p, id) => { const e = p.querySelector(id); return e && e.value.trim() !== "" ? +e.value : NaN; };
  /** A ruled scale: long marks at each centimetre, short ones at each millimetre. */
  function ruler(B, cm, across, per) {
    const T = B.T, w = 100, tex = B.kit.canvasTex(across ? cm * w : 160, across ? 160 : cm * w, (g, W, H) => {
      g.fillStyle = "#fdfdf8"; g.fillRect(0, 0, W, H); g.fillStyle = "#14171f"; g.font = "700 40px system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      for (let i = 0; i <= cm * 10; i++) { const p = i * w / 10, l = i % 10 === 0 ? 70 : i % 5 === 0 ? 52 : 34, t = i % 10 === 0 ? 5 : 3; if (across) g.fillRect(Math.min(W - t, Math.max(0, p - t / 2)), 0, t, l); else g.fillRect(0, Math.min(H - t, Math.max(0, H - p - t / 2)), l, t);
        if (i % 10 === 0) { const s = String(i / 10 * (per || 1)), q = Math.min((across ? W : H) - (s.length > 2 ? 38 : 26), Math.max(26, p)); if (across) g.fillText(s, q, 116); else g.fillText(s, 116, H - q); } }
    });
    return new T.Mesh(new T.PlaneGeometry(across ? cm : 1.6, across ? 1.6 : cm), new T.MeshBasicMaterial({ map: tex }));
  }

  /* ============================================================
     6 The Audus apparatus
     ============================================================ */
  PX.register({ id: "audus_b6", guide: guide6, build: build6 });
  const DIST = [10, 15, 20, 30, 40], CARB = [0, .01, .02, .05, .1], BORE = .8, AREA = Math.PI * BORE * BORE / 4, MINS = 5;   // bore of the capillary in mm
  const rate6 = (d, c, k) => k * 3.1 * (1e4 / (d * d) / (1e4 / (d * d) + 38)) * ((c + .0015) / (c + .0135)) / (.0115 / .0235);      // mm³ of O2 a minute

  function build6(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui, L = PX.labKit(B), scene = B.scene;
    const d = PX.store.get("px-audus_b6", null) || { k: rnd(.92, 1.08), light: {}, co2: {} }, save = () => PX.store.set("px-audus_b6", d); save();
    const S = { mode: "light", i: 0, phase: "set", busy: false, dead: false, len: 0, min: 0 };
    const wide = st.camera.aspect < .9 ? 1.45 : 1, VIEW = { all: { theta: .1, phi: 1.2, dist: 58 * wide, target: new T.Vector3(-1, 9, 0) }, plant: { theta: .05, phi: 1.3, dist: 24 * wide, target: new T.Vector3(-3, 9, 0) }, scale: { theta: .02, phi: 1.32, dist: 15 * wide, target: new T.Vector3(6.5, 14, 0) } };
    PX.bio.camSet(st, VIEW.all); const look = (k, ms) => { ctx.setViewBtn(k); return st.fly(VIEW[k], ms); };
    ctx.views([["all", "සියල්ල"], ["plant", "ශාකය"], ["scale", "පරිමාණය"]], "all", k => st.fly(VIEW[k]));
    const X0 = -3, std = (c, r, m) => new T.MeshStandardMaterial({ color: c, roughness: r == null ? .5 : r, metalness: m || 0 }), put = (g, m, x, y, z) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); scene.add(o); return o; };
    // the beaker of water that keeps the lamp's heat away, with the test tube and the plant in it
    const bk = B.beaker(X0 - 1.2, 0, 4.6, 12); bk.set(690); st.label("ජල බීකරය (තාප ආවරණය)", new T.Vector3(X0 - 3, -.4, 7), "tag");
    const tube = L.vessel(X0, .4, 0, 1.25, 13, 0xd8f0e6, .12); tube.set(12.2);
    const th = L.thermometer(15, 60); th.g.position.set(X0 - 4, .4, 1.4); th.g.rotation.z = .2; th.set(28);
    const green = std(0x14600f, .6), stem = std(0x2f6f1c, .6); put(new T.CylinderGeometry(.13, .15, 8.6, 10), stem, X0, 5.2, 0);
    const leaf = new T.SphereGeometry(1, 8, 6), leaves = new T.InstancedMesh(leaf, green, 13 * 6), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), Z = new T.Vector3(.44, .05, .11);
    for (let w = 0; w < 13; w++) for (let j = 0; j < 6; j++) { const a = j * Math.PI / 3 + w * .52, y = 1.4 + w * .62; P.set(X0 + Math.cos(a) * .5, y + .1, Math.sin(a) * .5); Q.setFromEuler(E.set(0, -a, .28, "YZX")); leaves.setMatrixAt(w * 6 + j, M.compose(P, Q, Z)); } leaves.frustumCulled = false; scene.add(leaves);
    // capillary: a flared end over the cut stem, a bend, then a level length along the scale; plastic tube and syringe above it
    const V = (x, y, z) => new T.Vector3(x, y, z || 0), pipe = (pts, r, mat) => { const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, "catmullrom", .15), 80, r, 14), mat); m.renderOrder = 7; scene.add(m); return m; };
    const flare = put(new T.CylinderGeometry(.24, .85, 1.7, 24, 1, true), B.glassMat(.35), X0, 10.9, 0); flare.renderOrder = 7;
    pipe([V(X0, 11.6), V(X0, 14.6), V(X0 + .5, 15.3), V(X0 + 1.3, 15.2), V(X0 + 2.4, 14.6), V(0, 14.5), V(7, 14.5), V(13, 14.5)], .24, B.glassMat(.35));
    pipe([V(13, 14.5), V(15, 14.6), V(16.4, 16), V(16.4, 18.6), V(15, 20), V(13, 20.1)], .34, new T.MeshPhysicalMaterial({ color: 0xe9eef2, transparent: true, opacity: .5, roughness: .3, depthWrite: false }));
    put(new T.BoxGeometry(18.6, 10.6, .5), std(0xd8c39a, .7), 8.9, 17.2, -1.3); const sc = ruler(B, 10, true, 10); sc.position.set(6, 13.35, .02); scene.add(sc); st.label("mm පරිමාණය", V(11.6, 12), "tag");
    const barrel = put(new T.CylinderGeometry(.75, .75, 6.4, 28, 1, true), B.glassMat(.3), 9.4, 20.1, 0); barrel.rotation.z = Math.PI / 2; barrel.renderOrder = 7; const plg = new T.Group(); scene.add(plg); [[.12, 6, 0], [.68, .5, 3], [.8, .3, -3]].forEach(k => { const m = new T.Mesh(new T.CylinderGeometry(k[0] * 1, k[0], k[1], 20), std(k[2] === 3 ? 0x23262d : 0xe6eaed, .5)); m.rotation.z = Math.PI / 2; m.position.x = k[2]; plg.add(m); }); plg.position.set(8.4, 20.1, 0); st.label("සිරින්ජය", V(8, 22), "tag");
    L.stand(23, 1.5, 24);
    { const a = put(new T.BoxGeometry(2.6, .7, .7), std(0x59626c, .4, .6), 18.6, 17.2, -1); a.rotation.y = 0; }
    // metre rule and table lamp
    const rule = ruler(B, 45, true); rule.rotation.x = -Math.PI / 2; rule.rotation.z = Math.PI; rule.position.set(X0 - 22.5, .06, 7.5); scene.add(rule);
    const lamp = new T.Group(); scene.add(lamp); [[new T.CylinderGeometry(2.6, 2.9, .7, 32), 0, .35], [new T.CylinderGeometry(.3, .3, 10, 14), -.9, 5.2]].forEach(k => { const m = new T.Mesh(k[0], std(0x2f4f8a, .4)); m.position.set(k[1] - 1.4, k[2], 0); lamp.add(m); });
    const hood = new T.Mesh(new T.CylinderGeometry(1, 2.5, 3.2, 32, 1, true), new T.MeshStandardMaterial({ color: 0x2f4f8a, roughness: .4, side: T.DoubleSide })); hood.rotation.z = Math.PI / 2; hood.position.set(-1.6, 9, 0); lamp.add(hood); const bulb = new T.Mesh(new T.SphereGeometry(1, 24, 16), new T.MeshBasicMaterial({ color: 0xfff3cf })); bulb.position.set(-1, 9, 0); lamp.add(bulb);
    const beam = new T.PointLight(0xffe9b8, 220, 60); beam.position.set(1.4, 9.4, 1); lamp.add(beam); const tagD = st.label("", V(0, 0), "tag"), clock = st.label("", V(X0 + 1, 18), "tag").visible(false);
    // oxygen: bubbles from the cut stem, the gas waiting in the bend, and the measured bubble
    const gasM = new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .85, roughness: .05, depthWrite: false }), bub = [...Array(8)].map(() => { const m = put(new T.SphereGeometry(.11, 12, 8), gasM, X0, 9.6, 0); m.visible = false; m.renderOrder = 6; return m; });
    const pool = put(new T.SphereGeometry(.2, 16, 12), new T.MeshBasicMaterial({ color: 0xffffff }), X0 + .5, 15.25, 0); pool.visible = false;
    const water = put(new T.CylinderGeometry(.15, .15, 14, 12), new T.MeshBasicMaterial({ color: 0x4aa3e0 }), 6.4, 14.5, 0); water.rotation.z = Math.PI / 2; const slug = put(new T.CylinderGeometry(.17, .17, 1, 14), new T.MeshBasicMaterial({ color: 0xffffff }), 1, 14.5, .02); slug.rotation.z = Math.PI / 2; slug.visible = false;
    const cur = () => S.mode === "light" ? { d: DIST[S.i], c: .01 } : { d: 10, c: CARB[S.i] }, R = () => rate6(cur().d, cur().c, d.k); let ph = 0, run = false;
    st.tick(dt => { const r = R(); ph += dt / 1000 * (.12 + r * .22); bub.forEach((b, i) => { const q = (ph + i / 8) % 1; b.visible = run && i < Math.ceil(r * 2.6 + .3); b.position.set(X0 + Math.sin(i * 3 + q * 9) * .08, 9.6 + q * 3.2, 0); }); if (run) st.invalidate(); return true; });
    function place(ms) { const x1 = X0 - 1.6 - cur().d + 1.6, x0 = lamp.position.x; tagD.text("දුර " + cur().d + " cm"); return st.tween(ms || 1, k => { lamp.position.x = x0 + (x1 - x0) * k; tagD.set(new T.Vector3(lamp.position.x, 14.5, 0)); }); }
    function reset() { S.phase = "set"; S.min = 0; run = false; slug.visible = pool.visible = false; clock.visible(false); plg.position.x = 8.4; st.invalidate(); }
    async function collect() {
      S.busy = true; render(); look("plant"); run = true; clock.visible(true); pool.visible = true; const v = R() * MINS;
      await st.tween(4200, k => { S.min = MINS * k; clock.text("කාලය " + Math.floor(S.min) + " min"); pool.scale.setScalar(.3 + 1.1 * Math.cbrt(v * k / 11)); }, k => k); if (S.dead) return;
      S.len = v / AREA * rnd(.985, 1.015); run = false; S.busy = false; S.phase = "draw"; render();
    }
    async function draw() {
      S.busy = true; render(); look("scale"); const l = S.len / 10; pool.visible = false; slug.visible = true; slug.scale.y = l;
      await st.tween(1800, k => { slug.position.x = -3.2 + (1 + 3.2) * k + l / 2; plg.position.x = 8.4 - 1.2 * k; }); if (S.dead) return; clock.visible(false); S.busy = false; S.phase = "read"; render();
    }
    const list = () => S.mode === "light" ? DIST : CARB, rows = () => d[S.mode === "light" ? "light" : "co2"];
    function render() {
      if (S.dead) return; const c = cur(), done = rows()[S.i], nm = S.mode === "light" ? x => x + " cm" : x => x + "%"; let h;
      const chips = '<div class="px-chips">' + [["light", "ආලෝක තීව්‍රතාව"], ["co2", "CO₂ සාන්ද්‍රණය"]].map(k => '<button type="button" class="px-chip" data-md="' + k[0] + '" aria-pressed="' + (S.mode === k[0]) + '"' + (S.busy ? " disabled" : "") + ">" + k[1] + "</button>").join("") + '</div><p style="margin-top:12px"><b>' + (S.mode === "light" ? "ලාම්පුවේ සිට දුර (0.01% NaHCO₃)" : "NaHCO₃ සාන්ද්‍රණය (දුර 10 cm)") + '</b></p><div class="px-chips">' + list().map((x, i) => '<button type="button" class="px-chip" data-ix="' + i + '" aria-pressed="' + (i === S.i) + '"' + (S.busy ? " disabled" : "") + ">" + nm(x) + (rows()[i] ? '<span class="ok">✓</span>' : "") + "</button>").join("") + "</div>";
      if (S.phase === "set") h = ui.step(1, 3, "තත්ත්ව සකසන්න", "මුළු උපකරණය ම ජලයෙන් පුරවා ඇත. " + (S.mode === "light" ? "ආලෝක තීව්‍රතාව වෙනස් කිරීමට ලාම්පුවේ දුර වෙනස් කරන්න; CO₂ හා උෂ්ණත්වය නියතව තබන්න." : "CO₂ සාන්ද්‍රණය වෙනස් කිරීමට NaHCO₃ ද්‍රාවණයේ සාන්ද්‍රණය වෙනස් කරන්න; දුර හා උෂ්ණත්වය නියතව තබන්න.") + " ශාකයට නව තත්ත්වයට හැඩගැසීමට මිනිත්තු කිහිපයක් දෙන්න.", chips + '<div class="px-row">' + btn("pxGo", "මිනිත්තු " + MINS + " ක් O₂ එකතු කරන්න", true, S.busy) + "</div>");
      else if (S.phase === "draw") h = ui.step(2, 3, "වායුව මනින නළයට ගන්න", "O₂ බුබුළු නළයේ නැම්මෙහි එකතු වී ඇත. සිරින්ජයේ පිස්ටනය සෙමින් ඇද වායු බුබුළ පරිමාණය අසලට ගෙන එන්න.", '<div class="px-row">' + btn("pxDraw", "සිරින්ජය අදින්න", true, S.busy) + "</div>");
      else h = ui.step(3, 3, "වායු බුබුළේ දිග මනින්න", "බුබුළේ වම් කෙළවර 0 හි ඇත. දකුණු කෙළවර පරිමාණයෙන් කියවන්න.", done && S.shown ? '<p class="px-tip">✓ O₂ පරිමාව = π(d/2)²L = 3.142 × (0.4 mm)² × ' + done.l + " mm = <b>" + (done.l * AREA).toFixed(2) + " mm³</b><br>ශීඝ්‍රතාව = " + (done.l * AREA).toFixed(2) + " ÷ " + MINS + " = <b>" + (done.l * AREA / MINS).toFixed(2) + ' mm³ min⁻¹</b></p><div class="px-row">' + btn("pxNext", "ඊළඟ පාඨාංකය", true) + "</div>" : ask("pxLen", "දිග / mm", ".5") + '<div class="px-row">' + btn("pxOk", "සටහන් කරන්න", true, S.busy) + btn("pxZoom", "පරිමාණය ළඟින් බලන්න") + "</div>");
      const rs = list().map((x, i) => { const r = rows()[i]; return r ? "<tr><td>" + x + "</td>" + (S.mode === "light" ? "<td>" + (1e4 / (x * x)).toFixed(1) + "</td>" : "") + "<td>" + r.l + "</td><td>" + (r.l * AREA / MINS).toFixed(2) + "</td></tr>" : ""; }).join(""), n = Object.keys(rows()).length;
      h += '<div class="px-tbl"><h4>' + (S.mode === "light" ? "ආලෝක තීව්‍රතාව" : "CO₂ සාන්ද්‍රණය") + (rs ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" + (rs ? '<div class="px-tw"><table><thead><tr>' + (S.mode === "light" ? "<th>දුර d / cm</th><th>1/d² / 10⁻⁴ cm⁻²</th>" : "<th>NaHCO₃ / %</th>") + "<th>L / mm</th><th>ශීඝ්‍රතාව / mm³ min⁻¹</th></tr></thead><tbody>" + rs + "</tbody></table></div>" : '<div class="px-empty">තවම පාඨාංක නැත.</div>') + "</div>";
      if (n > 1) h += '<div class="px-tbl"><h4>ප්‍රස්තාරය</h4><canvas id="pxPlot" width="640" height="440" style="width:100%"></canvas>' + (n === 5 ? '<p class="px-tip" style="margin:10px">' + (S.mode === "light" ? "අඩු ආලෝකයේ දී ශීඝ්‍රතාව ආලෝක තීව්‍රතාව (∝ 1/d²) සමඟ වැඩි වේ: ආලෝකය සීමාකාරී සාධකයයි. ඉහළ තීව්‍රතාවල දී වක්‍රය පැතලි වේ: එවිට CO₂ හෝ උෂ්ණත්වය සීමාකාරී වේ." : "CO₂ සාන්ද්‍රණය වැඩි වන විට ශීඝ්‍රතාව වැඩි වී, ඉන්පසු පැතලි වේ: එවිට වෙනත් සාධකයක් (ආලෝකය හෝ උෂ්ණත්වය) සීමාකාරී වේ.") + "</p>" : "") + "</div>";
      ctx.pane.innerHTML = h; wire();
    }
    function wire() {
      const p = ctx.pane; p.querySelectorAll("[data-md]").forEach(b => b.onclick = () => { S.mode = b.dataset.md; S.i = 0; reset(); place(600); render(); }); p.querySelectorAll("[data-ix]").forEach(b => b.onclick = () => { S.i = +b.dataset.ix; reset(); place(600); render(); });
      on(p, "#pxGo", collect); on(p, "#pxDraw", draw); on(p, "#pxZoom", () => look("scale"));
      on(p, "#pxOk", () => { const v = num(p, "#pxLen"); if (!(v > 0)) return ctx.hint("දිග මිලිමීටරවලින් ලියන්න.", 2600); if (Math.abs(v - S.len) > .8) return ctx.hint("නැවත කියවන්න: කුඩා බෙදුමක් 1 mm කි.", 3000); rows()[S.i] = { l: v }; S.shown = true; save(); ctx.results.add({ m: S.mode, x: list()[S.i], l: v, ts: Date.now() }); render(); });
      on(p, "#pxNext", () => { S.shown = false; const n = list().findIndex((x, i) => !rows()[i]); if (n >= 0) S.i = n; else S.i = (S.i + 1) % 5; reset(); place(700); look("all"); ctx.scrollPane(); render(); });
      on(p, "#pxClear", async () => { if (await LumenPick.ask("පාඨාංක මකන්නද?")) { if (S.mode === "light") d.light = {}; else d.co2 = {}; save(); S.shown = false; reset(); render(); } });
      const c = p.querySelector("#pxPlot"); if (c) { const pts = list().map((x, i) => rows()[i] ? [S.mode === "light" ? 1e4 / (x * x) : x, rows()[i].l * AREA / MINS] : null).filter(Boolean).sort((a, b) => a[0] - b[0]); ui.plot(c, { series: [{ pts, color: "#2f9e44", curve: pts.length > 2 ? pts : null }], xLabel: S.mode === "light" ? "1/d² / 10⁻⁴ cm⁻²" : "NaHCO₃ / %", yLabel: "ශීඝ්‍රතාව / mm³ min⁻¹", xRange: S.mode === "light" ? [0, 110] : [0, .11], yRange: [0, S.mode === "light" ? 3 : 5] }); }
    }
    place(1); render(); ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3000);
    return { dispose() { S.dead = true; }, S };
  }
  function guide6() {
    return SRC + "6</div><h3>අවුඩස් උපකරණය භාවිතයෙන් නිදහස් කෙරෙන ඔක්සිජන් ප්‍රමාණය අනුව ප්‍රභාසංශ්ලේෂණ ශීඝ්‍රතාව නිර්ණය කිරීම</h3><p>(විවිධ CO₂ සාන්ද්‍රණයන් හා ආලෝක තීව්‍රතාවයන් සඳහා)</p>" +
      "<h4>අරමුණු</h4><p>• Hydrilla (හයිඩ්‍රිල්ලා) හෝ Elodea (ඉලෝඩියා) යොදා අවුඩස් උපකරණය සකස් කිරීම<br>• නිදහස් වන වායුව O₂ ලෙසත්, එහි පරිමාව ප්‍රභාසංශ්ලේෂණ ශීඝ්‍රතාවට සමානුපාතික ලෙසත් උපකල්පනය කර ශීඝ්‍රතාව නිර්ණය කිරීම<br>• විවිධ ආලෝක තීව්‍රතා හා CO₂ සාන්ද්‍රණ යටතේ පරීක්ෂණ කර නිගමනවලට එළඹීම</p>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>Hydrilla හෝ Elodea වැනි ජලජ ශාක, අවුඩස් උපකරණය (මයික්‍රො බියුරෙට්ටුව), 0.01% NaHCO₃ ද්‍රාවණයක්, පරීක්ෂා නළ, වීදුරු පුනීලයක්, මීටර් රූල, මේස ලාම්පුවක්, උෂ්ණත්වමානයක් හා විරාම ඝටිකාවක්.</p>" +
      "<h4>ක්‍රමය</h4><p>1. මුළු උපකරණය ම ජලයෙන් පුරවා, ශාකයට ආසන්නව මේස ලාම්පුව තබන්න.<br>2. නිදහස් වන ඔක්සිජන් බුබුළු නළයේ නැම්මෙහි එකතු වීමට ඉඩ හරින්න.<br>3. සිරින්ජය යොදා නිශ්චිත කාල පරාසයක දී නිදහස් වූ O₂ පරිමාව මැන ගන්න.<br>4. ආලෝක ප්‍රභවයේ දුර වෙනස් කරමින් ශීඝ්‍රතාව නිර්ණය කරන්න.<br>5. NaHCO₃ සාන්ද්‍රණය වෙනස් කරමින් CO₂ වල බලපෑම සොයන්න.</p>" +
      "<h4>ගණනය</h4><p>O₂ පරිමාව = π(d/2)² × L &nbsp; (d = නළයේ අභ්‍යන්තර විෂ්කම්භය " + BORE + " mm, L = බුබුළේ දිග)<br>ශීඝ්‍රතාව = පරිමාව ÷ කාලය. ආලෝක තීව්‍රතාව ∝ 1/දුර².</p>" +
      "<h4>සටහන</h4><p>ජල බීකරය ලාම්පුවේ තාපය උරා ගනියි. එබැවින් දුර වෙනස් කළ විට උෂ්ණත්වය බොහෝ දුරට නියතව පවතී. O₂ ස්වල්පයක් ජලයේ දිය වීම හා ශාකයේ ශ්වසනයට යෙදීම නිසා මැනෙන පරිමාව සැබෑ අගයට වඩා මඳක් අඩු ය.</p>";
  }

  /* ============================================================
     8 Respirometers
     ============================================================ */
  PX.register({ id: "resp_b8", guide: guide8, build: build8 });
  const R8 = .6, A8 = Math.PI * R8 * R8, Y8 = 10;                       // bore of the manometer 1.2 cm; the liquid starts at 10 cm
  function build8(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui, L = PX.labKit(B), scene = B.scene, V = (x, y, z) => new T.Vector3(x, y, z || 0);
    let d = PX.store.get("px-resp_b8", null); if (!d) { const o = Math.round(rnd(4.6, 5.6) * 10) / 10, q = Math.round(o * (1 - rnd(.94, .965)) * 10) / 10; d = { rise: [o, q], read: [null, null], o2: null, rq: null }; PX.store.set("px-resp_b8", d); } const save = () => PX.store.set("px-resp_b8", d);
    const S = { step: d.rq ? 6 : 1, busy: false, dead: false }, wide = st.camera.aspect < .9 ? 1.6 : 1, X = [-17, 11];
    const VIEW = { all: { theta: .04, phi: 1.22, dist: 66 * wide, target: V(2, 10, 0) }, koh: { theta: .02, phi: 1.4, dist: 30 * wide, target: V(X[0] + 11, 12, 0) }, wat: { theta: .02, phi: 1.4, dist: 30 * wide, target: V(X[1] + 11, 12, 0) } };
    PX.bio.camSet(st, VIEW.all); const look = (k, ms) => { ctx.setViewBtn(k); return st.fly(VIEW[k], ms); }; ctx.views([["all", "සියල්ල"], ["koh", "KOH ශ්වසනමානය"], ["wat", "ජලය ශ්වසනමානය"]], "all", k => st.fly(VIEW[k]));
    const std = (c, r, m) => new T.MeshStandardMaterial({ color: c, roughness: r == null ? .5 : r, metalness: m || 0 }), glass = B.glassMat(.32), seedM = std(0x6f9a3a, .6), rootM = std(0xf3efdc, .7), RN = PX.bio.rng(77);
    const sets = X.map((x, k) => {
      const g = new T.Group(); g.position.x = x; scene.add(g); const add = (geo, m, a, b, c) => { const o = new T.Mesh(geo, m); o.position.set(a, b, c || 0); g.add(o); return o; }, pipe = (pts, r) => { const o = add(new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, "catmullrom", .08), 90, r, 14), glass, 0, 0); o.renderOrder = 7; return o; };
      const fl = add(new T.LatheGeometry([[0, .1], [4.6, .1], [4.8, .5], [1.5, 9], [1.5, 11.4], [1.7, 11.6]].map(p => new T.Vector2(p[0], p[1])), 44), glass, 0, .5); fl.renderOrder = 7;
      const seeds = new T.InstancedMesh(new T.SphereGeometry(.42, 12, 9), seedM, 170), roots = new T.InstancedMesh(new T.CylinderGeometry(.07, .03, 1, 6), rootM, 170), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
      for (let i = 0; i < 170; i++) { const y = .95 + RN() * 2, r = Math.sqrt(RN()) * (4.1 - y * .38), a = RN() * 6.283, p = V(Math.cos(a) * r, y, Math.sin(a) * r); Q.setFromEuler(E.set(RN() * 3, RN() * 3, RN() * 3)); seeds.setMatrixAt(i, M.compose(p, Q, V(1, .8, .8))); roots.setMatrixAt(i, M.compose(p.clone().add(V(.4, .25, 0).applyQuaternion(Q)), Q, V(1, 1, 1))); } [seeds, roots].forEach(o => { o.frustumCulled = false; o.visible = false; g.add(o); });
      // ignition tube with KOH or water, hung from the stopper on a thread
      const vial = new T.Group(); g.add(vial); const vg = new T.Mesh(new T.CylinderGeometry(.5, .5, 2.6, 18, 1, true), glass), vl = new T.Mesh(new T.CylinderGeometry(.44, .44, 1.7, 18), B.liquidMat(k ? 0x9fd4ff : 0xf0dff5, .7)), thr = new T.Mesh(new T.CylinderGeometry(.04, .04, 3.4, 6), std(0xe8e4d8)); vl.position.y = -.4; thr.position.y = 3; vial.add(vg, vl, thr); vial.position.set(1.3, 6.4, .4); vial.rotation.z = .22; vial.visible = false;
      const cork = add(new T.CylinderGeometry(1.62, 1.36, 2, 28), std(0x7a4a2c, .8), 0, 11.9), seal = add(new T.TorusGeometry(1.62, .16, 10, 36), std(0xf6efc8, .4), 0, 11.5); seal.rotation.x = Math.PI / 2; seal.visible = false;
      // the tube with clip C, the side tube and the U-shaped manometer with arms A and B
      pipe([V(0, 10), V(0, 16), V(0, 26)], .42); pipe([V(0, 22), V(4, 22), V(10.6, 22), V(11.5, 21.6), V(12, 20.8), V(12, 15), V(12, 3.8)], R8 + .12); pipe([V(15.2, 22.5), V(15.2, 12), V(15.2, 3.8)], R8 + .12); const u = add(new T.TorusGeometry(1.6, R8 + .12, 16, 40, Math.PI), glass, 13.6, 3.8); u.rotation.z = Math.PI; u.renderOrder = 7;
      const clip = new T.Group(); clip.position.set(0, 24.4, 0); g.add(clip); [-1, 1].forEach(s => { const b = new T.Mesh(new T.BoxGeometry(2.8, .3, .5), std(0x59626c, .35, .8)); b.position.set(.6, 0, s * .5); clip.add(b); }); const kn = new T.Mesh(new T.CylinderGeometry(.6, .6, .3, 20), std(0xc8281e)); kn.position.x = 2.2; clip.add(kn);
      const ink = new T.MeshStandardMaterial({ color: 0xc02a4a, roughness: .2 }), arm = xx => { const o = add(new T.CylinderGeometry(R8, R8, 1, 24), ink, xx, 5); o.userData.x = xx; return o; }, a = arm(12), b = arm(15.2), bend = add(new T.TorusGeometry(1.6, R8, 14, 40, Math.PI), ink, 13.6, 3.8); bend.rotation.z = Math.PI;
      const back = add(new T.BoxGeometry(9.4, 24, .4), std(0xd5dbde, .8), 13.2, 12.4, -1.3), foot = add(new T.BoxGeometry(11, .8, 5), std(0x8a5c34, .6), 13.2, .4, -.6), ru = ruler(B, 9, false); ru.position.set(10.3, Y8 + 4.5, R8); g.add(ru); void back; void foot;
      const mark = add(new T.BoxGeometry(2.4, .1, .1), std(0x1d5fa8), 12, Y8, R8 + .1); mark.visible = false;
      const bath = add(new T.BoxGeometry(12.4, 6.4, 12), new T.MeshPhysicalMaterial({ color: 0xa9d8f5, transparent: true, opacity: .16, roughness: .05, depthWrite: false }), 0, 3.3); bath.renderOrder = 8; bath.visible = false;
      st.label(k ? "ශ්වසනමානය 2: ජලය" : "ශ්වසනමානය 1: KOH", V(x, 28.6), "tag"); st.label("A", V(x + 12, 24.4), "tag"); st.label("B", V(x + 15.2, 24.4), "tag"); st.label("C", V(x - 2, 24.4), "tag");
      const s = { g, seeds, roots, vial, seal, clip, mark, bath, level(r) { [[a, Y8 + r], [b, Y8 - r]].forEach(q => { const h = q[1] - 3.8; q[0].scale.y = h; q[0].position.y = 3.8 + h / 2; }); st.invalidate(); }, open(v) { clip.rotation.y = v ? 1.2 : 0; clip.position.x = v ? -.6 : 0; st.invalidate(); } }; s.level([-1.1, .9][k]); s.open(true); return s;
    });
    const clock = st.label("", V(2, 31), "tag").visible(false);
    function show(n) {                                                   // everything that is already done at step n
      sets.forEach((s, k) => { s.seeds.visible = s.roots.visible = n > 1; s.vial.visible = n > 2; s.seal.visible = s.bath.visible = n > 3; s.open(n < 5); s.mark.visible = n > 4; s.level(n < 5 ? [-1.1, .9][k] : n < 6 ? 0 : d.rise[k]); }); }
    async function go(n) {
      if (S.busy) return; S.busy = true; render();
      if (n === 2) { sets.forEach(s => { s.seeds.visible = s.roots.visible = true; }); await st.tween(1100, k => sets.forEach(s => { s.seeds.position.y = s.roots.position.y = 9 * (1 - k); })); }
      if (n === 3) { sets.forEach(s => { s.vial.visible = true; }); await st.tween(1100, k => sets.forEach(s => { s.vial.position.y = 6.4 + 9 * (1 - k); })); }
      if (n === 4) { sets.forEach(s => { s.seal.visible = s.bath.visible = true; }); await st.tween(900, k => sets.forEach(s => { s.bath.scale.y = Math.max(.01, k); s.bath.position.y = .1 + 3.2 * k; })); }
      if (n === 5) { await st.tween(1500, k => sets.forEach((s, i) => s.level([-1.1, .9][i] * (1 - k)))); sets.forEach(s => { s.mark.visible = true; s.open(false); }); await st.tween(300, () => {}); }
      if (n === 6) { clock.visible(true); await st.tween(5200, k => { const m = Math.round(120 * k); clock.text("කාලය " + Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0") + " min"); sets.forEach((s, i) => s.level(d.rise[i] * k)); }, k => k); }
      if (S.dead) return; S.busy = false; S.step = n; ctx.scrollPane(); render();
    }
    const o2 = () => d.read[0] * A8, net = () => d.read[1] * A8;
    function render() {
      if (S.dead) return; const T8 = 6; let h; const one = (n, t, body, b) => ui.step(n, T8, t, body, '<div class="px-row">' + btn("pxGo", b, true, S.busy) + "</div>");
      if (S.step === 1) h = one(1, "ප්‍රරෝහණය වන බීජ", "පැය 8 ක්වත් ජලයේ පොඟවා, තෙත් කඩදාසියක් මත දිනක් තැබූ මුං බීජ ගන්න. එක් එක් ශ්වසනමානයට සමාන ස්කන්ධ (25 g) බැගින් ඇතුළු කරන්න.", "බීජ 25 g බැගින් දමන්න");
      else if (S.step === 2) h = one(2, "ජ්වලන නළ", "එක් ජ්වලන නළයකට KOH ද, අනෙක් නළයට සමාන ජල ප්‍රමාණයක් ද දමන්න. ඒවා බීජ සමඟ ස්පර්ශ නොවන සේ ප්ලාස්කු තුළ එල්ලන්න.", "KOH හා ජලය සහිත නළ එල්ලන්න");
      else if (S.step === 3) h = one(3, "වායුරෝධක කිරීම", "වැස්ලින් / clay යොදා සන්ධි වායුරෝධක කර, උෂ්ණත්වය නියතව තබා ගැනීමට ප්ලාස්කු ජල තාපකයක තබන්න.", "වායුරෝධක කර ජල තාපකයේ තබන්න");
      else if (S.step === 4) h = one(4, "මට්ටම් සමාන කිරීම", "කරාමය (C) යොදා A හා B බාහුවල වර්ණ කළ ජල මට්ටම් සමාන කර, මුල් පිහිටීම ලකුණු කර, කරාමය වසන්න.", "මට්ටම් සමාන කර C වසන්න");
      else if (S.step === 5) h = one(5, "පැය දෙකක් තබන්න", "විරාම ඝටිකාව ක්‍රියාත්මක කර, පැය දෙකකට පසු එක් එක් නළයේ ජල මට්ටම් නිරීක්ෂණය කරන්න.", "විරාම ඝටිකාව ක්‍රියාත්මක කරන්න");
      else {
        const rd = d.read[0] != null && d.read[1] != null; let x = "";
        if (!rd) x = ask("pxA", "KOH: A බාහුවේ ඉහළ යාම / cm", ".1") + ask("pxB", "ජලය: A බාහුවේ ඉහළ යාම / cm", ".1") + '<div class="px-row">' + btn("pxRead", "සටහන් කරන්න", true) + '</div><div class="px-row"><button type="button" class="px-btn sm" id="pxZ1">KOH පරිමාණය බලන්න</button><button type="button" class="px-btn sm" id="pxZ2">ජලය පරිමාණය බලන්න</button></div>';
        else if (!d.o2) x = '<p class="px-tip">නළයේ අභ්‍යන්තර විෂ්කම්භය 1.2 cm; හරස්කඩ වර්ගඵලය πr² = <b>1.13 cm²</b>. KOH මගින් CO₂ උරා ගන්නා බැවින්, පළමු ශ්වසනමානයේ වෙනස උරා ගත් O₂ පරිමාවයි.</p>' + ask("pxO", "උරා ගත් O₂ පරිමාව / cm³") + '<div class="px-row">' + btn("pxOx", "පරීක්ෂා කරන්න", true) + "</div>";
        else if (!d.rq) x = '<p class="px-tip">දෙවැන්නේ වෙනස = O₂ − CO₂ = ' + net().toFixed(2) + " cm³. එබැවින් CO₂ = O₂ − " + net().toFixed(2) + ".</p>" + ask("pxC", "නිදහස් වූ CO₂ පරිමාව / cm³") + ask("pxQ", "ශ්වසන ලබ්ධිය (CO₂ ÷ O₂)", ".01") + '<div class="px-row">' + btn("pxRq", "පරීක්ෂා කරන්න", true) + "</div>";
        else x = '<p class="px-tip">✓ ශ්වසන ශීඝ්‍රතාව = ' + o2().toFixed(2) + " ÷ 2 = <b>" + (o2() / 2).toFixed(2) + " cm³ O₂ h⁻¹</b> (බීජ 25 g ට), එනම් " + (o2() / 50).toFixed(3) + " cm³ g⁻¹ h⁻¹.<br>ශ්වසන ලබ්ධිය ≈ <b>" + d.rq.toFixed(2) + '</b>. 1 ට ආසන්න අගයකින් පෙනෙන්නේ බීජ ප්‍රධාන වශයෙන් කාබෝහයිඩ්‍රේට ශ්වසනය කරන බවයි (ප්‍රෝටීන ≈ 0.9, මේද ≈ 0.7).</p><div class="px-row">' + btn("pxNew", "නැවත මුල සිට") + "</div>";
        h = ui.step(6, T8, rd ? "ගණනය" : "මට්ටම් කියවීම", rd ? "මැනුම්වලින් O₂ හා CO₂ පරිමා ගණනය කරන්න." : "නිල් ලකුණ (0) සිට A බාහුවේ ජල මට්ටම කොපමණ ඉහළ ගොස් ඇත්දැයි පරිමාණයෙන් කියවන්න.", x);
      }
      const c = (a, b) => "<tr><td>" + a + "</td><td>" + b + "</td></tr>", rows = (d.read[0] != null ? c("KOH: මට්ටමේ වෙනස / cm", d.read[0]) + c("ජලය: මට්ටමේ වෙනස / cm", d.read[1]) : "") + (d.o2 ? c("O₂ / cm³", o2().toFixed(2)) : "") + (d.rq ? c("CO₂ / cm³", (o2() - net()).toFixed(2)) + c("ශ්වසන ලබ්ධිය", d.rq.toFixed(2)) : "");
      ctx.pane.innerHTML = h + (rows ? '<div class="px-tbl"><h4>ප්‍රතිඵල</h4><div class="px-tw"><table><tbody>' + rows + "</tbody></table></div></div>" : ""); wire();
    }
    function wire() {
      const p = ctx.pane; on(p, "#pxGo", () => go(S.step + 1)); on(p, "#pxZ1", () => look("koh")); on(p, "#pxZ2", () => look("wat"));
      on(p, "#pxRead", () => { const a = num(p, "#pxA"), b = num(p, "#pxB"); if (isNaN(a) || isNaN(b)) return ctx.hint("පාඨාංක දෙක ම ලියන්න.", 2600); if (Math.abs(a - d.rise[0]) > .16) return ctx.hint("KOH ශ්වසනමානයේ පාඨාංකය නැවත බලන්න.", 3000); if (Math.abs(b - d.rise[1]) > .16) return ctx.hint("ජලය සහිත ශ්වසනමානයේ පාඨාංකය නැවත බලන්න.", 3000); d.read = [a, b]; save(); render(); });
      on(p, "#pxOx", () => { const v = num(p, "#pxO"); if (!(Math.abs(v - o2()) < .12)) return ctx.hint("නැවත බලන්න: පරිමාව = හරස්කඩ වර්ගඵලය × මට්ටමේ ඉහළ යාම", 3400); d.o2 = v; save(); render(); });
      on(p, "#pxRq", () => { const c = num(p, "#pxC"), q = num(p, "#pxQ"), t = o2() - net(); if (!(Math.abs(c - t) < .15)) return ctx.hint("CO₂ පරිමාව නැවත බලන්න.", 3000); if (!(Math.abs(q - t / o2()) < .025)) return ctx.hint("ශ්වසන ලබ්ධිය = CO₂ පරිමාව ÷ O₂ පරිමාව", 3200); d.rq = q; save(); ctx.results.add({ o2: +o2().toFixed(2), rq: q, ts: Date.now() }); render(); });
      on(p, "#pxNew", () => { d.read = [null, null]; d.o2 = d.rq = null; save(); S.step = 1; clock.visible(false); show(1); look("all"); ctx.scrollPane(); render(); });
    }
    show(S.step); render(); ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3000);
    return { dispose() { S.dead = true; }, S };
  }
  function guide8() {
    return SRC + "8</div><h3>ප්‍රරෝහණය වන බීජ යොදා ගනිමින් ශ්වසන ශීඝ්‍රතාව සහ ශ්වසන ලබ්ධිය නිර්ණය කිරීම</h3>" +
      "<h4>අරමුණු</h4><p>• ප්‍රරෝහණය වන බීජවල ශ්වසන ශීඝ්‍රතාව නිර්ණය සඳහා උපකරණ කට්ටලය ඇටවීම<br>• නිරීක්ෂණ හා මිනුම් නිවැරදිව ලබා ගැනීම<br>• උරා ගන්නා O₂ හෝ නිදහස් කරන CO₂ පරිමාව මැනීමෙන් ශ්වසන ශීඝ්‍රතාව නිර්ණය කිරීම<br>• ශ්වසන ලබ්ධිය නිර්ණය කිරීම</p>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>මුං බීජ, ශ්වසනමාන දෙකක්, KOH ද්‍රාවණයක්, ජ්වලන නළ, විරාම ඝටිකාවක්, තුලාව, ජල තාපකය, වැස්ලින් / clay.</p>" +
      "<h4>ක්‍රමය</h4><p>1. පැය 8 ක්වත් පොඟවා ගත් මුං බීජ තෙත් කඩදාසියක් මත දිනක් තබන්න.<br>2. එක් එක් ශ්වසනමානයට ප්‍රරෝහණය වන බීජ 25 g බැගින් ඇතුළු කරන්න.<br>3. එකකට KOH සහිත ජ්වලන නළයක් ද, අනෙකට සමාන ජල ප්‍රමාණයක් සහිත නළයක් ද දමන්න.<br>4. වැස්ලින් / clay යොදා වායුරෝධක කර ජල තාපකයක තබන්න.<br>5. කරාමය (C) මගින් A හා B මට්ටම් සමාන කර මුල් පිහිටීම ලකුණු කරන්න.<br>6. පැය දෙකකට පසු මට්ටම්වල වෙනස මැන සටහන් කරන්න.</p>" +
      "<h4>ගණනය</h4><p>KOH සහිත ශ්වසනමානය: නිදහස් වන CO₂ සියල්ල KOH උරා ගනී. වෙනස = උරා ගත් O₂ පරිමාව.<br>ජලය සහිත ශ්වසනමානය: වෙනස = O₂ − CO₂.<br>ශ්වසන ලබ්ධිය = නිදහස් කළ CO₂ පරිමාව ÷ උරා ගත් O₂ පරිමාව.</p>" +
      "<h4>සටහන</h4><p>මෙහි පරිමාව = නළයේ හරස්කඩ වර්ගඵලය × මට්ටමේ වෙනස ලෙස ගනු ලැබේ. මට්ටම් අසමාන වූ විට ප්ලාස්කුව තුළ පීඩනයේ ඇති වන කුඩා වෙනස නොසලකා හැරේ; එබැවින් සැබෑ පරිමාව මෙයට වඩා මඳක් වැඩි ය.</p>";
  }
})();
