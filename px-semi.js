/* Lumen Practicals · Physics · Experiments 35–37 (NIE A/L Physics Practical Handbook)
   35: I–V curve of a forward-biased silicon diode (1N4001) and its knee voltage.
   36: Transfer characteristic IC against IB of a transistor in common emitter (2SD400), current gain β.
   37: Truth tables of the fundamental logic gates (TTL ICs) and identifying each gate.
   Uses PX.heatKit (bench) and PX.elecKit (meters, wires) from px-heat.js and px-pot.js. */
(function () {
  "use strict";
  const PX = window.PX, K = PX.heatKit, E = PX.elecKit;
  const { room, slider, on, rnd } = K;

  /* ---------- a breadboard and small components ---------- */
  function breadboard(R, x, z, w, d) {
    const T = R.T;
    const tex = R.kit.canvasTex(512, 256, (g, W, H) => {
      g.fillStyle = "#f4f4ef"; g.fillRect(0, 0, W, H);
      g.fillStyle = "#c81e1e"; g.fillRect(0, 10, W, 3); g.fillStyle = "#1c4fd6"; g.fillRect(0, 26, W, 3); g.fillRect(0, H - 13, W, 3); g.fillStyle = "#c81e1e"; g.fillRect(0, H - 29, W, 3);
      g.fillStyle = "#b9bcc2"; g.fillRect(0, H / 2 - 4, W, 8);
      g.fillStyle = "#3a3d44";
      for (let i = 0; i < 60; i++) for (let j = 0; j < 14; j++) { const yy = j < 2 ? 15 + j * 8 : j < 7 ? 48 + (j - 2) * 14 : j < 12 ? H / 2 + 12 + (j - 7) * 14 : H - 24 + (j - 12) * 8; g.fillRect(8 + i * 8.4, yy, 3, 3); }
    });
    const b = new T.Mesh(new T.BoxGeometry(w, 1, d), new T.MeshStandardMaterial({ map: tex, roughness: .7 })); b.position.set(x, .5, z); R.scene.add(b);
    return b;
  }
  function knob(R, x, z, name) {
    const T = R.T, g = new T.Group(); g.position.set(x, 1, z); R.scene.add(g);
    const body = new T.Mesh(new T.BoxGeometry(3.4, 1.6, 3.4), new T.MeshStandardMaterial({ color: 0x2457a6, roughness: .5 })); body.position.y = .8; g.add(body);
    const k = new T.Mesh(new T.CylinderGeometry(1.2, 1.3, 1.6, 20), new T.MeshStandardMaterial({ color: 0x1b1d22, roughness: .5 })); k.position.y = 2.4; g.add(k);
    const mark = new T.Mesh(new T.BoxGeometry(.25, .1, 1), new T.MeshStandardMaterial({ color: 0xffffff })); mark.position.set(0, 3.25, -.5); k.add(mark); mark.position.set(0, .82, -.6);
    if (name) R.st.label(name, new T.Vector3(x, 6, z), "tag");
    return { g, set(p) { k.rotation.y = -(p * 270 - 135) * Math.PI / 180; R.st.invalidate(); } };
  }
  function resistor(R, x, z, bands) {
    const T = R.T, g = new T.Group(); g.position.set(x, 1.6, z); R.scene.add(g);
    const b = new T.Mesh(new T.CylinderGeometry(.45, .45, 2.4, 14), new T.MeshStandardMaterial({ color: 0xd9b382, roughness: .6 })); b.rotation.z = Math.PI / 2; g.add(b);
    (bands || [0x8b4513, 0x111111, 0x8b4513]).forEach((c, i) => { const r = new T.Mesh(new T.CylinderGeometry(.47, .47, .22, 14), new T.MeshStandardMaterial({ color: c })); r.rotation.z = Math.PI / 2; r.position.x = -.7 + i * .5; g.add(r); });
    const lead = new T.Mesh(new T.CylinderGeometry(.05, .05, 4.2, 6), new T.MeshStandardMaterial({ color: 0xc0c6cc, metalness: .9 })); lead.rotation.z = Math.PI / 2; g.add(lead);
    return g;
  }
  /** A labelled digital/analog multimeter on the bench. */
  function multimeter(R, x, z, face, name, ry) {
    const m = E.meter(R, 9, 7, face); m.g.position.set(x, 5, z); m.g.rotation.y = ry || 0;
    const T = R.T, st = new T.Mesh(new T.BoxGeometry(9, 1, 4), new T.MeshStandardMaterial({ color: 0x2b3038 })); st.position.set(x, .5, z - 1.4); st.rotation.y = ry || 0; R.scene.add(st);
    if (name) R.st.label(name, new T.Vector3(x, 10.4, z), "tag");
    return m;
  }
  const fine = (idm, idp, lbl) => '<div class="px-row"><button type="button" class="px-btn wide" id="' + idm + '" aria-label="' + lbl + ' අඩු කරන්න">◀ සියුම්ව</button><button type="button" class="px-btn wide" id="' + idp + '" aria-label="' + lbl + ' වැඩි කරන්න">සියුම්ව ▶</button></div>';

  /* ============================================================
     35 I–V curve of a forward-biased diode
     ============================================================ */
  PX.register({ id: "diode35", guide: guide35, build: build35 });
  const VF_STEPS = [0, .1, .2, .3, .4, .5, .55, .6, .65, .675, .7, .725];

  function build35(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-diode35", null);
    if (!d) { d = { Is: 2.2e-9 * (1 + rnd(-.15, .15)), n: 1.8 + rnd(0, .08) }; PX.store.set("px-diode35", d); }
    const nVt = d.n * .02585, RS = 100, VS = 2.0;
    const S = { p: 0, on: false };
    // forward voltage across the diode for a source voltage Vs (bisection on Vs = VF + I·R)
    const solve = Vs => { let lo = 0, hi = Math.min(Vs, 1); for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (m + d.Is * (Math.exp(m / nVt) - 1) * RS > Vs) hi = m; else lo = m; } return (lo + hi) / 2; };
    const vf = () => S.on ? solve(VS * S.p) : 0;
    const iF = () => { const v = vf(); return S.on ? d.Is * (Math.exp(v / nVt) - 1) * 1000 : 0; };       // mA
    breadboard(R, 0, 2, 44, 18);
    const pot = knob(R, -14, 4, "VR (5 kΩ)");
    resistor(R, -2, 4, [0x8b4513, 0x111111, 0x8b4513, 0xc9a24a]); st.label("100 Ω", new T.Vector3(-2, 4.4, 4), "tag");
    const dio = new T.Group(); dio.position.set(8, 1.6, 4); R.scene.add(dio);
    const db = new T.Mesh(new T.CylinderGeometry(.55, .55, 2.2, 16), new T.MeshStandardMaterial({ color: 0x1a1a1a, roughness: .4 })); db.rotation.z = Math.PI / 2; dio.add(db);
    const band = new T.Mesh(new T.CylinderGeometry(.57, .57, .32, 16), new T.MeshStandardMaterial({ color: 0xd7dadf, metalness: .6 })); band.rotation.z = Math.PI / 2; band.position.x = .8; dio.add(band);
    const dl = new T.Mesh(new T.CylinderGeometry(.05, .05, 4.4, 6), new T.MeshStandardMaterial({ color: 0xc0c6cc, metalness: .9 })); dl.rotation.z = Math.PI / 2; dio.add(dl);
    st.label("1N4001 ඩයෝඩය", new T.Vector3(8, 5, 4), "tag");
    const psu = new T.Mesh(new T.BoxGeometry(10, 6, 7), new T.MeshStandardMaterial({ color: 0xdfe3e8, roughness: .5 })); psu.position.set(-30, 3, -2); R.scene.add(psu);
    st.label("2 V d.c. සැපයුම", new T.Vector3(-30, 8.5, -2), "tag");
    const vm = multimeter(R, 4, -12, E.needleFace("V", 1, .2), "වෝල්ට්මීටරය (0 – 1 V)", .1);
    const am = multimeter(R, 20, -10, E.digiFace("mA", 2), "මිලිඇමීටරය", -.25);
    E.wire(R, [[-25, 5, -2], [-20, 6, 2], [-15.5, 2, 4]], 0xd62828); E.wire(R, [[-12.5, 2, 4], [-8, 3, 6], [-4.1, 1.6, 4]], 0xd62828);
    E.wire(R, [[0, 1.6, 4], [3, 3, 6], [5.8, 1.6, 4]], 0xd62828); E.wire(R, [[10.2, 1.6, 4], [16, 5, 0], [20, 2, -8]], 0x222222);
    E.wire(R, [[5.8, 1.6, 3], [4, 4, -4], [3, 2, -10]], 0xd62828); E.wire(R, [[10.2, 1.6, 3], [8, 4, -5], [6, 2, -10]], 0x222222);
    E.wire(R, [[20, 2, -12], [0, 6, -18], [-28, 4, -6]], 0x222222);
    const VIEWS = { all: { theta: .15, phi: 1.0, dist: st.camera.aspect < .9 ? 84 : 66, target: new T.Vector3(-2, 4, -2) }, meters: { theta: 0, phi: 1.25, dist: 34, target: new T.Vector3(12, 5, -11) } };
    E.camera(st, T, VIEWS, "all");
    ctx.views([["all", "සියල්ල"], ["meters", "මීටර"]], "all", k => st.fly(VIEWS[k]));
    const readV = () => Math.round(vf() * 200) / 200, readI = () => Math.round(iF() * 100) / 100;
    const readout = () => '<div><small>වෝල්ට්මීටරය V<sub>F</sub></small><b>' + readV().toFixed(3) + ' V</b></div><div><small>මිලිඇමීටරය I<sub>F</sub></small><b>' + readI().toFixed(2) + " mA</b></div><div><small>සැපයුම</small><b>" + (S.on ? "ක්‍රියාත්මකයි" : "විසන්ධියි") + "</b></div>";
    let shownV = 0;
    st.tick(dt => { shownV += (vf() - shownV) * Math.min(1, dt / 140); vm.draw(shownV); am.draw(readI()); pot.set(S.p); return true; });
    let justAdded = 0;
    const knee = rows => { const lin = rows.filter(r => r.i >= 3).map(r => [r.v, r.i]); if (lin.length < 2) return null; const f = ui.linfit(lin); return { f, x0: -f.c / f.m }; };
    function results() {
      const rows = ctx.results.all().slice().sort((a, b) => a.v - b.v), kn = knee(rows);
      return '<div class="px-tbl"><h4>35.1 වගුව' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" +
        (rows.length ? '<div class="px-tw"><table><thead><tr><th>V<sub>F</sub> / V</th>' + rows.map(r => "<th>" + r.v + "</th>").join("") + "</tr></thead><tbody><tr><td>I<sub>F</sub> / mA</td>" + rows.map(r => "<td" + (justAdded === r.ts ? ' class="new"' : "") + ">" + r.i.toFixed(2) + "</td>").join("") + "</tr></tbody></table></div>" : '<div class="px-empty">V<sub>F</sub> = 0 සිට 0.1 V බැගින් (0.5 V න් පසු 0.05 V හා 0.025 V බැගින්) වැඩි කරමින් I<sub>F</sub> සටහන් කරන්න.</div>') + "</div>" +
        (rows.length >= 2 ? '<div class="px-graph"><h4>I<sub>F</sub> එදිරියෙන් V<sub>F</sub></h4><canvas id="pxPlot" width="640" height="440"></canvas>' + (kn ? "<p>වක්‍රයේ ඍජු කොටස පසුපසට දීර්ඝ කළ විට V<sub>F</sub> අක්ෂය හමු වන්නේ <b class=\"px-good\">දණහිස් වෝල්ටීයතාව ≈ " + kn.x0.toFixed(2) + " V</b> හි දී ය (සිලිකන් ඩයෝඩයකට ≈ 0.6 – 0.7 V).</p>" : "<p>දණහිස් වෝල්ටීයතාව සෙවීමට 0.65 V ට ඉහළ පාඨාංක ගන්න.</p>") + "</div>" : "");
    }
    function render() {
      const h = ui.step(1, 1, "V<sub>F</sub> හා I<sub>F</sub> පාඨාංක ගැනීම",
        "සැපයුම සම්බන්ධ කර, A අග්‍රයේ විභවය ශුන්‍ය වන තෙක් VR වාමාවර්තව කරකවන්න. ඉන් පසු වෝල්ට්මීටර පාඨාංකය 0.1 V සිට වරකට 0.1 V බැගින් වැඩි කරමින් (35.1 වගුවේ පරිදි) අනුරූප ඇමීටර පාඨාංක සටහන් කරන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" +
        '<div class="px-row"><button type="button" class="px-btn ' + (S.on ? "warn" : "") + ' wide" id="pxOn">' + (S.on ? "සැපයුම විසන්ධි කරන්න" : "සැපයුම සම්බන්ධ කරන්න") + "</button></div>" +
        slider("pxP", "VR කරකවන්න", 0, 1, .001, S.p, ["වාමාවර්ත", "දක්ෂිණාවර්ත"]) + fine("pxPm", "pxPp", "VR") +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">V<sub>F</sub> හා I<sub>F</sub> සටහන් කරන්න (' + ctx.results.all().length + "/" + VF_STEPS.length + ")</button></div>" +
        '<p class="px-tip">වගුවේ අගයන්: ' + VF_STEPS.map(v => v + " V").join(", ") + ". V<sub>F</sub> ඉහළ යන විට ධාරාව ඉතා ඉක්මනින් වැඩි වන නිසා VR සියුම්ව කරකවන්න.</p>");
      ctx.pane.innerHTML = h + results(); justAdded = 0; wire();
      const rows = ctx.results.all().slice().sort((a, b) => a.v - b.v), kn = knee(rows);
      const series = [{ pts: rows.map(r => [r.v, r.i]), color: "#1c7ed6", curve: rows.length >= 2 ? rows.map(r => [r.v, r.i]) : null }];
      if (kn) series.push({ pts: [], color: "#e8590c", curve: [[kn.x0, 0], [.76, kn.f.m * .76 + kn.f.c]] });
      ui.plot(ctx.pane.querySelector("#pxPlot"), { series, xLabel: "V_F / V", yLabel: "I_F / mA", xRange: [0, .8], yRange: [0, Math.max(5, ...rows.map(r => r.i)) * 1.1] });
    }
    const rd = () => { const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); st.invalidate(); };
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      on(pane, "#pxOn", () => { S.on = !S.on; if (S.on && S.p > .05) ctx.hint("ආරම්භයේ දී VR සම්පූර්ණයෙන් වාමාවර්තව කරකවා තිබිය යුතු ය", 2600); render(); });
      const ps = pane.querySelector("#pxP"); if (ps) ps.oninput = () => { S.p = +ps.value; rd(); };
      const nudge = dp => { S.p = Math.max(0, Math.min(1, Math.round((S.p + dp) * 1000) / 1000)); if (ps) ps.value = S.p; rd(); };
      on(pane, "#pxPm", () => nudge(-.002)); on(pane, "#pxPp", () => nudge(.002));
      on(pane, "#pxRec", () => {
        if (!S.on) { ctx.hint("පළමුව සැපයුම සම්බන්ධ කරන්න", 2200); return; }
        const v = vf(), tgt = VF_STEPS.find(s => Math.abs(s - v) <= .006);
        if (tgt == null) { ctx.hint("වෝල්ට්මීටර පාඨාංකය වගුවේ අගයකට (උදා. " + (VF_STEPS.find(s => s > v) || .725) + " V) සකසන්න", 2800); return; }
        const rows = ctx.results.all();
        if (rows.some(r => r.v === tgt)) { ctx.hint("V<sub>F</sub> = " + tgt + " V පාඨාංකය දැනටමත් ඇත".replace(/<\/?sub>/g, ""), 2400); return; }
        const ts = Date.now(); ctx.results.add({ v: tgt, i: readI(), ts }); justAdded = ts; render();
      });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     36 Transfer characteristic of a transistor (common emitter)
     ============================================================ */
  PX.register({ id: "tr36", guide: guide36, build: build36 });
  const IB_STEPS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 70, 80, 90, 100];

  function build36(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-tr36", null);
    if (!d) { d = { beta: 150 + rnd(0, 60), va: 70 + rnd(0, 30) }; PX.store.set("px-tr36", d); }
    const S = { p1: 0, p2: 0, on: false };
    const iB = () => S.on ? Math.max(0, (1.8 * S.p1 - .6) / 10e3) * 1e6 : 0;                 // µA
    const beta = ib => d.beta * (1 - .35 * Math.exp(-ib / 12));
    const solve = () => {
      const ib = iB(), vcc = S.on ? 12 * S.p2 : 0;
      let ic = beta(ib) * ib * 1e-3;                                                         // mA at VCE ≈ 0
      let vce = vcc - ic * .1;
      for (let i = 0; i < 6; i++) { ic = beta(ib) * ib * 1e-3 * (1 + Math.max(0, vce) / d.va); vce = vcc - ic * .1; }
      if (vce < .2) { vce = Math.min(vcc, .2); ic = Math.max(0, (vcc - vce) / .1); }
      return { ib, ic, vce };
    };
    breadboard(R, 0, 2, 48, 18);
    const k1 = knob(R, -16, 4, "VR₁"), k2 = knob(R, 14, 8, "VR₂");
    resistor(R, -7, 4, [0x8b4513, 0x111111, 0xf28c28]); st.label("10 kΩ", new T.Vector3(-7, 4.4, 4), "tag");
    resistor(R, 8, 0, [0x8b4513, 0x111111, 0x8b4513]); st.label("100 Ω", new T.Vector3(8, 4.4, 0), "tag");
    const tr = new T.Group(); tr.position.set(1, 1, 4); R.scene.add(tr);
    const tb = new T.Mesh(new T.BoxGeometry(2.4, 3, 1.2), new T.MeshStandardMaterial({ color: 0x1a1a1a, roughness: .4 })); tb.position.y = 2.5; tr.add(tb);
    [-0.8, 0, .8].forEach(x => { const l = new T.Mesh(new T.CylinderGeometry(.06, .06, 1.6, 6), new T.MeshStandardMaterial({ color: 0xc0c6cc, metalness: .9 })); l.position.set(x, .8, 0); tr.add(l); });
    st.label("2SD400 ට්‍රාන්සිස්ටරය", new T.Vector3(1, 6.6, 4), "tag");
    const psu = new T.Mesh(new T.BoxGeometry(10, 6, 7), new T.MeshStandardMaterial({ color: 0xdfe3e8, roughness: .5 })); psu.position.set(-32, 3, -2); R.scene.add(psu);
    st.label("12 V d.c. සැපයුම", new T.Vector3(-32, 8.5, -2), "tag");
    const mb = multimeter(R, -14, -12, E.needleFace("µA", 100, 20), "I_B (µA)", .25);
    const mc = multimeter(R, 2, -14, E.needleFace("mA", 25, 5), "I_C (mA)", 0);
    const mv = multimeter(R, 18, -12, E.needleFace("V", 10, 2), "V_CE (V)", -.25);
    E.wire(R, [[-27, 5, -2], [-22, 6, 4], [-17.5, 2, 4]], 0xd62828); E.wire(R, [[-14.5, 2, 4], [-12, 4, 6], [-9.1, 1.6, 4]], 0xd62828);
    E.wire(R, [[-4.9, 1.6, 4], [-2, 3, 6], [.2, 1.8, 4]], 0xd62828); E.wire(R, [[1, 1.8, 4], [3, 4, 2], [5.9, 1.6, 0]], 0xd62828);
    E.wire(R, [[10.1, 1.6, 0], [12, 4, 4], [12.5, 2, 8]], 0xd62828); E.wire(R, [[-27, 4, -4], [0, 9, -22], [15.5, 2, 8]], 0xd62828);
    E.wire(R, [[-14, 2, -10], [-12, 5, -2], [-9, 1.6, 3]], 0x222222); E.wire(R, [[2, 2, -12], [4, 6, -4], [6, 1.6, -.5]], 0x222222); E.wire(R, [[18, 2, -10], [10, 6, -2], [1.8, 1.8, 4]], 0x222222);
    const VIEWS = { all: { theta: .1, phi: 1.0, dist: st.camera.aspect < .9 ? 90 : 70, target: new T.Vector3(-4, 4, -3) }, meters: { theta: 0, phi: 1.28, dist: 44, target: new T.Vector3(2, 5, -13) } };
    E.camera(st, T, VIEWS, "all");
    ctx.views([["all", "සියල්ල"], ["meters", "මීටර"]], "all", k => st.fly(VIEWS[k]));
    const rdIB = () => Math.round(iB()), rdIC = () => Math.round(solve().ic * 10) / 10, rdV = () => Math.round(solve().vce * 20) / 20;
    const readout = () => '<div><small>I<sub>B</sub></small><b>' + rdIB() + ' µA</b></div><div><small>I<sub>C</sub></small><b>' + rdIC().toFixed(1) + ' mA</b></div><div><small>V<sub>CE</sub></small><b>' + rdV().toFixed(2) + " V</b></div>";
    let sb = 0, sc = 0, sv = 0;
    st.tick(dt => { const s = solve(), k = Math.min(1, dt / 140); sb += (s.ib - sb) * k; sc += (s.ic - sc) * k; sv += (s.vce - sv) * k; mb.draw(sb); mc.draw(sc); mv.draw(sv); k1.set(S.p1); k2.set(S.p2); return true; });
    let justAdded = 0;
    const gain = rows => { const lin = rows.filter(r => r.ib >= 20).map(r => [r.ib / 1000, r.ic]); return lin.length >= 2 ? ui.linfit(lin) : null; };
    function results() {
      const rows = ctx.results.all().slice().sort((a, b) => a.ib - b.ib), f = gain(rows);
      return '<div class="px-tbl"><h4>36.1 වගුව' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" +
        (rows.length ? '<div class="px-tw"><table><thead><tr><th>I<sub>B</sub> / µA</th>' + rows.map(r => "<th>" + r.ib + "</th>").join("") + "</tr></thead><tbody><tr><td>I<sub>C</sub> / mA</td>" + rows.map(r => "<td" + (justAdded === r.ts ? ' class="new"' : "") + ">" + r.ic.toFixed(1) + "</td>").join("") + "</tr></tbody></table></div>" : '<div class="px-empty">V<sub>CE</sub> = 5 V හි නියතව තබා I<sub>B</sub> 0 සිට වැඩි කරමින් I<sub>C</sub> සටහන් කරන්න.</div>') + "</div>" +
        (rows.length >= 2 ? '<div class="px-graph"><h4>I<sub>C</sub> එදිරියෙන් I<sub>B</sub></h4><canvas id="pxPlot" width="640" height="440"></canvas>' + (f ? "<p>ඍජු කොටසේ අනුක්‍රමණය ΔI<sub>C</sub>/ΔI<sub>B</sub> ⇒ <b class=\"px-good\">β = " + f.m.toFixed(0) + "</b></p>" : "") + "</div>" : "");
    }
    function render() {
      const h = ui.step(1, 1, "V<sub>CE</sub> = 5 V හි තබා I<sub>B</sub> හා I<sub>C</sub> පාඨාංක ගැනීම",
        "VR₁ හා VR₂ සම්පූර්ණයෙන් වාමාවර්තව කරකවා සැපයුම සම්බන්ධ කරන්න. වෝල්ට්මීටර පාඨාංකය (V<sub>CE</sub>) 5 V වන තෙක් VR₂ සෙමින් දක්ෂිණාවර්තව කරකවන්න. I<sub>B</sub> වෙනස් කරන විට V<sub>CE</sub> ද වෙනස් වන නිසා මුළු පරීක්ෂණය පුරාම VR₂ මගින් V<sub>CE</sub> නියතව තබන්න. VR₁ සෙමින් දක්ෂිණාවර්තව කරකවමින් I<sub>B</sub> 0 සිට වැඩි කර අනුරූප I<sub>C</sub> අගයන් සටහන් කරන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" +
        '<div class="px-row"><button type="button" class="px-btn ' + (S.on ? "warn" : "") + ' wide" id="pxOn">' + (S.on ? "සැපයුම විසන්ධි කරන්න" : "සැපයුම සම්බන්ධ කරන්න") + "</button></div>" +
        slider("pxP1", "VR₁ (I<sub>B</sub>)", 0, 1, .001, S.p1, ["වාමාවර්ත", "දක්ෂිණාවර්ත"]) + fine("pxP1m", "pxP1p", "VR₁") +
        slider("pxP2", "VR₂ (V<sub>CE</sub>)", 0, 1, .001, S.p2, ["වාමාවර්ත", "දක්ෂිණාවර්ත"]) + fine("pxP2m", "pxP2p", "VR₂") +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">I<sub>B</sub> හා I<sub>C</sub> සටහන් කරන්න (' + ctx.results.all().length + "/" + IB_STEPS.length + ")</button></div>" +
        '<p class="px-tip">I<sub>B</sub> අගයන්: ' + IB_STEPS.join(", ") + " µA. සෑම පාඨාංකයකටම පෙර V<sub>CE</sub> = 5.00 V දැයි පරීක්ෂා කරන්න.</p>");
      ctx.pane.innerHTML = h + results(); justAdded = 0; wire();
      const rows = ctx.results.all().slice().sort((a, b) => a.ib - b.ib), f = gain(rows);
      const series = [{ pts: rows.map(r => [r.ib, r.ic]), color: "#7048e8", curve: rows.length >= 2 ? rows.map(r => [r.ib, r.ic]) : null }];
      if (f) series.push({ pts: [], color: "#e8590c", curve: [[10, f.m * .01 + f.c], [105, f.m * .105 + f.c]] });
      ui.plot(ctx.pane.querySelector("#pxPlot"), { series, xLabel: "I_B / µA", yLabel: "I_C / mA", xRange: [0, 110], yRange: [0, Math.max(10, ...rows.map(r => r.ic)) * 1.1] });
    }
    const rd = () => { const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); st.invalidate(); };
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      on(pane, "#pxOn", () => { S.on = !S.on; render(); });
      [["pxP1", "p1"], ["pxP2", "p2"]].forEach(([id, k]) => {
        const s = pane.querySelector("#" + id); if (s) s.oninput = () => { S[k] = +s.value; rd(); };
        const nudge = dp => { S[k] = Math.max(0, Math.min(1, Math.round((S[k] + dp) * 1000) / 1000)); if (s) s.value = S[k]; rd(); };
        on(pane, "#" + id + "m", () => nudge(-.001)); on(pane, "#" + id + "p", () => nudge(.001));
      });
      on(pane, "#pxRec", () => {
        if (!S.on) { ctx.hint("පළමුව සැපයුම සම්බන්ධ කරන්න", 2200); return; }
        const s = solve();
        if (Math.abs(s.vce - 5) > .1) { ctx.hint("V_CE = " + s.vce.toFixed(2) + " V. VR₂ කරකවා V_CE නැවත 5 V ට සකසන්න.", 2800); return; }
        const tgt = IB_STEPS.find(v => Math.abs(v - s.ib) <= 1.2);
        if (tgt == null) { ctx.hint("I_B වගුවේ අගයකට (උදා. " + (IB_STEPS.find(v => v > s.ib) || 100) + " µA) සකසන්න", 2600); return; }
        if (ctx.results.all().some(r => r.ib === tgt)) { ctx.hint("I_B = " + tgt + " µA පාඨාංකය දැනටමත් ඇත", 2400); return; }
        const ts = Date.now(); ctx.results.add({ ib: tgt, ic: rdIC(), ts }); justAdded = ts; render();
      });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     37 Truth tables of logic gates
     ============================================================ */
  PX.register({ id: "gate37", guide: guide37, build: build37 });
  const GATES = { AND: (a, b) => a & b, OR: (a, b) => a | b, NAND: (a, b) => 1 - (a & b), NOR: (a, b) => 1 - (a | b), XOR: (a, b) => a ^ b, XNOR: (a, b) => 1 - (a ^ b) };
  const ICS = [{ ic: "7408", g: "AND" }, { ic: "7432", g: "OR" }, { ic: "7400", g: "NAND" }, { ic: "7402", g: "NOR" }, { ic: "7486", g: "XOR" }, { ic: "74266", g: "XNOR" }];
  const GNAME = { AND: "AND", OR: "OR", NAND: "NAND", NOR: "NOR", XOR: "XOR (විශේෂ OR)", XNOR: "XNOR (විශේෂ NOR)" };

  function build37(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    const S = { sel: 0, a: 0, b: 0, on: false, inIC: true };
    const tabs = PX.store.get("px-gate37", {});                     // {ic: {"00": 1, ...}, guess: {ic: gate}}
    tabs.rows = tabs.rows || {}; tabs.guess = tabs.guess || {};
    breadboard(R, 0, 2, 50, 20);
    // the IC
    const chipTex = () => R.kit.canvasTex(512, 160, (g, w, h) => { g.fillStyle = "#16181c"; g.fillRect(0, 0, w, h); g.fillStyle = "#d9dde3"; g.font = "bold 64px monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("SN" + ICS[S.sel].ic + "N", w / 2, h / 2 + 4); g.fillStyle = "#3a3d44"; g.beginPath(); g.arc(28, h / 2, 14, -Math.PI / 2, Math.PI / 2); g.fill(); });
    const chip = new T.Group(); chip.position.set(0, 1, 2); R.scene.add(chip);
    const chipMat = new T.MeshStandardMaterial({ map: chipTex(), roughness: .5 });
    const cb = new T.Mesh(new T.BoxGeometry(9, 1.2, 3.2), [new T.MeshStandardMaterial({ color: 0x16181c }), new T.MeshStandardMaterial({ color: 0x16181c }), chipMat, new T.MeshStandardMaterial({ color: 0x16181c }), new T.MeshStandardMaterial({ color: 0x16181c }), new T.MeshStandardMaterial({ color: 0x16181c })]); cb.position.y = .9; chip.add(cb);
    for (let i = 0; i < 7; i++) [-1, 1].forEach(s => { const p = new T.Mesh(new T.BoxGeometry(.3, .9, .2), new T.MeshStandardMaterial({ color: 0xc0c6cc, metalness: .9 })); p.position.set(-3.9 + i * 1.3, .3, s * 1.7); chip.add(p); });
    const chipLabel = st.label("IC " + ICS[S.sel].ic, new T.Vector3(0, 5, 2), "tag");
    // LEDs D1, D2 (inputs, red) and D3 (output, blue)
    const led = (x, z, col, name) => {
      const g = new T.Group(); g.position.set(x, 1, z); R.scene.add(g);
      const mat = new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0, transparent: true, opacity: .85, roughness: .2 });
      const dome = new T.Mesh(new T.SphereGeometry(.7, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat); dome.position.y = 1.6; g.add(dome);
      const cyl = new T.Mesh(new T.CylinderGeometry(.7, .7, 1.4, 16), mat); cyl.position.y = .9; g.add(cyl);
      const glow = new T.Mesh(new T.SphereGeometry(1.6, 16, 12), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); glow.position.y = 1.4; g.add(glow);
      st.label(name, new T.Vector3(x, 4.6, z), "tag");
      return { set(onv) { mat.emissiveIntensity = onv ? 2.2 : 0; glow.material.opacity = onv ? .45 : 0; st.invalidate(); } };
    };
    const d1 = led(-16, -2, 0xff2a2a, "D₁ (A)"), d2 = led(-16, 6, 0xff2a2a, "D₂ (B)"), d3 = led(16, 2, 0x2f6bff, "D₃ (F)");
    [-12, 12].forEach(x => resistor(R, x, 2, [0xf28c28, 0xf28c28, 0x8b4513]));
    st.label("330 Ω", new T.Vector3(12, 4.4, 2), "tag");
    // the X1, X2 flying leads
    const lead = (z, col) => { const g = new T.Group(); R.scene.add(g); const w = new T.Mesh(new T.CylinderGeometry(.18, .18, 6, 8), new T.MeshStandardMaterial({ color: col, roughness: .5 })); w.position.y = 3; g.add(w); const tip = new T.Mesh(new T.CylinderGeometry(.25, .1, .8, 8), new T.MeshStandardMaterial({ color: 0xc0c6cc, metalness: .9 })); tip.position.y = -.1; g.add(tip); g.userData.z = z; return g; };
    const x1 = lead(-2, 0xf2c200), x2 = lead(6, 0x1aa34a);
    st.label("X₁", new T.Vector3(-24, 8, -2), "tag"); st.label("X₂", new T.Vector3(-24, 8, 6), "tag");
    const psu = new T.Mesh(new T.BoxGeometry(10, 6, 7), new T.MeshStandardMaterial({ color: 0xdfe3e8, roughness: .5 })); psu.position.set(-34, 3, -8); R.scene.add(psu);
    st.label("5 V සැපයුම", new T.Vector3(-34, 8.5, -8), "tag");
    E.wire(R, [[-29, 5, -8], [-20, 6, -12], [3.9, 1.6, .3]], 0xd62828); E.wire(R, [[-29, 4, -9], [-6, 5, 12], [-3.9, 1.6, 3.7]], 0x222222);
    const VIEWS = { all: { theta: 0, phi: .95, dist: st.camera.aspect < .9 ? 84 : 64, target: new T.Vector3(-6, 3, 2) }, board: { theta: 0, phi: .78, dist: st.camera.aspect < .9 ? 74 : 56, target: new T.Vector3(0, 2, 2) } };
    E.camera(st, T, VIEWS, "all");
    ctx.views([["all", "සියල්ල"], ["board", "පරිපථ පුවරුව"]], "all", k => st.fly(VIEWS[k]));
    const F = () => GATES[ICS[S.sel].g](S.a, S.b);
    function visuals() {
      const pw = S.on && S.inIC;
      d1.set(S.on && S.a); d2.set(S.on && S.b); d3.set(pw && F());
      x1.position.set(S.a ? -14 : -24, S.a ? 1.4 : 3, -2); x1.rotation.z = S.a ? 0 : .5;
      x2.position.set(S.b ? -14 : -24, S.b ? 1.4 : 3, 6); x2.rotation.z = S.b ? 0 : .5;
      chip.visible = S.inIC; chipLabel.visible(S.inIC); st.invalidate();
    }
    const icRows = ic => tabs.rows[ic] || (tabs.rows[ic] = {});
    function tables() {
      return '<div class="px-tbl"><h4>සත්‍යතා වගු (37.1 – 37.6)' + (Object.keys(tabs.rows).length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + '</h4><div class="px-tw"><table><thead><tr><th>IC</th><th>A B = 00</th><th>01</th><th>10</th><th>11</th><th>ද්වාරය</th></tr></thead><tbody>' +
        ICS.map(c => { const r = tabs.rows[c.ic] || {}, gs = tabs.guess[c.ic]; return "<tr><td>" + c.ic + "</td>" + ["00", "01", "10", "11"].map(k => "<td>" + (r[k] == null ? "" : r[k]) + "</td>").join("") + "<td>" + (gs ? (gs === c.g ? '<b class="px-good">' + GNAME[c.g] + "</b>" : "✗ " + GNAME[gs]) : "") + "</td></tr>"; }).join("") + "</tbody></table></div></div>";
    }
    function render() {
      const ic = ICS[S.sel].ic, rows = icRows(ic), full = Object.keys(rows).length === 4, gs = tabs.guess[ic];
      const h = ui.step(1, 1, "සත්‍යතා වගු ලබා ගැනීම",
        "IC හි 7 වන අග්‍රය 5 V සැපයුමේ සෘණ (−) අග්‍රයට ද 14 වන අග්‍රය ධන (+) අග්‍රයට ද නිවැරදිව සම්බන්ධ කරන්න. X₁ හා X₂ අග්‍ර නිදහස්ව තබා සැපයුම ලබා දෙන්න. ඉන් පසු X₁ හා X₂ ආදාන අග්‍ර A හා B ට ස්පර්ශ කර (D₁, D₂ දැල්වෙන හෝ නොදැල්වෙන ලෙස) ධන විභව ලබා දෙමින් D₃ හි ප්‍රතිදානය 1 ද 0 ද යන්න නිරීක්ෂණය කර සත්‍යතා වගුවේ සටහන් කරන්න. ඉන් පසු IC ඉවත් කර අනෙක් IC සම්බන්ධ කර එලෙසම කරන්න.",
        '<div class="px-chips">' + ICS.map((c, i) => '<button type="button" class="px-chip" data-ic="' + i + '" aria-pressed="' + (i === S.sel) + '">IC ' + c.ic + (Object.keys(tabs.rows[c.ic] || {}).length === 4 ? " ✓" : "") + "</button>").join("") + "</div>" +
        '<div class="px-readout" id="pxRd"><div><small>A (X₁)</small><b>' + S.a + '</b></div><div><small>B (X₂)</small><b>' + S.b + '</b></div><div><small>D₃ · F</small><b>' + (S.on && S.inIC ? (F() ? "දැල්වේ (1)" : "නොදැල්වේ (0)") : "—") + "</b></div></div>" +
        '<div class="px-row"><button type="button" class="px-btn ' + (S.on ? "warn" : "") + ' wide" id="pxOn">' + (S.on ? "සැපයුම විසන්ධි කරන්න" : "5 V සැපයුම ලබා දෙන්න") + "</button></div>" +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxA">X₁ → A: ' + (S.a ? "ධන විභවය (1)" : "නිදහස් (0)") + '</button><button type="button" class="px-btn wide" id="pxB">X₂ → B: ' + (S.b ? "ධන විභවය (1)" : "නිදහස් (0)") + "</button></div>" +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">A = ' + S.a + ", B = " + S.b + " පේළිය සටහන් කරන්න</button></div>" +
        (full && !gs ? '<div class="px-step" style="gap:8px"><b>IC ' + ic + " හි ඇත්තේ කුමන තාර්කික ද්වාරය ද?</b><div class=\"px-chips\">" + Object.keys(GATES).map(g => '<button type="button" class="px-chip" data-g="' + g + '">' + GNAME[g] + "</button>").join("") + "</div></div>" : "") +
        (gs ? '<p class="px-tip">' + (gs === ICS[S.sel].g ? "✓ නිවැරදියි. IC " + ic + " හි අඩංගු වන්නේ " + GNAME[gs] + " ද්වාර හතරකි." : "✗ IC " + ic + " හි අඩංගු වන්නේ " + GNAME[ICS[S.sel].g] + " ද්වාර ය. සත්‍යතා වගුව නැවත සසඳන්න.") + "</p>" : ""));
      ctx.pane.innerHTML = h + tables(); wire(); visuals();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { tabs.rows = {}; tabs.guess = {}; PX.store.set("px-gate37", tabs); ctx.results.clear(); render(); } });
      pane.querySelectorAll("[data-ic]").forEach(b => b.onclick = async () => {
        const i = +b.dataset.ic; if (i === S.sel) return;
        if (S.on) { ctx.hint("IC මාරු කිරීමට පෙර සැපයුම විසන්ධි කරන්න", 2400); return; }
        S.inIC = false; visuals(); await st.tween(400, () => {});
        S.sel = i; chipMat.map.dispose(); chipMat.map = chipTex(); chipMat.needsUpdate = true; chipLabel.text("IC " + ICS[i].ic);
        S.inIC = true; S.a = S.b = 0; render();
      });
      on(pane, "#pxOn", () => { S.on = !S.on; render(); });
      on(pane, "#pxA", () => { S.a = 1 - S.a; render(); }); on(pane, "#pxB", () => { S.b = 1 - S.b; render(); });
      on(pane, "#pxRec", () => {
        if (!S.on) { ctx.hint("පළමුව 5 V සැපයුම ලබා දෙන්න", 2200); return; }
        const ic = ICS[S.sel].ic, r = icRows(ic), k = "" + S.a + S.b;
        r[k] = F(); PX.store.set("px-gate37", tabs);
        if (!ctx.results.all().some(x => x.ic === ic && x.k === k)) ctx.results.add({ ic, k, f: r[k], ts: Date.now() });
        const left = ["00", "01", "10", "11"].filter(x => r[x] == null);
        ctx.hint(left.length ? "සටහන් විය. ඊළඟට A B = " + left[0][0] + " " + left[0][1] + " උත්සාහ කරන්න." : "සත්‍යතා වගුව සම්පූර්ණයි. ද්වාරය හඳුනා ගන්න.", 2400);
        render();
      });
      pane.querySelectorAll("[data-g]").forEach(b => b.onclick = () => { tabs.guess[ICS[S.sel].ic] = b.dataset.g; PX.store.set("px-gate37", tabs); render(); });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     Guides (NIE A/L Physics Practical Handbook, Experiments 35–37), in Sinhala
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) භෞතික විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  function guide35() {
    return SRC + "35</div><h3>අර්ධ සන්නායක ඩයෝඩයක් සඳහා <i>I</i>-<i>V</i> වක්‍රය ලබා ගැනීම (ඉදිරි නැඹුරු සඳහා)</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>1N4001 ඩයෝඩයක්, 5 kΩ රේඛීය විභව භාජකයක් (B වර්ගයේ විභවමානයක්), 100 Ω 1 W ප්‍රතිරෝධකයක් (මේ වෙනුවට පාසල් විද්‍යාගාරයේ ඇති අර්ධ සන්නායක ඩයෝඩ පුහුණු කට්ටලයේ පළමු පරිපථය භාවිත කළ හැකි ය), 2 V d.c. සැපයුමක්, 0 – 1 V වෝල්ට්මීටරයක් (2.5 V පරාසයේ ප්‍රතිසම බහුමීටරයක් ද භාවිත කළ හැකි ය), 2.5 mA හා 25 mA පරාස සහිත ප්‍රතිසම බහුමීටරයක් (මේ සඳහා ඩිජිටල් බහුමීටරයක් වඩාත් සුදුසු ය), සම්බන්ධක කම්බි සහ පරිපථ පුවරුවක් (බ්‍රෙඩ් බෝඩ්).</p>" +
      "<h4>සිද්ධාන්තය</h4><p>35.1 රූපයේ පරිපථයේ පෙර නැඹුරු ධාරාව I<sub>F</sub> ට එදිරිව පෙර නැඹුරු වෝල්ටීයතාව V<sub>F</sub> ප්‍රස්තාරගත කළ විට 35.2 රූපයේ දැක්වෙන ලාක්ෂණික වක්‍රය ලැබේ. V<sub>F</sub> කුඩා විට ධාරාව ඉතා කුඩා වන අතර, දණහිස් වෝල්ටීයතාවෙන් පසු ධාරාව ශීඝ්‍රයෙන් වැඩි වේ.</p>" +
      "<h4>ක්‍රමය</h4><p>සිද්ධාන්තයේ දැක්වෙන පරිදි පරිපථය සකසන්න (ඩයෝඩ පුහුණු කට්ටලයේ පරිපථ භාවිත කරයි නම් ඇමීටරය, වෝල්ට්මීටරය හා කෝෂය පමණක් අවශ්‍ය වේ). A අග්‍රයේ විභවය ශුන්‍ය වන තෙක් VR වාමාවර්තව කරකවා පරිපථයට ධාරාව සපයන්න. දැන් A අග්‍රයේ වෝල්ට්මීටර පාඨාංකය 0.1 V සිට වරකට 0.1 V බැගින් (35.1 වගුවේ දැක්වෙන පරිදි) වැඩි කරන්න. අනුරූප ඇමීටර පාඨාංක නිරීක්ෂණය කර සියලු පාඨාංක 35.1 වගුවේ සටහන් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>V<sub>F</sub></th><td>0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.55, 0.6, 0.65, 0.675, 0.7, 0.725 V</td></tr><tr><th>I<sub>F</sub></th><td>.... mA</td></tr></table><p>V<sub>F</sub> ට එදිරිව I<sub>F</sub> ප්‍රස්තාරය අඳින්න. ප්‍රස්තාරයේ ඍජු කොටස පසුපසට දීර්ඝ කර එය V<sub>F</sub> අක්ෂය ඡේදනය වන ලක්ෂ්‍යයේ වෝල්ටීයතාව (දණහිස් වෝල්ටීයතාව) නිර්ණය කරන්න.</p>" +
      "<h4>නිගමනය</h4><p>ප්‍රතිඵල පිළිබඳ ඔබේ නිගමනය ප්‍රකාශ කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>පරීක්ෂණයේ දී වඩාත් නිවැරදි පාඨාංක ලබා ගත හැකි ක්‍රම සාකච්ඡා කරන්න.</p>" +
      "<h4>සටහන</h4><p>පසු නැඹුරු අවස්ථාවේ කාන්දු ධාරාව µA පරාසයේ පවතින නිසා එය මැනීම අපහසු ය. 1N4001 ඩයෝඩයට පසු නැඹුරු වෝල්ටීයතාව 50 V පමණ වන විට කාන්දු ධාරාව 10 µA පමණ වේ. 5 kΩ රේඛීය විභව භාජකය සඳහා B වර්ගයේ විභවමානයක් භාවිත කළ යුතු ය. සාමාන්‍යයෙන් ශබ්ද පාලකය ලෙස භාවිත වන A වර්ගයේ ප්‍රතිරෝධකය ලඝුගණකීය ලෙස වෙනස් වන නිසා එය සුළු වශයෙන් කරකවන විට විභවය විශාල ලෙස වෙනස් වේ. ස්වායත්ත විචල්‍යය මැනීමට ඩිජිටල් මීටර භාවිත නොකළ යුතු ය; ඒවායින් ස්ථායී අගයන් ලබා ගැනීම අපහසු ය.</p>";
  }
  function guide36() {
    return SRC + "36</div><h3>ට්‍රාන්සිස්ටරයක් භාවිතයෙන් පොදු විමෝචක වින්‍යාසයේ දී I<sub>b</sub> හා I<sub>c</sub> අතර සංක්‍රමණික ලාක්ෂණික වක්‍රය ලබා ගැනීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>2SD400 සිලිකන් ට්‍රාන්සිස්ටරයක්, 5 kΩ විභව භාජක (B වර්ගයේ විභවමාන) දෙකක්, 10 kΩ 1/4 W ප්‍රතිරෝධකයක්, 100 Ω 1/2 W ප්‍රතිරෝධකයක් (මේ සියල්ල වෙනුවට විද්‍යාගාරයේ ඇති ද්විධ්‍රැව ට්‍රාන්සිස්ටර පුහුණු කට්ටලයේ පළමු පරිපථය භාවිත කළ හැකි ය), 10 V පරාසයේ ප්‍රතිසම බහුමීටරයක්, 100 µA ඇමීටරයක් හෝ 50 µA පරාසයේ ප්‍රතිසම බහුමීටරයක්, 25 mA පරාසයේ ප්‍රතිසම බහුමීටරයක්, 12 V d.c. සැපයුමක් (හෝ 6 V සංචායකයක්), පරිපථ පුවරුවක් සහ සම්බන්ධක කම්බි.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>I<sub>B</sub> ට එදිරිව I<sub>C</sub> ප්‍රස්තාරගත කළ විට 36.3 රූපයේ දැක්වෙන වක්‍රය ලැබේ. ප්‍රස්තාරයේ ඍජු කොටසේ අනුක්‍රමණය ට්‍රාන්සිස්ටරයේ ධාරා ලාභය β වේ.</p>" +
      '<div class="eq">β = ΔI<sub>C</sub> / ΔI<sub>B</sub></div>' +
      "<h4>ක්‍රමය</h4><p>36.1 රූපයේ පරිදි පරිපථ පුවරුව මත පරිපථය සකසන්න. VR₁ හා VR₂ විභව භාජක දෙකම සම්පූර්ණයෙන් වාමාවර්තව කරකවන්න (මැද අග්‍රය භූගත අග්‍රයට ආසන්න වේ). දැන් පරිපථයට ධාරාව සපයන්න. වෝල්ට්මීටර පාඨාංකය (V<sub>CE</sub>) 5 V වන තෙක් VR₂ සෙමින් දක්ෂිණාවර්තව කරකවන්න. I<sub>B</sub> වෙනස් කරන විට මෙම පාඨාංකය වෙනස් වන නිසා මුළු පරීක්ෂණය පුරාම VR₂ මගින් V<sub>CE</sub> නියතව තබා ගත යුතු ය. දැන් VR₁ සෙමින් දක්ෂිණාවර්තව කරකවමින් I<sub>B</sub> හි අගය 0 සිට වරකට 10 µA බැගින් වැඩි කර, I<sub>B</sub> අගයන්ට අදාළ I<sub>C</sub> අගයන් ලබා ගන්න. සියලු අගයන් 36.1 වගුවේ සටහන් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>I<sub>B</sub> (µA)</th><td>0, 5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 70, 80, 90, 100</td></tr><tr><th>I<sub>C</sub> (mA)</th><td></td></tr></table><p>I<sub>B</sub> ට එදිරිව I<sub>C</sub> ප්‍රස්තාරගත කර ඍජු කොටසේ අනුක්‍රමණය ගණනය කරන්න. සිද්ධාන්තයට අනුව β ගණනය කරන්න.</p>" +
      "<h4>නිගමනය</h4><p>ට්‍රාන්සිස්ටරයේ ධාරා ලාභයේ අගය නිගමනය කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>I<sub>B</sub> සමඟ I<sub>C</sub> හැසිරෙන ආකාරය ද, පරීක්ෂණය වඩාත් සාර්ථක කිරීමට ගත යුතු ක්‍රියාමාර්ග ද සාකච්ඡා කරන්න. දත්ත පොතකින් 2SD400 ට්‍රාන්සිස්ටරයේ β අගය සොයා ඔබේ පිළිතුර සමඟ සසඳන්න.</p>" +
      "<h4>සටහන</h4><p>I<sub>B</sub> = 0 වන විට I<sub>C</sub> මැනිය යුතු නම් ඒ සඳහා මයික්‍රොඇමීටරයක් භාවිත කළ යුතු ය. ඩිජිටල් බහුමීටරයක් ද භාවිත කළ හැකි ය.</p>";
  }
  function guide37() {
    return SRC + "37</div><h3>සරල මූලික තාර්කික ද්වාරවල සත්‍යතා වගු පරීක්ෂණාත්මකව විමසා බැලීම හා ඒ මගින් දෙන ලද ද්වාර හඳුනා ගැනීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>අනුකලිත පරිපථ (TTL IC) හයක් — 7408, 7432, 7400, 7402, 7486 සහ XNOR ද්වාර IC එකක් (74266), රතු LED තුනක්, නිල් LED එකක්, 330 Ω 1/4 W ප්‍රතිරෝධක හතරක්, 5 V බල සැපයුමක්, පරිපථ පුවරුවක් සහ සම්බන්ධක කම්බි.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>ප්‍රතිදානය LED මගින් නිරීක්ෂණය කරන විට D₃ LED නොදැල්වීමෙන් 0 V ප්‍රතිදානය එනම් තාර්කික '0' අවස්ථාව ද, D₃ දැල්වීමෙන් +5 V ප්‍රතිදානය එනම් තාර්කික '1' අවස්ථාව ද පෙන්නුම් කෙරේ.</p>" +
      "<h4>ක්‍රමය</h4><p>පරිපථ පුවරුව මත පරිපථය නිවැරදිව සකසන්න. අනුකලිත පරිපථයේ 7 වන අග්‍රය 5 V සැපයුමේ සෘණ (−) අග්‍රයට ද, 14 වන අග්‍රය එම සැපයුමේ ධන (+) අග්‍රයට ද නිවැරදිව සම්බන්ධ කරන්න. X₁ හා X₂ අග්‍ර නිදහස්ව තබා පරිපථයට ධාරාව සපයන්න. දැන් X₁ හා X₂ ආදාන අග්‍ර A හා B ට ස්පර්ශ කර ධන විභව ලබා දෙමින් D₁ හා D₂ දැල්වෙන හෝ නොදැල්වෙන ලෙස, D₃ හි ප්‍රතිදානය තාර්කික '1' ද '0' ද යන්න නිරීක්ෂණය කරන්න. ප්‍රතිඵල සත්‍යතා වගුවල සටහන් කරන්න. දැන් අනුකලිත පරිපථය පරිපථ පුවරුවෙන් ඉවත් කර තවත් අනුකලිත පරිපථයක් සම්බන්ධ කර එලෙසම කරන්න; අනෙක් සියලු අනුකලිත පරිපථ සඳහා ද මෙය නැවත කරන්න. IC හය සඳහා ප්‍රතිඵල වෙන වෙනම සත්‍යතා වගුවල ඇතුළත් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>A</th><th>B</th><th>F</th></tr><tr><td>0</td><td>0</td><td></td></tr><tr><td>0</td><td>1</td><td></td></tr><tr><td>1</td><td>0</td><td></td></tr><tr><td>1</td><td>1</td><td></td></tr></table><p>(37.1 – 37.6 වගු: IC හයට එක බැගින්)</p>" +
      "<h4>නිගමනය</h4><p>ලබා ගත් සත්‍යතා වගුව භාවිතයෙන්, අනුකලිත පරිපථයේ අංකයට අනුව එක් එක් පරිපථයේ ඇති තාර්කික ද්වාරය නිගමනය කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>මෙහි ඇති සෑම අනුකලිත පරිපථයකම සමාන ද්වාර හතරක් අඩංගු වේ. ඉහත දී භාවිත කළේ පළමු ද්වාරය පමණි (ඉතිරි ද්වාරවල ආදාන අග්‍ර භූගත කර තැබීම වඩාත් සුදුසු ය). මෙහි TTL IC භාවිත කරන නිසා +5 V සැපයුම අනිවාර්ය වේ. CMOS IC භාවිත කරයි නම් +3 V සිට +15 V දක්වා ඕනෑම සැපයුමක් භාවිත කළ හැකි ය; එවිට පාලක ප්‍රතිරෝධකවල අගයන් වෙනස් කළ යුතු ය. LED වල පිරිවිතර 2.0 V, 10 mA ලෙස සලකා ගණනය කරන්න. ඉහත IC වෙනුවට 4001, 4011, 4030, 4071, 4077 හා 4081 CMOS IC, අග්‍ර වෙනස් නොකර භාවිත කළ හැකි ය.</p>" +
      '<p>උදා: 9 V සැපයුමක් සඳහා පාලක ප්‍රතිරෝධකය ගණනය කිරීම. R හරහා ඕම් නියමය යෙදීමෙන්,</p><div class="eq">(9 − 2.0) = (10/1000) R &nbsp;⇒&nbsp; R = 700 Ω</div><p>වෙළඳපොළෙන් ප්‍රායෝගිකව මිලදී ගත හැකි ආසන්නතම අගය 680 Ω වන අතර R සඳහා එය තෝරා ගැනීම සුදුසු ය.</p>';
  }
})();
