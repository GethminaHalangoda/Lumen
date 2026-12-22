/* Lumen Practicals · Physics · Experiments 1–4 (NIE A/L Physics Practical Handbook)
   1: Vernier callipers (block, PVC tubing, sphere, hollow cylinder).
   2: Micrometer screw gauge (wire, ball, microscope slide, 20 sheets of paper).
   3: Spherometer (slide thickness, radius of curvature of a watch glass).
   4: Travelling microscope (capillary bore, rubber tube inside and outside).
   In 1–3 the student reads the magnified scale and types the reading; the lab checks it to the least count.
   Uses PX.heatKit (bench) and PX.mechKit (microscope eyepiece). */
(function () {
  "use strict";
  const PX = window.PX, K = PX.heatKit, M = PX.mechKit;
  const { room, on, rnd } = K;
  const r2 = (x, lc) => Math.round(x / lc) * lc;
  const fx = (x, d) => (Math.abs(x) < 1e-9 ? 0 : x).toFixed(d);

  /* ---------- the magnified scales (canvas), drawn for a reading v in mm ---------- */
  function drawVernier(g, W, H, v) {
    g.fillStyle = "#f4f1e6"; g.fillRect(0, 0, W, H);
    const P = 52, xOf = mm => W / 2 + (mm - (v + 4.5)) * P, y0 = 150;
    g.fillStyle = "#cfc8b4"; g.fillRect(0, 30, W, y0 - 32); g.fillStyle = "#e8e1cf"; g.fillRect(0, y0 + 2, W, H - y0 - 8);
    g.strokeStyle = "#111"; g.fillStyle = "#111"; g.textAlign = "center";
    for (let mm = Math.max(0, Math.floor(v - 9)); mm <= v + 18; mm++) { const x = xOf(mm), L = mm % 10 === 0 ? 70 : mm % 5 === 0 ? 52 : 36; g.lineWidth = mm % 10 === 0 ? 4 : 2.4; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 - L); g.stroke(); g.font = "bold " + (mm % 10 === 0 ? 34 : 22) + "px sans-serif"; if (mm % 10 === 0) g.fillText(String(mm / 10), x, 58); else if (mm % 5 === 0) g.fillText(String(mm % 10), x, 84); }
    for (let k = 0; k <= 10; k++) { const x = xOf(v + k * .9), L = k % 5 === 0 ? 62 : 40; g.lineWidth = k % 5 === 0 ? 4 : 2.4; g.beginPath(); g.moveTo(x, y0 + 2); g.lineTo(x, y0 + 2 + L); g.stroke(); g.font = "bold " + (k % 5 === 0 ? 28 : 18) + "px sans-serif"; g.fillText(String(k), x, y0 + 98); }
    g.font = "bold 20px sans-serif"; g.fillStyle = "#6b5b3a"; g.textAlign = "left"; g.fillText("cm · ප්‍රධාන පරිමාණය", 10, 24); g.fillText("වර්නියරය", 10, H - 12);
  }
  function drawMicro(g, W, H, v) {
    g.fillStyle = "#eef0f2"; g.fillRect(0, 0, W, H);
    const P = 120, edge = W * .55, xOf = mm => edge - (v - mm) * P, y0 = 150;
    g.fillStyle = "#d9dde2"; g.fillRect(0, 96, edge, 110);
    g.strokeStyle = "#111"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, y0); g.lineTo(edge, y0); g.stroke();
    g.fillStyle = "#111"; g.textAlign = "center";
    for (let h = 0; h <= v * 2 + .001; h++) { const mm = h / 2, x = xOf(mm); if (x < -20) continue; g.lineWidth = 3; g.beginPath(); if (h % 2 === 0) { g.moveTo(x, y0); g.lineTo(x, y0 - (h % 10 === 0 ? 44 : 32)); g.stroke(); g.font = "bold 26px sans-serif"; g.fillText(String(mm), x, y0 - 52); } else { g.moveTo(x, y0); g.lineTo(x, y0 + 30); g.stroke(); } }
    const grd = g.createLinearGradient(0, 40, 0, 260); grd.addColorStop(0, "#a9b0b8"); grd.addColorStop(.5, "#eef2f5"); grd.addColorStop(1, "#8c939b");
    g.fillStyle = grd; g.fillRect(edge, 30, W - edge, 240);
    const c = ((v % .5) + .5) % .5 / .01, sp = 30;
    g.fillStyle = "#111"; g.textAlign = "left";
    for (let k = Math.floor(c) - 5; k <= Math.ceil(c) + 5; k++) { const y = y0 + (c - k) * sp, kk = ((k % 50) + 50) % 50; if (y < 36 || y > 266) continue; g.lineWidth = 2.6; g.beginPath(); g.moveTo(edge, y); g.lineTo(edge + (kk % 5 === 0 ? 52 : 32), y); g.stroke(); if (kk % 5 === 0) { g.font = "bold 28px sans-serif"; g.fillText(String(kk), edge + 60, y + 10); } }
    g.fillStyle = "#5a6068"; g.font = "bold 20px sans-serif"; g.fillText("ප්‍රධාන පරිමාණය (mm)", 10, 26); g.fillText("ඉලක්කය", edge + 10, 24);
  }
  function drawSphero(g, W, H, v) {
    g.fillStyle = "#eef0f2"; g.fillRect(0, 0, W, H);
    const P = 70, xs = 140, yTop = 170, yOf = mm => yTop - (mm - v) * P;
    g.fillStyle = "#e8e1cf"; g.fillRect(xs - 60, 0, 60, yTop);
    g.strokeStyle = "#111"; g.fillStyle = "#111"; g.textAlign = "right";
    for (let mm = Math.floor(v) - 3; mm <= v + 1; mm++) { const y = yOf(mm); if (y < 0 || y > yTop) continue; g.lineWidth = 3; g.beginPath(); g.moveTo(xs, y); g.lineTo(xs - 26, y); g.stroke(); g.font = "bold 28px sans-serif"; g.fillText(String(mm), xs - 30, y + 10); }
    g.fillStyle = "#2b3038"; g.fillRect(xs, 0, 8, H);
    const grd = g.createLinearGradient(0, yTop, 0, H); grd.addColorStop(0, "#d4d9de"); grd.addColorStop(1, "#8c939b");
    g.fillStyle = grd; g.fillRect(xs + 8, yTop, W - xs - 8, H - yTop);
    const c = ((v % 1) + 1) % 1 / .01, sp = 26;
    g.fillStyle = "#111"; g.textAlign = "center";
    for (let k = Math.floor(c) - 25; k <= Math.ceil(c) + 25; k++) { const x = xs + 4 + (k - c) * sp, kk = ((k % 100) + 100) % 100; if (x < xs + 6 || x > W - 6) continue; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, yTop); g.lineTo(x, yTop + (kk % 10 === 0 ? 46 : kk % 5 === 0 ? 34 : 22)); g.stroke(); if (kk % 5 === 0) { g.font = "bold " + (kk % 10 === 0 ? 26 : 20) + "px sans-serif"; g.fillText(String(kk), x, yTop + 80); } }
    g.fillStyle = "#5a6068"; g.font = "bold 20px sans-serif"; g.textAlign = "left"; g.fillText("සිරස් පරිමාණය (mm)", xs + 20, 30); g.fillText("වෘත්තාකාර පරිමාණය", xs + 20, H - 12);
  }

  /** HTML for "read the scale and type it". */
  const readUI = (id, label, unit) => '<canvas class="px-scale" id="' + id + 'Cv" width="720" height="300"></canvas>' +
    '<div class="px-in-row"><input class="px-in" id="' + id + '" type="text" inputmode="decimal" autocomplete="off" placeholder="' + label + ' (' + unit + ')" aria-label="' + label + '"><button type="button" class="px-btn pri" id="' + id + 'Ok">පරීක්ෂා කරන්න</button></div>';
  const parseNum = s => { const t = String(s || "").replace(/[−–]/g, "-").replace(",", ".").trim(); return t === "" ? NaN : +t; };
  /** Wire a reading box: draw(g,W,H) paints the scale; truth is the raw reading; ok(value) when correct (or shown after 2 misses). */
  function wireRead(ctx, id, draw, truth, lc, ok, explain) {
    const pane = ctx.pane, cv = pane.querySelector("#" + id + "Cv"); if (!cv) return;
    draw(cv.getContext("2d"), cv.width, cv.height);
    let miss = 0;
    on(pane, "#" + id + "Ok", () => {
      const x = parseNum(pane.querySelector("#" + id).value);
      if (!Number.isFinite(x)) { ctx.hint("පාඨාංකය අංකයක් ලෙස ටයිප් කරන්න", 2000); return; }
      if (Math.abs(x - truth) <= lc * .51) { ok(truth); return; }
      miss++;
      if (miss >= 2) { ctx.hint("නිවැරදි පාඨාංකය " + truth.toFixed(lc < .05 ? 2 : 1) + " ය. " + (explain || ""), 5200); ok(truth); return; }
      ctx.hint("එය නිවැරදි නැත. " + (explain || "") + " නැවත උත්සාහ කරන්න.", 4200);
    });
  }
  const tableOf = (title, rows, unit, dp, extra) => '<div class="px-tbl"><h4>' + title + '</h4><div class="px-tw"><table><thead><tr><th>නිවැරදි කළ පාඨාංකය</th><th>(i)</th><th>(ii)</th><th>(iii)</th><th>මධ්‍යන්‍යය</th></tr></thead><tbody>' +
    rows.map(r => { const v = r.vals || [], mean = v.length === 3 ? v.reduce((a, b) => a + b, 0) / 3 : null; return "<tr><td>" + r.name + " (" + unit + ")</td>" + [0, 1, 2].map(i => "<td>" + (v[i] != null ? v[i].toFixed(dp) : "") + "</td>").join("") + "<td>" + (mean != null ? mean.toFixed(dp + 1) : "") + "</td></tr>"; }).join("") + "</tbody></table></div>" + (extra || "") + "</div>";
  const mean3 = v => v && v.length === 3 ? (v[0] + v[1] + v[2]) / 3 : null;
  const camSet = (st, VIEWS, first) => { const o = st.orbit; o.minDist = 6; o.maxDist = 120; o.panLimit = 30; Object.assign(o, VIEWS[first]); o.target.copy(VIEWS[first].target); o.apply(); st.panCenter = VIEWS[first].target.clone(); };

  /**
   * A generic "measure with the instrument" lab: least count, zero error, then each quantity three times.
   * cfg: { key, lc, lcText, unit, dp, draw, zero, quants: [{id, name, group, base, spread}], place(q, raw), results(state), steps... }
   */
  function MeasureLab(ctx, R, cfg) {
    const ui = PX.ui;
    let d = PX.store.get("px-" + cfg.key, null);
    if (!d) { d = { z: cfg.zero(), base: {} }; cfg.quants.forEach(q => d.base[q.id] = q.base * (1 + rnd(-q.spread, q.spread))); PX.store.set("px-" + cfg.key, d); }
    const S = PX.store.get("px-" + cfg.key + "-st", null) || { lcOk: false, zOk: false, q: cfg.quants[0].id, vals: {} };
    const save = () => PX.store.set("px-" + cfg.key + "-st", S);
    const Q = () => cfg.quants.find(q => q.id === S.q);
    const rawOf = (q, i) => r2(d.base[q.id] + (i ? Math.sin(i * 7.3 + q.base) * q.base * .004 : 0) + d.z, cfg.lc);
    let live = null;                       // the raw reading now on the scale
    function render() {
      let h;
      const q = Q(), vals = S.vals[q.id] || [];
      if (!S.lcOk) {
        h = ui.step(1, 3, "කුඩාම මිනුම සෙවීම", cfg.lcText, '<div class="px-in-row"><input class="px-in" id="pxLc" type="text" inputmode="decimal" placeholder="කුඩාම මිනුම (' + cfg.unit + ')"><button type="button" class="px-btn pri" id="pxLcOk">පරීක්ෂා කරන්න</button></div>');
        live = null; cfg.place(null, cfg.idle, d);
      } else if (!S.zOk) {
        h = ui.step(2, 3, "ශුන්‍ය දෝෂය", cfg.zeroText, readUI("pxRd0", "ශුන්‍ය දෝෂය", cfg.unit) + '<p class="px-tip">ශුන්‍ය දෝෂය ධන නම් + ලෙස ද, සෘණ නම් − ලෙස ද ටයිප් කරන්න (උදා. 0.2 හෝ −0.2).</p>');
        live = d.z; cfg.place(null, d.z, d);
      } else {
        const chips = '<div class="px-chips">' + cfg.quants.map(x => '<button type="button" class="px-chip" data-q="' + x.id + '" aria-pressed="' + (x.id === S.q) + '">' + x.name + ((S.vals[x.id] || []).length === 3 ? " ✓" : "") + "</button>").join("") + "</div>";
        const n = vals.length;
        live = n < 3 ? rawOf(q, n) : null; cfg.place(q, live == null ? rawOf(q, 2) : live, d);
        h = ui.step(3, 3, q.group + " — " + q.name, (q.how || "") + " ස්ථාන තුනක දී පාඨාංක ගන්න. පළමු පාඨාංකය පරිමාණයෙන් කියවා ටයිප් කරන්න; ඉන් පසු ඒවා ද එලෙසම කියවා සසඳන්න. ශුන්‍ය දෝෂය (" + (d.z >= 0 ? "+" : "−") + Math.abs(d.z).toFixed(cfg.dp) + " " + cfg.unit + ") ඉවත් කළ නිවැරදි පාඨාංකය වගුවේ සටහන් වේ.",
          chips + (n < 3 ? (n === 0 ? readUI("pxRd", "පරිමාණ පාඨාංකය", cfg.unit) : '<canvas class="px-scale" id="pxRdCv" width="720" height="300"></canvas><div class="px-row"><button type="button" class="px-btn pri wide" id="pxAuto">(' + ["i", "ii", "iii"][n] + ") පාඨාංකය " + live.toFixed(cfg.dp) + " " + cfg.unit + " සටහන් කරන්න</button></div>") : '<p class="px-tip">✓ ' + q.name + " සඳහා පාඨාංක තුනම ලබා ගෙන ඇත. ඊළඟ මිනුම තෝරන්න.</p>"));
      }
      ctx.pane.innerHTML = h + cfg.results(S, d) + '<div class="px-row"><button type="button" class="px-btn wide" id="pxReset">මුල සිට නැවත</button></div>'; wire();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxLcOk", () => { const x = parseNum(pane.querySelector("#pxLc").value); if (Math.abs(x - cfg.lc) < cfg.lc * .01) { S.lcOk = true; save(); render(); } else ctx.hint(cfg.lcHint, 4200); });
      wireRead(ctx, "pxRd0", (g, W, H) => cfg.draw(g, W, H, d.z), d.z, cfg.lc, () => { S.zOk = true; save(); render(); }, cfg.zeroHint);
      pane.querySelectorAll("[data-q]").forEach(b => b.onclick = () => { S.q = b.dataset.q; save(); render(); });
      const q = Q();
      const add = raw => { (S.vals[q.id] = S.vals[q.id] || []).push(r2(raw - d.z, cfg.lc)); save(); ctx.results.add({ q: q.id, v: raw, ts: Date.now() }); render(); };
      wireRead(ctx, "pxRd", (g, W, H) => cfg.draw(g, W, H, live), live, cfg.lc, add, cfg.readHint);
      const cv = pane.querySelector("#pxRdCv"); if (cv && !pane.querySelector("#pxRd")) cfg.draw(cv.getContext("2d"), cv.width, cv.height, live);
      on(pane, "#pxAuto", () => add(live));
      on(pane, "#pxReset", () => { if (!confirm("සියලු පාඨාංක මකා මුල සිට ආරම්භ කරන්නද?")) return; S.lcOk = false; S.zOk = false; S.vals = {}; S.q = cfg.quants[0].id; PX.store.set("px-" + cfg.key, null); d = { z: cfg.zero(), base: {} }; cfg.quants.forEach(x => d.base[x.id] = x.base * (1 + rnd(-x.spread, x.spread))); PX.store.set("px-" + cfg.key, d); save(); ctx.results.clear(); render(); });
    }
    render();
    return { render };
  }

  /* ============================================================
     1 Vernier callipers
     ============================================================ */
  PX.register({ id: "vern1", guide: guide1, build: build1 });
  function build1(ctx) {
    const R = room(ctx), T = R.T, st = R.st, kit = R.kit;
    // the calliper: 1 mm = 0.3 scene units
    const U = .3, cal = new T.Group(); cal.position.set(-14, 10, 4); R.scene.add(cal);
    const steel = new T.MeshStandardMaterial({ color: 0xc8ccd2, metalness: .9, roughness: .28 });
    const scTex = kit.canvasTex(1024, 64, (g, w) => { g.fillStyle = "#d5d9de"; g.fillRect(0, 0, w, 64); g.fillStyle = "#111"; for (let mm = 0; mm <= 150; mm++) { const x = 20 + mm * (w - 40) / 150; g.fillRect(x, 0, 1.6, mm % 10 === 0 ? 30 : mm % 5 === 0 ? 22 : 14); if (mm % 10 === 0) { g.font = "bold 18px sans-serif"; g.fillText(String(mm / 10), x - 4, 52); } } });
    const beam = new T.Mesh(new T.BoxGeometry(160 * U + 4, 2.4, .5), [steel, steel, steel, steel, new T.MeshStandardMaterial({ map: scTex, metalness: .5, roughness: .4 }), steel]); beam.position.set(150 * U / 2, 0, 0); cal.add(beam);
    const fj = new T.Mesh(new T.BoxGeometry(1.4, 8, .5), steel); fj.position.set(-.7, -4.6, 0); cal.add(fj);
    const fji = new T.Mesh(new T.BoxGeometry(.8, 3, .4), steel); fji.position.set(-.4, 2.6, 0); cal.add(fji);
    const slide = new T.Group(); cal.add(slide);
    const sb = new T.Mesh(new T.BoxGeometry(7, 3.2, .8), steel); sb.position.set(3.2, 0, .1); slide.add(sb);
    const sj = new T.Mesh(new T.BoxGeometry(1.4, 8, .5), steel); sj.position.set(.7, -4.6, 0); slide.add(sj);
    const sji = new T.Mesh(new T.BoxGeometry(.8, 3, .4), steel); sji.position.set(.4, 2.6, 0); slide.add(sji);
    const rod = new T.Mesh(new T.CylinderGeometry(.12, .12, 1, 8), steel); rod.rotation.z = Math.PI / 2; cal.add(rod);
    st.label("වර්නියර් කැලිපරය", new T.Vector3(-4, 18, 4), "tag");
    const wood = new T.MeshStandardMaterial({ color: 0xc89b62, roughness: .8 }), pvc = new T.MeshStandardMaterial({ color: 0xe9eef2, roughness: .5, side: T.DoubleSide });
    const objs = {
      block: new T.Mesh(new T.BoxGeometry(1, 1, 1), wood),
      tube: new T.Mesh(new T.CylinderGeometry(.5, .5, 1, 32, 1, true), pvc),
      sphere: new T.Mesh(new T.SphereGeometry(.5, 32, 20), new T.MeshStandardMaterial({ color: 0x9aa3ad, metalness: .9, roughness: .2 })),
      cyl: new T.Mesh(new T.CylinderGeometry(.5, .5, 1, 36, 1, true), new T.MeshStandardMaterial({ color: 0xb87333, metalness: .85, roughness: .3, side: T.DoubleSide }))
    };
    Object.values(objs).forEach(o => { o.visible = false; R.scene.add(o); });
    const VIEWS = { all: { theta: 0, phi: 1.3, dist: st.camera.aspect < .9 ? 60 : 46, target: new T.Vector3(4, 8, 4) } };
    camSet(st, VIEWS, "all");
    const place = (q, v, d) => {
      slide.position.x = Math.max(0, v) * U; rod.scale.y = Math.max(.01, v * U); rod.position.set(150 * U + 2 - 0, 0, 0); rod.visible = false;
      Object.values(objs).forEach(o => o.visible = false);
      if (q) { const o = objs[q.obj]; o.visible = true; const s = q.dims(d.base); o.scale.set(s[0] * U, s[1] * U, s[2] * U); o.position.set(-14 + s[0] * U / 2, 10 - 4.6 - (q.id === "dep" ? 0 : 1), 4); if (q.obj === "tube" || q.obj === "cyl") { o.rotation.z = 0; o.position.y = 10 - 8.6 + s[1] * U / 2; } }
      st.invalidate();
    };
    const quants = [
      { id: "l", name: "දිග l", group: "ලී කුට්ටිය", obj: "block", base: 60.2, spread: .01, how: "ලී කුට්ටිය කැලිපරයේ හනු අතර තබා දිග මනින්න.", dims: b => [b.l, b.h, b.b] },
      { id: "b", name: "පළල b", group: "ලී කුට්ටිය", obj: "block", base: 40.4, spread: .01, how: "කුට්ටියේ පළල මනින්න.", dims: b => [b.b, b.h, b.l] },
      { id: "h", name: "උස h", group: "ලී කුට්ටිය", obj: "block", base: 20.6, spread: .015, how: "කුට්ටියේ උස මනින්න.", dims: b => [b.h, b.b, b.l] },
      { id: "de", name: "බාහිර විෂ්කම්භය d₂", group: "PVC නළය", obj: "tube", base: 16.8, spread: .01, how: "1.4 රූපයේ පරිදි බාහිර හනු මගින් නළයේ බාහිර විෂ්කම්භය මනින්න.", dims: b => [b.de, b.L, b.de] },
      { id: "di", name: "අභ්‍යන්තර විෂ්කම්භය d₁", group: "PVC නළය", obj: "tube", base: 13.2, spread: .015, how: "1.5 රූපයේ පරිදි අභ්‍යන්තර හනු මගින් අභ්‍යන්තර විෂ්කම්භය මනින්න.", dims: b => [b.de, b.L, b.de] },
      { id: "L", name: "දිග", group: "PVC නළය", obj: "tube", base: 60.6, spread: .01, how: "සමාන පරතර සහිත ස්ථාන තුනක දී නළයේ දිග මනින්න.", dims: b => [b.de, b.L, b.de] },
      { id: "ds", name: "විෂ්කම්භය d", group: "ඝන ගෝලය", obj: "sphere", base: 19.9, spread: .01, how: "1.6 රූපයේ පරිදි ගෝලයේ විෂ්කම්භය මනින්න.", dims: b => [b.ds, b.ds, b.ds] },
      { id: "dc", name: "අභ්‍යන්තර විෂ්කම්භය d", group: "කුහර සිලින්ඩරය", obj: "cyl", base: 35.2, spread: .01, how: "1.5 රූපයේ පරිදි අභ්‍යන්තර හනු මගින් කුහරයේ විෂ්කම්භය මනින්න.", dims: b => [b.dc, b.dep, b.dc] },
      { id: "dep", name: "ගැඹුර l", group: "කුහර සිලින්ඩරය", obj: "cyl", base: 50.4, spread: .01, how: "1.7 රූපයේ පරිදි ගැඹුර මනින දණ්ඩෙන් කුහරයේ ගැඹුර මනින්න.", dims: b => [b.dc, b.dep, b.dc] }
    ];
    const results = (S) => {
      const v = id => mean3(S.vals[id]); const cm = x => x / 10;
      const parts = [];
      parts.push(tableOf("1.1 වගුව · ලී කුට්ටිය", [{ name: "දිග l", vals: S.vals.l }, { name: "පළල b", vals: S.vals.b }, { name: "උස h", vals: S.vals.h }], "mm", 1, v("l") && v("b") && v("h") ? '<p class="px-tip">පරිමාව = lbh = <b class="px-good">' + (cm(v("l")) * cm(v("b")) * cm(v("h"))).toFixed(2) + " cm³</b></p>" : ""));
      parts.push(tableOf("1.2 / 1.3 වගු · PVC නළය", [{ name: "අභ්‍යන්තර විෂ්කම්භය d₁", vals: S.vals.di }, { name: "බාහිර විෂ්කම්භය d₂", vals: S.vals.de }, { name: "දිග", vals: S.vals.L }], "mm", 1, v("di") && v("de") && v("L") ? '<p class="px-tip">ද්‍රව්‍යයේ පරිමාව = π[(d₂/2)² − (d₁/2)²]l = <b class="px-good">' + (Math.PI * (Math.pow(cm(v("de")) / 2, 2) - Math.pow(cm(v("di")) / 2, 2)) * cm(v("L"))).toFixed(2) + " cm³</b></p>" : ""));
      parts.push(tableOf("1.4 වගුව · ඝන ගෝලය", [{ name: "විෂ්කම්භය d", vals: S.vals.ds }], "mm", 1, v("ds") ? '<p class="px-tip">පරිමාව = (4/3)π(d/2)³ = <b class="px-good">' + (4 / 3 * Math.PI * Math.pow(cm(v("ds")) / 2, 3)).toFixed(2) + " cm³</b></p>" : ""));
      parts.push(tableOf("1.5 / 1.6 වගු · කුහර සිලින්ඩරය", [{ name: "අභ්‍යන්තර විෂ්කම්භය d", vals: S.vals.dc }, { name: "ගැඹුර l", vals: S.vals.dep }], "mm", 1, v("dc") && v("dep") ? '<p class="px-tip">කුහරයේ පරිමාව = π(d/2)²l = <b class="px-good">' + (Math.PI * Math.pow(cm(v("dc")) / 2, 2) * cm(v("dep"))).toFixed(2) + " cm³</b></p>" : ""));
      return parts.join("");
    };
    MeasureLab(ctx, R, {
      key: "vern1", lc: .1, unit: "mm", dp: 1, draw: drawVernier, idle: 0, quants, place, results,
      zero: () => [.3, .2, -.2, .1, -.1, 0][Math.floor(Math.random() * 6)],
      lcText: "ප්‍රධාන පරිමාණයේ කුඩාම කොටස 1 mm කි. වර්නියර් පරිමාණයේ කොටස් 10, ප්‍රධාන පරිමාණයේ කොටස් 9 ක (9 mm) දිගට සමාන වේ. කුඩාම මිනුම = (1 − 9/10) × 1 mm. කැලිපරයේ කුඩාම මිනුම mm වලින් ටයිප් කරන්න.",
      lcHint: "කුඩාම මිනුම = (1 − n/N) × ප්‍රධාන පරිමාණයේ කුඩාම කොටස = (1 − 9/10) × 1 mm = 0.1 mm",
      zeroText: "හනු දෙක එකිනෙක ස්පර්ශ වන සේ වර්නියරය ලං කර ඇත. විශාලනය කළ පරිමාණයෙන් වර්නියර් ශුන්‍යය ප්‍රධාන පරිමාණයේ ශුන්‍යයට සාපේක්ෂව කොතැනදැයි බලා ශුන්‍ය දෝෂය කියවන්න.",
      zeroHint: "වර්නියර් ශුන්‍යය ප්‍රධාන ශුන්‍යයට දකුණින් නම් දෝෂය ධන (සමපාත වන වර්නියර් කොටස × 0.1 mm); වමින් නම් සෘණ ((10 − සමපාත කොටස) × 0.1 mm).",
      readHint: "වර්නියර් ශුන්‍යයට වමින් ඇති ප්‍රධාන පරිමාණ පාඨාංකය (mm) + ප්‍රධාන පරිමාණයේ කොටසක් සමඟ හරියටම සමපාත වන වර්නියර් කොටස × 0.1 mm."
    });
    ctx.hint("පරිමාණය කියවා පාඨාංක ටයිප් කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     2 Micrometer screw gauge
     ============================================================ */
  PX.register({ id: "micro2", guide: guide2, build: build2 });
  function build2(ctx) {
    const R = room(ctx), T = R.T, st = R.st;
    const U = 2.2, g = new T.Group(); g.position.set(-6, 8, 4); R.scene.add(g);
    const blue = new T.MeshStandardMaterial({ color: 0x2457a6, roughness: .45 }), steel = new T.MeshStandardMaterial({ color: 0xc8ccd2, metalness: .9, roughness: .25 });
    const frame = new T.Mesh(new T.TorusGeometry(6, .9, 14, 40, Math.PI), blue); frame.rotation.z = Math.PI; frame.position.set(4, 0, 0); g.add(frame);
    const anvil = new T.Mesh(new T.CylinderGeometry(.6, .6, 2, 20), steel); anvil.rotation.z = Math.PI / 2; anvil.position.set(-1, 0, 0); g.add(anvil);
    const sleeve = new T.Mesh(new T.CylinderGeometry(.9, .9, 7, 24), steel); sleeve.rotation.z = Math.PI / 2; sleeve.position.set(13.5, 0, 0); g.add(sleeve);
    const spindle = new T.Mesh(new T.CylinderGeometry(.6, .6, 10, 20), steel); spindle.rotation.z = Math.PI / 2; g.add(spindle);
    const thimble = new T.Mesh(new T.CylinderGeometry(1.3, 1.3, 6, 30), new T.MeshStandardMaterial({ color: 0xb9c0c8, metalness: .8, roughness: .35 })); thimble.rotation.z = Math.PI / 2; g.add(thimble);
    const ratchet = new T.Mesh(new T.CylinderGeometry(.8, .8, 2, 20), new T.MeshStandardMaterial({ color: 0x8c939b, metalness: .8 })); ratchet.rotation.z = Math.PI / 2; g.add(ratchet);
    const objs = { wire: new T.Mesh(new T.CylinderGeometry(.5, .5, 14, 12), new T.MeshStandardMaterial({ color: 0xb87333, metalness: .9, roughness: .3 })), ball: new T.Mesh(new T.SphereGeometry(.5, 24, 16), steel), slide: new T.Mesh(new T.BoxGeometry(1, 6, 9), new T.MeshPhysicalMaterial({ color: 0xcfe8f2, transparent: true, opacity: .6, roughness: .05 })), paper: new T.Mesh(new T.BoxGeometry(1, 7, 6), new T.MeshStandardMaterial({ color: 0xfbfbf7, roughness: .9 })) };
    Object.values(objs).forEach(o => { o.visible = false; g.add(o); });
    st.label("මයික්‍රොමීටර ඉස්කුරුප්පු ආමානය", new T.Vector3(0, 18, 4), "tag");
    camSet(st, { all: { theta: 0, phi: 1.3, dist: st.camera.aspect < .9 ? 52 : 40, target: new T.Vector3(2, 7, 4) } }, "all");
    const place = (q, v) => {
      const gap = Math.max(0, v) * U, sx = gap + .1;
      spindle.position.set(sx + 5, 0, 0); thimble.position.set(sx + 13 + 3, 0, 0); thimble.rotation.x = v / .5 * Math.PI * 2; ratchet.position.set(sx + 20, 0, 0);
      Object.values(objs).forEach(o => o.visible = false);
      if (q) { const o = objs[q.obj]; o.visible = true; const s = Math.max(.2, gap); if (q.obj === "wire") { o.scale.set(s, 1, s); o.rotation.x = Math.PI / 2; } else if (q.obj === "ball") o.scale.setScalar(s); else o.scale.set(s, 1, 1); o.position.set(s / 2 + .05, 0, 0); }
      st.invalidate();
    };
    const quants = [
      { id: "w", name: "කම්බියේ විෂ්කම්භය", group: "සිහින් කම්බිය", obj: "wire", base: .71, spread: .01, how: "කම්බිය අග්‍රය (anvil) හා කූරය (spindle) අතර තබා ටික් ශබ්දය එන තෙක් ඉස්කුරුප්පු හිස කරකවන්න. කම්බිය 90° කින් කරකවා ද පාඨාංක ගන්න." },
      { id: "ball", name: "බෝලයේ විෂ්කම්භය", group: "වානේ බෝලය", obj: "ball", base: 5.0, spread: .004, how: "බෝලය නිසි ලෙස අග්‍රය හා කූරය අතර තබා එකිනෙකට ලම්බක විෂ්කම්භ මනින්න." },
      { id: "sl", name: "කදාවේ ඝනකම", group: "අන්වීක්ෂ කදාව", obj: "slide", base: 1.1, spread: .02, how: "කදාව අග්‍රය හා කූරය අතර තබා විවිධ ස්ථාන තුනක ඝනකම මනින්න." },
      { id: "pp", name: "කොළ 20 ක ඝනකම", group: "ඡායා පිටපත් කඩදාසි", obj: "paper", base: 1.96, spread: .02, how: "කඩදාසිය කැබලි 20 කට කපා එකිනෙක මත තබා මිටියේ ඝනකම ස්ථාන තුනක දී මනින්න." }
    ];
    const results = S => {
      const v = id => mean3(S.vals[id]);
      return tableOf("2.1 – 2.4 වගු", [{ name: "කම්බියේ විෂ්කම්භය", vals: S.vals.w }, { name: "බෝලයේ විෂ්කම්භය", vals: S.vals.ball }, { name: "කදාවේ ඝනකම", vals: S.vals.sl }, { name: "කොළ 20 ක ඝනකම", vals: S.vals.pp }], "mm", 2,
        v("pp") ? '<p class="px-tip">කඩදාසි කොළයක ඝනකම = ' + v("pp").toFixed(3) + ' / 20 = <b class="px-good">' + (v("pp") / 20).toFixed(4) + " mm</b></p>" : "");
    };
    MeasureLab(ctx, R, {
      key: "micro2", lc: .01, unit: "mm", dp: 2, draw: drawMicro, idle: 0, quants, place, results,
      zero: () => [.02, .01, -.01, -.02, .03, 0][Math.floor(Math.random() * 6)],
      lcText: "ඉස්කුරුප්පුවේ අන්තරාලය (පිච්) 0.5 mm කි (ඉලක්කය එක් වටයක් කරකැවූ විට කූරය 0.5 mm චලනය වේ). වෘත්තාකාර පරිමාණයේ කොටස් 50 කි. කුඩාම මිනුම = පිච් / කොටස් ගණන. mm වලින් ටයිප් කරන්න.",
      lcHint: "කුඩාම මිනුම = x/n = 0.5 mm / 50 = 0.01 mm",
      zeroText: "ඉස්කුරුප්පු හිස පමණක් අල්ලා කරකවමින් කූරය අග්‍රය ස්පර්ශ කරන්න (ටික් ශබ්දය). වෘත්තාකාර පරිමාණයේ ශුන්‍යය ප්‍රධාන පරිමාණ රේඛාවට සාපේක්ෂව කොතැනදැයි බලා ශුන්‍ය දෝෂය කියවන්න.",
      zeroHint: "ප්‍රධාන රේඛාව මත ඇති වෘත්තාකාර කොටස 0–25 අතර නම් දෝෂය ධන (කොටස × 0.01 mm); 25–50 අතර නම් සෘණ ((50 − කොටස) × 0.01 mm).",
      readHint: "ඉලක්කයේ දාරයට වමින් පෙනෙන ප්‍රධාන පරිමාණ පාඨාංකය (0.5 mm කොටස් ද සලකන්න) + ප්‍රධාන රේඛාව මත ඇති වෘත්තාකාර කොටස × 0.01 mm."
    });
    ctx.hint("පරිමාණය කියවා පාඨාංක ටයිප් කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     3 Spherometer
     ============================================================ */
  PX.register({ id: "sphero3", guide: guide3, build: build3 });
  function build3(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-sphero3", null);
    if (!d) { d = { r0: 3 + Math.round(rnd(0, 300)) / 100, t: 1.08 + rnd(0, .06), Rc: 75 + rnd(0, 15), a: 40 + rnd(-.6, .6) }; d.h = d.a * d.a / 6 / d.Rc; PX.store.set("px-sphero3", d); }
    const glass = new T.Mesh(new T.BoxGeometry(22, .8, 16), new T.MeshPhysicalMaterial({ color: 0xd8ecf4, transparent: true, opacity: .6, roughness: .05 })); glass.position.set(0, .4, 2); R.scene.add(glass);
    const sg = new T.Group(); R.scene.add(sg);
    const steel = new T.MeshStandardMaterial({ color: 0xc8ccd2, metalness: .9, roughness: .25 });
    const plate = new T.Mesh(new T.CylinderGeometry(5, 5, .5, 3), steel); plate.position.y = 6; sg.add(plate);
    for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + Math.PI / 6, leg = new T.Mesh(new T.CylinderGeometry(.2, .05, 5.8, 8), steel); leg.position.set(Math.cos(a) * 4, 3.1, Math.sin(a) * 4); sg.add(leg); }
    const vs = new T.Mesh(new T.BoxGeometry(.5, 7, .3), new T.MeshStandardMaterial({ color: 0xe8e1cf })); vs.position.set(4.2, 9.8, 0); sg.add(vs);
    const screw = new T.Group(); sg.add(screw);
    const sc = new T.Mesh(new T.CylinderGeometry(.35, .1, 10, 12), steel); screw.add(sc);
    const disc = new T.Mesh(new T.CylinderGeometry(3.8, 3.8, .5, 40), new T.MeshStandardMaterial({ color: 0xb9c0c8, metalness: .8, roughness: .3 })); disc.position.y = 4; screw.add(disc);
    const knob = new T.Mesh(new T.CylinderGeometry(.9, .9, 1.4, 20), new T.MeshStandardMaterial({ color: 0x2b3038 })); knob.position.y = 5.2; screw.add(knob);
    const slide = new T.Mesh(new T.BoxGeometry(7.6, .4, 2.6), new T.MeshPhysicalMaterial({ color: 0xbfe2ee, transparent: true, opacity: .7, roughness: .05 })); slide.position.set(0, 1, 0); R.scene.add(slide);
    const wg = new T.Mesh(new T.SphereGeometry(18, 40, 20, 0, Math.PI * 2, 0, .42), new T.MeshPhysicalMaterial({ color: 0xd8ecf4, transparent: true, opacity: .5, roughness: .05, side: T.DoubleSide })); wg.position.set(0, .8 - 18 * Math.cos(.42) + 0, 0); R.scene.add(wg);
    st.label("ගෝලමානය", new T.Vector3(0, 17, 0), "tag");
    camSet(st, { all: { theta: .3, phi: 1.1, dist: st.camera.aspect < .9 ? 46 : 36, target: new T.Vector3(0, 6, 0) } }, "all");
    const S = PX.store.get("px-sphero3-st", null) || { lcOk: false, stage: "plane", t: [], hv: null, a: [] };
    const save = () => PX.store.set("px-sphero3-st", S);
    const rdOf = () => S.stage === "plane" ? d.r0 : S.stage === "slide" ? r2(d.r0 + d.t + [0, .01, -.01][S.t.length] , .01) : r2(d.r0 + d.h, .01);
    const vis = () => { slide.visible = S.stage === "slide"; wg.visible = S.stage === "curve"; const tip = S.stage === "slide" ? 1.2 : S.stage === "curve" ? .8 + d.h * .5 : .8; sg.position.set(0, S.stage === "curve" ? .3 : 0, S.stage === "slide" ? 0 : 0); screw.position.set(0, tip + 5, 0); disc.rotation.y = rdOf() * Math.PI * 2; st.invalidate(); };
    function render() {
      let h;
      if (!S.lcOk) h = ui.step(1, 4, "කුඩාම මිනුම", "ගෝලමානයේ ඉස්කුරුප්පු අන්තරාලය 1 mm කි; වෘත්තාකාර පරිමාණයේ කොටස් 100 කි. කුඩාම මිනුම = x / y. mm වලින් ටයිප් කරන්න.", '<div class="px-in-row"><input class="px-in" id="pxLc" type="text" inputmode="decimal" placeholder="කුඩාම මිනුම (mm)"><button type="button" class="px-btn pri" id="pxLcOk">පරීක්ෂා කරන්න</button></div>');
      else if (S.stage === "plane") h = ui.step(2, 4, "තල වීදුරුව මත පාඨාංකය", "ගෝලමානයේ කකුල් තුන තල වීදුරු පෘෂ්ඨය මත තබා, මැද ඉස්කුරුප්පුවේ තුඩ වීදුරුවේ ආංශික පරාවර්තනයෙන් සෑදෙන එහි ම ප්‍රතිබිම්බය ස්පර්ශ වන තෙක් කරකවන්න. සිරස් හා වෘත්තාකාර පරිමාණවලින් පාඨාංකය කියවන්න.", readUI("pxRd", "පාඨාංකය", "mm"));
      else if (S.stage === "slide") h = ui.step(3, 4, "අන්වීක්ෂ කදාවේ ඝනකම", "ඉස්කුරුප්පුව ටිකක් ඉහළට ගෙන කදාව තුඩ යටට තබන්න. තුඩ කදාවේ ඉහළ පෘෂ්ඨය ස්පර්ශ වන තෙක් කරකවා පාඨාංකය කියවන්න. කදාවේ ස්ථාන තුනක දී මෙලෙස පාඨාංක ගන්න.", S.t.length === 0 ? readUI("pxRd", "පාඨාංකය", "mm") : '<canvas class="px-scale" id="pxRdCv" width="720" height="300"></canvas><div class="px-row"><button type="button" class="px-btn pri wide" id="pxAuto">(' + ["i", "ii", "iii"][S.t.length] + ") පාඨාංකය " + rdOf().toFixed(2) + " mm සටහන් කරන්න</button></div>");
      else if (S.stage === "curve") h = ui.step(4, 4, "ගෝලීය පෘෂ්ඨය හා කකුල් අතර දුර", "3.2 රූපයේ පරිදි කකුල් තුන ඔරලෝසු වීදුරුවේ ගෝලීය පෘෂ්ඨය මත තබා තුඩ පෘෂ්ඨය ස්පර්ශ වන තෙක් සකසා පාඨාංකය කියවන්න. මෙම පාඨාංකය හා තල වීදුරුවේ පාඨාංකය අතර වෙනස h වේ.", readUI("pxRd", "පාඨාංකය", "mm"));
      else h = ui.step(4, 4, "කකුල් අතර දුර a", "ගෝලමානය කඩදාසියක් මත තබා තද කර, කකුල් තුනේ සලකුණු අතර දුර වර්නියර් කැලිපරයේ අභ්‍යන්තර හනුවල තුඩුවලින් මනින්න.", S.a.length < 3 ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxA">කකුල් අතර දුර මනින්න (' + S.a.length + "/3)</button></div>" : '<div class="px-row"><button type="button" class="px-btn wide" id="pxReset">නැවත කරන්න</button></div>');
      const tMean = S.t.length === 3 ? S.t.reduce((a, b) => a + b, 0) / 3 : null, aMean = S.a.length === 3 ? S.a.reduce((a, b) => a + b, 0) / 3 : null;
      const res = '<div class="px-tbl"><h4>3.1 වගුව හා ගණනය</h4><div class="px-tw"><table><tbody><tr><th>තල වීදුරුව මත පාඨාංකය</th><td>' + (S.r0 != null ? S.r0.toFixed(2) + " mm" : "") + "</td></tr><tr><th>කදාවේ ඝනකම (i), (ii), (iii)</th><td>" + S.t.map(x => x.toFixed(2)).join(", ") + (tMean != null ? ' ⇒ <b class="px-good">' + tMean.toFixed(3) + " mm</b>" : "") + "</td></tr><tr><th>h</th><td>" + (S.hv != null ? S.hv.toFixed(2) + " mm" : "") + "</td></tr><tr><th>a (i), (ii), (iii)</th><td>" + S.a.map(x => x.toFixed(1)).join(", ") + (aMean != null ? " ⇒ " + aMean.toFixed(2) + " mm" : "") + "</td></tr></tbody></table></div>" +
        (aMean && S.hv ? '<p class="px-tip">R = a²/6h + h/2 = ' + aMean.toFixed(2) + "² / (6 × " + S.hv.toFixed(2) + ") + " + S.hv.toFixed(2) + '/2 ⇒ <b class="px-good">R = ' + (aMean * aMean / 6 / S.hv + S.hv / 2).toFixed(1) + " mm = " + ((aMean * aMean / 6 / S.hv + S.hv / 2) / 10).toFixed(2) + " cm</b></p>" : "") + "</div>";
      ctx.pane.innerHTML = h + res; wire(); vis();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxLcOk", () => { const x = parseNum(pane.querySelector("#pxLc").value); if (Math.abs(x - .01) < 1e-4) { S.lcOk = true; save(); render(); } else ctx.hint("කුඩාම මිනුම = 1 mm / 100 = 0.01 mm", 4000); });
      wireRead(ctx, "pxRd", (g, W, H) => drawSphero(g, W, H, rdOf()), rdOf(), .01, v => {
        if (S.stage === "plane") { S.r0 = v; S.stage = "slide"; }
        else if (S.stage === "slide") { S.t.push(r2(v - S.r0, .01)); }
        else if (S.stage === "curve") { S.hv = r2(v - S.r0, .01); S.stage = "a"; }
        save(); render();
      }, "සිරස් පරිමාණයේ මිලිමීටර පාඨාංකය + සිරස් පරිමාණය අසල ඇති වෘත්තාකාර කොටස × 0.01 mm.");
      const cv = pane.querySelector("#pxRdCv"); if (cv && !pane.querySelector("#pxRd")) drawSphero(cv.getContext("2d"), cv.width, cv.height, rdOf());
      on(pane, "#pxAuto", () => { S.t.push(r2(rdOf() - S.r0, .01)); if (S.t.length >= 3) S.stage = "curve"; save(); render(); });
      if (S.stage === "slide" && S.t.length >= 3) { S.stage = "curve"; save(); render(); }
      on(pane, "#pxA", () => { S.a.push(Math.round((d.a + rnd(-.15, .15)) * 10) / 10); save(); render(); });
      on(pane, "#pxReset", () => { PX.store.set("px-sphero3", null); PX.store.set("px-sphero3-st", null); Object.assign(S, { lcOk: true, stage: "plane", t: [], hv: null, a: [], r0: null }); d = { r0: 3 + Math.round(rnd(0, 300)) / 100, t: 1.08 + rnd(0, .06), Rc: 75 + rnd(0, 15), a: 40 + rnd(-.6, .6) }; d.h = d.a * d.a / 6 / d.Rc; PX.store.set("px-sphero3", d); save(); render(); });
    }
    render();
    ctx.hint("පරිමාණය කියවා පාඨාංක ටයිප් කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     4 Travelling microscope
     ============================================================ */
  PX.register({ id: "tmic4", guide: guide4, build: build4 });
  function build4(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-tmic4", null);
    if (!d) { d = { cap: .045 + rnd(0, .01), ri: .26 + rnd(0, .03), ro: .41 + rnd(0, .03), x0: 4 + rnd(0, 2), y0: 6 + rnd(0, 2) }; PX.store.set("px-tmic4", d); }
    const ms = new T.Group(); ms.position.set(12, 0, 0); R.scene.add(ms);
    const base = new T.Mesh(new T.BoxGeometry(14, 1.2, 10), R.dark); base.position.y = .6; ms.add(base);
    const col = new T.Mesh(new T.BoxGeometry(1.6, 22, 1.6), R.metal); col.position.set(-4, 12, -3); ms.add(col);
    const tubeM = new T.Mesh(new T.CylinderGeometry(1, 1, 10, 20), R.dark); tubeM.rotation.z = Math.PI / 2; tubeM.position.set(-5, 10, 0); ms.add(tubeM);
    const stand = new T.Mesh(new T.CylinderGeometry(.4, .4, 12, 10), R.metal); stand.position.set(-12, 6, -3); R.scene.add(stand);
    const objMat = new T.MeshStandardMaterial({ color: 0xe9eef2, roughness: .4 });
    const capT = new T.Mesh(new T.CylinderGeometry(.35, .35, 10, 16), R.glass(.7)); capT.rotation.z = Math.PI / 2; capT.position.set(-9, 10, 0); R.scene.add(capT);
    const rub = new T.Mesh(new T.CylinderGeometry(1.2, 1.2, 5, 24, 1, true), new T.MeshStandardMaterial({ color: 0x3a3a3a, roughness: .9, side: T.DoubleSide })); rub.rotation.z = Math.PI / 2; rub.position.set(-9, 10, 0); R.scene.add(rub);
    st.label("චලිත අන්වීක්ෂය", new T.Vector3(12, 25, 0), "tag");
    camSet(st, { all: { theta: .3, phi: 1.2, dist: st.camera.aspect < .9 ? 52 : 40, target: new T.Vector3(0, 9, 0) } }, "all");
    const TASKS = [
      { id: "cap", name: "කේශික නළයේ අභ්‍යන්තර විෂ්කම්භය", tbl: "4.1", r: () => d.cap, ring: .2, inner: true },
      { id: "ri", name: "රබර් නළයේ අභ්‍යන්තර විෂ්කම්භය", tbl: "4.2", r: () => d.ri, ring: d.ro, inner: true },
      { id: "ro", name: "රබර් නළයේ බාහිර විෂ්කම්භය", tbl: "4.3", r: () => d.ro, ring: d.ro, inner: false }
    ];
    const S = PX.store.get("px-tmic4-st", null) || { lcOk: false, task: 0, rd: {}, sc: { x: d.x0 - .4, y: d.y0 - .4 } };
    const save = () => PX.store.set("px-tmic4-st", S);
    const cur = () => TASKS[S.task], arr = () => (S.rd[cur().id] = S.rd[cur().id] || { x: [], y: [] });
    const vis = () => { capT.visible = S.task === 0; rub.visible = S.task > 0; tubeM.position.y = 8 + ((S.sc.y - d.y0) * 4); st.invalidate(); };
    function results() {
      const row = t => { const a = S.rd[t.id] || { x: [], y: [] }; const dd = a.x.length === 2 && a.y.length === 2 ? ((a.x[1] - a.x[0]) + (a.y[1] - a.y[0])) / 2 : null; return "<tr><td>" + t.tbl + "</td><td>" + t.name + "</td><td>" + a.x.map(v => v.toFixed(3)).join(", ") + "</td><td>" + a.y.map(v => v.toFixed(3)).join(", ") + "</td><td>" + (dd != null ? '<b class="px-good">' + Math.abs(dd).toFixed(3) + " cm</b>" : "") + "</td></tr>"; };
      return '<div class="px-tbl"><h4>4.1 – 4.3 වගු</h4><div class="px-tw"><table><thead><tr><th>වගුව</th><th>මිනුම</th><th>X පාඨාංක / cm</th><th>Y පාඨාංක / cm</th><th>මධ්‍යන්‍ය විෂ්කම්භය</th></tr></thead><tbody>' + TASKS.map(row).join("") + '</tbody></table></div><p class="px-tip">මධ්‍යන්‍ය විෂ්කම්භය = [(X₂ − X₁) + (Y₂ − Y₁)] / 2</p></div>';
    }
    function render() {
      let h;
      if (!S.lcOk) h = ui.step(1, 2, "කුඩාම මිනුම හා මට්ටම් කිරීම", "චලිත අන්වීක්ෂයේ ප්‍රධාන පරිමාණයේ කුඩාම කොටස 0.5 mm වන අතර වර්නියර් කොටස් 50 ක් ප්‍රධාන කොටස් 49 කට සමාන වේ. කුඩාම මිනුම = (1 − 49/50) × 0.5 mm. කුඩාම මිනුම cm වලින් ටයිප් කරන්න. (ස්ප්‍රීතු මට්ටමක් හා මට්ටම් කරන කකුල් භාවිතයෙන් අන්වීක්ෂය මට්ටම් කර ඇත.)", '<div class="px-in-row"><input class="px-in" id="pxLc" type="text" inputmode="decimal" placeholder="කුඩාම මිනුම (cm)"><button type="button" class="px-btn pri" id="pxLcOk">පරීක්ෂා කරන්න</button></div>');
      else {
        const t = cur(), a = arr(), nxt = a.x.length < 2 ? "x" : a.y.length < 2 ? "y" : null;
        const chips = '<div class="px-chips">' + TASKS.map((x, i) => '<button type="button" class="px-chip" data-t="' + i + '" aria-pressed="' + (i === S.task) + '">' + x.name + "</button>").join("") + "</div>";
        h = ui.step(2, 2, t.name, (t.inner ? "නළයේ මුහුණත අන්වීක්ෂයෙන් නාභිගත කර ඇත. " : "රබර් නළයේ බාහිර පෘෂ්ඨය හරස් කම්බි ස්පර්ශ වන සේ සකසන්න. ") + "අන්වීක්ෂය තිරස්ව චලනය කර හරස් කම්බි දාර සමඟ සමපාත කර තිරස් පරිමාණයෙන් පාඨාංක දෙක ද, ඉන් පසු සිරස්ව චලනය කර සිරස් පරිමාණයෙන් පාඨාංක දෙක ද ලබා ගන්න.",
          chips + (nxt ? M.scopeUI("pxSc", nxt === "x" ? "තිරස් පාඨාංකය" : "සිරස් පාඨාංකය", S.sc[nxt], (nxt === "x" ? d.x0 : d.y0) - .7, (nxt === "x" ? d.x0 : d.y0) + .7) + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxEdge">' + nxt.toUpperCase() + ((nxt === "x" ? a.x : a.y).length + 1 + (t.inner ? 0 : 2)) + " සටහන් කරන්න</button></div>" : '<p class="px-tip">✓ මෙම මිනුම සම්පූර්ණයි. ඊළඟ මිනුම තෝරන්න.</p>'));
      }
      ctx.pane.innerHTML = h + results(); wire(); vis();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxLcOk", () => { const x = parseNum(pane.querySelector("#pxLc").value); if (Math.abs(x - .001) < 1e-6) { S.lcOk = true; save(); render(); } else ctx.hint("කුඩාම මිනුම = (1 − 49/50) × 0.5 mm = 0.01 mm = 0.001 cm", 4200); });
      pane.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { S.task = +b.dataset.t; save(); render(); });
      if (!S.lcOk) return;
      const t = cur(), a = arr(), nxt = a.x.length < 2 ? "x" : a.y.length < 2 ? "y" : null;
      if (nxt && pane.querySelector("#pxScCv")) {
        const cen = nxt === "x" ? d.x0 : d.y0;
        M.scopeWire(pane, "pxSc", 1.2, () => S.sc[nxt], v => { S.sc[nxt] = v; save(); vis(); }, (g, W, H, at, P) => {
          const c = at(cen), circ = (r, col) => { g.fillStyle = col; g.beginPath(); nxt === "x" ? g.arc(c, H / 2, r * P, 0, Math.PI * 2) : g.arc(W / 2, c, r * P, 0, Math.PI * 2); g.fill(); };
          if (t.id === "cap") { circ(.2, "#c9d6df"); circ(d.cap, "#3b4752"); }
          else { circ(d.ro, "#2b2b2b"); circ(d.ri, "#eef2f5"); }
        });
      }
      on(pane, "#pxEdge", () => {
        const v = S.sc[nxt], cen = nxt === "x" ? d.x0 : d.y0, rr = t.r();
        if (Math.min(Math.abs(v - cen + rr), Math.abs(v - cen - rr)) > .0015) { ctx.hint("හරස් කම්බිය දාරය සමඟ හරියටම සමපාත කරන්න (0.001 cm බොත්තම් භාවිත කරන්න)", 2800); return; }
        const L = nxt === "x" ? a.x : a.y; if (L.length && Math.abs(L[0] - v) < .01) { ctx.hint("දැන් අනෙක් දාරය සමඟ සමපාත කරන්න", 2400); return; }
        L.push(Math.round(v * 1000) / 1000); L.sort((p, q) => p - q); save(); ctx.results.add({ t: t.id, v, ts: Date.now() }); render();
      });
    }
    render();
    return { dispose() {} };
  }

  /* ============================================================
     Guides (NIE A/L Physics Practical Handbook, Experiments 1–4), in Sinhala
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) භෞතික විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  const DISC = "<h4>සාකච්ඡාව</h4><p>ලැබුණු ප්‍රතිඵල හා ඒවායේ දෝෂ පිළිබඳ ඔබේ අදහස් ද, වඩාත් නිවැරදි ප්‍රතිඵල ලබා ගැනීම සඳහා ඔබේ යෝජනා ද ඉදිරිපත් කරන්න.</p>";
  function guide1() {
    return SRC + "1</div><h3>වර්නියර් කැලිපරය භාවිතය</h3><p>1. ලී කුට්ටියක පරිමාව සෙවීම<br>2. PVC නළයක ද්‍රව්‍යයේ පරිමාව සෙවීම<br>3. ඝන ගෝලයක ද්‍රව්‍යයේ පරිමාව සෙවීම<br>4. කුහර සිලින්ඩරයක අභ්‍යන්තර පරිමාව සෙවීම</p>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>වර්නියර් කැලිපරයක්, ලී කුට්ටියක් (2 cm × 4 cm × 6 cm පමණ), PVC නළ කැබැල්ලක් (1.3 cm (½\"), 6 cm), ඝන ගෝලයක් (විෂ්කම්භය 2 cm පමණ) සහ කුහර සිලින්ඩරයක් (ආකිමිඩීස් සිලින්ඩරය හා බාල්දිය).</p>" +
      "<h4>සිද්ධාන්තය</h4><p>1.2 රූපයේ පරිදි වර්නියර් කොටස් 10 ප්‍රධාන පරිමාණයේ කොටස් 9 කට සමාන නම්, කුඩාම මිනුම = (1 − 9/10) × 1 mm = 0.1 mm. පාසල් විද්‍යාගාරයේ වර්නියර් කැලිපරයේ ප්‍රධාන පරිමාණයේ කොටස් n ගණනක් වර්නියර් පරිමාණයේ කොටස් N ගණනකට බෙදා ඇත්නම්,</p>" +
      '<div class="eq">කුඩාම මිනුම = (1 − n/N) × ප්‍රධාන පරිමාණයේ කුඩාම කොටසේ දිග</div>' +
      "<p>1. ලී කුට්ටියේ දිග l, පළල b හා උස h නම්, එහි පරිමාව = lbh<br>2. නළයේ බාහිර විෂ්කම්භය d₂, අභ්‍යන්තර විෂ්කම්භය d₁ හා දිග l නම්, නළයේ ද්‍රව්‍යයේ පරිමාව = π[(d₂/2)² − (d₁/2)²]l<br>3. ගෝලයේ විෂ්කම්භය d නම්, එහි පරිමාව = (4/3)π(d/2)³<br>4. කුහර සිලින්ඩරයේ ගැඹුර l හා අභ්‍යන්තර විෂ්කම්භය d නම්, කුහරයේ පරිමාව = π(d/2)²l</p>" +
      "<h4>ක්‍රමය</h4><p>දී ඇති වර්නියර් කැලිපරයේ කුඩාම මිනුම සොයා සටහන් කරන්න.</p><p><b>1. ලී කුට්ටියේ දිග, පළල හා උස මැනීම</b> — මිනුම් ගන්නා විට කුට්ටිය කැලිපරයේ හනු අතර අල්ලා පාඨාංක ගණනය කරන්න. දිග, පළල හා උස සඳහා ස්ථාන තුනක දී මිනුම් ගෙන 1.1 වගුවේ සටහන් කරන්න.</p>" +
      "<p><b>2. PVC නළයේ ද්‍රව්‍යයේ පරිමාව සෙවීම</b> — නළයේ බාහිර විෂ්කම්භය මනින විට 1.4 රූපයේ පරිදි කැලිපරය සකසා පාඨාංක ගණනය කරන්න. එකිනෙකට ලම්බක විෂ්කම්භ දෙකක මිනුම් ගෙන 1.2 වගුවේ සටහන් කරන්න. අභ්‍යන්තර විෂ්කම්භය මනින විට 1.5 රූපයේ පරිදි කැලිපරය සකසා පාඨාංක ලබා ගන්න; එකිනෙකට ලම්බක විෂ්කම්භ දෙකක් සඳහා මිනුම් ගෙන 1.2 වගුවේ සටහන් කරන්න. නළයේ දිග ස්ථාන තුනක දී (ඒවා අතර සමාන පරතර තබමින්) මැන 1.3 වගුවේ සටහන් කරන්න.</p>" +
      "<p><b>3. ඝන ගෝලයේ ද්‍රව්‍යයේ පරිමාව සෙවීම</b> — ගෝලයේ විෂ්කම්භය මනින විට 1.6 රූපයේ පරිදි කැලිපරය සකසා පාඨාංක ගණනය කරන්න. එකිනෙකට ලම්බක විෂ්කම්භ දෙකක මිනුම් ගෙන 1.4 වගුවේ සටහන් කරන්න.</p>" +
      "<p><b>4. කුහර සිලින්ඩරයේ අභ්‍යන්තර පරිමාව සෙවීම</b> — 1.5 රූපයේ පෙර පරිදි කුහර සිලින්ඩරයේ අභ්‍යන්තර විෂ්කම්භය මැන 1.5 වගුවේ සටහන් කරන්න. කුහරයේ ගැඹුර මනින විට 1.7 රූපයේ පරිදි කැලිපරය සකසා ස්ථාන තුනක දී පාඨාංක ගෙන 1.6 වගුවේ සටහන් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><p>වර්නියර් කැලිපරයේ කුඩාම මිනුම — ......; ශුන්‍ය දෝෂය — ......</p><table><tr><th>නිවැරදි කළ පාඨාංකය</th><th>(i)</th><th>(ii)</th><th>(iii)</th><th>මධ්‍යන්‍ය අගය (cm)</th></tr><tr><td>දිග l / පළල b / උස h; d₁, d₂, දිග; d; d, ගැඹුර l</td><td></td><td></td><td></td><td></td></tr></table><p>අදාළ සිද්ධාන්තයට අනුව ගණනය කරන්න.</p>" +
      "<h4>ප්‍රතිඵලය</h4><p>ඉහත ගණනයට අනුව ඔබේ ප්‍රතිඵල සටහන් කරන්න.</p>" + DISC +
      "<h4>සටහන</h4><p>වර්නියර් කැලිපරයක ශුන්‍ය දෝෂය එහි ශුන්‍ය සලකුණේ පිහිටීමට අනුව කියවීමත්, නිවැරදි කිරීම අදාළ මිනුමෙන් අඩු කළ යුතු ද එකතු කළ යුතු ද යන්න තීරණය කිරීමත් වැදගත් ය.</p>" +
      "<p>1.9 රූපයට අනුව ශුන්‍ය දෝෂය (වර්නියර් පරිමාණයේ ශුන්‍යය හා ප්‍රධාන පරිමාණයේ ශුන්‍යය අතර පරතරය) පරිමාණයෙන් කෙලින්ම කියවිය හැකි ය; මෙම අගය 0.3 mm කි. වර්නියර් පරිමාණයේ චලනය මෙම පිහිටීමෙන් ආරම්භ වුව ද පාඨාංක සටහන් වන්නේ ප්‍රධාන පරිමාණයේ ශුන්‍යයේ සිට ය. එබැවින් නිවැරදි කිරීම සඳහා මෙම අගය (0.3 mm) අදාළ පාඨාංකයෙන් අඩු කළ යුතු ය.</p>" +
      "<p>1.10 රූපයට අනුව ශුන්‍ය දෝෂය පරිමාණයේ පාඨාංකවලින් කෙලින්ම ලබා ගත නොහැකි ය. සමපාත වන පාඨාංකය දක්වා ඇති වර්නියර් කොටස්වල පරතරය සොයා, එයින් ප්‍රධාන පරිමාණ කොටස්වල පරතරය අඩු කිරීමෙන් ශුන්‍ය දෝෂය සෙවිය යුතු ය: ශුන්‍ය දෝෂය = (8 × 0.9 − 7.0) mm = 0.2 mm. නිවැරදි කිරීම සඳහා මෙම අගය (0.2 mm) අදාළ පාඨාංකයට එකතු කළ යුතු ය. වඩාත් පහසු ක්‍රමයක් ලෙස, වර්නියර් පරිමාණයේ මුළු කොටස් ගණනින් සමපාත වන පාඨාංකය අඩු කර එය වර්නියරයේ කුඩාම මිනුමෙන් ගුණ කළ හැකි ය: ශුන්‍ය දෝෂය = (10 − 8) × 0.1 mm = 0.2 mm.</p>";
  }
  function guide2() {
    return SRC + "2</div><h3>මයික්‍රොමීටර ඉස්කුරුප්පු ආමානය භාවිතය</h3><p>1. සිහින් කම්බියක විෂ්කම්භය සෙවීම<br>2. වානේ / වීදුරු බෝලයක විෂ්කම්භය සෙවීම<br>3. අන්වීක්ෂ කදාවක ඝනකම සෙවීම<br>4. ඡායා පිටපත් කඩදාසියක ඝනකම සෙවීම</p>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>මයික්‍රොමීටර ඉස්කුරුප්පු ආමානයක්, සිහින් කම්බියක් (gauge 22 පමණ), වානේ බෝලයක් (5 mm පමණ බෝල බෙයාරිමක්), අන්වීක්ෂ කදාවක් සහ ඡායා පිටපත් කඩදාසියක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>ඉස්කුරුප්පුවේ අන්තරාලය x හා වෘත්තාකාර පරිමාණයේ කොටස් ගණන n නම්,</p><div class=\"eq\">උපකරණයේ කුඩාම මිනුම = x / n</div>" +
      "<h4>ක්‍රමය</h4><p>මයික්‍රොමීටර ඉස්කුරුප්පු ආමානයේ කුඩාම මිනුම ලබා ගන්න. ඉස්කුරුප්පු හිස පමණක් අල්ලා, කූරය (spindle) අග්‍රය (anvil) ස්පර්ශ කරන තෙක් කරකවන්න (කූරය අග්‍රය ස්පර්ශ කළ විට හෝ ඒ දෙක වෙනත් වස්තුවක් සමඟ ස්පර්ශ වූ විට ඉස්කුරුප්පු හිස “ටික්” ශබ්දයක් නගමින් නිදහසේ කැරකේ). ශුන්‍ය දෝෂයක් පෙන්වයි නම් එය සටහන් කරන්න.</p>" +
      "<p>1. කම්බියේ විෂ්කම්භය මැනීමට එය අග්‍රය හා කූරය අතර තබා, කම්බිය ඒ දෙක අතර නිසි ලෙස රැඳෙන තෙක් ඉස්කුරුප්පු හිස කරකවන්න. විෂ්කම්භයේ අගය ලබා ගන්න. කම්බිය 90° කින් කරකවා නැවත පාඨාංකය ගන්න. කම්බියේ ස්ථාන තුනක් සඳහා මෙම මිනුම් නැවත කර නිවැරදි කළ පාඨාංක 2.1 වගුවේ ඇතුළත් කරන්න.<br>2. බෝලය අග්‍රය හා කූරය අතර නිසි ලෙස රැඳෙන සේ සකසා එකිනෙකට ලම්බක විෂ්කම්භ තුනක් සඳහා පාඨාංක ලබා ගන්න. නිවැරදි කළ පාඨාංක 2.2 වගුවේ ඇතුළත් කරන්න.<br>3. අන්වීක්ෂ කදාව අග්‍රය හා කූරය අතර රැඳෙන සේ සකසා කදාවේ වෙනස් ස්ථාන තුනක ඝනකම සඳහා පාඨාංක ලබා ගන්න. නිවැරදි කළ පාඨාංක 2.3 වගුවේ ඇතුළත් කරන්න.<br>4. ඡායා පිටපත් කඩදාසිය කැබලි 20 කට කපා, එකිනෙක මත තබා මිටියක් සාදා, මිටියේ ඝනකම වෙනස් ස්ථාන තුනක දී මැන නිවැරදි කළ පාඨාංක 2.4 වගුවේ ඇතුළත් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><p>කුඩාම මිනුම — ......; ශුන්‍ය දෝෂය — ......</p><table><tr><th></th><th>(i)</th><th>(ii)</th><th>(iii)</th><th>මධ්‍යන්‍යය (mm)</th></tr><tr><td>කම්බියේ විෂ්කම්භය (mm)</td><td></td><td></td><td></td><td></td></tr><tr><td>බෝලයේ විෂ්කම්භය (mm)</td><td></td><td></td><td></td><td></td></tr><tr><td>අන්වීක්ෂ කදාවේ ඝනකම (mm)</td><td></td><td></td><td></td><td></td></tr><tr><td>කැබලි 20 ක ඝනකම (mm)</td><td></td><td></td><td></td><td></td></tr></table><p>කඩදාසි කොළයක මධ්‍යන්‍ය ඝනකම = කැබලි 20 ක මධ්‍යන්‍ය ඝනකම / 20.</p>" +
      "<h4>ප්‍රතිඵල</h4><p>ඉහත ගණනයට අනුව ඔබේ ප්‍රතිඵල සටහන් කරන්න.</p>" + DISC +
      "<h4>සටහන</h4><p>මයික්‍රොමීටර ඉස්කුරුප්පු ආමානයක ප්‍රධාන පරිමාණ රේඛාවට සාපේක්ෂව වෘත්තාකාර පරිමාණයේ ශුන්‍යයේ පිහිටීමට අනුව ශුන්‍ය දෝෂය කියවීමත්, නිවැරදි කිරීම සඳහා මෙම අගය අදාළ මිනුමෙන් අඩු කළ යුතු ද එකතු කළ යුතු ද යන්න තීරණය කිරීමත් වැදගත් ය. 2.2 රූපයට අනුව ශුන්‍ය දෝෂය 0.02 mm කි; වෘත්තාකාර පරිමාණයේ ශුන්‍යය ප්‍රධාන පරිමාණ රේඛාවට පහළින් පිහිටයි. නිවැරදි කිරීම සඳහා මෙම අගය අදාළ පාඨාංකයෙන් අඩු කළ යුතු ය. 2.3 රූපයට අනුව වෘත්තාකාර පරිමාණයේ ශුන්‍යය ප්‍රධාන පරිමාණ රේඛාවට ඉහළින් පිහිටයි; ශුන්‍ය දෝෂය 0.01 mm කි. නිවැරදි කිරීම සඳහා මෙම අගය අදාළ පාඨාංකයට එකතු කළ යුතු ය.</p><p>ඡායා පිටපත් කඩදාසියක ඝනකම මනින විට, උපකරණයේ කුඩාම මිනුමට සාපේක්ෂව ප්‍රතිශත දෝෂය 1% ට අඩු හෝ සමාන වන පරිදි ඝනකම පාඨාංකයක් ලැබෙන සේ කඩදාසි කැබලි ගණන තෝරා ගත යුතු ය.</p>";
  }
  function guide3() {
    return SRC + "3</div><h3>ගෝලමානය භාවිතය</h3><p>1. අන්වීක්ෂ කදාවක ඝනකම සෙවීම<br>2. ගෝලීය පෘෂ්ඨයක වක්‍රතා අරය සෙවීම</p>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>ගෝලමානයක්, තල (දෘෂ්‍ය වශයෙන් සමතල) වීදුරු කැබැල්ලක්, අන්වීක්ෂ කදාවක්, ඔරලෝසු වීදුරුවක් සහ මීටර කෝදුවක් හෝ වර්නියර් කැලිපරයක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>ගෝලමානයේ ඉස්කුරුප්පු අන්තරාලය x හා වෘත්තාකාර පරිමාණයේ කොටස් ගණන y නම්, කුඩාම මිනුම = x / y.</p><p>කකුල් තුඩුවල තලයේ සිට ඉස්කුරුප්පු තුඩ වක්‍ර පෘෂ්ඨය ස්පර්ශ කරන ලක්ෂ්‍යය දක්වා උස h ද, ගෝලමානයේ කකුල් දෙකක් අතර දුර a ද, ගෝලීය පෘෂ්ඨයේ වක්‍රතා අරය R ද නම්,</p><div class=\"eq\">R = a²/6h + h/2</div>" +
      "<h4>ක්‍රමය</h4><p>ගෝලමානයේ කුඩාම මිනුම සොයන්න. ගෝලමානයේ කකුල් තුන තල වීදුරු පෘෂ්ඨය මත තබා, මැද කකුලේ තුඩ වීදුරු පෘෂ්ඨය ස්පර්ශ කරන තෙක් ඉස්කුරුප්පුව කරකවන්න. වීදුරු පෘෂ්ඨයේ ආංශික පරාවර්තනයෙන් සෑදෙන ඉස්කුරුප්පු තුඩේ ම ප්‍රතිබිම්බය සමඟ තුඩ ස්පර්ශ වන තෙක් සැකසීමෙන් මෙය කළ හැකි ය. සිරස් පරිමාණයේ හා වෘත්තාකාර පරිමාණයේ පාඨාංක භාවිතයෙන් ඉස්කුරුප්පු තුඩේ පිහිටීමට අදාළ පාඨාංකය ලබා ගෙන සටහන් කරන්න.</p>" +
      "<p>1. ඉස්කුරුප්පුව ටිකක් ඉහළට ගෙන ඉස්කුරුප්පුව යටින් වීදුරු පෘෂ්ඨය මත අන්වීක්ෂ කදාව තබන්න. ඉස්කුරුප්පු තුඩ කදාවේ ඉහළ පෘෂ්ඨය ස්පර්ශ කරන තෙක් කරකවා පාඨාංකය නිරීක්ෂණය කරන්න. කදාවේ ස්ථාන තුනක දී එවැනි පාඨාංක ගන්න. තල වීදුරු පෘෂ්ඨය මත ලැබුණු පාඨාංකය හා මෙම පාඨාංක තුන අතර වෙනස 3.1 වගුවේ සටහන් කරන්න.<br>2. 3.2 රූපයේ පරිදි ගෝලමානයේ කකුල් තුන ගෝලීය පෘෂ්ඨය මත තබා ඉස්කුරුප්පු තුඩ ගෝලීය පෘෂ්ඨය ස්පර්ශ කරන සේ සකසන්න. අදාළ පාඨාංකය නිරීක්ෂණය කර, මෙම පාඨාංකය හා තල වීදුරු පෘෂ්ඨයේ පාඨාංකය අතර වෙනස h ලෙස සටහන් කරන්න. ගෝලමානය කඩදාසියක් මත තබා තද කර, කඩදාසිය මත ගෝලමාන කකුල්වලින් ඇති වූ සලකුණු අතර දුර වර්නියර් කැලිපරයේ අභ්‍යන්තර හනුවල තුඩු භාවිතයෙන් මනින්න. ඒ වෙනුවට මීටර කෝදුවක් ද භාවිත කළ හැකි ය.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><p>ඉස්කුරුප්පු තුඩ කකුල්වල තලය ස්පර්ශ කරන විට පාඨාංකය — ......</p><table><tr><th>අන්වීක්ෂ කදාවේ ඝනකම (mm)</th><th>(i)</th><th>(ii)</th><th>(iii)</th><th>මධ්‍යන්‍යය (mm)</th></tr><tr><td></td><td></td><td></td><td></td><td></td></tr></table><p>h හි අගය = ...... mm; ගෝලමානයේ කකුල් දෙකක් අතර දුර (a) = (i) ... (ii) ... (iii) ... mm; a හි මධ්‍යන්‍ය අගය = ......<br>සිද්ධාන්තය භාවිතයෙන් ඔරලෝසු වීදුරුවේ අරය R ගණනය කරන්න.</p>" +
      "<h4>ප්‍රතිඵලය</h4><p>ඉහත ගණනයට අනුව ඔබේ ප්‍රතිඵල සටහන් කරන්න.</p>" + DISC +
      "<h4>සටහන</h4><p>පෘෂ්ඨය උත්තල ද අවතල ද යන්න මත පළමු පාඨාංකය (ඉස්කුරුප්පු තුඩ කකුල් තුඩුවල තලයේ ඇති විට පාඨාංකය) දෙවන පාඨාංකයෙන් (ඉස්කුරුප්පු තුඩ වක්‍ර පෘෂ්ඨය ස්පර්ශ කරන විට පාඨාංකය) අඩු කළ යුතු ද එයට එකතු කළ යුතු ද යන්න තීරණය කරන්න. වෘත්තාකාර පරිමාණය කැරකෙන දිශාවට අනුව එහි පාඨාංකය කියවීමට සැලකිලිමත් විය යුතු ය. වෘත්තාකාර පරිමාණය වාමාවර්තව කැරකෙයි නම් පරිමාණයේ පාඨාංකය නිවැරදි පාඨාංකය ලෙස කෙලින්ම ගත හැකි ය; දක්ෂිණාවර්තව කැරකෙයි නම් වෘත්තාකාර පරිමාණයේ පාඨාංකය එහි මුළු කොටස් ගණනින් අඩු කළ යුතු ය.</p>";
  }
  function guide4() {
    return SRC + "4</div><h3>චලිත අන්වීක්ෂය භාවිතය</h3><p>1. කේශික නළයක අභ්‍යන්තර විෂ්කම්භය සෙවීම<br>2. රබර් නළයක අභ්‍යන්තර විෂ්කම්භය සෙවීම<br>3. රබර් නළයක බාහිර විෂ්කම්භය සෙවීම</p>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>චලිත අන්වීක්ෂයක්, කේශික නළයක්, රබර් නළයක්, ආධාරකයක් සහ ස්ප්‍රීතු මට්ටමක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>වර්නියර් පරිමාණ සහිත උපකරණයක ප්‍රධාන පරිමාණයේ කොටස් n ගණනක් වර්නියර් පරිමාණයේ කොටස් N ගණනක් සමඟ සමපාත වේ නම්,</p><div class=\"eq\">කුඩාම මිනුම = (1 − n/N) × ප්‍රධාන පරිමාණයේ කුඩාම කොටසේ දිග</div>" +
      "<h4>ක්‍රමය</h4><p>පළමුව චලිත අන්වීක්ෂයේ කුඩාම මිනුම සොයා සටහන් කරන්න. ස්ප්‍රීතු මට්ටමක් භාවිතයෙන් හා මට්ටම් කරන කකුල් සීරුමාරු කරමින් අන්වීක්ෂය මට්ටම් කරන්න. කේශික නළය අන්වීක්ෂ කොටස සමඟ සම අක්ෂීය වන සේ ආධාරකයක සවි කර, අන්වීක්ෂයෙන් කේශික නළයේ මුහුණත නාභිගත කරන්න.</p>" +
      "<p>අන්වීක්ෂයේ හරස් කම්බි 4.2 රූපයේ පරිදි සැකසෙන තෙක් අන්වීක්ෂය තිරස්ව චලනය කර තිරස් පරිමාණයෙන් X₁ හා X₂ පාඨාංක නිරීක්ෂණය කරන්න. ඊළඟට හරස් කම්බි 4.3 රූපයේ පරිදි සැකසෙන තෙක් අන්වීක්ෂය සිරස්ව චලනය කර සිරස් පරිමාණයෙන් Y₁ හා Y₂ පාඨාංක නිරීක්ෂණය කරන්න. ඔබේ පාඨාංක 4.1 වගුවේ සටහන් කරන්න.</p>" +
      "<p>කේශික නළය ඉවත් කර එම ස්ථානයේ රබර් නළය සවි කරන්න. 4.4 රූපයේ පරිදි නළයේ අභ්‍යන්තර තිරස් විෂ්කම්භය මැන X₁ හා X₂ පාඨාංක ද, 4.5 රූපයේ පරිදි අභ්‍යන්තර සිරස් විෂ්කම්භය මැන Y₁ හා Y₂ පාඨාංක ද ලබා ගන්න. මේ සියලු පාඨාංක 4.2 වගුවේ ඇතුළත් කරන්න. රබර් නළයේ බාහිර විෂ්කම්භය මනින විට හරස් කම්බි එහි බාහිර පෘෂ්ඨය ස්පර්ශ වන සේ සකසා 4.4 රූපයේ පරිදි X₃ හා X₄ පාඨාංක ද, 4.5 රූපයේ පරිදි Y₃ හා Y₄ පාඨාංක ද ලබා ගෙන 4.3 වගුවේ ඇතුළත් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>X₁</th><th>X₂</th><th>Y₁</th><th>Y₂</th><th>මධ්‍යන්‍ය විෂ්කම්භය (cm)</th></tr><tr><td></td><td></td><td></td><td></td><td></td></tr></table>" +
      '<div class="eq">අභ්‍යන්තර විෂ්කම්භය = [(X₂ − X₁) + (Y₂ − Y₁)] / 2 &nbsp;·&nbsp; බාහිර විෂ්කම්භය = [(X₄ − X₃) + (Y₄ − Y₃)] / 2</div>' +
      "<h4>නිගමනය</h4><p>ඉහත ගණනයට අනුව ඔබේ නිගමන සටහන් කරන්න.</p><h4>සාකච්ඡාව</h4><p>ඉහත නිගමන හා ඒවායේ දෝෂ පිළිබඳ ඔබේ අදහස් ද, මෙම අගයන් නිවැරදිව ලබා ගැනීම පිළිබඳ ඔබේ යෝජනා ද ඉදිරිපත් කරන්න.</p>" +
      "<h4>සටහන</h4><p>දිග 5 cm පමණ හා විෂ්කම්භය 5 mm පමණ වූ රබර් නළයක් භාවිත කරන්න. නළය තිරස්ව සවි කිරීම පහසු කිරීමට රබර් නළයේ විෂ්කම්භයට වඩා මඳක් කුඩා විෂ්කම්භයක් ඇති සිලින්ඩරාකාර ලී කැබැල්ලක් නළයට ඇතුළු කරන්න. චලිත අන්වීක්ෂය භාවිත කරන විට අන්වීක්ෂයේ ඵලදායී දිග (නාභිගත දිග) දැන සිටීම පහසු ය. මෙම අගය උපකරණයේ කඳේ සඳහන් වන අතර එසේ නොමැති නම් අන්වීක්ෂය කොටු රූල් කඩදාසියකට නාභිගත කර, කඩදාසිය හා උපනෙත් කෙළවර අතර දුර මැනිය හැකි ය. රබර් නළයේ හෝ කේශික නළයේ කෙළවර මෙම දුරෙහි පෙළගැස්වීමෙන් පහසුවෙන් නාභිගත කළ හැකි ය.</p>";
  }
})();
