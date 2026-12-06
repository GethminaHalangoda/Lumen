/* Lumen Practicals · Physics · Experiments 28–30 (NIE A/L Physics Practical Handbook)
   28: Specific latent heat of vaporization of water by the method of mixtures (steam into a calorimeter).
   29: Relative humidity with a polished calorimeter (dew point from ice chips).
   30: Thermal conductivity of a metal by Searle's method.
   Uses the bench, calorimeter, thermometer, balance and heater from px-heat.js (PX.heatKit). */
(function () {
  "use strict";
  const PX = window.PX, K = PX.heatKit;
  const { room, slider, speedChips, on, flyTo, C_CU, C_W, rnd } = K;
  const L_STEAM = 2.26e6;
  const svp = t => 0.6108 * Math.exp(17.27 * t / (t + 237.3));          // saturated vapour pressure, kPa (Tetens)

  /* ============================================================
     28 Specific latent heat of vaporization of water
     ============================================================ */
  PX.register({ id: "steam28", guide: guide28, build: build28 });

  function build28(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    const troom = 28.5 + rnd(0, 2);
    const fresh = () => ({ m1: .05 + rnd(0, .008), mw: .11 + rnd(0, .02) });
    let d = fresh();
    const S = { step: 1, m: null, m1: null, m2: null, m3: null, t1: null, t2: null, tw: troom, steam: 0, wet: 0, flowing: false, trap: true, screen: true, boiling: false, stir: 0, peak: troom, busy: false, speed: 1 };
    // steam generator on a tripod and burner, a steam trap and the delivery tube
    const heat = R.heater(-20, 0);
    const gen = new T.Mesh(new T.CylinderGeometry(5, 5, 11, 32), new T.MeshStandardMaterial({ color: 0xb9c0c8, metalness: .85, roughness: .3 })); gen.position.set(-20, heat.top + 5.5, 0); R.scene.add(gen);
    const safety = new T.Mesh(new T.CylinderGeometry(.25, .25, 12, 10), R.glass(.5)); safety.position.set(-22, heat.top + 15, 0); R.scene.add(safety);
    const trap = new T.Group(); trap.position.set(-6, 20, 0); R.scene.add(trap);
    const trapBody = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 6, 20), R.glass(.4)); trapBody.renderOrder = 6; trap.add(trapBody);
    const trapWater = new T.Mesh(new T.CylinderGeometry(1.45, 1.45, .2, 20), R.water(.6)); trapWater.position.y = -2.9; trap.add(trapWater);
    const tube1 = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-20, heat.top + 11, 0), new T.Vector3(-20, heat.top + 15, 0), new T.Vector3(-12, 24.5, 0), new T.Vector3(-6, 23, 0)]), 30, .25, 8), new T.MeshStandardMaterial({ color: 0x5b4a3a, roughness: .7 })); R.scene.add(tube1);
    const tube2 = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-6, 21, 0), new T.Vector3(-3, 22, 0), new T.Vector3(3, 18, 0), new T.Vector3(4.5, 9.2, 3)]), 30, .22, 8), R.glass(.6)); R.scene.add(tube2);
    const screen = new T.Mesh(new T.BoxGeometry(.6, 22, 16), new T.MeshStandardMaterial({ color: 0xe9e2d0, roughness: .9 })); screen.position.set(-9, 11, 0); R.scene.add(screen);
    const cal = R.calorimeter({ r: 3.4, h: 8 }); cal.g.position.set(4, 0, 3);
    const th = R.thermometer(14, 55); th.g.position.set(5.6, 1, 3.6);
    const bal = R.balance(18, -6);
    const jug = R.beaker(18, 0, 10, 3.4, 9, .8);
    const steamPuff = new T.Group(); R.scene.add(steamPuff);
    for (let i = 0; i < 8; i++) { const p = new T.Mesh(new T.SphereGeometry(.5 + Math.random() * .5, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .0, depthWrite: false })); p.userData.ph = Math.random(); steamPuff.add(p); }
    st.label("වාෂ්ප ජනකය", new T.Vector3(-20, heat.top + 14, 0), "tag"); st.label("වාෂ්ප උගුල", new T.Vector3(-6, 25.5, 0), "tag"); st.label("කැලරිමීටරය", new T.Vector3(4, 12, 3), "tag");
    const o = st.orbit, VIEWS = {
      all: st.camera.aspect < .9 ? { theta: .25, phi: 1.15, dist: 96, target: new T.Vector3(-2, 15, 0) } : { theta: .25, phi: 1.15, dist: 80, target: new T.Vector3(-2, 15, 0) },
      cal: { theta: .1, phi: 1.12, dist: 30, target: new T.Vector3(4, 6, 3) }
    };
    o.minDist = 12; o.maxDist = 200; o.panLimit = 40; Object.assign(o, VIEWS.all); o.target.copy(VIEWS.all.target); o.apply();
    st.panCenter = new T.Vector3(-2, 15, 0);
    ctx.views([["all", "සියල්ල"], ["cal", "කැලරිමීටරය"]], "all", k => st.fly(VIEWS[k]));

    const Cw = () => d.m1 * C_CU + (d.mw + S.steam + S.wet) * C_W;
    const g2 = kg => Math.round(kg * 1e5) / 100, readT = () => Math.round(S.tw * 10) / 10;   // chemical balance: 0.01 g
    let rate = 0;
    const readout = () => '<div><small>තුලාව</small><b>' + (S.m == null ? "—" : S.m.toFixed(2) + " g") + '</b></div><div><small>උෂ්ණත්වය θ</small><b>' + (S.step >= 2 ? readT().toFixed(1) + " °C" : "—") + '</b></div><div><small>වාෂ්ප</small><b>' + (S.flowing ? "යැවේ" : S.boiling ? "ජනකය නටයි" : "නැත") + "</b></div>";
    function visuals() {
      th.set(S.tw); heat.on(S.boiling);
      const sy = S.stir > 0 ? Math.sin(performance.now() / 110) * 1.4 : 0; cal.stir.position.y = Math.max(0, sy);
      steamPuff.children.forEach((p, i) => { p.material.opacity = S.flowing ? (1 - p.userData.ph) * .5 : 0; p.position.set(4.5 + Math.sin(i * 2) * .8, cal.level + 1 + p.userData.ph * 3, 3 + Math.cos(i) * .8); });
      trap.visible = S.trap; screen.visible = S.screen;
      const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout();
      const ri = ctx.pane.querySelector("#pxRise"); if (ri && S.t1 != null) ri.textContent = Math.max(0, S.tw - S.t1).toFixed(1);
      st.invalidate();
    }
    st.tick(dt => {
      const s = dt / 1000 * S.speed, before = S.tw;
      steamPuff.children.forEach(p => { p.userData.ph = (p.userData.ph + dt / 1000 * .6) % 1; });
      if (S.flowing) {
        const dm = .000045 * s;                                   // ≈ 2.7 g of steam a minute
        S.steam += dm; if (!S.trap) { const w = dm * .12; S.wet += w; S.tw += w * C_W * (100 - S.tw) / Cw(); }   // without the trap, hot water droplets come over too
        S.tw += (dm * L_STEAM + dm * C_W * (100 - S.tw)) / Cw();
      }
      if (S.boiling && !S.screen) S.tw += .006 * s;               // radiant heat from the burner reaches the calorimeter
      S.tw += .12 * (troom - S.tw) * s / Cw();
      rate = (S.tw - before) / Math.max(1e-6, s);
      if (S.tw > S.peak) S.peak = S.tw;
      if (S.stir > 0) S.stir -= dt / 1000;
      visuals();
      return true;
    });
    const TOTAL = 6;
    function render() {
      let h = "";
      const rd = '<div class="px-readout" id="pxRd">' + readout() + "</div>";
      if (S.step === 1) h = ui.step(1, TOTAL, "උපකරණ සැකසීම", "වාෂ්ප ජනකය, වාෂ්ප උගුල හා තාප පරිවාරක තිරය 28.1 රූපයේ පරිදි අටවන්න. උගුල ජල බිඳිති අල්ලා ගන්නා අතර තිරය දාහකයේ විකිරණ තාපය කැලරිමීටරයට ළඟා වීම වළක්වයි.",
        '<div class="px-chips"><button type="button" class="px-chip" id="pxTrap" aria-pressed="' + S.trap + '">වාෂ්ප උගුල ' + (S.trap ? "✓" : "✗") + '</button><button type="button" class="px-chip" id="pxScr" aria-pressed="' + S.screen + '">පරිවාරක තිරය ' + (S.screen ? "✓" : "✗") + "</button></div>" +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxW1"' + (S.busy ? " disabled" : "") + ">හිස් කැලරිමීටරය කිරන්න (m₁)</button></div>");
      else if (S.step === 2) h = ui.step(2, TOTAL, "ජලය දමා කිරීම", "කැලරිමීටරයෙන් තුනෙන් දෙකක් පමණ කාමර උෂ්ණත්වයේ ජලයෙන් පුරවා ස්කන්ධය m₂ ද ජලයේ උෂ්ණත්වය θ₁ ද මැන ගන්න.", rd + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxW2"' + (S.busy ? " disabled" : "") + ">ජලය දමා කිරා θ₁ සටහන් කරන්න</button></div>");
      else if (S.step === 3) h = ui.step(3, TOTAL, "වාෂ්ප මිශ්‍ර කිරීම", "වාෂ්ප ජනකය දල්වා අඛණ්ඩ වාෂ්ප ධාරාවක් ලබා ගන්න. උගුල හරහා ලැබෙන වියළි වාෂ්ප කැලරිමීටරයේ ජල පෘෂ්ඨයට වදින්නට ඉඩ දෙමින් කලතන්න. උෂ්ණත්වය 10 °C පමණ ඉහළ ගිය පසු වාෂ්ප යැවීම නවත්වන්න.",
        rd + speedChips(S) + '<div class="px-row">' + (!S.boiling ? '<button type="button" class="px-btn wide" id="pxBoil">වාෂ්ප ජනකය දල්වන්න</button>' : '<button type="button" class="px-btn ' + (S.flowing ? "warn" : "pri") + ' wide" id="pxFlow">' + (S.flowing ? "වාෂ්ප යැවීම නවත්වන්න" : "වාෂ්ප යවන්න") + "</button>") + '<button type="button" class="px-btn wide" id="pxStir">කලතන්න</button></div>' +
        '<div class="px-row"><button type="button" class="px-btn ' + (S.flowing ? "" : "pri") + ' wide" id="pxT2">උපරිම θ₂ සටහන් කරන්න</button></div><p class="px-tip">උෂ්ණත්වය දැනට <b id="pxRise">' + Math.max(0, S.tw - (S.t1 || S.tw)).toFixed(1) + "</b> °C කින් ඉහළ ගොස් ඇත.</p>");
      else if (S.step === 4) h = ui.step(4, TOTAL, "අවසාන ස්කන්ධය", "කැලරිමීටරය සහ එහි අන්තර්ගතය නැවත කිරා m₃ සටහන් කරන්න. එක් වූ වාෂ්ප ප්‍රමාණය කුඩා නිසා ස්කන්ධය ඉතා නිවැරදිව මැනිය යුතු ය.", rd + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxW3"' + (S.busy ? " disabled" : "") + ">කැලරිමීටරය කිරන්න</button></div>");
      else {
        const m1 = S.m1 / 1000, m2 = S.m2 / 1000, m3 = S.m3 / 1000, ms = m3 - m2;
        const L = ((m1 * C_CU + (m2 - m1) * C_W) * (S.t2 - S.t1) - ms * C_W * (100 - S.t2)) / ms;
        h = ui.step(5, TOTAL, "ගණනය", "තාප හානියක් නොමැති නම්, වාෂ්ප පිට කළ තාපය = කැලරිමීටරය හා ජලය ලබා ගත් තාපය.",
          '<div class="eq">(m₃ − m₂)L + (m₃ − m₂)c<sub>w</sub>(100 − θ₂) = [m₁c<sub>l</sub> + (m₂ − m₁)c<sub>w</sub>](θ₂ − θ₁)</div>' +
          '<div class="px-readout"><div><small>ජලයේ වාෂ්පීකරණයේ විශිෂ්ට ගුප්ත තාපය L</small><b>' + (L / 1e6).toFixed(2) + ' × 10⁶ J kg⁻¹</b></div><div><small>සම්මත අගය</small><b>2.26 × 10⁶</b></div><div><small>ප්‍රතිශත දෝෂය</small><b>' + Math.abs((L - L_STEAM) / L_STEAM * 100).toFixed(1) + "%</b></div></div>" +
          (!S.trap ? '<p class="px-tip">⚠ වාෂ්ප උගුලක් නොමැතිව 100 °C ජල බිඳිති ද කැලරිමීටරයට එක් විය. එයින් L සඳහා අඩු අගයක් ලැබේ.</p>' : "") +
          (!S.screen ? '<p class="px-tip">⚠ පරිවාරක තිරයක් නොමැති නිසා දාහකයේ විකිරණ තාපය ද කැලරිමීටරයට ලැබිණි. එයින් L සඳහා වැඩි අගයක් ලැබේ.</p>' : "") +
          '<div class="px-row"><button type="button" class="px-btn wide" id="pxAgain">නැවත කරන්න</button></div>');
      }
      ctx.pane.innerHTML = h + table(); wire();
    }
    function table() {
      const row = (k, v, u) => "<tr><td>" + k + "</td><td>" + (v == null ? "" : v + " " + u) + "</td></tr>";
      return '<div class="px-tbl"><h4>පාඨාංක</h4><div class="px-tw"><table><tbody>' +
        row("m₁ (කැලරිමීටරය + මන්ථය)", S.m1 == null ? null : S.m1.toFixed(2), "g") + row("m₂ (+ ජලය)", S.m2 == null ? null : S.m2.toFixed(2), "g") + row("m₃ (+ ඝනීභූත වාෂ්ප)", S.m3 == null ? null : S.m3.toFixed(2), "g") +
        row("θ₁ (ජලයේ ආරම්භක උෂ්ණත්වය)", S.t1 == null ? null : S.t1.toFixed(1), "°C") + row("θ₂ (උපරිම උෂ්ණත්වය)", S.t2 == null ? null : S.t2.toFixed(1), "°C") + "</tbody></table></div></div>";
    }
    const toBalance = async () => { S.busy = true; render(); th.g.visible = false; await flyTo(st, cal.g, new T.Vector3(bal.x, bal.top, bal.z), 900, 4); };
    const offBalance = async () => { await flyTo(st, cal.g, new T.Vector3(4, 0, 3), 800, 4); th.g.visible = true; S.m = null; S.busy = false; };
    function wire() {
      const pane = ctx.pane;
      pane.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => { S.speed = +b.dataset.sp; pane.querySelectorAll("[data-sp]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
      on(pane, "#pxTrap", () => { S.trap = !S.trap; render(); });
      on(pane, "#pxScr", () => { S.screen = !S.screen; render(); });
      on(pane, "#pxW1", async () => { await toBalance(); S.m = S.m1 = g2(d.m1); render(); await new Promise(r => setTimeout(r, 900)); await offBalance(); S.step = 2; render(); });
      on(pane, "#pxW2", async () => {
        S.busy = true; render();
        await st.tween(1300, k => { cal.set(k * 5.4); jug.set((1 - k * .6) * .8 * 9); });
        await toBalance(); S.m = S.m2 = g2(d.m1 + d.mw); render(); await new Promise(r => setTimeout(r, 900)); await offBalance();
        S.t1 = readT(); S.step = 3; render(); st.fly(VIEWS.cal);
      });
      on(pane, "#pxBoil", () => { S.boiling = true; render(); ctx.hint("ජලය නටන තෙක් රැඳී සිට වාෂ්ප යවන්න", 2400); });
      on(pane, "#pxFlow", () => { S.flowing = !S.flowing; if (S.flowing) S.stir = Math.max(S.stir, 2); render(); });
      on(pane, "#pxStir", () => { S.stir = 3; });
      on(pane, "#pxT2", () => {
        if (S.flowing) { ctx.hint("පළමුව වාෂ්ප යැවීම නවත්වන්න", 2400); return; }
        if (S.tw - S.t1 < 5) { ctx.hint("උෂ්ණත්වය 10 °C පමණ ඉහළ යන තුරු වාෂ්ප යවන්න", 2600); return; }
        if (rate > .01) { ctx.hint("උෂ්ණත්වය තවම නැඟෙයි. කලතමින් උපරිමය එන තුරු රැඳී සිටින්න.", 2600); return; }
        S.t2 = readT(); S.boiling = false; S.step = 4; render(); st.fly(VIEWS.all);
      });
      on(pane, "#pxW3", async () => { await toBalance(); S.m = S.m3 = g2(d.m1 + d.mw + S.steam + S.wet); render(); await new Promise(r => setTimeout(r, 900)); await offBalance(); S.step = 5; render(); });
      on(pane, "#pxAgain", () => { d = fresh(); Object.assign(S, { step: 1, m: null, m1: null, m2: null, m3: null, t1: null, t2: null, tw: troom, steam: 0, wet: 0, flowing: false, boiling: false, peak: troom }); cal.set(0); jug.set(.8 * 9); st.fly(VIEWS.all); render(); });
    }
    visuals(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     29 Relative humidity with a polished calorimeter
     ============================================================ */
  PX.register({ id: "dew29", guide: guide29, build: build29 });

  function build29(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-dew29", null);
    if (!d) { d = { troom: 29 + rnd(0, 2.5), rh: .62 + rnd(0, .18) }; PX.store.set("px-dew29", d); }
    // dew point from the room temperature and humidity (inverse of the Tetens formula)
    const pv = svp(d.troom) * d.rh, a = Math.log(pv / .6108), dewT = 237.3 * a / (17.27 - a);
    const S = { tw: d.troom, ice: 0, melt: 0, stir: 0, fog: 0, t1: null, t2: null, phase: "cool", busy: false };
    const calA = R.calorimeter({ r: 3.2, h: 8 }); calA.g.position.set(-5, 0, 2); calA.set(4);
    const calB = R.calorimeter({ r: 3.2, h: 8 }); calB.g.position.set(5, 0, 2); calB.stir.visible = false;
    const fogMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
    const fog = new T.Mesh(new T.CylinderGeometry(3.26, 3.26, 7.6, 40, 1, true), fogMat); fog.position.set(-5, 4, 2); fog.renderOrder = 8; R.scene.add(fog);
    const th1 = R.thermometer(14, 55); th1.g.position.set(-3.8, 1, 2.6);
    const th2 = R.thermometer(14, 55); th2.g.position.set(10, 0, -2);
    const glass = new T.Mesh(new T.BoxGeometry(26, 14, .3), R.glass(.25)); glass.position.set(0, 7, 9); glass.renderOrder = 9; R.scene.add(glass);
    const dish = new T.Mesh(new T.CylinderGeometry(4, 3.5, 1, 28), new T.MeshStandardMaterial({ color: 0xf1f3f5, roughness: .4 })); dish.position.set(-16, .5, 4); R.scene.add(dish);
    const chipMat = new T.MeshPhysicalMaterial({ color: 0xe6f6ff, transparent: true, opacity: .8, roughness: .15, clearcoat: 1 });
    for (let i = 0; i < 10; i++) { const c = new T.Mesh(new T.BoxGeometry(.7, .55, .7), chipMat); c.position.set(-16 + rnd(-2.4, 2.4), 1.2, 4 + rnd(-2.4, 2.4)); c.rotation.set(rnd(0, 1), rnd(0, 3), rnd(0, 1)); R.scene.add(c); }
    st.label("T₁", new T.Vector3(-3.8, 16.5, 2.6), "tag"); st.label("T₂ (කාමරය)", new T.Vector3(10, 15.5, -2), "tag"); st.label("සැසඳීමට", new T.Vector3(5, 10.5, 2), "tag"); st.label("අයිස් කැබලි", new T.Vector3(-16, 3.5, 4), "tag");
    const o = st.orbit, VIEWS = { all: st.camera.aspect < .9 ? { theta: .05, phi: 1.2, dist: 58, target: new T.Vector3(-2, 6, 2) } : { theta: .05, phi: 1.2, dist: 48, target: new T.Vector3(-2, 6, 2) }, near: { theta: .05, phi: 1.3, dist: 24, target: new T.Vector3(0, 4.5, 2) } };
    o.minDist = 10; o.maxDist = 160; o.panLimit = 30; Object.assign(o, VIEWS.all); o.target.copy(VIEWS.all.target); o.apply();
    st.panCenter = new T.Vector3(-2, 6, 2);
    ctx.views([["all", "සියල්ල"], ["near", "කැලරිමීටර දෙක"]], "all", k => st.fly(VIEWS[k]));
    const Cw = .05 * C_CU + .1 * C_W;
    const readT = () => Math.round(S.tw * 10) / 10, readR = () => Math.round(d.troom * 10) / 10;
    const readout = () => '<div><small>T₁ (ජලය)</small><b>' + readT().toFixed(1) + ' °C</b></div><div><small>T₂ (කාමරය)</small><b>' + readR().toFixed(1) + " °C</b></div>";
    st.tick(dt => {
      const s = dt / 1000;
      if (S.melt > 0) { const q = (S.stir > 0 ? 6 : 2) * Math.max(0, S.tw) * s, dm = Math.min(S.melt, q / 3.34e5); S.melt -= dm; S.tw -= (dm * 3.34e5 + dm * C_W * S.tw) / Cw; }
      S.tw += 1.5 * (d.troom - S.tw) * s / Cw;
      // dew forms a little below the dew point and clears a little above it (the surface lags the water)
      const target = S.tw < dewT - .5 ? Math.min(1, (dewT - .5 - S.tw) * .7 + .25) : S.tw > dewT + .5 ? 0 : S.fog;
      S.fog += (target - S.fog) * Math.min(1, s * 1.5);
      fogMat.opacity = S.fog * .5; calA.g.children[0].material.roughness = .22 + S.fog * .6;
      th1.set(S.tw); th2.set(d.troom);
      if (S.stir > 0) { S.stir -= s; calA.stir.position.y = Math.max(0, Math.sin(performance.now() / 110) * 1.2); } else calA.stir.position.y = 0;
      const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout();
      st.invalidate();
      return true;
    });
    function render() {
      let h;
      if (S.t2 == null) {
        h = ui.step(S.t1 == null ? 1 : 2, 3, S.t1 == null ? "පිනි තැන්පත් වන උෂ්ණත්වය θ₁" : "පිනි අතුරුදහන් වන උෂ්ණත්වය θ₂",
          S.t1 == null ? "කැලරිමීටරයට අයිස් කැබලි එකින් එක දමා කලතන්න. කැලරිමීටරයේ ඔප පෘෂ්ඨය අනෙක් කැලරිමීටරය සමඟ සසඳමින් පිනි තැන්පත් වී මලානික වීමට පටන් ගන්නා මොහොතේ T₁ හි පාඨාංකය θ₁ සටහන් කරන්න."
            : "දැන් අයිස් දැමීම නවත්වා කලතමින් ජලයේ උෂ්ණත්වය ඉහළ යාමට ඉඩ හරින්න. පිනි අතුරුදහන් වී පෘෂ්ඨයේ ඔප නැවත දිස්වන මොහොතේ T₁ හි පාඨාංකය θ₂ සටහන් කරන්න.",
          '<div class="px-readout" id="pxRd">' + readout() + "</div>" +
          '<div class="px-row">' + (S.t1 == null ? '<button type="button" class="px-btn wide" id="pxIce">අයිස් කැබැල්ලක් දමන්න</button>' : "") + '<button type="button" class="px-btn wide" id="pxStir">කලතන්න</button></div>' +
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxMark">' + (S.t1 == null ? "පිනි තැන්පත් විය — θ₁ සටහන් කරන්න" : "පිනි අතුරුදහන් විය — θ₂ සටහන් කරන්න") + "</button></div>" +
          '<p class="px-tip">ඉඟිය: “කැලරිමීටර දෙක” දසුනෙන් පෘෂ්ඨ දෙක හොඳින් සසඳන්න. කුඩා අයිස් කැබලි නිසා උෂ්ණත්වය සෙමින් වෙනස් වී පිනි ආරම්භය නිවැරදිව දැකිය හැකි ය.</p>');
      } else {
        const tdew = (S.t1 + S.t2) / 2, p0 = svp(tdew), p = svp(d.troom), rh = p0 / p * 100, trueRh = d.rh * 100;
        h = ui.step(3, 3, "සාපේක්ෂ ආර්ද්‍රතාව", "θ₁ හා θ₂ හි මධ්‍යන්‍යය පිනි අංකය ලෙස සලකා, පිනි අංකයේ හා කාමර උෂ්ණත්වයේ දී ජලයේ සංතෘප්ත වාෂ්ප පීඩනය (p₀ හා p) සම්මත වගුවෙන් ලබා ගන්න.",
          '<div class="eq">සාපේක්ෂ ආර්ද්‍රතාව = p₀ / p × 100%</div>' +
          '<div class="px-readout"><div><small>පිනි අංකය (θ₁ + θ₂)/2</small><b>' + tdew.toFixed(1) + ' °C</b></div><div><small>p₀ (පිනි අංකයේ දී)</small><b>' + p0.toFixed(2) + ' kPa</b></div><div><small>p (' + readR().toFixed(1) + ' °C දී)</small><b>' + p.toFixed(2) + ' kPa</b></div><div><small>සාපේක්ෂ ආර්ද්‍රතාව</small><b>' + rh.toFixed(0) + "%</b></div></div>" +
          '<p class="px-tip">කාමරයේ සැබෑ සාපේක්ෂ ආර්ද්‍රතාව ' + trueRh.toFixed(0) + "% ක් විය. ශ්‍රී ලංකාවේ තෙත් කලාපයේ සාමාන්‍යයෙන් 70% – 85% අතර වේ.</p>" +
          '<div class="px-row"><button type="button" class="px-btn wide" id="pxAgain">නැවත කරන්න</button></div>');
      }
      ctx.pane.innerHTML = h + '<div class="px-tbl"><h4>පාඨාංක</h4><div class="px-tw"><table><tbody><tr><td>පිනි තැන්පත් වන උෂ්ණත්වය θ₁</td><td>' + (S.t1 == null ? "" : S.t1.toFixed(1) + " °C") + "</td></tr><tr><td>පිනි අතුරුදහන් වන උෂ්ණත්වය θ₂</td><td>" + (S.t2 == null ? "" : S.t2.toFixed(1) + " °C") + "</td></tr><tr><td>කාමර උෂ්ණත්වය θ<sub>R</sub></td><td>" + readR().toFixed(1) + " °C</td></tr></tbody></table></div></div>";
      wire();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxIce", () => { if (S.melt > 0) { ctx.hint("පෙර අයිස් කැබැල්ල දිය වන තුරු කලතන්න", 2200); return; } S.melt = .0011 + rnd(0, .0005); S.stir = Math.max(S.stir, 2.5); });
      on(pane, "#pxStir", () => { S.stir = 3; });
      on(pane, "#pxMark", () => {
        if (S.t1 == null) {
          if (S.fog < .2) { ctx.hint("තවම පිනි නැත. පෘෂ්ඨය අනෙක් කැලරිමීටරය සමඟ සසඳා බලන්න.", 2800); return; }
          S.t1 = readT(); render(); st.fly(VIEWS.near);
        } else {
          if (S.fog > .15) { ctx.hint("පිනි තවම ඇත. ඔප නැවත දිස්වන තුරු කලතමින් රැඳී සිටින්න.", 2800); return; }
          S.t2 = readT(); render();
        }
      });
      on(pane, "#pxAgain", () => { d = { troom: 29 + rnd(0, 2.5), rh: .62 + rnd(0, .18) }; PX.store.set("px-dew29", d); ctx.hint("නව කාමර තත්ත්වයක් සඳහා පිටුව නැවත විවෘත කරන්න", 2600); S.t1 = S.t2 = null; S.tw = d.troom; render(); });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     30 Thermal conductivity of a metal by Searle's method
     ============================================================ */
  PX.register({ id: "searle30", guide: guide30, build: build30 });

  function build30(ctx) {
    const R = room(ctx), T = R.T, st = R.st, ui = PX.ui;
    let d = PX.store.get("px-searle30", null);
    if (!d) { d = { k: 385, dia: .0398 + rnd(0, .0006), l: .0995 + rnd(0, .001), tin: 27 + rnd(0, 1.5), Rc: .14 + rnd(0, .03) }; PX.store.set("px-searle30", d); }
    const A = Math.PI * d.dia * d.dia / 4;
    const X1 = .05, X2 = X1 + d.l, LB = .22;                            // thermometer positions and the length to the cooling coil (m)
    const S = { phase: "measure", head: .5, t: 0, next: 300, log: [], th: [d.tin, d.tin, d.tin, d.tin], meas: false, steady: null, collect: null, mw: null, tc: null, speed: 30 };
    const mdotOf = h => .004 + h * .010;                                  // kg/s of water, set by the height of the constant pressure head
    function steadyOf(h) {
      const md = mdotOf(h), kA = d.k * A, G = kA / LB;
      const Q = G * (100 - d.tin) / (1 + G / (2 * md * C_W) + G * d.Rc);
      return [100 - Q * X1 / kA, 100 - Q * X2 / kA, d.tin + Q / (md * C_W), d.tin, Q];
    }
    // the bar in its lagged box, the steam chest at one end, the water coil at the other, four thermometers
    const box = new T.Mesh(new T.BoxGeometry(34, 8, 9), new T.MeshStandardMaterial({ color: 0x8b5e34, roughness: .8 })); box.position.set(0, 6, 0); R.scene.add(box);
    const lid = new T.Mesh(new T.BoxGeometry(34, .5, 9), new T.MeshStandardMaterial({ color: 0x9b6b40, roughness: .8 })); lid.position.set(0, 10.25, 0); R.scene.add(lid);
    const bar = new T.Mesh(new T.CylinderGeometry(1.2, 1.2, 40, 24), new T.MeshStandardMaterial({ color: 0xc97b4a, metalness: .9, roughness: .3 })); bar.rotation.z = Math.PI / 2; bar.position.set(0, 7, 0); R.scene.add(bar);
    const chest = new T.Mesh(new T.CylinderGeometry(3, 3, 6, 24), new T.MeshStandardMaterial({ color: 0xb9c0c8, metalness: .85, roughness: .3 })); chest.rotation.z = Math.PI / 2; chest.position.set(-21, 7, 0); R.scene.add(chest);
    const coil = new T.Mesh(new T.TorusKnotGeometry(1.8, .25, 80, 8, 1, 6), new T.MeshStandardMaterial({ color: 0xb87333, metalness: .9, roughness: .3 })); coil.rotation.y = Math.PI / 2; coil.scale.set(1, 1, 2.5); coil.position.set(15, 7, 0); R.scene.add(coil);
    const ths = [-10, 0, 12, 18].map((x, i) => { const t = R.thermometer(14, 110); t.g.position.set(x, 10.4, i > 1 ? 1.8 : 0); st.label("T" + (i + 1), new T.Vector3(x, 25.5, i > 1 ? 1.8 : 0), "tag"); return t; });
    const tank = new T.Mesh(new T.BoxGeometry(6, 6, 6), R.glass(.35)); R.scene.add(tank);
    const tankW = new T.Mesh(new T.BoxGeometry(5.6, 5, 5.6), R.water(.35)); R.scene.add(tankW);
    const beaker = R.beaker(24, 0, 4, 3, 6, 0);
    st.label("වාෂ්ප", new T.Vector3(-21, 12, 0), "tag"); st.label("නියත පීඩන හිස", new T.Vector3(26, 0, -6), "tag");
    const lblHead = st.label("නියත පීඩන හිස", new T.Vector3(26, 30, -6), "tag");
    function placeTank() { const y = 18 + S.head * 18; tank.position.set(26, y, -6); tankW.position.set(26, y - .3, -6); lblHead.set(new T.Vector3(26, y + 5, -6)); }
    placeTank();
    const o = st.orbit, VIEWS = { all: st.camera.aspect < .9 ? { theta: .2, phi: 1.2, dist: 96, target: new T.Vector3(2, 14, 0) } : { theta: .2, phi: 1.2, dist: 78, target: new T.Vector3(2, 14, 0) } };
    o.minDist = 12; o.maxDist = 200; o.panLimit = 40; Object.assign(o, VIEWS.all); o.target.copy(VIEWS.all.target); o.apply();
    st.panCenter = new T.Vector3(2, 14, 0);
    const rd5 = x => Math.round(x * 2) / 2, rd1 = x => Math.round(x * 10) / 10;
    const reads = () => [rd5(S.th[0]), rd5(S.th[1]), rd1(S.th[2]), rd1(S.th[3])];
    const clock = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
    const readout = () => { const r = reads(); return r.map((v, i) => "<div><small>θ" + (i + 1) + "</small><b>" + v.toFixed(i < 2 ? 1 : 1) + " °C</b></div>").join("") + (S.phase === "run" ? "<div><small>කාලය</small><b>" + clock(S.t) + "</b></div>" : "") + (S.collect ? "<div><small>විරාම ඔරලෝසුව</small><b>" + clock(S.collect.t) + "</b></div><div><small>බීකරයේ ජලය (දළ වශයෙන්)</small><b>≈ " + Math.round(S.collect.m * 100) * 10 + " ml</b></div>" : ""); };
    st.tick(dt => {
      const s = dt / 1000 * S.speed;
      if (S.phase !== "measure") {
        const ss = steadyOf(S.head), tau = [420, 540, 380, 60];
        for (let i = 0; i < 4; i++) S.th[i] += (ss[i] - S.th[i]) * Math.min(1, s / tau[i]);
        S.t += s;
        while (S.t >= S.next && S.phase === "run") { S.log.push({ t: S.next, r: reads() }); S.next += 300; render(); }
        if (S.collect && S.collect.on) { S.collect.t += dt / 1000 * Math.min(S.speed, 5); S.collect.m += mdotOf(S.head) * dt / 1000 * Math.min(S.speed, 5); beaker.set(Math.min(5.5, S.collect.m / .5 * 5)); }
      }
      ths.forEach((t, i) => t.set(S.th[i]));
      const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout();
      st.invalidate();
      return true;
    });
    function render() {
      let h;
      if (S.phase === "measure") h = ui.step(1, 4, "මිනුම් ගැනීම", "ලී පෙට්ටිය විවෘත කර වර්නියර් කැලිපරයෙන් ලෝහ දණ්ඩේ විෂ්කම්භය එකිනෙකට ලම්බක දිශා දෙකකින් (d₁, d₂) ද T₁ හා T₂ රඳවන සිදුරු අතර දුර ඇතුළතින් (l₁) හා පිටතින් (l₂) ද මැන ගන්න. ඉන් පසු තාප පරිවාරණය සඳහා පෙට්ටිය වසන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxMeas">වර්නියර් කැලිපරයෙන් මනින්න</button></div>');
      else if (S.phase === "run") {
        const last = S.log.slice(-2), steadyNow = last.length === 2 && last[0].r.every((v, i) => v === last[1].r[i]);
        h = ui.step(2, 4, "ස්ථායී අවස්ථාවට පත් වීම", "ඉහළ ප්‍රවේශයෙන් වාෂ්ප ඇතුළු කර, නියත පීඩන උපකරණයේ ජලය T₄ කුටීරයට සම්බන්ධ කරන්න. උෂ්ණත්වමාන හතරේ පාඨාංක මිනිත්තු පහකට වරක් සටහන් කරන්න. පාඨාංක හතරම නියත වූ විට (ස්ථායී අවස්ථාව) ඒවා සටහන් කරන්න. T₂ හා T₄ අතර වෙනස ප්‍රමාණවත් නොවේ නම් පීඩන හිසේ උස සකසන්න.",
          '<div class="px-readout" id="pxRd">' + readout() + "</div>" + slider("pxHead", "පීඩන හිසේ උස (ජල ප්‍රවාහය)", 0, 1, .05, S.head, ["අඩු", "වැඩි"]) +
          '<div class="px-chips">' + [10, 30, 60].map(sp => '<button type="button" class="px-chip" data-sp="' + sp + '" aria-pressed="' + (sp === S.speed) + '">×' + sp + "</button>").join("") + "</div>" +
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxSteady">ස්ථායී පාඨාංක සටහන් කරන්න</button></div>' + (steadyNow ? '<p class="px-tip px-good">✓ අවසාන පාඨාංක දෙක සමානයි: ස්ථායී අවස්ථාවට පැමිණ ඇත.</p>' : '<p class="px-tip">පාඨාංක තවම වෙනස් වේ. ස්ථායී වන තුරු රැඳී සිටින්න.</p>'));
      } else if (S.phase === "collect") h = ui.step(3, 4, "ජලය එකතු කිරීම", "කලින් කිරූ බීකරයකට (m₀) T₃ පිටවුමෙන් එන ජලය විරාම ඔරලෝසුවකින් මනින කාලයක් (t) තුළ එකතු කරන්න. ජලය 500 ml පමණ එකතු කර බීකරය සමඟ ස්කන්ධය (m₁) මැන ගන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + '</div><div class="px-row"><button type="button" class="px-btn ' + (S.collect && S.collect.on ? "warn" : "pri") + ' wide" id="pxCol">' + (S.collect && S.collect.on ? "එකතු කිරීම නවත්වන්න" : S.collect ? "නැවත අරඹන්න" : "ජලය එකතු කිරීම අරඹන්න") + "</button></div>" + (S.collect && !S.collect.on && S.collect.m > .05 ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxWeigh">බීකරය කිරන්න</button></div>' : ""));
      else {
        const r = S.steady, m = S.meas, dd = (m.d1 + m.d2) / 2 / 100, ll = (m.l1 + m.l2) / 2 / 100;
        const k = (S.mw * C_W * (r[2] - r[3]) / S.tc) * ll / (Math.PI * dd * dd / 4 * (r[0] - r[1]));
        h = ui.step(4, 4, "ගණනය", "ස්ථායී අවස්ථාවේ දී දණ්ඩ හරහා ගලන තාපය ජලය ලබා ගනී.",
          '<div class="eq">m<sub>w</sub>c<sub>w</sub>(θ₃ − θ₄)/t = k·π(d/2)²·(θ₁ − θ₂)/l</div>' +
          '<div class="px-readout"><div><small>ලෝහයේ තාප සන්නායකතාව k</small><b>' + k.toFixed(0) + ' W m⁻¹ K⁻¹</b></div><div><small>සම්මත අගය (තඹ)</small><b>385</b></div><div><small>ප්‍රතිශත දෝෂය</small><b>' + Math.abs((k - 385) / 385 * 100).toFixed(1) + "%</b></div></div>" +
          '<div class="px-row"><button type="button" class="px-btn wide" id="pxAgain">නැවත කරන්න</button></div>');
      }
      ctx.pane.innerHTML = h + table(); wire();
    }
    function table() {
      const m = S.meas;
      return '<div class="px-tbl"><h4>30.1 / 30.2 වගු</h4><div class="px-tw"><table><tbody>' +
        "<tr><td>විෂ්කම්භය d₁, d₂</td><td>" + (m ? m.d1.toFixed(2) + ", " + m.d2.toFixed(2) + " cm (මධ්‍යන්‍යය " + ((m.d1 + m.d2) / 2).toFixed(3) + ")" : "") + "</td></tr>" +
        "<tr><td>T₁–T₂ දුර l₁, l₂</td><td>" + (m ? m.l1.toFixed(2) + ", " + m.l2.toFixed(2) + " cm (මධ්‍යන්‍යය " + ((m.l1 + m.l2) / 2).toFixed(2) + ")" : "") + "</td></tr>" +
        "<tr><td>ජලයේ ස්කන්ධය m<sub>w</sub> / කාලය t</td><td>" + (S.mw != null ? (S.mw * 1000).toFixed(1) + " g / " + S.tc.toFixed(0) + " s" : "") + "</td></tr></tbody></table></div>" +
        (S.log.length ? '<h4>30.3 වගුව</h4><div class="px-tw"><table><thead><tr><th>කාලය</th><th>θ₁</th><th>θ₂</th><th>θ₃</th><th>θ₄</th></tr></thead><tbody>' + S.log.slice(-8).map(e => "<tr><td>" + (e.t / 60) + " min</td>" + e.r.map(v => "<td>" + v.toFixed(1) + "</td>").join("") + "</tr>").join("") + (S.steady ? "<tr class=\"new\"><td>ස්ථායී</td>" + S.steady.map(v => "<td>" + v.toFixed(1) + "</td>").join("") + "</tr>" : "") + "</tbody></table></div>" : "") + "</div>";
    }
    function wire() {
      const pane = ctx.pane;
      pane.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => { S.speed = +b.dataset.sp; pane.querySelectorAll("[data-sp]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
      on(pane, "#pxMeas", async () => {
        await st.tween(700, k => { lid.position.y = 10.25 + k * 6; lid.rotation.x = -k * .6; });
        S.meas = { d1: Math.round((d.dia * 100 + rnd(-.01, .01)) * 100) / 100, d2: Math.round((d.dia * 100 + rnd(-.01, .01)) * 100) / 100, l1: Math.round((d.l * 100 - .4) * 100) / 100, l2: Math.round((d.l * 100 + .4) * 100) / 100 };
        await new Promise(r => setTimeout(r, 400));
        await st.tween(600, k => { lid.position.y = 16.25 - k * 6; lid.rotation.x = -.6 * (1 - k); });
        S.phase = "run"; S.t = 0; S.next = 300; S.log = [{ t: 0, r: reads() }]; render();
      });
      const hs = pane.querySelector("#pxHead"); if (hs) hs.oninput = () => { S.head = +hs.value; placeTank(); };
      on(pane, "#pxSteady", () => {
        const last = S.log.slice(-2);
        if (!(last.length === 2 && last[0].r.every((v, i) => v === last[1].r[i]))) { ctx.hint("පාඨාංක තවම වෙනස් වේ. මිනිත්තු පහකට වරක් ගත් පාඨාංක දෙකක් සමාන වන තුරු රැඳී සිටින්න.", 3200); return; }
        const r = reads(); if (r[1] - r[3] < 8) { ctx.hint("θ₂ හා θ₄ අතර වෙනස ප්‍රමාණවත් නැත. පීඩන හිස අඩු කර (ජල ප්‍රවාහය අඩු කර) නැවත ස්ථායී වන තුරු රැඳී සිටින්න.", 3600); return; }
        if (r[2] - r[3] < 1.5) { ctx.hint("θ₃ − θ₄ ඉතා කුඩායි, මිනුම් දෝෂය විශාල වේ. ජල ප්‍රවාහය අඩු කරන්න.", 3200); return; }
        S.steady = r; S.phase = "collect"; S.speed = 1; render();
      });
      on(pane, "#pxCol", () => { if (!S.collect) S.collect = { on: true, t: 0, m: 0 }; else if (S.collect.on) S.collect.on = false; else S.collect = { on: true, t: 0, m: 0 }; render(); });
      on(pane, "#pxWeigh", () => {
        if (S.collect.m < .3) { ctx.hint("ජලය 500 ml පමණ එකතු කරන්න. ප්‍රමාණය වැඩි වන තරමට නිරවද්‍යතාව වැඩි වේ.", 3000); }
        S.mw = Math.round(S.collect.m * 1e4) / 1e4; S.tc = Math.round(S.collect.t * 10) / 10; S.phase = "done"; render();
      });
      on(pane, "#pxAgain", () => { Object.assign(S, { phase: "measure", t: 0, next: 300, log: [], th: [d.tin, d.tin, d.tin, d.tin], meas: false, steady: null, collect: null, mw: null, tc: null, speed: 30 }); beaker.set(0); render(); });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     Guides (NIE A/L Physics Practical Handbook, Experiments 28–30), in Sinhala
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) භෞතික විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  function guide28() {
    return SRC + "28</div><h3>මිශ්‍රණ ක්‍රමයෙන් ජලයේ වාෂ්පීකරණයේ විශිෂ්ට ගුප්ත තාපය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>කැලරිමීටරයක්, මන්ථයක්, උෂ්ණත්වමානයක්, වාෂ්ප ජනකයක්, වාෂ්ප උගුලක්, සිව්දණ්ඩ / රසායනික තුලාවක්, තාප පරිවාරක තහඩුවක් (රිජිෆෝම් / ඇස්බැස්ටෝස්), බන්සන් දාහකයක්, තෙපාවක්, කම්බි දැලක් සහ (0 – 50) °C උෂ්ණත්වමානයක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>m₁ — මන්ථය සමඟ හිස් කැලරිමීටරයේ ස්කන්ධය; m₂ — ජලය සහිත කැලරිමීටරයේ ස්කන්ධය; θ₁ — ජලයේ ආරම්භක උෂ්ණත්වය; θ₂ — වාෂ්ප සමඟ මිශ්‍ර කළ පසු ජලයේ උපරිම උෂ්ණත්වය; m₃ — මිශ්‍රණය සහිත කැලරිමීටරයේ ස්කන්ධය; c<sub>l</sub> — කැලරිමීටරයේ ලෝහයේ විශිෂ්ට තාප ධාරිතාව; c<sub>w</sub> — ජලයේ විශිෂ්ට තාප ධාරිතාව; L — ජලයේ වාෂ්පීකරණයේ විශිෂ්ට ගුප්ත තාපය. වටපිටාවට තාප හානියක් නොමැති යැයි උපකල්පනය කළ විට, වාෂ්ප පිට කළ තාපය = කැලරිමීටරය හා ජලය ලබා ගත් තාපය.</p>" +
      '<div class="eq">(m₃ − m₂)L + (m₃ − m₂)c<sub>w</sub>(100 − θ₂) = [m₁c<sub>l</sub> + (m₂ − m₁)c<sub>w</sub>](θ₂ − θ₁)</div>' +
      "<h4>ක්‍රමය</h4><p>මන්ථය සමඟ කැලරිමීටරයේ ස්කන්ධය (m₁) මැන ගන්න. කැලරිමීටරයෙන් තුනෙන් දෙකක් පමණ කාමර උෂ්ණත්වයේ ජලයෙන් පුරවා නැවත ස්කන්ධය (m₂) ද ජලයේ උෂ්ණත්වය (θ₁) ද මැන ගන්න. අඛණ්ඩ වාෂ්ප ධාරාවක් සැපයීමට වාෂ්ප ජනකය සකසා, උගුල හරහා යැවීමෙන් වියළි වාෂ්ප ලබා ගෙන, 28.1 රූපයේ පරිදි එය කැලරිමීටරයේ ජල පෘෂ්ඨයට වදින්නට ඉඩ හරින්න. මිශ්‍රණය හොඳින් කලතා, උෂ්ණත්වය 10 °C පමණ ඉහළ ගිය පසු වාෂ්ප මිශ්‍ර කිරීම නවත්වන්න. උපරිම උෂ්ණත්වයට පැමිණෙන තෙක් කලතා උෂ්ණත්වය (θ₂) සටහන් කර, අවසානයේ අන්තර්ගතය සමඟ කැලරිමීටරයේ ස්කන්ධය (m₃) මැන ගන්න.</p>" +
      "<h4>ගණනය හා සාකච්ඡාව</h4><p>සිද්ධාන්තයේ පරිදි L ගණනය කරන්න. ලැබුණු අගය දත්ත පොතකින් ලබා ගත් සම්මත අගය සමඟ සසඳා ප්‍රතිශත දෝෂය ගණනය කරන්න. වාෂ්ප උගුල හා පරිවාරක තිරය භාවිතයේ අවශ්‍යතාව සාකච්ඡා කරන්න. වාෂ්ප ජනකයේ ජලයට දිගු විවෘත නළයක් ඇතුළු කිරීමට හා වාෂ්ප උගුලේ නළය කැලරිමීටරයේ ජලයේ නොගිල්වීමට හේතු ද සාකච්ඡා කරන්න.</p>" +
      "<h4>සටහන</h4><ul><li>තාප හානිය නිසා ඇති වන දෝෂය අවම කිරීමට ඔප දැමූ කැලරිමීටරයක් භාවිත කර, තාප පරිවාරක ද්‍රව්‍යවලින් ආවරණය කර වෙනත් භාජනයක් තුළ තැබිය හැකි ය. නමුත් පූරක ක්‍රමය වඩාත් නිවැරදි ය: ආරම්භක උෂ්ණත්වය කාමර උෂ්ණත්වයට වඩා 5 °C පමණ අඩු කර, කලතමින් වාෂ්ප මිශ්‍ර කර, මිශ්‍රණයේ උෂ්ණත්වය කාමර උෂ්ණත්වයට වඩා එම අංශක ගණනකින් ඉහළ ගිය විට වාෂ්ප මිශ්‍ර කිරීම නවත්වන්න. මෙහි ආරම්භක උෂ්ණත්වය පිනි අංකයට වඩා මඳක් ඉහළින් තිබිය යුතු ය.</li><li>මෙම පරීක්ෂණයේ දී එක් වන වාෂ්ප ප්‍රමාණය කුඩා නිසා ස්කන්ධය මැනීමේ නිරවද්‍යතාව ගැන විශේෂ සැලකිල්ලක් දැක්විය යුතු ය.</li></ul>";
  }
  function guide29() {
    return SRC + "29</div><h3>ඔප දැමූ කැලරිමීටරයක් භාවිතයෙන් වාතයේ සාපේක්ෂ ආර්ද්‍රතාව සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>ඔප දැමූ බාහිර පෘෂ්ඨ සහිත කැලරිමීටර දෙකක්, ප්‍රමාණවත් අයිස් කැබලි, මන්ථයක්, (0 – 50) °C උෂ්ණත්වමාන දෙකක්, වීදුරු තහඩුවක් සහ ආධාරක දෙකක්.</p>" +
      "<h4>සිද්ධාන්තය</h4>" + '<div class="eq">සාපේක්ෂ ආර්ද්‍රතාව = (පිනි අංකයේ දී ජලයේ සංතෘප්ත වාෂ්ප පීඩනය p₀ / කාමර උෂ්ණත්වයේ දී ජලයේ සංතෘප්ත වාෂ්ප පීඩනය p) × 100%</div>' +
      "<h4>ක්‍රමය</h4><p>කැලරිමීටරවල බාහිර පෘෂ්ඨ හොඳින් පිස දමා එක් කැලරිමීටරයකින් අඩක් පමණ ජලයෙන් පුරවන්න. 29.1 රූපයේ පරිදි T₁ හා T₂ උෂ්ණත්වමාන සවි කරන්න. ඔබේ පිට කරන වාතය කැලරිමීටරවලට ළඟා වීම වැළැක්වීමට කැලරිමීටර ඉදිරියෙන් වීදුරු තහඩුව සවි කරන්න. පෙර කැබැල්ල දිය වූ පසු ඊළඟ කැබැල්ල දමන පරිදි කලතමින් අයිස් කැබලි එකින් එක ජලයට දමන්න.</p>" +
      "<p>කැලරිමීටරයේ පෘෂ්ඨය අනෙක් කැලරිමීටරයේ පෘෂ්ඨය සමඟ සසඳමින් පිනි තැන්පත් වීම නිසා පෘෂ්ඨය මලානික වීමට පටන් ගන්නා අවස්ථාව නිරීක්ෂණය කරන්න. පිනි තැන්පත් වීමට පටන් ගන්නා අවස්ථාවේ ජලය සහිත කැලරිමීටරයේ ඇති T₁ උෂ්ණත්වමානයේ පාඨාංකය (θ₁) සටහන් කරන්න.</p>" +
      "<p>දැන් අයිස් දැමීම නවත්වා කලතමින් ජලයේ උෂ්ණත්වය ඉහළ යාමට ඉඩ හරින්න. පිනි අතුරුදහන් වීම පෙන්නුම් කරමින් කැලරිමීටරයේ ඔප නැවත දිස්වීමට පටන් ගන්නා විට එම උෂ්ණත්වමානයේම පාඨාංකය (θ₂) සටහන් කරන්න. අවසානයේ T₂ උෂ්ණත්වමානයෙන් කාමර උෂ්ණත්වය (θ<sub>R</sub>) නිරීක්ෂණය කර සටහන් කරන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><p>θ₁ හා θ₂ උෂ්ණත්ව දෙකේ මධ්‍යන්‍යය (θ₁ + θ₂)/2 ගණනය කර එය පිනි අංකය ලෙස සලකන්න. සංතෘප්ත වාෂ්ප පීඩනයේ සම්මත අගයන් දෙන වගුවක් භාවිතයෙන් පිනි අංකයේ හා කාමර උෂ්ණත්වයේ දී අගයන් (p₀ හා p) ලබා ගෙන සිද්ධාන්තයේ ප්‍රකාශනය භාවිතයෙන් සාපේක්ෂ ආර්ද්‍රතාව ගණනය කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>පරීක්ෂණය සඳහා කුඩා අයිස් කැබලි භාවිතයේ අවශ්‍යතාව සාකච්ඡා කරන්න. විශාල අයිස් කැබලි භාවිත කළ හොත් θ₁ හා θ₂ මැනීමේ දී ඔබට මුහුණ දීමට සිදු වන දුෂ්කරතා සාකච්ඡා කරන්න.</p>" +
      "<h4>සටහන</h4><p>පිට කරන වාතය කැලරිමීටරයට වැදීම වැළැක්වීමට වීදුරු තහඩුව තෝරා ගැනීමේ දී, එය කැලතීමට බාධා නොවන නමුත් අරමුණට ප්‍රමාණවත් තරම් විශාල වන පරිදි එහි මාන තීරණය කරන්න.</p>";
  }
  function guide30() {
    return SRC + "30</div><h3>සර්ල් ක්‍රමයෙන් ලෝහයක තාප සන්නායකතාව සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>තාප සන්නායකතාව නිර්ණය කිරීමේ සර්ල් උපකරණය, (0 – 110) °C උෂ්ණත්වමාන දෙකක්, (0 – 50) °C උෂ්ණත්වමාන දෙකක්, වාෂ්ප ජනකයක්, නියත පීඩන උපකරණයක්, වර්නියර් කැලිපරයක්, විරාම ඔරලෝසුවක්, 100 ml බීකරයක් සහ ත්‍රිදණ්ඩ තුලාවක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>d — දණ්ඩේ මධ්‍යන්‍ය විෂ්කම්භය; l — T₁ හා T₂ උෂ්ණත්වමාන අතර දුර; θ₁, θ₂, θ₃, θ₄ — ස්ථායී අවස්ථාවේ උෂ්ණත්වමාන පාඨාංක; m<sub>w</sub> — බීකරයේ එකතු කළ ජලයේ ස්කන්ධය; t — ජලය එකතු කළ කාලය; c<sub>w</sub> — ජලයේ විශිෂ්ට තාප ධාරිතාව; k — දණ්ඩේ ද්‍රව්‍යයේ තාප සන්නායකතාව.</p>" +
      '<div class="eq">dQ/dt = kA dθ/dx &nbsp;⇒&nbsp; m<sub>w</sub>c<sub>w</sub>(θ₃ − θ₄)/t = kπ(d/2)²(θ₁ − θ₂)/l</div>' +
      "<h4>ක්‍රමය</h4><p>පළමුව ලී පෙට්ටිය විවෘත කර වර්නියර් කැලිපරය භාවිතයෙන් මධ්‍යන්‍ය විෂ්කම්භය ලබා ගැනීම සඳහා එකිනෙකට ලම්බක දිශා දෙකකින් දණ්ඩේ විෂ්කම්භ දෙකක් (d₁, d₂) මැන ගන්න. කැලිපරයේ බාහිර හා අභ්‍යන්තර හනු ආධාරයෙන් T₁ හා T₂ (0 – 110 °C) උෂ්ණත්වමාන අතර දුර ඇතුළතින් (l₁) හා පිටතින් (l₂) ද මැන ගන්න. දැන් තාප පරිවාරණය සඳහා පෙට්ටිය වසන්න.</p>" +
      "<p>හොඳ තාප ස්පර්ශයක් සඳහා රසදිය සහිත අදාළ සිදුරුවලට T₁ හා T₂ උෂ්ණත්වමාන ඇතුළු කරන්න. පරීක්ෂණය පුරා වාෂ්ප කුටීරය සම්පූර්ණයෙන් වාෂ්පයෙන් පිරී පවතින පරිදි වාෂ්ප ඇතුළු කිරීමට කුටීරයේ ඉහළ ප්‍රවේශය භාවිත කරන්න. පැමිණෙන ජල ධාරාව දණ්ඩ ඔස්සේ සන්නයනය වන තාපයට ප්‍රතිවිරුද්ධව සෘජුව හමු වන පරිදි නියත පීඩන උපකරණයේ ජල පිටවුම T₄ උෂ්ණත්වමාන කුටීරයට සම්බන්ධ කරන්න. උෂ්ණත්වමාන හතරේ පාඨාංක මිනිත්තු පහක කාල ප්‍රාන්තරවලින් සටහන් කරන්න. පාඨාංක හතරම නියත වී ස්ථායී අවස්ථාව පෙන්නුම් කරන විට θ₁, θ₂, θ₃, θ₄ සටහන් කරන්න. T₂ හා T₄ පාඨාංක අතර වෙනස ප්‍රමාණවත් නොවේ නම් ජල පීඩන හිසේ උස සකසා ප්‍රමාණවත් වෙනසක් ලබා ගන්න.</p>" +
      "<p>අවසානයේ, කලින් කිරා ගත් (m₀) බීකරයකට T₃ පිටවුමෙන් ජලය විරාම ඔරලෝසුවකින් මනින t කාලයක් තුළ එකතු කරන්න. ජලය 500 ml පමණ එකතු කර ජලය සමඟ බීකරයේ ස්කන්ධය (m₁) මැන ගන්න.</p>" +
      "<h4>ගණනය</h4><p>ජලයේ විශිෂ්ට තාප ධාරිතාව 4200 J kg⁻¹ K⁻¹ ලෙස ගෙන සිද්ධාන්තයේ පරිදි k ගණනය කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>ලෝහයේ (තඹ) තාප සන්නායකතාවේ සම්මත අගය දත්ත පොතකින් ලබා ගෙන ඔබේ පරීක්ෂණාත්මක අගය සමඟ සසඳා ප්‍රතිශත දෝෂය ගණනය කරන්න. පරීක්ෂණය වඩාත් නිවැරදිව සිදු කිරීමට ඔබේ යෝජනා ඉදිරිපත් කරන්න.</p>" +
      "<h4>සටහන</h4><p>වාෂ්ප කුටීරයට වාෂ්ප ඇතුළු කරන පැත්ත හා තඹ නළයට අඛණ්ඩ ජල ධාරාව ඇතුළු කරන පැත්ත මේ ආකාරයෙන් තෝරා ගන්නේ ඇයි දැයි සලකා බලන්න (මෙම තේරීම අනිවාර්ය ය).</p>";
  }
})();
