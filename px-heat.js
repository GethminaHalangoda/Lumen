/* Lumen Practicals · Physics · Experiments 24–27 (NIE A/L Physics Practical Handbook)
   24: Pressure and absolute temperature of a gas at constant volume (p ∝ T).
   25: Specific heat capacity of a solid (lead shots) by the method of mixtures.
   26: Specific heat capacity of a liquid by the method of cooling.
   27: Specific latent heat of fusion of ice by the method of mixtures.

   Every lab runs a small heat balance: heat flows between bodies in proportion to their temperature
   difference, a little is always lost to the room, so readings must be taken the way the handbook says. */
(function () {
  "use strict";
  const PX = window.PX;
  const D2R = Math.PI / 180;
  const C_CU = 390, C_W = 4200, C_PB = 128, L_ICE = 3.34e5;     // J kg⁻¹ K⁻¹ and J kg⁻¹ (data book values)
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ---------- the bench, materials and pieces shared by the four labs ---------- */
  function room(ctx) {
    const T = ctx.THREE, st = ctx.stage, kit = PX.kit(T), scene = st.scene;
    const benchTex = kit.canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#cfd5dc"; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = "rgba(40,50,60," + Math.random() * .05 + ")"; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
    benchTex.wrapS = benchTex.wrapT = T.RepeatWrapping; benchTex.repeat.set(4, 2);
    const bench = new T.Mesh(new T.BoxGeometry(160, 2, 70), new T.MeshStandardMaterial({ map: benchTex, roughness: .55 }));
    bench.position.set(0, -1, 0); scene.add(bench);
    const wall = new T.Mesh(new T.PlaneGeometry(220, 140), new T.MeshStandardMaterial({ color: 0xe8ebf0, roughness: .9 }));
    wall.position.set(0, 60, -30); scene.add(wall);
    const R = {
      T, st, kit, scene,
      metal: new T.MeshStandardMaterial({ color: 0x9aa3ad, metalness: .85, roughness: .3 }),
      dark: new T.MeshStandardMaterial({ color: 0x2b3038, metalness: .5, roughness: .5 }),
      copper: new T.MeshStandardMaterial({ color: 0xc97b4a, metalness: .9, roughness: .28 }),
      glass: op => new T.MeshPhysicalMaterial({ color: 0xf2fbff, transparent: true, opacity: (op || .25) * .8, roughness: .04, envMapIntensity: 1.1, clearcoat: 1, side: T.DoubleSide, depthWrite: false }),
      water: (op, col) => kit.liquid(col || 0xa9d6ff, op == null ? .42 : op)
    };
    /** A tripod with gauze and a Bunsen burner under it (the flame toggles). */
    R.heater = (x, z) => {
      const g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
      [0, 120, 240].forEach(a => { const leg = new T.Mesh(new T.CylinderGeometry(.35, .35, 18, 8), R.metal); const r = 5.2; leg.position.set(Math.cos(a * D2R) * r, 9, Math.sin(a * D2R) * r); leg.rotation.z = -Math.cos(a * D2R) * .16; leg.rotation.x = Math.sin(a * D2R) * .16; g.add(leg); });
      const ring = new T.Mesh(new T.TorusGeometry(6, .4, 8, 24), R.metal); ring.rotation.x = Math.PI / 2; ring.position.y = 18; g.add(ring);
      const gauze = new T.Mesh(new T.BoxGeometry(14, .2, 14), new T.MeshStandardMaterial({ color: 0x8c8f94, metalness: .6, roughness: .6 })); gauze.position.y = 18.3; g.add(gauze);
      const bBase = new T.Mesh(new T.CylinderGeometry(3, 3.4, 1.2, 20), R.dark); bBase.position.y = .6; g.add(bBase);
      const bTube = new T.Mesh(new T.CylinderGeometry(.9, 1, 9, 16), R.metal); bTube.position.y = 5.7; g.add(bTube);
      const flame = new T.Mesh(new T.ConeGeometry(1.1, 5, 16, 1, true), new T.MeshBasicMaterial({ color: 0x5a8dff, transparent: true, opacity: .75, depthWrite: false, blending: T.AdditiveBlending })); flame.position.y = 12.6; flame.visible = false; g.add(flame);
      const flame2 = new T.Mesh(new T.ConeGeometry(.6, 2.6, 12, 1, true), new T.MeshBasicMaterial({ color: 0xa8d8ff, transparent: true, opacity: .9, depthWrite: false, blending: T.AdditiveBlending })); flame2.position.y = 11.6; flame2.visible = false; g.add(flame2);
      return { g, top: 18.4, on(v) { flame.visible = flame2.visible = !!v; st.invalidate(); } };
    };
    /** A glass beaker (lathe) with water in it. */
    R.beaker = (x, y, z, r, h, fill, col) => {
      const prof = [[0, .05], [r - .1, .05], [r, .2], [r, h], [r + .3, h + .3]].map(p => new T.Vector2(p[0], p[1]));
      const gl = new T.Mesh(new T.LatheGeometry(prof, 40), R.glass(.2)); gl.position.set(x, y, z); gl.renderOrder = 7; scene.add(gl);
      const wm = R.water(.2, col);   // clear enough to see what stands in it
      const w = new T.Mesh(new T.CylinderGeometry(r - .1, r - .1, 1, 40), wm); w.renderOrder = 3; scene.add(w);
      const b = { gl, w, mat: wm, x, y, z, r, h, level: 0 };
      b.set = lv => { b.level = lv; w.visible = lv > .05; w.scale.y = Math.max(.01, lv); w.position.set(x, y + .1 + lv / 2, z); st.invalidate(); };
      b.set(fill * h);
      return b;
    };
    /** A polished copper calorimeter with a stirrer (and optional lid). */
    R.calorimeter = (opt) => {
      opt = opt || {};
      const g = new T.Group(); scene.add(g);
      const r = opt.r || 3.2, h = opt.h || 7.5;
      const prof = [[0, 0], [r, 0], [r, h], [r + .2, h + .1]].map(p => new T.Vector2(p[0], p[1]));
      const body = new T.Mesh(new T.LatheGeometry(prof, 40), new T.MeshStandardMaterial({ color: 0xd08a57, metalness: .92, roughness: .22, side: T.DoubleSide })); g.add(body);
      const wm = R.water(.55, opt.col);
      const w = new T.Mesh(new T.CylinderGeometry(r - .08, r - .08, 1, 36), wm); w.renderOrder = 3; g.add(w);
      const stir = new T.Group(); g.add(stir);
      const sRod = new T.Mesh(new T.CylinderGeometry(.1, .1, h + 4, 8), R.copper); sRod.position.set(r * .55, (h + 4) / 2 + .3, 0); stir.add(sRod);
      const sRing = new T.Mesh(new T.TorusGeometry(r * .7, .1, 6, 24), R.copper); sRing.rotation.x = Math.PI / 2; sRing.position.y = .6; stir.add(sRing);
      let lid = null;
      if (opt.lid) { lid = new T.Mesh(new T.CylinderGeometry(r + .25, r + .25, .25, 36), new T.MeshStandardMaterial({ color: 0x6b4a2f, roughness: .7 })); lid.position.y = h + .25; g.add(lid); }
      const c = { g, w, mat: wm, stir, r, h, lid, level: 0 };
      c.set = lv => { c.level = lv; w.visible = lv > .05; w.scale.y = Math.max(.01, lv); w.position.y = .05 + lv / 2; st.invalidate(); };
      c.set(0);
      return c;
    };
    /** A thermometer (red alcohol column) that can be placed anywhere; set(θ) moves the column. */
    R.thermometer = (len, max) => {
      const g = new T.Group(); scene.add(g);
      const tGlass = new T.Mesh(new T.CylinderGeometry(.28, .28, len, 12), R.glass(.5)); tGlass.position.y = len / 2 + .5; tGlass.renderOrder = 6; g.add(tGlass);
      const bulb = new T.Mesh(new T.SphereGeometry(.42, 12, 10), new T.MeshStandardMaterial({ color: 0xc81e1e, roughness: .3 })); bulb.position.y = .4; g.add(bulb);
      const col = new T.Mesh(new T.CylinderGeometry(.11, .11, 1, 8), new T.MeshBasicMaterial({ color: 0xd62828 })); g.add(col);
      const t = { g, set(th) { const l = Math.max(.15, Math.min(1, th / max)) * (len - 1); col.scale.y = l; col.position.y = .6 + l / 2; st.invalidate(); } };
      t.set(25);
      return t;
    };
    /** A small top-pan balance; its reading is shown in the side panel. */
    R.balance = (x, z) => {
      const g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
      const base = new T.Mesh(new T.BoxGeometry(12, 2.2, 10), new T.MeshStandardMaterial({ color: 0xe9ecef, roughness: .5 })); base.position.y = 1.1; g.add(base);
      const pan = new T.Mesh(new T.CylinderGeometry(4, 4, .3, 32), R.metal); pan.position.y = 2.5; g.add(pan);
      const scr = new T.Mesh(new T.BoxGeometry(5, 1.4, .2), new T.MeshStandardMaterial({ color: 0x1a2a1f, emissive: 0x0f3d1e, emissiveIntensity: .6 })); scr.position.set(0, 1.2, 5.05); g.add(scr);
      return { g, top: 2.65, x, z };
    };
    return R;
  }
  const slider = (id, label, min, max, step, val, ends) => '<div class="px-slider"><label><span>' + (ends ? ends[0] : "") + "</span><span>" + label + "</span><span>" + (ends ? ends[1] : "") + '</span></label><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"></div>';
  const speedChips = S => '<div class="px-chips">' + [1, 5, 20].map(sp => '<button type="button" class="px-chip" data-sp="' + sp + '" aria-pressed="' + (sp === S.speed) + '">×' + sp + "</button>").join("") + "</div>";
  const on = (pane, id, fn) => { const b = pane.querySelector(id); if (b) b.onclick = fn; };
  const flyTo = async (st, obj, pos, ms, lift) => {
    const from = obj.position.clone(), to = pos.clone ? pos : new st.THREE.Vector3(pos[0], pos[1], pos[2]);
    await st.tween(ms || 900, k => { obj.position.lerpVectors(from, to, k); obj.position.y += Math.sin(k * Math.PI) * (lift == null ? 6 : lift); st.invalidate(); });
  };

  PX.heatKit = { room, slider, speedChips, on, flyTo, C_CU, C_W, rnd };   // shared with px-heat2.js and px-elec.js

  /* ============================================================
     24 Pressure and absolute temperature at constant volume
     ============================================================ */
  PX.register({ id: "press24", guide: guide24, build: build24 });

  function build24(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-press24", null);
    if (!d) { d = { t0: 28 + rnd(0, 2.5), p0: 100.4 + rnd(0, 1.2), f: .03 + rnd(0, .02) }; PX.store.set("px-press24", d); }
    const T0 = d.t0 + 273.15;
    // the air in the bulb follows the water; a little air in the connecting tube stays at room temperature
    const pOf = tg => d.p0 / ((1 - d.f) * T0 / (tg + 273.15) + d.f);
    const S = { tw: d.t0, tg: d.t0, burner: false, stir: 0, speed: 1 };
    const heat = R.heater(0, 0);
    const bk = R.beaker(0, heat.top, 0, 7.5, 16, .82);
    // round-bottomed flask (the bulb), held under water by its neck
    const flask = new T.Group(); flask.position.set(-1, heat.top + 6.2, 0); R.scene.add(flask);
    const fb = new T.Mesh(new T.SphereGeometry(4.6, 32, 24), R.glass(.32)); fb.renderOrder = 6; flask.add(fb);
    const fAir = new T.Mesh(new T.SphereGeometry(4.45, 28, 20), new T.MeshBasicMaterial({ color: 0xdff1ff, transparent: true, opacity: .18, depthWrite: false })); fAir.renderOrder = 5; flask.add(fAir);
    const neck = new T.Mesh(new T.CylinderGeometry(1, 1, 9, 16, 1, true), R.glass(.35)); neck.position.y = 8.5; neck.renderOrder = 6; flask.add(neck);
    const bung = new T.Mesh(new T.CylinderGeometry(1.15, .95, 1.6, 16), new T.MeshStandardMaterial({ color: 0x3a3a3a, roughness: .9 })); bung.position.y = 13.4; flask.add(bung);
    // capillary to the gauge
    const cap = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-1, heat.top + 20.3, 0), new T.Vector3(-1, heat.top + 26, 0), new T.Vector3(6, heat.top + 28, 0), new T.Vector3(16, heat.top + 25, 0)]), 40, .16, 8), R.glass(.6)); R.scene.add(cap);
    // the pressure gauge on its stand
    const gst = new T.Group(); gst.position.set(19, 0, 0); R.scene.add(gst);
    const gBase = new T.Mesh(new T.BoxGeometry(9, .8, 8), R.dark); gBase.position.y = .4; gst.add(gBase);
    const gRod = new T.Mesh(new T.CylinderGeometry(.45, .45, heat.top + 24, 12), R.metal); gRod.position.set(0, (heat.top + 24) / 2, -2); gst.add(gRod);
    const gauge = new T.Group(); gauge.position.set(0, heat.top + 23, 0); gst.add(gauge);
    const gCase = new T.Mesh(new T.CylinderGeometry(4.6, 4.6, 1.6, 40), new T.MeshStandardMaterial({ color: 0x2b3038, metalness: .6, roughness: .35 })); gCase.rotation.x = Math.PI / 2; gauge.add(gCase);
    const faceTex = R.kit.canvasTex(512, 512, (g, w) => {
      g.fillStyle = "#fbfbf7"; g.beginPath(); g.arc(w / 2, w / 2, w / 2, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#1b1b1b"; g.fillStyle = "#1b1b1b"; g.textAlign = "center"; g.textBaseline = "middle";
      for (let i = 0; i <= 200; i += 2) {
        const a = (-225 + i / 200 * 270) * D2R, r1 = w * .43, r2 = w * (i % 20 === 0 ? .35 : i % 10 === 0 ? .38 : .405);
        g.lineWidth = i % 20 === 0 ? 4 : 2; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * r1, w / 2 + Math.sin(a) * r1); g.lineTo(w / 2 + Math.cos(a) * r2, w / 2 + Math.sin(a) * r2); g.stroke();
        if (i % 20 === 0) { g.font = "bold 30px sans-serif"; g.fillText(String(i), w / 2 + Math.cos(a) * w * .28, w / 2 + Math.sin(a) * w * .28); }
      }
      g.font = "bold 26px sans-serif"; g.fillText("kPa", w / 2, w * .68); g.font = "20px sans-serif"; g.fillText("× 10³ N m⁻²", w / 2, w * .75);
    });
    const face = new T.Mesh(new T.CircleGeometry(4.2, 48), new T.MeshBasicMaterial({ map: faceTex })); face.position.z = .82; gauge.add(face);
    const needle = new T.Mesh(new T.BoxGeometry(3.4, .14, .06), new T.MeshBasicMaterial({ color: 0xc81e1e })); needle.geometry.translate(1.4, 0, 0); needle.position.z = .9; gauge.add(needle);
    const hub = new T.Mesh(new T.CylinderGeometry(.3, .3, .2, 16), new T.MeshBasicMaterial({ color: 0x222222 })); hub.rotation.x = Math.PI / 2; hub.position.z = .95; gauge.add(hub);
    // thermometer and stirrer in the water
    const th = R.thermometer(30, 110); th.g.position.set(4.6, heat.top + 1, 1.5);
    const stirrer = new T.Mesh(new T.TorusGeometry(5.6, .14, 6, 28), R.glass(.7)); stirrer.rotation.x = Math.PI / 2; R.scene.add(stirrer);
    const sRod = new T.Mesh(new T.CylinderGeometry(.14, .14, 22, 8), R.glass(.7)); R.scene.add(sRod);
    st.label("උෂ්ණත්වමානය", new T.Vector3(4.6, heat.top + 33, 1.5), "tag"); st.label("පීඩනමානය", new T.Vector3(19, heat.top + 29, 0), "tag"); st.label("වායු බල්බය", new T.Vector3(-8, heat.top + 6, 0), "tag");
    const o = st.orbit, VIEWS = {
      all: st.camera.aspect < .9 ? { theta: .3, phi: 1.15, dist: 92, target: new T.Vector3(8, 24, 0) } : { theta: .3, phi: 1.15, dist: 80, target: new T.Vector3(8, 24, 0) },
      gauge: { theta: 0, phi: 1.5, dist: 20, target: new T.Vector3(19, heat.top + 23, 0) }
    };
    o.minDist = 12; o.maxDist = 200; o.panLimit = 40; Object.assign(o, VIEWS.all); o.target.copy(VIEWS.all.target); o.apply();
    st.panCenter = new T.Vector3(8, 24, 0);
    ctx.views([["all", "සියල්ල"], ["gauge", "පීඩනමානය"]], "all", k => st.fly(VIEWS[k]));

    const readT = () => Math.round(S.tw * 2) / 2, readP = () => Math.round(pOf(S.tg) * 2) / 2;   // gauge: nearest 0.5 kPa
    const readout = () => '<div><small>උෂ්ණත්වමානය θ</small><b>' + readT().toFixed(1) + ' °C</b></div><div><small>පීඩනමානය p</small><b>' + readP().toFixed(1) + ' kPa</b></div><div><small>දාහකය</small><b>' + (S.burner ? "දැල්වී ඇත" : "ඉවත් කර ඇත") + "</b></div>";
    function visuals() {
      th.set(S.tw);
      needle.rotation.z = -(-225 + pOf(S.tg) / 200 * 270) * D2R;
      const sy = S.stir > 0 ? Math.sin(performance.now() / 120) * 2.2 : 0;
      stirrer.position.set(0, heat.top + 3 + sy, 0); sRod.position.set(5.5, heat.top + 13 + sy, -1.2);
      bk.mat.color.setHSL(.57, .65, .7 - Math.max(0, S.tw - 30) * .0015);
      const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout();
      st.invalidate();
    }
    st.tick(dt => {
      const s = dt / 1000 * S.speed;
      S.tw += ((S.burner ? .5 : 0) - .004 * (S.tw - d.t0)) * s;
      S.tw = Math.min(S.tw, 99.6);
      S.tg += (S.tw - S.tg) * Math.min(1, (.05 + (S.stir > 0 ? .35 : 0)) * s);
      if (S.stir > 0) S.stir -= dt / 1000;
      visuals();
      return true;
    });

    let justAdded = 0;
    function results() {
      const rows = ctx.results.all(), pts = rows.map(r => [r.th + 273, r.p / 100]);
      const fit = pts.length >= 3 ? ui.linfit(pts) : null;
      return '<div class="px-tbl"><h4>24.1 වගුව' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" +
        (rows.length ? '<div class="px-tw"><table><thead><tr><th>#</th><th>θ / °C</th><th>T / K</th><th>p / 10⁵ N m⁻²</th></tr></thead><tbody>' +
          rows.map((r, i) => "<tr" + (justAdded === r.ts ? ' class="new"' : "") + "><td>" + (i + 1) + "</td><td>" + r.th.toFixed(1) + "</td><td>" + (r.th + 273).toFixed(1) + "</td><td>" + (r.p / 100).toFixed(3) + "</td></tr>").join("") + "</tbody></table></div>"
          : '<div class="px-empty">සෑම 10 °C පමණ උෂ්ණත්ව වැඩිවීමකට පසු θ හා p සටහන් කරන්න (පාඨාංක හයක්).</div>') + "</div>" +
        (pts.length >= 2 ? '<div class="px-graph"><h4>p එදිරියෙන් T</h4><canvas id="pxPlot" width="640" height="440"></canvas>' +
          (fit ? "<p>රේඛාව T අක්ෂය හමු වන්නේ T ≈ " + (-fit.c / fit.m).toFixed(0) + " K (θ ≈ " + (-fit.c / fit.m - 273).toFixed(0) + " °C) හි දී ය. රේඛාව මූල ලක්ෂ්‍යය ආසන්නයෙන් යන නිසා <b class=\"px-good\">නියත පරිමාවේ දී p ∝ T</b> වේ (පීඩන නියමය).</p>" : "") + "</div>" : "");
    }
    function render() {
      const n = ctx.results.all().length;
      const h = ui.step(1, 1, "රත් කරමින් පාඨාංක ගැනීම",
        "ජලය කලතමින් සෙමින් රත් කරන්න. උෂ්ණත්වය 10 °C පමණ වැඩි වූ විට දාහකය ඉවත් කර, ජලය කලතා, උෂ්ණත්වය නිශ්චල වූ විට උෂ්ණත්වමානයේ හා පීඩනමානයේ පාඨාංක සටහන් කරන්න. පාඨාංක හයක් ගන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" + speedChips(S) +
        '<div class="px-row"><button type="button" class="px-btn ' + (S.burner ? "warn" : "") + ' wide" id="pxBurn">' + (S.burner ? "දාහකය ඉවත් කරන්න" : "දාහකය දල්වා රත් කරන්න") + '</button><button type="button" class="px-btn wide" id="pxStir">කලතන්න</button></div>' +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">θ හා p සටහන් කරන්න (' + n + ")</button></div>" +
        '<p class="px-tip">ඉඟිය: පීඩනමානය හොඳින් කියවීමට ඉහළින් ඇති “පීඩනමානය” බොත්තම ඔබන්න.</p>');
      ctx.pane.innerHTML = h + results(); justAdded = 0; wire();
      const rows = ctx.results.all();
      ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: rows.map(r => [r.th + 273, r.p / 100]), color: "#7048e8", fit: "line" }], xLabel: "T / K", yLabel: "p / 10⁵ N m⁻²", xRange: [0, 400], yRange: [0, 1.5] });
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      pane.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => { S.speed = +b.dataset.sp; render(); });
      on(pane, "#pxBurn", () => { S.burner = !S.burner; heat.on(S.burner); if (!S.burner) ctx.hint("ජලය කලතා, පාඨාංක නිශ්චල වන තුරු රැඳී සිටින්න", 2600); render(); });
      on(pane, "#pxStir", () => { S.stir = 3; });
      on(pane, "#pxRec", () => {
        if (S.burner) { ctx.hint("පළමුව දාහකය ඉවත් කරන්න", 2400); return; }
        if (Math.abs(S.tw - S.tg) > .3) { ctx.hint("බල්බයේ වාතය තවම රත් වෙමින් පවතී. ජලය කලතා පීඩනමානයේ කටුව නවතින තුරු රැඳී සිටින්න.", 3200); return; }
        const rows = ctx.results.all(), t = readT();
        if (rows.some(r => Math.abs(r.th - t) < 5)) { ctx.hint("තවත් 10 °C පමණ රත් කර ඊළඟ පාඨාංකය ගන්න", 2600); return; }
        const ts = Date.now(); ctx.results.add({ th: t, p: readP(), ts }); justAdded = ts; render();
      });
    }
    visuals(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     25 Specific heat capacity of lead shots by the method of mixtures
     ============================================================ */
  PX.register({ id: "mix25", guide: guide25, build: build25 });

  function build25(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    const troom = 28.5 + rnd(0, 2);
    const fresh = () => ({ m1: .052 + rnd(0, .008), mw: .058 + rnd(0, .008), mpb: .42 + rnd(0, .06) });
    let d = fresh();
    const S = { step: 1, m: null, m1: null, m2: null, m3: null, t1: null, t2: null, t3: null, tw: troom, tpb: troom, heater: false, mixed: false, stir: 0, speed: 1, peak: troom, busy: false };
    const heat = R.heater(-14, 0);
    const hb = R.beaker(-14, heat.top, 0, 6, 14, .7);
    // boiling tube of lead shots in the heater, with the 0–100 °C thermometer
    const tube = new T.Group(); tube.position.set(-14, heat.top + 2, 0); R.scene.add(tube);
    const tGl = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 17, 20, 1, true), R.glass(.35)); tGl.position.y = 8.5; tGl.renderOrder = 6; tube.add(tGl);
    const shots = new T.Group(); tube.add(shots);
    const leadMat = new T.MeshStandardMaterial({ color: 0x6f7680, metalness: .7, roughness: .45 });
    const shot = new T.InstancedMesh(new T.SphereGeometry(.32, 14, 10), leadMat, 70), sm = new T.Matrix4(); shot.castShadow = shot.receiveShadow = true; shot.frustumCulled = false;      // all 70 drawn in one go; the lowest are last, so they leave first
    for (let i = 0; i < 70; i++) shot.setMatrixAt(69 - i, sm.makeTranslation(rnd(-1.05, 1.05), .4 + (i / 70) * 5.5 + rnd(-.2, .2), rnd(-1.05, 1.05))); shots.add(shot);
    const thHot = R.thermometer(22, 110); thHot.g.position.set(-14.6, heat.top + 3, .4);
    // calorimeter, balance, water jug and the 0–50 °C thermometer
    const cal = R.calorimeter({ r: 3.2, h: 7.5 }); cal.g.position.set(14, 0, 4);
    const bal = R.balance(14, -10);
    const jug = R.beaker(28, 0, 2, 3.4, 9, .75);
    const thMix = R.thermometer(14, 55); thMix.g.position.set(15.2, 1, 4.4);
    const lblC = st.label("කැලරිමීටරය", new T.Vector3(14, 12, 4), "tag"), lblL = st.label("ඊයම් ගුලි", new T.Vector3(-20, heat.top + 12, 0), "tag");
    const o = st.orbit, VIEWS = {
      all: st.camera.aspect < .9 ? { theta: .25, phi: 1.12, dist: 100, target: new T.Vector3(4, 14, 0) } : { theta: .25, phi: 1.12, dist: 82, target: new T.Vector3(4, 14, 0) },
      cal: { theta: .1, phi: 1.2, dist: 30, target: new T.Vector3(14, 6, 2) }
    };
    o.minDist = 12; o.maxDist = 200; o.panLimit = 40; Object.assign(o, VIEWS.all); o.target.copy(VIEWS.all.target); o.apply();
    st.panCenter = new T.Vector3(4, 14, 0);
    ctx.views([["all", "සියල්ල"], ["cal", "කැලරිමීටරය"]], "all", k => st.fly(VIEWS[k]));

    const Cw = () => d.m1 * C_CU + d.mw * C_W, Cpb = () => d.mpb * C_PB;
    const r2 = x => Math.round(x * 100) / 100, g01 = kg => Math.round(kg * 1e4) / 10;   // balance reads 0.1 g
    const readMix = () => Math.round(S.tw * 10) / 10, readHot = () => Math.round(S.tpb * 2) / 2;
    function readout() {
      return '<div><small>තුලාව</small><b>' + (S.m == null ? "—" : S.m.toFixed(1) + " g") + '</b></div>' +
        (S.step <= 3 ? '<div><small>ඊයම් ගුලි θ (0–100 °C)</small><b>' + readHot().toFixed(1) + " °C</b></div>" : "") +
        '<div><small>කැලරිමීටරය θ (0–50 °C)</small><b>' + (S.step >= 2 ? readMix().toFixed(1) + " °C" : "—") + "</b></div>";
    }
    function visuals() {
      thHot.set(S.tpb); thMix.set(S.tw);
      const sy = S.stir > 0 ? Math.sin(performance.now() / 110) * 1.6 : 0; cal.stir.position.y = Math.max(0, sy);
      const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout();
      st.invalidate();
    }
    let rate = 0;
    st.tick(dt => {
      const s = dt / 1000 * S.speed;
      if (!S.mixed) {
        // lead in the heater: approaches the boiling water (99.5 °C)
        const target = S.heater ? 99.6 : troom;
        const before = S.tpb; S.tpb += (target - S.tpb) * Math.min(1, .03 * s); rate = (S.tpb - before) / Math.max(1e-6, s);
        S.tw += (troom - S.tw) * Math.min(1, .0008 * s);
      } else {
        // lead and water exchange heat; the calorimeter loses a little to the room
        const hx = (S.stir > 0 ? 9 : 3) * (S.tpb - S.tw) * s, loss = .14 * (S.tw - troom) * s;
        const before = S.tw;
        S.tpb -= hx / Cpb(); S.tw += (hx - loss) / Cw();
        rate = (S.tw - before) / Math.max(1e-6, s);
        if (S.tw > S.peak) S.peak = S.tw;
      }
      if (S.stir > 0) S.stir -= dt / 1000;
      visuals();
      return true;
    });

    const TOTAL = 6;
    function render() {
      let h = "";
      const rd = '<div class="px-readout" id="pxRd">' + readout() + "</div>";
      if (S.step === 1) h = ui.step(1, TOTAL, "හිස් කැලරිමීටරය කිරීම", "මන්ථය සමඟ හිස් කැලරිමීටරය තුලාව මත තබා එහි ස්කන්ධය m₁ මැන ගන්න.", rd + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxW1"' + (S.busy ? " disabled" : "") + ">කැලරිමීටරය කිරන්න</button></div>");
      else if (S.step === 2) h = ui.step(2, TOTAL, "ජලය දමා නැවත කිරීම", "කැලරිමීටරයේ ඉහළ කෙළවරට සෙන්ටිමීටරයක් පමණ පහළ වන තෙක් කාමර උෂ්ණත්වයේ ඇති ජලය පුරවා ස්කන්ධය m₂ මැන, ජලයේ ආරම්භක උෂ්ණත්වය θ₁ සටහන් කරන්න.",
        rd + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxW2"' + (S.busy ? " disabled" : "") + ">ජලය දමා කිරා θ₁ සටහන් කරන්න</button></div>");
      else if (S.step === 3) h = ui.step(3, TOTAL, "ඊයම් ගුලි රත් කිරීම", "ඊයම් ගුලි සහිත නළය ජල තාපකයේ තබා ජලය නටන තෙක් රත් කරන්න. උෂ්ණත්වමානයේ පාඨාංකය නියත වූ විට ඊයම් ගුලිවල උෂ්ණත්වය θ₂ සටහන් කරන්න.",
        rd + speedChips(S) + '<div class="px-row"><button type="button" class="px-btn ' + (S.heater ? "warn" : "") + ' wide" id="pxHeat">' + (S.heater ? "තාපකය ක්‍රියාත්මකයි" : "තාපකය දල්වන්න") + '</button></div><div class="px-row"><button type="button" class="px-btn pri wide" id="pxT2">θ₂ සටහන් කරන්න</button></div>');
      else if (S.step === 4) h = ui.step(4, TOTAL, "මිශ්‍ර කිරීම හා උපරිම උෂ්ණත්වය", "රත් වූ ඊයම් ගුලි වහාම කැලරිමීටරයේ ජලයට දමා හොඳින් කලතන්න. මිශ්‍රණයේ උෂ්ණත්වය නැඟී ලැබෙන උපරිම අගය θ₃ සටහන් කරන්න. ඊයම් හොඳ සන්නායකයක් නිසා උපරිමය ඉක්මනින් ලැබේ.",
        rd + speedChips(S) + (!S.mixed ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxMix"' + (S.busy ? " disabled" : "") + ">ඊයම් ගුලි කැලරිමීටරයට දමන්න</button></div>" :
          '<div class="px-row"><button type="button" class="px-btn wide" id="pxStir">කලතන්න</button><button type="button" class="px-btn pri wide" id="pxT3">උපරිම θ₃ සටහන් කරන්න</button></div>'));
      else if (S.step === 5) h = ui.step(5, TOTAL, "අවසාන ස්කන්ධය", "කැලරිමීටරය සහ එහි අන්තර්ගතය නැවත කිරා ස්කන්ධය m₃ සටහන් කරන්න.", rd + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxW3"' + (S.busy ? " disabled" : "") + ">කැලරිමීටරය කිරන්න</button></div>");
      else {
        const m1 = S.m1 / 1000, m2 = S.m2 / 1000, m3 = S.m3 / 1000;
        const c3 = (m1 * C_CU + (m2 - m1) * C_W) * (S.t3 - S.t1) / ((m3 - m2) * (S.t2 - S.t3));
        h = ui.step(6, TOTAL, "ගණනය", "තාප හානියක් නොමැති නම්, ඊයම් ගුලි මඟින් පිට කළ තාපය = ජලය හා කැලරිමීටරය ලබා ගත් තාපය.",
          '<div class="eq">(m₃ − m₂) c₃ (θ₂ − θ₃) = [m₁c₁ + (m₂ − m₁)c₂] (θ₃ − θ₁)</div>' +
          '<div class="px-readout"><div><small>ඊයම්වල විශිෂ්ට තාප ධාරිතාව c₃</small><b>' + c3.toFixed(0) + ' J kg⁻¹ K⁻¹</b></div><div><small>සම්මත අගය</small><b>' + C_PB + '</b></div><div><small>ප්‍රතිශත දෝෂය</small><b>' + Math.abs((c3 - C_PB) / C_PB * 100).toFixed(1) + "%</b></div></div>" +
          '<p class="px-tip">c₁ (තඹ) = ' + C_CU + " J kg⁻¹ K⁻¹, c₂ (ජලය) = " + C_W + " J kg⁻¹ K⁻¹ ලෙස ගෙන ඇත. උපරිම උෂ්ණත්වය සටහන් කිරීම ප්‍රමාද වුවහොත් තාප හානිය නිසා c₃ අඩු අගයක් ලැබේ.</p>" +
          '<div class="px-row"><button type="button" class="px-btn wide" id="pxAgain">නැවත කරන්න</button></div>');
      }
      ctx.pane.innerHTML = h + table(); wire();
    }
    function table() {
      const row = (k, v, u) => "<tr><td>" + k + "</td><td>" + (v == null ? "" : v + " " + u) + "</td></tr>";
      return '<div class="px-tbl"><h4>පාඨාංක</h4><div class="px-tw"><table><tbody>' +
        row("m₁ (කැලරිමීටරය + මන්ථය)", S.m1 == null ? null : S.m1.toFixed(1), "g") + row("m₂ (+ ජලය)", S.m2 == null ? null : S.m2.toFixed(1), "g") +
        row("θ₁ (ජලයේ ආරම්භක උෂ්ණත්වය)", S.t1 == null ? null : S.t1.toFixed(1), "°C") + row("θ₂ (රත් කළ ඊයම් ගුලි)", S.t2 == null ? null : S.t2.toFixed(1), "°C") +
        row("θ₃ (මිශ්‍රණයේ උපරිම උෂ්ණත්වය)", S.t3 == null ? null : S.t3.toFixed(1), "°C") + row("m₃ (+ ඊයම් ගුලි)", S.m3 == null ? null : S.m3.toFixed(1), "g") + "</tbody></table></div></div>";
    }
    const toBalance = async () => { S.busy = true; render(); await flyTo(st, cal.g, new T.Vector3(bal.x, bal.top, bal.z), 900); thMix.g.visible = false; };
    const offBalance = async () => { await flyTo(st, cal.g, new T.Vector3(14, 0, 4), 800); thMix.g.visible = true; thMix.g.position.set(15.2, 1, 4.4); S.m = null; S.busy = false; };
    function wire() {
      const pane = ctx.pane;
      pane.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => { S.speed = +b.dataset.sp; render(); });
      on(pane, "#pxW1", async () => { await toBalance(); S.m = S.m1 = g01(d.m1); render(); await new Promise(r => setTimeout(r, 900)); await offBalance(); S.step = 2; render(); });
      on(pane, "#pxW2", async () => {
        S.busy = true; render();
        await st.tween(1400, k => { cal.set(k * 6.5); jug.set((1 - k * .55) * .75 * 9); });
        await toBalance(); S.m = S.m2 = g01(d.m1 + d.mw); render(); await new Promise(r => setTimeout(r, 900)); await offBalance();
        S.t1 = readMix(); S.step = 3; render();
      });
      on(pane, "#pxHeat", () => { S.heater = true; heat.on(true); render(); });
      on(pane, "#pxT2", () => {
        if (!S.heater) { ctx.hint("පළමුව තාපකය දල්වන්න", 2400); return; }
        if (S.tpb < 97 || Math.abs(rate) > .03) { ctx.hint("ඊයම් ගුලිවල උෂ්ණත්වය තවම නැඟෙයි. පාඨාංකය නියත වන තුරු රැඳී සිටින්න.", 3000); return; }
        S.t2 = readHot(); S.step = 4; render(); st.fly(VIEWS.cal);
      });
      on(pane, "#pxMix", async () => {
        S.busy = true; render();
        const from = tube.position.clone();
        await st.tween(1100, k => { tube.position.lerpVectors(from, new T.Vector3(11, 15, 4), k); tube.position.y += Math.sin(k * Math.PI) * 8; tube.rotation.z = -k * 2.2; });
        await st.tween(500, k => { shot.count = Math.max(0, Math.min(shot.count, 70 - Math.ceil((k - .2) * 140))); });
        S.mixed = true; S.peak = S.tw; S.stir = 2.5; S.busy = false;
        await st.tween(700, k => { tube.position.lerpVectors(new T.Vector3(11, 15, 4), new T.Vector3(-26, 2, 6), k); tube.rotation.z = -2.2 * (1 - k) - k * Math.PI / 2; });
        cal.set(7.2); render();
      });
      on(pane, "#pxStir", () => { S.stir = 3; });
      on(pane, "#pxT3", () => {
        if (rate > .015) { ctx.hint("උෂ්ණත්වය තවම නැඟෙයි. කලතමින් උපරිමය එන තුරු රැඳී සිටින්න.", 2800); return; }
        S.t3 = readMix(); S.step = 5; render();
        if (S.peak - S.tw > .4) ctx.hint("උපරිමය පසු වී ගොස් ඇත (උපරිමය " + S.peak.toFixed(1) + " °C). ප්‍රමාදය නිසා තාප හානි දෝෂයක් එක් වේ.", 4200);
      });
      on(pane, "#pxW3", async () => { await toBalance(); S.m = S.m3 = g01(d.m1 + d.mw + d.mpb); render(); await new Promise(r => setTimeout(r, 900)); await offBalance(); S.step = 6; render(); });
      on(pane, "#pxAgain", () => {
        d = fresh(); Object.assign(S, { step: 1, m: null, m1: null, m2: null, m3: null, t1: null, t2: null, t3: null, tw: troom, tpb: troom, heater: false, mixed: false, peak: troom });
        heat.on(false); cal.set(0); jug.set(.75 * 9); shot.count = 70; tube.position.set(-14, heat.top + 2, 0); tube.rotation.z = 0; st.fly(VIEWS.all); render();
      });
    }
    lblL.visible(true); lblC.visible(true);
    visuals(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     26 Specific heat capacity of a liquid by the method of cooling
     ============================================================ */
  PX.register({ id: "cool26", guide: guide26, build: build26 });

  function build26(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-cool26", null);
    if (!d) { d = { ta: 28 + rnd(0, 2), m1: .048 + rnd(0, .006), vol: 95 + rnd(0, 10), rho: .80, cl: 2100, hA: 1.45 + rnd(0, .15) }; PX.store.set("px-cool26", d); }
    const runs = PX.store.get("px-cool26-runs", { water: null, liquid: null });
    const S = { phase: "idle", liquid: "water", t: 0, th: d.ta, fan: false, speed: 10, log: [], next: 0, m1: runs.m1 || null, sel1: 60, sel2: 45 };
    const mass = which => which === "water" ? d.vol / 1000 : d.vol * d.rho / 1000;
    const cOf = which => which === "water" ? C_W : d.cl;
    // the calorimeter hanging from a stand, the fan beside it, a stop clock and the balance
    const stand = new T.Group(); R.scene.add(stand);
    const sBase = new T.Mesh(new T.BoxGeometry(14, .8, 10), R.dark); sBase.position.set(-6, .4, -6); stand.add(sBase);
    const sRod = new T.Mesh(new T.CylinderGeometry(.5, .5, 44, 14), R.metal); sRod.position.set(-10, 22, -8); stand.add(sRod);
    const sArm = new T.Mesh(new T.CylinderGeometry(.3, .3, 12, 10), R.metal); sArm.rotation.z = Math.PI / 2; sArm.position.set(-4, 40, -8); stand.add(sArm);
    const cal = R.calorimeter({ r: 3, h: 7, lid: true }); cal.g.position.set(1, 22, -2);
    const strings = new T.Mesh(new T.CylinderGeometry(.05, .05, 11, 6), new T.MeshBasicMaterial({ color: 0x555555 })); strings.position.set(1, 35, -5); strings.rotation.x = .25; R.scene.add(strings);
    const th = R.thermometer(14, 105); th.g.position.set(1.8, 23, -2);
    const fan = new T.Group(); fan.position.set(22, 0, 0); R.scene.add(fan);
    const fBase = new T.Mesh(new T.CylinderGeometry(3.4, 4, 1.2, 24), R.dark); fBase.position.y = .6; fan.add(fBase);
    const fPole = new T.Mesh(new T.CylinderGeometry(.5, .5, 22, 12), R.metal); fPole.position.y = 11; fan.add(fPole);
    const fHead = new T.Group(); fHead.position.y = 23; fHead.rotation.y = -Math.PI / 2 + .25; fan.add(fHead);
    const cage = new T.Mesh(new T.TorusGeometry(5, .2, 8, 36), R.metal); fHead.add(cage);
    const blades = new T.Group(); fHead.add(blades);
    for (let i = 0; i < 4; i++) { const b = new T.Mesh(new T.BoxGeometry(4.2, 1.4, .12), new T.MeshStandardMaterial({ color: 0x4c8bf5, roughness: .4 })); b.geometry.translate(2.2, 0, 0); b.rotation.z = i * Math.PI / 2; blades.add(b); }
    const bal = R.balance(-24, 6);
    st.label("කැලරිමීටරය", new T.Vector3(1, 34, -2), "tag"); st.label("විදුලි පංකාව", new T.Vector3(22, 30, 0), "tag");
    const o = st.orbit, VIEWS = { all: st.camera.aspect < .9 ? { theta: .15, phi: 1.2, dist: 92, target: new T.Vector3(0, 18, 0) } : { theta: .15, phi: 1.2, dist: 78, target: new T.Vector3(0, 18, 0) } };
    o.minDist = 12; o.maxDist = 200; o.panLimit = 40; Object.assign(o, VIEWS.all); o.target.copy(VIEWS.all.target); o.apply();
    st.panCenter = new T.Vector3(0, 18, 0);

    const Cof = which => d.m1 * C_CU + mass(which) * cOf(which);
    const readTh = () => Math.round(S.th * 2) / 2;
    const clock = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
    function readout() {
      return '<div><small>උෂ්ණත්වය θ</small><b>' + readTh().toFixed(1) + ' °C</b></div><div><small>විරාම ඔරලෝසුව</small><b>' + clock(S.t) + '</b></div><div><small>පංකාව</small><b>' + (S.fan ? "ක්‍රියාත්මකයි" : "අක්‍රියයි") + "</b></div>";
    }
    function visuals() {
      th.set(S.th);
      const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout();
      st.invalidate();
    }
    st.tick(dt => {
      if (S.fan) blades.rotation.z += dt / 1000 * 18;
      if (S.phase === "run") {
        const s = dt / 1000 * S.speed;
        const hA = d.hA * (S.fan ? 1 : .55);
        S.th -= hA * (S.th - d.ta) / Cof(S.liquid) * s;
        S.t += s;
        while (S.t >= S.next) { S.log.push([S.next / 60, Math.round(S.th * 2) / 2]); S.next += 30; renderLog(); plot(); }
        if (S.th <= 39.5) { S.phase = "done"; render(); }
      }
      visuals();
      return true;
    });
    function renderLog() {
      const el = ctx.pane.querySelector("#pxLog"); if (!el) return;
      el.innerHTML = S.log.slice(-8).map(p => "<span>" + p[0].toFixed(1) + " min · " + p[1].toFixed(1) + " °C</span>").join("");
    }
    // time taken to cool from a to b on a logged curve (linear interpolation)
    function timeAt(log, th) { for (let i = 1; i < log.length; i++) { const [t0, a] = log[i - 1], [t1, b] = log[i]; if (a >= th && b <= th) return t0 + (a - th) / Math.max(1e-6, a - b) * (t1 - t0); } return null; }
    function render() {
      let h = "";
      const rd = '<div class="px-readout" id="pxRd">' + readout() + "</div>";
      const need = !runs.water ? "water" : !runs.liquid ? "liquid" : null;
      if (!S.m1) h = ui.step(1, 4, "හිස් කැලරිමීටරය කිරීම", "මන්ථය සමඟ හිස් කැලරිමීටරයේ ස්කන්ධය m₁ මැන ගන්න.", rd + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxW1">කැලරිමීටරය කිරන්න</button></div>');
      else if (need) {
        const nm = need === "water" ? "ජලය" : "ද්‍රවය (භූමිතෙල්)";
        h = ui.step(need === "water" ? 2 : 3, 4, nm + " සිසිල් වීම", (need === "water" ? "කැලරිමීටරය" : "කැලරිමීටරයේ ජලය ඉවත් කර හොඳින් පිස දමා, එය") + " 70 °C පමණ දක්වා රත් කළ " + nm + " වලින් ඉහළට සෙන්ටිමීටරයක් පමණ පහළ වන තෙක් " + (need === "liquid" ? "(ජලයේ පරිමාවට සමාන පරිමාවකින්) " : "") + "පුරවා, පියනෙන් වසා ස්ථාවරයෙන් එල්ලන්න. පංකාව ක්‍රියාත්මක කර, කලතමින් තත්පර 30 කට වරක් උෂ්ණත්වය 40 °C පමණ දක්වා බසින තෙක් සටහන් කරන්න.",
          rd + '<div class="px-chips">' + [1, 10, 30].map(sp => '<button type="button" class="px-chip" data-sp="' + sp + '" aria-pressed="' + (sp === S.speed) + '">×' + sp + "</button>").join("") + "</div>" +
          (S.phase === "idle" ? '<div class="px-row"><button type="button" class="px-btn wide" id="pxFan">' + (S.fan ? "පංකාව නවත්වන්න" : "පංකාව ක්‍රියාත්මක කරන්න") + '</button><button type="button" class="px-btn pri wide" id="pxFill">රත් කළ ' + nm + " පුරවා ඔරලෝසුව අරඹන්න</button></div>" :
            S.phase === "run" ? '<div class="px-log" id="pxLog"></div><p class="px-tip">උෂ්ණත්වය 40 °C පමණ වන තෙක් පාඨාංක ස්වයංක්‍රීයව තත්පර 30 කට වරක් සටහන් වේ.</p>' :
              '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxWm">කැලරිමීටරය සහ ' + nm + " කිරන්න</button></div>"));
      } else {
        const tw1 = timeAt(runs.water.log, S.sel1), tw2 = timeAt(runs.water.log, S.sel2), tl1 = timeAt(runs.liquid.log, S.sel1), tl2 = timeAt(runs.liquid.log, S.sel2);
        const ok = tw1 != null && tw2 != null && tl1 != null && tl2 != null && S.sel1 > S.sel2 + 3;
        let res = "";
        if (ok) {
          const tw = (tw2 - tw1) * 60, tl = (tl2 - tl1) * 60, m1 = S.m1 / 1000, m2 = runs.water.m / 1000, m3 = runs.liquid.m / 1000;
          const cl = ((m1 * C_CU + (m2 - m1) * C_W) * tl / tw - m1 * C_CU) / (m3 - m1);
          res = '<div class="px-readout"><div><small>t<sub>w</sub> (ජලය)</small><b>' + tw.toFixed(0) + ' s</b></div><div><small>t<sub>l</sub> (ද්‍රවය)</small><b>' + tl.toFixed(0) + ' s</b></div><div><small>ද්‍රවයේ c<sub>l</sub></small><b>' + cl.toFixed(0) + ' J kg⁻¹ K⁻¹</b></div><div><small>සම්මත අගය</small><b>' + d.cl + " (" + Math.abs((cl - d.cl) / d.cl * 100).toFixed(1) + "%)</b></div></div>" +
            (runs.water.fan !== runs.liquid.fan ? '<p class="px-tip">⚠ ජලය හා ද්‍රවය සිසිල් වූයේ එකම තත්ත්ව යටතේ නොවේ (පංකාව). ප්‍රතිඵලය වැරදි විය හැකි ය; නැවත කරන්න.</p>' : "");
        }
        h = ui.step(4, 4, "වක්‍ර හා ගණනය", "ප්‍රස්තාරයේ θ₁ සිට θ₂ දක්වා එකම උෂ්ණත්ව පරාසයක් තෝරන්න. එම පරාසය තුළ සිසිල් වීමට ජලයට (t<sub>w</sub>) හා ද්‍රවයට (t<sub>l</sub>) ගත වූ කාල වක්‍රවලින් ලබා ගෙන c<sub>l</sub> ගණනය කෙරේ.",
          slider("pxS1", "θ₁ = " + S.sel1 + " °C", 48, 66, 1, S.sel1, ["48", "66"]) + slider("pxS2", "θ₂ = " + S.sel2 + " °C", 41, 60, 1, S.sel2, ["41", "60"]) +
          '<div class="eq">[m₁c + (m₂ − m₁)c<sub>w</sub>] / t<sub>w</sub> = [m₁c + (m₃ − m₁)c<sub>l</sub>] / t<sub>l</sub></div>' + (ok ? res : '<p class="px-tip">θ₁, θ₂ ට වඩා අවම වශයෙන් 4 °C වැඩි විය යුතු ය.</p>') +
          '<div class="px-row"><button type="button" class="px-btn wide" id="pxAgain">නැවත කරන්න</button></div>');
      }
      ctx.pane.innerHTML = h + table(); wire(); renderLog(); plot();
    }
    function table() {
      const rows = [["m₁ (කැලරිමීටරය + මන්ථය)", S.m1], ["m₂ (+ ජලය)", runs.water && runs.water.m], ["m₃ (+ ද්‍රවය)", runs.liquid && runs.liquid.m]];
      return '<div class="px-tbl"><h4>26.1 වගුව</h4><div class="px-tw"><table><tbody>' + rows.map(r => "<tr><td>" + r[0] + "</td><td>" + (r[1] ? r[1].toFixed(1) + " g" : "") + "</td></tr>").join("") + "</tbody></table></div></div>" +
        ((runs.water || runs.liquid || S.log.length) ? '<div class="px-graph"><h4>උෂ්ණත්වය එදිරියෙන් කාලය</h4><canvas id="pxPlot" width="640" height="440"></canvas><p><b style="color:#1c7ed6">●</b> ජලය &nbsp; <b style="color:#e8590c">●</b> ද්‍රවය</p></div>' : "");
    }
    function plot() {
      const cv = ctx.pane.querySelector("#pxPlot"); if (!cv) return;
      const live = S.phase !== "idle" && S.log.length ? S.log : [];
      const wl = runs.water ? runs.water.log : (S.liquid === "water" ? live : []), ll = runs.liquid ? runs.liquid.log : (S.liquid === "liquid" ? live : []);
      const series = [{ pts: [], color: "#1c7ed6", curve: wl }, { pts: [], color: "#e8590c", curve: ll }];
      if (runs.water && runs.liquid) series.push({ pts: [], color: "#868e96", curve: [[0, S.sel1], [12, S.sel1]] }, { pts: [], color: "#868e96", curve: [[0, S.sel2], [12, S.sel2]] });
      PX.ui.plot(cv, { series, xLabel: "t / min", yLabel: "θ / °C", xRange: [0, Math.max(4, ...wl.map(p => p[0]), ...ll.map(p => p[0])) + .5], yRange: [30, 75] });
    }
    function wire() {
      const pane = ctx.pane;
      pane.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => { S.speed = +b.dataset.sp; pane.querySelectorAll("[data-sp]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
      on(pane, "#pxW1", async () => { await flyTo(st, cal.g, new T.Vector3(bal.x, bal.top, bal.z), 900, 4); th.g.visible = false; S.m1 = Math.round(d.m1 * 1e4) / 10; runs.m1 = S.m1; PX.store.set("px-cool26-runs", runs); render(); await new Promise(r => setTimeout(r, 900)); await flyTo(st, cal.g, new T.Vector3(1, 22, -2), 900, 4); th.g.visible = true; render(); });
      on(pane, "#pxFan", () => { S.fan = !S.fan; render(); });
      on(pane, "#pxFill", async () => {
        if (!S.fan) ctx.hint("පංකාව ක්‍රියාත්මක නැත. ජලය හා ද්‍රවය දෙකම එකම තත්ත්ව යටතේ සිසිල් විය යුතු ය.", 3600);
        S.liquid = !runs.water ? "water" : "liquid";
        cal.mat.color.set(S.liquid === "water" ? 0xa9d6ff : 0xf3d58a);
        await st.tween(900, k => cal.set(k * 6.2));
        S.th = 70.5 + rnd(0, 1); S.t = 0; S.next = 0; S.log = []; S.phase = "run"; S.runFan = S.fan; render();
      });
      on(pane, "#pxWm", async () => {
        const which = S.liquid;
        await flyTo(st, cal.g, new T.Vector3(bal.x, bal.top, bal.z), 900, 4); th.g.visible = false;
        const m = Math.round((d.m1 + mass(which)) * 1e4) / 10;
        runs[which] = { log: S.log.slice(), m, fan: S.runFan }; PX.store.set("px-cool26-runs", runs);
        render(); await new Promise(r => setTimeout(r, 800));
        await st.tween(700, k => cal.set((1 - k) * 6.2));
        await flyTo(st, cal.g, new T.Vector3(1, 22, -2), 900, 4); th.g.visible = true;
        S.phase = "idle"; S.log = []; S.th = d.ta; render();
      });
      const s1 = pane.querySelector("#pxS1"), s2 = pane.querySelector("#pxS2");
      if (s1) s1.onchange = () => { S.sel1 = +s1.value; render(); };
      if (s2) s2.onchange = () => { S.sel2 = +s2.value; render(); };
      on(pane, "#pxAgain", () => { runs.water = runs.liquid = null; delete runs.m1; S.m1 = null; PX.store.set("px-cool26-runs", runs); d.hA = 1.45 + rnd(0, .15); PX.store.set("px-cool26", d); S.phase = "idle"; S.log = []; S.th = d.ta; render(); });
    }
    visuals(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     27 Specific latent heat of fusion of ice by the method of mixtures
     ============================================================ */
  PX.register({ id: "ice27", guide: guide27, build: build27 });

  function build27(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    const troom = 29 + rnd(0, 2), dew = 24.5 + rnd(0, 1);
    const fresh = () => ({ m1: .05 + rnd(0, .008), mw: .1 + rnd(0, .015) });
    let d = fresh();
    const S = { step: 1, m: null, m1: null, m2: null, m3: null, t1: null, t2: null, tw: troom, ice: 0, melted: 0, melting: 0, pieceLeft: 0, wipe: true, wet: 0, stir: 0, low: troom, dewMass: 0, busy: false };
    const cal = R.calorimeter({ r: 3.4, h: 8 }); cal.g.position.set(4, 0, 4);
    const th = R.thermometer(14, 55); th.g.position.set(5.4, 1, 4.6);
    const bal = R.balance(-16, -6);
    const jug = R.beaker(20, 0, 2, 3.4, 9, .8);
    // a dish of ice cubes and filter paper
    const dish = new T.Mesh(new T.CylinderGeometry(6, 5.2, 1.4, 32), new T.MeshStandardMaterial({ color: 0xf1f3f5, roughness: .4 })); dish.position.set(-10, .7, 12); R.scene.add(dish);
    const iceMat = new T.MeshPhysicalMaterial({ color: 0xe6f6ff, transparent: true, opacity: .78, roughness: .15, envMapIntensity: 1.3, clearcoat: 1 });
    const cubes = [];
    for (let i = 0; i < 9; i++) { const c = new T.Mesh(new T.BoxGeometry(1.5, 1.3, 1.5), iceMat); c.position.set(-10 + rnd(-3.2, 3.2), 1.9 + (i % 3) * .2, 12 + rnd(-3.2, 3.2)); c.rotation.set(rnd(0, 1), rnd(0, 3), rnd(0, 1)); R.scene.add(c); cubes.push(c); }
    const paper = new T.Mesh(new T.CircleGeometry(4, 32), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1 })); paper.rotation.x = -Math.PI / 2; paper.position.set(15, .02, 12); R.scene.add(paper);
    const floating = new T.Mesh(new T.BoxGeometry(1.5, 1.3, 1.5), iceMat); floating.visible = false; R.scene.add(floating);
    const dewFilm = new T.Mesh(new T.CylinderGeometry(3.45, 3.45, 8, 36, 1, true), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); dewFilm.position.set(4, 4, 4); R.scene.add(dewFilm);
    st.label("කැලරිමීටරය", new T.Vector3(4, 12.5, 4), "tag"); st.label("අයිස්", new T.Vector3(-10, 5, 12), "tag"); st.label("පෙරහන් කඩදාසි", new T.Vector3(15, 2.2, 12), "tag");
    const o = st.orbit, VIEWS = {
      all: st.camera.aspect < .9 ? { theta: .3, phi: 1.05, dist: 74, target: new T.Vector3(0, 6, 4) } : { theta: .3, phi: 1.08, dist: 62, target: new T.Vector3(0, 6, 4) },
      cal: { theta: .15, phi: .95, dist: 26, target: new T.Vector3(4, 5, 4) }
    };
    o.minDist = 12; o.maxDist = 200; o.panLimit = 40; Object.assign(o, VIEWS.all); o.target.copy(VIEWS.all.target); o.apply();
    st.panCenter = new T.Vector3(0, 6, 4);
    ctx.views([["all", "සියල්ල"], ["cal", "කැලරිමීටරය"]], "all", k => st.fly(VIEWS[k]));

    const Cw = () => d.m1 * C_CU + (d.mw + S.melted) * C_W;
    const readT = () => Math.round(S.tw * 10) / 10, g01 = kg => Math.round(kg * 1e4) / 10;
    let rate = 0;
    function readout() { return '<div><small>තුලාව</small><b>' + (S.m == null ? "—" : S.m.toFixed(1) + " g") + '</b></div><div><small>උෂ්ණත්වය θ</small><b>' + (S.step >= 2 ? readT().toFixed(1) + " °C" : "—") + '</b></div><div><small>පිනි සලකුණ (දළ)</small><b>' + dew.toFixed(0) + " °C</b></div>"; }
    function visuals() {
      th.set(S.tw);
      const sy = S.stir > 0 ? Math.sin(performance.now() / 110) * 1.4 : 0; cal.stir.position.y = Math.max(0, sy);
      floating.visible = S.pieceLeft > 0; if (floating.visible) { const k = S.pieceLeft / Math.max(1e-6, S.pieceMass); floating.scale.setScalar(.35 + .65 * Math.cbrt(k)); floating.position.set(4 + Math.sin(performance.now() / 500) * .8, cal.level + .4, 4 + Math.cos(performance.now() / 600) * .8); }
      dewFilm.material.opacity = S.tw < dew ? Math.min(.35, (dew - S.tw) * .08) : 0;
      const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout();
      const dr = ctx.pane.querySelector("#pxDropT"); if (dr && S.t1 != null) dr.textContent = Math.max(0, S.t1 - S.tw).toFixed(1);
      st.invalidate();
    }
    st.tick(dt => {
      const s = dt / 1000, before = S.tw;
      if (S.pieceLeft > 0) {
        // the ice takes heat from the water to melt (faster when stirred); the meltwater then warms up too
        const q = (S.stir > 0 ? 7 : 2.4) * Math.max(0, S.tw) * s;          // J
        const dm = Math.min(S.pieceLeft, q / L_ICE);
        S.pieceLeft -= dm; S.melted += dm; S.tw -= (dm * L_ICE + dm * C_W * S.tw) / Cw();
      }
      S.tw += .12 * (troom - S.tw) * s / Cw();                               // the room warms it slowly (≈ 0.12 W per kelvin)
      if (S.tw < dew) S.dewMass += (dew - S.tw) * 2e-6 * s;                   // dew on the outside (kg)
      rate = (S.tw - before) / Math.max(1e-6, s);
      if (S.tw < S.low) S.low = S.tw;
      if (S.stir > 0) S.stir -= s;
      visuals();
      return true;
    });

    const TOTAL = 5;
    function render() {
      let h = "";
      const rd = '<div class="px-readout" id="pxRd">' + readout() + "</div>";
      if (S.step === 1) h = ui.step(1, TOTAL, "හිස් කැලරිමීටරය කිරීම", "මන්ථය සමඟ හිස් කැලරිමීටරයේ ස්කන්ධය m₁ මැන ගන්න.", rd + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxW1"' + (S.busy ? " disabled" : "") + ">කැලරිමීටරය කිරන්න</button></div>");
      else if (S.step === 2) h = ui.step(2, TOTAL, "ජලය දමා කිරීම", "කැලරිමීටරයෙන් තුනෙන් දෙකක් පමණ කාමර උෂ්ණත්වයේ ජලයෙන් පුරවා ස්කන්ධය m₂ ද ජලයේ උෂ්ණත්වය θ₁ ද මැන ගන්න.", rd + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxW2"' + (S.busy ? " disabled" : "") + ">ජලය දමා කිරා θ₁ සටහන් කරන්න</button></div>");
      else if (S.step === 3) {
        const drop = S.t1 - S.tw;
        h = ui.step(3, TOTAL, "අයිස් කැබලි එකින් එක දැමීම", "කුඩා අයිස් කැබැල්ලක් පෙරහන් කඩදාසියකින් පිස වියළා, කලතමින් ජලයට දමන්න. පෙර කැබැල්ල දිය වූ පසු පමණක් ඊළඟ කැබැල්ල දමන්න. උෂ්ණත්වය 5 °C පමණ පහත වැටුණු පසු අයිස් දැමීම නවත්වා හොඳින් කලතා අවම උෂ්ණත්වය θ₂ සටහන් කරන්න.",
          rd + '<div class="px-chips"><button type="button" class="px-chip" id="pxWipe" aria-pressed="' + S.wipe + '">පෙරහන් කඩදාසියෙන් පිසීම ' + (S.wipe ? "✓" : "✗") + '</button></div>' +
          '<div class="px-row"><button type="button" class="px-btn wide" id="pxIce"' + (S.busy || !cubes.some(c => c.visible) ? " disabled" : "") + ">අයිස් කැබැල්ලක් දමන්න</button><button type=\"button\" class=\"px-btn wide\" id=\"pxStir\">කලතන්න</button></div>" +
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxT2">අවම θ₂ සටහන් කරන්න</button></div>' +
          '<p class="px-tip">උෂ්ණත්වය දැනට <b id="pxDropT">' + Math.max(0, drop).toFixed(1) + "</b> °C කින් පහත වැටී ඇත. උෂ්ණත්වය පිනි සලකුණට (" + dew.toFixed(0) + " °C) වඩා පහළ වුවහොත් කැලරිමීටරය මත පිනි තැන්පත් වී දෝෂයක් ඇති වේ.</p>");
      }
      else if (S.step === 4) h = ui.step(4, TOTAL, "අවසාන ස්කන්ධය", "කැලරිමීටරය සහ එහි අන්තර්ගතය නැවත කිරා m₃ සටහන් කරන්න.", rd + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxW3"' + (S.busy ? " disabled" : "") + ">කැලරිමීටරය කිරන්න</button></div>");
      else {
        const m1 = S.m1 / 1000, m2 = S.m2 / 1000, m3 = S.m3 / 1000, mi = m3 - m2;
        const L = ((m1 * C_CU + (m2 - m1) * C_W) * (S.t1 - S.t2) - mi * C_W * S.t2) / mi;
        h = ui.step(5, TOTAL, "ගණනය", "වටපිටාවෙන් තාපයක් අවශෝෂණය නොවූයේ නම්, අයිස් ලබා ගත් තාපය = ජලය හා කැලරිමීටරය පිට කළ තාපය.",
          '<div class="eq">(m₃ − m₂)L + (m₃ − m₂)c<sub>w</sub>θ₂ = [m₁c + (m₂ − m₁)c<sub>w</sub>](θ₁ − θ₂)</div>' +
          '<div class="px-readout"><div><small>අයිස්වල විලයනයේ විශිෂ්ට ගුප්ත තාපය L</small><b>' + (L / 1e5).toFixed(2) + ' × 10⁵ J kg⁻¹</b></div><div><small>සම්මත අගය</small><b>3.34 × 10⁵</b></div><div><small>ප්‍රතිශත දෝෂය</small><b>' + Math.abs((L - L_ICE) / L_ICE * 100).toFixed(1) + "%</b></div></div>" +
          (S.wet > 0 ? '<p class="px-tip">⚠ සමහර අයිස් කැබලි පිස නොදැමූ නිසා ඒවා සමඟ 0 °C ජලය ද එක් විය. එයින් L සඳහා අඩු අගයක් ලැබේ.</p>' : "") +
          (S.t2 < dew ? '<p class="px-tip">⚠ මිශ්‍රණය පිනි සලකුණට වඩා සිසිල් වූ නිසා කැලරිමීටරය මත පිනි තැන්පත් විය. එමඟින් m₃ වැඩි වී, ගුප්ත තාපයද වෙනස් වේ.</p>' : "") +
          '<div class="px-row"><button type="button" class="px-btn wide" id="pxAgain">නැවත කරන්න</button></div>');
      }
      ctx.pane.innerHTML = h + table(); wire();
    }
    function table() {
      const row = (k, v, u) => "<tr><td>" + k + "</td><td>" + (v == null ? "" : v + " " + u) + "</td></tr>";
      return '<div class="px-tbl"><h4>පාඨාංක</h4><div class="px-tw"><table><tbody>' +
        row("m₁ (කැලරිමීටරය + මන්ථය)", S.m1 == null ? null : S.m1.toFixed(1), "g") + row("m₂ (+ ජලය)", S.m2 == null ? null : S.m2.toFixed(1), "g") +
        row("θ₁ (ජලයේ ආරම්භක උෂ්ණත්වය)", S.t1 == null ? null : S.t1.toFixed(1), "°C") + row("θ₂ (මිශ්‍රණයේ අවම උෂ්ණත්වය)", S.t2 == null ? null : S.t2.toFixed(1), "°C") +
        row("m₃ (අවසාන ස්කන්ධය)", S.m3 == null ? null : S.m3.toFixed(1), "g") + "</tbody></table></div></div>";
    }
    const toBalance = async () => { S.busy = true; render(); th.g.visible = false; await flyTo(st, cal.g, new T.Vector3(bal.x, bal.top, bal.z), 900, 4); };
    const offBalance = async () => { await flyTo(st, cal.g, new T.Vector3(4, 0, 4), 800, 4); th.g.visible = true; S.m = null; S.busy = false; };
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxW1", async () => { await toBalance(); S.m = S.m1 = g01(d.m1); render(); await new Promise(r => setTimeout(r, 900)); await offBalance(); S.step = 2; render(); });
      on(pane, "#pxW2", async () => {
        S.busy = true; render();
        await st.tween(1300, k => { cal.set(k * 5.4); jug.set((1 - k * .6) * .8 * 9); });
        await toBalance(); S.m = S.m2 = g01(d.m1 + d.mw); render(); await new Promise(r => setTimeout(r, 900)); await offBalance();
        S.t1 = readT(); S.low = S.tw; S.step = 3; render(); st.fly(VIEWS.cal);
      });
      on(pane, "#pxWipe", () => { S.wipe = !S.wipe; render(); });
      on(pane, "#pxStir", () => { S.stir = 3; });
      on(pane, "#pxIce", async () => {
        if (S.pieceLeft > 0) { ctx.hint("පෙර අයිස් කැබැල්ල තවම දිය වී නැත. කලතා එය දිය වන තුරු රැඳී සිටින්න.", 2800); return; }
        const c = cubes.find(x => x.visible); if (!c) return;
        S.busy = true; render();
        const from = c.position.clone();
        if (S.wipe) await st.tween(600, k => { c.position.lerpVectors(from, new T.Vector3(15, 1.2, 12), k); c.position.y += Math.sin(k * Math.PI) * 5; });
        const mid = c.position.clone();
        await st.tween(700, k => { c.position.lerpVectors(mid, new T.Vector3(4, cal.level + 3, 4), k); c.position.y += Math.sin(k * Math.PI) * 4; });
        c.visible = false;
        const m = .0022 + rnd(0, .0012);
        S.pieceMass = m; S.pieceLeft = m;
        if (!S.wipe) { const w = .0004 + rnd(0, .0002); S.wet += w; S.tw = (Cw() * S.tw + w * C_W * 0) / (Cw() + w * C_W); S.melted += w; }
        S.ice += m; S.stir = Math.max(S.stir, 2); S.busy = false; render();
      });
      on(pane, "#pxT2", () => {
        if (S.t1 - S.tw < 3) { ctx.hint("උෂ්ණත්වය 5 °C පමණ පහත වැටෙන තුරු තවත් අයිස් කැබලි දමන්න", 2800); return; }
        if (S.pieceLeft > 0 || rate < -.01) { ctx.hint("අයිස් තවම දිය වෙමින් පවතී. කලතා අවම උෂ්ණත්වය එන තුරු රැඳී සිටින්න.", 2800); return; }
        S.t2 = Math.round(S.low * 10) / 10; S.step = 4; render(); st.fly(VIEWS.all);
      });
      on(pane, "#pxW3", async () => { await toBalance(); S.m = S.m3 = g01(d.m1 + d.mw + S.melted + S.dewMass); render(); await new Promise(r => setTimeout(r, 900)); await offBalance(); S.step = 5; render(); });
      on(pane, "#pxAgain", () => {
        d = fresh(); Object.assign(S, { step: 1, m: null, m1: null, m2: null, m3: null, t1: null, t2: null, tw: troom, ice: 0, melted: 0, pieceLeft: 0, wet: 0, low: troom, dewMass: 0 });
        cubes.forEach(c => { c.visible = true; c.position.set(-10 + rnd(-3.2, 3.2), 1.9, 12 + rnd(-3.2, 3.2)); }); cal.set(0); jug.set(.8 * 9); st.fly(VIEWS.all); render();
      });
    }
    visuals(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     Guides (NIE A/L Physics Practical Handbook, Experiments 24–27), in Sinhala
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) භෞතික විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  function guide24() {
    return SRC + "24</div><h3>නියත පරිමාවේ දී වායුවක පීඩනය සහ නිරපේක්ෂ උෂ්ණත්වය අතර සම්බන්ධතාව සත්‍යාපනය කිරීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>පීඩනමානයක් සහිත නියත පරිමා වායු උපකරණයක්, (0 – 100) °C උෂ්ණත්වමානයක්, ජලය සහිත බීකරයක්, බන්සන් දාහකයක්, තෙපාවක්, කම්බි දැලක්, ආධාරකයක් සහ මන්ථයක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>24.1 රූපයේ දැක්වෙන පරිදි බල්බය තුළ සිර වී ඇති වාතයේ පීඩනය p ද එම වායුවේ නිරපේක්ෂ උෂ්ණත්වය T ද නම්, පීඩන නියමයට අනුව නියත පරිමාවේ ඇති අචල වායු ස්කන්ධයක,</p><div class=\"eq\">p ∝ T</div>" +
      "<p>T ට එදිරිව p ප්‍රස්තාරගත කළ විට මූල ලක්ෂ්‍යය හරහා යන සරල රේඛාවක් ලැබේ. උෂ්ණත්වය °C වලින් මනින ලද්දේ නම්, ප්‍රස්තාරය උෂ්ණත්ව අක්ෂය −273 °C හි දී හමු වේ.</p>" +
      "<h4>ක්‍රමය</h4><p>24.1 රූපයේ දැක්වෙන පරිදි නියත පරිමා උපකරණයේ බල්බය, උෂ්ණත්වමානය හා මන්ථය බීකරයේ ඇති ජලයේ ගිල්වන්න. ජලය කලතමින් රත් කර, උෂ්ණත්වය 10 °C පමණ වැඩි වූ විට දාහකය ඉවත් කරන්න. උෂ්ණත්වය නිශ්චල වූ විට උෂ්ණත්වමානයේ පාඨාංකයත් පීඩනමානයේ පාඨාංකයත් සටහන් කර ගන්න. නැවත ජලය රත් කරමින් 10 °C බැගින් උෂ්ණත්වය වැඩි වන සෑම අවස්ථාවක දී ම අදාළ පාඨාංක හය වතාවක් ලබා ගෙන 24.1 වගුවේ සටහන් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>උෂ්ණත්වමානයේ පාඨාංකය θ (°C)</th><td></td></tr><tr><th>නිරපේක්ෂ උෂ්ණත්වය T (K)</th><td></td></tr><tr><th>පීඩනමානයේ පාඨාංකය p (N m⁻²)</th><td></td></tr></table><p>නිරපේක්ෂ උෂ්ණත්වය T ට එදිරිව පීඩනය p ප්‍රස්තාරගත කරන්න.</p>" +
      "<h4>නිගමනය</h4><p>සිද්ධාන්තයේ සඳහන් පරිදි ප්‍රස්තාරයට අනුව නියත පරිමාවේ දී වායුවක පීඩනය හා උෂ්ණත්වය අතර සම්බන්ධතාව සත්‍යාපනය වේ.</p>" +
      "<h4>සටහන</h4><ul><li>තාපකයේ ජලයේ උෂ්ණත්වය ඉතා සෙමින් වැඩි කළ යුතු අතර ජලය නොකඩවා කැලතිය යුතු ය.</li><li>බල්බය හා පීඩනමානය සම්බන්ධ කරන නළයේ ඇති වාතයේ උෂ්ණත්වය බල්බයේ වාතයේ උෂ්ණත්වයට සමාන නොවන නිසා දෝෂයක් ඇති වේ. විශාල පරිමාවක් සහිත බල්බයක් හා සම්බන්ධක නළය ලෙස කේශික නළයක් භාවිතයෙන් මෙම දෝෂය අවම කළ හැකි ය.</li></ul>";
  }
  function guide25() {
    return SRC + "25</div><h3>මිශ්‍රණ ක්‍රමයෙන් ඝන ද්‍රව්‍යයක විශිෂ්ට තාප ධාරිතාව සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>කැලරිමීටරයක්, තාපාංක නළයක්, ඊයම් ගුලි ප්‍රමාණයක්, (0 – 100) °C උෂ්ණත්වමානයක්, ජල තාපකයක්, තෙපාවක්, කම්බි දැලක්, තුලාවක් (ත්‍රිදණ්ඩ තුලාවක්), ප්‍රමාණවත් ජලය, මන්ථයක් සහ (0 – 50) °C උෂ්ණත්වමානයක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>උණුසුම් ද්‍රව්‍යයක් හා සිසිල් ද්‍රව්‍යයක් මිශ්‍ර කළ විට, වටපිටාවට තාප හානියක් සිදු නොවේ නම්, උණුසුම් ද්‍රව්‍යය පිට කරන තාපය සිසිල් ද්‍රව්‍යය ලබා ගන්නා තාපයට සමාන වේ. මෙහි,</p>" +
      "<table><tr><td>හිස් කැලරිමීටරයේ හා මන්ථයේ ස්කන්ධය</td><td>m₁</td></tr><tr><td>ජලය සහිත කැලරිමීටරයේ ස්කන්ධය</td><td>m₂</td></tr><tr><td>ජලයේ ආරම්භක උෂ්ණත්වය</td><td>θ₁</td></tr><tr><td>රත් කළ ඊයම් ගුලිවල උෂ්ණත්වය</td><td>θ₂</td></tr><tr><td>මිශ්‍රණයේ උපරිම උෂ්ණත්වය</td><td>θ₃</td></tr><tr><td>මිශ්‍රණය සහිත කැලරිමීටරයේ ස්කන්ධය</td><td>m₃</td></tr><tr><td>කැලරිමීටරයේ ලෝහයේ / ජලයේ / ඊයම්වල විශිෂ්ට තාප ධාරිතා</td><td>c₁ / c₂ / c₃</td></tr></table>" +
      "<div class=\"eq\">(m₃ − m₂) c₃ (θ₂ − θ₃) = [m₁c₁ + (m₂ − m₁)c₂] (θ₃ − θ₁)</div>" +
      "<h4>ක්‍රමය</h4><p>මන්ථය සමඟ කැලරිමීටරයේ ස්කන්ධය (m₁) මැන ගන්න. කැලරිමීටරයේ ඉහළ කෙළවරට සෙන්ටිමීටරයක් පමණ පහළ වන තෙක් කාමර උෂ්ණත්වයේ ඇති ජලය පුරවා නැවත ස්කන්ධය (m₂) මැන ගන්න. විශිෂ්ට තාප ධාරිතාව සෙවිය යුතු ද්‍රව්‍යයෙන් (ඊයම් ගුලි) ප්‍රමාණවත් ප්‍රමාණයක් නළයට දමා ජල තාපකයේ ආධාරයෙන් රත් කරන්න. ජලය නටන තෙක් රත් කළ පසු ඊයම් ගුලිවල උෂ්ණත්වය නියත වූ විට එය (θ₂) මැන සටහන් කරන්න. දැන් රත් වූ ඊයම් ගුලි වහාම කැලරිමීටරයේ ජලයට දමා මිශ්‍රණය හොඳින් කලතා මිශ්‍රණයේ උපරිම උෂ්ණත්වය (θ₃) සටහන් කරන්න. මෙම මිනුම සඳහා (0 – 50) °C උෂ්ණත්වමානය භාවිත කරන්න. අවසානයේ කැලරිමීටරය එහි අන්තර්ගතය සමඟ කිරා ස්කන්ධය (m₃) සටහන් කරන්න.</p>" +
      "<h4>නිගමනය හා සාකච්ඡාව</h4><p>කැලරිමීටරයේ ලෝහයේ හා ජලයේ විශිෂ්ට තාප ධාරිතාවල සම්මත අගයන් භාවිතයෙන් ඊයම්වල විශිෂ්ට තාප ධාරිතාව ගණනය කරන්න. දත්ත පොතකින් සම්මත අගය ලබා ගෙන ප්‍රතිශත දෝෂය ගණනය කරන්න. තාප හානිය වැනි දෝෂ මූලාශ්‍ර හා ඒවා අවම කිරීමේ ක්‍රම සාකච්ඡා කරන්න.</p>" +
      "<h4>සටහන</h4><ul><li>කැලරිමීටරය එහි බාහිර ආවරණය සමඟ ඊයම් ගුලි රත් කරන ස්ථානය අසලට ගෙන යන්න; නැතහොත් ජල තාපකය හා කැලරිමීටරය අතර තාප පරිවාරක බාධකයක් තබන්න.</li><li>ඊයම් ගුලි කැලරිමීටරයට දමන විට ජලය ඉවතට විසිරී නොයන සේ ප්‍රවේශම් වන්න. ඊයම් හොඳ සන්නායකයක් නිසා මිශ්‍රණය ඉතා ඉක්මනින් උපරිම උෂ්ණත්වයට පැමිණෙන බැවින් උෂ්ණත්වමානය ඉතා හොඳින් නිරීක්ෂණය කරන්න.</li><li>මිශ්‍රණයේ උෂ්ණත්වය 10 °C පමණ ඉහළ යාමට අවශ්‍ය ඊයම් ප්‍රමාණය තීරණය කිරීමට පෙර-පරීක්ෂණයක් කළ යුතු ය.</li><li>තාප හානියට පිළියමක් ලෙස පූරක ක්‍රමය (method of compensation) භාවිත කළ හැකි ය: ජලය මුලින් 5 °C පමණ සිසිල් කර, මිශ්‍රණයේ උෂ්ණත්වය ආරම්භක උෂ්ණත්වයට වඩා 5 °C ඉහළ යන පරිදි රත් කළ ද්‍රව්‍යය මිශ්‍ර කරන්න.</li></ul>";
  }
  function guide26() {
    return SRC + "26</div><h3>සිසිලන ක්‍රමයෙන් ද්‍රවයක විශිෂ්ට තාප ධාරිතාව සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>ඔප දැමූ බාහිර පෘෂ්ඨයක් හා පියනක් හා මන්ථයක් සහිත කැලරිමීටරයක්, (0 – 100) °C උෂ්ණත්වමානයක්, විදුලි පංකාවක්, විරාම ඔරලෝසුවක්, ත්‍රිදණ්ඩ තුලාවක්, ප්‍රමාණවත් ජලය සහ ද්‍රවය.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>අඛණ්ඩ වායු ධාරාවක සිසිල් වන උණුසුම් වස්තු දෙකක පෘෂ්ඨවල ස්වභාවය හා වර්ගඵලය ද වටපිටාවට වඩා වැඩි උෂ්ණත්වය ද සමාන නම්, ඒවායේ තාප හානි ශීඝ්‍රතා ද සමාන වේ. එකම කැලරිමීටරයක සමාන පරිමාවන් ඇති උණුසුම් ද්‍රව දෙකක් සර්වසම තත්ත්ව යටතේ සිසිල් වීමට ඉඩ හරින්නේ නම්,</p>" +
      "<div class=\"eq\">[m₁c + (m₂ − m₁)c<sub>w</sub>](θ₁ − θ₂) / t<sub>w</sub> = [m₁c + (m₃ − m₁)c<sub>l</sub>](θ₁ − θ₂) / t<sub>l</sub></div>" +
      "<p>m₁ — මන්ථය සමඟ හිස් කැලරිමීටරයේ ස්කන්ධය; m₂ — ජලය සහිත කැලරිමීටරයේ ස්කන්ධය; m₃ — සමාන පරිමාවක ද්‍රවය සහිත කැලරිමීටරයේ ස්කන්ධය; t<sub>w</sub>, t<sub>l</sub> — θ₁ සිට θ₂ දක්වා සිසිල් වීමට ජලයට හා ද්‍රවයට ගත වන කාලය; c, c<sub>w</sub>, c<sub>l</sub> — කැලරිමීටරයේ ලෝහයේ, ජලයේ හා ද්‍රවයේ විශිෂ්ට තාප ධාරිතා.</p>" +
      "<h4>ක්‍රමය</h4><p>මන්ථය සමඟ හිස් කැලරිමීටරයේ ස්කන්ධය (m₁) මැන ගන්න. 70 °C පමණ දක්වා රත් කළ ජලයෙන් කැලරිමීටරය ඉහළට සෙන්ටිමීටරයක් පමණ පහළ වන තෙක් පුරවා පියනෙන් වසා ආධාරකයෙන් එල්ලන්න. ළඟ තැබූ විදුලි පංකාවෙන් අඛණ්ඩ වායු ධාරාවක් යවමින් කැලරිමීටරය සිසිල් වීමට ඉඩ හරින්න. ජලය නොකඩවා කලතමින් තත්පර 30 කට වරක් උෂ්ණත්වය 40 °C පමණ දක්වා බසින තෙක් සටහන් කරන්න. අවසානයේ කැලරිමීටරයේ ස්කන්ධය (m₂) මැන ගන්න. දැන් ජලය ඉවත් කර කැලරිමීටරය හොඳින් පිස, සමාන පරිමාවක රත් කළ ද්‍රවයෙන් පුරවා පරීක්ෂණය එලෙසම නැවත කරන්න. ඉන් පසු ද්‍රවය සහිත කැලරිමීටරයේ ස්කන්ධය (m₃) මැන ගන්න.</p>" +
      "<h4>ගණනය</h4><p>ජලය හා ද්‍රවය සඳහා උෂ්ණත්වය එදිරියෙන් කාලය වක්‍ර එකම ඛණ්ඩාංක අක්ෂ මත සුමටව අඳින්න. එකම උෂ්ණත්ව පරාසයක් තුළ සිසිල් වීමට ගත වූ කාල වක්‍රවලින් ලබා ගෙන c<sub>w</sub> හා c හි සම්මත අගයන් යොදා ද්‍රවයේ විශිෂ්ට තාප ධාරිතාව c<sub>l</sub> ගණනය කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>ලැබුණු අගය ද්‍රවයේ විශිෂ්ට තාප ධාරිතාවයේ සම්මත අගය සමඟ සසඳන්න. පරීක්ෂණාත්මක දෝෂ අවම කිරීමට ඔබේ අදහස් ඉදිරිපත් කරන්න.</p>" +
      "<h4>සටහන</h4><p>අඩු අතිරික්ත උෂ්ණත්ව (උදා. 20 °C – 30 °C) සඳහා ද මෙම පරීක්ෂණය කළ හැකි අතර එවිට අඛණ්ඩ වායු ධාරාවක් අවශ්‍ය නොවේ; නමුත් කැලරිමීටරය වටා නිසල වාතය සහිත පරිසරයක් පවත්වා ගත යුතු ය. නිශ්චිත අතිරික්ත උෂ්ණත්වයක දී වක්‍රවලට ස්පර්ශක ඇඳ උෂ්ණත්වය පහත වැටීමේ ශීඝ්‍රතා සැසඳීම වඩාත් නිවැරදි ය.</p>";
  }
  function guide27() {
    return SRC + "27</div><h3>මිශ්‍රණ ක්‍රමයෙන් අයිස්වල විලයනයේ විශිෂ්ට ගුප්ත තාපය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>කැලරිමීටරයක්, මන්ථයක්, උෂ්ණත්වමානයක්, ජලය, ප්‍රමාණවත් අයිස් ප්‍රමාණයක්, පෙරහන් කඩදාසි, තුලාවක් සහ පඩි පෙට්ටියක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>m₁ — මන්ථය සමඟ හිස් කැලරිමීටරයේ ස්කන්ධය; m₂ — ජලය සහිත කැලරිමීටරයේ ස්කන්ධය; θ₁ — ජලයේ ආරම්භක උෂ්ණත්වය; θ₂ — අයිස් සමඟ මිශ්‍ර කළ විට මිශ්‍රණයේ අවම උෂ්ණත්වය; m₃ — අවසාන අන්තර්ගතය සහිත කැලරිමීටරයේ ස්කන්ධය; c<sub>w</sub> — ජලයේ විශිෂ්ට තාප ධාරිතාව; c — කැලරිමීටරයේ ලෝහයේ විශිෂ්ට තාප ධාරිතාව; L — අයිස්වල විලයනයේ විශිෂ්ට ගුප්ත තාපය.</p>" +
      "<p>0 °C &lt; θ₂ &lt; θ₁ වන අතර මිශ්‍ර කිරීමේ දී වටපිටාවෙන් තාපයක් අවශෝෂණය නොවූයේ යැයි උපකල්පනය කළ විට, අයිස් ලබා ගත් තාපය = ජලය හා කැලරිමීටරය (මන්ථය සමඟ) පිට කළ තාපය.</p>" +
      "<div class=\"eq\">(m₃ − m₂)L + (m₃ − m₂)c<sub>w</sub>θ₂ = [m₁c + (m₂ − m₁)c<sub>w</sub>](θ₁ − θ₂)</div>" +
      "<h4>ක්‍රමය</h4><p>මන්ථය සමඟ කැලරිමීටරයේ ස්කන්ධය (m₁) මැන ගන්න. කැලරිමීටරයෙන් තුනෙන් දෙකක් පමණ කාමර උෂ්ණත්වයේ ජලයෙන් පුරවා නැවත ස්කන්ධය (m₂) මැන ගන්න. ජලයේ උෂ්ණත්වය (θ₁) ද මැන ගන්න. කුඩා අයිස් කැබලිවල ඇති ජලය පෙරහන් කඩදාසියකින් පිස දමා, පෙර කැබැල්ල දිය වූ පසු පමණක් ඊළඟ කැබැල්ල දමන පරිදි ප්‍රවේශමෙන්, කලතමින් එකින් එක කැලරිමීටරයේ ජලයට දමන්න. අයිස් ජලයේ පාවීම වැළැක්වීමට වර්ගාකාර දැලක් සහිත මන්ථයක් භාවිත කරන්න. ජලයේ උෂ්ණත්වය ප්‍රමාණවත් ලෙස (5 °C පමණ) පහත වැටුණු විට අයිස් දැමීම නවත්වා, මිශ්‍රණය හොඳින් කලතා, මිශ්‍රණයේ අවම උෂ්ණත්වය (θ₂) සටහන් කරන්න. අවසානයේ කැලරිමීටරය සහ එහි අන්තර්ගතයේ ස්කන්ධය (m₃) නැවත මැන ගන්න.</p>" +
      "<h4>ගණනය හා සාකච්ඡාව</h4><p>m₁, m₂, θ₁, θ₂ හා c, c<sub>w</sub> හි සම්මත අගයන් සිද්ධාන්තයේ ප්‍රකාශනයට ආදේශ කර L ගණනය කරන්න. ලැබුණු අගය දත්ත පොතකින් ලබා ගත් සම්මත අගය සමඟ සසඳා ප්‍රතිශත දෝෂය ගණනය කරන්න.</p>" +
      "<h4>සටහන</h4><ul><li>අයිස් මිශ්‍ර කිරීමට පෙර පිනි සලකුණ දළ වශයෙන් නිර්ණය කර, මිශ්‍රණයේ අවසාන උෂ්ණත්වය පිනි සලකුණට වඩා පහළ නොයන සේ සැලකීමෙන් කැලරිමීටරයේ පෘෂ්ඨයේ පිනි තැන්පත් වීමෙන් ඇති වන දෝෂය අවම කළ හැකි ය.</li><li>අයිස් මිශ්‍ර කිරීමත් සමඟ කැලරිමීටරයේ උෂ්ණත්වය කාමර උෂ්ණත්වයට වඩා අඩු වීමට පටන් ගත් විට එය වටපිටාවෙන් තාපය ලබා ගැනීමට පටන් ගනී. කැලරිමීටරය තාප පරිවාරක ද්‍රව්‍යවලින් ආවරණය කිරීමෙන් මෙය අවම කළ හැකි ය.</li><li>නැතහොත් මිශ්‍රණ ක්‍රමයේ භාවිත වන පූරක ක්‍රමය භාවිත කළ හැකි ය: ජලය සහිත කැලරිමීටරය කාමර උෂ්ණත්වයට වඩා 5 °C පමණ ඉහළට රත් කර, ජලයේ උෂ්ණත්වය කාමර උෂ්ණත්වයට වඩා එම අංශක ගණනකින් (5 °C) පහළ යන තෙක් අයිස් කැබලි මිශ්‍ර කරන්න.</li></ul>";
  }
})();
