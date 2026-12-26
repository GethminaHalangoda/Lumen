/* Lumen Practicals · Physics · Experiments 10–15 (NIE A/L Physics Practical Handbook)
   10: g with a simple pendulum (T² against l).
   11: Mass on a helical spring and its period (T² against m).
   12: Frequency of a tuning fork with the sonometer (l² against M).
   13: Frequency and vibrating length of a stretched string (l against 1/f).
   14: Speed of sound and end correction, closed tube, one fork (l₁, l₂).
   15: Speed of sound and end correction, closed tube, a set of forks (l against 1/f).
   Uses the bench from px-heat.js (PX.heatKit). */
(function () {
  "use strict";
  const PX = window.PX, K = PX.heatKit;
  const { room, slider, speedChips, on, rnd } = K;
  const camSet = (st, VIEWS, first) => { const o = st.orbit; o.minDist = 8; o.maxDist = 220; o.panLimit = 40; Object.assign(o, VIEWS[first]); o.target.copy(VIEWS[first].target); o.apply(); st.panCenter = VIEWS[first].target.clone(); };
  const clock = t => { const m = Math.floor(t / 60), s = t - m * 60; return String(m).padStart(2, "0") + ":" + (s < 10 ? "0" : "") + s.toFixed(1); };
  const clearBtn = rows => rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "";
  const wireClear = (ctx, render) => on(ctx.pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
  const wireSpeed = (pane, S) => pane.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => { S.speed = +b.dataset.sp; pane.querySelectorAll("[data-sp]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
  const chips = (key, list, cur, fmt) => '<div class="px-chips">' + list.map(v => '<button type="button" class="px-chip" data-' + key + '="' + v + '" aria-pressed="' + (v === cur) + '">' + fmt(v) + "</button>").join("") + "</div>";

  /* ---------- a timed run of n oscillations (the stopwatch) ---------- */
  function timer(ctx, st, S, n, period, onDone) {
    const run = { t: 0, n, period, done: false, err: rnd(-.12, .12) };
    let stop = null;
    stop = st.tick(dt => {
      if (run.done) { stop && stop(); return; }
      run.t += dt / 1000 * S.speed;
      const c = Math.floor(run.t / run.period);
      ctx.watch(clock(run.t) + "<small>දෝලන " + Math.min(c, n) + " / " + n + " · ×" + S.speed + "</small>");
      if (c >= n) { run.done = true; const t = Math.round((n * period + run.err) * 10) / 10; ctx.watch(clock(t) + "<small>නවතා ඇත</small>"); stop && stop(); onDone(t); return; }
    });
    return { cancel() { run.done = true; stop && stop(); } };
  }

  /* ============================================================
     10 Simple pendulum
     ============================================================ */
  PX.register({ id: "pend10", guide: guide10, build: build10 });
  function build10(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-pend10", null);
    if (!d) { d = { g: 9.78 * (1 + rnd(-.004, .004)) }; PX.store.set("px-pend10", d); }
    const S = { l: 40, speed: 1, swing: false, timing: null, cur: [] };
    const TOP = 60, U = .55;                                           // 1 cm of string = 0.55 units
    const rod = new T.Mesh(new T.CylinderGeometry(.5, .5, 64, 12), R.metal); rod.position.set(-14, 32, -4); R.scene.add(rod);
    const arm = new T.Mesh(new T.BoxGeometry(16, .7, .7), R.metal); arm.position.set(-6, TOP, -4); R.scene.add(arm);
    const cork = new T.Mesh(new T.BoxGeometry(1.4, 1.8, 1.4), new T.MeshStandardMaterial({ color: 0xb08a5a, roughness: .9 })); cork.position.set(0, TOP - .6, -4); R.scene.add(cork);
    const sb = new T.Mesh(new T.BoxGeometry(14, .8, 12), R.dark); sb.position.set(-12, .4, -2); R.scene.add(sb);
    const pend = new T.Group(); pend.position.set(0, TOP - 1.5, -4); R.scene.add(pend);
    const str = new T.Mesh(new T.CylinderGeometry(.04, .04, 1, 6), new T.MeshStandardMaterial({ color: 0xeeeeee })); pend.add(str);
    const bob = new T.Mesh(new T.SphereGeometry(1.1, 24, 16), new T.MeshStandardMaterial({ color: 0x8c939b, metalness: .8, roughness: .3 })); pend.add(bob);
    const pin = new T.Mesh(new T.CylinderGeometry(.08, .08, 6, 6), R.metal); R.scene.add(pin);
    st.label("ස්ථානගත කිරීමේ අල්පෙනෙත්ත", new T.Vector3(4, 6, -4), "tag");
    camSet(st, { all: { theta: .1, phi: 1.3, dist: st.camera.aspect < .9 ? 104 : 80, target: new T.Vector3(-2, 34, -4) } }, "all");
    const period = () => 2 * Math.PI * Math.sqrt(S.l / 100 / d.g);
    let ph = 0;
    const vis = () => { const L = S.l * U; str.scale.y = L; str.position.y = -L / 2; bob.position.y = -L; pin.position.set(0, TOP - 1.5 - L - 1.4 - 3, -2.4); st.invalidate(); };
    st.tick(dt => { if (S.swing) { ph += dt / 1000 * S.speed * 2 * Math.PI / period(); pend.rotation.z = Math.sin(ph) * 5.5 * Math.PI / 180; st.invalidate(); } else pend.rotation.z *= .9; return true; });
    let just = 0;
    function results() {
      const rows = ctx.results.all().slice().sort((a, b) => a.l - b.l), pts = rows.map(r => [r.l, Math.pow((r.t1 + r.t2) / 2 / 25, 2)]), fit = pts.length >= 3 ? ui.linfit(pts) : null;
      return '<div class="px-tbl"><h4>10.1 වගුව' + clearBtn(rows) + "</h4>" + (rows.length ? '<div class="px-tw"><table><thead><tr><th>l / cm</th><th>දෝලන 25 කාලය (i) / s</th><th>(ii) / s</th><th>T / s</th><th>T² / s²</th></tr></thead><tbody>' + rows.map(r => { const Tm = (r.t1 + r.t2) / 50; return "<tr" + (r.ts === just ? ' class="new"' : "") + "><td>" + r.l + "</td><td>" + r.t1.toFixed(1) + "</td><td>" + r.t2.toFixed(1) + "</td><td>" + Tm.toFixed(3) + "</td><td>" + (Tm * Tm).toFixed(3) + "</td></tr>"; }).join("") + "</tbody></table></div>" : '<div class="px-empty">l = 40 cm සිට 10 cm බැගින් වැඩි කරමින් දෝලන 25 ක කාලය දෙවරක් මනින්න.</div>') + "</div>" +
        (pts.length >= 2 ? '<div class="px-graph"><h4>T² එදිරියෙන් l</h4><canvas id="pxPlot" width="640" height="440"></canvas>' + (fit ? "<p>අනුක්‍රමණය = " + (fit.m * 100).toFixed(3) + " s² m⁻¹ ⇒ g = 4π² / අනුක්‍රමණය ⇒ <b class=\"px-good\">g = " + (4 * Math.PI * Math.PI / (fit.m * 100)).toFixed(2) + " m s⁻²</b> (ශ්‍රී ලංකාවේ 9.78 m s⁻²)</p>" : "") + "</div>" : "");
    }
    function render() {
      const h = ui.step(1, 1, "දෝලන 25 ක කාලය මැනීම", "අවලම්බ තන්තුව කිරල හරහා යවා අවලම්බය ආධාරකයෙන් එල්ලා ඇත. එල්ලුම් ලක්ෂ්‍යයේ සිට ගෝලයේ කේන්ද්‍රය දක්වා දෝලන දිග l මනින්න. ගෝලයේ පථයේ පහළම ලක්ෂ්‍යයට ආසන්නව යටින් ස්ථානගත කිරීමේ අල්පෙනෙත්ත සිරස්ව සවි කර ඇත. ගෝලය සිරසට කුඩා කෝණයකින් (5° – 6°) ඇද නිදහස් කර සිරස් තලයක දෝලනය වීමට ඉඩ දී, විරාම ඝටිකාවෙන් දෝලන 25 ක කාලය මනින්න.",
        '<div class="px-readout"><div><small>දෝලන දිග l</small><b>' + S.l + ' cm</b></div><div><small>මෙම l සඳහා කාල</small><b>' + (S.cur.length ? S.cur.map(t => t.toFixed(1) + " s").join(", ") : "—") + "</b></div></div>" +
        chips("l", [40, 50, 60, 70, 80, 90], S.l, v => "l = " + v + " cm") + speedChips(S) +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxSwing"' + (S.timing ? " disabled" : "") + ">" + (S.swing ? "අවලම්බය නවත්වන්න" : "කුඩා කෝණයකින් ඇද නිදහස් කරන්න") + '</button><button type="button" class="px-btn pri wide" id="pxTime"' + (!S.swing || S.timing || S.cur.length >= 2 ? " disabled" : "") + ">දෝලන 25 ක් මනින්න</button></div>" +
        '<p class="px-tip">ඉඟිය: ගෝලය අල්පෙනෙත්ත පසු කරන විට 3, 2, 1, 0 ලෙස ගණන් කර “0” දී ඝටිකාව ආරම්භ කරන්න (×5 භාවිතයෙන් කාලය ඉක්මන් කළ හැකි ය; ඝටිකාව අනුරූපව ගණන් කරයි).</p>');
      ctx.pane.innerHTML = h + results(); just = 0; wire(); vis();
      const rows = ctx.results.all();
      ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: rows.map(r => [r.l, Math.pow((r.t1 + r.t2) / 50, 2)]), color: "#1c7ed6", fit: "line" }], xLabel: "l / cm", yLabel: "T² / s²", xRange: [0, 100], yRange: [0, 4] });
    }
    function wire() {
      const pane = ctx.pane; wireClear(ctx, render); wireSpeed(pane, S);
      pane.querySelectorAll("[data-l]").forEach(b => b.onclick = () => { if (S.timing) return; S.l = +b.dataset.l; S.cur = []; S.swing = false; render(); });
      on(pane, "#pxSwing", () => { S.swing = !S.swing; ph = 0; render(); });
      on(pane, "#pxTime", () => {
        S.timing = timer(ctx, st, S, 25, period(), t => {
          S.timing = null; S.cur.push(t);
          if (S.cur.length === 2) { if (ctx.results.all().some(r => r.l === S.l)) ctx.hint("මෙම l සඳහා පාඨාංක දැනටමත් ඇත", 2200); else { just = Date.now(); ctx.results.add({ l: S.l, t1: S.cur[0], t2: S.cur[1], ts: just }); ctx.hint("හොඳයි. l 10 cm කින් වැඩි කරන්න.", 2400); } }
          render();
        });
        render();
      });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() { ctx.watch(null); } };
  }

  /* ============================================================
     11 Mass on a helical spring
     ============================================================ */
  PX.register({ id: "spring11", guide: guide11, build: build11 });
  function build11(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-spring11", null);
    if (!d) { d = { k: 9 + rnd(0, 3), ms: 18 + rnd(0, 6) }; PX.store.set("px-spring11", d); }
    const S = { m: 100, speed: 1, osc: false, timing: null, cur: [] };
    const TOP = 52;
    const rod = new T.Mesh(new T.CylinderGeometry(.5, .5, 56, 12), R.metal); rod.position.set(-12, 28, -4); R.scene.add(rod);
    const arm = new T.Mesh(new T.BoxGeometry(14, .7, .7), R.metal); arm.position.set(-5, TOP, -4); R.scene.add(arm);
    const sb = new T.Mesh(new T.BoxGeometry(14, .8, 12), R.dark); sb.position.set(-10, .4, -2); R.scene.add(sb);
    const NOM = 14, cpts = []; for (let i = 0; i <= 240; i++) { const a = i / 240 * Math.PI * 2 * 18; cpts.push(new T.Vector3(Math.cos(a), -i / 240 * NOM, Math.sin(a))); }
    const coil = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(cpts), 400, .12, 6), R.metal); coil.position.set(0, TOP, -4); R.scene.add(coil);
    const hang = new T.Group(); R.scene.add(hang);
    const hanger = new T.Mesh(new T.CylinderGeometry(1.4, 1.4, .5, 20), new T.MeshStandardMaterial({ color: 0x2b3038 })); hang.add(hanger);
    const slots = new T.Group(); hang.add(slots);
    const ind = new T.Mesh(new T.BoxGeometry(4, .15, .15), new T.MeshStandardMaterial({ color: 0xd62828 })); ind.position.x = 2; hang.add(ind);
    const pin = new T.Mesh(new T.CylinderGeometry(.08, .08, 4, 6), R.metal); pin.rotation.z = Math.PI / 2; R.scene.add(pin);
    st.label("හෙලික්සීය දුන්න", new T.Vector3(4, 46, -4), "tag");
    camSet(st, { all: { theta: .1, phi: 1.3, dist: st.camera.aspect < .9 ? 84 : 64, target: new T.Vector3(-2, 30, -4) } }, "all");
    const period = () => 2 * Math.PI * Math.sqrt((S.m + d.ms / 3) / 1000 / d.k);
    const restLen = () => 8 + (S.m / 1000 * 9.8 / d.k) * 20;                 // stretched length (scene)
    let ph = 0;
    const vis = (dy) => {
      const L = restLen() + (dy || 0);
      coil.scale.y = L / NOM;
      hang.position.set(0, TOP - L - .3, -4);
      if (slots.userData.m !== S.m) { slots.userData.m = S.m; while (slots.children.length) R.kit.dispose(slots.children[0]); for (let i = 0; i < S.m / 50; i++) { const s = new T.Mesh(new T.CylinderGeometry(1.3, 1.3, .45, 20), new T.MeshStandardMaterial({ color: i === 0 ? 0x2b3038 : 0x8a6a3a, metalness: .6 })); s.position.y = -.4 - i * .5; slots.add(s); } }
      pin.position.set(4.6, TOP - restLen() - .3, -4); st.invalidate();
    };
    st.tick(dt => { if (S.osc) { ph += dt / 1000 * S.speed * 2 * Math.PI / period(); vis(Math.sin(ph) * 1.4); } return true; });
    let just = 0;
    function results() {
      const rows = ctx.results.all().slice().sort((a, b) => a.m - b.m), pts = rows.map(r => [r.m, Math.pow((r.t1 + r.t2) / 100, 2)]), fit = pts.length >= 3 ? ui.linfit(pts) : null;
      return '<div class="px-tbl"><h4>11.1 වගුව' + clearBtn(rows) + "</h4>" + (rows.length ? '<div class="px-tw"><table><thead><tr><th>m / g</th><th>දෝලන 50 කාලය (i) / s</th><th>(ii) / s</th><th>T / s</th><th>T² / s²</th></tr></thead><tbody>' + rows.map(r => { const Tm = (r.t1 + r.t2) / 100; return "<tr" + (r.ts === just ? ' class="new"' : "") + "><td>" + r.m + "</td><td>" + r.t1.toFixed(1) + "</td><td>" + r.t2.toFixed(1) + "</td><td>" + Tm.toFixed(3) + "</td><td>" + (Tm * Tm).toFixed(3) + "</td></tr>"; }).join("") + "</tbody></table></div>" : '<div class="px-empty">m හි අගයන් හයක් පමණ සඳහා දෝලන 50 ක කාලය දෙවරක් මනින්න.</div>') + "</div>" +
        (pts.length >= 2 ? '<div class="px-graph"><h4>T² එදිරියෙන් m</h4><canvas id="pxPlot" width="640" height="440"></canvas>' + (fit ? "<p>ප්‍රස්තාරය සරල රේඛාවකි (අනුක්‍රමණය = 4π²/k = " + (fit.m * 1000).toFixed(3) + " s² kg⁻¹; අන්තඃඛණ්ඩය " + fit.c.toFixed(3) + " s² — දුන්නේ ස්කන්ධය නිසා කුඩා අගයකි) ⇒ <b class=\"px-good\">T² ∝ m සම්බන්ධතාව සත්‍යාපනය වේ</b>; k ≈ " + (4 * Math.PI * Math.PI / (fit.m * 1000)).toFixed(1) + " N m⁻¹</p>" : "") + "</div>" : "");
    }
    function render() {
      const h = ui.step(1, 1, "දෝලන 50 ක කාලය මැනීම", "හෙලික්සීය දුන්න ස්ථාවර ආධාරකයකින් සිරස්ව එල්ලා, එහි පහළ කෙළවරින් භාර කට්ටලයේ ආරම්භක භාරය (අඳුරු කොටස) එල්ලා ඇත. දුන්නේ කෙළවරට දර්ශකයක් තිරස්ව සවි කර, දුන්න නිශ්චලව ඇති විට දර්ශකයට එක් පෙළට ස්ථානගත කිරීමේ අල්පෙනෙත්ත ආධාරකයට සවි කර ඇත. එල්ලා ඇති භාරය මඳක් පහළට ඇද නිදහස් කර සිරස් තලයක දෝලනය කරවා දෝලන 50 ක කාලය මනින්න; නැවත මනින්න. m වැඩි කරමින් අගයන් හයක් පමණ සඳහා කරන්න.",
        '<div class="px-readout"><div><small>එල්ලා ඇති ස්කන්ධය m</small><b>' + S.m + ' g</b></div><div><small>මෙම m සඳහා කාල</small><b>' + (S.cur.length ? S.cur.map(t => t.toFixed(1) + " s").join(", ") : "—") + "</b></div></div>" +
        chips("m", [50, 100, 150, 200, 250, 300], S.m, v => v + " g") + speedChips(S) +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxOsc"' + (S.timing ? " disabled" : "") + ">" + (S.osc ? "දෝලනය නවත්වන්න" : "මඳක් ඇද නිදහස් කරන්න") + '</button><button type="button" class="px-btn pri wide" id="pxTime"' + (!S.osc || S.timing || S.cur.length >= 2 ? " disabled" : "") + ">දෝලන 50 ක් මනින්න</button></div>");
      ctx.pane.innerHTML = h + results(); just = 0; wire(); if (!S.osc) vis(0);
      const rows = ctx.results.all();
      ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: rows.map(r => [r.m, Math.pow((r.t1 + r.t2) / 100, 2)]), color: "#e8590c", fit: "line" }], xLabel: "m / g", yLabel: "T² / s²", xRange: [0, 320] });
    }
    function wire() {
      const pane = ctx.pane; wireClear(ctx, render); wireSpeed(pane, S);
      pane.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { if (S.timing) return; S.m = +b.dataset.m; S.cur = []; S.osc = false; render(); });
      on(pane, "#pxOsc", () => { S.osc = !S.osc; ph = 0; render(); });
      on(pane, "#pxTime", () => {
        S.timing = timer(ctx, st, S, 50, period(), t => {
          S.timing = null; S.cur.push(t);
          if (S.cur.length === 2) { if (!ctx.results.all().some(r => r.m === S.m)) { just = Date.now(); ctx.results.add({ m: S.m, t1: S.cur[0], t2: S.cur[1], ts: just }); } }
          render();
        });
        render();
      });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() { ctx.watch(null); } };
  }

  /* ============================================================
     12, 13 Sonometer
     ============================================================ */
  function sonometer(R, ctx) {
    const T = R.T, st = R.st;
    const U = .6;                                                     // 1 cm of wire = 0.6 units
    const box = new T.Mesh(new T.BoxGeometry(110 * U, 8, 14), new T.MeshStandardMaterial({ color: 0xb98a5a, roughness: .75 })); box.position.set(0, 4, 0); R.scene.add(box);
    const holes = [-.25, .25].map(f => { const h = new T.Mesh(new T.CircleGeometry(1.6, 20), new T.MeshBasicMaterial({ color: 0x2b1a0e })); h.position.set(f * 40, 4, 7.01); R.scene.add(h); return h; });
    const scTex = R.kit.canvasTex(2048, 64, (g, w) => { g.fillStyle = "#f3e7c6"; g.fillRect(0, 0, w, 64); g.fillStyle = "#1d1d1d"; for (let i = 0; i <= 1000; i++) { const x = 4 + i * (w - 8) / 1000; g.fillRect(x, 0, 1.5, i % 100 === 0 ? 30 : i % 10 === 0 ? 20 : 10); if (i % 100 === 0) { g.font = "bold 20px sans-serif"; g.fillText(String(i / 10), x - 6, 56); } } });
    const sc = new T.Mesh(new T.BoxGeometry(100 * U, .2, 2.4), new T.MeshStandardMaterial({ map: scTex })); sc.position.set(0, 8.1, 4); R.scene.add(sc);
    const wire = new T.Mesh(new T.CylinderGeometry(.06, .06, 112 * U, 8), new T.MeshStandardMaterial({ color: 0xd0d4d8, metalness: .9, roughness: .25 })); wire.rotation.z = Math.PI / 2; wire.position.set(2, 9.6, 0); R.scene.add(wire);
    const pul = new T.Mesh(new T.CylinderGeometry(1.4, 1.4, .8, 20), R.metal); pul.rotation.x = Math.PI / 2; pul.position.set(56 * U + 2, 8.6, 0); R.scene.add(pul);
    const hang = new T.Mesh(new T.CylinderGeometry(.06, .06, 10, 6), new T.MeshStandardMaterial({ color: 0xd0d4d8 })); hang.position.set(56 * U + 3.4, 3.4, 0); R.scene.add(hang);
    const loads = new T.Group(); loads.position.set(56 * U + 3.4, -2.5, 0); R.scene.add(loads);
    const bridges = [0, 1].map(() => { const b = new T.Mesh(new T.ConeGeometry(.9, 1.6, 3), new T.MeshStandardMaterial({ color: 0x3a2a1c })); b.position.y = 8.8; R.scene.add(b); return b; });
    const rider = new T.Mesh(new T.BoxGeometry(.9, .7, .05), new T.MeshStandardMaterial({ color: 0xffffff, side: T.DoubleSide })); R.scene.add(rider);
    const fork = new T.Group(); R.scene.add(fork);
    const fm = new T.MeshStandardMaterial({ color: 0xc8ccd2, metalness: .9, roughness: .25 });
    [-.6, .6].forEach(x => { const p = new T.Mesh(new T.BoxGeometry(.4, 7, .4), fm); p.position.set(x, 4.5, 0); fork.add(p); });
    const stem = new T.Mesh(new T.CylinderGeometry(.25, .25, 3, 8), fm); stem.position.y = -.5; fork.add(stem);
    fork.visible = false;
    st.label("ධ්වනිමානය", new T.Vector3(-26, 12, 0), "tag");
    const so = {
      U, x0: -50 * U,
      setLoad(kg) { while (loads.children.length) R.kit.dispose(loads.children[0]); for (let i = 0; i < Math.round(kg / .5); i++) { const s = new T.Mesh(new T.CylinderGeometry(1.4, 1.4, .7, 20), new T.MeshStandardMaterial({ color: 0x6b7280, metalness: .6 })); s.position.y = -i * .75; loads.add(s); } st.invalidate(); },
      setGap(l, amp, thrown) {
        const c = 0, a = c - l / 2 * U, b = c + l / 2 * U; bridges[0].position.x = a; bridges[1].position.x = b;
        rider.visible = !thrown; rider.position.set(c, 10 + Math.abs(Math.sin(performance.now() / 18)) * amp * .8, 0); rider.rotation.z = Math.sin(performance.now() / 23) * amp * .5;
        st.invalidate();
      },
      fork(on) { fork.visible = on; fork.position.set(14, 8.2, 5); fork.rotation.z = on ? Math.sin(performance.now() / 15) * .01 : 0; st.invalidate(); }
    };
    return so;
  }
  const resAmp = (l, lr, w) => 1 / (1 + Math.pow((l - lr) / w, 2));

  PX.register({ id: "sono12", guide: guide12, build: build12 });
  function build12(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-sono12", null);
    if (!d) { d = { f: [256, 288, 320][Math.floor(Math.random() * 3)], mu: .00072 + rnd(0, .0002), piece: 100 }; PX.store.set("px-sono12", d); }
    const so = sonometer(R, ctx);
    const S = { M: .5, l: 6, fork: false, thrown: false, wire: null };
    const lres = () => Math.sqrt(S.M * 9.81 / d.mu) / (2 * d.f) * 100;          // cm
    camSet(st, { all: { theta: .05, phi: 1.12, dist: st.camera.aspect < .9 ? 92 : 70, target: new T.Vector3(4, 6, 0) }, top: { theta: 0, phi: .7, dist: 34, target: new T.Vector3(0, 9, 2) } }, "all");
    ctx.views([["all", "සියල්ල"], ["top", "සේතු"]], "all", k => st.fly(k === "all" ? { theta: .05, phi: 1.12, dist: st.camera.aspect < .9 ? 92 : 70, target: new T.Vector3(4, 6, 0) } : { theta: 0, phi: .7, dist: 34, target: new T.Vector3(0, 9, 2) }));
    st.tick(() => { const a = S.fork ? resAmp(S.l, lres(), .6) : 0, cross = S.pl != null && (S.pl - lres()) * (S.l - lres()) <= 0 && Math.abs(S.l - S.pl) < 3; S.pl = S.l; if (S.fork && (a > .93 || cross) && !S.thrown) { S.thrown = true; ctx.hint("කඩදාසි අසුන කම්බියෙන් ඉවතට විසි විය! මෙය මූලික අනුනාදය යි.", 2600); render(); } so.setGap(S.l, a, S.thrown); so.fork(S.fork); return true; });
    let just = 0;
    function results() {
      const rows = ctx.results.all().slice().sort((a, b) => a.M - b.M), pts = rows.map(r => [r.M, r.l * r.l]), fit = pts.length >= 3 ? ui.linfit(pts) : null;
      const mu = S.wire ? S.wire.m / 1000 / (S.wire.L / 100) : null;
      return '<div class="px-tbl"><h4>12.1 වගුව' + clearBtn(rows) + "</h4>" + (rows.length ? '<div class="px-tw"><table><thead><tr><th>M / kg</th><th>l / cm</th><th>l² / cm²</th></tr></thead><tbody>' + rows.map(r => "<tr" + (r.ts === just ? ' class="new"' : "") + "><td>" + r.M.toFixed(1) + "</td><td>" + r.l.toFixed(1) + "</td><td>" + (r.l * r.l).toFixed(0) + "</td></tr>").join("") + "</tbody></table></div>" : '<div class="px-empty">M = 0.5 kg සිට 0.5 kg බැගින් වැඩි කරමින් අනුනාද දිග l සොයන්න.</div>') +
        (S.wire ? '<p class="px-tip">කම්බි කැබැල්ලේ දිග = ' + S.wire.L.toFixed(1) + " cm, ස්කන්ධය = " + S.wire.m.toFixed(2) + " g ⇒ m = " + mu.toExponential(3) + " kg m⁻¹</p>" : "") + "</div>" +
        (pts.length >= 2 ? '<div class="px-graph"><h4>l² එදිරියෙන් M</h4><canvas id="pxPlot" width="640" height="440"></canvas>' + (fit ? "<p>අනුක්‍රමණය = " + fit.m.toFixed(0) + " cm² kg⁻¹ = " + (fit.m / 1e4).toExponential(3) + " m² kg⁻¹" + (mu ? ' ⇒ f = [g / (4m × අනුක්‍රමණය)]^½ ⇒ <b class="px-good">f = ' + Math.sqrt(9.81 / (4 * mu * fit.m / 1e4)).toFixed(0) + " Hz</b>" : " — f සඳහා m ද සොයන්න.") + "</p>" : "") + "</div>" : "");
    }
    function render() {
      const h = ui.step(1, 1, "අනුනාද දිග සෙවීම", "ධ්වනිමාන කම්බියෙන් 0.5 kg ආරම්භක භාරයක් එල්ලන්න. සේතු අතර කුඩා පරතරයක් තබා, සේතු අතර කම්බියේ මැදට සැහැල්ලු කඩදාසි අසුන තබන්න. දී ඇති සරසුල කම්පනය කර ධ්වනිමාන පෙට්ටිය මත තබන්න. අසුන කම්බියෙන් ක්ෂණිකව ඉවතට විසි වන තෙක් සේතු දෙක ඈත් කරමින් පරතරය වැඩි කරන්න. මෙලෙස මූලික අනුනාද අවස්ථාව ලබා ගෙන M හා සේතු අතර කම්බියේ දිග l සටහන් කරන්න. M වරකට 0.5 kg බැගින් වැඩි කරමින් තවත් l අගයන් ලබා ගන්න.",
        '<div class="px-readout"><div><small>M</small><b>' + S.M.toFixed(1) + ' kg</b></div><div><small>සේතු අතර දිග l</small><b>' + S.l.toFixed(1) + ' cm</b></div><div><small>අසුන</small><b>' + (S.thrown ? "විසි විය" : "කම්බිය මත") + "</b></div></div>" +
        chips("mk", [.5, 1, 1.5, 2, 2.5, 3, 3.5], S.M, v => v.toFixed(1) + " kg") +
        slider("pxL", "සේතු අතර පරතරය (cm)", 5, 95, .1, S.l, ["5", "95"]) + '<div class="px-row"><button type="button" class="px-btn wide" id="pxLm">◀ 0.1 cm</button><button type="button" class="px-btn wide" id="pxLp">0.1 cm ▶</button></div>' +
        '<div class="px-row"><button type="button" class="px-btn ' + (S.fork ? "warn" : "") + ' wide" id="pxFork">' + (S.fork ? "සරසුල ඉවත් කරන්න" : "සරසුල කම්පනය කර පෙට්ටිය මත තබන්න") + '</button><button type="button" class="px-btn pri wide" id="pxRec">M හා l සටහන් කරන්න</button></div>' +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxWire"' + (S.wire ? " disabled" : "") + ">කම්බි කැබැල්ලේ දිග හා ස්කන්ධය මනින්න</button></div>");
      ctx.pane.innerHTML = h + results(); just = 0; wire(); so.setLoad(S.M);
      const rows = ctx.results.all();
      ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: rows.map(r => [r.M, r.l * r.l]), color: "#1c7ed6", fit: "line" }], xLabel: "M / kg", yLabel: "l² / cm²", xRange: [0, 4] });
    }
    function wire() {
      const pane = ctx.pane; wireClear(ctx, render);
      pane.querySelectorAll("[data-mk]").forEach(b => b.onclick = () => { S.M = +b.dataset.mk; S.thrown = false; S.l = 6; render(); });
      const ls = pane.querySelector("#pxL"); if (ls) ls.oninput = () => { S.l = +ls.value; const r = pane.querySelector(".px-readout"); if (r) r.children[1].querySelector("b").textContent = S.l.toFixed(1) + " cm"; };
      const nudge = dv => { S.l = Math.max(5, Math.min(95, Math.round((S.l + dv) * 10) / 10)); if (ls) ls.value = S.l; const r = pane.querySelector(".px-readout"); if (r) r.children[1].querySelector("b").textContent = S.l.toFixed(1) + " cm"; };
      on(pane, "#pxLm", () => nudge(-.1)); on(pane, "#pxLp", () => nudge(.1));
      on(pane, "#pxFork", () => { S.fork = !S.fork; render(); });
      on(pane, "#pxRec", () => {
        if (!S.thrown) { ctx.hint("අසුන තවම විසි වී නැත. සරසුල කම්පනය කර පරතරය සෙමින් වැඩි කරන්න.", 2800); return; }
        if (ctx.results.all().some(r => r.M === S.M)) { ctx.hint("මෙම M සඳහා පාඨාංකය දැනටමත් ඇත. M 0.5 kg කින් වැඩි කරන්න.", 2600); return; }
        just = Date.now(); ctx.results.add({ M: S.M, l: S.l, ts: just }); S.thrown = false; S.fork = false; render();
      });
      on(pane, "#pxWire", () => { S.wire = { L: d.piece, m: Math.round(d.mu * d.piece / 100 * 1e5) / 100 }; render(); });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  const FORKS = [512, 480, 426.7, 384, 341.3, 320, 288, 256];
  PX.register({ id: "sono13", guide: guide13, build: build13 });
  function build13(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-sono13", null);
    if (!d) { d = { mu: .00072 + rnd(0, .0002) }; PX.store.set("px-sono13", d); }
    const so = sonometer(R, ctx); so.setLoad(2);
    const S = { f: 512, l: 6, fork: false, thrown: false };
    const lres = () => Math.sqrt(2 * 9.81 / d.mu) / (2 * S.f) * 100;
    camSet(st, { all: { theta: .05, phi: 1.12, dist: st.camera.aspect < .9 ? 92 : 70, target: new T.Vector3(4, 6, 0) } }, "all");
    st.tick(() => { const a = S.fork ? resAmp(S.l, lres(), .45) : 0, cross = S.pl != null && (S.pl - lres()) * (S.l - lres()) <= 0 && Math.abs(S.l - S.pl) < 3; S.pl = S.l; if (S.fork && (a > .93 || cross) && !S.thrown) { S.thrown = true; ctx.hint("අසුන විසි විය — මූලික අනුනාදය.", 2400); render(); } so.setGap(S.l, a, S.thrown); so.fork(S.fork); return true; });
    let just = 0;
    function results() {
      const rows = ctx.results.all().slice().sort((a, b) => b.f - a.f), pts = rows.map(r => [1 / r.f, r.l]), fit = pts.length >= 3 ? ui.linfit(pts) : null;
      return '<div class="px-tbl"><h4>13.1 වගුව' + clearBtn(rows) + "</h4>" + (rows.length ? '<div class="px-tw"><table><thead><tr><th>f / Hz</th><th>l / cm</th><th>1/f / 10⁻³ Hz⁻¹</th></tr></thead><tbody>' + rows.map(r => "<tr" + (r.ts === just ? ' class="new"' : "") + "><td>" + r.f + "</td><td>" + r.l.toFixed(1) + "</td><td>" + (1000 / r.f).toFixed(3) + "</td></tr>").join("") + "</tbody></table></div>" : '<div class="px-empty">ඉහළම සංඛ්‍යාතයේ සරසුලේ සිට අවරෝහණ පිළිවෙළට අනුනාද දිග සොයන්න.</div>') + "</div>" +
        (pts.length >= 2 ? '<div class="px-graph"><h4>l එදිරියෙන් 1/f</h4><canvas id="pxPlot" width="640" height="440"></canvas>' + (fit ? "<p>අන්තඃඛණ්ඩය = " + fit.c.toFixed(2) + " cm (≈ 0) ⇒ රේඛාව මූල ලක්ෂ්‍යය හරහා යයි ⇒ <b class=\"px-good\">l ∝ 1/f සම්බන්ධතාව සත්‍යාපනය වේ</b></p>" : "") + "</div>" : "");
    }
    function render() {
      const h = ui.step(1, 1, "එක් එක් සරසුල සඳහා අනුනාද දිග", "ධ්වනිමානයේ කප්පිය හරහා යන කම්බියෙන් 2 kg ආරම්භක භාරයක් එල්ලා ඇත. සේතු අතර කුඩා පරතරයක් තබා අසුන කම්බියේ මැදට තබන්න. කෙටිම අනුනාද දිග ලබා දෙන ඉහළම සංඛ්‍යාතයේ සරසුල තෝරා, එය කම්පනය කර ධ්වනිමාන පෙට්ටිය මත තබා, අසුන කම්බියෙන් විසි වන තෙක් සේතු අතර පරතරය වැඩි කරන්න. සේතු අතර කම්බියේ දිග l සරසුලේ සංඛ්‍යාතය f සමඟ සටහන් කරන්න. සංඛ්‍යාතවල අවරෝහණ පිළිවෙළට සරසුල් තෝරමින් නැවත කරන්න.",
        '<div class="px-readout"><div><small>සරසුල f</small><b>' + S.f + ' Hz</b></div><div><small>සේතු අතර දිග l</small><b id="pxLv">' + S.l.toFixed(1) + ' cm</b></div><div><small>අසුන</small><b>' + (S.thrown ? "විසි විය" : "කම්බිය මත") + "</b></div></div>" +
        chips("f", FORKS, S.f, v => v + " Hz") + slider("pxL", "සේතු අතර පරතරය (cm)", 5, 60, .1, S.l, ["5", "60"]) + '<div class="px-row"><button type="button" class="px-btn wide" id="pxLm">◀ 0.1 cm</button><button type="button" class="px-btn wide" id="pxLp">0.1 cm ▶</button></div>' +
        '<div class="px-row"><button type="button" class="px-btn ' + (S.fork ? "warn" : "") + ' wide" id="pxFork">' + (S.fork ? "සරසුල ඉවත් කරන්න" : "සරසුල කම්පනය කර තබන්න") + '</button><button type="button" class="px-btn pri wide" id="pxRec">f හා l සටහන් කරන්න</button></div>');
      ctx.pane.innerHTML = h + results(); just = 0; wire();
      const rows = ctx.results.all();
      ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: rows.map(r => [1000 / r.f, r.l]), color: "#7048e8", fit: "line" }], xLabel: "1/f / 10⁻³ Hz⁻¹", yLabel: "l / cm", xRange: [0, 4.2], yRange: [0, 40] });
    }
    function wire() {
      const pane = ctx.pane; wireClear(ctx, render);
      pane.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { S.f = +b.dataset.f; S.thrown = false; S.fork = false; S.l = 6; render(); });
      const ls = pane.querySelector("#pxL"), upd = () => { const e = pane.querySelector("#pxLv"); if (e) e.textContent = S.l.toFixed(1) + " cm"; };
      if (ls) ls.oninput = () => { S.l = +ls.value; upd(); };
      const nudge = dv => { S.l = Math.max(5, Math.min(60, Math.round((S.l + dv) * 10) / 10)); if (ls) ls.value = S.l; upd(); };
      on(pane, "#pxLm", () => nudge(-.1)); on(pane, "#pxLp", () => nudge(.1));
      on(pane, "#pxFork", () => { S.fork = !S.fork; render(); });
      on(pane, "#pxRec", () => {
        if (!S.thrown) { ctx.hint("අසුන තවම විසි වී නැත", 2400); return; }
        if (ctx.results.all().some(r => r.f === S.f)) { ctx.hint("මෙම සරසුල සඳහා පාඨාංකය දැනටමත් ඇත", 2400); return; }
        just = Date.now(); ctx.results.add({ f: S.f, l: S.l, ts: just }); S.thrown = false; S.fork = false; render();
      });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     14, 15 Closed resonance tube
     ============================================================ */
  function resTube(R) {
    const T = R.T, st = R.st;
    const jar = R.beaker(0, 0, 0, 4.2, 40, .92, 0xd6ecff);
    const tubeG = new T.Mesh(new T.CylinderGeometry(1.25, 1.25, 55, 24, 1, true), R.glass(.6)); R.scene.add(tubeG);
    const rod = new T.Mesh(new T.CylinderGeometry(.5, .5, 80, 12), R.metal); rod.position.set(-10, 40, -4); R.scene.add(rod);
    const clamp = new T.Mesh(new T.BoxGeometry(9, .6, .6), R.metal); R.scene.add(clamp);
    const sb = new T.Mesh(new T.BoxGeometry(14, .8, 12), R.dark); sb.position.set(-8, .4, -2); R.scene.add(sb);
    const fork = new T.Group(); R.scene.add(fork);
    const fm = new T.MeshStandardMaterial({ color: 0xc8ccd2, metalness: .9, roughness: .25 });
    [-.7, .7].forEach(x => { const p = new T.Mesh(new T.BoxGeometry(.45, 8, .45), fm); p.position.set(x, 5, 0); fork.add(p); });
    const stem = new T.Mesh(new T.CylinderGeometry(.25, .25, 3, 8), fm); stem.position.y = -.4; fork.add(stem); fork.rotation.z = Math.PI / 2;
    fork.visible = false;
    const waves = new T.Mesh(new T.RingGeometry(1.4, 2, 32), new T.MeshBasicMaterial({ color: 0x5a8dff, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false })); waves.rotation.x = -Math.PI / 2; R.scene.add(waves);
    const W = .1 + 40 * .92;                                          // the water surface in the jar (scene units = cm)
    st.label("ජලය සහිත උස භාජනය", new T.Vector3(8, 20, 0), "tag");
    return {
      W,
      set(L, loud, forkOn) {                                          // L = air column length (cm)
        tubeG.position.set(0, W + L - 27.5, 0); clamp.position.set(-5, W + L - 6, -1);
        fork.visible = forkOn; fork.position.set(0, W + L + 1.6, 0); fork.position.x = Math.sin(performance.now() / 12) * .03;
        waves.position.set(0, W + L + .5, 0); waves.material.opacity = forkOn ? .15 + .6 * loud : 0; waves.scale.setScalar(1 + loud * (1 + Math.sin(performance.now() / 60) * .2));
        st.invalidate();
      }
    };
  }
  /** A quiet tone whose volume follows the resonance (Web Audio; only after the student turns it on). */
  function tone() {
    let ac = null, osc = null, gain = null;
    return {
      on(f) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); osc = ac.createOscillator(); gain = ac.createGain(); osc.frequency.value = f; gain.gain.value = 0; osc.connect(gain).connect(ac.destination); osc.start(); } catch (e) { ac = null; } },
      level(x) { if (gain) gain.gain.setTargetAtTime(.02 + .18 * x, ac.currentTime, .05); },
      off() { try { osc && osc.stop(); } catch (e) {} osc = null; gain = null; },
      close() { this.off(); try { ac && ac.close(); } catch (e) {} ac = null; }
    };
  }
  function tubeLab(ctx, opts) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-" + opts.key, null);
    if (!d) { d = { t: 27 + rnd(0, 3), e: .72 + rnd(0, .1) }; d.v = 331.3 + .606 * d.t; PX.store.set("px-" + opts.key, d); }
    const rt = resTube(R), snd = tone();
    const S = { L: 6, fork: false, sound: false, f: opts.f0 };
    const res = () => { const lam = d.v / S.f * 100; return [lam / 4 - d.e, 3 * lam / 4 - d.e]; };
    const loud = () => S.fork ? Math.max(...res().map(r => resAmp(S.L, r, .6))) : 0;
    camSet(st, { all: { theta: .2, phi: 1.3, dist: st.camera.aspect < .9 ? 104 : 80, target: new T.Vector3(0, 38, 0) } }, "all");
    st.tick(() => { const l = loud(); rt.set(S.L, l, S.fork); if (S.sound) snd.level(l); const m = ctx.pane.querySelector("#pxLoud"); if (m) m.style.width = Math.round(l * 100) + "%"; return true; });
    const lv = () => '<div class="px-readout"><div><small>සරසුල f</small><b>' + S.f + ' Hz</b></div><div><small>වායු කඳේ දිග</small><b id="pxLv">' + S.L.toFixed(1) + ' cm</b></div></div><div class="px-prog" style="height:12px;margin:8px 0" title="ශබ්දයේ තීව්‍රතාව"><i id="pxLoud" style="width:0%"></i></div>';
    const controls = () => slider("pxL", "නළය ඉහළට ඔසවන්න — වායු කඳ (cm)", 2, 54, .1, S.L, ["2", "54"]) + '<div class="px-row"><button type="button" class="px-btn wide" id="pxLm">▼ 0.1 cm</button><button type="button" class="px-btn wide" id="pxLp">▲ 0.1 cm</button></div>' +
      '<div class="px-row"><button type="button" class="px-btn ' + (S.fork ? "warn" : "") + ' wide" id="pxFork">' + (S.fork ? "සරසුල ඉවත් කරන්න" : "සරසුල කම්පනය කර නළයට ඉහළින් අල්ලන්න") + '</button><button type="button" class="px-btn wide" id="pxSnd" aria-pressed="' + S.sound + '">' + (S.sound ? "🔊 ශබ්දය" : "🔈 ශබ්දය වාදනය") + "</button></div>";
    const wireBase = (pane, render) => {
      const ls = pane.querySelector("#pxL"), upd = () => { const e = pane.querySelector("#pxLv"); if (e) e.textContent = S.L.toFixed(1) + " cm"; };
      if (ls) ls.oninput = () => { S.L = +ls.value; upd(); };
      const nudge = dv => { S.L = Math.max(2, Math.min(54, Math.round((S.L + dv) * 10) / 10)); if (ls) ls.value = S.L; upd(); };
      on(pane, "#pxLm", () => nudge(-.1)); on(pane, "#pxLp", () => nudge(.1));
      on(pane, "#pxFork", () => { S.fork = !S.fork; if (S.sound) { snd.off(); if (S.fork) snd.on(S.f); } render(); });
      on(pane, "#pxSnd", () => { S.sound = !S.sound; snd.off(); if (S.sound && S.fork) snd.on(S.f); render(); });
    };
    const loudOK = () => loud() > .9;
    return { R, T, st, ui, d, S, res, loudOK, lv, controls, wireBase, snd };
  }

  PX.register({ id: "tube14", guide: guide14, build: build14 });
  function build14(ctx) {
    const L = tubeLab(ctx, { key: "tube14", f0: 512 }), { S, d, ui } = L;
    const rec = PX.store.get("px-tube14-rec", {}); const save = () => PX.store.set("px-tube14-rec", rec);
    function results() {
      if (!rec.l1 && !rec.l2) return "";
      const v = rec.l1 && rec.l2 ? 2 * S.f * (rec.l2 - rec.l1) / 100 : null, e = rec.l1 && rec.l2 ? (rec.l2 - 3 * rec.l1) / 2 : null;
      return '<div class="px-tbl"><h4>14.1 වගුව<button type="button" id="pxClear">මකන්න</button></h4><div class="px-tw"><table><thead><tr><th>f / Hz</th><th>l₁ / cm</th><th>l₂ / cm</th></tr></thead><tbody><tr><td>' + S.f + "</td><td>" + (rec.l1 ? rec.l1.toFixed(1) : "") + "</td><td>" + (rec.l2 ? rec.l2.toFixed(1) : "") + "</td></tr></tbody></table></div>" +
        (v ? '<div class="px-calc">v = 2f(l₂ − l₁) = 2 × ' + S.f + " × (" + rec.l2.toFixed(1) + " − " + rec.l1.toFixed(1) + ') cm ⇒ <b class="px-good">v = ' + v.toFixed(0) + " m s⁻¹</b><br>e = (l₂ − 3l₁)/2 ⇒ <b class=\"px-good\">e = " + e.toFixed(2) + " cm</b><br>" + d.t.toFixed(0) + " °C දී දත්ත පොතේ අගය ≈ " + d.v.toFixed(0) + " m s⁻¹ (අපගමනය " + Math.abs((v - d.v) / d.v * 100).toFixed(1) + "%)</div>" : "") + "</div>";
    }
    function render() {
      const next = !rec.l1 ? "l₁" : !rec.l2 ? "l₂" : null;
      const h = ui.step(1, 1, "මූලික අනුනාදය හා පළමු උපරිතානය", "14.1 රූපයේ පරිදි නළය භාජනයේ ජලයේ ගිල්වා ආධාරකයට සවි කර ඇත. කෙටි වායු කඳක් තබා, කම්පනය වන සරසුල නළයේ ඉහළ කෙළවරට මඳක් ඉහළින් අල්ලා, තීව්‍ර ශබ්දයක් පළමු වරට ඇසෙන තෙක් නළය සරසුල සමඟ ඉහළට ඔසවන්න (මූලික අනුනාදය). මීටර කෝදුවෙන් වායු කඳේ දිග l₁ මනින්න. ඉන් පසු නළය තවදුරටත් ඔසවා ඊළඟ අනුනාද අවස්ථාව (පළමු උපරිතානය) ලබා ගෙන අදාළ දිග l₂ මනින්න.",
        L.lv() + L.controls() + (next ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">' + next + " ලෙස සටහන් කරන්න</button></div>" : '<p class="px-tip">✓ l₁ හා l₂ ලබා ගෙන ඇත.</p>'));
      ctx.pane.innerHTML = h + results(); wire();
    }
    function wire() {
      const pane = ctx.pane; L.wireBase(pane, render);
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("පාඨාංක මකන්නද?")) { delete rec.l1; delete rec.l2; save(); ctx.results.clear(); render(); } });
      on(pane, "#pxRec", () => {
        if (!S.fork) { ctx.hint("පළමුව සරසුල කම්පනය කර නළයට ඉහළින් අල්ලන්න", 2400); return; }
        if (!L.loudOK()) { ctx.hint("තීව්‍ර ශබ්දය (අනුනාදය) තවම නැත. නළය සෙමින් ඔසවන්න.", 2600); return; }
        const r = L.res(), k = !rec.l1 ? 0 : 1;
        if (Math.abs(S.L - r[k]) > 2.5) { ctx.hint(k === 0 ? "මෙය මූලික අනුනාදය නොවේ. කෙටි වායු කඳක සිට පළමු තීව්‍ර ශබ්දය සොයන්න." : "මෙය පළමු උපරිතානය නොවේ; නළය තවදුරටත් ඔසවන්න.", 3000); return; }
        rec[k ? "l2" : "l1"] = S.L; save(); ctx.results.add({ k, l: S.L, ts: Date.now() }); render();
      });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() { L.snd.close(); } };
  }

  PX.register({ id: "tube15", guide: guide15, build: build15 });
  function build15(ctx) {
    const L = tubeLab(ctx, { key: "tube15", f0: 512 }), { S, d, ui } = L;
    let just = 0;
    function results() {
      const rows = ctx.results.all().slice().sort((a, b) => b.f - a.f), pts = rows.map(r => [1000 / r.f, r.l]), fit = pts.length >= 3 ? ui.linfit(pts) : null;
      return '<div class="px-tbl"><h4>15.1 වගුව' + clearBtn(rows) + "</h4>" + (rows.length ? '<div class="px-tw"><table><thead><tr><th>f / Hz</th><th>l / cm</th><th>1/f / 10⁻³ Hz⁻¹</th></tr></thead><tbody>' + rows.map(r => "<tr" + (r.ts === just ? ' class="new"' : "") + "><td>" + r.f + "</td><td>" + r.l.toFixed(1) + "</td><td>" + (1000 / r.f).toFixed(3) + "</td></tr>").join("") + "</tbody></table></div>" : '<div class="px-empty">ඉහළම සංඛ්‍යාතයේ සිට සරසුල් පහක් පමණ සඳහා මූලික අනුනාද දිග l සොයන්න.</div>') + "</div>" +
        (pts.length >= 2 ? '<div class="px-graph"><h4>l එදිරියෙන් 1/f</h4><canvas id="pxPlot" width="640" height="440"></canvas>' + (fit ? "<p>අනුක්‍රමණය = " + fit.m.toFixed(1) + " cm × 10³ Hz = v/4 ⇒ <b class=\"px-good\">v = 4 × අනුක්‍රමණය = " + (4 * fit.m * 1000 / 100).toFixed(0) + " m s⁻¹</b>; y අන්තඃඛණ්ඩය = " + fit.c.toFixed(2) + " cm = −e ⇒ <b class=\"px-good\">e = " + (-fit.c).toFixed(2) + " cm</b></p>" : "") + "</div>" : "");
    }
    function render() {
      const h = ui.step(1, 1, "එක් එක් සරසුල සඳහා මූලික අනුනාදය", "15.1 රූපයේ පරිදි කුඩා වායු කඳක් ඉතිරි වන සේ නළය භාජනයේ ජලයේ සිරස්ව ගිල්වා ආධාරකයට සවි කර ඇත. කට්ටලයේ ඉහළම සංඛ්‍යාතයේ සරසුල තෝරා කම්පනය කර නළයේ විවෘත කෙළවරට මඳක් ඉහළින් අල්ලන්න. ශබ්දය පළමු වරට තීව්‍ර වන (මූලික අනුනාදය) තෙක් නළය හා සරසුල එකට ඔසවන්න. නළයේ ජල මට්ටමට ඉහළින් වායු කඳේ දිග l මැන සරසුලේ සංඛ්‍යාතය f සමඟ සටහන් කරන්න. සංඛ්‍යාතවල අවරෝහණ පිළිවෙළට අනෙක් සරසුල් තෝරා නැවත කරන්න.",
        L.lv() + chips("f", FORKS, S.f, v => v + " Hz") + L.controls() + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">f හා l සටහන් කරන්න</button></div>');
      ctx.pane.innerHTML = h + results(); just = 0; wire();
      const rows = ctx.results.all();
      ui.plot(ctx.pane.querySelector("#pxPlot"), { series: [{ pts: rows.map(r => [1000 / r.f, r.l]), color: "#1c7ed6", fit: "line" }], xLabel: "1/f / 10⁻³ Hz⁻¹", yLabel: "l / cm", xRange: [0, 4.2], yRange: [-2, 36] });
    }
    function wire() {
      const pane = ctx.pane; L.wireBase(pane, render); wireClear(ctx, render);
      pane.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { S.f = +b.dataset.f; S.fork = false; L.snd.off(); S.L = 6; render(); });
      on(pane, "#pxRec", () => {
        if (!S.fork || !L.loudOK()) { ctx.hint("සරසුල කම්පනය කර තීව්‍ර ශබ්දය ඇසෙන තෙක් නළය ඔසවන්න", 2600); return; }
        if (Math.abs(S.L - L.res()[0]) > 2.5) { ctx.hint("මෙය මූලික අනුනාදය නොවේ. කෙටි වායු කඳක සිට පළමු තීව්‍ර ශබ්දය සොයන්න.", 3000); return; }
        if (ctx.results.all().some(r => r.f === S.f)) { ctx.hint("මෙම සරසුල සඳහා පාඨාංකය දැනටමත් ඇත", 2400); return; }
        just = Date.now(); ctx.results.add({ f: S.f, l: S.L, ts: just }); S.fork = false; L.snd.off(); render();
      });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() { L.snd.close(); } };
  }

  /* ============================================================
     Guides (NIE A/L Physics Practical Handbook, Experiments 10–15), in Sinhala
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) භෞතික විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  function guide10() {
    return SRC + "10</div><h3>සරල අවලම්බය භාවිතයෙන් ගුරුත්වජ ත්වරණය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>සරල අවලම්බයක්, මීටර කෝදුවක්, විරාම ඝටිකාවක්, ස්ථානගත කිරීමේ අල්පෙනෙත්තක් සහ මැදින් සිරස්ව කපන ලද කිරලක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>සරල අවලම්බයේ දෝලන දිග l හා දෝලන ආවර්ත කාලය T නම්,</p><div class=\"eq\">T = 2π√(l/g) &nbsp;⇒&nbsp; T² = (4π²/g) l</div><p>l ට එදිරිව T² ප්‍රස්තාරයේ අනුක්‍රමණය = 4π²/g ⇒ g = 4π² / (අනුක්‍රමණය)</p>" +
      "<h4>ක්‍රමය</h4><p>අවලම්බ තන්තුව කිරල හරහා යවා අවලම්බය ආධාරකයකින් එල්ලන්න. එල්ලුම් ලක්ෂ්‍යයේ සිට අවලම්බ ගෝලයේ කේන්ද්‍රය දක්වා අවලම්බයේ දෝලන දිග l මනින්න. l හි අගය සටහන් කර, අවලම්බ ගෝලයේ පථයේ පහළම ලක්ෂ්‍යයට ආසන්නව එයට සිරස්ව පහළින් ස්ථානගත කිරීමේ අල්පෙනෙත්ත සවි කරන්න. ගෝලය සිරසට කුඩා කෝණයකින් (5° හෝ 6°) නැඹුරු වන තෙක් පැත්තකට ඇද නිදහස් කර සිරස් තලයක දෝලනය වීමට සලස්වන්න; විරාම ඝටිකාව භාවිතයෙන් දෝලන 25 ක කාලය මනින්න. කාලය සටහන් කර, l = 40 cm පමණ සිට ආරම්භ කර l හි අගය වරකට 10 cm බැගින් වැඩි කරමින් පරීක්ෂණය නැවත කරන්න. පාඨාංක හයක් පමණ ලබා ගෙන 10.1 වගුවේ ඇතුළත් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>l (cm)</th><td></td></tr><tr><th>දෝලන 25 ක කාලය (s) (i), (ii)</th><td></td></tr><tr><th>T (s)</th><td></td></tr><tr><th>T² (s²)</th><td></td></tr></table><p>l ට එදිරිව T² ප්‍රස්තාරගත කර ප්‍රස්තාරයේ අනුක්‍රමණය ගණනය කරන්න. සිද්ධාන්තයේ පැහැදිලි කළ පරිදි g හි අගය ගණනය කරන්න.</p>" +
      "<h4>ප්‍රතිඵලය</h4><p>පරීක්ෂණයේ ප්‍රතිඵලවලින් නිර්ණය කළ g හි අගය ගුරුත්වජ ත්වරණය ලෙස නිගමනය කරන්න.</p><h4>සාකච්ඡාව</h4><p>ශ්‍රී ලංකාවේ g හි අගය 9.78 m s⁻² බව සලකා, ඔබේ පරීක්ෂණයෙන් ලැබුණු අගයේ ප්‍රතිශත දෝෂය සොයන්න.</p>" +
      "<h4>සටහන</h4><p>විරාම ඝටිකාවේ කුඩාම මිනුමට අනුව මිනුමේ ප්‍රතිශත දෝෂය 1% වන සේ දෝලන ගණන තෝරන්න. T = 2π√(l/g) සූත්‍රය වලංගු වන්නේ දෝලන කෝණය කුඩා වන විට පමණි. ගෝලය කුඩා කෝණයකින් දෝලනය කරන විට දෝලන සිරස් තලයක සිදු වන සේ සැලකිලිමත් වන්න; එසේ නොවුවහොත් චලිතය ආසන්න වශයෙන් ඉලිප්සීය විය හැකි ය. අවලම්බ ගෝලය ස්ථානගත කිරීමේ අල්පෙනෙත්ත පසු කරන විට විරාම ඝටිකාව ක්‍රියාත්මක කිරීමට අවරෝහණ පිළිවෙළින් ගණන් කිරීම ආරම්භ කරන්න: උදා. 3, 2, 1, 0, 1, 2, ...., 25. ගෝලය අල්පෙනෙත්ත පසු කරන විට 3 සිට ගණන් කිරීම ආරම්භ කර “0” කියන විට විරාම ඝටිකාව ක්‍රියාත්මක කරන්න. ඝටිකාව ක්‍රියාත්මක කරන අය මෙම රිද්මයට හුරු වූ විට පුද්ගල දෝෂය අවම වේ.</p>";
  }
  function guide11() {
    return SRC + "11</div><h3>හෙලික්සීය දුන්නකින් අවලම්බනය කර ඇති වස්තුවක ස්කන්ධය හා දෝලන කාලාවර්තය අතර සම්බන්ධතාව සත්‍යාපනය කිරීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>හෙලික්සීය දුන්නක්, 50 g භාර කට්ටලයක්, විරාම ඝටිකාවක්, ස්ථානගත කිරීමේ අල්පෙනෙත්තක් සහ ආධාරකයක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>එල්ලා ඇති ස්කන්ධය m, දුන්නේ දුනු නියතය k හා දෝලන ආවර්ත කාලය T නම්,</p><div class=\"eq\">T = 2π√(m/k) &nbsp;⇒&nbsp; T² = (4π²/k) m</div><p>m ට එදිරිව T² ප්‍රස්තාරය මූල ලක්ෂ්‍යය හරහා යන සරල රේඛාවක් නම් T² ∝ m සම්බන්ධතාව සත්‍යාපනය වේ.</p>" +
      "<h4>ක්‍රමය</h4><p>11.1 රූපයේ පරිදි හෙලික්සීය දුන්න ස්ථාවර ආධාරකයකින් සිරස්ව එල්ලා, දුන්නේ පහළ කෙළවරින් භාර කට්ටලයේ ආරම්භක භාරය (අඳුරු කොටස) එල්ලන්න. දුන්නේ කෙළවරට දර්ශකයක් තිරස්ව සවි කරන්න. දුන්න නිශ්චලව ඇති විට, 11.1 රූපයේ පරිදි එහි දෝලන පථයට ආසන්නව දර්ශකයට එක් පෙළට ස්ථානගත කිරීමේ අල්පෙනෙත්ත ආධාරකයට සවි කරන්න. එල්ලා ඇති භාරය මඳක් පහළට ඇද නිදහස් කර සිරස් තලයක දෝලනය වීමට සලස්වන්න. විරාම ඝටිකාව භාවිතයෙන් දෝලන 50 ක කාලය මනින්න. මෙම මිනුම නැවත ලබා ගන්න. m වැඩි කරමින් m හි අගයන් හයක් පමණ සඳහා පරීක්ෂණය නැවත කර අගයන් 11.1 වගුවේ සටහන් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>m (g)</th><td></td></tr><tr><th>දෝලන 50 ක කාලය (s) (i), (ii)</th><td></td></tr><tr><th>T (s)</th><td></td></tr><tr><th>T² (s²)</th><td></td></tr></table><p>m ට එදිරිව T² ප්‍රස්තාරගත කරන්න.</p>" +
      "<h4>නිගමනය</h4><p>m ට එදිරිව T² ප්‍රස්තාරයේ හැඩය භාවිතයෙන් හෙලික්සීය දුන්නේ ස්කන්ධය හා ආවර්ත කාලය අතර සම්බන්ධතාව සත්‍යාපනය කරන්න.</p>" +
      "<h4>සටහන</h4><p>විරාම ඝටිකාවේ කුඩාම මිනුම හා හෙලික්සීය දුන්නේ දෘඪතාව අනුව ලැබෙන මිනුමේ ප්‍රතිශත දෝෂය 1% වන සේ දෝලන ගණන තෝරන්න. T = 2π√(m/k) සූත්‍රය වලංගු වන්නේ විස්ථාපනය කුඩා වන විට පමණි.</p>";
  }
  function guide12() {
    return SRC + "12</div><h3>ධ්වනිමානය භාවිතයෙන් සරසුලක සංඛ්‍යාතය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>ධ්වනිමානයක්, සංඛ්‍යාතය නොදන්නා සරසුලක්, 0.5 kg භාර කට්ටලයක්, සැහැල්ලු කඩදාසි අසුනක්, ධ්වනිමාන කම්බි කැබැල්ලක්, මීටර කෝදුවක් සහ ත්‍රිදණ්ඩ තුලාවක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>අනුනාද සංඛ්‍යාතය f, අනුනාද දිග l, ආතතිය T හා ධ්වනිමාන කම්බියේ ඒකක දිගක ස්කන්ධය m නම්,</p><div class=\"eq\">f = (1/2l)√(T/m)</div><p>ධ්වනිමාන කම්බියෙන් එල්ලා ඇති ස්කන්ධය M නම් T = Mg, එබැවින්</p><div class=\"eq\">f = (1/2l)√(Mg/m) &nbsp;⇒&nbsp; l² = (g / 4f²m) M</div><p>M ට එදිරිව l² ප්‍රස්තාරයේ අනුක්‍රමණය = g / 4f²m ⇒ f = [g / (4m × අනුක්‍රමණය)]^½</p>" +
      "<h4>ක්‍රමය</h4><p>කප්පිය හරහා යන ධ්වනිමාන කම්බියෙන් 0.5 kg ආරම්භක භාරයක් එල්ලන්න. සේතු අතර කුඩා පරතරයක් ඇති වන සේ සේතු සකසා, සේතු මත කම්බියේ මැදට සැහැල්ලු කඩදාසි අසුන තබන්න. දී ඇති සරසුල කම්පනය කර ධ්වනිමානය මත තබන්න. අසුන කම්බියෙන් ක්ෂණිකව ඉවතට විසි වන තෙක් පරතරය වැඩි කිරීමට සේතු දෙක ඈත් කරන්න. මෙලෙස මූලික අනුනාද අවස්ථාව ලබා ගෙන, එල්ලා ඇති ස්කන්ධයේ අගය M හා සේතු අතර ධ්වනිමාන කම්බියේ දිග l සටහන් කරන්න.</p><p>M හි අගය වරකට 0.5 kg බැගින් වැඩි කරමින් පරීක්ෂණය නැවත කර l හි අදාළ අගයන් හයක් පමණ ලබා ගන්න. පාඨාංක 12.1 වගුවේ සටහන් කරන්න. m (කම්බියේ ඒකක දිගක ස්කන්ධය) නිර්ණය කිරීමට ධ්වනිමාන කම්බි කැබැල්ලේ දිග මීටර කෝදුවෙන් ද එහි ස්කන්ධය ත්‍රිදණ්ඩ තුලාවෙන් ද මනින්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>M (kg)</th><td></td></tr><tr><th>l (cm)</th><td></td></tr><tr><th>l² (cm²)</th><td></td></tr></table><p>කම්බි කැබැල්ලේ දිග = ...... cm; කම්බි කැබැල්ලේ ස්කන්ධය = ...... g. M ට එදිරිව l² ප්‍රස්තාරගත කර අනුක්‍රමණය ගණනය කරන්න. m හි අගය ගණනය කරන්න. සිද්ධාන්තයේ පැහැදිලි කළ පරිදි f හි අගය ගණනය කරන්න.</p>" +
      "<h4>ප්‍රතිඵලය</h4><p>පරීක්ෂණයේ ප්‍රතිඵල භාවිතයෙන් සරසුලේ සංඛ්‍යාතය සොයන්න.</p>" +
      "<h4>සටහන</h4><p>කම්පනය වන සරසුල පෙට්ටියේ සේතු අතර මධ්‍ය ලක්ෂ්‍යයට ආසන්නව තැබූ විට ශක්ති සම්ප්‍රේෂණය හොඳින් සිදු වන අතර අනුනාදය ලබා ගැනීම පහසු වේ. ධ්වනිමාන කම්බිය හා කම්පනය වන සරසුල අතර අනුනාදය ලබා ගැනීමට පහත ක්‍රම ද භාවිත කළ හැකි ය. (i) ඇසීමෙන් ස්වර කිරීම — සරසුල හා සේතු අතර කම්බි කොටස එකට කම්පනය කරමින්, කුඩා අගයක සිට සේතු අතර පරතරය වැඩි කර ශබ්ද දෙක ස්වරයට පැමිණෙන තෙක් සකසන්න. (ii) ගැසුම් භාවිතයෙන් ස්වර කිරීම — සරසුල හා සේතු අතර කම්බිය එකට කම්පනය කර, කුඩා අගයක සිට පරතරය වැඩි කරමින් ගැසුම් ඇසෙන තෙක් සකසා, ඉන් පසු ගැසුම් අතුරුදහන් වන තෙක් පරතරය තවදුරටත් සකසන්න; එය අනුනාදය පෙන්වයි.</p>";
  }
  function guide13() {
    return SRC + "13</div><h3>ධ්වනිමානය භාවිතයෙන් ඇදි කම්බියක සංඛ්‍යාතය සහ කම්පන දිග අතර සම්බන්ධතාව සත්‍යාපනය කිරීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>ධ්වනිමානයක්, සරසුල් කට්ටලයක්, 2 kg භාරයක් සහ සැහැල්ලු කඩදාසි අසුනක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>කම්බියේ අනුනාද සංඛ්‍යාතය f, අනුනාද දිග l, ආතතිය T හා කම්බියේ ඒකක දිගක ස්කන්ධය m නම්,</p><div class=\"eq\">f = (1/2l)√(T/m) &nbsp;⇒&nbsp; l = (½√(T/m)) (1/f)</div><p>1/f ට එදිරිව l ප්‍රස්තාරය මූල ලක්ෂ්‍යය හරහා යන සරල රේඛාවක් නම් l ∝ 1/f සම්බන්ධතාව සත්‍යාපනය වේ.</p>" +
      "<h4>ක්‍රමය</h4><p>ධ්වනිමානයට සවි කළ කප්පිය හරහා යන කම්බියෙන් 2 kg ආරම්භක භාරයක් එල්ලන්න. සේතු අතර කුඩා පරතරයක් ඇති වන සේ සකසා සේතු අතර කම්බියේ මැදට කඩදාසි අසුන තබන්න. කෙටිම අනුනාද දිග ලබා දෙන නිසා ඉහළම සංඛ්‍යාතයේ සරසුල තෝරන්න. මෙම සරසුල කම්පනය කර ධ්වනිමාන පෙට්ටිය මත අල්ලන්න. ඊළඟට අසුන කම්බියෙන් විසි වන තෙක් සේතු අතර පරතරය වැඩි කරන්න. සේතු අතර කම්බියේ දිග l මැන සරසුලේ සංඛ්‍යාතය f සමඟ සටහන් කරන්න. සංඛ්‍යාතවල අවරෝහණ පිළිවෙළට සරසුල් තෝරමින් ක්‍රියාවලිය නැවත කර f හා අදාළ l අගයන් කුලක හයක් පමණ ලබා ගන්න. පාඨාංක 13.1 වගුවේ ඇතුළත් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>f (Hz)</th><td></td></tr><tr><th>l (cm)</th><td></td></tr><tr><th>1/f (Hz⁻¹)</th><td></td></tr></table><p>1/f ට එදිරිව l ප්‍රස්තාරගත කරන්න.</p>" +
      "<h4>ප්‍රතිඵලය</h4><p>ඔබේ ප්‍රස්තාරයේ හැඩයට අනුව කම්බියේ සංඛ්‍යාතය හා එහි කම්පන දිග අතර සම්බන්ධතාව සත්‍යාපනය කරන්න.</p><h4>සටහන</h4><p>අනුනාදය නිවැරදිව ලබා ගැනීමට 12 වන පරීක්ෂණයේ සඳහන් ක්‍රමවේදය අනුගමනය කරන්න.</p>";
  }
  function guide14() {
    return SRC + "14</div><h3>සංවෘත නළයක් හා එක් සරසුලක් භාවිතයෙන් වාතයේ ධ්වනි ප්‍රවේගය සහ නළයේ ආන්ත ශෝධනය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>විෂ්කම්භය 2.5 cm පමණ හා දිග 50 cm පමණ වූ නළයක්, සංඛ්‍යාතය දන්නා සරසුලක්, මීටර කෝදුවක්, උස භාජනයක් සහ ආධාරකයක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>සංවෘත නළයක් මූලික තානයෙන් අනුනාද වන විට තරංගයේ තරංග ආයාමය λ, නළයේ අනුනාද දිග l₁ හා නළයේ ආන්ත ශෝධනය e නම්,</p><div class=\"eq\">λ/4 = l₁ + e</div><p>ධ්වනි ප්‍රවේගය v හා මූලික තානයේ සංඛ්‍යාතය f නම් v = fλ, එබැවින් v = 4f(l₁ + e) ...... (1). පළමු උපරිතානයේ අනුනාද දිග l₂ නම් 3λ/4 = l₂ + e, එබැවින් v = (4/3)f(l₂ + e) ...... (2).</p><div class=\"eq\">(1) හා (2) න් v = 2f(l₂ − l₁) &nbsp;·&nbsp; e = (l₂ − 3l₁)/2</div>" +
      "<h4>ක්‍රමය</h4><p>14.1 රූපයේ පරිදි භාජනයේ ඇති ජලයේ නළය ගිල්වා ආධාරකයට සවි කරන්න. නළයේ කෙටි වායු කඳක් ඇති වන සේ සකසා, කම්පනය වන සරසුල නළයේ ඉහළ කෙළවරට මඳක් ඉහළින් අල්ලා, තීව්‍ර ශබ්දයක් පළමු වරට ඇසෙන (මූලික අනුනාදය පෙන්වන) තෙක් නළය සරසුල සමඟ ඉහළට ඔසවන්න. මීටර කෝදුව භාවිතයෙන් වායු කඳේ දිග l₁ මනින්න. කම්පනය වන සරසුල නැවත නළයට ඉහළින් අල්ලා, ඊළඟ අනුනාද අවස්ථාව (පළමු උපරිතානය) ලබා ගැනීමට නළය තවදුරටත් ඔසවන්න. අදාළ වායු කඳේ දිග l₂ මැන මෙම පාඨාංක 14.1 වගුවේ ඇතුළත් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>සරසුලේ සංඛ්‍යාතය f (Hz)</th><th>l₁ (cm)</th><th>l₂ (cm)</th></tr><tr><td></td><td></td><td></td></tr></table><p>සිද්ධාන්තයේ පැහැදිලි කළ පරිදි වාතයේ ධ්වනි ප්‍රවේගය (v) හා නළයේ ආන්ත ශෝධනය (e) ගණනය කරන්න.</p>" +
      "<h4>නිගමනය</h4><p>ඔබේ ගණනයට අනුව වාතයේ ධ්වනි ප්‍රවේගයේ හා ආන්ත ශෝධනයේ අගයන් නිගමනය කරන්න.</p><h4>සාකච්ඡාව</h4><p>පවතින උෂ්ණත්වයේ දී ධ්වනි ප්‍රවේගය දත්ත පොතකින් ලබා ගෙන, පරීක්ෂණයෙන් ලැබුණු අගය සමඟ එහි අපගමනය සාකච්ඡා කරන්න.</p>" +
      '<p class="warn">සටහන: 512 Hz සරසුලක පළමු උපරිතානය සඳහා වායු කඳ 50 cm ඉක්මවිය හැකි නිසා මෙම පරීක්ෂණාගාරයේ නළය 55 cm පමණ දිගු ය.</p>';
  }
  function guide15() {
    return SRC + "15</div><h3>සංවෘත නළයක් හා සරසුල් කට්ටලයක් භාවිතයෙන් වාතයේ ධ්වනි ප්‍රවේගය සහ නළයේ ආන්ත ශෝධනය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>විෂ්කම්භය 2.5 cm පමණ හා දිග 50 cm පමණ වූ නළයක්, සංඛ්‍යාත දන්නා සරසුල් කට්ටලයක්, අර්ධ මීටර කෝදුවක්, උස භාජනයක් සහ ආධාරකයක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>සංවෘත නළයක් මූලික තානයෙන් අනුනාද වන විට තරංග ආයාමය λ, අනුනාද වායු කඳේ දිග l හා ආන්ත ශෝධනය e නම් l + e = λ/4. වාතයේ ධ්වනි ප්‍රවේගය v හා මූලික තානයේ සංඛ්‍යාතය f නම් λ = v/f, එබැවින්</p><div class=\"eq\">l = (v/4)(1/f) − e</div><p>1/f ට එදිරිව l ප්‍රස්තාරයේ අනුක්‍රමණය = v/4 ⇒ v = අනුක්‍රමණය × 4; අන්තඃඛණ්ඩය = −e (e = අන්තඃඛණ්ඩයේ විශාලත්වය).</p>" +
      "<h4>ක්‍රමය</h4><p>15.1 රූපයේ පරිදි කුඩා වායු කඳක් ඉතිරි කරමින් භාජනයේ ජලයේ නළය සිරස්ව ගිල්වා ආධාරකයට සවි කරන්න. කට්ටලයෙන් ඉහළම සංඛ්‍යාතයේ සරසුල තෝරා, කම්පනය කර නළයේ විවෘත කෙළවරට මඳක් ඉහළින් අල්ලන්න. ඉන් පසු මූලික අනුනාදය පෙන්වමින් පළමු වරට තීව්‍ර ශබ්දයක් ඇසෙන තෙක් නළය හා සරසුල එකට ඔසවන්න. නළයේ ජල මට්ටමට ඉහළින් ඇති වායු කඳේ දිග l මැන සරසුලේ සංඛ්‍යාතය f සමඟ සටහන් කරන්න. සංඛ්‍යාතවල අවරෝහණ පිළිවෙළට අනෙක් සරසුල් තෝරමින්, ඉහත පරිදි සරසුලේ සංඛ්‍යාතය f ට අදාළ මූලික අනුනාද දිග l ලබා ගෙන, කුලක පහක් පමණ ලබා ගත් පසු 15.1 වගුවේ සටහන් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>f (Hz)</th><td></td></tr><tr><th>l (cm)</th><td></td></tr><tr><th>1/f (Hz⁻¹)</th><td></td></tr></table><p>1/f ට එදිරිව l ප්‍රස්තාරගත කර ප්‍රස්තාරයේ අනුක්‍රමණය ගණනය කරන්න. y අක්ෂය මත අන්තඃඛණ්ඩය ද ලබා ගන්න. සිද්ධාන්තයේ පැහැදිලි කළ පරිදි අනුක්‍රමණයෙන් හා අන්තඃඛණ්ඩයෙන් වාතයේ ධ්වනි ප්‍රවේගය හා නළයේ ආන්ත ශෝධනය ගණනය කරන්න.</p>" +
      "<h4>නිගමනය</h4><p>ඔබ ගණනය කළ වාතයේ ධ්වනි ප්‍රවේගයේ හා නළයේ ආන්ත ශෝධනයේ අගයන් නිගමනය කරන්න.</p><h4>සාකච්ඡාව</h4><p>14 වන පරීක්ෂණයේ දී මෙන් සාකච්ඡාව කරන්න.</p>";
  }
})();
