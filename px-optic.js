/* Lumen Practicals · Physics · Experiments 16 and 17 (NIE A/L Physics Practical Handbook)
   16: Refractive index of glass with the travelling microscope (real depth / apparent depth).
   17: Variation of deviation with the angle of incidence for a prism, and the angle of minimum deviation (pins).
   Uses the bench from px-heat.js (PX.heatKit). */
(function () {
  "use strict";
  const PX = window.PX, K = PX.heatKit;
  const { room, slider, on, rnd } = K;
  const D2R = Math.PI / 180;
  const camSet = (st, VIEWS, first) => { const o = st.orbit; o.minDist = 8; o.maxDist = 160; o.panLimit = 30; Object.assign(o, VIEWS[first]); o.target.copy(VIEWS[first].target); o.apply(); st.panCenter = VIEWS[first].target.clone(); };
  const clearBtn = rows => rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "";

  /* ============================================================
     16 Real and apparent depth with the travelling microscope
     ============================================================ */
  PX.register({ id: "depth16", guide: guide16, build: build16 });
  function build16(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-depth16", null);
    if (!d) { d = { n: 1.5 + rnd(0, .04), x0: 3.2 + rnd(0, .6), short: 2.5 + rnd(-.01, .01), long: 7.5 + rnd(-.01, .01) }; PX.store.set("px-depth16", d); }
    const S = { v: 2, block: false, powder: false, side: "long", stage: 0, cur: {} };
    const t = () => S.side === "long" ? d.long : d.short;
    const target = () => S.stage === 0 ? d.x0 : S.stage === 1 ? d.x0 + t() * (1 - 1 / d.n) : d.x0 + t();
    const paper = new T.Mesh(new T.PlaneGeometry(20, 14), new T.MeshStandardMaterial({ map: R.kit.canvasTex(256, 180, (g, w, h) => { g.fillStyle = "#fbfbf7"; g.fillRect(0, 0, w, h); g.strokeStyle = "#1b2a8a"; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2 - 14, h / 2 - 14); g.lineTo(w / 2 + 14, h / 2 + 14); g.moveTo(w / 2 + 14, h / 2 - 14); g.lineTo(w / 2 - 14, h / 2 + 14); g.stroke(); }) })); paper.rotation.x = -Math.PI / 2; paper.position.set(0, .02, 0); R.scene.add(paper);
    const blk = new T.Mesh(new T.BoxGeometry(5, 1, 7.5), new T.MeshPhysicalMaterial({ color: 0xd8f1f4, transparent: true, opacity: .45, roughness: .03, clearcoat: 1, side: T.DoubleSide })); R.scene.add(blk);
    const pw = new T.Mesh(new T.CircleGeometry(1.2, 20), new T.MeshStandardMaterial({ color: 0xf4e58a, roughness: 1 })); pw.rotation.x = -Math.PI / 2; R.scene.add(pw);
    const ms = new T.Group(); ms.position.set(0, 0, -8); R.scene.add(ms);
    const base = new T.Mesh(new T.BoxGeometry(16, 1.2, 6), R.dark); base.position.y = .6; ms.add(base);
    const col = new T.Mesh(new T.BoxGeometry(1.6, 26, 1.6), R.metal); col.position.set(0, 13, -1); ms.add(col);
    const head = new T.Group(); ms.add(head);
    const arm = new T.Mesh(new T.BoxGeometry(1, 1, 8), R.metal); arm.position.set(0, 0, 4); head.add(arm);
    const tb = new T.Mesh(new T.CylinderGeometry(.9, .9, 9, 20), R.dark); tb.position.set(0, 4.5, 8); head.add(tb);
    st.label("චල අණ්වීක්ෂය", new T.Vector3(6, 26, -8), "tag");
    camSet(st, { all: { theta: .5, phi: 1.15, dist: st.camera.aspect < .9 ? 54 : 42, target: new T.Vector3(0, 9, -2) } }, "all");
    const H = U => U * 1;                                             // 1 cm = 1 scene unit
    const vis = () => { const tt = t(); blk.visible = S.block; blk.scale.set(1, tt, 1); blk.position.set(0, tt / 2, 0); pw.visible = S.powder; pw.position.set(0, tt + .02, 0); head.position.y = 2 + (S.v - d.x0) + 2; st.invalidate(); };
    // the eyepiece: a blurred or sharp view of what is in focus
    function draw(cv) {
      if (!cv) return; const g = cv.getContext("2d"), W = cv.width, Hh = cv.height;
      g.save(); g.clearRect(0, 0, W, Hh); g.beginPath(); g.arc(W / 2, Hh / 2, W / 2, 0, Math.PI * 2); g.clip();
      g.fillStyle = S.block ? "#e9f3f4" : "#f6f6f2"; g.fillRect(0, 0, W, Hh);
      const crossAt = S.block ? d.x0 + t() * (1 - 1 / d.n) : d.x0, blurC = Math.min(22, Math.abs(S.v - crossAt) * 900);
      g.filter = "blur(" + blurC.toFixed(1) + "px)"; g.strokeStyle = "#1b2a8a"; g.lineWidth = 16; g.beginPath(); g.moveTo(W * .3, Hh * .3); g.lineTo(W * .7, Hh * .7); g.moveTo(W * .7, Hh * .3); g.lineTo(W * .3, Hh * .7); g.stroke();
      if (S.powder) { const bz = Math.min(22, Math.abs(S.v - (d.x0 + t())) * 900); g.filter = "blur(" + bz.toFixed(1) + "px)"; g.fillStyle = "#c9a227"; for (let i = 0; i < 70; i++) { const a = i * 2.39996, r = Math.sqrt(i) * 16; g.beginPath(); g.arc(W / 2 + Math.cos(a) * r, Hh / 2 + Math.sin(a) * r, 4 + (i % 3), 0, Math.PI * 2); g.fill(); } }
      g.filter = "none"; g.strokeStyle = "rgba(20,20,20,.7)"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, Hh / 2); g.lineTo(W, Hh / 2); g.moveTo(W / 2, 0); g.lineTo(W / 2, Hh); g.stroke();
      const rg = g.createRadialGradient(W / 2, Hh / 2, W * .3, W / 2, Hh / 2, W / 2); rg.addColorStop(0, "rgba(0,0,0,0)"); rg.addColorStop(1, "rgba(0,0,0,.55)"); g.fillStyle = rg; g.fillRect(0, 0, W, Hh);
      g.restore();
      const rd = ctx.pane.querySelector("#pxVrd"); if (rd) rd.textContent = S.v.toFixed(3) + " cm";
    }
    const NAMES = ["x — සලකුණ (කුට්ටිය නැතිව)", "y — කුට්ටිය හරහා සලකුණේ ප්‍රතිබිම්බය", "z — කුට්ටියේ ඉහළ පෘෂ්ඨයේ කුඩු"];
    let just = 0;
    function results() {
      const rows = ctx.results.all(), ns = rows.map(r => (r.z - r.x) / (r.z - r.y));
      return '<div class="px-tbl"><h4>16.1 වගුව' + clearBtn(rows) + "</h4>" + (rows.length ? '<div class="px-tw"><table><thead><tr><th>x / cm</th><th>y / cm</th><th>z / cm</th><th>සත්‍ය ගැඹුර (z − x)</th><th>දෘශ්‍ය ගැඹුර (z − y)</th><th>n</th></tr></thead><tbody>' + rows.map((r, i) => "<tr" + (r.ts === just ? ' class="new"' : "") + "><td>" + r.x.toFixed(3) + "</td><td>" + r.y.toFixed(3) + "</td><td>" + r.z.toFixed(3) + "</td><td>" + (r.z - r.x).toFixed(3) + "</td><td>" + (r.z - r.y).toFixed(3) + "</td><td>" + ns[i].toFixed(3) + "</td></tr>").join("") + "</tbody></table></div>" +
        '<p class="px-tip"><sub>a</sub>n<sub>g</sub> = (z − x)/(z − y) ⇒ <b class="px-good">n = ' + (ns.reduce((a, b) => a + b, 0) / ns.length).toFixed(3) + "</b></p>" : '<div class="px-empty">x, y හා z පාඨාංක ලබා ගන්න.</div>') + "</div>";
    }
    function render() {
      const h = ui.step(S.stage + 1, 3, NAMES[S.stage],
        S.stage === 0 ? "මයික්‍රොස්කෝපයේ පාදයේ තබා ඇති සුදු කඩදාසිය මත තීන්තෙන් හරස් ලකුණක් (✕) ඇඳ ඇත. 16.1 රූපයේ පරිදි අණ්වීක්ෂය සලකුණට කෙලින්ම ඉහළින් එය දෙසට යොමු කර සලකුණ නාභිගත කරන්න. සිරස් පරිමාණයේ පාඨාංකය (x) ලබා ගන්න."
          : S.stage === 1 ? "දැන් දී ඇති වීදුරු කුට්ටිය තීන්ත සලකුණ මත තබන්න. 16.2 රූපයේ පරිදි අණ්වීක්ෂය පරිමාණය දිගේ ඉහළට ඔසවා සලකුණේ ප්‍රතිබිම්බය නාභිගත කරන්න. සිරස් පරිමාණයේ පාඨාංකය y ලබා ගන්න."
            : "අවසානයේ තීන්ත සලකුණට සිරස්ව ඉහළින් වීදුරු කුට්ටියේ ඉහළ පෘෂ්ඨය මත දී ඇති කුඩු ස්වල්පයක් ඉසින්න. 16.3 රූපයේ පරිදි අණ්වීක්ෂය සිරස් පරිමාණය දිගේ තවදුරටත් ඔසවා පෘෂ්ඨය මත ඉසූ කුඩු නාභිගත කරන්න. සිරස් පරිමාණයේ පාඨාංකය z නිරීක්ෂණය කර සටහන් කරන්න.",
        (S.stage === 0 ? '<div class="px-chips"><span style="align-self:center;font-weight:700">කුට්ටිය තබන ආකාරය:</span><button type="button" class="px-chip" data-side="long" aria-pressed="' + (S.side === "long") + '">දිග පැත්ත සිරස්ව (7.5 cm)</button><button type="button" class="px-chip" data-side="short" aria-pressed="' + (S.side === "short") + '">කෙටි පැත්ත සිරස්ව (2.5 cm)</button></div>' : "") +
        '<div class="px-graph" style="margin:8px 0"><canvas id="pxEye" width="400" height="400" style="width:240px;height:240px;max-width:100%;display:block;margin:0 auto;border-radius:50%"></canvas></div>' +
        '<div class="px-readout"><div><small>සිරස් පරිමාණය</small><b id="pxVrd">' + S.v.toFixed(3) + " cm</b></div></div>" + slider("pxV", "අණ්වීක්ෂය ඔසවන්න / පහත් කරන්න (දළ)", 0, 13, .005, S.v, ["0", "13"]) +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxVm">▼ 0.001 cm</button><button type="button" class="px-btn wide" id="pxVp">▲ 0.001 cm</button></div>' +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">' + ["x", "y", "z"][S.stage] + " සටහන් කරන්න</button></div>");
      ctx.pane.innerHTML = h + results(); just = 0; wire(); vis(); draw(ctx.pane.querySelector("#pxEye"));
    }
    function wire() {
      const pane = ctx.pane, cv = pane.querySelector("#pxEye");
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      pane.querySelectorAll("[data-side]").forEach(b => b.onclick = () => { S.side = b.dataset.side; render(); });
      const vs = pane.querySelector("#pxV"); if (vs) vs.oninput = () => { S.v = +vs.value; vis(); draw(cv); };
      const nudge = dv => { S.v = Math.max(0, Math.min(13, Math.round((S.v + dv) * 1000) / 1000)); if (vs) vs.value = S.v; vis(); draw(cv); };
      on(pane, "#pxVm", () => nudge(-.001)); on(pane, "#pxVp", () => nudge(.001));
      on(pane, "#pxRec", () => {
        if (Math.abs(S.v - target()) > .003) { ctx.hint("ප්‍රතිබිම්බය තවම පැහැදිලි (නාභිගත) නැත. අණ්වීක්ෂය සියුම්ව සකසන්න.", 2600); return; }
        S.cur[["x", "y", "z"][S.stage]] = Math.round(S.v * 1000) / 1000;
        if (S.stage === 0) { S.block = true; S.stage = 1; } else if (S.stage === 1) { S.powder = true; S.stage = 2; } else { just = Date.now(); ctx.results.add(Object.assign({ ts: just, side: S.side }, S.cur)); S.cur = {}; S.block = false; S.powder = false; S.stage = 0; ctx.hint("පාඨාංක කුලකය සටහන් විය. නිරවද්‍යතාව සඳහා නැවත කරන්න.", 2400); }
        render();
      });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     17 Minimum deviation by the pin method
     ============================================================ */
  PX.register({ id: "mindev17", guide: guide17, build: build17 });
  const AN = [30, 40, 45, 50, 55, 60, 70];
  function build17(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-mindev17", null);
    if (!d) { d = { n: 1.5 + rnd(0, .04) }; PX.store.set("px-mindev17", d); }
    const A = 60;
    const emerg = i => { const r1 = Math.asin(Math.sin(i * D2R) / d.n), r2 = A * D2R - r1, s = d.n * Math.sin(r2); return s >= 1 ? null : Math.asin(s) / D2R; };
    const S = { i: 30, theta: 40, placed: false, busy: false };
    const board = new T.Mesh(new T.BoxGeometry(46, 1, 32), new T.MeshStandardMaterial({ color: 0x9b7650, roughness: .8 })); board.position.y = .5; R.scene.add(board);
    const paper = new T.Mesh(new T.PlaneGeometry(40, 28), new T.MeshStandardMaterial({ color: 0xfbfbf7, roughness: .95 })); paper.rotation.x = -Math.PI / 2; paper.position.y = 1.02; R.scene.add(paper);
    const pr = new T.Mesh(new T.CylinderGeometry(4.6, 4.6, 3, 3), new T.MeshPhysicalMaterial({ color: 0xd8f1f4, transparent: true, opacity: .45, roughness: .03, clearcoat: 1 })); pr.position.set(0, 2.5, 0); R.scene.add(pr);
    const pins = [0, 1, 2, 3].map(k => { const g = new T.Group(); const p = new T.Mesh(new T.CylinderGeometry(.06, .06, 4, 6), R.metal); p.position.y = 2; g.add(p); const hd = new T.Mesh(new T.SphereGeometry(.3, 10, 8), new T.MeshStandardMaterial({ color: k < 2 ? 0xd62828 : 0x1c7ed6 })); hd.position.y = 4.1; g.add(hd); g.position.y = 1; R.scene.add(g); return g; });
    const inkM = new T.MeshBasicMaterial({ color: 0x2b2f38 });
    const line = new T.Mesh(new T.PlaneGeometry(1, .1), inkM); line.rotation.x = -Math.PI / 2; line.position.y = 1.05; R.scene.add(line);
    st.label("ප්‍රිස්මය (A = 60°)", new T.Vector3(0, 6, -4), "tag");
    camSet(st, { all: { theta: 0, phi: .62, dist: st.camera.aspect < .9 ? 64 : 50, target: new T.Vector3(0, 2, 0) } }, "all");
    // geometry in the board plane: the prism's first face is along the x axis... keep it simple: incident ray from the left
    const vis = () => {
      const e = S.theta, i = S.i;
      // face PQ normal makes 30° with the board's x axis; incident pins along a line making i with that normal
      const n1 = (-150) * D2R, inDir = n1 + Math.PI - i * D2R;        // direction from the prism towards P1, P2
      const P0 = new T.Vector3(-2.3, 0, 1.3);
      [6, 12].forEach((r, k) => pins[k].position.set(P0.x + Math.cos(inDir) * r, 1, P0.z - Math.sin(inDir) * r));
      const n2 = (-30) * D2R, outDir = n2 + e * D2R, Q0 = new T.Vector3(2.3, 0, 1.3);
      pins[2].visible = pins[3].visible = S.placed;
      [6, 12].forEach((r, k) => pins[2 + k].position.set(Q0.x + Math.cos(outDir) * r, 1, Q0.z - Math.sin(outDir) * r));
      pr.rotation.y = Math.PI / 6; st.invalidate();
    };
    // the view through face QR: images of P1, P2 against pins P3, P4
    function sight(cv) {
      if (!cv) return; const g = cv.getContext("2d"), W = cv.width, H = cv.height, e = emerg(S.i);
      g.fillStyle = "#eef2f5"; g.fillRect(0, 0, W, H); g.fillStyle = "#d9e8ee"; g.fillRect(W * .15, 0, W * .7, H * .62);
      const off = e == null ? 999 : (S.theta - e);
      const pin = (x, top, col, w) => { g.fillStyle = col; g.fillRect(x - w / 2, top, w, H - top - 20); };
      pin(W / 2 + off * 26, 40, "rgba(214,40,40,.75)", 7); pin(W / 2 + off * 40, 60, "rgba(214,40,40,.55)", 6);   // the far image moves more (parallax)
      if (S.placed) { pin(W / 2, 120, "#1c7ed6", 9); pin(W / 2, 150, "#0b4fa3", 11); }
      g.fillStyle = "#333"; g.font = "bold 18px sans-serif"; g.fillText("P₁′, P₂′ (ප්‍රතිබිම්බ)", 12, 26); if (S.placed) g.fillText("P₃, P₄", W - 80, H - 30);
    }
    let just = 0;
    function results() {
      const rows = ctx.results.all().slice().sort((a, b) => a.i - b.i);
      let Dmin = null, iMin = null;
      if (rows.length >= 3) { const lo = rows.reduce((a, b) => b.d < a.d ? b : a); Dmin = lo.d; iMin = lo.i; }
      return '<div class="px-tbl"><h4>17.1 වගුව' + clearBtn(rows) + "</h4>" + (rows.length ? '<div class="px-tw"><table><thead><tr><th>i / °</th>' + rows.map(r => "<th>" + r.i + "</th>").join("") + "</tr></thead><tbody><tr><td>d / °</td>" + rows.map(r => "<td" + (r.ts === just ? ' class="new"' : "") + ">" + r.d.toFixed(1) + "</td>").join("") + "</tr></tbody></table></div>" : '<div class="px-empty">i = 30°, 40°, 45°, 50°, 55°, 60°, 70° සඳහා අපගමන කෝණය d මනින්න.</div>') + "</div>" +
        (rows.length >= 2 ? '<div class="px-graph"><h4>d එදිරියෙන් i</h4><canvas id="pxPlot" width="640" height="440"></canvas>' + (Dmin != null ? "<p>වක්‍රයේ අවම ලක්ෂ්‍යය: i ≈ " + iMin + "° ⇒ <b class=\"px-good\">අවම අපගමන කෝණය D ≈ " + Dmin.toFixed(1) + "°</b> (අවම ලක්ෂ්‍යය වටා තවත් පාඨාංක ගැනීමෙන් වඩාත් නිවැරදි වේ)</p>" : "") + "</div>" : "");
    }
    function render() {
      const e = emerg(S.i);
      const h = ui.step(1, 1, "i = " + S.i + "° සඳහා අපගමනය",
        "AB රේඛාව මත PQ පාදයේ මධ්‍ය ලක්ෂ්‍යය අභිලම්බය ඇඳි ලක්ෂ්‍යයට සමපාත වන සේ ප්‍රිස්මය තබා ඇත. පතන රේඛාව මත P₁ හා P₂ අල්පෙනෙති සැලකිය යුතු පරතරයකින් සිරස්ව සවි කරන්න. QR පාදය හරහා අල්පෙනෙති දෙකේ ප්‍රතිබිම්බ නිරීක්ෂණය කර, එම ප්‍රතිබිම්බවලට (P₁′, P₂′) එක් පෙළට වන සේ තවත් අල්පෙනෙති දෙකක් (P₃, P₄) සැලකිය යුතු පරතරයකින් සවි කරන්න. ප්‍රිස්මයේ දාර කඩදාසිය මත සලකුණු කර ප්‍රිස්මය ඉවත් කරන්න; P₃ හා P₄ ලක්ෂ්‍ය යා කර නිර්ගත කිරණය ලබා ගන්න. පතන කිරණය ඉදිරියට හා නිර්ගත කිරණය පසුපසට දික් කර ඒවා අතර අපගමන කෝණය d මනින්න.",
        '<div class="px-chips">' + AN.concat([35, 48, 52]).sort((a, b) => a - b).map(a => '<button type="button" class="px-chip" data-i="' + a + '" aria-pressed="' + (a === S.i) + '"' + (S.busy ? " disabled" : "") + ">i = " + a + "°" + (ctx.results.all().some(r => r.i === a) ? " ✓" : "") + "</button>").join("") + "</div>" +
        (e == null ? '<p class="px-tip">මෙම පතන කෝණයේ දී QR පාදයේ පූර්ණ අභ්‍යන්තර පරාවර්තනය සිදු වේ.</p>' : "") +
        '<canvas id="pxSight" class="px-scale" width="640" height="300"></canvas>' +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxPlace"' + (S.placed ? " disabled" : "") + ">P₃, P₄ සවි කිරීම ආරම්භ කරන්න</button></div>" +
        (S.placed ? slider("pxTh", "P₃, P₄ රේඛාවේ දිශාව (°)", 20, 90, .1, S.theta, ["20°", "90°"]) + '<div class="px-row"><button type="button" class="px-btn wide" id="pxTm">◀ 0.1°</button><button type="button" class="px-btn wide" id="pxTp">0.1° ▶</button></div>' +
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">ප්‍රිස්මය ඉවත් කර d මනින්න</button></div>' : ""));
      ctx.pane.innerHTML = h + results(); just = 0; wire(); vis(); sight(ctx.pane.querySelector("#pxSight"));
      const rows = ctx.results.all();
      ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: rows.map(r => [r.i, r.d]), color: "#7048e8", curve: rows.length >= 2 ? rows.slice().sort((a, b) => a.i - b.i).map(r => [r.i, r.d]) : null }], xLabel: "i / °", yLabel: "d / °", xRange: [25, 75], yRange: [30, 60] });
    }
    function wire() {
      const pane = ctx.pane, cv = pane.querySelector("#pxSight");
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      pane.querySelectorAll("[data-i]").forEach(b => b.onclick = () => { S.i = +b.dataset.i; S.placed = false; S.theta = 40; render(); });
      on(pane, "#pxPlace", () => { if (emerg(S.i) == null) { ctx.hint("නිර්ගත කිරණයක් නැත; වෙනත් පතන කෝණයක් තෝරන්න.", 2400); return; } S.placed = true; render(); });
      const ts = pane.querySelector("#pxTh"); if (ts) ts.oninput = () => { S.theta = +ts.value; vis(); sight(cv); };
      const nudge = dv => { S.theta = Math.max(20, Math.min(90, Math.round((S.theta + dv) * 10) / 10)); if (ts) ts.value = S.theta; vis(); sight(cv); };
      on(pane, "#pxTm", () => nudge(-.1)); on(pane, "#pxTp", () => nudge(.1));
      on(pane, "#pxRec", () => {
        const e = emerg(S.i);
        if (Math.abs(S.theta - e) > .3) { ctx.hint("P₃, P₄ තවම P₁′, P₂′ ප්‍රතිබිම්බ සමඟ එක් පෙළට නැත. ඇස චලනය කළ විට ඒවා එකට චලනය වන තෙක් සකසන්න.", 3200); return; }
        if (ctx.results.all().some(r => r.i === S.i)) { ctx.hint("මෙම i සඳහා d දැනටමත් ඇත", 2200); return; }
        const dv = Math.round((S.i + S.theta - A) * 2) / 2;
        just = Date.now(); ctx.results.add({ i: S.i, d: dv, ts: just }); S.placed = false; render();
      });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     Guides (NIE A/L Physics Practical Handbook, Experiments 16 and 17), in Sinhala
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) භෞතික විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  function guide16() {
    return SRC + "16</div><h3>චල අණ්වීක්ෂය හා වීදුරු කුට්ටියක් භාවිතයෙන් වීදුරුවල වර්තන අංකය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>චල අණ්වීක්ෂයක්, සෘජුකෝණාස්‍රාකාර වීදුරු කුට්ටියක්, සුදු කඩදාසියක් සහ ලයිකොපෝඩියම් හෝ වෙනත් සුදුසු කුඩු ස්වල්පයක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>වීදුරු කුට්ටියේ ඉහළ පෘෂ්ඨයේ සිට කඩදාසිය මත ඇති “✕” සලකුණ දක්වා දුර සත්‍ය ගැඹුර වේ. සලකුණ වීදුරු කුට්ටිය හරහා ඉහළ සිට අභිලම්බව නිරීක්ෂණය කරන විට ප්‍රතිබිම්බයට ඇති දුර දෘශ්‍ය ගැඹුර වේ. වාතයට සාපේක්ෂව වීදුරුවේ වර්තන අංකය <sub>a</sub>n<sub>g</sub> නම්,</p>" +
      '<div class="eq"><sub>a</sub>n<sub>g</sub> = සත්‍ය ගැඹුර / දෘශ්‍ය ගැඹුර</div><p>චල අණ්වීක්ෂය සලකුණට නාභිගත කළ විට සිරස් පරිමාණයේ පාඨාංකය x ද, සලකුණේ ප්‍රතිබිම්බයට නාභිගත කළ විට පාඨාංකය y ද, කුට්ටියේ ඉහළ පෘෂ්ඨයට නාභිගත කළ විට පාඨාංකය z ද නම්, සත්‍ය ගැඹුර = z − x, දෘශ්‍ය ගැඹුර = z − y ⇒ <sub>a</sub>n<sub>g</sub> = (z − x)/(z − y).</p>' +
      "<h4>ක්‍රමය</h4><p>චල අණ්වීක්ෂයේ පාදයේ තබා ඇති සුදු කඩදාසිය මත තීන්තෙන් හරස් ලකුණක් (✕) අඳින්න. 16.1 රූපයේ පරිදි අණ්වීක්ෂය සලකුණට කෙලින්ම ඉහළින් සලකුණ දෙසට යොමු කර සලකුණ නාභිගත කරන්න. සිරස් පරිමාණයේ පාඨාංකය (x) ලබා ගන්න. දැන් දී ඇති වීදුරු කුට්ටිය තීන්ත සලකුණ මත තබන්න. 16.2 රූපයේ පරිදි අණ්වීක්ෂය පරිමාණය දිගේ ඉහළට ඔසවා තීන්ත සලකුණේ ප්‍රතිබිම්බය නාභිගත කරන්න. සිරස් පරිමාණයේ පාඨාංකය y ලබා ගන්න. අවසානයේ තීන්ත සලකුණට සිරස්ව ඉහළින් වීදුරු කුට්ටියේ ඉහළ පෘෂ්ඨය මත දී ඇති කුඩු ඉසින්න. 16.3 රූපයේ පරිදි අණ්වීක්ෂය සිරස් පරිමාණය දිගේ තවදුරටත් ඔසවා වීදුරු පෘෂ්ඨය මත ඉසූ කුඩු නාභිගත කරන්න. සිරස් පරිමාණයේ පාඨාංකය z නිරීක්ෂණය කර සටහන් කරන්න. සියලු පාඨාංක 16.1 වගුවේ සටහන් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>x (cm)</th><th>y (cm)</th><th>z (cm)</th><th>සත්‍ය ගැඹුර (z − x) (cm)</th><th>දෘශ්‍ය ගැඹුර (z − y) (cm)</th></tr><tr><td></td><td></td><td></td><td></td><td></td></tr></table><p>සිද්ධාන්තයේ පැහැදිලි කළ පරිදි වීදුරුවේ වර්තන අංකය ගණනය කරන්න.</p>" +
      "<h4>නිගමනය</h4><p>ඔබේ ගණනයට අනුව වීදුරුවේ වර්තන අංකය නිගමනය කරන්න.</p><h4>සාකච්ඡාව</h4><p>පරීක්ෂණයේ නිරවද්‍යතාව වැඩි කිරීමට ගත යුතු ක්‍රියාමාර්ග සාකච්ඡා කරන්න.</p>" +
      "<h4>සටහන</h4><p>සත්‍ය ගැඹුර වැඩි කිරීමට වීදුරු කුට්ටියේ දිග පැත්ත සිරස්ව තැබීමෙන් පරීක්ෂණයෙන් වඩාත් නිවැරදි අගයක් ලබා ගත හැකි ය. වීදුරු පෘෂ්ඨය මත ඇති කුඩු ස්තරය ඉතා තුනී විය යුතු ය; එසේ නොවුවහොත් ස්තරයේ ඝනකම නිසා z හි පාඨාංකය වැරදි වේ. ද්‍රවයක වර්තන අංකය සෙවීමට ද මෙම පරීක්ෂණය වෙනස් කළ හැකි ය.</p>";
  }
  function guide17() {
    return SRC + "17</div><h3>ප්‍රිස්මයක් තුළින් සිදු වන කිරණයක අපගමනය පරීක්ෂා කර, එමඟින් ප්‍රිස්මයේ අවම අපගමන කෝණය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>සමපාද වීදුරු ප්‍රිස්මයක්, ඇඳීමේ පුවරුවක්, ඇඳීමේ කටු, සුදු කඩදාසියක්, දෘෂ්‍ය අල්පෙනෙති හතරක්, කෝදුවක් සහ කෝණමානයක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>පතන කෝණය i කුඩා අගයක සිට ක්‍රමයෙන් වැඩි කරන විට අපගමන කෝණය පළමුව අඩු වී, අවමයකට පැමිණ, ඉන් පසු වැඩි වේ. අවම අවස්ථාවට අනුරූප අපගමන කෝණය අවම අපගමන කෝණය (D) වේ.</p>" +
      "<h4>ක්‍රමය</h4><p>ඇඳීමේ කටු භාවිතයෙන් සුදු කඩදාසිය ඇඳීමේ පුවරුවට සවි කරන්න. කඩදාසියේ දිග දිගේ මැදට ආසන්නව AB සරල රේඛාවක් අඳින්න. රේඛාව මත සුදුසු පරතරවලින් ලක්ෂ්‍ය හතක් සලකුණු කර එක් එක් ලක්ෂ්‍යයේ දී AB ට අභිලම්බ අඳින්න. ඊළඟට එක් එක් අභිලම්බයට පිළිවෙළින් 30°, 40°, 45°, 50°, 55°, 60°, 70° කෝණවලින් ආනත රේඛා අඳින්න. PQ පාදයේ මධ්‍ය ලක්ෂ්‍යය පළමු අභිලම්බය ඇඳි ලක්ෂ්‍යයට සමපාත වන සේ, දී ඇති ප්‍රිස්මයේ එක් පාදයක් (PQ) AB රේඛාව මත තබන්න (17.1 රූපය). දැන් පතන රේඛාව මත P₁ හා P₂ අල්පෙනෙති දෙක එකිනෙකට සැලකිය යුතු පරතරයකින් සිරස්ව සවි කරන්න. අනෙක් QR පාදය හරහා අල්පෙනෙති දෙකේ ප්‍රතිබිම්බ නිරීක්ෂණය කර, එම ප්‍රතිබිම්බවලට (P₁′, P₂′) එක් පෙළට වන සේ තවත් අල්පෙනෙති දෙකක් (P₃, P₄) සැලකිය යුතු පරතරයකින් සවි කරන්න. ප්‍රිස්මයේ දාර කඩදාසිය මත සලකුණු කළ පසු එය කඩදාසියෙන් ඉවත් කරන්න. P₃ හා P₄ අල්පෙනෙති සවි කළ ලක්ෂ්‍ය යා කරන රේඛාවෙන් නිර්ගත කිරණය ලබා ගන්න. පතන කිරණය ඉදිරියට ද නිර්ගත කිරණය පසුපසට ද දික් කර, රේඛා දෙක අතර අපගමන කෝණය (d) මනින්න. අනෙක් පතන කෝණ සඳහා ද එලෙසම පරීක්ෂණය නැවත කර අදාළ අපගමන කෝණ මැන 17.1 වගුවේ සටහන් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>පතන කෝණය (i)</th><td>30°</td><td>40°</td><td>45°</td><td>50°</td><td>55°</td><td>60°</td><td>70°</td></tr><tr><th>අපගමන කෝණය (d)</th><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr></table><p>i ට එදිරිව d ප්‍රස්තාරගත කර ප්‍රස්තාරයෙන් අවම අපගමන කෝණයේ අගය ලබා ගන්න.</p>" +
      "<h4>නිගමනය</h4><p>පරීක්ෂණයේ ප්‍රතිඵලවලට අනුව අවම අපගමන කෝණයේ අගය නිගමනය කරන්න.</p>" +
      "<h4>සටහන</h4><p>අවම අපගමනයට අනුරූප පතන කෝණයේ (i<sub>m</sub>) දෙපැත්තේ තවත් පතන කෝණ කිහිපයක් සඳහා අපගමන කෝණ නිර්ණය කරන්න. (i<sub>m</sub> ± 5°) පරාසය සඳහා අපගමන කෝණ ලබා ගෙන ප්‍රස්තාරයේ සලකුණු කිරීමෙන් i<sub>m</sub> අවට වඩාත් සුමට වක්‍රයක් ලබා ගත හැකි අතර එමඟින් අවම අපගමන කෝණය වඩාත් නිවැරදිව නිර්ණය කළ හැකි ය. අල්පෙනෙති එකිනෙකට ඈතින් සවි කිරීමෙන් නිර්ගත කිරණයේ දිශාව වඩාත් නිවැරදිව ලබා ගත හැකි ය. අපගමන කෝණය d වඩාත් නිවැරදිව සෙවීමට ගත යුතු ක්‍රියාමාර්ග සාකච්ඡා කරන්න.</p>";
  }
})();
