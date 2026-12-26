/* Lumen Practicals · Physics · Experiments 40–42 (NIE A/L Physics Practical Handbook)
   40: Surface tension of water with a microscope slide on a balance, 2(a + b)T = mg.
   41: Surface tension of water by capillary rise, 2T/r = hρg.
   42: Surface tension of a liquid by Jaeger's method, (h₂ρ₂ − h₁ρ₁)g = 2T/r.
   Uses PX.heatKit (bench) and PX.mechKit (travelling microscope) from px-heat.js and px-mech.js. */
(function () {
  "use strict";
  const PX = window.PX, K = PX.heatKit, M = PX.mechKit;
  const { room, slider, on, rnd } = K;
  const G = M.G;
  const Tw = t => .0757 - 1.6e-4 * t;                                     // surface tension of water at t °C (N m⁻¹)
  /** A pin seen in the microscope: a shank and a short conical point whose apex is at y (the shank lies on the far side). */
  const needle = (g, cx, y, P, H) => { const s = -1, w = .012 * P, c = .05 * P; g.fillStyle = "#59606a"; g.beginPath(); g.moveTo(cx, y); g.lineTo(cx - w, y - s * c); g.lineTo(cx - w, y - s * 2 * H); g.lineTo(cx + w, y - s * 2 * H); g.lineTo(cx + w, y - s * c); g.closePath(); g.fill(); };
  const fineRow = (m, p, a, b) => '<div class="px-row"><button type="button" class="px-btn wide" id="' + m + '">' + a + '</button><button type="button" class="px-btn wide" id="' + p + '">' + b + "</button></div>";
  const washUI = (S) => '<div class="px-chips">' + ["තනුක NaOH", "තනුක HNO₃", "ජලය"].map((n, i) => '<button type="button" class="px-chip" data-w="' + i + '" aria-pressed="' + (S.wash > i) + '"' + (S.wash !== i ? " disabled" : "") + ">" + (i + 1) + ". " + n + (S.wash > i ? " ✓" : "") + "</button>").join("") + "</div>";
  const camSet = (st, VIEWS, first) => { const o = st.orbit; o.minDist = 8; o.maxDist = 200; o.panLimit = 40; Object.assign(o, VIEWS[first]); o.target.copy(VIEWS[first].target); o.apply(); st.panCenter = VIEWS[first].target.clone(); };
  /** A screw lab jack (adjustable bench) whose top is at height y. */
  function jack(R, x, z) {
    const T = R.T, g = new T.Group(); g.position.set(x, 0, z); R.scene.add(g);
    const base = new T.Mesh(new T.BoxGeometry(12, .8, 10), R.metal); base.position.y = .4; g.add(base);
    const top = new T.Mesh(new T.BoxGeometry(12, .8, 10), R.metal); g.add(top);
    // scissor arms on both sides, joined by cross rods, with the screw and its knob through the middle
    const L = 9.6, arms = [], pins = [], pinG = new T.CylinderGeometry(.24, .24, 9, 16), armG = new T.BoxGeometry(L + .8, .8, .3);
    [-4, 4].forEach(z => [-1, 1].forEach(s => { const a = new T.Mesh(armG, R.dark); a.position.z = z + s * .18; a.userData.s = s; g.add(a); arms.push(a); }));
    for (let i = 0; i < 5; i++) { const p = new T.Mesh(pinG, R.metal); p.rotation.x = Math.PI / 2; g.add(p); pins.push(p); }
    const screw = new T.Mesh(new T.CylinderGeometry(.22, .22, 13, 16), R.metal); screw.rotation.z = Math.PI / 2; g.add(screw);
    const knob = new T.Mesh(new T.CylinderGeometry(1, 1, .9, 14), R.dark); knob.rotation.z = Math.PI / 2; g.add(knob);
    return { g, set(y) {
      top.position.y = y - .4; const h = Math.max(.3, y - 1.9), a = Math.asin(Math.min(.98, h / L)), hw = Math.cos(a) * L / 2, m = .95 + h / 2;
      arms.forEach(o => { o.position.y = m; o.rotation.z = o.userData.s * a; });
      [[-hw, .95], [hw, .95], [-hw, .95 + h], [hw, .95 + h], [0, m]].forEach((q, i) => pins[i].position.set(q[0], q[1], 0));
      screw.position.set(1, m, 0); knob.position.set(7.8, m, 0); R.st.invalidate();
    } };
  }

  /* ============================================================
     40 Surface tension with a microscope slide
     ============================================================ */
  PX.register({ id: "slide40", guide: guide40, build: build40 });

  function build40(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-slide40", null);
    if (!d) { d = { a: 7.55 + rnd(0, .1), b: .108 + rnd(0, .012), t: 27 + rnd(0, 3) }; PX.store.set("px-slide40", d); }
    const Tt = Tw(d.t) * (1 + rnd(-.01, .01));
    const pull = () => 2 * (d.a + d.b) / 100 * Tt / G * 1000;                    // grams the film pulls down
    const S = { wash: 0, hung: false, jy: 6, m: 0, aR: [], bR: [] };
    const SLIDE_Y = 16;
    // the balance: pillar, beam, pointer and scale, a hanger for the slide and a pan for the weights
    const pil = new T.Mesh(new T.CylinderGeometry(.8, 1, 30, 16), R.metal); pil.position.set(0, 15, -1.4); R.scene.add(pil);
    const bb = new T.Mesh(new T.BoxGeometry(14, 1, 10), R.dark); bb.position.set(0, .5, -1.4); R.scene.add(bb);
    const beam = new T.Group(); beam.position.set(0, 31, 0); R.scene.add(beam);
    const bm = new T.Mesh(new T.BoxGeometry(34, .7, .7), new T.MeshStandardMaterial({ color: 0xc9a24a, metalness: .85, roughness: .3 })); beam.add(bm);
    const ptr = new T.Mesh(new T.BoxGeometry(.25, 12, .2), new T.MeshStandardMaterial({ color: 0x222222 })); ptr.position.y = -6; beam.add(ptr);
    const sc = new T.Mesh(new T.BoxGeometry(5, 1, .2), new T.MeshStandardMaterial({ map: R.kit.canvasTex(256, 64, (g, w, h) => { g.fillStyle = "#f4f1e6"; g.fillRect(0, 0, w, h); g.fillStyle = "#111"; for (let i = -5; i <= 5; i++) g.fillRect(w / 2 + i * 22 - 1, i ? 30 : 10, 3, h); }) })); sc.position.set(0, 18.4, .5); R.scene.add(sc);
    const hangL = new T.Group(), hangR = new T.Group(); R.scene.add(hangL, hangR);
    const strL = new T.Mesh(new T.CylinderGeometry(.04, .04, 1, 6), new T.MeshStandardMaterial({ color: 0xeeeeee })); hangL.add(strL);
    const slide = new T.Mesh(new T.BoxGeometry(7.6, 2.6, .15), new T.MeshPhysicalMaterial({ color: 0xbfe2ee, transparent: true, opacity: .7, roughness: .08, clearcoat: 1, envMapIntensity: 1.2 })); hangL.add(slide); slide.visible = false;
    const strR = new T.Mesh(new T.CylinderGeometry(.04, .04, 1, 6), new T.MeshStandardMaterial({ color: 0xeeeeee })); hangR.add(strR);
    const pan = new T.Mesh(new T.CylinderGeometry(3, 3, .3, 24), R.metal); hangR.add(pan);
    const wts = new T.Group(); hangR.add(wts);
    const jk = jack(R, -17, 0);
    const bk = R.beaker(-17, 0, 0, 5.6, 7, .82);
    st.label("අණ්වීක්ෂ කදාව", new T.Vector3(-17, 26, 0), "tag"); st.label("ජලය සහිත බීකරය", new T.Vector3(-26, 8, 0), "tag"); st.label("තුලාව", new T.Vector3(8, 36, -4), "tag");
    const VIEWS = { all: { theta: .1, phi: 1.15, dist: st.camera.aspect < .9 ? 96 : 76, target: new T.Vector3(-4, 18, 0) }, slide: { theta: .25, phi: 1.38, dist: 34, target: new T.Vector3(-17, SLIDE_Y - 2, 0) } };
    camSet(st, VIEWS, "all");
    ctx.views([["all", "සියල්ල"], ["slide", "කදාව"]], "all", k => st.fly(VIEWS[k]));
    const waterTop = () => S.jy + .1 + bk.level;
    const gap = () => SLIDE_Y - 1.3 - waterTop();                    // cm from the slide's lower edge to the water
    const touching = () => S.hung && gap() <= .02 && gap() > -.25;
    const force = () => { if (!S.hung || gap() > .02) return 0; const sub = Math.max(0, -gap() - .02); return pull() - 1 * d.a * d.b * sub; };   // grams, less the upthrust when pushed in
    let tilt = 0;
    st.tick(dt => {
      const net = force() - S.m, target = Math.max(-.12, Math.min(.12, net * .25));
      tilt += (target - tilt) * Math.min(1, dt / 160);
      beam.rotation.z = tilt; jk.set(S.jy);
      bk.gl.position.y = S.jy; bk.w.position.y = S.jy + .1 + bk.level / 2;
      const yL = 31 - 17 * Math.sin(tilt), yR = 31 + 17 * Math.sin(tilt);
      hangL.position.set(-17, 0, 0); strL.scale.y = yL - SLIDE_Y - 1.3; strL.position.y = (yL + SLIDE_Y + 1.3) / 2; slide.position.y = SLIDE_Y;
      hangR.position.set(17, 0, 0); strR.scale.y = yR - 12; strR.position.y = (yR + 12) / 2;
      st.invalidate(); return true;
    });
    function weights() { while (wts.children.length) R.kit.dispose(wts.children[0]); const n = Math.min(12, Math.round(S.m / .2)); for (let i = 0; i < n; i++) { const w = new T.Mesh(new T.CylinderGeometry(.5, .5, .5, 12), new T.MeshStandardMaterial({ color: 0xc9a24a, metalness: .85 })); w.position.set(-1.5 + (i % 4), 12.4 + Math.floor(i / 4) * .55, (i % 2) - .5); wts.add(w); } }
    const status = () => !S.hung ? "—" : Math.abs(force() - S.m) < .0055 ? "සමතුලිතයි" : force() > S.m ? "කදාව පැත්ත පහළට" : "තැටිය පැත්ත පහළට";
    const readout = () => '<div><small>කදාව හා ජලය</small><b>' + (!S.hung ? "—" : gap() > .02 ? "ස්පර්ශ නැත (" + (gap() * 10).toFixed(1) + " mm)" : gap() > -.25 ? "යන්තම් ස්පර්ශ වේ" : "ජලයේ ගිලී ඇත") + '</b></div><div><small>එකතු කළ භාරය</small><b>' + S.m.toFixed(2) + ' g</b></div><div><small>තුලාව</small><b>' + status() + "</b></div>";
    let step = 1;
    function results() {
      const am = S.aR.length ? S.aR.reduce((x, y) => x + y, 0) / S.aR.length : null, bm2 = S.bR.length ? S.bR.reduce((x, y) => x + y, 0) / S.bR.length : null;
      const rows = ctx.results.all(), m = rows.length ? rows[rows.length - 1].m : null;
      let out = '<div class="px-tbl"><h4>පාඨාංක' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + '</h4><div class="px-tw"><table><tbody>' +
        "<tr><th>කදාවේ ඝනකම b (මයික්‍රෝමීටරය)</th><td>" + S.bR.map(x => x.toFixed(3)).join(", ") + (bm2 ? " ⇒ " + bm2.toFixed(3) + " cm" : "") + "</td></tr>" +
        "<tr><th>කදාවේ දිග a (ව’නියර කැලිපරය)</th><td>" + S.aR.map(x => x.toFixed(2)).join(", ") + (am ? " ⇒ " + am.toFixed(2) + " cm" : "") + "</td></tr>" +
        "<tr><th>භාවිත කළ අමතර භාරය m</th><td>" + (m != null ? m.toFixed(2) + " g" : "") + "</td></tr><tr><th>උෂ්ණත්වය</th><td>" + d.t.toFixed(0) + " °C</td></tr></tbody></table></div>";
      if (am && bm2 && m != null) out += '<p class="px-tip">T = mg / 2(a + b) = (' + (m / 1000).toFixed(5) + " × 9.81) / 2(" + (am / 100).toFixed(4) + " + " + (bm2 / 100).toFixed(5) + ") ⇒ <b class=\"px-good\">T = " + (m / 1000 * G / (2 * (am + bm2) / 100)).toFixed(4) + " N m⁻¹</b> (" + d.t.toFixed(0) + " °C දී සම්මත අගය ≈ " + Tw(d.t).toFixed(4) + " N m⁻¹)</p>";
      return out + "</div>";
    }
    function render() {
      let h;
      if (step === 1) h = ui.step(1, 4, "කදාව සේදීම", "අණ්වීක්ෂ කදාව පළමුව තනුක හයිඩ්‍රොක්සයිඩ් ද්‍රාවණයෙන් ද, ඊළඟට තනුක නයිට්‍රික් අම්ල ද්‍රාවණයෙන් ද, අවසානයේ ජලයෙන් හොඳින් ද සෝදා පිරිසිදු කරන්න.", washUI(S));
      else if (step === 2) h = ui.step(2, 4, "කදාව එල්ලා තුලාව සමතුලිත කිරීම", "කලිප් හා නූල් මගින් කදාව තුලාවෙන් තිරස්ව එල්ලා තුලාව සමතුලිතතාවට සීරුමාරු කරන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxHang">කදාව එල්ලා සමතුලිත කරන්න</button></div>');
      else if (step === 3) h = ui.step(3, 4, "ජල පෘෂ්ඨය කදාවට ස්පර්ශ කර සමතුලිතතාව යළි ලබා ගැනීම", "ජල බීකරය සෙමින් ඉහළට ගෙන ගොස් කදාවේ පහළ පෘෂ්ඨය ජල පෘෂ්ඨයට යන්තම් ස්පර්ශ වීමට ඉඩ හරින්න. තුලාවේ සමතුලිතතාව බිඳ වැටේ. නැවත සමතුලිතතාව ලබා ගෙන ඒ සඳහා අවශ්‍ය වූ අමතර භාරය සොයන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" + slider("pxJy", "බීකරයේ උස", 2, 9, .01, S.jy, ["පහළ", "ඉහළ"]) + fineRow("pxJm", "pxJp", "▼ 0.1 mm", "▲ 0.1 mm") +
        '<div class="px-chips">' + [[1, "+1 g"], [.1, "+0.1 g"], [.01, "+0.01 g"], [-.01, "−0.01 g"], [-.1, "−0.1 g"], [-1, "−1 g"]].map(w => '<button type="button" class="px-chip" data-m="' + w[0] + '">' + w[1] + "</button>").join("") + "</div>" +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">අමතර භාරය සටහන් කරන්න</button></div>' +
        '<p class="px-tip">ඉඟිය: “කදාව” දසුනෙන් ජල පෘෂ්ඨය බලන්න. කදාව ජලයේ ගිල්වුවහොත් උඩුකුරු තෙරපුමක් ඇති වේ.</p>');
      else h = ui.step(4, 4, "කදාවේ මානයන් මැනීම", "කදාව ඉවත් කර එහි දිග ව’නියර කැලිපරයෙන් ද, ඝනකම මයික්‍රෝමීටර ඉස්කුරුප්පු ආමානයෙන් ද ස්ථාන තුනක දී මනින්න.",
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxA"' + (S.aR.length >= 3 ? " disabled" : "") + ">දිග a (" + S.aR.length + '/3)</button><button type="button" class="px-btn wide" id="pxB"' + (S.bR.length >= 3 ? " disabled" : "") + ">ඝනකම b (" + S.bR.length + "/3)</button></div>" +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxRe">භාරය නැවත සොයන්න</button></div>');
      ctx.pane.innerHTML = h + results(); wire();
    }
    const rd = () => { const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); };
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); S.aR = []; S.bR = []; render(); } });
      pane.querySelectorAll("[data-w]").forEach(b => b.onclick = async () => { S.wash++; render(); if (S.wash === 3) { await st.tween(400, () => {}); step = 2; render(); } });
      on(pane, "#pxHang", () => { S.hung = true; slide.visible = true; step = 3; st.fly(VIEWS.slide); render(); });
      const js = pane.querySelector("#pxJy");
      if (js) js.oninput = () => { S.jy = +js.value; rd(); };
      const nudge = dy => { S.jy = Math.max(2, Math.min(9, Math.round((S.jy + dy) * 100) / 100)); if (js) js.value = S.jy; rd(); };
      on(pane, "#pxJm", () => nudge(-.01)); on(pane, "#pxJp", () => nudge(.01));
      pane.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { S.m = Math.max(0, Math.round((S.m + +b.dataset.m) * 100) / 100); weights(); rd(); });
      on(pane, "#pxRec", () => {
        if (!touching()) { ctx.hint(gap() > .02 ? "කදාවේ පහළ පෘෂ්ඨය ජලයට යන්තම් ස්පර්ශ වන තෙක් බීකරය ඉහළට ගන්න" : "කදාව ජලයේ ගිලී ඇත. උඩුකුරු තෙරපුම වැළැක්වීමට බීකරය ටිකක් පහත් කර, කදාව යන්තම් ස්පර්ශ වන සේ තබන්න.", 3200); return; }
        if (Math.abs(force() - S.m) >= .0055) { ctx.hint("තුලාව තවම සමතුලිත නැත. 0.01 g බැගින් භාරය සකසන්න.", 2600); return; }
        ctx.results.add({ m: S.m, ts: Date.now() }); step = 4; st.fly(VIEWS.all); render();
      });
      on(pane, "#pxA", () => { S.aR.push(Math.round((d.a + rnd(-.01, .01)) * 100) / 100); render(); });
      on(pane, "#pxB", () => { S.bR.push(Math.round((d.b + rnd(-.001, .001)) * 1000) / 1000); render(); });
      on(pane, "#pxRe", () => { step = 3; st.fly(VIEWS.slide); render(); });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     41 Surface tension by capillary rise
     ============================================================ */
  PX.register({ id: "cap41", guide: guide41, build: build41 });

  function build41(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-cap41", null);
    if (!d) { d = { r: .0245 + rnd(0, .004), t: 27 + rnd(0, 3), tip: 3.1 + rnd(0, .4), x0: 4 + rnd(0, 2), y0: 6 + rnd(0, 2) }; PX.store.set("px-cap41", d); }
    const h = 2 * Tw(d.t) / (d.r / 100 * 1000 * G) * 100;                       // cm
    const S = { wash: 0, jy: 4.5, scope: { v: 2, x: d.x0 - .1, y: d.y0 - .1 }, h1: null, h2: null, dx: [], dy: [], beaker: true };
    // the stand with the tube, the pin, the beaker on the adjustable bench, the microscope
    const rod = new T.Mesh(new T.CylinderGeometry(.45, .45, 40, 12), R.metal); rod.position.set(-8, 20, -6); R.scene.add(rod);
    const sb = new T.Mesh(new T.BoxGeometry(12, .8, 10), R.dark); sb.position.set(-6, .4, -4); R.scene.add(sb);
    const arm = new T.Mesh(new T.BoxGeometry(8, .6, .6), R.metal); arm.position.set(-4, 26, -6); R.scene.add(arm);
    const TUBE_BOT = 6;                                                       // the tube's lower end (scene units = cm here)
    const tube = new T.Mesh(new T.CylinderGeometry(.35, .35, 15, 16, 1, true), R.glass(.7)); tube.position.set(0, TUBE_BOT + 7.5, 0); R.scene.add(tube);
    const col = new T.Mesh(new T.CylinderGeometry(.12, .12, 1, 10), R.water(.9)); R.scene.add(col);
    const pin = new T.Group(); R.scene.add(pin);
    const pinV = new T.Mesh(new T.CylinderGeometry(.05, .05, 4, 6), R.metal); pinV.position.set(.9, 0, 0); pin.add(pinV);
    const pinH = new T.Mesh(new T.CylinderGeometry(.05, .05, .9, 6), R.metal); pinH.rotation.z = Math.PI / 2; pinH.position.set(.45, 2, 0); pin.add(pinH);
    const jk = jack(R, 0, 0);
    const bk = R.beaker(0, 0, 0, 4.5, 5.5, .6);
    const ms = new T.Group(); ms.position.set(22, 0, 0); R.scene.add(ms);
    const mRod = new T.Mesh(new T.BoxGeometry(1.4, 26, 1.4), R.metal); mRod.position.y = 13; ms.add(mRod);
    const mTube = new T.Mesh(new T.CylinderGeometry(.9, .9, 9, 16), R.dark); mTube.rotation.z = Math.PI / 2; ms.add(mTube);
    const mb = new T.Mesh(new T.BoxGeometry(8, 1, 8), R.dark); mb.position.y = .5; ms.add(mb);
    st.label("කේශික නළය", new T.Vector3(0, 23, 0), "tag"); st.label("චල අණ්වීක්ෂය", new T.Vector3(22, 28, 0), "tag"); st.label("සීරුමාරු කළ හැකි බංකුව", new T.Vector3(-10, 3, 6), "tag");
    const pinTip = () => TUBE_BOT + .6 - 0 + (d.tip - 3.1) * .1;             // the pin tip sits a little above the tube's end
    const waterTop = () => S.jy + .1 + bk.level;
    const vis = () => {
      jk.set(S.jy); bk.gl.position.y = S.jy; bk.w.position.y = S.jy + .1 + bk.level / 2; bk.gl.visible = bk.w.visible = S.beaker; jk.g.visible = S.beaker;
      pin.position.set(0, pinTip() + 2, 0);
      const imm = S.beaker && waterTop() > TUBE_BOT, top = imm ? waterTop() + h : TUBE_BOT + .2;
      col.visible = imm || !S.beaker; col.scale.y = Math.max(.01, top - TUBE_BOT); col.position.set(0, (top + TUBE_BOT) / 2, 0);
      mTube.position.set(-4.5, Math.max(1.5, S.scope.v - Z), 0); st.invalidate();
    };
    const VIEWS = { all: { theta: .3, phi: 1.2, dist: st.camera.aspect < .9 ? 72 : 56, target: new T.Vector3(6, 12, 0) }, tip: { theta: .2, phi: 1.45, dist: 16, target: new T.Vector3(0, TUBE_BOT + 1, 0) } };
    camSet(st, VIEWS, "all");
    ctx.views([["all", "සියල්ල"], ["tip", "පින් තුඩ"]], "all", k => st.fly(VIEWS[k]));
    // scale readings (cm): the microscope reads heights from a fixed zero below the bench
    const Z = 1.7 + rnd(0, .3);
    const rdOf = y => y + Z;
    const tipGap = () => waterTop() - pinTip();
    const readout = () => '<div><small>පින් තුඩ හා ජල පෘෂ්ඨය</small><b>' + (Math.abs(tipGap()) <= .01 ? "යන්තම් ස්පර්ශ වේ" : tipGap() < 0 ? "තුඩ ජලයට ඉහළින් (" + (-tipGap() * 10).toFixed(1) + " mm)" : "තුඩ ජලයේ ගිලී ඇත") + "</b></div>";
    let step = 1;
    const rr = () => S.dx.length === 2 && S.dy.length === 2 ? ((Math.abs(S.dx[1] - S.dx[0]) + Math.abs(S.dy[1] - S.dy[0])) / 2) / 2 : null;
    function results() {
      const r = rr(), hh = S.h1 != null && S.h2 != null ? S.h1 - S.h2 : null;
      let out = '<div class="px-tbl"><h4>පාඨාංක' + (S.h1 != null ? '<button type="button" id="pxClear">මකන්න</button>' : "") + '</h4><div class="px-tw"><table><tbody><tr><th>h₁</th><td>' + (S.h1 != null ? S.h1.toFixed(3) + " cm" : "") + "</td><th>h₂</th><td>" + (S.h2 != null ? S.h2.toFixed(3) + " cm" : "") + "</td></tr>" +
        "<tr><th>x₁</th><td>" + (S.dx[0] != null ? S.dx[0].toFixed(3) : "") + "</td><th>x₂</th><td>" + (S.dx[1] != null ? S.dx[1].toFixed(3) : "") + "</td></tr><tr><th>y₁</th><td>" + (S.dy[0] != null ? S.dy[0].toFixed(3) : "") + "</td><th>y₂</th><td>" + (S.dy[1] != null ? S.dy[1].toFixed(3) : "") + "</td></tr></tbody></table></div>";
      if (hh != null) out += '<p class="px-tip">කේශික උද්ගමනය h = h₁ − h₂ = ' + hh.toFixed(3) + " cm" + (r ? " · d = [(x₂ − x₁) + (y₂ − y₁)]/2 = " + (2 * r).toFixed(4) + " cm, r = " + r.toFixed(4) + " cm" : "") + "</p>";
      if (hh != null && r) out += '<p class="px-tip">T = hρgr / 2 ⇒ <b class="px-good">T = ' + (hh / 100 * 1000 * G * r / 100 / 2).toFixed(4) + " N m⁻¹</b> (" + d.t.toFixed(0) + " °C දී සම්මත අගය ≈ " + Tw(d.t).toFixed(4) + " N m⁻¹)</p>";
      return out + "</div>";
    }
    // what the microscope sees, by stage
    const drawV = what => (g, W, H, at, P) => {
      const tw = .35 * P, cx = W / 2;
      if (what === "men") {
        const y = at(rdOf(waterTop() + h));
        g.fillStyle = "#cfe0ea"; g.fillRect(cx - tw, 0, 2 * tw, H);
        g.fillStyle = "#a9d6ff"; g.beginPath(); g.moveTo(cx - .12 * P, -H); g.lineTo(cx - .12 * P, y + .07 * P); g.quadraticCurveTo(cx, y - .07 * P, cx + .12 * P, y + .07 * P); g.lineTo(cx + .12 * P, -H); g.fill();   // inverted image: the water shows above the meniscus
        g.strokeStyle = "#5a7d94"; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - .12 * P, 0); g.lineTo(cx - .12 * P, H); g.moveTo(cx + .12 * P, 0); g.lineTo(cx + .12 * P, H); g.stroke();
      } else {
        const y = at(rdOf(pinTip()));
        needle(g, cx, y, P, H);
      }
    };
    function render() {
      let hh;
      if (step === 1) hh = ui.step(1, 5, "කේශික නළය සේදීම", "කේශික නළය පළමුව තනුක සෝඩියම් හයිඩ්‍රොක්සයිඩ් ද්‍රාවණයෙන් ද, ඉන් පසු තනුක නයිට්‍රික් අම්ල ද්‍රාවණයෙන් ද, අවසානයේ පිරිසිදු ජලයෙන් ද සෝදා වියළා ගන්න.", washUI(S));
      else if (step === 2) hh = ui.step(2, 5, "පින් තුඩ ජල පෘෂ්ඨයට ස්පර්ශ කිරීම", "ජල බීකරය සීරුමාරු කළ හැකි බංකුව මත තබා, නැමූ පින් එක රබර් වළලු මගින් කේශික නළයට සවි කර, නළයේ පහළ කෙළවර බීකරයේ ජලයේ යන්තම් ගිලෙන සේ නළය ආධාරකයට සිරස්ව සවි කර ඇත. කේශික උද්ගමනය සම්පූර්ණ වූ පසු බංකුව ඉහළ පහළ කරමින් පින් තුඩ ජල පෘෂ්ඨයට යන්තම් ස්පර්ශ වන සේ සකසන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" + slider("pxJy", "බංකුවේ උස", 3, 6, .005, S.jy, ["පහළ", "ඉහළ"]) + fineRow("pxJm", "pxJp", "▼ 0.1 mm", "▲ 0.1 mm") +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxOk">තුඩ ස්පර්ශ වේ — ඉදිරියට</button></div>');
      else if (step === 3) hh = ui.step(3, 5, "මාවකයේ පාඨාංකය h₁", "චල අණ්වීක්ෂයෙන් නළයේ ජල මාවකය නිරීක්ෂණය කරන්න. (උඩු යටිකුරු වූ) ප්‍රතිබිම්බයේ මාවකයේ පතුල තිරස් හරස් කම්බිය ස්පර්ශ වන සේ නාභිගත කර, අණ්වීක්ෂයේ සිරස් පරිමාණයේ පාඨාංකය h₁ ලබා ගන්න.",
        M.scopeUI("pxSc", "සිරස් පාඨාංකය", S.scope.v, 0, 16) + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxH1">h₁ සටහන් කරන්න</button></div>');
      else if (step === 4) hh = ui.step(4, 5, "පින් තුඩේ පාඨාංකය h₂", "ජල බීකරය ඉවත් කර, අණ්වීක්ෂය එහි සිරස් පරිමාණය දිගේ පහත් කර පින් තුඩ නාභිගත කරන්න. තුඩේ ප්‍රතිබිම්බය තිරස් හරස් කම්බිය ස්පර්ශ වන විට පාඨාංකය h₂ ලබා ගන්න.",
        M.scopeUI("pxSc", "සිරස් පාඨාංකය", S.scope.v, 0, 16) + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxH2">h₂ සටහන් කරන්න</button></div>');
      else {
        const nxt = S.dx.length < 2 ? "x" : "y";
        hh = ui.step(5, 5, "නළයේ අභ්‍යන්තර විෂ්කම්භය", "41.2 රූපයේ පරිදි හරස් කම්බි කුහරයේ දාර සමඟ සමපාත කරමින් එකිනෙකට ලම්බක විෂ්කම්භ දෙකක් සඳහා x₁, x₂ හා y₁, y₂ පාඨාංක ලබා ගන්න.",
          S.dy.length < 2 ? M.scopeUI("pxSc", nxt === "x" ? "තිරස් පාඨාංකය" : "සිරස් පාඨාංකය", S.scope[nxt], (nxt === "x" ? d.x0 : d.y0) - .3, (nxt === "x" ? d.x0 : d.y0) + .3) + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxEdge">' + nxt + ((nxt === "x" ? S.dx : S.dy).length + 1) + " සටහන් කරන්න</button></div>" : '<p class="px-tip">✓ සියලු පාඨාංක ලබා ගෙන ඇත.</p><div class="px-row"><button type="button" class="px-btn wide" id="pxAgain">නැවත කරන්න</button></div>');
      }
      ctx.pane.innerHTML = hh + results(); wire();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { S.h1 = S.h2 = null; S.dx = []; S.dy = []; ctx.results.clear(); step = 2; S.beaker = true; vis(); render(); } });
      pane.querySelectorAll("[data-w]").forEach(b => b.onclick = async () => { S.wash++; render(); if (S.wash === 3) { await st.tween(400, () => {}); step = 2; st.fly(VIEWS.tip); render(); } });
      const js = pane.querySelector("#pxJy");
      const rd = () => { const r = pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); vis(); };
      if (js) js.oninput = () => { S.jy = +js.value; rd(); };
      const nudge = dy => { S.jy = Math.max(3, Math.min(6, Math.round((S.jy + dy) * 1000) / 1000)); if (js) js.value = S.jy; rd(); };
      on(pane, "#pxJm", () => nudge(-.01)); on(pane, "#pxJp", () => nudge(.01));
      on(pane, "#pxOk", () => { if (Math.abs(tipGap()) > .01) { ctx.hint("පින් තුඩ ජල පෘෂ්ඨයට යන්තම් ස්පර්ශ විය යුතු ය (0.1 mm බොත්තම් භාවිත කරන්න)", 2800); return; } step = 3; st.fly(VIEWS.all); render(); });
      if (pane.querySelector("#pxScCv")) {
        if (step === 3 || step === 4) M.scopeWire(pane, "pxSc", .5, () => S.scope.v, v => { S.scope.v = v; vis(); }, drawV(step === 3 ? "men" : "pin"));
        else { const nxt = S.dx.length < 2 ? "x" : "y", cen = nxt === "x" ? d.x0 : d.y0;
          M.scopeWire(pane, "pxSc", .12, () => S.scope[nxt], v => { S.scope[nxt] = v; }, (g, W, H, at, P) => {
            const c = at(cen); g.fillStyle = "#c9d6df"; g.beginPath(); nxt === "x" ? g.arc(c, H / 2, .045 * P, 0, Math.PI * 2) : g.arc(W / 2, c, .045 * P, 0, Math.PI * 2); g.fill();
            g.fillStyle = "#3b4752"; g.beginPath(); nxt === "x" ? g.arc(c, H / 2, d.r * P, 0, Math.PI * 2) : g.arc(W / 2, c, d.r * P, 0, Math.PI * 2); g.fill(); }); }
      }
      on(pane, "#pxH1", () => { const t = rdOf(waterTop() + h); if (Math.abs(S.scope.v - t) > .002) { ctx.hint("මාවකයේ පතුල තිරස් හරස් කම්බිය මත හරියටම තබන්න", 2600); return; } S.h1 = Math.round(S.scope.v * 1000) / 1000; S.beaker = false; vis(); step = 4; render(); });
      on(pane, "#pxH2", () => { const t = rdOf(pinTip()); if (Math.abs(S.scope.v - t) > .002) { ctx.hint("පින් තුඩේ ප්‍රතිබිම්බය තිරස් හරස් කම්බිය ස්පර්ශ වන සේ සකසන්න", 2600); return; } S.h2 = Math.round(S.scope.v * 1000) / 1000; step = 5; ctx.results.add({ h1: S.h1, h2: S.h2, ts: Date.now() }); render(); });
      on(pane, "#pxEdge", () => {
        const nxt = S.dx.length < 2 ? "x" : "y", v = S.scope[nxt], cen = nxt === "x" ? d.x0 : d.y0;
        if (Math.min(Math.abs(v - cen + d.r), Math.abs(v - cen - d.r)) > .0015) { ctx.hint("හරස් කම්බිය කුහරයේ දාරය සමඟ හරියටම සමපාත කරන්න", 2600); return; }
        const arr = nxt === "x" ? S.dx : S.dy; if (arr.length && Math.abs(arr[0] - v) < .01) { ctx.hint("දැන් අනෙක් දාරය සමඟ සමපාත කරන්න", 2400); return; }
        arr.push(Math.round(v * 1000) / 1000); render();
      });
      on(pane, "#pxAgain", () => { S.h1 = S.h2 = null; S.dx = []; S.dy = []; S.beaker = true; step = 2; vis(); st.fly(VIEWS.tip); render(); });
    }
    vis(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     42 Surface tension by Jaeger's method
     ============================================================ */
  PX.register({ id: "jaeger42", guide: guide42, build: build42 });

  function build42(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-jaeger42", null);
    if (!d) { d = { r: .048 + rnd(0, .006), t: 27 + rnd(0, 3), dep: 1.8 + rnd(0, .5), base: 8 + rnd(0, 1), tip0: 4 + rnd(0, .5), x0: 4 + rnd(0, 2), y0: 6 + rnd(0, 2) }; PX.store.set("px-jaeger42", d); }
    const RHO1 = 1000, RHO2 = 800;
    const Hmax = (2 * Tw(d.t) / (d.r / 100) + d.dep / 100 * RHO1 * G) / (RHO2 * G) * 100;   // cm of kerosene at the instant the bubble breaks away
    const S = { rate: 0, H: 0, frozen: null, scope: { v: 6, x: d.x0 - .1, y: d.y0 - .1 }, rd: {}, dx: [], dy: [], beaker: true, bub: 0 };
    // aspirator funnel over the large flask, manometer, capillary in the beaker
    const fl = new T.Group(); fl.position.set(-20, 0, -2); R.scene.add(fl);
    const fb = new T.Mesh(new T.SphereGeometry(6, 28, 20), R.glass(.3)); fb.position.y = 6.5; fl.add(fb);
    const fw = new T.Mesh(new T.CylinderGeometry(4.6, 5.6, 1, 28), R.water(.4)); fl.add(fw);
    const fun = new T.Mesh(new T.ConeGeometry(3, 5, 24, 1, true), R.glass(.35)); fun.rotation.x = Math.PI; fun.position.y = 21; fl.add(fun);
    const t1 = new T.Mesh(new T.BoxGeometry(1.6, .5, .5), new T.MeshStandardMaterial({ color: 0x1e40af })); t1.position.set(0, 17.5, 0); fl.add(t1);
    const fstem = new T.Mesh(new T.CylinderGeometry(.25, .25, 6, 8), R.glass(.5)); fstem.position.y = 15.5; fl.add(fstem);
    st.label("T₁ කරාමය", new T.Vector3(-20, 26, -2), "tag"); st.label("විශාල ෆ්ලාස්කුව", new T.Vector3(-28, 6, -2), "tag");
    const drip = new T.Mesh(new T.SphereGeometry(.2, 10, 8), R.water(.8)); drip.visible = false; R.scene.add(drip);
    const mano = new T.Group(); mano.position.set(-4, 0, -6); R.scene.add(mano);
    const board = new T.Mesh(new T.BoxGeometry(9, 26, .6), new T.MeshStandardMaterial({ color: 0xf2eee3, roughness: .8 })); board.position.set(0, 14, -.8); mano.add(board);
    const limbA = new T.Mesh(new T.CylinderGeometry(.4, .4, 20, 12, 1, true), R.glass(.6)), limbB = limbA.clone(); limbA.position.set(-2, 14, 0); limbB.position.set(2, 14, 0); mano.add(limbA, limbB);
    const kerMat = R.water(.75, 0xf2d27a);
    const kA = new T.Mesh(new T.CylinderGeometry(.33, .33, 1, 10), kerMat), kB = new T.Mesh(new T.CylinderGeometry(.33, .33, 1, 10), kerMat); mano.add(kA, kB);
    const ub = new T.Mesh(new T.TorusGeometry(2, .4, 10, 20, Math.PI), R.glass(.6)); ub.rotation.z = Math.PI; ub.position.y = 4; mano.add(ub);
    st.label("A", new T.Vector3(-6, 26, -6), "tag"); st.label("B", new T.Vector3(-2, 26, -6), "tag"); st.label("මැනෝමීටරය (භූමිතෙල්)", new T.Vector3(-4, 29, -6), "tag");
    const CAP_BOT = 7;
    const cap = new T.Mesh(new T.CylinderGeometry(.3, .3, 14, 12, 1, true), R.glass(.7)); cap.position.set(12, CAP_BOT + 7, 0); R.scene.add(cap);
    const pin = new T.Mesh(new T.CylinderGeometry(.05, .05, 4, 6), R.metal); R.scene.add(pin);
    const jk = jack(R, 12, 0);
    const bk = R.beaker(12, 0, 0, 4, 6, .7);
    const bubble = new T.Mesh(new T.SphereGeometry(1, 14, 10), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .45, roughness: 0, depthWrite: false })); R.scene.add(bubble); bubble.visible = false;
    st.label("කේශික නළය", new T.Vector3(12, 23, 0), "tag");
    [[[-20, 12, -2], [-12, 16, -4], [-6, 24, -6]], [[-20, 12.4, -2], [0, 30, -2], [12, 21, 0]]].forEach(p => R.scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q => new T.Vector3(q[0], q[1], q[2]))), 30, .3, 8), new T.MeshStandardMaterial({ color: 0x3a3a3a }))));
    const JY = () => CAP_BOT - d.dep - bk.level - .1;
    const VIEWS = { all: { theta: .15, phi: 1.15, dist: st.camera.aspect < .9 ? 84 : 66, target: new T.Vector3(-4, 14, 0) }, mano: { theta: 0, phi: 1.45, dist: 30, target: new T.Vector3(-4, 14, -6) } };
    camSet(st, VIEWS, "all");
    ctx.views([["all", "සියල්ල"], ["mano", "මැනෝමීටරය"]], "all", k => st.fly(VIEWS[k]));
    const BASE = 14;                                                    // scene height of the kerosene levels at rest
    const levels = H => ({ A: BASE + H / 2, B: BASE - H / 2 });
    const vis = () => {
      const H = S.frozen != null ? S.frozen : S.H, L = levels(H);
      kA.scale.y = L.A - 4.4; kA.position.set(-2, (L.A + 4.4) / 2, 0); kB.scale.y = L.B - 4.4; kB.position.set(2, (L.B + 4.4) / 2, 0);
      jk.set(JY()); bk.gl.position.y = JY(); bk.w.position.y = JY() + .1 + bk.level / 2; jk.g.visible = bk.gl.visible = bk.w.visible = S.beaker;
      pin.position.set(12.5, CAP_BOT + d.dep + 1.6, 0);
      t1.rotation.z = S.rate > 0 ? Math.PI / 2 : 0; st.invalidate();
    };
    let dripT = 0;
    st.tick(dt => {
      const s = dt / 1000;
      if (S.rate > 0 && S.frozen == null && S.beaker) {
        S.H += S.rate * 1.6 * s * (1 - S.H / (Hmax * 1.6));
        S.bub = Math.max(0, (S.H - Hmax * .62) / (Hmax * .38));
        if (S.H >= Hmax) { S.H = Hmax * .62; S.bub = 0; S.lastMax = performance.now(); }
        bubble.visible = S.bub > 0; bubble.scale.setScalar(.1 + S.bub * .5); bubble.position.set(12, CAP_BOT - .1 - S.bub * .4, 0);
        dripT += s * S.rate * 3; const k = dripT % 1; drip.visible = true; drip.position.set(-20, 15 - k * 8, -2);
        vis();
      } else { drip.visible = false; bubble.visible = false; if (S.rate === 0 && S.frozen == null && S.H > 0) { S.H = Math.max(0, S.H - 2 * s); vis(); } }
      return true;
    });
    const rdOf = y => y - 4 + 2.15;                                     // microscope scale (cm) for a scene height
    const rr = () => S.dx.length === 2 && S.dy.length === 2 ? ((Math.abs(S.dx[1] - S.dx[0]) + Math.abs(S.dy[1] - S.dy[0])) / 2) / 2 : null;
    let step = 1;
    const ORDER = [["h1", "A බාහුවේ ඉහළම මට්ටම h₁"], ["h2", "B බාහුවේ පහළම මට්ටම h₂"], ["h3", "පින් තුඩ h₃"], ["h4", "කේශික නළයේ පහළ කෙළවර h₄"]];
    const targetOf = k => { const L = levels(S.frozen || 0); return k === "h1" ? rdOf(L.A) : k === "h2" ? rdOf(L.B) : k === "h3" ? rdOf(CAP_BOT + d.dep) : rdOf(CAP_BOT); };
    function results() {
      const r = rr(), x = S.rd;
      let out = '<div class="px-tbl"><h4>42.1 වගුව' + (x.h1 != null ? '<button type="button" id="pxClear">මකන්න</button>' : "") + '</h4><div class="px-tw"><table><thead><tr><th>h₁</th><th>h₂</th><th>h₃</th><th>h₄</th><th>y₁</th><th>y₂</th><th>x₁</th><th>x₂</th></tr></thead><tbody><tr>' +
        ["h1", "h2", "h3", "h4"].map(k => "<td>" + (x[k] != null ? x[k].toFixed(3) : "") + "</td>").join("") + [S.dy[0], S.dy[1], S.dx[0], S.dx[1]].map(v => "<td>" + (v != null ? v.toFixed(3) : "") + "</td>").join("") + "</tr></tbody></table></div>";
      if (x.h4 != null) {
        const H1 = x.h3 - x.h4, H2 = x.h1 - x.h2;
        out += '<p class="px-tip">ගැඹුර h₁ = h₃ − h₄ = ' + H1.toFixed(3) + " cm · මැනෝමීටර උස h₂ = h₁ − h₂ = " + H2.toFixed(3) + " cm" + (r ? " · d = " + (2 * r).toFixed(4) + " cm" : "") + "</p>";
        if (r) out += '<p class="px-tip">T = (r/2)(h₂ρ₂ − h₁ρ₁)g, ρ₁ = 1000, ρ₂ = 800 kg m⁻³ ⇒ <b class="px-good">T = ' + (r / 100 / 2 * (H2 / 100 * RHO2 - H1 / 100 * RHO1) * G).toFixed(4) + " N m⁻¹</b> (" + d.t.toFixed(0) + " °C දී ජලයේ සම්මත අගය ≈ " + Tw(d.t).toFixed(4) + " N m⁻¹)</p>";
      }
      return out + "</div>";
    }
    const drawLevel = k => (g, W, H, at, P) => {
      const cx = W / 2;
      if (k === "h1" || k === "h2") {
        const y = at(targetOf(k));
        g.fillStyle = "#dfe6ea"; g.fillRect(cx - .4 * P, 0, .8 * P, H);
        g.fillStyle = "#f2d27a"; g.beginPath(); g.moveTo(cx - .33 * P, -H); g.lineTo(cx - .33 * P, y + .08 * P); g.quadraticCurveTo(cx, y - .08 * P, cx + .33 * P, y + .08 * P); g.lineTo(cx + .33 * P, -H); g.fill();
        g.strokeStyle = "#6c7a86"; g.lineWidth = 3; g.strokeRect(cx - .33 * P, -10, .66 * P, H + 20);
      } else if (k === "h3") needle(g, cx, at(targetOf(k)), P, H);
      else { const y = at(targetOf(k)); g.fillStyle = "#c9d6df"; g.fillRect(cx - .3 * P, y, .6 * P, H); g.strokeStyle = "#6c7a86"; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - .3 * P, y); g.lineTo(cx + .3 * P, y); g.stroke(); }
    };
    function render() {
      let h;
      const nk = ORDER.find(o => S.rd[o[0]] == null);
      if (step === 1) h = ui.step(1, 3, "බුබුළු සෑදීම හා උපරිම උස අල්ලා ගැනීම",
        "මැනෝමීටරයට ප්‍රමාණවත් භූමිතෙල් ප්‍රමාණයක් දමා, කේශික නළය ආධාරකයක සිරස්ව සවි කර, එහි පහළ කෙළවර බීකරයේ ද්‍රවයේ ගිලෙන සේ ද පින් තුඩ ද්‍රව මට්ටම ස්පර්ශ කරන සේ ද සකසා ඇත. T₁ කරාමය විවෘත කර විශාල ෆ්ලාස්කුවට ජලය පිළිවෙළින් ගලන්නට ඉඩ හරින්න. වැඩි වන පීඩනය නිසා කේශික නළයේ කෙළවරින් වාතය බුබුළු ලෙස ද්‍රවයට පිට වේ. බුබුල ගිලිහෙන මොහොතේ මැනෝමීටරයේ උපරිම මට්ටම් වෙනස ලැබේ.",
        '<div class="px-readout"><div><small>මැනෝමීටර මට්ටම් වෙනස</small><b id="pxHv">' + S.H.toFixed(2) + " cm</b></div></div>" +
        '<div class="px-chips">' + [[0, "T₁ වසන්න"], [.25, "සෙමින් බිංදු"], [1.4, "වේගයෙන්"]].map(f => '<button type="button" class="px-chip" data-r="' + f[0] + '" aria-pressed="' + (S.rate === f[0]) + '">' + f[1] + "</button>").join("") + "</div>" +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxCatch">උපරිම මට්ටම් වෙනස දැන් සටහන් කරන්න</button></div>' +
        '<p class="px-tip">සටහන: බුබුලේ අරය වැඩි වන විට T₁ මගින් බිංදු වැටීමේ වේගය අඩු කරන්න; එවිට උපරිම මට්ටම් වෙනස පවතින මොහොත දිගු වේ.</p>');
      else if (step === 2) h = ui.step(2, 3, "චල අණ්වීක්ෂයෙන් පාඨාංක", nk ? (nk[0] === "h3" ? "දැන් ද්‍රව බීකරය ඉවත් කර, අණ්වීක්ෂයෙන් පින් තුඩ නිරීක්ෂණය කර තුඩ තිරස් හරස් කම්බිය මත නාභිගත කර h₃ පාඨාංකය ගන්න." : nk[0] === "h4" ? "ඒ ආකාරයෙන්ම අණ්වීක්ෂය කේශික නළයේ පහළ කෙළවරට නාභිගත කර h₄ පාඨාංකය ගන්න." : "A බාහුවේ ද්‍රව මට්ටමේ ඉහළම පිහිටීම නිරීක්ෂණය කර, මාවකයේ පහළම ලක්ෂ්‍යයට අණ්වීක්ෂය නාභිගත කර සිරස් පරිමාණයේ h₁ පාඨාංකය ද, ඉන් පසු B බාහුවේ පහළම පිහිටීමේ මාවකයට නාභිගත කර h₂ පාඨාංකය ද සටහන් කරන්න.") : "",
        nk ? M.scopeUI("pxSc", nk[1], S.scope.v, 0, 30) + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRdBtn">' + nk[1] + " සටහන් කරන්න</button></div>" : "");
      else {
        const nxt = S.dx.length < 2 ? "x" : "y";
        h = ui.step(3, 3, "කේශික නළයේ විෂ්කම්භය", "හරස් කම්බි කුහරයේ දාර සමඟ සමපාත කරමින් එකිනෙකට ලම්බක විෂ්කම්භ දෙකක් සඳහා x₁, x₂ හා y₁, y₂ පාඨාංක ලබා ගන්න.",
          S.dy.length < 2 ? M.scopeUI("pxSc", nxt === "x" ? "තිරස් පාඨාංකය" : "සිරස් පාඨාංකය", S.scope[nxt], (nxt === "x" ? d.x0 : d.y0) - .3, (nxt === "x" ? d.x0 : d.y0) + .3) + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxEdge">' + nxt + ((nxt === "x" ? S.dx : S.dy).length + 1) + " සටහන් කරන්න</button></div>" : '<p class="px-tip">✓ සියලු පාඨාංක ලබා ගෙන ඇත.</p><div class="px-row"><button type="button" class="px-btn wide" id="pxAgain">නැවත කරන්න</button></div>');
      }
      ctx.pane.innerHTML = h + results(); wire();
    }
    let hvT = 0;
    st.tick(dt => { hvT += dt; if (hvT > 120 && step === 1) { hvT = 0; const e = ctx.pane.querySelector("#pxHv"); if (e) e.textContent = S.H.toFixed(2) + " cm"; } return true; });
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { S.rd = {}; S.dx = []; S.dy = []; S.frozen = null; S.beaker = true; ctx.results.clear(); step = 1; vis(); render(); } });
      pane.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { S.rate = +b.dataset.r; pane.querySelectorAll("[data-r]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); vis(); });
      on(pane, "#pxCatch", () => {
        if (S.rate === 0) { ctx.hint("පළමුව T₁ විවෘත කර බුබුළු සෑදීමට ඉඩ හරින්න", 2400); return; }
        if (S.rate > 1) { ctx.hint("බිංදු ඉතා වේගයෙන් වැටේ; උපරිම මට්ටම් වෙනස ඇති මොහොත ඉතා කෙටි ය. T₁ මගින් බිංදු වැටීමේ වේගය අඩු කරන්න.", 3200); return; }
        const justBroke = S.lastMax && performance.now() - S.lastMax < 1600;
        if (S.H < Hmax * .97 && !justBroke) { ctx.hint("මට්ටම් වෙනස තවම උපරිමයට පැමිණ නැත. බුබුල ගිලිහෙන මොහොත තෙක් රැඳී සිට එවිටම ඔබන්න.", 3000); return; }
        S.frozen = Hmax; S.rate = 0; step = 2; st.fly(VIEWS.mano); vis(); render();
      });
      if (pane.querySelector("#pxScCv")) {
        if (step === 2) { const nk = ORDER.find(o => S.rd[o[0]] == null); M.scopeWire(pane, "pxSc", .6, () => S.scope.v, v => { S.scope.v = v; }, drawLevel(nk[0])); }
        else { const nxt = S.dx.length < 2 ? "x" : "y", cen = nxt === "x" ? d.x0 : d.y0;
          M.scopeWire(pane, "pxSc", .2, () => S.scope[nxt], v => { S.scope[nxt] = v; }, (g, W, H, at, P) => {
            const c = at(cen); g.fillStyle = "#c9d6df"; g.beginPath(); nxt === "x" ? g.arc(c, H / 2, .09 * P, 0, Math.PI * 2) : g.arc(W / 2, c, .09 * P, 0, Math.PI * 2); g.fill();
            g.fillStyle = "#3b4752"; g.beginPath(); nxt === "x" ? g.arc(c, H / 2, d.r * P, 0, Math.PI * 2) : g.arc(W / 2, c, d.r * P, 0, Math.PI * 2); g.fill(); }); }
      }
      on(pane, "#pxRdBtn", () => {
        const nk = ORDER.find(o => S.rd[o[0]] == null); if (!nk) return;
        if (Math.abs(S.scope.v - targetOf(nk[0])) > .002) { ctx.hint("හරස් කම්බිය නිවැරදි ලක්ෂ්‍යය මත හරියටම නාභිගත කරන්න (0.001 cm බොත්තම්)", 2800); return; }
        S.rd[nk[0]] = Math.round(S.scope.v * 1000) / 1000;
        if (nk[0] === "h2") { S.beaker = false; vis(); st.fly({ theta: .1, phi: 1.4, dist: 24, target: new T.Vector3(12, 8, 0) }); }
        if (nk[0] === "h4") { ctx.results.add(Object.assign({ ts: Date.now() }, S.rd)); step = 3; }
        render();
      });
      on(pane, "#pxEdge", () => {
        const nxt = S.dx.length < 2 ? "x" : "y", v = S.scope[nxt], cen = nxt === "x" ? d.x0 : d.y0;
        if (Math.min(Math.abs(v - cen + d.r), Math.abs(v - cen - d.r)) > .0015) { ctx.hint("හරස් කම්බිය කුහරයේ දාරය සමඟ හරියටම සමපාත කරන්න", 2600); return; }
        const arr = nxt === "x" ? S.dx : S.dy; if (arr.length && Math.abs(arr[0] - v) < .01) { ctx.hint("දැන් අනෙක් දාරය සමඟ සමපාත කරන්න", 2400); return; }
        arr.push(Math.round(v * 1000) / 1000); render();
      });
      on(pane, "#pxAgain", () => { S.rd = {}; S.dx = []; S.dy = []; S.frozen = null; S.H = 0; S.beaker = true; step = 1; vis(); st.fly(VIEWS.all); render(); });
    }
    vis(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     Guides (NIE A/L Physics Practical Handbook, Experiments 40–42), in Sinhala
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) භෞතික විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  function guide40() {
    return SRC + "40</div><h3>අණ්වීක්ෂ කදාවක් භාවිතයෙන් ජලයේ පෘෂ්ඨික ආතතිය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>අණ්වීක්ෂ කදාවක්, පෙට්‍රි දීසියක්, චතුර්දණ්ඩ තුලාවක්, ව’නියර කැලිපරයක්, කම්බි කැබලි කිහිපයක්, තනුක සෝඩියම් හයිඩ්‍රොක්සයිඩ් ද්‍රාවණයක්, තනුක නයිට්‍රික් අම්ල ද්‍රාවණයක් සහ මයික්‍රෝමීටර ඉස්කුරුප්පු ආමානයක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>කදාව තුලාවෙන් එල්ලා ඇති විට එහි පහළ පෘෂ්ඨය ජල පෘෂ්ඨයට යන්තම් ස්පර්ශ වන විට, කදාවේ පහළ පරිමිතිය මත ක්‍රියා කරන පෘෂ්ඨික ආතති බලය සංතුලනය කරන භාරය mg යැයි ද, ජලයේ පෘෂ්ඨික ආතතිය T යැයි ද, කදාවේ දිග හා ඝනකම පිළිවෙළින් a හා b යැයි ද ගනිමු. එවිට,</p>" +
      '<div class="eq">2(a + b)T = mg</div>' +
      "<h4>ක්‍රමය</h4><p>අණ්වීක්ෂ කදාව පළමුව තනුක හයිඩ්‍රොක්සයිඩ් ද්‍රාවණයෙන් ද, ඊළඟට තනුක නයිට්‍රික් අම්ල ද්‍රාවණයෙන් ද, අවසානයේ ජලයෙන් හොඳින් ද සෝදා පිරිසිදු කරන්න. ඉන් පසු කලිප් හා නූල් මගින් එය තුලාවෙන් තිරස්ව එල්ලා තුලාව සමතුලිතතාවට සීරුමාරු කරන්න. ජල බීකරය සෙමින් ඉහළට ගෙන 40.2 රූපයේ පරිදි කදාවේ පහළ පෘෂ්ඨය ජල පෘෂ්ඨයට යන්තම් ස්පර්ශ වීමට ඉඩ හරින්න. දැන් තුලාවේ සමතුලිතතාව බිඳ වැටේ. නැවත සමතුලිතතාව ලබා ගෙන ඒ සඳහා අවශ්‍ය වූ අමතර භාරය සොයන්න. කදාව ඉවත් කර එහි දිග ව’නියර කැලිපරයෙන් ද, ඝනකම මයික්‍රෝමීටර ඉස්කුරුප්පු ආමානයෙන් ද ස්ථාන තුනක දී මනින්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>කදාවේ ඝනකම (මධ්‍යන්‍ය) b</th><td>.......... cm</td></tr><tr><th>කදාවේ දිග (මධ්‍යන්‍ය) a</th><td>.......... cm</td></tr><tr><th>භාවිත කළ අමතර භාරය</th><td>.......... g</td></tr></table><p>සිද්ධාන්තය භාවිතයෙන් ජලයේ පෘෂ්ඨික ආතතිය (T) ගණනය කරන්න.</p>" +
      "<h4>නිගමනය</h4><p>ගණනයෙන් ලැබුණු ජලයේ පෘෂ්ඨික ආතතියේ අගය නිගමනය කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>ඔබේ ප්‍රතිඵල ජලයේ පෘෂ්ඨික ආතතියේ සම්මත අගය සමඟ සසඳා සාකච්ඡා කරන්න.</p>" +
      "<h4>සටහන</h4><p>ජලයේ පෘෂ්ඨික ආතතිය උෂ්ණත්වය සමඟ වෙනස් වන නිසා පරීක්ෂණය අතරතුර උෂ්ණත්වය සටහන් කර එම උෂ්ණත්වයට අනුව තීරණය කිරීම වඩාත් සුදුසු ය. ජලය වීදුරුව තෙත් කරන බවත් එබැවින් ස්පර්ශ කෝණය ශුන්‍ය බවත් උපකල්පනය කර ඇත. කදාව ජල පෘෂ්ඨයට යන්තම් ස්පර්ශ වන අවස්ථාව භාවිත කිරීමට සැලකිලිමත් විය යුතු ය; එසේ නොවුවහොත් උඩුකුරු තෙරපුමක් ඇති වන අතර එය ද සැලකිල්ලට ගත යුතු වේ. කදාව අවසන් වරට සේදීම සඳහා ආසුත ජලය නොව නළ ජලය භාවිත කළ යුතු ය. ආසුත ජලය නිෂ්පාදනයේ දී ග්‍රීස් වැනි ද්‍රව්‍ය භාවිත වන නිසා එහි තෙල් සහිත අපද්‍රව්‍ය තිබිය හැකි ය.</p>";
  }
  function guide41() {
    return SRC + "41</div><h3>කේශික උද්ගමන ක්‍රමයෙන් ජලයේ පෘෂ්ඨික ආතතිය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>දිග 15 cm පමණ වූ කේශික නළයක්, චල අණ්වීක්ෂයක්, බීකරයක්, සීරුමාරු කළ හැකි බංකුවක්, සෘජු කෝණයකට නැමූ පින් එකක් හෝ දර්ශකයක්, පිරිසිදු ජලය, තනුක සෝඩියම් හයිඩ්‍රොක්සයිඩ් හා තනුක නයිට්‍රික් අම්ල ද්‍රාවණ කුඩා ප්‍රමාණ, ආධාරකයක් සහ සිහින් රබර් වළලු.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>පෘෂ්ඨික ආතතිය T හා ඝනත්වය ρ වූ ද්‍රවයක් අරය r වූ කේශික නළයක h උසකට නගී නම්,</p>" +
      '<div class="eq">2T cos θ / r = hρg</div><p>මෙහි θ අදාළ ස්පර්ශ කෝණය යි. පිරිසිදු ජලය හා පිරිසිදු වීදුරුව අතර ස්පර්ශ කෝණය ශුන්‍ය ලෙස සැලකේ. එවිට,</p><div class="eq">2T / r = hρg</div>' +
      "<h4>ක්‍රමය</h4><p>කේශික නළය පළමුව තනුක සෝඩියම් හයිඩ්‍රොක්සයිඩ් ද්‍රාවණයෙන් ද, ඉන් පසු තනුක නයිට්‍රික් අම්ල ද්‍රාවණයෙන් ද, අවසානයේ පිරිසිදු ජලයෙන් ද සෝදා වියළා ගන්න. ජල බීකරය සීරුමාරු කළ හැකි බංකුව මත තබා, නැමූ පින් එක හෝ දර්ශකය රබර් වළලු මගින් කේශික නළයට සවි කර, 41.1 රූපයේ පරිදි නළයේ පහළ කෙළවර බීකරයේ ජලයේ යන්තම් ගිලෙන සේ නළය ආධාරකයට සිරස්ව සවි කරන්න.</p>" +
      "<p>ද්‍රවයේ කේශික උද්ගමනය සම්පූර්ණ වූ පසු සීරුමාරු කළ හැකි බංකුව පහත් කිරීමෙන් හෝ ඉහළ නැංවීමෙන් හෝ වෙනත් ක්‍රමයකින් පින් තුඩ ජල පෘෂ්ඨයට යන්තම් ස්පර්ශ වන සේ සකසන්න. නළයේ ජල මාවකය චල අණ්වීක්ෂයෙන් නිරීක්ෂණය කරන්න. (උඩු යටිකුරු වූ) ප්‍රතිබිම්බයේ මාවකයේ පතුල අණ්වීක්ෂයේ තිරස් හරස් කම්බිය ස්පර්ශ වන සේ නාභිගත කරන්න. අණ්වීක්ෂයේ සිරස් පරිමාණයේ පාඨාංකය (h₁) ලබා ගන්න. ඊළඟට ජල බීකරය ඉවත් කර, අණ්වීක්ෂය එහි සිරස් පරිමාණය දිගේ පහත් කර පින් තුඩ (හෝ දර්ශකය) නාභිගත කරන්න; එහි ප්‍රතිබිම්බය තිරස් හරස් කම්බිය ස්පර්ශ කරන විට සිරස් පරිමාණයේ පාඨාංකය (h₂) ලබා ගන්න. කේශික නළයේ අභ්‍යන්තර විෂ්කම්භය සෙවීම සඳහා 41.2 රූපයේ පරිදි චල අණ්වීක්ෂයේ හරස් කම්බි සමපාත කරමින්, එකිනෙකට ලම්බක විෂ්කම්භ දෙකක් සඳහා (x₁, x₂ හා y₁, y₂) පාඨාංක ලබා ගෙන සටහන් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>h₁</th><td>......</td><th>h₂</th><td>......</td></tr><tr><th>x₁</th><td>......</td><th>x₂</th><td>......</td></tr><tr><th>y₁</th><td>......</td><th>y₂</th><td>......</td></tr></table>" +
      '<div class="eq">කේශික උද්ගමනය h = h₁ − h₂ &nbsp;·&nbsp; මධ්‍යන්‍ය විෂ්කම්භය d = [(x₂ − x₁) + (y₂ − y₁)] / 2 &nbsp;·&nbsp; r = d/2</div><p>සිද්ධාන්තය භාවිතයෙන් ජලයේ පෘෂ්ඨික ආතතිය T ගණනය කරන්න.</p>' +
      "<h4>නිගමනය</h4><p>ගණනයෙන් ලැබුණු අගය ජලයේ පෘෂ්ඨික ආතතිය ලෙස නිගමනය කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>ප්‍රතිඵලවල නිරවද්‍යතාව වැඩි කිරීමට යෝජනා සාකච්ඡා කරන්න.</p>" +
      "<h4>සටහන</h4><p>නළය ද්‍රවයේ ගිලෙන ප්‍රමාණය වෙනස් කිරීමෙන් නළය දිගේ තවත් ස්ථාන කිහිපයක දී කේශික උද්ගමනය ලබා ගෙන පෘෂ්ඨික ආතතිය ගණනය කළ හැකි ය. මේ සියලු පෘෂ්ඨික ආතති අගයන්හි මධ්‍යන්‍යය ගැනීමෙන් කේශිකයේ ඒකාකාර නොවීම නිසා ඇති වන දෝෂය අවම කළ හැකි ය.</p>";
  }
  function guide42() {
    return SRC + "42</div><h3>ජේගර් ක්‍රමයෙන් ද්‍රවයක පෘෂ්ඨික ආතතිය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>ජේගර් උපකරණ කට්ටලයක්, බීකරයක්, පෘෂ්ඨික ආතතිය සෙවිය යුතු ද්‍රවය, භූමිතෙල් ප්‍රමාණයක්, චල අණ්වීක්ෂයක්, ලී කුට්ටියක් හෝ සීරුමාරු කළ හැකි බංකුවක් සහ ආධාරක දෙකක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>ද්‍රවයේ පෘෂ්ඨික ආතතිය T ද, එහි ඝනත්වය ρ₁ ද, මැනෝමීටරයේ භාවිත කරන භූමිතෙල්වල ඝනත්වය ρ₂ ද, උපකරණයේ කේශික නළයේ අරය r ද, මැනෝමීටරයේ ද්‍රව මට්ටම් අතර උපරිම උස h₂ ද, බීකරයේ ද්‍රව මට්ටමේ සිට කේශික නළයේ පහළ කෙළවර දක්වා ගැඹුර h₁ ද, වායුගෝලීය පීඩනය p₀ ද නම්,</p>" +
      '<div class="eq">බුබුල තුළ පීඩනය p₁ = p₀ + h₂ρ₂g &nbsp;·&nbsp; බුබුලෙන් පිටත පීඩනය p₂ = p₀ + h₁ρ₁g</div><div class="eq">බුබුලේ අතිරික්ත පීඩනය = p₁ − p₂ = (h₂ρ₂ − h₁ρ₁)g = 2T / r</div>' +
      "<h4>ක්‍රමය</h4><p>42.1 රූපයේ පරිදි ජේගර් උපකරණය සකසන්න. මැනෝමීටරයට ප්‍රමාණවත් භූමිතෙල් ප්‍රමාණයක් දමන්න. කේශික නළය ආධාරකයක සිරස්ව සවි කරන්න. ද්‍රවය සහිත බීකරය සීරුමාරු කළ හැකි බංකුව හෝ වෙනත් සුදුසු ආධාරකයක් මත තබා, කේශික නළයේ පහළ කෙළවර ද්‍රවයේ ගිලෙන සේ සකසන්න. නැමූ පින් එකක් හෝ දර්ශකයක් එහි තුඩ බීකරයේ ද්‍රව මට්ටම ස්පර්ශ කරන සේ කේශික නළයට සවි කරන්න. දැන් T₁ කරාමය විවෘත කර විශාල ෆ්ලාස්කුවට ජලය පිළිවෙළින් ගලන්නට ඉඩ හරින්න. ෆ්ලාස්කුවේ වැඩි වන පීඩනය නිසා කේශික නළයේ කෙළවරින් වාතය බුබුලක් ලෙස බීකරයේ ද්‍රවයට පිට වන අවස්ථාව ලබා ගන්න.</p>" +
      "<p>මැනෝමීටරයේ උපරිම උස වෙනස සෙවීමට, පළමුව A බාහුවේ ද්‍රව මට්ටමේ ඉහළම පිහිටීම නිරීක්ෂණය කර, එම පිහිටීමේ මාවකයේ පහළම ලක්ෂ්‍යයට චල අණ්වීක්ෂය නාභිගත කර, අණ්වීක්ෂයේ සිරස් පරිමාණයේ පාඨාංකය h₁ සටහන් කරන්න. ඊළඟට B බාහුවේ මාවකයේ පහළම පිහිටීම නිරීක්ෂණය කර, අණ්වීක්ෂය එම මාවකයට නාභිගත කර පාඨාංකය h₂ සටහන් කරන්න. පාඨාංක 42.1 වගුවේ ඇතුළත් කරන්න.</p>" +
      "<p>දැන් ද්‍රව බීකරය ඉවත් කර, කේශික නළයට සවි කළ පින් එකේ (හෝ දර්ශකයේ) තුඩ අණ්වීක්ෂයෙන් නිරීක්ෂණය කර, තුඩ තිරස් හරස් කම්බිය මත නාභිගත කර සිරස් පරිමාණයේ පාඨාංකය h₃ ලබා ගන්න (42.2 රූපය). ඒ ආකාරයෙන්ම අණ්වීක්ෂය කේශික නළයේ පහළ කෙළවරට නාභිගත කර පාඨාංකය h₄ ලබා ගන්න. මෙම පාඨාංක ද වගුවේ සටහන් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th>h₁</th><th>h₂</th><th>h₃</th><th>h₄</th><th>y₁</th><th>y₂</th><th>x₁</th><th>x₂</th></tr><tr><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr></table>" +
      '<div class="eq">h₁ = h₃ − h₄ &nbsp;·&nbsp; h₂ = h₁ − h₂ (පාඨාංක) &nbsp;·&nbsp; කේශික නළයේ විෂ්කම්භය = [(y₂ − y₁) + (x₂ − x₁)] / 2</div><p>ρ₁ හා ρ₂, h₁ හා h₂ සහ අරය r (= d/2) හි අගයන් සිද්ධාන්තයේ ප්‍රකාශනයට ආදේශ කර පෘෂ්ඨික ආතතිය T ගණනය කරන්න.</p>' +
      "<h4>නිගමනය</h4><p>ගණනයෙන් ලැබුණු T හි අගය ද්‍රවයේ පෘෂ්ඨික ආතතිය ලෙස නිගමනය කරන්න.</p>" +
      "<h4>සටහන</h4><p>ද්‍රවයේ ඇති බුබුලේ අරය වැඩි වන විට T₁ කරාමය සීරුමාරු කරමින් පුනීලයෙන් ජල බිංදු වැටීමේ වේගය අඩු කරන්න. බුබුල ගිලිහෙන විට මැනෝමීටරයේ මට්ටම් අතර උපරිම වෙනස ඇති වන අවස්ථාව කිහිප වරක් නිරීක්ෂණය කර, වඩාත් සුදුසු අවස්ථාවේ දී h₁ හා h₂ පාඨාංක ලබා ගන්න. බීකරයේ ද්‍රවය රත් කර, එක් එක් උෂ්ණත්වය නියතව තබමින් උෂ්ණත්ව කිහිපයක දී පාඨාංක ගැනීමෙන් විවිධ උෂ්ණත්වවල දී පෘෂ්ඨික ආතතිය සෙවිය හැකි ය; එමඟින් උෂ්ණත්වය සමඟ පෘෂ්ඨික ආතතියේ විචලනය අධ්‍යයනය කළ හැකි ය.</p>";
  }
})();
