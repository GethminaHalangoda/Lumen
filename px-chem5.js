/* Lumen Practicals · Chemistry · Experiments 41–45 (NIE A/L Chemistry Practical Handbook)
   41: Preparing soap (saponification of coconut oil, salting out, filtering, yield).
   42: Extracting cinnamon oil by steam distillation (then solvent extraction, drying and evaporation).
   43: Preparing biodiesel (transesterification, separating glycerol, burning test).
   44: Percentage of acetic acid in vinegar (titration with NaOH, phenolphthalein).
   45: Dissolved oxygen in water by the Winkler method (iodometric titration with starch).
   Uses PX.chemBench (px-chem2.js) and PX.chemKit (px-chem4.js: the burette, pH and colours). */
(function () {
  "use strict";
  const PX = window.PX, CK = PX.chemKit;
  const { Titrator, flowUI, pHof, pink, lerpHex, on, rnd } = CK;

  /* ---------- small shared pieces ---------- */
  function extras(B) {
    const T = B.T, st = B.st, scene = B.scene;
    const metal = new T.MeshStandardMaterial({ color: 0x9aa3ad, metalness: .85, roughness: .3 }), dark = new T.MeshStandardMaterial({ color: 0x2b3038, roughness: .5 });
    /** A conical flask that B.pour can pour into. */
    function cflask(x, z, name, size) {
      const s = size || 1, g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
      const prof = [[0, .05], [3.6, .05], [3.8, .4], [1.3, 7.2], [1.3, 9.6], [1.5, 9.8]].map(p => new T.Vector2(p[0] * s, p[1] * s));
      const gl = new T.Mesh(new T.LatheGeometry(prof, 40), B.glassMat(.24)); gl.renderOrder = 7; g.add(gl);
      const mat = B.liquidMat(0xf4f8ff, .5);
      const PER = .9 * s * s * s, F = B.fluid(mat, [[3.66, .12], [3.6, .5], [1.2, 7.2], [1.2, 9.7]].map(p => [p[0] * s, p[1] * s])); g.add(F.mesh);      // PER: volume units per cm3
      const low = B.liquidMat(0x9a6b2f, .75), F2 = B.fluid(low, [[3.66, .12], [3.6, .5], [1.2, 7.2], [1.2, 9.7]].map(p => [p[0] * s, p[1] * s])); g.add(F2.mesh);
      const f = { g, r: 3 * s, vol: 0, mat, low, F, PER,
        mouth: () => new T.Vector3(g.position.x, g.position.y + 9.8 * s, g.position.z),
        level: () => g.position.y + F.hAt(f.vol * PER),
        set(v) { f.vol = Math.max(0, v); F.mesh.rotation.y = 0; F2.off(); if (f.vol > .2) F.slice(.12 * s, F.hAt(f.vol * PER)); else F.off(); },
        /** two layers: k is the part of the volume lying at the bottom */
        layers(k) { const h = F.hAt(f.vol * PER * k); F.mesh.rotation.y = 0; F2.slice(.12 * s, h); F.slice(Math.max(.12 * s, h), F.hAt(f.vol * PER)); },
        /** the surface while the flask is swirled (a = lean of the surface, turn = where it leans to) */
        swirl(a, turn) { F2.off(); F.tilt(f.vol * PER, a); F.mesh.rotation.y = turn; },
        tilt(a) { F.mesh.rotation.y = 0; F2.off(); F.tilt(f.vol * PER, a); },
        color(c, op) { mat.color.set(c); if (op != null) mat.opacity = op; st.invalidate(); } };
      if (name) f.label = st.label(name, new T.Vector3(x, 12 * s, z), "tag");
      return f;
    }
    /** Tripod, gauze and Bunsen burner. */
    function burner(x, z) {
      const g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
      [0, 120, 240].forEach(a => { const leg = new T.Mesh(new T.CylinderGeometry(.3, .3, 12, 8), metal); const r = 4; leg.position.set(Math.cos(a * Math.PI / 180) * r, 6, Math.sin(a * Math.PI / 180) * r); g.add(leg); });
      const gz = new T.Mesh(new T.BoxGeometry(10, .2, 10), new T.MeshStandardMaterial({ color: 0x8c8f94, metalness: .6, roughness: .6 })); gz.position.y = 12.1; g.add(gz);
      const bb = new T.Mesh(new T.CylinderGeometry(2.2, 2.5, 1, 18), dark); bb.position.y = .5; g.add(bb);
      const bt = new T.Mesh(new T.CylinderGeometry(.7, .8, 6, 14), metal); bt.position.y = 3.8; g.add(bt);
      const fl = new T.Mesh(new T.ConeGeometry(.9, 3.6, 14, 1, true), new T.MeshBasicMaterial({ color: 0x5a8dff, transparent: true, opacity: .75, depthWrite: false, blending: T.AdditiveBlending })); fl.position.y = 8.6; fl.visible = false; g.add(fl);
      return { g, top: 12.2, on(v) { fl.visible = !!v; st.invalidate(); } };
    }
    /** A separating funnel with two layers; layers(top, bottom, colours). */
    function sepFunnel(x, y, z) {
      const g = new T.Group(); g.position.set(x, y, z); scene.add(g);
      const prof = [[.42, -1.2], [.42, 0], [.45, 2.2], [3.4, 9], [3.6, 12.5], [2.4, 14.6], [.9, 15.4], [.9, 16.5]].map(p => new T.Vector2(p[0], p[1]));
      const gl = new T.Mesh(new T.LatheGeometry(prof, 40), B.glassMat(.3)); gl.renderOrder = 7; g.add(gl);
      const blue = new T.MeshStandardMaterial({ color: 0x1e40af, roughness: .4 }), tap = new T.Mesh(new T.CylinderGeometry(.62, .62, 1, 20), blue); tap.position.y = 1.2; g.add(tap);
      const key = new T.Mesh(new T.CylinderGeometry(.2, .2, 2.2, 14), blue); key.rotation.z = Math.PI / 2; key.position.set(1, 1.2, 0); g.add(key); const grip = new T.Mesh(new T.BoxGeometry(.3, 1.7, .6), blue); grip.position.set(2.1, 1.2, 0); g.add(grip);
      const mA = B.liquidMat(0xf2cf6b, .55), mB = B.liquidMat(0xa9d8ff, .55);
      const inner = [[.34, 1.5], [.36, 2.2], [3.28, 9], [3.48, 12.5], [2.3, 14.5], [.8, 15.4]], bot = B.fluid(mB, inner), top = B.fluid(mA, inner); g.add(bot.mesh, top.mesh);
      const ring = new T.Mesh(new T.TorusGeometry(3.6, .25, 8, 28), metal); ring.rotation.x = Math.PI / 2; ring.position.set(x, y + 8.9, z); scene.add(ring);
      const rod = new T.Mesh(new T.CylinderGeometry(.45, .45, y + 16, 12), metal); rod.position.set(x - 6, (y + 16) / 2, z); scene.add(rod);
      const arm = new T.Mesh(new T.CylinderGeometry(.24, .24, 2.6, 12), metal); arm.rotation.z = Math.PI / 2; arm.position.set(x - 4.8, y + 8.9, z); scene.add(arm);
      const boss = new T.Mesh(new T.BoxGeometry(1.5, 1.5, 1.5), dark); boss.position.set(x - 6, y + 8.9, z); scene.add(boss);
      const sb = new T.Mesh(new T.BoxGeometry(10, .8, 8), dark); sb.position.set(x - 3, .4, z); scene.add(sb);
      return {
        g, mA, mB,
        /** heights of the two layers above the tap */
        set(hTop, hBot, cTop, cBot) {
          const y0 = 1.5, y1 = 2.2 + hBot, on = hBot > .05;
          if (on) bot.slice(y0, y1); else bot.off();
          if (hTop > .05) top.slice(on ? y1 : y0, y1 + hTop); else top.off();
          if (cTop != null) mA.color.set(cTop); if (cBot != null) mB.color.set(cBot); st.invalidate();
        },
        /** the same by volume: upper and lower layer */
        vol(vTop, vBot) { const h = bot.hAt(vBot), h2 = bot.hAt(vBot + vTop); if (vBot > .1) bot.slice(1.5, h); else bot.off(); if (vTop > .1) top.slice(vBot > .1 ? h : 1.5, h2); else top.off(); },
        levelOf: v => y + bot.hAt(v)
      };
    }
    return { cflask, burner, sepFunnel, metal, dark };
  }
  const goggles = S => '<div class="px-chips"><button type="button" class="px-chip" id="pxGog" aria-pressed="' + S.gog + '">ආරක්ෂක ඇස් කණ්ණාඩි ' + (S.gog ? "✓" : "") + "</button></div>";

  /* ============================================================
     41 Preparing soap
     ============================================================ */
  PX.register({ id: "soap41", guide: guide41, build: build41 });

  function build41(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui, X = extras(B);
    const S = { step: 1, gog: false, sap: 0, foam: 0, stirT: 0, heat: false, cooled: false, salted: false, mass: null, speed: 10, busy: false, fill: 0 };
    const fl = X.cflask(-2, 2, "ප්ලාස්කුව");
    const oil = B.cylinder(-16, 6, 0xf2d06b, "පොල්තෙල්"), eth = B.cylinder(-20, 0, 0xeef6ff, "එතනෝල්"), naoh = B.cylinder(-12, -2, 0xe8f2ff, "6 M NaOH");
    oil.userData.set(25); eth.userData.set(20); naoh.userData.set(25);
    const hb = X.burner(16, 0), bath = B.beaker(16, 0, 5.2, 7, "ජල තාපකය"); bath.g.position.y = hb.top; bath.set(60); bath.color(0xa9d6ff, .3);
    const ice = B.beaker(32, 4, 5, 6, "අයිස් තාපකය"); ice.set(70); ice.color(0xe6f6ff, .45);
    const salt = B.cylinder(4, 12, 0xf4f8ff, "සංතෘප්ත NaCl"); salt.userData.set(45);
    const funnel = new T.Group(); funnel.position.set(-28, 0, 12); funnel.visible = false; B.scene.add(funnel);
    const fFlask = new T.Mesh(new T.LatheGeometry([[0, .05], [3, .05], [3.2, .4], [1, 6], [1, 7.5]].map(p => new T.Vector2(p[0], p[1])), 32), B.glassMat(.25)); funnel.add(fFlask);
    const bfun = new T.Mesh(new T.CylinderGeometry(3.4, .8, 3, 28, 1, true), new T.MeshStandardMaterial({ color: 0xf5f5f0, roughness: .8, side: T.DoubleSide })); bfun.position.y = 9.5; funnel.add(bfun);
    const cake = new T.Mesh(new T.CylinderGeometry(2.9, 2.9, .9, 28), new T.MeshStandardMaterial({ color: 0xf6efd9, roughness: .9 })); cake.position.y = 10.6; cake.visible = false; funnel.add(cake);
    const curds = new T.Group(); fl.g.add(curds);
    for (let i = 0; i < 18; i++) { const c = new T.Mesh(new T.SphereGeometry(.35 + Math.random() * .3, 8, 6), new T.MeshStandardMaterial({ color: 0xf7f1df, roughness: .9 })); c.position.set(rnd(-2, 2), 4.6 + rnd(0, .8), rnd(-2, 2)); c.scale.y = .6; curds.add(c); }
    curds.visible = false;
    const o = st.orbit, VIEWS = { bench: { theta: 0, phi: 1.2, dist: st.camera.aspect < .9 ? 84 : 66, target: new T.Vector3(0, 9, 3) } };
    o.minDist = 12; o.maxDist = 160; o.panLimit = 40; Object.assign(o, VIEWS.bench); o.target.copy(VIEWS.bench.target); o.apply();
    st.panCenter = new T.Vector3(0, 9, 3);
    const nLaur = 25 * .8 / 221.3, theo = nLaur * 222.3;                // handbook assumptions: 80% lauric acid, molar volume 221.3 cm3/mol; sodium laurate 222.3 g/mol
    st.tick(dt => {
      const s = dt / 1000 * S.speed;
      if (S.heat && S.step === 2) {
        S.sap = Math.min(1, S.sap + s / 720);                          // about 12 minutes
        if (S.stirT > 0) { S.stirT -= dt / 1000; S.foam = Math.max(0, S.foam - s * .01); } else S.foam = Math.min(1, S.foam + s * .0025);
        fl.color(lerpHex(0xf3d77a, 0xf3ead2, S.sap, T), .55 + .4 * S.sap);
        const m = ctx.pane.querySelector("#pxSapBar"); if (m) m.style.width = (S.sap * 100).toFixed(0) + "%";
        const t = ctx.pane.querySelector("#pxSapT"); if (t) t.textContent = Math.round(S.sap * 15) + " min";
        if (S.foam > .6) ctx.hint("මිශ්‍රණය පෙණ නඟී! පෙණ සෑදීම වැළැක්වීමට නොකඩවා කලතන්න.", 1600);
        if (S.sap >= 1 && S.step === 2) { S.step = 3; S.heat = false; hb.on(false); render(); }
      }
      return S.heat;
    });
    function render() {
      let h = "";
      if (S.step === 1) h = ui.step(1, 5, "මිශ්‍රණය සකස් කිරීම", "250 cm³ කේතු ප්ලාස්කුවකට පොල්තෙල් 25 cm³, එතනෝල් 20 cm³ හා 6 mol dm⁻³ NaOH 25 cm³ එක් කර වීදුරු දණ්ඩකින් කලතන්න.",
        goggles(S) + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxMix"' + (S.busy ? " disabled" : "") + ">තෙල්, එතනෝල් හා NaOH එක් කරන්න</button></div><p class=\"px-tip\">⚠ සාන්ද්‍ර NaOH අතිශයින් දාහක හා විඛාදක ය. පරීක්ෂණය පුරා ඇස් ආරක්ෂක පළඳින්න.</p>");
      else if (S.step === 2) h = ui.step(2, 5, "නටන ජල තාපකයේ රත් කිරීම", "මිශ්‍රණය නටන ජල තාපකයක මිනිත්තු 10 – 15 ක් රත් කරන්න. පෙණ සෑදීම වැළැක්වීමට නොකඩවා කලතන්න. රත් කිරීම අවසානයේ මිශ්‍රණය පේස්ට් බවට පත් වේ.",
        '<div class="px-meter-row"><span>සැපොනීකරණය</span><div class="px-bar"><i id="pxSapBar" style="width:' + (S.sap * 100) + '%;background:linear-gradient(90deg,#f3d77a,#efe4c4)"></i></div><b id="pxSapT">' + Math.round(S.sap * 15) + " min</b></div>" +
        '<div class="px-chips">' + [5, 10, 20].map(sp => '<button type="button" class="px-chip" data-sp="' + sp + '" aria-pressed="' + (sp === S.speed) + '">×' + sp + "</button>").join("") + "</div>" +
        '<div class="px-row">' + (!S.heat ? '<button type="button" class="px-btn pri wide" id="pxHeat">ජල තාපකයේ තබා රත් කරන්න</button>' : '<button type="button" class="px-btn pri wide" id="pxStir">කලතන්න</button>') + "</div>");
      else if (S.step === 3) h = ui.step(3, 5, "සිසිල් කිරීම හා ලවණ එක් කිරීම", "රත් කිරීමෙන් පසු මිශ්‍රණය (දැන් සබන්) ජල තාපකයෙන් ඉවත් කර අයිස් තාපකයක සිසිල් කරන්න. ඉන් පසු සිසිල් කළ සබන් මිශ්‍රණයට සංතෘප්ත NaCl 150 cm³ එක් කරන්න. සබන් ද්‍රාවණයෙන් වෙන් වී (ලවණනය) පාවේ.",
        '<div class="px-row"><button type="button" class="px-btn ' + (S.cooled ? "" : "pri") + ' wide" id="pxCool"' + (S.cooled || S.busy ? " disabled" : "") + ">" + (S.cooled ? "✓ සිසිල් කළා" : "අයිස් තාපකයේ සිසිල් කරන්න") + '</button><button type="button" class="px-btn pri wide" id="pxSalt"' + (!S.cooled || S.busy ? " disabled" : "") + ">සංතෘප්ත NaCl එක් කරන්න</button></div>");
      else if (S.step === 4) h = ui.step(4, 5, "පෙරීම හා වියළීම", "කිරූ පෙරහන් කඩදාසියක් සහිත බුක්නර් පුනීලයක් භාවිතයෙන් සබන් පෙරා ගන්න. එකතු වූ සබන් පෙරහන් කඩදාසිය සමඟ ඉවත් කර කඩදාසි තුවාවලින් තද කර වියළා කිරන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxFilter"' + (S.busy ? " disabled" : "") + ">බුක්නර් පුනීලයෙන් පෙරා කිරන්න</button></div>");
      else {
        const eff = S.mass / theo * 100;
        h = ui.step(5, 5, "ගණනය", "පොල්තෙල්වල ලෝරික් අම්ලය 80% ක් හා සබන් නොසාදන සංයෝග 20% ක් ඇතැයි ද ලෝරික් අම්ලයේ මවුලික පරිමාව 221.3 cm³ mol⁻¹ ද ලෙස උපකල්පනය කරන්න.",
          '<div class="eq">n(ලෝරික් අම්ලය) = 25 × 0.80 / 221.3 = ' + nLaur.toFixed(4) + ' mol</div><div class="eq">සෛද්ධාන්තික ඵලය = ' + nLaur.toFixed(4) + " × 222.3 g mol⁻¹ (සෝඩියම් ලෝරේට්) = " + theo.toFixed(1) + " g</div>" +
          '<div class="px-readout"><div><small>ලැබුණු සබන්</small><b>' + S.mass.toFixed(1) + ' g</b></div><div><small>සෛද්ධාන්තික ඵලය</small><b>' + theo.toFixed(1) + ' g</b></div><div><small>ක්‍රියාවලියේ කාර්යක්ෂමතාව</small><b>' + eff.toFixed(0) + "%</b></div></div>" +
          '<p class="px-tip">NaOH ප්‍රමාණය 25 × 6 / 1000 = 0.15 mol වන අතර ලෝරික් අම්ලය ' + nLaur.toFixed(3) + " mol පමණක් බැවින් NaOH වැඩිපුර ඇත. එතනෝල් තෙල් හා ජලීය NaOH එකට මිශ්‍ර වීමට උපකාරී වේ.</p>" +
          '<div class="px-row"><button type="button" class="px-btn wide" id="pxAgain">නැවත කරන්න</button></div>');
      }
      ctx.pane.innerHTML = h; wire();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxGog", () => { S.gog = !S.gog; render(); });
      pane.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => { S.speed = +b.dataset.sp; pane.querySelectorAll("[data-sp]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
      on(pane, "#pxMix", async () => {
        if (!S.gog) { ctx.hint("සාන්ද්‍ර NaOH හැසිරවීමට පෙර ආරක්ෂක ඇස් කණ්ණාඩි පළඳින්න", 2800); return; }
        S.busy = true; render();
        await B.pour(oil, fl, 25, 0xf2d06b, () => fl.color(0xf2d06b, .7), true); await B.pour(eth, fl, 20, 0xeef6ff, null, true); await B.pour(naoh, fl, 25, 0xe8f2ff, () => fl.color(0xf3d77a, .6), true);
        S.busy = false; S.step = 2; render();
      });
      on(pane, "#pxHeat", async () => {
        S.busy = true; const from = fl.g.position.clone();
        await st.tween(900, k => { fl.g.position.lerpVectors(from, new T.Vector3(16, hb.top + .3, 0), k); fl.g.position.y += Math.sin(k * Math.PI) * 6; });
        fl.label && fl.label.visible(false); hb.on(true); S.heat = true; S.stirT = 2; S.busy = false; st.invalidate(); st.tick(() => S.heat); render();
      });
      on(pane, "#pxStir", () => { S.stirT = 6; const g = fl.g; st.tween(500, k => { g.rotation.y = Math.sin(k * Math.PI * 4) * .3; }); });
      on(pane, "#pxCool", async () => {
        S.busy = true; render(); const from = fl.g.position.clone();
        await st.tween(900, k => { fl.g.position.lerpVectors(from, new T.Vector3(32, .1, 4), k); fl.g.position.y += Math.sin(k * Math.PI) * 8; });
        S.cooled = true; S.busy = false; render();
      });
      on(pane, "#pxSalt", async () => {
        S.busy = true; render(); const from = fl.g.position.clone();
        await st.tween(700, k => fl.g.position.lerpVectors(from, new T.Vector3(-2, 0, 2), k));
        await B.pour(salt, fl, 45, 0xf4f8ff, k => fl.color(lerpHex(0xf3ead2, 0xe9f1f7, k, T), .5), true);
        curds.position.y = fl.level() - 5; curds.scale.set(.75, 1, .75); curds.visible = true; S.salted = true; S.busy = false; S.step = 4; render();
      });
      on(pane, "#pxFilter", async () => {
        S.busy = true; render(); funnel.visible = true;
        await st.tween(1600, k => { fl.g.position.set(-2 - 22 * Math.min(1, k * 1.6), 9 * Math.sin(Math.min(1, k * 1.6) * Math.PI / 2), 2 + 8 * Math.min(1, k * 1.6)); fl.g.rotation.z = -Math.max(0, k - .5) * 2.4; fl.tilt(fl.g.rotation.z); });
        curds.visible = false; cake.visible = true; fl.set(0);
        S.mass = theo * (.76 + rnd(0, .1)) * (S.foam > .6 ? .9 : 1);
        await st.tween(600, k => { fl.g.rotation.z = -1.2 * (1 - k); });
        S.busy = false; S.step = 5; render();
      });
      on(pane, "#pxAgain", () => {
        Object.assign(S, { step: 1, sap: 0, foam: 0, heat: false, cooled: false, salted: false, mass: null });
        fl.g.position.set(-2, 0, 2); fl.g.rotation.set(0, 0, 0); fl.set(0); fl.label && fl.label.visible(true); curds.visible = false; cake.visible = false; funnel.visible = false;
        oil.userData.set(25); eth.userData.set(20); naoh.userData.set(25); salt.userData.set(45); render();
      });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     42 Extracting cinnamon oil by steam distillation
     ============================================================ */
  PX.register({ id: "steam42", guide: guide42, build: build42 });

  function build42(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui, X = extras(B);
    const oilFrac = .018 + rnd(0, .012);                              // cinnamon leaf: about 1.8–3% oil
    const S = { step: 1, gog: false, ground: false, power: 0, temp: 28, dist: 0, first: null, end: null, ext: 0, dry: 0, heatSrc: null, mOil: 0, speed: 5, flask0: 52.316 + rnd(0, .4), busy: false };
    const hb = X.burner(-14, 0);
    const rb = new T.Mesh(new T.SphereGeometry(4.2, 28, 20), B.glassMat(.3)); rb.position.set(-14, hb.top + 4.2, 0); rb.renderOrder = 7; B.scene.add(rb);
    const rbLiq = new T.Mesh(new T.SphereGeometry(4, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), B.liquidMat(0xc89b6a, .55)); rbLiq.position.copy(rb.position); rbLiq.renderOrder = 3; rbLiq.visible = false; B.scene.add(rbLiq);
    const neck = new T.Mesh(new T.CylinderGeometry(.9, .9, 6, 16, 1, true), B.glassMat(.35)); neck.position.set(-14, hb.top + 10.5, 0); B.scene.add(neck);
    const thermo = new T.Mesh(new T.CylinderGeometry(.18, .18, 8, 10), B.glassMat(.6)); thermo.position.set(-14, hb.top + 15, 0); B.scene.add(thermo);
    const cond = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 22, 18, 1, true), B.glassMat(.35)); cond.rotation.z = Math.PI / 2 + .35; cond.position.set(-1, hb.top + 9.5, 0); cond.renderOrder = 7; B.scene.add(cond);
    const condIn = new T.Mesh(new T.CylinderGeometry(.35, .35, 23, 10), B.glassMat(.5)); condIn.rotation.copy(cond.rotation); condIn.position.copy(cond.position); B.scene.add(condIn);
    const recv = B.beaker(11, 2, 3.4, 8, "ලබා ගන්නා බීකරය"); recv.color(0xf3efe2, .5);
    const drop = new T.Mesh(new T.SphereGeometry(.16, 8, 6), B.liquidMat(0xf3efe2, .9)); drop.visible = false; B.scene.add(drop);
    const sep = X.sepFunnel(28, 10, 0); sep.g.visible = false;
    const mortar = new T.Mesh(new T.CylinderGeometry(3, 2, 2.6, 24, 1, true), new T.MeshStandardMaterial({ color: 0xe9e4da, roughness: .8, side: T.DoubleSide })); mortar.position.set(-30, 1.3, 8); B.scene.add(mortar);
    const leaves = new T.Mesh(new T.CylinderGeometry(2.6, 1.8, .8, 20), new T.MeshStandardMaterial({ color: 0x6b8f3a, roughness: .9 })); leaves.position.set(-30, 1.2, 8); B.scene.add(leaves);
    st.label("උෂ්ණත්වමානය", new T.Vector3(-14, hb.top + 20, 0), "tag"); st.label("කන්ඩෙන්සරය", new T.Vector3(-1, hb.top + 15, 0), "tag"); st.label("කුරුඳු කොළ 5.0 g", new T.Vector3(-30, 4.5, 8), "tag");
    const o = st.orbit, VIEWS = { bench: { theta: .05, phi: 1.2, dist: st.camera.aspect < .9 ? 92 : 74, target: new T.Vector3(-2, 12, 0) } };
    o.minDist = 12; o.maxDist = 180; o.panLimit = 40; Object.assign(o, VIEWS.bench); o.target.copy(VIEWS.bench.target); o.apply();
    st.panCenter = new T.Vector3(-2, 12, 0);
    let dropT = 0;
    // boiling point of the oil + water mixture: a little below 100 °C (p_water + p_oil = p_atm)
    const BP = 99.6;
    st.tick(dt => {
      const s = dt / 1000 * S.speed;
      if (S.step === 2) {
        const target = 28 + S.power * 110; S.temp += (Math.min(target, BP + (S.power > .85 ? .2 : 0)) - S.temp) * Math.min(1, s * .05);
        hb.on(S.power > .05);
        const rate = S.temp >= BP - .2 ? Math.max(0, (S.power - .3) * 1.2) : 0;   // drops a second
        if (rate > 0) { if (S.first == null) { S.first = Math.round(S.temp * 10) / 10; render(); } S.dist = Math.min(32, S.dist + rate * s * .05); recv.set(S.dist * 1.2); dropT += s * rate; drop.visible = true; drop.position.set(10.6, 10 - (dropT % 1) * 5, 2); }
        else drop.visible = false;
        if (S.power > .85 && S.dist > 0) ctx.hint("ඉතා වේගයෙන් නටයි — මිශ්‍රණය ඉහළට පෙණ නැඟී කන්ඩෙන්සරයට යා හැකි ය. තාපය අඩු කරන්න (තත්පර 2–3 කට බිංදුවක්).", 1500);
        const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(rate);
        if (S.dist >= 30 && S.step === 2) { S.end = Math.round(S.temp * 10) / 10; S.step = 3; S.power = 0; hb.on(false); drop.visible = false; render(); }
      }
      return S.step === 2;
    });
    const readout = rate => '<div><small>උෂ්ණත්වය</small><b>' + S.temp.toFixed(1) + ' °C</b></div><div><small>ආසවනය</small><b>' + S.dist.toFixed(0) + ' cm³</b></div><div><small>වේගය</small><b>' + (rate > 0 ? "තත්පර " + (1 / Math.max(.05, rate)).toFixed(1) + " කට බිංදුවක්" : S.power > 0 && S.temp > 28 + S.power * 110 - 3 && S.temp < BP - .3 ? "තාපය වැඩි කරන්න" : "—") + "</b></div>";
    function render() {
      let h = "";
      if (S.step === 1) h = ui.step(1, 5, "සාම්පලය සකස් කිරීම (සතිය 01)", "තෝරා ගත් කුළුබඩු (කුරුඳු කොළ) 5.0 g ක් කිරා වංගෙඩියකින් හා මෝල් ගසකින් කුඩු කර 250 cm³ වටකුරු පතුල් ප්ලාස්කුවකට දමන්න. ප්ලාස්කුවට ආසුත ජලය 50 cm³ එක් කර, රූපයේ පරිදි ආසවන උපකරණය අටවන්න.",
        goggles(S) + '<div class="px-row"><button type="button" class="px-btn wide" id="pxGrind"' + (S.ground ? " disabled" : "") + ">" + (S.ground ? "✓ කුඩු කළා" : "වංගෙඩියේ කුඩු කරන්න") + '</button><button type="button" class="px-btn pri wide" id="pxLoad"' + (S.busy ? " disabled" : "") + ">ප්ලාස්කුවට දමා ජලය 50 cm³ එක් කරන්න</button></div>");
      else if (S.step === 2) h = ui.step(2, 5, "හුමාල ආසවනය", "කන්ඩෙන්සරයේ ජලය සෙමින් ගලා යාමට සලස්වා, ද්‍රවය සෙමින් නටන පරිදි රත් කරන්න. පළමු බිංදුව පැමිණෙන විට උෂ්ණත්වය සටහන් කරන්න. තත්පර 2 – 3 කට බිංදුවක් පමණ ස්ථාවර වේගයක් පවත්වා ගෙන ආසවනය 30 mL පමණ එකතු කරන්න.",
        '<div class="px-readout" id="pxRd">' + readout(0) + '</div><div class="px-slider"><label><span>අඩු</span><span>තාපය</span><span>වැඩි</span></label><input type="range" id="pxPow" min="0" max="1" step="0.02" value="' + S.power + '"></div>' +
        '<div class="px-chips">' + [2, 5, 10].map(sp => '<button type="button" class="px-chip" data-sp="' + sp + '" aria-pressed="' + (sp === S.speed) + '">×' + sp + "</button>").join("") + "</div>" + (S.first != null ? '<p class="px-tip">පළමු බිංදුව පැමිණි උෂ්ණත්වය: ' + S.first.toFixed(1) + " °C — ජලයේ තාපාංකයට (100 °C) වඩා මඳක් අඩු ය.</p>" : "") + '<p class="px-tip">ආසවනය මුලින් වලාකුළු සහිතව පෙනෙන්නේ ඉතා කුඩා තෙල් බිංදු ජලයේ ඉමල්ෂනයක් ලෙස පවතින නිසා ය.</p>');
      else if (S.step === 3) h = ui.step(3, 5, "ද්‍රාවක නිස්සාරණය (සතිය 02)", "ආසවනය සම්පූර්ණයෙන් වෙන් කිරීමේ පුනීලයකට දමා ඩයික්ලෝරොමෙතේන් 10 cm³ එක් කර සොලවා, ස්ථර වෙන් වීමට ඉඩ හරින්න. කාබනික ස්ථරය පිරිසිදු ප්ලාස්කුවකට එකතු කරන්න. මෙම නිස්සාරණය තවත් දෙවරක් කරන්න. (ඩයික්ලෝරොමෙතේන් ජලයට වඩා ඝනත්වයෙන් වැඩි ය.)",
        '<p class="px-tip">නිස්සාරණ: ' + S.ext + " / 3</p>" + '<div class="px-row"><button type="button" class="px-btn wide" id="pxTop"' + (S.busy ? " disabled" : "") + '>ඉහළ ස්ථරය එකතු කරන්න</button><button type="button" class="px-btn wide" id="pxBot"' + (S.busy ? " disabled" : "") + ">පහළ ස්ථරය එකතු කරන්න</button></div>");
      else if (S.step === 4) h = ui.step(4, 5, "වියළීම හා ද්‍රාවකය ඉවත් කිරීම", "වියළන කාරකය (නිර්ජල සෝඩියම් සල්ෆේට්) ස්වල්පයක් එක් කරන්න — කැලතූ විට කැටි නොගැසී “හිම බෝලයක්” මෙන් පෙනෙන තෙක් එක් කරන්න. ඉන් පසු ද්‍රවය කලින් කිරූ ප්ලාස්කුවකට වත් කර ද්‍රාවකය ආසවනය කර ඉවත් කරන්න.",
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxDry">Na₂SO₄ ස්වල්පයක් එක් කරන්න (' + S.dry + ")</button></div>" +
        (S.dry > 0 ? '<p class="px-tip">' + (S.dry < 3 ? "කාරකය තවම කැටි ගැසේ — තවත් එක් කරන්න." : "✓ දැන් නිදහසේ පාවේ (හිම බෝලයක් මෙන්). ජලය ඉවත් වී ඇත.") + "</p>" : "") +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxSteamB"' + (S.dry < 3 ? " disabled" : "") + '>හුමාල තාපකයෙන් ද්‍රාවකය ඉවත් කරන්න</button><button type="button" class="px-btn wide" id="pxFlame"' + (S.dry < 3 ? " disabled" : "") + ">බන්සන් දාහකයෙන් රත් කරන්න</button></div>");
      else {
        const m1 = S.flask0 + S.mOil;
        h = ui.step(5, 5, "අස්වැන්න", "ප්ලාස්කුවේ පිටත ජල බිඳිති පිස දමා කිරන්න. ද්‍රාවක ශේෂය ඉවත් කිරීමට මිනිත්තු 10 ක් හුමාල තාපකයේ තබා නැවත කිරා ස්කන්ධ හානිය සසඳන්න.",
          '<div class="px-readout"><div><small>හිස් ප්ලාස්කුව</small><b>' + S.flask0.toFixed(3) + ' g</b></div><div><small>තෙල් සමඟ</small><b>' + m1.toFixed(3) + ' g</b></div><div><small>සගන්ධ තෙල්</small><b>' + S.mOil.toFixed(3) + ' g</b></div><div><small>අස්වැන්න</small><b>' + (S.mOil / 5 * 100).toFixed(1) + "%</b></div></div>" +
          '<div class="eq">n(තෙල්) / n(ජලය) = P(තෙල්) / P(ජලය)</div><p class="px-tip">P(ජලය) ≫ P(තෙල්) නිසා මිශ්‍රණය 100 °C ට මඳක් අඩු උෂ්ණත්වයක නටයි (මෙහි ' + (S.first || BP).toFixed(1) + " °C). එබැවින් ඉහළ තාපාංක ඇති, රත් කළ විට වියෝජනය විය හැකි සංයෝග මෘදු තත්ත්ව යටතේ ආසවනය වේ.</p>" +
          '<div class="px-row"><button type="button" class="px-btn wide" id="pxAgain">නැවත කරන්න</button></div>');
      }
      ctx.pane.innerHTML = h; wire();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxGog", () => { S.gog = !S.gog; render(); });
      pane.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => { S.speed = +b.dataset.sp; pane.querySelectorAll("[data-sp]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
      on(pane, "#pxGrind", async () => { await st.tween(1200, k => { leaves.scale.set(1, 1 - k * .5, 1); leaves.material.color.set(lerpHex(0x6b8f3a, 0x8a6a3b, k, T)); leaves.rotation.y = k * 6; }); S.ground = true; render(); });
      on(pane, "#pxLoad", async () => {
        if (!S.gog) { ctx.hint("පරීක්ෂණය සඳහා ආරක්ෂක ඇස් කණ්ණාඩි පළඳින්න", 2600); return; }
        if (!S.ground) { ctx.hint("පළමුව කුරුඳු කොළ කුඩු කරන්න — එවිට තෙල් පහසුවෙන් ඉවත් වේ", 2600); return; }
        S.busy = true; render(); await st.tween(800, k => { leaves.position.lerpVectors(new T.Vector3(-30, 1.2, 8), new T.Vector3(-14, hb.top + 2, 0), k); leaves.position.y += Math.sin(k * Math.PI) * 8; });
        leaves.visible = false; rbLiq.visible = true; S.busy = false; S.step = 2; st.tick(() => S.step === 2); render();
      });
      const pw = pane.querySelector("#pxPow"); if (pw) pw.oninput = () => { S.power = +pw.value; st.tick(() => S.step === 2); };
      const extract = async layer => {
        if (layer === "top") { ctx.hint("✗ ඩයික්ලෝරොමෙතේන් ජලයට වඩා ඝනයි — කාබනික (තෙල් සහිත) ස්ථරය පහළ ස්ථරයයි.", 3200); return; }
        S.busy = true; render(); sep.g.visible = true; sep.set(4.2, 4.4, 0xf3efe2, 0xe8d9b0);
        await st.tween(900, k => { sep.g.rotation.z = Math.sin(k * Math.PI * 6) * .3 * (1 - k); });
        await st.tween(800, k => { sep.set(4.2 + 2.2 * k, 4.4 * (1 - k)); });
        S.ext++; S.busy = false; if (S.ext >= 3) { S.step = 4; sep.g.visible = false; } render();
      };
      on(pane, "#pxTop", () => extract("top"));
      on(pane, "#pxBot", () => extract("bot"));
      on(pane, "#pxDry", () => { S.dry++; render(); });
      on(pane, "#pxFlame", () => ctx.hint("⚠ නැත! ඩයික්ලෝරොමෙතේන් / ඩයිඑතිල් ඊතර් වාෂ්ප භයානක ය; ඊතර් ඉතා ගිනි ගන්නා සුළු ය. ගිනිදැල් භාවිත නොකර හුමාල තාපකයක් හෝ තාපන ආවරණයක් භාවිත කරන්න.", 4200));
      on(pane, "#pxSteamB", async () => { S.busy = true; await st.tween(1200, () => {}); S.mOil = Math.round(5 * oilFrac * (.75 + rnd(0, .15)) * 1000) / 1000; S.busy = false; S.step = 5; render(); });
      on(pane, "#pxAgain", () => { Object.assign(S, { step: 1, ground: false, power: 0, temp: 28, dist: 0, first: null, end: null, ext: 0, dry: 0, mOil: 0 }); leaves.visible = true; leaves.scale.set(1, 1, 1); leaves.position.set(-30, 1.2, 8); leaves.material.color.set(0x6b8f3a); rbLiq.visible = false; recv.set(0); render(); });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     43 Preparing biodiesel
     ============================================================ */
  PX.register({ id: "bio43", guide: guide43, build: build43 });

  function build43(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui, X = extras(B);
    const S = { step: 1, gog: false, otemp: 28, heat: false, mixing: 0, ans: null, burned: false, busy: false, speed: 5 };
    const fl = X.cflask(-5, 2, "NaOH + මෙතනෝල්"), FX = -5, FZ = 2, OIL = 190 / 100;       // OIL: beaker volume units per cm3
    const meth = B.cylinder(-14, 0, 0xbcd9f5, "මෙතනෝල්"); meth.userData.set(25);
    const mFl = B.fluid(B.liquidMat(0xbcd9f5, .55), [[1.24, .75], [1.24, 18.4]]); meth.add(mFl.mesh);
    meth.userData.lip = new T.Vector3(1.5, 18.5, 0); meth.userData.tl = { f: mFl, per: Math.PI * 1.24 * 1.24 * .324, start: () => meth.userData.set(0) };
    // NaOH pellets, weighed out on a watch glass
    const dish = new T.Group(); dish.position.set(-11, .12, 11); B.scene.add(dish);
    const wg = new T.Mesh(new T.LatheGeometry([[0, .02], [1, .06], [2, .28], [2.8, .7], [2.9, .78]].map(p => new T.Vector2(p[0], p[1])), 40), B.glassMat(.5)); wg.renderOrder = 6; dish.add(wg);
    const naLab = st.label("NaOH 0.5 g", new T.Vector3(-11, 2.6, 11), "tag");
    const pMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .35 }), pellets = [];
    for (let i = 0; i < 9; i++) { const p = new T.Mesh(new T.SphereGeometry(.3, 14, 10), pMat), q = i * 2.4, w = i ? .45 + .11 * i : 0; p.scale.y = .62; p.position.set(Math.cos(q) * w, .24 + w * w * .09, Math.sin(q) * w); dish.add(p); pellets.push(p); }
    // warm oil on the tripod, with a thermometer standing in it
    const hb = X.burner(8, 0), oil = B.beaker(8, 0, 4.4, 8, "එළවළු තෙල් 100 cm³"); oil.g.position.y = hb.top; oil.label && oil.label.pos && (oil.label.pos.y = hb.top + 10.4); oil.set(100 * OIL); oil.color(0xf2c94c, .7); oil.g.children[0].rotation.y = Math.PI;       // the spout looks at the flask
    const oFl = B.fluid(oil.mat, [[4.34, .07], [4.34, 8]]); oil.g.add(oFl.mesh);
    oil.g.userData.lip = new T.Vector3(-4.6, 8.2, 0); oil.g.userData.label = oil.label; oil.g.userData.tl = { f: oFl, per: OIL, start: () => oil.set(0) };
    const thm = new T.Group(); thm.position.set(9.6, hb.top + .5, .8); thm.rotation.z = -.2; B.scene.add(thm);
    const tG = new T.Mesh(new T.CylinderGeometry(.24, .24, 12.5, 14), B.glassMat(.6)); tG.position.y = 6.5; tG.renderOrder = 7; thm.add(tG);
    const red = new T.MeshStandardMaterial({ color: 0xd11a1a, roughness: .35 }), tB = new T.Mesh(new T.SphereGeometry(.32, 16, 12), red); tB.position.y = .3; thm.add(tB);
    const tC = new T.Mesh(new T.CylinderGeometry(.1, .1, 1, 10), red); thm.add(tC);
    const setT = v => { const h = 1 + v / 110 * 11; tC.scale.y = h; tC.position.y = .3 + h / 2; }; setT(S.otemp);
    // separating funnel on its stand, with a small beaker under the stem
    const SX = 21, SY = 8.5, sep = X.sepFunnel(SX, SY, 1), dregs = B.beaker(SX, 1, 2.6, 5.4); dregs.g.position.y = .8; dregs.set(0); dregs.color(0x9a6b2f, .8); sep.mB.color.set(0x9a6b2f); sep.mB.opacity = .75;
    const sepLab = st.label("වෙන් කිරීමේ පුනීලය", new T.Vector3(SX, SY + 18.6, 1), "tag"), glyLab = st.label("ග්ලිසරෝල්", new T.Vector3(SX + 1, 8, 3), "tag"); glyLab.visible(false);
    const sepIn = { vol: 0, r: 3, mouth: () => new T.Vector3(SX, SY + 16.5, 1), level: () => sep.levelOf(sepIn.vol * fl.PER), set(v) { sepIn.vol = v; sep.vol(v * fl.PER, 0); } };
    fl.g.userData.lip = new T.Vector3(1.5, 9.8, 0); fl.g.userData.tl = { f: fl.F, per: fl.PER }; fl.g.userData.label = fl.label;
    // burning test: two half-soaked paper strips in clips on a heatproof mat
    const BX = -9, BZ = 12, rig = new T.Group(); rig.position.set(BX, 0, BZ); rig.visible = false; B.scene.add(rig);
    const mat = new T.Mesh(new T.BoxGeometry(17, .4, 7), new T.MeshStandardMaterial({ color: 0x59616e, roughness: .95 })); mat.position.y = .2; rig.add(mat);
    const strips = [0, 1].map(i => {
      const g = new T.Group(); g.position.set(-4 + i * 8, .4, 0); g.rotation.y = .25; rig.add(g);
      const box = (w, h, d, c, y, o) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .9 }, o))); m.position.y = y; g.add(m); return m; };
      box(3, .5, 2.2, 0x2f3742, .25, { roughness: .5 }); box(2.2, 1.3, .34, 0x9aa3ad, 1.05, { metalness: .7, roughness: .35 }).position.z = .24; box(2.2, 1.3, .34, 0x9aa3ad, 1.05, { metalness: .7, roughness: .35 }).position.z = -.24;
      const dry = box(1.7, 1, .08, 0xfaf6ea, 1), wet = box(1.7, 1, .08, i ? 0xe3bf57 : 0xeadca0, 1, { roughness: .35 }), char = box(1.74, .34, .1, 0x17130f, 1), ember = box(1.76, .09, .11, 0xff7a1a, 1, { emissive: 0xff5a10, emissiveIntensity: 1.6 });
      const f = new T.Mesh(new T.ConeGeometry(1, 3.6, 12, 1, true), new T.MeshBasicMaterial({ color: i ? 0xffa53a : 0xffd27a, transparent: true, opacity: .85, depthWrite: false, blending: T.AdditiveBlending })); f.visible = false; g.add(f);
      const LO = .6, MID = 5, s = { g, f, h: 9.4, fire: 0, set(h, fire) {
        s.h = h; const d = Math.min(MID, h) - LO, w = h - MID; dry.scale.y = Math.max(.05, d); dry.position.y = LO + d / 2; wet.visible = w > .03; wet.scale.y = Math.max(.03, w); wet.position.y = MID + w / 2;
        char.visible = h < 9.35; char.position.y = h - .1; ember.visible = fire > 0; ember.position.y = h - .3; f.visible = fire > 0; f.position.y = h + 1.55 * fire; f.scale.setScalar(Math.max(.05, fire)); st.invalidate(); } };
      s.set(9.4, 0); s.lab = st.label(i ? "එළවළු තෙල්" : "ජෛව ඩීසල්", new T.Vector3(BX - 4 + i * 8, 15.4, BZ), "tag"); s.lab.visible(false); return s;
    });
    const puffT = B.kit.canvasTex(64, 64, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w / 2); q.addColorStop(0, "rgba(60,60,64,.85)"); q.addColorStop(1, "rgba(60,60,64,0)"); g.fillStyle = q; g.fillRect(0, 0, w, w); });
    const puffs = [...Array(8)].map(() => { const p = new T.Sprite(new T.SpriteMaterial({ map: puffT, transparent: true, opacity: 0, depthWrite: false })); p.visible = false; rig.add(p); return p; });
    const tall = st.camera.aspect < .9, V = (x, y, z) => new T.Vector3(x, y, z), o = st.orbit, VIEWS = {
      bench: { theta: 0, phi: 1.22, dist: tall ? 82 : 62, target: V(4, 12.5, 2) }, flask: { theta: .05, phi: 1.2, dist: tall ? 44 : 34, target: V(-3, 9, 2) },
      sep: { theta: .12, phi: 1.3, dist: tall ? 58 : 48, target: V(SX - 3, 17, 1) }, burn: { theta: 0, phi: 1.3, dist: tall ? 42 : 34, target: V(BX, 8, BZ) } };
    o.minDist = 12; o.maxDist = 160; o.panLimit = 40; Object.assign(o, VIEWS.bench); o.target.copy(VIEWS.bench.target); o.apply();
    st.panCenter = V(4, 12, 2);
    const NAMES = [["bench", "සියල්ල"], ["flask", "ප්ලාස්කුව"], ["sep", "පුනීලය"]], look = k => { ctx.setViewBtn(k); return st.fly(VIEWS[k]); };
    ctx.views(NAMES, "bench", k => st.fly(VIEWS[k]));
    let ph = 0;
    const settle = () => { fl.g.position.set(FX, 0, FZ); };
    st.tick(dt => {
      const s = dt / 1000 * S.speed;
      if (S.heat) { S.otemp += ((28 + 70) - S.otemp) * Math.min(1, s * .01); setT(S.otemp); const r = ctx.pane.querySelector("#pxOT"); if (r) r.textContent = S.otemp.toFixed(0) + " °C"; if (S.otemp > 55) ctx.hint("⚠ තෙල් ඉතා උණුසුම් වේ. මෙතනෝල් 65 °C දී නටන නිසා 40 °C පමණ දී දාහකය ඉවත් කරන්න.", 1500); }
      if (S.mixing > 0 && S.mixing < 1) {
        S.mixing = Math.min(1, S.mixing + s / 240); fl.color(lerpHex(0xf2c94c, 0xe9c36a, S.mixing, T), .7); const m = ctx.pane.querySelector("#pxMixBar"); if (m) m.style.width = (S.mixing * 100) + "%";
        const calm = Math.min(1, (1 - S.mixing) / .15); ph += dt / 1000 * 9;                       // swirl, then stand still while the two layers appear
        fl.g.position.set(FX + Math.cos(ph) * .55 * calm, 0, FZ + Math.sin(ph) * .55 * calm);
        if (calm >= 1) fl.swirl(.3, -ph); else fl.layers(.2 * (1 - calm));
        if (S.mixing >= 1) { settle(); fl.layers(.2); render(); }
      }
      return S.heat || (S.mixing > 0 && S.mixing < 1);
    });
    function render() {
      let h = "";
      if (S.step === 1) h = ui.step(1, 5, "NaOH මෙතනෝල්වල දිය කිරීම", "250 cm³ එර්ලන්මයර් ප්ලාස්කුවකට NaOH 0.5 g ක් මෙතනෝල් සමඟ එක් කර, NaOH සම්පූර්ණයෙන් දිය වන තෙක් වේගයෙන් කලතන්න. NaOH මෙතනෝල් සමඟ ප්‍රතික්‍රියා කර මෙතොක්සයිඩ් ඇනායනය සාදයි.",
        goggles(S) + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxDis"' + (S.busy ? " disabled" : "") + ">NaOH 0.5 g හා මෙතනෝල් එක් කර කලතන්න</button></div>");
      else if (S.step === 2) h = ui.step(2, 5, "තෙල් රත් කිරීම", "භාවිත නොකළ එළවළු තෙල් 100 cm³ ක් 250 cm³ බීකරයක 40 °C පමණ දක්වා රත් කරන්න. (භාවිත කළ තෙල් නම් පෙරා ජලය ඉවත් කළ යුතු ය.)",
        '<div class="px-readout"><div><small>තෙල්වල උෂ්ණත්වය</small><b id="pxOT">' + S.otemp.toFixed(0) + ' °C</b></div></div><div class="px-row"><button type="button" class="px-btn ' + (S.heat ? "warn" : "") + ' wide" id="pxHeat">' + (S.heat ? "දාහකය ඉවත් කරන්න" : "දාහකය දල්වන්න") + '</button><button type="button" class="px-btn pri wide" id="pxNext"' + (S.busy ? " disabled" : "") + ">තෙල් NaOH-මෙතනෝල් වෙත එක් කරන්න</button></div>");
      else if (S.step === 3) h = ui.step(3, 5, "මිශ්‍ර කිරීම", "කලතමින් තෙල් සාම්පලය NaOH-මෙතනෝල් මිශ්‍රණයට හඳුන්වා දෙන්න. ස්ථර දෙකක් පෙනෙන තෙක් කැලතීම දිගටම කරගෙන යන්න.",
        '<div class="px-meter-row"><span>ප්‍රතික්‍රියාව</span><div class="px-bar"><i id="pxMixBar" style="width:' + (S.mixing * 100) + '%;background:linear-gradient(90deg,#f2c94c,#c99a3c)"></i></div></div>' +
        '<div class="px-chips">' + [2, 5, 10].map(sp => '<button type="button" class="px-chip" data-sp="' + sp + '" aria-pressed="' + (sp === S.speed) + '">×' + sp + "</button>").join("") + "</div>" +
        '<div class="px-row">' + (S.mixing === 0 ? '<button type="button" class="px-btn pri wide" id="pxStir">කලතන්න</button>' : S.mixing >= 1 ? '<button type="button" class="px-btn pri wide" id="pxSep"' + (S.busy ? " disabled" : "") + ">වෙන් කිරීමේ පුනීලයට දමන්න</button>" : '<button type="button" class="px-btn wide" disabled>කලතමින්…</button>') + "</div>");
      else if (S.step === 4) h = ui.step(4, 5, "ස්ථර හඳුනා ගැනීම", "අන්තර්ගතය වෙන් කිරීමේ පුනීලයකට දමා ස්ථර දෙක වෙන් වීමට ඉඩ හරින්න. ජෛව ඩීසල් (මෙතිල් එස්ටර) අඩංගු වන්නේ කුමන ස්ථරයේ ද?",
        '<div class="px-row"><button type="button" class="px-btn wide" data-a="top">ඉහළ ස්ථරය</button><button type="button" class="px-btn wide" data-a="bot">පහළ ස්ථරය</button></div>' +
        (S.ans ? '<p class="px-tip ' + (S.ans === "top" ? "px-good" : "") + '">' + (S.ans === "top" ? "✓ නිවැරදියි. ඉහළ ස්ථරය මෙතිල් එස්ටර (ජෛව ඩීසල්) ය; පහළ ඝන ස්ථරය ප්‍රධාන අතුරු ඵලය වන ග්ලිසරෝල් ය." : "✗ ග්ලිසරෝල් මෙතිල් එස්ටරවලට වඩා ඝනයි, එබැවින් එය පහළ ස්ථරයයි. ජෛව ඩීසල් ඉහළ ස්ථරයයි.") + '</p><div class="px-row"><button type="button" class="px-btn pri wide" id="pxTake">ඉහළ ස්ථරය වෙන් කර ගන්න</button></div>' : ""));
      else h = ui.step(5, 5, "දහන පරීක්ෂාව", "කඩදාසි තීරුවක අඩක් ජෛව ඩීසල්වල ද තවත් තීරුවක් එළවළු තෙල්වල ද පොඟවා දල්වා දහනයේ වේගය නිරීක්ෂණය කරන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxBurn"' + (S.burned ? " disabled" : "") + ">කඩදාසි තීරු දෙක දල්වන්න</button></div>" +
        (S.burned ? '<div class="px-tbl"><h4>නිරීක්ෂණ</h4><div class="px-tw"><table><tbody><tr><td>ජෛව ඩීසල්</td><td>ඉක්මනින් ගිනි ගෙන පිරිසිදු දැල්ලකින් වේගයෙන් දැවේ</td></tr><tr><td>එළවළු තෙල්</td><td>ගිනි ගැනීම අපහසුයි; සෙමින්, දුම් සහිතව දැවේ</td></tr></tbody></table></div></div><p class="px-tip">ජෛව ඩීසල්හි අණු කුඩා (මෙතිල් එස්ටර) නිසා දුස්ස්‍රාවිතාව අඩු වී පහසුවෙන් වාෂ්ප වී දැවේ. එය පුනර්ජනනීය ද්‍රව ඉන්ධනයකි.</p><div class="px-row"><button type="button" class="px-btn wide" id="pxAgain">නැවත කරන්න</button></div>' : ""));
      ctx.pane.innerHTML = h; wire();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxGog", () => { S.gog = !S.gog; render(); });
      pane.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => { S.speed = +b.dataset.sp; pane.querySelectorAll("[data-sp]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
      on(pane, "#pxDis", async () => {
        if (!S.gog) { ctx.hint("NaOH හා මෙතනෝල් හැසිරවීමට පෙර ආරක්ෂක ඇස් කණ්ණාඩි පළඳින්න", 2800); return; }
        S.busy = true; render(); look("flask"); naLab.visible(false);
        const d0 = dish.position.clone(), over = V(FX - 2.9, 11.2, FZ);
        await st.tween(900, k => { dish.position.lerpVectors(d0, over, k); dish.position.y += Math.sin(k * Math.PI) * 2; });
        await st.tween(400, k => { dish.rotation.z = -.55 * k; });
        const from = pellets.map(p => { fl.g.attach(p); return p.position.clone(); });
        await st.tween(1500, k => pellets.forEach((p, i) => {                                         // one after another through the neck, down to the bottom
          const u = Math.min(1, Math.max(0, k * 1.9 - i * .11)), a = Math.min(1, u / .35), b = Math.max(0, (u - .35) / .65), q = i * 2.4, w = .5 + .19 * i;
          p.position.set((from[i].x + (0 - from[i].x) * a) + Math.cos(q) * w * b * b, u < .35 ? from[i].y + (9.9 - from[i].y) * a : 9.9 - 9.55 * b * b, (from[i].z * (1 - a)) + Math.sin(q) * w * b * b);
        }), k => k);
        await st.tween(700, k => { dish.rotation.z = -.55 * (1 - k); dish.position.lerpVectors(over, d0, k); dish.position.y += Math.sin(k * Math.PI) * 2; });
        fl.color(0xbcd9f5, .5); await B.pour(meth, fl, 25, 0xbcd9f5, null, true);
        await st.tween(2600, k => { const c = Math.sin(k * Math.PI), q = k * Math.PI * 12; fl.g.position.set(FX + Math.cos(q) * .5 * c, 0, FZ + Math.sin(q) * .5 * c); fl.swirl(.26 * c + .001, -q); pellets.forEach((p, i) => { const z = Math.max(.001, 1 - k * (1.05 + i * .04)); p.scale.set(z, z * .62, z); }); }, k => k);
        pellets.forEach(p => p.visible = false); settle(); fl.set(25);
        S.busy = false; S.step = 2; look("bench"); render();
      });
      on(pane, "#pxHeat", () => { S.heat = !S.heat; hb.on(S.heat); if (S.heat) st.tick(() => S.heat); render(); });
      on(pane, "#pxNext", async () => {
        if (S.otemp < 35) { ctx.hint("තෙල් 40 °C පමණ දක්වා රත් කරන්න — උණුසුම් තෙල් වේගයෙන් ප්‍රතික්‍රියා කරයි.", 2600); return; }
        S.heat = false; hb.on(false); S.busy = true; render();
        const t0 = thm.position.clone(); await st.tween(500, k => { thm.position.set(t0.x + 6 * k, t0.y + 9 * k, t0.z); }); thm.visible = false;
        await B.pour(oil.g, fl, 100, 0xf2c94c, k => fl.color(lerpHex(0xbcd9f5, 0xf2c94c, Math.min(1, k * 2), T), .55 + .15 * k), true);
        S.busy = false; S.step = 3; look("flask"); render();
      });
      on(pane, "#pxStir", () => { S.mixing = .001; st.tick(() => S.mixing < 1); render(); });
      on(pane, "#pxSep", async () => {
        S.busy = true; render(); look("sep");
        await st.tween(500, k => { fl.g.position.x = FX + Math.sin(k * Math.PI * 6) * .4 * (1 - k); fl.swirl(.2 * (1 - k) + .001, k * 9); });       // shake it together again, then pour
        settle(); sep.mA.color.set(0xe0b45a); sep.mA.opacity = .8;
        await B.pour(fl.g, sepIn, 125, 0xe0b45a, null, true); fl.set(0); if (fl.label) fl.label.visible(false);
        const U = 125 * fl.PER;
        await st.tween(3200, k => { sep.vol(U * (1 - .2 * k), U * .2 * k); sep.mA.color.copy(lerpHex(0xe0b45a, 0xf4d566, k, T)); sep.mA.opacity = .8 - .25 * k; });       // glycerol sinks
        S.busy = false; S.step = 4; render();
      });
      pane.querySelectorAll("[data-a]").forEach(b => b.onclick = () => { S.ans = b.dataset.a; render(); });
      on(pane, "#pxTake", async () => {
        if (S.busy) return; S.busy = true; const U = 125 * fl.PER, st1 = new T.Mesh(new T.CylinderGeometry(.09, .09, 1, 10), B.liquidMat(0x9a6b2f, .9)); B.scene.add(st1);       // the lower layer runs out through the tap, the upper one stays
        await st.tween(2400, k => { sep.vol(U * .8, U * .2 * (1 - k)); dregs.set(U * .2 * k); const y0 = SY - 1.1, y1 = .9 + dregs.vol / (Math.PI * 2.54 * 2.54); st1.position.set(SX, (y0 + y1) / 2, 1); st1.scale.y = y0 - y1; }, k => k);
        B.kit.dispose(st1); glyLab.visible(true); await st.tween(900, () => {});
        rig.visible = true; dish.visible = meth.visible = fl.g.visible = false; meth.userData.label.visible(false); strips.forEach(s => s.lab.visible(true));
        ctx.views(NAMES.concat([["burn", "දහනය"]]), "burn", k => st.fly(VIEWS[k])); look("burn");
        S.busy = false; S.step = 5; render();
      });
      on(pane, "#pxBurn", async () => {
        const btn = pane.querySelector("#pxBurn"); btn.disabled = true; look("burn");
        await st.tween(5200, k => {
          const fast = Math.min(1, k / .62), slow = Math.max(0, (k - .14) / .86), j = Math.sin(k * 90) * .05;
          strips[0].set(9.4 - 7.6 * fast, fast < 1 ? Math.min(1, k * 14) * (1.05 + j) : 0);
          strips[1].set(9.4 - 2.7 * slow, slow > 0 ? Math.min(1, slow * 5) * (.66 + j) : 0);
          puffs.forEach((p, i) => { const u = (k * 3.2 + i / puffs.length) % 1, on = slow > .05; p.visible = on; p.position.set(4 + Math.sin(i * 2.1 + u * 3) * (.3 + u), strips[1].h + 3 + u * 7, 0); p.scale.setScalar(1.2 + u * 3); p.material.opacity = on ? Math.min(1, slow * 4) * Math.sin(u * Math.PI) * .75 : 0; });
        }, k => k);
        strips[1].set(strips[1].h, 0); puffs.forEach(p => p.visible = false); S.burned = true; render();
      });
      on(pane, "#pxAgain", () => ctx.hint("නැවත කිරීමට පරීක්ෂණය වසා නැවත විවෘත කරන්න", 2400));
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     44 Percentage of acetic acid in vinegar
     ============================================================ */
  PX.register({ id: "vin44", guide: guide44, build: build44 });

  function build44(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui;
    let d = PX.store.get("px-vin44", null);
    if (!d) { d = { c: .73 + rnd(0, .08), label: 4.5 }; PX.store.set("px-vin44", d); }   // mol dm-3 acetic acid (label 4.5% w/v)
    const cB = .200, Ka = 1.8e-5;
    const tt = Titrator(B, 6, 0, "0.200 M NaOH");
    const bottle = new T.Group(); bottle.position.set(-14, 0, 2); B.scene.add(bottle);
    const bb = new T.Mesh(new T.CylinderGeometry(2.6, 2.6, 10, 24), B.glassMat(.4)); bb.position.y = 5; bottle.add(bb);
    const bl = new T.Mesh(new T.CylinderGeometry(2.45, 2.45, 8, 24), B.liquidMat(0xf5e9c8, .45)); bl.position.y = 4.2; bottle.add(bl);
    const bc = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 1.4, 16), new T.MeshStandardMaterial({ color: 0xc81e1e })); bc.position.y = 11; bottle.add(bc);
    st.label("විනාකිරි · 4.5% (w/v)", new T.Vector3(-14, 13.5, 2), "tag");
    const o = st.orbit, VIEWS = { bench: st.camera.aspect < .9 ? { theta: -.35, phi: 1.18, dist: 80, target: new T.Vector3(0, 20, 0) } : { theta: -.3, phi: 1.15, dist: 68, target: new T.Vector3(0, 20, 0) }, flask: { theta: -.2, phi: 1.3, dist: 26, target: new T.Vector3(6, 6, 0) } };
    o.minDist = 12; o.maxDist = 200; o.panLimit = 40; Object.assign(o, VIEWS.bench); o.target.copy(VIEWS.bench.target); o.apply();
    st.panCenter = new T.Vector3(0, 20, 0);
    ctx.views([["bench", "සියල්ල"], ["flask", "ප්ලාස්කුව"]], "bench", k => st.fly(VIEWS[k]));
    let step = 1, justAdded = 0;
    const pHAt = va => { const V = (5 + 10 + va) / 1000; return pHof(cB * va / 1000 / V, 0, d.c * .005 / V, Ka); };
    const readout = () => '<div><small>බියුරෙට්ටු පාඨාංකය</small><b>' + tt.reading().toFixed(2) + ' cm³</b></div><div><small>ආරම්භක පාඨාංකය</small><b>' + tt.r0.toFixed(2) + " cm³</b></div>";
    tt.onFlow = () => { const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); };
    function results() {
      const rows = ctx.results.all();
      const avg = rows.length ? rows.reduce((a, r) => a + r.v, 0) / rows.length : null, M = avg != null ? cB * avg / 5 : null, pc = M != null ? M * 60.05 / 10 : null;
      return '<div class="px-tbl"><h4>ප්‍රතිඵල' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" +
        (rows.length ? '<div class="px-tw"><table><thead><tr><th>උත්සාහය</th><th>විනාකිරි</th><th>NaOH / cm³</th></tr></thead><tbody>' + rows.map((r, i) => "<tr" + (justAdded === r.ts ? ' class="new"' : "") + "><td>" + (i + 1) + "</td><td>5.00 cm³</td><td>" + r.v.toFixed(2) + "</td></tr>").join("") + "</tbody></table></div>" +
          '<div class="px-readout"><div><small>සාමාන්‍ය NaOH පරිමාව</small><b>' + avg.toFixed(2) + ' cm³</b></div><div><small>ඇසිටික් අම්ලයේ මවුලිකතාව</small><b>' + M.toFixed(3) + ' mol dm⁻³</b></div><div><small>% (w/v)</small><b>' + pc.toFixed(2) + '%</b></div><div><small>ලේබලයේ අගයට සාපේක්ෂ දෝෂය</small><b>' + Math.abs((pc - d.label) / d.label * 100).toFixed(1) + "%</b></div></div>" +
          '<p class="px-tip">M = 0.200 × V / 5.00; % (w/v) = M × 60.05 / 10. බෝතලයේ සඳහන් ' + d.label + "% අගය සමඟ සසඳන්න.</p>" : '<div class="px-empty">නව විනාකිරි සාම්පල සමඟ අනුමාපන තුනක් කරන්න.</div>') + "</div>";
    }
    function render() {
      let h;
      if (step === 1) h = ui.step(1, 2, "සාම්පලය සකස් කිරීම", "5.00 cm³ පරිමාමිතික පිපෙට්ටුවකින් විනාකිරි 5.00 cm³ ක් 100 cm³ අනුමාපන ප්ලාස්කුවකට එක් කරන්න (පිපෙට්ටුව පිඹීමෙන් තොරව, තුඩ ප්ලාස්කුවේ බිත්තියේ ස්පර්ශ කරමින් හිස් කරන්න). ෆීනොප්තලීන් බිංදු කිහිපයක් හා ආසුත ජලය 10 cm³ පමණ එක් කරන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxPrep">විනාකිරි 5.00 cm³ + ජලය + දර්ශකය</button></div>');
      else h = ui.step(2, 2, "0.200 M NaOH සමඟ අනුමාපනය", "ප්ලාස්කුව කරකවමින් NaOH බිංදුවෙන් බිංදුව එක් කරන්න. මද රෝස පැහැයක් ස්ථිරව පෙනෙන තෙක් අනුමාපනය කරන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" + flowUI(tt) + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxEnd">අන්ත ලක්ෂ්‍යය සටහන් කරන්න</button></div>');
      ctx.pane.innerHTML = h + results(); justAdded = 0; wire();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      on(pane, "#pxPrep", async () => {
        tt.fill(Math.round(rnd(0, .6) * 20) / 20); tt.setFlask(0, null);
        await st.tween(900, k => { tt.setFlask(15 * k, null); tt.empty = false; tt.visuals(); });
        tt.setFlask(15.2, pHAt); tt.ind = true; tt.visuals(); step = 2; st.fly(VIEWS.flask); render();
      });
      pane.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { tt.flow = +b.dataset.f; tt.visuals(); pane.querySelectorAll("[data-f]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
      on(pane, "#pxDrop", () => { tt.flow = 0; tt.va = Math.min(49, tt.va + .05); tt.visuals(); tt.onFlow(); pane.querySelectorAll("[data-f]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.f === "0"))); });
      on(pane, "#pxEnd", () => {
        tt.flow = 0; tt.visuals();
        if (tt.colour().k < .1) { ctx.hint("තවම රෝස පැහැයක් නැත. මද රෝස පැහැයක් ස්ථිරව පවතින තෙක් NaOH එක් කරන්න.", 2800); return; }
        const v = Math.round(tt.va * 20) / 20, vTrue = d.c * 5 / cB;
        if (v - vTrue > .3) ctx.hint("අන්ත ලක්ෂ්‍යය ඉක්මවා ගොස් ඇත (" + (v - vTrue).toFixed(2) + " cm³ අමතරව). තද රෝස පැහැයක් අන්ත ලක්ෂ්‍යය පසු වූ බව පෙන්වයි.", 3600);
        const ts = Date.now(); ctx.results.add({ v, ts }); justAdded = ts; step = 1; st.fly(VIEWS.bench); render();
      });
    }
    tt.fill(0); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     45 Dissolved oxygen by the Winkler method
     ============================================================ */
  PX.register({ id: "do45", guide: guide45, build: build45 });

  function build45(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui;
    let d = PX.store.get("px-do45", null);
    if (!d) { d = { DO: 6.8 + rnd(0, 1), cT: .0100 * (1 + rnd(-.03, .03)), temp: 27 + rnd(0, 2) }; PX.store.set("px-do45", d); }
    const nIO3 = .00167 * .010, nI2std = 3 * nIO3, vStdTrue = 2 * nI2std / d.cT * 1000;       // standardization titre
    const S = { step: 1, rinsed: 0, filled: false, splash: false, tipBelow: null, fixed: false, starch: false, mode: "std", vStd: null, cT: null, extraO2: 0, vS: null, busy: false };
    const tt = Titrator(B, 8, 0, "Na₂S₂O₃");
    const bottle = new T.Group(); bottle.position.set(-14, 0, 2); B.scene.add(bottle);
    const bb = new T.Mesh(new T.CylinderGeometry(3, 3, 11, 28), new T.MeshPhysicalMaterial({ color: 0x5a3a1e, transparent: true, opacity: .55, roughness: .1, clearcoat: 1, depthWrite: false })); bb.position.y = 5.5; bb.renderOrder = 7; bottle.add(bb);
    const bLiq = new T.Mesh(new T.CylinderGeometry(2.85, 2.85, 1, 28), B.liquidMat(0xd8ecff, .5)); bLiq.renderOrder = 3; bottle.add(bLiq);
    const ppt = new T.Mesh(new T.CylinderGeometry(2.8, 2.8, 1.6, 28), new T.MeshStandardMaterial({ color: 0x8a5a2b, roughness: .9, transparent: true, opacity: 0 })); ppt.position.y = 1; bottle.add(ppt);
    const stop = new T.Mesh(new T.CylinderGeometry(1.2, 1, 1.6, 16), new T.MeshStandardMaterial({ color: 0x3a2a1c })); stop.position.y = 11.8; bottle.add(stop);
    st.label("තද පැහැ නියැදි බෝතලය", new T.Vector3(-14, 14.5, 2), "tag");
    const setBottle = (lv, col) => { bLiq.visible = lv > .05; bLiq.scale.y = Math.max(.01, lv); bLiq.position.y = .2 + lv / 2; if (col != null) bLiq.material.color.set(col); st.invalidate(); };
    setBottle(0);
    const o = st.orbit, VIEWS = { bench: st.camera.aspect < .9 ? { theta: -.3, phi: 1.18, dist: 82, target: new T.Vector3(-2, 18, 0) } : { theta: -.3, phi: 1.15, dist: 68, target: new T.Vector3(-2, 18, 0) }, flask: { theta: -.2, phi: 1.3, dist: 26, target: new T.Vector3(8, 6, 0) } };
    o.minDist = 12; o.maxDist = 200; o.panLimit = 40; Object.assign(o, VIEWS.bench); o.target.copy(VIEWS.bench.target); o.apply();
    st.panCenter = new T.Vector3(-2, 18, 0);
    ctx.views([["bench", "සියල්ල"], ["flask", "ප්ලාස්කුව"]], "bench", k => st.fly(VIEWS[k]));
    // iodine colour: yellow-brown fading to pale straw; with starch, blue-black until the end point
    let veq = 0;
    tt.colourFn = va => {
      const f = Math.max(0, 1 - va / veq);
      if (S.starch) return f > .002 ? { c: lerpHex(0xc9d8ff, 0x1b2a6e, Math.pow(f, .25), T), op: .55 + .35 * Math.pow(f, .25), k: f } : { c: new T.Color(0xf4f8ff), op: .38, k: 0 };
      return { c: lerpHex(0xfbf6e4, 0xc9821f, Math.pow(f, .6), T), op: .45 + .35 * Math.pow(f, .6), k: f };
    };
    const readout = () => '<div><small>බියුරෙට්ටු පාඨාංකය</small><b>' + tt.reading().toFixed(2) + ' cm³</b></div><div><small>ආරම්භක පාඨාංකය</small><b>' + tt.r0.toFixed(2) + " cm³</b></div>";
    tt.onFlow = () => { const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); };
    function render() {
      let h = "";
      if (S.step === 1) h = ui.step(1, 5, "ජල සාම්පලය එකතු කිරීම", "සාම්පලය එකතු කිරීමට පෙර සාම්පල බෝතලය සාම්පල ජලයෙන් දෙවරක් සේදන්න. සේදීමෙන් පසු ජලයට වායු බුබුළු ඇතුළු නොවන සේ සෙමින් බෝතලය පුරවා මූඩිය වසන්න.",
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxRinse"' + (S.rinsed >= 2 ? " disabled" : "") + ">සාම්පල ජලයෙන් සෝදන්න (" + S.rinsed + '/2)</button></div><div class="px-row"><button type="button" class="px-btn pri wide" id="pxFill">බිත්තිය ඔස්සේ සෙමින් පුරවන්න</button><button type="button" class="px-btn wide" id="pxSplash">වේගයෙන් වත් කරන්න</button></div>');
      else if (S.step === 2) h = ui.step(2, 5, "සාම්පලය ස්ථිර කිරීම", "සාම්පලය ලබා ගත් වහාම 3 mol dm⁻³ MnCl₂ 1 cm³ ක් හා KI (8 mol dm⁻³ NaOH තුළ) 1 cm³ ක් එක් කරන්න. මෙය පිපෙට්ටුවේ තුඩ ජල සාම්පලයේ ගිල්වා කළ යුතු ය.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxBelow">තුඩ පෘෂ්ඨයට පහළින් ගිල්වා එක් කරන්න</button><button type="button" class="px-btn wide" id="pxAbove">පෘෂ්ඨයට ඉහළින් බිංදු දමන්න</button></div>' +
        (S.fixed ? '<p class="px-tip">දුඹුරු අවක්ෂේපයක් සෑදුණි: ද්‍රාවිත O₂ මඟින් Mn(OH)₂ ඔක්සිකරණය වී Mn(III)/Mn(IV) ඔක්සයිඩ් හයිඩ්‍රොක්සයිඩ් සෑදේ. (ඔක්සිජන් නොමැති නම් අවක්ෂේපය සුදු පැහැ වේ.)</p><div class="px-row"><button type="button" class="px-btn pri wide" id="pxToStd">Na₂S₂O₃ ප්‍රමිතිකරණයට යන්න</button></div>' : ""));
      else if (S.step === 3 || S.step === 4) {
        const std = S.step === 3;
        h = ui.step(S.step, 5, std ? "Na₂S₂O₃ ද්‍රාවණය ප්‍රමිතිකරණය" : "සාම්පල විශ්ලේෂණය",
          std ? "එර්ලන්මයර් ප්ලාස්කුවකට KIO₃ (0.00167 mol dm⁻³) 10.00 cm³ හා H₂SO₄ 1 cm³ එක් කරන්න. KI 1 cm³ එක් කර, ඔරලෝසු වීදුරුවකින් වසා මිනිත්තු 5 – 10 ක් අඳුරේ තබන්න. ලා කහ පැහැයක් ලැබෙන තෙක් Na₂S₂O₃ සමඟ අනුමාපනය කර, පිෂ්ටය බිංදු කිහිපයක් එක් කර ද්‍රාවණය අවර්ණ වන තෙක් අනුමාපනය කරන්න."
            : "විශ්ලේෂණයට මොහොතකට පෙර සාම්පල බෝතලයට 50% H₂SO₄ 1 cm³ එක් කර බෝතලය කිහිප වරක් පෙරළන්න — තද කහ පැහැයක් ලැබේ. සාම්පලයෙන් 200 cm³ ක් ප්‍රමිතිගත Na₂S₂O₃ සමඟ පිෂ්ට දර්ශකය භාවිතයෙන් අනුමාපනය කරන්න.",
          '<div class="px-readout" id="pxRd">' + readout() + "</div>" + flowUI(tt, '<div class="px-row"><button type="button" class="px-btn wide" id="pxStarch"' + (S.starch ? " disabled" : "") + ">" + (S.starch ? "✓ පිෂ්ටය එක් කළා" : "පිෂ්ට දර්ශකය එක් කරන්න") + "</button></div>") +
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxEnd">අන්ත ලක්ෂ්‍යය සටහන් කරන්න</button></div>');
      } else {
        const DO = (S.cT * S.vS / 1000) / 4 * 32 * 1000 / .2;
        h = ui.step(5, 5, "ද්‍රාවිත ඔක්සිජන් ප්‍රමාණය", "O₂ මවුලයක් I₂ මවුල 2 ක් නිදහස් කරයි; එය S₂O₃²⁻ මවුල 4 ක් සමඟ ප්‍රතික්‍රියා කරයි.",
          '<div class="eq">2Mn²⁺ + 4OH⁻ + O₂ → 2MnO(OH)₂ ⟶ MnO(OH)₂ + 2I⁻ + 4H⁺ → Mn²⁺ + I₂ + 3H₂O ⟶ I₂ + 2S₂O₃²⁻ → 2I⁻ + S₄O₆²⁻</div>' +
          '<div class="px-readout"><div><small>Na₂S₂O₃ සාන්ද්‍රණය</small><b>' + S.cT.toFixed(4) + ' mol dm⁻³</b></div><div><small>සාම්පල අනුමාපකය</small><b>' + S.vS.toFixed(2) + ' cm³</b></div><div><small>ද්‍රාවිත O₂ (DO)</small><b>' + DO.toFixed(1) + ' mg L⁻¹</b></div><div><small>සාම්පලයේ උෂ්ණත්වය</small><b>' + d.temp.toFixed(0) + " °C</b></div></div>" +
          '<p class="px-tip">DO = (c × V / 1000) ÷ 4 × 32 g mol⁻¹ × 1000 ÷ 0.200 L. ' + d.temp.toFixed(0) + " °C දී සංතෘප්ත ජලයේ DO 7.8 mg L⁻¹ පමණ වේ. උෂ්ණත්වය වැඩි වන විට වායුවල ද්‍රාව්‍යතාව අඩු වේ." + (S.extraO2 > 0 ? " ⚠ සාම්පලයට වාතය මිශ්‍ර වූ නිසා (වේගයෙන් වත් කිරීම හෝ පෘෂ්ඨයට ඉහළින් ප්‍රතිකාරක එක් කිරීම) ලැබුණු අගය සැබෑ අගයට වඩා වැඩි ය." : "") + "</p>" +
          '<div class="px-row"><button type="button" class="px-btn wide" id="pxAgain">නැවත කරන්න</button></div>');
      }
      ctx.pane.innerHTML = h; wire();
    }
    function startTitration(mode) {
      S.mode = mode; S.starch = false;
      veq = mode === "std" ? vStdTrue : (d.DO + S.extraO2) / 1000 * .2 / 32 * 4 / d.cT * 1000;
      tt.fill(Math.round(rnd(0, .8) * 20) / 20); tt.setFlask(mode === "std" ? 12 : 40, null); tt.empty = false; tt.ind = true; tt.visuals();
      st.fly(VIEWS.flask);
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxRinse", async () => { await st.tween(700, k => setBottle(Math.sin(k * Math.PI) * 4, 0xd8ecff)); S.rinsed++; render(); });
      const fill = async splash => {
        if (S.rinsed < 2) { ctx.hint("පළමුව බෝතලය සාම්පල ජලයෙන් දෙවරක් සෝදන්න", 2600); return; }
        S.busy = true; await st.tween(1100, k => setBottle(k * 10, 0xd8ecff));
        if (splash) { S.extraO2 += .9; ctx.hint("වේගයෙන් වත් කිරීමෙන් වායු බුබුළු ජලයට මිශ්‍ර විය. මෙය DO අගය වැඩි කරයි.", 3200); }
        S.busy = false; S.step = 2; render();
      };
      on(pane, "#pxFill", () => fill(false));
      on(pane, "#pxSplash", () => fill(true));
      const fix = async below => {
        if (!below) { S.extraO2 += .3; ctx.hint("පෘෂ්ඨයට ඉහළින් එක් කළ විට වාතය ඇතුළු විය හැකි ය. පිපෙට්ටු තුඩ ජලයේ ගිල්වා එක් කිරීම නිවැරදි ය.", 3200); }
        await st.tween(1400, k => { ppt.material.opacity = k * .9; setBottle(10, lerpHex(0xd8ecff, 0xb48a5a, k, T)); });
        S.fixed = true; render();
      };
      on(pane, "#pxBelow", () => fix(true));
      on(pane, "#pxAbove", () => fix(false));
      on(pane, "#pxToStd", () => { S.step = 3; startTitration("std"); render(); });
      pane.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { tt.flow = +b.dataset.f; tt.visuals(); pane.querySelectorAll("[data-f]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
      on(pane, "#pxDrop", () => { tt.flow = 0; tt.va = Math.min(49, tt.va + .05); tt.visuals(); tt.onFlow(); pane.querySelectorAll("[data-f]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.f === "0"))); });
      on(pane, "#pxStarch", () => {
        const f = Math.max(0, 1 - tt.va / veq);
        if (f > .35) ctx.hint("පිෂ්ටය ඉතා කලින් එක් කළා. පිෂ්ටය එක් කළ යුත්තේ ද්‍රාවණය ලා කහ (පිදුරු) පැහැ වූ පසු ය — නැතහොත් අයඩින්-පිෂ්ට සංකීර්ණය තදින් බැඳී අන්ත ලක්ෂ්‍යය අපැහැදිලි වේ.", 3800);
        S.starch = true; tt.visuals(); render();
      });
      on(pane, "#pxEnd", () => {
        tt.flow = 0; tt.visuals();
        if (!S.starch) { ctx.hint("අන්ත ලක්ෂ්‍යය හඳුනා ගැනීමට ලා කහ පැහැයක් ලැබුණු පසු පිෂ්ට දර්ශකය එක් කරන්න", 2800); return; }
        if (tt.colour().k > 0) { ctx.hint("ද්‍රාවණය තවම නිල් පැහැයි. අවර්ණ වන තෙක් Na₂S₂O₃ එක් කරන්න.", 2600); return; }
        const v = Math.round(tt.va * 20) / 20;
        if (v - veq > .3) ctx.hint("අන්ත ලක්ෂ්‍යය ඉක්මවා ගොස් ඇත (" + (v - veq).toFixed(2) + " cm³ අමතරව). අවසානයේ බිංදුවෙන් බිංදුව එක් කරන්න.", 3400);
        if (S.mode === "std") { S.vStd = v; S.cT = 2 * nI2std / (v / 1000); S.step = 4; startTitration("sample"); setBottle(10, 0xd9a43a); ppt.material.opacity = 0; }
        else { S.vS = v; S.step = 5; st.fly(VIEWS.bench); }
        render();
      });
      on(pane, "#pxAgain", () => { Object.assign(S, { step: 1, rinsed: 0, fixed: false, starch: false, vStd: null, cT: null, extraO2: 0, vS: null }); setBottle(0); ppt.material.opacity = 0; tt.setFlask(0, null); tt.empty = true; tt.visuals(); st.fly(VIEWS.bench); render(); });
    }
    tt.fill(0); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     Guides (NIE A/L Chemistry Practical Handbook, Units 13 and 14), in Sinhala
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) රසායන විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  function guide41() {
    return SRC + "41</div><h3>විද්‍යාගාරයේ දී සබන් සාම්පලයක් පිළියෙල කිරීම</h3>" +
      "<h4>අරමුණ</h4><p>රසායනාගාර තත්ත්ව යටතේ සබන් නිෂ්පාදනයට අවශ්‍ය කුසලතා ඉගෙන ගැනීම.</p>" +
      "<h4>පූර්ව ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>සබන් නිෂ්පාදන ක්‍රියාවලියේ දී සිදු වන, ට්‍රයිග්ලිසරයිඩයක් හා KOH 3 mol අතර ප්‍රතික්‍රියාව සම්පූර්ණ කර තුලනය කරන්න.</li><li>පොල්තෙල්වල ප්‍රධාන සංඝටක හා ඒවායේ රසායනික ව්‍යුහ ලැයිස්තුගත කරන්න.</li><li>එස්ටරයක ජලවිච්ඡේදන ප්‍රතික්‍රියාව ලියන්න.</li><li>ශාක තෙල් හා සත්ත්ව මේද අම්ල අතර වෙනස්කම් සාකච්ඡා කරන්න. ව්‍යුහාත්මකව අපමාරක (detergents) සබන්වලින් වෙනස් වන්නේ කෙසේ දැයි විස්තර කරන්න.</li></ol>" +
      "<h4>හැඳින්වීම</h4><p>සබන් සෑදීම හෙවත් සැපොනීකරණ ක්‍රියාවලිය ක්‍රි.පූ. 600 තරම් ඈතට දිව යයි. සබන් නිෂ්පාදනය ශාක තෙල්වල ඇති ලෝරික් හෝ පාමිටික් වැනි මේද අම්ල මත පදනම් වේ. මේද හා එළවළු තෙල් ට්‍රයිග්ලිසරයිඩ වේ. සැපොනීකරණය යනු භස්මයක් උත්ප්‍රේරකය ලෙස යොදා එස්ටරයක් ජලවිච්ඡේදනය කර කාබොක්සිලික් අම්ල ලවණයක් හා මධ්‍යසාරයක් නිපදවීමයි. සබන් නිෂ්පාදනයට NaOH හා KOH දෙකම භාවිත කළ හැකි ය. එබැවින් සබන් සාමාන්‍යයෙන් දිගු දාම මේද අම්ලවල සෝඩියම් හෝ පොටෑසියම් ලවණ ලෙස හැඳින්විය හැකි ය. අම්ල හෝ Ca²⁺ හා Mg²⁺ අයන ඇති විට ජලයේ ද්‍රාව්‍ය සබන් අණු ජලයේ අද්‍රාව්‍ය ආකාරවලට පරිවර්තනය වී සබන්වල පිරිසිදු කිරීමේ ක්‍රියාව අඩු කරයි.</p>" +
      "<h4>පූර්වාරක්ෂාව</h4><p>සාන්ද්‍ර සෝඩියම් හයිඩ්‍රොක්සයිඩ් අතිශයින් දාහක හා විඛාදක ය. පරීක්ෂණය සිදු කරන අතරතුර සිසුන් අනිවාර්යයෙන්ම ඇස් ආරක්ෂක පැළඳිය යුතු ය.</p>" +
      "<h4>අවශ්‍ය උපකරණ හා රසායන ද්‍රව්‍ය</h4><table><tr><th>උපකරණ</th><th>රසායන ද්‍රව්‍ය</th></tr><tr><td>බන්සන් දාහකය, බුක්නර් පුනීලය, බීකර, චුම්බක කලතනය</td><td>පොල්තෙල්, NaOH, NaCl</td></tr></table>" +
      "<h4>ක්‍රමය</h4><ul><li>250 cm³ කේතු ප්ලාස්කුවක් භාවිත කර එළවළු තෙල් හෝ පොල්තෙල් 25 cm³, එතනෝල් 20 cm³ හා 6 mol dm⁻³ NaOH 25 cm³ ප්ලාස්කුවට එක් කරන්න. වීදුරු දණ්ඩකින් මිශ්‍රණය කලතන්න.</li><li>නටන ජල තාපකයක් භාවිතයෙන් මිශ්‍රණය රත් කර පෙණ සෑදීම වැළැක්වීමට නොකඩවා කලතන්න.</li><li>මිශ්‍රණය මිනිත්තු 10 – 15 ක් රත් කරන්න. රත් කිරීම අවසානයේ මිශ්‍රණය පේස්ට් බවට පත් වේ.</li><li>රත් කිරීමෙන් පසු මිශ්‍රණය (දැන් සබන්) නටන ජල තාපකයෙන් ඉවත් කර අයිස් තාපකයක් භාවිතයෙන් සිසිල් කරන්න.</li><li>සිසිල් කළ සබන් මිශ්‍රණයට සංතෘප්ත NaCl 150 cm³ එක් කර, කිරූ පෙරහන් කඩදාසියක් සහිත බුක්නර් පුනීලයක් භාවිතයෙන් සබන් පෙරන්න (විකල්පයක් ලෙස ගුරුත්වාකර්ෂණ පෙරීම ද භාවිත කළ හැකි ය).</li><li>එකතු වූ සබන් පෙරහන් කඩදාසිය සමඟ ඉවත් කර වියළීමට කඩදාසි තුවාවලින් තද කරන්න.</li></ul>" +
      "<h4>ගණනය</h4><ol><li>පොල්තෙල්වල ලෝරික් අම්ලය 80% ක් හා සබන් නොසාදන සංයෝග 20% ක් ඇතැයි උපකල්පනය කර, ලෝරික් අම්ලයේ මවුලික පරිමාව 221.3 cm³ mol⁻¹ ලෙස ගෙන, මෙම පොල්තෙල් 25 cm³ භාවිත කළ විට සෛද්ධාන්තික ඵලය ගණනය කරන්න.</li><li>එම පොල්තෙල් භාවිත කළ විට සබන් නිෂ්පාදන ක්‍රියාවලියේ කාර්යක්ෂමතාව ගණනය කරන්න.</li></ol>" +
      "<h4>සාකච්ඡාව</h4><ol type=\"a\"><li>මෙම නිෂ්පාදන ක්‍රියාවලියේ දී එතනෝල්හි ක්‍රියාව පැහැදිලි කරන්න.</li><li>සබන් නිෂ්පාදන ක්‍රියාවලියේ විය හැකි පාරිසරික බලපෑම් සාකච්ඡා කර, ක්‍රියාවලිය වඩාත් පරිසර හිතකාමී කිරීමට ක්‍රම යෝජනා කරන්න.</li><li>කැල්සියම් හා මැග්නීසියම් ලවණ (කඨින ජලය) ඇති විට අපමාරකවලට පිරිසිදු කිරීමේ ක්‍රියාව ඇති කළ හැක්කේ කෙසේ දැයි සාකච්ඡා කරන්න.</li><li>අපමාරකවලට සබන්වලට වඩා විශාල පාරිසරික බලපෑමක් ඇති කළ හැක්කේ ඇයි දැයි පැහැදිලි කරන්න.</li></ol>" +
      "<h4>පශ්චාත් ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>සබන් අණුවකට ජලය හා කුණු අණු සමඟ සෑදිය හැකි අන්තර් අණුක අන්තර්ක්‍රියා මොනවා ද?</li><li>ඉහළ pH ඇති සබන් මිනිස් භාවිතයට නිර්දේශ නොකෙරේ. සබන්වල ඇති අතිරික්ත ප්‍රතික්‍රියා නොකළ NaOH ඉවත් කිරීමේ කාර්මික ක්‍රියාවලිය විමර්ශනය කරන්න.</li><li>සබන් 1 g (100% සෝඩියම් ලෝරේට්) අතිරික්ත CaCl₂ සමඟ ප්‍රතික්‍රියා කළ විට සෑදෙන අවක්ෂේපයේ ස්කන්ධය ගණනය කරන්න.</li><li>සබන් නිෂ්පාදන ක්‍රියාවලියේ ප්‍රධාන අතුරු ඵලය කුමක් ද? එය ආරම්භක ද්‍රව්‍යයක් ලෙස භාවිත කළ හැකි වෙනත් කාර්මික ක්‍රියාවලියක් පැහැදිලි කරන්න.</li></ol>";
  }
  function guide42() {
    return SRC + "42</div><h3>හුමාල ආසවනය භාවිත කර කුරුඳු කොළවලින් කුරුඳු තෙල් නිස්සාරණය</h3><p><b>[හුමාල ආසවනයෙන් කුරුඳු කොළවලින් කුරුඳු තෙල් නිස්සාරණය කිරීම]</b></p>" +
      "<h4>අරමුණ</h4><p>තෝරා ගත් ස්වාභාවික ප්‍රභවවලින් සගන්ධ තෙල් නිස්සාරණය කිරීමට අවශ්‍ය කුසලතා වර්ධනය කිරීම.</p>" +
      "<h4>පූර්ව ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>කුරුඳු තෙල්, කරාබු නැටි තෙල්, දොඩම් ලෙලි තෙල් හා සේර තෙල්වල ප්‍රධාන සංඝටක හා භාවිත වගුවේ සම්පූර්ණ කරන්න.</li><li>සගන්ධ තෙල් වෙන් කිරීමට හුමාල ආසවනය භාවිත වන්නේ කෙසේ දැයි පැහැදිලි කරන්න.</li><li>සගන්ධ තෙල් නිස්සාරණයට සාමාන්‍ය ආසවනයට වඩා හුමාල ආසවනය වඩා සුදුසු වන්නේ ඇයි?</li><li>සගන්ධ තෙල් නිස්සාරණයට භාවිත කළ හැකි වෙනත් ක්‍රම දෙකක් දෙන්න.</li></ol>" +
      "<h4>හැඳින්වීම</h4><p>හුමාල ආසවනය විවිධ ශාක ආශ්‍රිත ද්‍රව්‍යවලින් සගන්ධ තෙල් ලබා ගැනීමේ ක්‍රමයකි. ඉහළ තාපාංක ඇති වාෂ්පශීලී ද්‍රව්‍ය වෙන් කිරීමට හුමාල ආසවනය භාවිත වේ. අමිශ්‍ර ද්‍රව දෙකක් එකට ආසවනය කළ විට ආසවනයේ එක් එක් සංඝටකයේ ප්‍රමාණ නියත වේ. එමෙන්ම මිශ්‍රණයේ තාපාංකය එක් එක් සංඝටකයේ තාපාංකයට වඩා අඩු ය. මෙම ක්‍රියාවලිය තනිව රත් කළ හොත් නැටීමට පෙර වියෝජනය විය හැකි ඉහළ තාපාංක සංයෝග 100 °C ට අඩු උෂ්ණත්වවල දී ආසවනය කිරීමට ඉඩ සලසයි.</p>" +
      "<p>ජලය + තෙල් මිශ්‍රණය නටන්නේ තෙල්වල (P<sub>oil</sub>) හා ජලයේ (P<sub>water</sub>) පිරිසිදු වාෂ්ප පීඩනවල එකතුව වායුගෝලීය පීඩනයට සමාන වූ විට ය. P°<sub>water</sub> ≫ P°<sub>oil</sub> නිසා මිශ්‍රණය ජලයේ සාමාන්‍ය තාපාංකයට වඩා මඳක් අඩු උෂ්ණත්වයක නටයි. මෙය සගන්ධ තෙල් මෘදු තත්ත්ව යටතේ වාෂ්ප වීම සහතික කරයි.</p>" +
      '<div class="eq">n(oil) / n(water) = P(oil) / P(water)</div>' +
      "<h4>පූර්වාරක්ෂාව</h4><p>පරීක්ෂණය සිදු කරන අතරතුර සිසුන් අනිවාර්යයෙන්ම ඇස් ආරක්ෂක පැළඳිය යුතු ය.</p>" +
      "<h4>අවශ්‍ය උපකරණ හා රසායන ද්‍රව්‍ය</h4><table><tr><th>උපකරණ</th><th>රසායන ද්‍රව්‍ය</th></tr><tr><td>බන්සන් දාහකය, වංගෙඩිය හා මෝල් ගස, වටකුරු පතුල් / ආසවන ප්ලාස්කුව, බීකර, උෂ්ණත්වමානය සහිත ආසවන උපකරණය, කන්ඩෙන්සරය, වෙන් කිරීමේ පුනීලය, තාපන ආවරණය, හුමාල තාපකය, වීදුරු දණ්ඩ, මිනුම් සිලින්ඩරය, එර්ලන්මයර් ප්ලාස්කුව</td><td>තෝරා ගත් කුළුබඩුවක් (කුරුඳු / කරාබු නැටි / ලෙමන් හෝ දොඩම් ලෙලි) 5 g පමණ, වියළන කාරකය</td></tr></table>" +
      "<h4>ක්‍රමය — සතිය 01</h4><ul><li>තෝරා ගත් කුළුබඩුවෙන් (කුරුඳු හෝ කරාබු නැටි) හෝ ලෙමන් / දොඩම් ලෙලිවලින් 5.0 g ක් කිරා වංගෙඩියකින් හා මෝල් ගසකින් කුඩු කරන්න හෝ කුඩා කැබලිවලට කපන්න. සාම්පලය 250 cm³ වටකුරු පතුල් ප්ලාස්කුවකට (ආසවන ප්ලාස්කුව) දමා ආසුත ජලය 50 cm³ එක් කරන්න.</li><li>රූපයේ පරිදි ආසවන උපකරණය අටවන්න. ලබා ගන්නා ප්ලාස්කුව ලෙස බීකරයක් හෝ දෙවන වටකුරු පතුල් ප්ලාස්කුවක් භාවිත කළ හැකි ය.</li><li>කන්ඩෙන්සරයේ ජලය සෙමින් ගලා යාමට සලස්වා, ද්‍රවය සෙමින් නටන පරිදි ගිනිදැල්ලෙන් හෝ තාපන ආවරණයෙන් ප්ලාස්කුව රත් කරන්න. පළමු බිංදුව පැමිණෙන විට උෂ්ණත්වය සටහන් කරන්න. තත්පර 2 – 3 කට බිංදුවක් පමණ ස්ථාවර ආසවන වේගයක් ලබා ගැනීමට උත්සාහ කරන්න. ආසවනය 30 mL පමණ එකතු වන තෙක් ආසවනය කරගෙන යන්න. එකතු කිරීම අවසානයේ උෂ්ණත්වය නැවත සටහන් කරන්න.</li><li>ප්ලාස්කුව තාපයෙන් ඉවත් කර තාපන ආවරණය ක්‍රියා විරහිත කරන්න.</li></ul>" +
      "<h4>ක්‍රමය — සතිය 02</h4><ul><li>සියලු ආසවනය වෙන් කිරීමේ පුනීලයකට දමන්න. ඩයික්ලෝරොමෙතේන් / ඩයිඑතිල් ඊතර් 10 cm³ එක් කර සොලවා ස්ථර වෙන් වීමට ඉඩ හරින්න. කාබනික ස්ථරය පිරිසිදු එර්ලන්මයර් ප්ලාස්කුවකට එකතු කරන්න. මෙම නිස්සාරණ පියවර තවත් දෙවරක් කර කාබනික කොටස් තුනම බීකරයකට එකතු කරන්න.</li><li>වියළන කාරකය (නිර්ජල සෝඩියම් සල්ෆේට්) කුඩා හැඳි කිහිපයක් එක් කරන්න; කරකවන විට කාරකය කැටි නොගැසෙන තෙක් (හිම බෝලයක් මෙන් පෙනෙන තෙක්) එක් කරන්න. වරින් වර කලතමින් මිනිත්තු 10 – 15 ක් තබන්න.</li><li>ද්‍රවය කලින් කිරූ කුඩා වටකුරු පතුල් ප්ලාස්කුවකට වත් කර ඩයික්ලෝරොමෙතේන් / ඩයිඑතිල් ඊතර් වෙන් කිරීමට ආසවන උපකරණයක් අටවන්න. හුමාල තාපකයක් භාවිතයෙන් කාබනික ස්ථරය සහිත ප්ලාස්කුව රත් කර ද්‍රාවකය එකතු කරන්න. (බන්සන් දාහක හෝ ගිනිදැල් භාවිත නොකරන්න; තාපන ආවරණය භාවිත කරන්න.)</li><li>ආසවන උපකරණය ගලවා ප්ලාස්කුවේ පිටත ජල බිඳිති වියළා සගන්ධ තෙල් සහිත ප්ලාස්කුව කිරන්න. ද්‍රාවක ශේෂය නටවා ඉවත් කිරීමට ප්ලාස්කුව මිනිත්තු 10 ක් හුමාල තාපකයේ තබා නැවත කිරා ස්කන්ධ හානිය සසඳන්න.</li></ul>" +
      "<h4>සාකච්ඡාව</h4><ol type=\"a\"><li>ශාක ප්‍රභවයකින් ස්වාභාවික ඵලයක් නිස්සාරණය කිරීමට ආසවනය සුදුසු ක්‍රමයක් දැයි තීරණය කිරීමට ඔබ භාවිත කරන නිර්ණායක සාකච්ඡා කරන්න.</li><li>මෙම ක්‍රියාවලිය වඩාත් පරිසර (හරිත) හිතකාමී කිරීමට සුදුසු ක්‍රම සාකච්ඡා කරන්න.</li></ol>" +
      "<h4>පශ්චාත් ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>ඔබ මුලින් එකතු කරන ආසවනය වලාකුළු සහිතව පෙනෙන්නේ ඇයි?</li><li>වියළන කාරකයක් යනු කුමක් ද, එය ක්‍රියා කරන්නේ කෙසේ ද?</li><li>100 °C දී වාෂ්ප පීඩනය මෙම පරීක්ෂණයේ නිස්සාරණය කළ සගන්ධ තෙල්වලට වඩා අඩකි යැයි දන්නා සගන්ධ තෙලක් නිස්සාරණය කිරීමට ඔබ යන්නේ යැයි සිතන්න. තෙල් ග්‍රෑමයකට අවශ්‍ය ආසවන ප්‍රමාණයට එයින් ඇති වන බලපෑම කුමක් ද?</li></ol>";
  }
  function guide43() {
    return SRC + "43</div><h3>ජෛව ඩීසල් නිෂ්පාදනය</h3>" +
      "<h4>අරමුණු</h4><ol><li>පරිසර හිතකාමී ද්‍රව ඉන්ධන ප්‍රභවයක් පිළියෙල කිරීම.</li><li>ජෛව ඩීසල්හි වාසි අවබෝධ කර ගැනීම.</li></ol>" +
      "<h4>පූර්ව ප්‍රායෝගික ප්‍රශ්නය</h4><p>ජෛව ඩීසල්හි වාසි හා අවාසි ලැයිස්තුගත කරන්න.</p>" +
      "<h4>හැඳින්වීම</h4><p>ජෛව ඩීසල් සංශ්ලේෂණය NaOH මඟින් උත්ප්‍රේරණය වන ක්‍රියාවලියකි. පළමු පියවරේ දී NaOH මෙතනෝල් සමඟ ප්‍රතික්‍රියා කර මෙතොක්සයිඩ් ඇනායනය නිපදවයි. දෙවන පියවරේ දී මෙතොක්සයිඩ් න්‍යෂ්ටිකාමිය එළවළු තෙල්වල කාබනයිල් කාබනයකට පහර දී මෙතිල් එස්ටර නිපදවයි. ක්‍රියාවලිය අවසානයේ NaOH නැවත නිපදවේ. ජෛව ඩීසල් නිෂ්පාදන ප්‍රතික්‍රියාවේ ප්‍රධාන අතුරු ඵලය ලෙස ග්ලිසරෝල් නිපදවේ. ග්ලිසරෝල් වෙනත් බොහෝ කාර්මික ක්‍රියාවලි සඳහා සංඝටකයක් ලෙස භාවිත කළ හැකි ය. විවිධ ආහාර කර්මාන්තවල භාවිත කළ ශාක තෙල් ජෛව ඩීසල් නිපදවීමට ප්‍රතිචක්‍රීකරණය කළ හැකි ය.</p>" +
      "<h4>පූර්වාරක්ෂාව</h4><p>පරීක්ෂණය සිදු කරන අතරතුර සිසුන් අනිවාර්යයෙන්ම ඇස් ආරක්ෂක පැළඳිය යුතු ය.</p>" +
      "<h4>අවශ්‍ය උපකරණ හා රසායන ද්‍රව්‍ය</h4><table><tr><th>උපකරණ</th><th>රසායන ද්‍රව්‍ය</th></tr><tr><td>එර්ලන්මයර් ප්ලාස්කුව (250 cm³), බීකරය (250 cm³), වෙන් කිරීමේ පුනීලය (250 cm³)</td><td>එළවළු තෙල් (භාවිත කළ හෝ නොකළ), NaOH, මෙතනෝල්</td></tr></table>" +
      "<h4>ක්‍රමය</h4><ul><li>250 cm³ එර්ලන්මයර් ප්ලාස්කුවකට NaOH 0.5 g ක් මෙතනෝල් සමඟ එක් කර, NaOH සම්පූර්ණයෙන් දිය වන තෙක් වේගයෙන් කලතන්න.</li><li>භාවිත නොකළ එළවළු තෙල් 100 cm³ ක් 250 cm³ බීකරයක 40 °C පමණ දක්වා රත් කරන්න. භාවිත කළ එළවළු තෙල් නම් ජෛව ඩීසල් නිෂ්පාදනයට පෙර පෙරා ජලය ඉවත් කළ යුතු ය.</li><li>කලතමින් එළවළු තෙල් සාම්පලය NaOH-මෙතනෝල් මිශ්‍රණයට හඳුන්වා දෙන්න. ස්ථර දෙකක් පෙනෙන තෙක් කැලතීම දිගටම කරගෙන යන්න.</li><li>අන්තර්ගතය වෙන් කිරීමේ පුනීලයකට මාරු කර ඉහළ ස්ථරය ඉවතට ගන්න. පහළ ස්ථරය ග්ලිසරෝල් වන අතර ඉහළ ස්ථරය මෙතිල් එස්ටර වේ.</li><li>කඩදාසි තීරුවක අඩක් පොඟවා දල්වා දහනයේ වේගය නිරීක්ෂණය කරන්න.</li></ul>" +
      "<h4>ප්‍රතිඵල හා නිරීක්ෂණ</h4><p>3 හා 4 පියවරවල නිරීක්ෂණ ලියන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><ul><li>ජෛව ඩීසල් හා අනෙකුත් පුනර්ජනනීය ද්‍රව ඉන්ධන භාවිතයේ වැදගත්කම සාකච්ඡා කරන්න.</li><li>විවිධ රටවල් මෝටර් රථවල පුනර්ජනනීය ද්‍රව ඉන්ධන භාවිත කරන ආකාරය සාකච්ඡා කරන්න.</li></ul>" +
      "<h4>පශ්චාත් ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>මෙම ප්‍රතික්‍රියාවේ දී තෙල් 30 cm³ (මවුලික ස්කන්ධය = 900 g mol⁻¹, ඝනත්වය = 0.92 g cm⁻³) හා මෙතනෝල් 8 cm³ (ඝනත්වය = 0.79 g cm⁻³) භාවිත කෙරේ. මෙම ප්‍රතික්‍රියාවේ සීමාකාරී ප්‍රතිකාරකය කුමක් ද?</li><li>ග්ලිසරින් ආරම්භක ද්‍රව්‍යයක් ලෙස භාවිත කරන කර්මාන්ත ලැයිස්තුගත කරන්න.</li></ol>";
  }
  function guide44() {
    return SRC + "44</div><h3>විනාකිරිවල ඇසිටික් අම්ල ප්‍රතිශතය නිර්ණය කිරීම</h3>" +
      "<h4>අරමුණ</h4><p>සෝඩියම් හයිඩ්‍රොක්සයිඩ් සමඟ අනුමාපනයෙන් විනාකිරිවල ඇසිටික් අම්ලයේ මවුලිකතාව හා ස්කන්ධ ප්‍රතිශතය නිර්ණය කිරීම.</p>" +
      "<h4>පූර්ව ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>CH₃COOH හා NaOH අතර ප්‍රතික්‍රියාව සඳහා සම්පූර්ණ තුලිත සමීකරණය ලියා අම්ලය, ප්‍රතිබද්ධ අම්ලය, භස්මය හා ප්‍රතිබද්ධ භස්මය නම් කරන්න.</li><li>අම්ල-භස්ම දර්ශකයක් යනු කුමක් ද, එය නිවැරදි අනුමාපනයකට උපකාරී වන්නේ කෙසේ ද?</li><li>අනුමාපනයක අන්ත ලක්ෂ්‍යය හා සමක ලක්ෂ්‍යය අතර වෙනස පැහැදිලි කරන්න.</li><li>CH₃COOH හා NaOH අතර අනුමාපනයට සුදුසු දර්ශකයක් නම් කරන්න.</li></ol>" +
      "<h4>හැඳින්වීම</h4><p>අම්ල-භස්ම අනුමාපනය දී ඇති සාම්පලයක අම්ලයේ හෝ භස්මයේ ප්‍රමාණය නිර්ණය කිරීමට භාවිත වන ක්‍රමයකි. මෙම පරීක්ෂණයේ දී සාම්පලයේ ඇති සියලු ඇසිටික් අම්ලය සම්පූර්ණයෙන් උදාසීන වන තෙක් දන්නා සාන්ද්‍රණයක් ඇති NaOH ද්‍රාවණයක් එක් කිරීමෙන් විනාකිරිවල ඇසිටික් අම්ල ප්‍රමාණය නිර්ණය කෙරේ. අම්ලය සම්පූර්ණයෙන් උදාසීන වන ලක්ෂ්‍යය පෙන්වීමට අම්ල-භස්ම දර්ශකයක් භාවිත වේ.</p>" +
      '<div class="eq">සමක ලක්ෂ්‍යයේ දී: එක් කළ NaOH මවුල = ආරම්භයේ ඇසිටික් අම්ල මවුල</div><div class="eq">ඇසිටික් අම්ලයේ ස්කන්ධය = C<sub>NaOH</sub> × V<sub>NaOH</sub> / 1000 × M<sub>ඇසිටික් අම්ලය</sub></div>' +
      "<h4>පූර්වාරක්ෂාව</h4><p>පරීක්ෂණය සිදු කරන අතරතුර සිසුන් අනිවාර්යයෙන්ම ඇස් ආරක්ෂක පැළඳිය යුතු ය.</p>" +
      "<h4>අවශ්‍ය උපකරණ හා රසායන ද්‍රව්‍ය</h4><table><tr><th>උපකරණ</th><th>රසායන ද්‍රව්‍ය</th></tr><tr><td>බියුරෙට්ටුව, අනුමාපන ප්ලාස්කු, පිපෙට්ටුව, කුඩා පුනීලය, බීකර</td><td>0.2 mol dm⁻³ ප්‍රමිතිගත NaOH, ෆීනොප්තලීන් දර්ශකය, විනාකිරි</td></tr></table>" +
      "<h4>ක්‍රමය</h4><ul><li>25 cm³ (හෝ 50 cm³) බියුරෙට්ටුවක් පළමුව ආසුත ජලයෙන් ද ඉන් පසු 0.2 mol dm⁻³ NaOH ද්‍රාවණය 5 cm³ පමණ ද භාවිතයෙන් සේදන්න. පිරිසිදු වියළි පුනීලයක් භාවිතයෙන් 0.00 cm³ සලකුණට 2 cm³ පමණ ඉහළින් NaOH ද්‍රාවණයෙන් බියුරෙට්ටුව පුරවන්න. ද්‍රාවණ මට්ටම 0.00 cm³ සලකුණට බසින තෙක් කරාමය සෙමින් හැර ද්‍රාවණය ගලා යාමට ඉඩ දෙන්න. වායු බුබුළු සම්පූර්ණයෙන් ඉවත් කළ යුතු ය.</li><li>5.00 cm³ පරිමාමිතික පිපෙට්ටුවක් භාවිතයෙන් විනාකිරි 5.00 cm³ ක් 100 cm³ අනුමාපන ප්ලාස්කුවකට එක් කරන්න. පිපෙට්ටුවේ තුඩ ප්ලාස්කුවේ බිත්තිය ස්පර්ශ වන සේ අල්ලා විනාකිරි සම්පූර්ණයෙන් ගලා යාමට ඉඩ දෙන්න. ප්ලාස්කුවට ෆීනොප්තලීන් දර්ශක බිංදු කිහිපයක් හා ආසුත ජලය 10 cm³ පමණ එක් කරන්න. සමහර වාණිජ විනාකිරිවල ස්වාභාවික වර්ණය තනුක කිරීමට ආසුත ජලය එක් කෙරේ.</li><li>වම් අතින් එර්ලන්මයර් ප්ලාස්කුවේ ගෙල අල්ලා කරකවමින්, දකුණු අතින් බියුරෙට්ටුවේ කරාමය මඳක් හැර භස්මය බිංදුවෙන් බිංදුව ප්ලාස්කුවට එක් කරන්න. මද රෝස පැහැයක් ස්ථිරව පෙනෙන තෙක් අනුමාපනය දිගටම කරගෙන යන්න.</li><li>නව විනාකිරි 5 cm³ සාම්පල සමඟ 1 – 3 පියවර දෙවරක් නැවත කරන්න.</li></ul>" +
      "<h4>ගණනය</h4><ol><li>විනාකිරිවල ඇසිටික් අම්ලයේ බර ප්‍රතිශතය (w/v) ගණනය කරන්න.</li><li>නිෂ්පාදකයා විනාකිරි බෝතලයේ සඳහන් කර ඇති අගයේ ප්‍රතිශත දෝෂය ගණනය කරන්න.</li></ol>" +
      "<h4>සාකච්ඡාව</h4><ol type=\"a\"><li>මෙම පරීක්ෂණය සඳහා ඔබ පිළියෙල කළ NaOH ද්‍රාවණයේ සාන්ද්‍රණයේ නිරවද්‍යතාව සාකච්ඡා කරන්න.</li><li>විනාකිරිවල පරීක්ෂණාත්මක හා සලකුණු කළ බර ප්‍රතිශත අතර වෙනස්කම්වලට හේතු සාකච්ඡා කරන්න.</li></ol>" +
      "<h4>පශ්චාත් ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>(a) 5 cm³ පරිමාමිතික පිපෙට්ටුවකින් විනාකිරි සාම්පලය ගෙන පිඹීමෙන් සියලු ද්‍රවය හිස් කළ හොත්; (b) NaOH පිරවූ විට බියුරෙට්ටුවෙන් වාතය ඉවත් නොකර, අනුමාපනය අතරතුර වායු බුබුළ පිට වූ හොත්; (c) ෆීනොප්තලීන් වෙනුවට මෙතිල් ඔරේන්ජ් භාවිත කළ හොත් පරීක්ෂණයට ඇති වන බලපෑම කුමක් ද?</li><li>සුපිරි වෙළෙඳසැලක විනාකිරි 500 cm³ බෝතලවල විකුණයි. ඔබේ ප්‍රතිඵල අනුව එක් බෝතලයක ඇසිටික් අම්ල ග්‍රෑම් කීයක් තිබේ ද?</li><li>විනාකිරි හා NaOH අතර අනුමාපනය සඳහා NaOH පරිමාවට එදිරිව pH විචලනය දළ සටහනක් අඳින්න.</li></ol>";
  }
  function guide45() {
    return SRC + "45</div><h3>වින්ක්ලර් ක්‍රමයෙන් ජලයේ ද්‍රාවිත ඔක්සිජන් මට්ටම නිර්ණය කිරීම</h3>" +
      "<h4>අරමුණ</h4><p>වින්ක්ලර් ක්‍රමය භාවිතයෙන් ජල සාම්පලයක ද්‍රාවිත ඔක්සිජන් ප්‍රමාණය නිර්ණය කිරීම.</p>" +
      "<h4>පූර්ව ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>පාරිසරික ජල සාම්පලයක ද්‍රාවිත ඔක්සිජන් ප්‍රමාණය වැදගත් වන්නේ ඇයි දැයි පැහැදිලි කරන්න.</li><li>ජලයේ ද්‍රාවිත ඔක්සිජන් අගය වැඩි වීමට දායක වන හෝ හිතකර වන දේ පැහැදිලි කරන්න.</li><li>ජලයේ ද්‍රාවිත ඔක්සිජන් ප්‍රමාණයට බලපාන ප්‍රධාන දූෂක වර්ග මොනවා ද?</li></ol>" +
      "<h4>හැඳින්වීම</h4><p>ද්‍රාවිත ඔක්සිජන් (DO) මට්ටම වඩාත් වැදගත් ජල ගුණාත්මක පරාමිතීන්ගෙන් එකකි. උණුසුම් අපද්‍රව්‍ය මුදා හැරීම ජල ප්‍රභවවල DO මට්ටම්වලට සෘජුව බලපායි. ඊට අමතරව කාබනික දූෂක හෝ පෝෂක ජල ප්‍රභවවලට මුදා හැරීම ද DO මට්ටම් අඩු කළ හැකි ය. ජලජ ජීවීන්ට ජීවත් වීමට ඇති හැකියාව තීරණය කිරීමට, පද්ධතිය නිර්වායු ද සවායු ද යන්න නිර්ණය කිරීමට ජල ප්‍රභවයක DO මට්ටම භාවිත කළ හැකි ය.</p>" +
      "<h4>පූර්වාරක්ෂාව</h4><p>පරීක්ෂණය සිදු කරන අතරතුර සිසුන් අනිවාර්යයෙන්ම ඇස් ආරක්ෂක පැළඳිය යුතු ය.</p>" +
      "<h4>අවශ්‍ය උපකරණ හා රසායන ද්‍රව්‍ය</h4><table><tr><th>උපකරණ</th><th>රසායන ද්‍රව්‍ය</th></tr><tr><td>තද පැහැ මූඩි සහිත බෝතල්, 1 cm³, 10 cm³ හා 50 cm³ කොටස් බෙදා හැරිය හැකි ක්‍රමාංකිත පිපෙට්ටු, අනුමාපන ප්ලාස්කු, බීකර</td><td>3 mol dm⁻³ MnCl₂; 8 mol dm⁻³ NaOH තුළ 4 mol dm⁻³ KI; 50% H₂SO₄; පිෂ්ට දර්ශකය; Na₂S₂O₃ ද්‍රාවණය; 0.00167 mol dm⁻³ KIO₃ සම්මත ද්‍රාවණය</td></tr></table>" +
      "<h4>ක්‍රමය</h4><p><b>ජල සාම්පලය එකතු කිරීම:</b></p><ul><li>සාම්පලය එකතු කිරීමට පෙර සාම්පල බෝතලය සාම්පල ජලයෙන් දෙවරක් සේදන්න. සේදීමෙන් පසු ජලයට බුබුළු ඇතුළු වීම වළක්වමින් සෙමින් බෝතලය පුරවා මූඩිය තබන්න.</li><li>ජල සාම්පලය ලබා ගත් වහාම 3 mol dm⁻³ MnCl₂ 1 cm³ හා KI (8 mol dm⁻³ NaOH තුළ) 1 cm³ හඳුන්වා දෙන්න. මෙය පිපෙට්ටුවේ තුඩ ජල සාම්පලයේ ගිල්වා කළ යුතු ය.</li></ul>" +
      "<p><b>Na₂S₂O₃ ද්‍රාවණය ප්‍රමිතිකරණය:</b></p><ul><li>එර්ලන්මයර් ප්ලාස්කුවකට KIO₃ 10.00 cm³ හා H₂SO₄ 1 cm³ එක් කරන්න. KI 1 cm³ එක් කර හොඳින් මිශ්‍ර කර ඔරලෝසු වීදුරුවකින් වසා මිනිත්තු 5 – 10 ක් අඳුරේ තබන්න.</li><li>ලා කහ පැහැයක් ලැබෙන තෙක් මෙම මිශ්‍රණය Na₂S₂O₃ ද්‍රාවණය සමඟ අනුමාපනය කරන්න. පිෂ්ට ද්‍රාවණ බිංදු කිහිපයක් එක් කර ද්‍රාවණය අවර්ණ වන තෙක් අනුමාපනය දිගටම කරගෙන යන්න.</li><li>එක් කළ Na₂S₂O₃ පරිමාව සටහන් කරන්න.</li></ul>" +
      "<p><b>සාම්පල විශ්ලේෂණය:</b></p><ul><li>විශ්ලේෂණයට මොහොතකට පෙර ජල සාම්පලය සහිත බෝතලයට 50% H₂SO₄ 1 cm³ එක් කරන්න. ඉන් පසු සාම්පල බෝතලය කිහිප වරක් පෙරළන්න. මෙම අවස්ථාවේ දී ජල සාම්පලය තද කහ පැහැයට හැරිය යුතු ය.</li><li>පිෂ්ට දර්ශකය භාවිතයෙන් ප්‍රමිතිගත Na₂S₂O₃ ද්‍රාවණය සමඟ ජල සාම්පලය අනුමාපනය කර එක් කළ Na₂S₂O₃ පරිමාව සටහන් කරන්න.</li></ul>" +
      "<h4>ප්‍රතිඵල හා නිරීක්ෂණ</h4><p>සාම්පල අංකය, සාම්පලයේ උෂ්ණත්වය, අනුමාපනයට භාවිත කළ සාම්පල පරිමාව, පළමු ප්‍රතිකාරක දෙක එක් කළ පසු සෑදුණු අවක්ෂේපයේ වර්ණය, Na₂S₂O₃ ද්‍රාවණයේ නිවැරදි සාන්ද්‍රණය හා අනුමාපක පරිමාව සමඟ DO සාන්ද්‍රණය (mg L⁻¹) සටහන් කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><ol type=\"a\"><li>DO නිර්ණය කිරීමේ ක්‍රියාවලියේ දී සිදු වූ ප්‍රතික්‍රියා සඳහා තුලිත රසායනික සමීකරණ ලියන්න.</li><li>DO ජලයේ උෂ්ණත්වය හා වායුගෝලයේ ඔක්සිජන් ආංශික පීඩනය මත රඳා පවතින ආකාරය පැහැදිලි කරන්න.</li></ol>" +
      "<h4>පශ්චාත් ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>සාම්පලය එකතු කරන වේලාව අනුව ජලයේ DO මට්ටම වෙනස් වේ ද? එවැනි වෙනස්කම්වලට හේතු කුමක් විය හැකි ද?</li><li>එකතු කළ වහාම සාම්පලය ස්ථානයේ දී ස්ථිර කිරීම වැදගත් වන්නේ ඇයි?</li></ol>";
  }
})();
