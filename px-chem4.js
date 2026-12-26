/* Lumen Practicals · Chemistry · Experiments 37–40 (NIE A/L Chemistry Practical Handbook)
   37: Solubility product of Ca(OH)₂, with the common-ion, temperature and pH effects.
   38: Distribution coefficient of ethanoic acid between butan-1-ol and water.
   39: Relative positions of common metals in the electrochemical series (displacement).
   40: Preparing a standard Ag(s), AgCl(s) | Cl⁻(aq) electrode.

   37 and 38 share one burette: the colour of phenolphthalein follows the pH from a charge balance,
   so the end point is where the chemistry puts it, not a fixed number. */
(function () {
  "use strict";
  const PX = window.PX;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const lerpHex = (a, b, k, T) => new T.Color(a).lerp(new T.Color(b), Math.max(0, Math.min(1, k)));
  const on = (pane, id, fn) => { const b = pane.querySelector(id); if (b) b.onclick = fn; };
  const Kw = 1e-14;
  /** pH of a solution from a charge balance: strong base cb, strong acid ca, weak acid cw (Ka). */
  function pHof(cb, ca, cw, Ka) {
    const f = h => h + cb - Kw / h - ca - (cw ? cw * Ka / (Ka + h) : 0);
    let lo = 0, hi = 14;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f(Math.pow(10, -m)) > 0) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  const pink = (pH, T) => { const k = Math.max(0, Math.min(1, (pH - 8.2) / 1.6)); return { c: lerpHex(0xf4f8ff, 0xd9338a, k, T), op: .4 + .45 * k, k }; };

  /* ---------- a burette on a stand over a conical flask on a white tile ---------- */
  function Titrator(B, x, z, titrant) {
    const T = B.T, st = B.st, kit = B.kit, scene = B.scene;
    const metal = new T.MeshStandardMaterial({ color: 0x9aa3ad, metalness: .85, roughness: .3 });
    const stand = new T.Group(); stand.position.set(x, 0, z); scene.add(stand);
    const sb = new T.Mesh(new T.BoxGeometry(14, .8, 11), new T.MeshStandardMaterial({ color: 0x2b3038, roughness: .5 })); sb.position.set(-2.2, .4, 0); stand.add(sb);
    const rod = new T.Mesh(new T.CylinderGeometry(.45, .45, 64, 14), metal); rod.position.set(-6.8, 32.8, 0); stand.add(rod);
    [21, 61].forEach(y => { const c = new T.Mesh(new T.BoxGeometry(6, .6, .6), metal); c.position.set(-3.8, y, 0); stand.add(c); });   // gripped below and above the scale, so no mark is hidden
    const tile = new T.Mesh(new T.BoxGeometry(9, .4, 9), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .4 })); tile.position.set(0, 1, 0); stand.add(tile);
    const BURH = 44, by0 = 16, TOP_Y = 7 + 36;
    const bur = new T.Group(); bur.position.set(0, by0, 0); stand.add(bur);
    const bGlass = new T.Mesh(new T.CylinderGeometry(.62, .62, BURH, 16, 1, true), B.glassMat(.35)); bGlass.position.y = BURH / 2 + 3; bGlass.renderOrder = 7; bur.add(bGlass);
    const bTip = new T.Mesh(new T.CylinderGeometry(.62, .1, 3, 14), B.glassMat(.4)); bTip.position.y = 1.5; bur.add(bTip);
    const tap = new T.Mesh(new T.BoxGeometry(1.8, .4, .4), new T.MeshStandardMaterial({ color: 0x1e40af, roughness: .4 })); tap.position.set(0, 2.6, .5); bur.add(tap);
    const scTex = kit.canvasTex(128, 1024, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = "rgba(10,15,30,.9)"; for (let i = 0; i <= 500; i++) { const y = 10 + i * (h - 20) / 500, l = i % 10 === 0 ? 50 : i % 5 === 0 ? 34 : 18; g.fillRect(0, y, l, i % 10 === 0 ? 3 : 2); if (i % 50 === 0) { g.font = "bold 30px sans-serif"; g.fillText(String(i / 10), 60, y + 10); } } });
    const sc = new T.Mesh(new T.CylinderGeometry(.63, .63, 36, 16, 1, true, -0.55, 1.1), new T.MeshBasicMaterial({ map: scTex, transparent: true, depthWrite: false })); sc.position.y = 25; sc.renderOrder = 8; bur.add(sc);
    const bLiq = new T.Mesh(new T.CylinderGeometry(.55, .55, 1, 14), B.liquidMat(0xd8ecff, .42)); bLiq.renderOrder = 3; bur.add(bLiq);
    const flask = new T.Group(); flask.position.set(0, 1.2, 0); stand.add(flask);
    const fprof = [[0, .05], [3.6, .05], [3.8, .4], [1.3, 7.2], [1.3, 9.6], [1.5, 9.8]].map(p => new T.Vector2(p[0], p[1]));
    const fGlass = new T.Mesh(new T.LatheGeometry(fprof, 40), B.glassMat(.22)); fGlass.renderOrder = 7; flask.add(fGlass);
    const fMat = B.liquidMat(0xf4f8ff, .4);
    const fLiq = new T.Mesh(new T.CylinderGeometry(2.55, 3.55, 2.6, 40), fMat); fLiq.position.y = 1.4; fLiq.renderOrder = 3; flask.add(fLiq);
    const drop = new T.Mesh(new T.SphereGeometry(.14, 10, 8), B.liquidMat(0xd8ecff, .9)); drop.visible = false; scene.add(drop);
    st.label(titrant, new T.Vector3(x, by0 + BURH + 5, z), "tag");
    const t = {
      flask, r0: 0, va: 0, flow: 0, vol0: 0, empty: true, pHAt: null, ind: false, curve: [],
      reading: () => Math.round((t.r0 + t.va) * 20) / 20,
      fill(r0) { t.r0 = r0; t.va = 0; t.flow = 0; t.visuals(); },
      setFlask(vol, pHAt) { t.vol0 = vol; t.pHAt = pHAt; t.empty = vol <= 0; t.ind = false; t.va = 0; t.visuals(); },
      colour() { if (t.colourFn && !t.empty) return t.colourFn(t.va); if (t.empty || !t.pHAt) return { c: new T.Color(0xf4f8ff), op: .4, k: 0 }; const p = t.pHAt(t.va); return t.ind ? pink(p, T) : { c: new T.Color(0xf4f8ff), op: .4, k: 0 }; },
      visuals() {
        const top = by0 + TOP_Y - by0 - (t.r0 + t.va) / 50 * 36, bot = 3;
        bLiq.scale.y = Math.max(.01, top - bot); bLiq.position.y = (top + bot) / 2;
        fLiq.visible = !t.empty; const col = t.colour(); fMat.color.copy(col.c); fMat.opacity = col.op;
        const v = t.vol0 + t.va; fLiq.scale.y = Math.max(.05, v / 50); fLiq.position.y = .1 + 1.3 * v / 50;
        tap.rotation.z = t.flow > 0 ? Math.PI / 2 : 0; st.invalidate();
      }
    };
    let dropT = 0;
    st.tick(dt => {
      if (t.flow > 0 && !t.empty) {
        t.va = Math.min(49 - t.r0, t.va + t.flow * dt / 1000);
        dropT += dt / 1000; drop.visible = true; const k = (dropT * 3) % 1; drop.position.set(x, by0 + .3 - k * 7, z);
        t.visuals(); if (t.onFlow) t.onFlow();
      } else drop.visible = false;
      return true;
    });
    t.bench = { x, z, by0 };
    return t;
  }
  const flowUI = (t, extra) => '<div class="px-chips">' + [[0, "කරාමය වසන්න"], [.25, "සෙමින්"], [1.2, "වේගයෙන්"]].map(f => '<button type="button" class="px-chip" data-f="' + f[0] + '" aria-pressed="' + (t.flow === f[0]) + '">' + f[1] + "</button>").join("") +
    '<button type="button" class="px-chip" id="pxDrop">බිංදුවක් (0.05)</button></div>' + (extra || "");

  PX.chemKit = { Titrator, flowUI, pHof, pink, lerpHex, on, rnd };   // shared with px-chem5.js

  /* ============================================================
     37 Solubility product of Ca(OH)2
     ============================================================ */
  PX.register({ id: "ksp37", guide: guide37, build: build37 });
  const KSP = { 25: 3.98e-5, 50: 1.73e-5, 90: 4.37e-6 };       // concentration-based Ksp (mol³ dm⁻⁹) at each temperature
  const STOCKS = [
    { id: "w25", name: "ආසුත ජලය (25 °C)", t: 25 }, { id: "w50", name: "ආසුත ජලය (~50 °C)", t: 50 }, { id: "w90", name: "ආසුත ජලය (~90 °C)", t: 90 },
    { id: "ca50", name: "0.050 M CaCl₂", ca: .05 }, { id: "ca25", name: "0.025 M CaCl₂", ca: .025 },
    { id: "oh50", name: "0.050 M NaOH", oh: .05 }, { id: "oh25", name: "0.025 M NaOH", oh: .025 }, { id: "h10", name: "0.010 M HNO₃", h: .01 }
  ];
  /** [OH⁻] of a saturated solution of Ca(OH)2 in each stock (solving the cubic by bisection). */
  function ohOf(s) {
    const K = KSP[s.t || 25];
    const g = x => { // x = mol dm⁻³ of Ca(OH)2 dissolved
      const ca = x + (s.ca || 0), oh = 2 * x + (s.oh || 0) - (s.h || 0);
      return oh <= 0 ? -K : ca * oh * oh - K;
    };
    let lo = 0, hi = .1;
    for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (g(m) > 0) hi = m; else lo = m; }
    const x = (lo + hi) / 2; return 2 * x + (s.oh || 0) - (s.h || 0);
  }
  function build37(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui;
    const cHCl = .100;
    const tt = Titrator(B, 6, 0, "0.100 M HCl");
    const stock = B.beaker(-14, 2, 4, 9, "සංතෘප්ත Ca(OH)₂");
    stock.set(90); stock.color(0xf1f5f9, .5);
    const solid = new T.Mesh(new T.CylinderGeometry(3.6, 3.8, .9, 32), new T.MeshStandardMaterial({ color: 0xf8fafc, roughness: .95 })); solid.position.set(-14, .5, 2); B.scene.add(solid);
    const pip = new T.Group(); pip.position.set(-14, 22, 2); B.scene.add(pip);
    const pGl = new T.Mesh(new T.CylinderGeometry(.18, .18, 16, 10), B.glassMat(.5)); pGl.position.y = 0; pip.add(pGl);
    const pBulb = new T.Mesh(new T.SphereGeometry(.8, 14, 10), B.glassMat(.5)); pBulb.scale.y = 1.8; pBulb.position.y = 1; pip.add(pBulb);
    const pLiq = new T.Mesh(new T.SphereGeometry(.7, 14, 10), B.liquidMat(0xeef2f7, .6)); pLiq.scale.y = 1.7; pLiq.position.y = 1; pLiq.visible = false; pip.add(pLiq);
    const o = st.orbit, VIEWS = {
      bench: st.camera.aspect < .9 ? { theta: -.35, phi: 1.18, dist: 82, target: new T.Vector3(0, 20, 0) } : { theta: -.3, phi: 1.15, dist: 70, target: new T.Vector3(0, 20, 0) },
      flask: { theta: -.2, phi: 1.3, dist: 26, target: new T.Vector3(6, 6, 0) }
    };
    o.minDist = 12; o.maxDist = 200; o.panLimit = 40; Object.assign(o, VIEWS.bench); o.target.copy(VIEWS.bench.target); o.apply();
    st.panCenter = new T.Vector3(0, 20, 0);
    ctx.views([["bench", "සියල්ල"], ["flask", "ප්ලාස්කුව"]], "bench", k => st.fly(VIEWS[k]));
    let sel = 0, step = 1, busy = false, justAdded = 0;
    const S = () => STOCKS[sel];
    const ohTrue = {}; STOCKS.forEach(s => ohTrue[s.id] = ohOf(s) * (1 + rnd(-.008, .008)));
    function newSample() { tt.fill(Math.round(rnd(.1, 1) * 20) / 20); tt.setFlask(0, null); step = 1; }
    const pHAt = id => va => { const V = (25 + va + .2) / 1000, nOH = ohTrue[id] * .025, nH = cHCl * va / 1000; return pHof(nOH / V, nH / V, 0, 0); };
    const readout = () => '<div><small>බියුරෙට්ටු පාඨාංකය</small><b>' + tt.reading().toFixed(2) + ' cm³</b></div><div><small>ආරම්භක පාඨාංකය</small><b>' + tt.r0.toFixed(2) + " cm³</b></div>";
    tt.onFlow = () => { const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); };
    function results() {
      const rows = ctx.results.all();
      const by = {}; rows.forEach(r => (by[r.s] = by[r.s] || []).push(r));
      const body = STOCKS.filter(s => by[s.id]).map(s => {
        const list = by[s.id], avg = list.reduce((a, r) => a + r.v, 0) / list.length;
        const oh = cHCl * avg / 25, ca = s.ca ? oh / 2 + s.ca : s.oh ? (oh - s.oh) / 2 : s.h ? (oh + s.h) / 2 : oh / 2;
        const ksp = ca * oh * oh;
        return "<tr" + (list.some(r => r.ts === justAdded) ? ' class="new"' : "") + "><td>" + s.name + "</td><td>" + list.map(r => r.v.toFixed(2)).join(", ") + "</td><td>" + avg.toFixed(2) + "</td><td>" + oh.toFixed(4) + "</td><td>" + ca.toFixed(4) + "</td><td>" + (ksp * 1e5).toFixed(2) + "</td></tr>";
      }).join("");
      return '<div class="px-tbl"><h4>අනුමාපන ප්‍රතිඵල' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" +
        (rows.length ? '<div class="px-tw"><table><thead><tr><th>ද්‍රාවණය</th><th>පාඨාංක / cm³</th><th>සාමාන්‍යය</th><th>[OH⁻]</th><th>[Ca²⁺]</th><th>K<sub>sp</sub> / 10⁻⁵</th></tr></thead><tbody>' + body + "</tbody></table></div>" +
          '<p class="px-tip">[OH⁻] = 0.100 × V / 25.00. ජලයේ [Ca²⁺] = [OH⁻]/2; CaCl₂ තුළ [Ca²⁺] = [OH⁻]/2 + c; NaOH තුළ [Ca²⁺] = ([OH⁻] − c)/2; HNO₃ තුළ [Ca²⁺] = ([OH⁻] + c)/2. K<sub>sp</sub> = [Ca²⁺][OH⁻]².</p>'
          : '<div class="px-empty">සෑම ද්‍රාවණයක් සඳහාම අවම වශයෙන් අනුමාපන දෙකක් කරන්න.</div>') + "</div>";
    }
    function render() {
      let h = "";
      const chips = '<div class="px-chips">' + STOCKS.map((s, i) => '<button type="button" class="px-chip" data-s="' + i + '" aria-pressed="' + (i === sel) + '"' + (step > 1 ? " disabled" : "") + ">" + s.name + "</button>").join("") + "</div>";
      if (step === 1) h = ui.step(1, 3, "සංතෘප්ත ද්‍රාවණයක් තෝරා පිපෙට්ටු කිරීම", "එක් එක් ද්‍රවයේ 100 cm³ ක Ca(OH)₂ 1 g පමණ දිය කර සාදන ලද සංතෘප්ත ද්‍රාවණ (පතුලේ ඝන Ca(OH)₂ ඉතිරි වී ඇත) සූදානම්ය. ද්‍රාවණයක් තෝරා එයින් 25.00 cm³ ක් අනුමාපන ප්ලාස්කුවට පිපෙට්ටු කර ෆීනොප්තලීන් බිංදු කිහිපයක් එක් කරන්න.",
        chips + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxPip"' + (busy ? " disabled" : "") + ">25.00 cm³ පිපෙට්ටු කර දර්ශකය එක් කරන්න</button></div>");
      else if (step === 2) h = ui.step(2, 3, "0.100 M HCl සමඟ අනුමාපනය", S().name + " — රෝස පැහැය අතුරුදහන් වන තෙක් HCl එක් කරන්න. අන්ත ලක්ෂ්‍යය ආසන්නයේ බිංදුවෙන් බිංදුව එක් කර, ද්‍රාවණය අවර්ණ වූ විගස නවත්වන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" + flowUI(tt) + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxEnd">අන්ත ලක්ෂ්‍යය සටහන් කරන්න</button></div>');
      else h = ui.step(3, 3, "ඊළඟ අනුමාපනය", "එම ද්‍රාවණයෙන් තවත් කොටසක් අනුමාපනය කරන්න (සමගාමී පාඨාංක දෙකක් ලැබෙන තුරු), නැතහොත් වෙනත් ද්‍රාවණයක් තෝරන්න. ප්‍රතිඵල සසඳා පොදු අයන, උෂ්ණත්වය හා pH හි බලපෑම විමසා බලන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxNew">නව අනුමාපනයක්</button></div>');
      ctx.pane.innerHTML = h + results(); justAdded = 0; wire();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      pane.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { sel = +b.dataset.s; stock.label.text("සංතෘප්ත Ca(OH)₂ · " + S().name); render(); });
      on(pane, "#pxPip", async () => {
        busy = true; render();
        const home = pip.position.clone();
        await st.tween(700, k => { pip.position.lerpVectors(home, new T.Vector3(-14, 11, 2), k); });
        pLiq.visible = true; stock.set(90 - 25);
        await st.tween(1000, k => { pip.position.lerpVectors(new T.Vector3(-14, 11, 2), new T.Vector3(6, 19, 0), k); pip.position.y += Math.sin(k * Math.PI) * 8; });
        await st.tween(800, k => { tt.setFlask(25 * k, null); tt.empty = false; tt.visuals(); });
        pLiq.visible = false;
        await st.tween(700, k => { pip.position.lerpVectors(new T.Vector3(6, 19, 0), home, k); pip.position.y += Math.sin(k * Math.PI) * 6; });
        stock.set(90);
        tt.setFlask(25.2, pHAt(S().id)); tt.ind = true; tt.visuals();
        busy = false; step = 2; st.fly(VIEWS.flask); render();
      });
      pane.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { tt.flow = +b.dataset.f; tt.visuals(); pane.querySelectorAll("[data-f]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
      on(pane, "#pxDrop", () => { tt.flow = 0; tt.va = Math.min(49, tt.va + .05); tt.visuals(); tt.onFlow(); pane.querySelectorAll("[data-f]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.f === "0"))); });
      on(pane, "#pxEnd", () => {
        tt.flow = 0; tt.visuals();
        const col = tt.colour();
        if (col.k > .12) { ctx.hint("ද්‍රාවණය තවම රෝස පැහැයෙන් යුක්තයි. අවර්ණ වන තෙක් HCl එක් කරන්න.", 2800); return; }
        const v = Math.round(tt.va * 20) / 20, vTrue = ohTrue[S().id] * 25 / cHCl;
        if (v - vTrue > .25) ctx.hint("අන්ත ලක්ෂ්‍යය ඉක්මවා ගොස් ඇත (" + (v - vTrue).toFixed(2) + " cm³ අමතරව). අන්ත ලක්ෂ්‍යය ආසන්නයේ බිංදුවෙන් බිංදුව එක් කරන්න.", 3600);
        const ts = Date.now(); ctx.results.add({ s: S().id, v, ts }); justAdded = ts; step = 3; render();
      });
      on(pane, "#pxNew", () => { newSample(); st.fly(VIEWS.bench); render(); });
    }
    newSample(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     38 Distribution coefficient of ethanoic acid (butan-1-ol / water)
     ============================================================ */
  PX.register({ id: "kd38", guide: guide38, build: build38 });
  const MIXES = [{ a: 10, w: 25 }, { a: 15, w: 20 }, { a: 20, w: 15 }, { a: 25, w: 10 }];
  function build38(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui;
    const KD = 1.08 + rnd(0, .06), cNaOH = .5 + rnd(-.01, .01), Ka = 1.8e-5;
    const tt = Titrator(B, 10, 0, "0.50 M NaOH");
    // the separating funnel on a ring stand
    const fun = new T.Group(); fun.position.set(-12, 14, 0); B.scene.add(fun);
    const fProf = [[.15, 0], [.18, 2.2], [3.4, 9], [3.6, 12.5], [2.4, 14.6], [.9, 15.4], [.9, 16.5]].map(p => new T.Vector2(p[0], p[1]));
    const fGl = new T.Mesh(new T.LatheGeometry(fProf, 40), B.glassMat(.3)); fGl.renderOrder = 7; fun.add(fGl);
    const fTap = new T.Mesh(new T.BoxGeometry(1.8, .4, .4), new T.MeshStandardMaterial({ color: 0x1e40af })); fTap.position.y = 1.2; fun.add(fTap);
    const stop = new T.Mesh(new T.CylinderGeometry(.85, .7, 1.2, 14), new T.MeshStandardMaterial({ color: 0x334155 })); stop.position.y = 17; fun.add(stop);
    const aqMat = B.liquidMat(0xa9d8ff, .55), orgMat = B.liquidMat(0xf2cf6b, .55), mixMat = B.liquidMat(0xd8e6c8, .6);
    const aq = new T.Mesh(new T.CylinderGeometry(3.2, 1.2, 4, 32), aqMat); aq.renderOrder = 3; fun.add(aq);
    const org = new T.Mesh(new T.CylinderGeometry(3.45, 3.25, 2.4, 32), orgMat); org.renderOrder = 3; fun.add(org);
    const metal = new T.MeshStandardMaterial({ color: 0x9aa3ad, metalness: .85, roughness: .3 });
    const rs = new T.Group(); B.scene.add(rs);
    const rsb = new T.Mesh(new T.BoxGeometry(12, .8, 10), new T.MeshStandardMaterial({ color: 0x2b3038 })); rsb.position.set(-14, .4, -3); rs.add(rsb);
    const rsr = new T.Mesh(new T.CylinderGeometry(.45, .45, 40, 12), metal); rsr.position.set(-18, 20, -4); rs.add(rsr);
    const ring = new T.Mesh(new T.TorusGeometry(3.6, .25, 8, 28), metal); ring.rotation.x = Math.PI / 2; ring.position.set(-12, 24.5, 0); rs.add(ring);
    const lOrg = st.label("බියුටන්-1-ඕල් (ඉහළ)", new T.Vector3(-21, 26, 0), "tag"), lAq = st.label("ජලය (පහළ)", new T.Vector3(-21, 18, 0), "tag");
    lOrg.visible(false); lAq.visible(false);
    const o = st.orbit, VIEWS = {
      bench: st.camera.aspect < .9 ? { theta: -.25, phi: 1.18, dist: 84, target: new T.Vector3(0, 20, 0) } : { theta: -.2, phi: 1.15, dist: 70, target: new T.Vector3(0, 20, 0) },
      funnel: { theta: -.1, phi: 1.35, dist: 34, target: new T.Vector3(-12, 22, 0) },
      flask: { theta: -.2, phi: 1.3, dist: 26, target: new T.Vector3(10, 6, 0) }
    };
    o.minDist = 12; o.maxDist = 200; o.panLimit = 40; Object.assign(o, VIEWS.bench); o.target.copy(VIEWS.bench.target); o.apply();
    st.panCenter = new T.Vector3(0, 20, 0);
    ctx.views([["bench", "සියල්ල"], ["funnel", "වෙන් කිරීමේ පුනීලය"], ["flask", "ප්ලාස්කුව"]], "bench", k => st.fly(VIEWS[k]));
    let mix = 0, step = 1, layer = null, busy = false, justAdded = 0;
    const conc = m => { const n = 2 * m.a / 1000, Vaq = (m.a + m.w) / 1000, Vo = .020, caq = n / (Vaq + KD * Vo); return { aq: caq, org: KD * caq }; };
    const C = MIXES.map(m => { const c = conc(m); return { aq: c.aq * (1 + rnd(-.006, .006)), org: c.org * (1 + rnd(-.006, .006)) }; });
    function layers(settled) {
      const m = MIXES[mix], Vaq = m.a + m.w, Vo = 20;
      const hAq = 2 + Vaq / 9, hOrg = Vo / 9.5;
      aq.scale.y = hAq / 4; aq.position.y = 2.2 + hAq / 2; org.scale.y = hOrg / 2.4; org.position.y = 2.2 + hAq + hOrg / 2;
      aq.material = settled ? aqMat : mixMat; org.material = settled ? orgMat : mixMat;
      lOrg.visible(settled); lAq.visible(settled); st.invalidate();
    }
    const readout = () => '<div><small>බියුරෙට්ටු පාඨාංකය</small><b>' + tt.reading().toFixed(2) + ' cm³</b></div><div><small>ආරම්භක පාඨාංකය</small><b>' + tt.r0.toFixed(2) + " cm³</b></div>";
    tt.onFlow = () => { const r = ctx.pane.querySelector("#pxRd"); if (r) r.innerHTML = readout(); };
    const pHAt = c => va => { const V = (10 + 25 + va) / 1000, n = c * .010, nb = cNaOH * va / 1000; return pHof(nb / V, 0, n / V, Ka); };
    function results() {
      const rows = ctx.results.all();
      const body = MIXES.map((m, i) => {
        const o1 = rows.filter(r => r.m === i && r.l === "org").pop(), a1 = rows.filter(r => r.m === i && r.l === "aq").pop();
        const co = o1 ? cNaOH * o1.v / 10 : null, ca = a1 ? cNaOH * a1.v / 10 : null;
        return "<tr" + ((o1 && o1.ts === justAdded) || (a1 && a1.ts === justAdded) ? ' class="new"' : "") + "><td>" + (i + 1) + "</td><td>" + (o1 ? o1.v.toFixed(2) : "") + "</td><td>" + (a1 ? a1.v.toFixed(2) : "") + "</td><td>" + (co ? co.toFixed(3) : "") + "</td><td>" + (ca ? ca.toFixed(3) : "") + "</td><td>" + (co && ca ? (co / ca).toFixed(2) : "") + "</td></tr>";
      }).join("");
      const ratios = MIXES.map((m, i) => { const o1 = rows.filter(r => r.m === i && r.l === "org").pop(), a1 = rows.filter(r => r.m === i && r.l === "aq").pop(); return o1 && a1 ? o1.v / a1.v : null; }).filter(x => x);
      return '<div class="px-tbl"><h4>ප්‍රතිඵල' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + '</h4><div class="px-tw"><table><thead><tr><th>මිශ්‍රණය</th><th>NaOH (කාබනික) / cm³</th><th>NaOH (ජලීය) / cm³</th><th>[CH₃COOH]<sub>butanol</sub></th><th>[CH₃COOH]<sub>water</sub></th><th>අනුපාතය</th></tr></thead><tbody>' + body + "</tbody></table></div>" +
        (ratios.length ? '<p class="px-tip">[CH₃COOH] = 0.50 × V(NaOH) / 10.0. අනුපාත නියතයක් ආසන්නයේ පවතින නිසා එය ව්‍යාප්ති සංගුණකයයි: <b class="px-good">K<sub>D</sub> ≈ ' + (ratios.reduce((a, b) => a + b, 0) / ratios.length).toFixed(2) + "</b></p>" : '<div class="px-empty">සෑම මිශ්‍රණයකම ස්ථර දෙකම අනුමාපනය කරන්න.</div>') + "</div>";
    }
    function render() {
      let h = "";
      const chips = '<div class="px-chips">' + MIXES.map((m, i) => '<button type="button" class="px-chip" data-m="' + i + '" aria-pressed="' + (i === mix) + '"' + (step > 1 ? " disabled" : "") + ">" + (i + 1) + " · අම්ලය " + m.a + " / ජලය " + m.w + "</button>").join("") + "</div>";
      if (step === 1) h = ui.step(1, 4, "මිශ්‍රණය සකසා සෙලවීම", "වෙන් කිරීමේ පුනීලයට බියුටන්-1-ඕල් 20 cm³, 2 mol dm⁻³ එතනොයික් අම්ලය හා ජලය (වගුවට අනුව) දමා, මිනිත්තු 5 ක් පමණ හොඳින් සොලවා ස්ථර වෙන් වීමට ඉඩ හරින්න. ඉහළ ස්ථරය බියුටන්-1-ඕල් ද පහළ ස්ථරය ජලය ද වේ.",
        chips + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxShake"' + (busy ? " disabled" : "") + ">මිශ්‍රණය සාදා සොලවන්න</button></div>");
      else if (step === 2) h = ui.step(2, 4, "ස්ථරයකින් 10.0 cm³ ගැනීම", "පිපෙට්ටු පිරවුමක් භාවිතයෙන් ස්ථරයකින් 10.0 cm³ අනුමාපන ප්ලාස්කුවකට ගෙන, ජලය 25 cm³ පමණ හා ෆීනොප්තලීන් බිංදු 3 ක් එක් කරන්න. පහළ ස්ථරය ගන්නා විට පිපෙට්ටුව ඉහළ ස්ථරය හරහා ප්‍රවේශමෙන් යවන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxOrg"' + (busy ? " disabled" : "") + '>ඉහළ (බියුටනෝල්) ස්ථරය</button><button type="button" class="px-btn pri wide" id="pxAq"' + (busy ? " disabled" : "") + ">පහළ (ජලීය) ස්ථරය</button></div>");
      else if (step === 3) h = ui.step(3, 4, "0.50 M NaOH සමඟ අනුමාපනය", (layer === "org" ? "බියුටනෝල්" : "ජලීය") + " ස්ථරයේ සාම්පලය — ලා රෝස පැහැයක් ස්ථිරව පවතින තෙක් NaOH එක් කරන්න.",
        '<div class="px-readout" id="pxRd">' + readout() + "</div>" + flowUI(tt) + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxEnd">අන්ත ලක්ෂ්‍යය සටහන් කරන්න</button></div>');
      else h = ui.step(4, 4, "ඊළඟ කොටස", "අනෙක් ස්ථරයද අනුමාපනය කර, ඉන් පසු අනෙක් මිශ්‍රණ සඳහාද එසේ කරන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxNext">ඊළඟ සාම්පලය</button><button type="button" class="px-btn wide" id="pxMix">වෙනත් මිශ්‍රණයක්</button></div>');
      ctx.pane.innerHTML = h + results(); justAdded = 0; wire();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      pane.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { mix = +b.dataset.m; layers(false); render(); });
      on(pane, "#pxShake", async () => {
        busy = true; render(); layers(false); st.fly(VIEWS.funnel);
        await st.tween(1800, k => { fun.rotation.z = Math.sin(k * Math.PI * 10) * .35 * (1 - k); fun.position.x = -12 + Math.sin(k * Math.PI * 10) * .6 * (1 - k); }, k => k);
        fun.rotation.z = 0; fun.position.x = -12;
        await st.tween(1200, k => { orgMat.opacity = .55 * k; aqMat.opacity = .55 * k; if (k > .5) layers(true); });
        layers(true); busy = false; step = 2; render();
      });
      const sample = async which => {
        busy = true; render(); layer = which;
        tt.fill(Math.round(rnd(.1, 1) * 20) / 20); tt.setFlask(0, null);
        await st.tween(900, k => { tt.setFlask(35 * k, null); tt.empty = false; tt.visuals(); });
        tt.setFlask(35, pHAt(which === "org" ? C[mix].org : C[mix].aq)); tt.ind = true; tt.visuals();
        busy = false; step = 3; st.fly(VIEWS.flask); render();
      };
      on(pane, "#pxOrg", () => sample("org"));
      on(pane, "#pxAq", () => sample("aq"));
      pane.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { tt.flow = +b.dataset.f; tt.visuals(); pane.querySelectorAll("[data-f]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
      on(pane, "#pxDrop", () => { tt.flow = 0; tt.va = Math.min(49, tt.va + .05); tt.visuals(); tt.onFlow(); pane.querySelectorAll("[data-f]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.f === "0"))); });
      on(pane, "#pxEnd", () => {
        tt.flow = 0; tt.visuals();
        if (tt.colour().k < .1) { ctx.hint("තවම රෝස පැහැයක් නැත. ලා රෝස පැහැයක් ස්ථිරව පවතින තෙක් NaOH එක් කරන්න.", 2800); return; }
        const v = Math.round(tt.va * 20) / 20, vTrue = (layer === "org" ? C[mix].org : C[mix].aq) * 10 / cNaOH;
        if (v - vTrue > .25) ctx.hint("අන්ත ලක්ෂ්‍යය ඉක්මවා ගොස් ඇත (" + (v - vTrue).toFixed(2) + " cm³ අමතරව). අන්ත ලක්ෂ්‍යය ආසන්නයේ බිංදුවෙන් බිංදුව එක් කරන්න.", 3600);
        const ts = Date.now(); ctx.results.add({ m: mix, l: layer, v, ts }); justAdded = ts; step = 4; render();
      });
      on(pane, "#pxNext", () => { step = 2; st.fly(VIEWS.funnel); render(); });
      on(pane, "#pxMix", () => { step = 1; layers(false); st.fly(VIEWS.bench); render(); });
    }
    layers(false); tt.fill(.5); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     39 Relative positions of metals in the electrochemical series
     ============================================================ */
  PX.register({ id: "metal39", guide: guide39, build: build39 });
  const METALS = [
    { s: "Cu", name: "තඹ (Cu)", rank: 5, col: 0xc0703f }, { s: "Pb", name: "ඊයම් (Pb)", rank: 4, col: 0x7d8590 },
    { s: "Mg", name: "මැග්නීසියම් (Mg)", rank: 1, col: 0xd9dde2 }, { s: "Fe", name: "යකඩ (Fe)", rank: 3, col: 0x6b6f75 }, { s: "Zn", name: "සින්ක් (Zn)", rank: 2, col: 0xb3bcc6 }
  ];
  const IONS = [
    { s: "Zn²⁺", salt: "ZnSO₄", m: "Zn", rank: 2, col: 0xe3edf7, dep: 0x8a929c }, { s: "Fe²⁺", salt: "FeSO₄", m: "Fe", rank: 3, col: 0xd8ecc8, dep: 0x2f3236 },
    { s: "Cu²⁺", salt: "CuSO₄", m: "Cu", rank: 5, col: 0x2f86e8, dep: 0x9c4a24 }, { s: "Pb²⁺", salt: "Pb(NO₃)₂", m: "Pb", rank: 4, col: 0xe3edf7, dep: 0x4a4f57 },
    { s: "Mg²⁺", salt: "MgSO₄", m: "Mg", rank: 1, col: 0xe3edf7, dep: null }, { s: "Na⁺", salt: "Na₂SO₄", m: "Na", rank: 0, col: 0xe3edf7, dep: null }
  ];
  function build39(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui;
    const rack = new T.Group(); B.scene.add(rack);
    const rm = new T.MeshStandardMaterial({ color: 0xa87b4f, roughness: .7 });
    const rb = new T.Mesh(new T.BoxGeometry(34, .6, 5), rm); rb.position.set(0, .3, 2); rack.add(rb);
    const rt = new T.Mesh(new T.BoxGeometry(34, .5, 5), rm); rt.position.set(0, 7.4, 2); rack.add(rt);
    [-1, 1].forEach(s => { const p = new T.Mesh(new T.BoxGeometry(.5, 7.2, 4.6), rm); p.position.set(s * 16.7, 3.8, 2); rack.add(p); });
    const tubes = IONS.map((ion, i) => {
      const g = new T.Group(); g.position.set(-13.5 + i * 5.4, 1.2, 2); B.scene.add(g);
      const prof = []; for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI / 2; prof.push(new T.Vector2(Math.sin(a) * 1.05, 1.05 - Math.cos(a) * 1.05)); }
      prof.push(new T.Vector2(1.05, 14), new T.Vector2(1.18, 14.1));
      const gl = new T.Mesh(new T.LatheGeometry(prof, 28), B.glassMat(.25)); gl.renderOrder = 7; g.add(gl);
      const mat = B.liquidMat(ion.col, .2);                         // clear enough to see the metal strip inside
      const liq = new T.Mesh(new T.CylinderGeometry(.98, .98, 7, 24), mat); liq.position.y = 4.6; liq.renderOrder = 3; liq.visible = false; g.add(liq);
      const metal = new T.Mesh(new T.BoxGeometry(1.2, 4.6, .3), new T.MeshStandardMaterial({ color: 0xcccccc, metalness: .85, roughness: .35 })); metal.position.set(0, 3.1, 0); metal.rotation.z = .12; metal.visible = false; g.add(metal);
      const coat = new T.Mesh(new T.BoxGeometry(1.42, 4.7, .5), new T.MeshStandardMaterial({ color: 0x777777, roughness: 1, transparent: true, opacity: 0 })); coat.position.copy(metal.position); coat.rotation.z = .12; g.add(coat);   // the deposited metal, a rough crust
      const bub = new T.Group(); g.add(bub);
      for (let b = 0; b < 6; b++) { const s = new T.Mesh(new T.SphereGeometry(.09, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8 })); s.userData.ph = Math.random(); bub.add(s); }
      bub.visible = false;
      st.label(ion.s, new T.Vector3(g.position.x, 17.6, 2), "tag");
      return { g, liq, mat, metal, coat, bub, ion };
    });
    const o = st.orbit, VIEWS = { rack: { theta: 0, phi: 1.38, dist: st.camera.aspect < .9 ? 42 : 34, target: new T.Vector3(0, 7, 2) } };
    o.minDist = 12; o.maxDist = 160; o.panLimit = 30; Object.assign(o, VIEWS.rack); o.target.copy(VIEWS.rack.target); o.apply();
    st.panCenter = new T.Vector3(0, 8, 2);
    st.tick(dt => { tubes.forEach(t => { if (t.bub.visible) t.bub.children.forEach((s, i) => { s.userData.ph = (s.userData.ph + dt / 1000 * .45) % 1; s.position.set(Math.sin(i * 2.3) * .35, 1.2 + s.userData.ph * 5.5, Math.cos(i * 1.7) * .35); }); }); return tubes.some(t => t.bub.visible); });
    const obs = PX.store.get("px-metal39", {});                       // obs[metal][ion] = "r" | "n"
    let mi = 0, done = false, busy = false, order = [];
    const reacts = (m, ion) => ion.rank > 0 && ion.rank > m.rank && ion.m !== m.s;
    function setRow(observed) {
      const m = METALS[mi];
      tubes.forEach(t => {
        t.metal.visible = t.liq.visible = true; t.metal.material.color.set(m.col);
        const r = observed && reacts(m, t.ion);
        t.coat.material.opacity = r ? .92 : 0; if (r) t.coat.material.color.set(t.ion.dep);
        t.mat.color.set(r && t.ion.s === "Cu²⁺" ? (m.s === "Fe" ? 0xb5d8a8 : 0xc8e2f5) : r && t.ion.s === "Fe²⁺" ? 0xe3edf7 : t.ion.col);
        t.bub.visible = observed && m.s === "Mg";                    // magnesium slowly gives off hydrogen in all of the solutions
      });
      st.invalidate();
    }
    function render() {
      const m = METALS[mi], row = obs[m.s] || {};
      const chips = '<div class="px-chips">' + METALS.map((x, i) => '<button type="button" class="px-chip" data-mi="' + i + '" aria-pressed="' + (i === mi) + '">' + x.name + (obs[x.s] && Object.keys(obs[x.s]).length === 6 ? '<span class="ok">✓</span>' : "") + "</button>").join("") + "</div>";
      const allDone = METALS.every(x => obs[x.s] && Object.keys(obs[x.s]).length === 6);
      let h;
      {
        h = ui.step(1, 2, "ලෝහය හා ලෝහ අයන ද්‍රාවණ", "ලෝහයක් තෝරන්න. පිරිසිදු පරීක්ෂා නළ හයකට එම ලෝහයේ කුඩා කැබලි දමා, එක් එක් නළයට ලෝහ අයන ද්‍රාවණ 5 cm³ බැගින් එක් කර මිනිත්තු 5 – 10 ක් නිරීක්ෂණය කරන්න. එක් එක් නළයේ ප්‍රතික්‍රියාවක් සිදු වූයේදැයි සටහන් කරන්න.",
          chips + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxAdd"' + (busy ? " disabled" : "") + ">" + m.s + " කැබලි හා ද්‍රාවණ එක් කර නිරීක්ෂණය කරන්න</button></div>" +
          (done ? '<div class="px-tw"><table class="px-obs"><thead><tr>' + IONS.map(i => "<th>" + i.salt + "</th>").join("") + "</tr></thead><tbody><tr>" + IONS.map((ion, k) => {
            const v = row[ion.s], right = v && ((v === "r") === reacts(m, ion));
            return '<td><button type="button" class="px-chip" data-o="' + k + ':r" aria-pressed="' + (v === "r") + '">ප්‍රතික්‍රියා</button><button type="button" class="px-chip" data-o="' + k + ':n" aria-pressed="' + (v === "n") + '">NR</button>' + (v ? (right ? '<span class="ok">✓</span>' : '<span class="bad">✗</span>') : "") + "</td>";
          }).join("") + "</tr></tbody></table></div>" + '<p class="px-tip">ලෝහය මත වෙනත් ලෝහයක් තැන්පත් වීම (වර්ණය වෙනස් වීම) හෝ ද්‍රාවණයේ වර්ණය වෙනස් වීම ප්‍රතික්‍රියාවකට සාක්ෂියකි.' + (m.s === "Mg" ? " Mg ජලය සමඟ සෙමින් ප්‍රතික්‍රියා කර H₂ බුබුළු ලබා දෙන නිසා බුබුළු පමණක් විස්ථාපනයක් නොවේ." : "") + "</p>" : "") +
          (allDone ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRank">ලෝහ ශ්‍රේණිගත කරන්න</button></div>' : ""));
      }
      ctx.pane.innerHTML = h + table(); wire();
    }
    function table() {
      return '<div class="px-tbl"><h4>ප්‍රතිඵල</h4><div class="px-tw"><table><thead><tr><th></th>' + IONS.map(i => "<th>" + i.salt + "</th>").join("") + "</tr></thead><tbody>" +
        METALS.map(x => "<tr><td>" + x.s + "</td>" + IONS.map(i => { const v = (obs[x.s] || {})[i.s]; return "<td>" + (v === "r" ? "✓ ප්‍රතික්‍රියා" : v === "n" ? "NR" : "") + "</td>"; }).join("") + "</tr>").join("") + "</tbody></table></div></div>";
    }
    function wire() {
      const pane = ctx.pane;
      pane.querySelectorAll("[data-mi]").forEach(b => b.onclick = () => { mi = +b.dataset.mi; done = !!(obs[METALS[mi].s] && Object.keys(obs[METALS[mi].s]).length); setRow(done); render(); });
      on(pane, "#pxAdd", async () => {
        busy = true; render(); setRow(false);
        await st.tween(1400, k => tubes.forEach((t, i) => { t.liq.scale.y = Math.max(.02, Math.min(1, k * 1.5 - i * .08)); t.liq.position.y = 1.1 + 3.5 * t.liq.scale.y; }));
        ctx.hint("මිනිත්තු 5 – 10 ක් නිරීක්ෂණය කරමින්…", 1600);
        const m = METALS[mi];
        await st.tween(1800, k => tubes.forEach(t => { if (reacts(m, t.ion)) { t.coat.material.opacity = .92 * k; t.coat.material.color.set(t.ion.dep); } }));
        setRow(true); done = true; busy = false; render();
      });
      pane.querySelectorAll("[data-o]").forEach(b => b.onclick = () => { const [k, v] = b.dataset.o.split(":"); const m = METALS[mi].s; (obs[m] = obs[m] || {})[IONS[+k].s] = v; PX.store.set("px-metal39", obs); render(); });
      on(pane, "#pxRank", () => { order = []; renderRankView(); });
    }
    function renderRankView() {
      const counts = METALS.map(x => ({ x, n: IONS.filter(i => obs[x.s][i.s] === "r").length }));
      const right = order.length === 5 && order.every((s, i) => METALS.find(x => x.s === s).rank === i + 1);
      const h = ui.step(2, 2, "සක්‍රියතාව අනුව ශ්‍රේණිගත කිරීම", "වැඩිම ලෝහ අයන ද්‍රාවණ සමඟ ප්‍රතික්‍රියා කරන ලෝහය වඩාත්ම සක්‍රිය වේ. වඩාත්ම සක්‍රිය ලෝහයේ සිට අඩුම සක්‍රිය ලෝහය දක්වා පිළිවෙළට ලෝහ මත තට්ටු කරන්න.",
        '<p class="px-tip">ඔබේ නිරීක්ෂණ අනුව ප්‍රතික්‍රියා ගණන: ' + counts.map(c => c.x.s + " " + c.n).join(" · ") + "</p>" +
        '<div class="px-chips">' + METALS.map(x => '<button type="button" class="px-chip" data-r="' + x.s + '"' + (order.includes(x.s) ? " disabled" : "") + ">" + x.name + "</button>").join("") + '<button type="button" class="px-chip" id="pxReset">නැවත</button></div>' +
        '<div class="eq">' + (order.length ? order.join(" &gt; ") : "…") + "</div>" +
        (order.length === 5 ? (right ? '<p class="px-tip px-good">✓ නිවැරදියි: Mg &gt; Zn &gt; Fe &gt; Pb &gt; Cu. වඩා සක්‍රිය ලෝහයක් අඩු සක්‍රිය ලෝහයක අයන ඔක්සිහරණය කර එම ලෝහය විස්ථාපනය කරයි, උදා. Mg(s) + Cu²⁺(aq) → Mg²⁺(aq) + Cu(s).</p>' : '<p class="px-tip">✗ නැවත සලකා බලන්න: ප්‍රතික්‍රියා ගණන වැඩි ලෝහය වඩා සක්‍රියයි.</p>') : "") +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxBack">නිරීක්ෂණ වෙත</button></div>');
      ctx.pane.innerHTML = h + table();
      const pane = ctx.pane;
      pane.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { order.push(b.dataset.r); renderRankView(); });
      on(pane, "#pxReset", () => { order = []; renderRankView(); });
      on(pane, "#pxBack", () => { order = []; render(); });
    }
    tubes.forEach(t => { t.metal.visible = false; t.liq.visible = false; });
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     40 Preparing a standard Ag(s), AgCl(s) | Cl⁻(aq) electrode
     ============================================================ */
  PX.register({ id: "agcl40", guide: guide40, build: build40 });
  function build40(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui;
    const bk = B.beaker(0, 2, 4.2, 9, "තනුක KCl");
    const kcl3 = B.cylinder(-14, 4, 0xe6f4ff, "3 M KCl"), water = B.cylinder(-20, -2, 0xdff1ff, "ආසුත ජලය");
    kcl3.userData.set(20); water.userData.set(40);
    // the silver wire (with its soldered lead) and the double-ended pencil
    const agW = new T.Group(); agW.position.set(-1.6, 14, 2); B.scene.add(agW);
    const agMat = new T.MeshStandardMaterial({ color: 0xc9cdd2, metalness: .95, roughness: .3 });
    const ag = new T.Mesh(new T.CylinderGeometry(.12, .12, 6, 12), agMat); ag.position.y = -3; agW.add(ag);
    const coatMat = new T.MeshStandardMaterial({ color: 0x6d5146, roughness: .95, transparent: true, opacity: 0 });
    const coat = new T.Mesh(new T.CylinderGeometry(.17, .17, 3, 12), coatMat); coat.position.y = -4.5; agW.add(coat);
    const pencil = new T.Group(); pencil.position.set(1.8, 14, 2); B.scene.add(pencil);
    const pw = new T.Mesh(new T.CylinderGeometry(.35, .35, 8, 6), new T.MeshStandardMaterial({ color: 0xf2c94c, roughness: .6 })); pw.position.y = -2; pencil.add(pw);
    const lead = new T.Mesh(new T.ConeGeometry(.35, 1, 6), new T.MeshStandardMaterial({ color: 0x222222, roughness: .5 })); lead.rotation.x = Math.PI; lead.position.y = -6.5; pencil.add(lead);
    const bub = new T.Group(); B.scene.add(bub);
    for (let i = 0; i < 10; i++) { const s = new T.Mesh(new T.SphereGeometry(.1, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85 })); s.userData.ph = Math.random(); bub.add(s); }
    bub.visible = false;
    // the power supply and its leads
    const psu = new T.Group(); psu.position.set(16, 0, -2); B.scene.add(psu);
    const box = new T.Mesh(new T.BoxGeometry(11, 6, 7), new T.MeshStandardMaterial({ color: 0x2b3038, roughness: .5 })); box.position.y = 3; psu.add(box);
    const dispTex = B.kit.canvasTex(256, 96, () => {});
    const disp = new T.Mesh(new T.PlaneGeometry(5, 1.8), new T.MeshBasicMaterial({ map: dispTex })); disp.position.set(0, 4, 3.51); psu.add(disp);
    const termR = new T.Mesh(new T.CylinderGeometry(.4, .4, .8, 12), new T.MeshStandardMaterial({ color: 0xd62828 })); termR.rotation.x = Math.PI / 2; termR.position.set(-2.5, 1.5, 3.6); psu.add(termR);
    const termB = new T.Mesh(new T.CylinderGeometry(.4, .4, .8, 12), new T.MeshStandardMaterial({ color: 0x222222 })); termB.rotation.x = Math.PI / 2; termB.position.set(2.5, 1.5, 3.6); psu.add(termB);
    const leads = new T.Group(); B.scene.add(leads); leads.visible = false;
    const mkLead = (a, b, col) => leads.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([a, new T.Vector3((a.x + b.x) / 2, Math.max(a.y, b.y) + 5, (a.z + b.z) / 2), b]), 30, .14, 8), new T.MeshStandardMaterial({ color: col, roughness: .6 })));
    // the finished electrode body (a pen casing with an agar plug)
    const pen = new T.Group(); pen.position.set(-8, 0, 10); pen.visible = false; B.scene.add(pen);
    const penGl = new T.Mesh(new T.CylinderGeometry(.6, .6, 7, 16, 1, true), B.glassMat(.45)); penGl.position.y = 4.5; pen.add(penGl);
    const agar = new T.Mesh(new T.CylinderGeometry(.58, .58, 1.6, 16), new T.MeshStandardMaterial({ color: 0xf3ead2, roughness: .8, transparent: true, opacity: .9 })); agar.position.y = 1.8; agar.visible = false; pen.add(agar);
    const fillK = new T.Mesh(new T.CylinderGeometry(.5, .5, 4.6, 14), B.liquidMat(0xe1f1ff, .55)); fillK.position.y = 4.9; fillK.visible = false; pen.add(fillK);
    const seal = new T.Mesh(new T.CylinderGeometry(.66, .66, .9, 16), new T.MeshStandardMaterial({ color: 0x8ba1b5, roughness: .7 })); seal.position.y = 8.3; seal.visible = false; pen.add(seal);
    const o = st.orbit, VIEWS = {
      bench: st.camera.aspect < .9 ? { theta: .1, phi: 1.2, dist: 62, target: new T.Vector3(0, 8, 2) } : { theta: .1, phi: 1.2, dist: 52, target: new T.Vector3(0, 8, 2) },
      beaker: { theta: .05, phi: 1.35, dist: 22, target: new T.Vector3(0, 8, 2) },
      pen: { theta: .2, phi: 1.3, dist: 20, target: new T.Vector3(-8, 4.5, 10) }
    };
    o.minDist = 10; o.maxDist = 160; o.panLimit = 30; Object.assign(o, VIEWS.bench); o.target.copy(VIEWS.bench.target); o.apply();
    st.panCenter = new T.Vector3(0, 8, 2);
    ctx.views([["bench", "සියල්ල"], ["beaker", "බීකරය"], ["pen", "ඉලෙක්ට්‍රෝඩය"]], "bench", k => st.fly(VIEWS[k]));
    const S = { step: 1, sanded: false, goggles: false, washed: false, made: false, conn: null, V: 0, coat: 0, flaky: 0, speed: 1, built: 0 };
    function drawDisp() {
      const c = dispTex.image, g = c.getContext("2d");
      g.fillStyle = "#0b1a10"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#7cfc9a"; g.font = "bold 58px monospace"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(S.conn ? S.V.toFixed(1) + " V" : "-- V", c.width / 2, c.height / 2 + 2); dispTex.needsUpdate = true; st.invalidate();
    }
    st.tick(dt => {
      const s = dt / 1000 * S.speed;
      const live = S.conn === "+" && S.V > 1.1 && S.step === 4;
      bub.visible = live;
      if (live) {
        const rate = Math.min(1, (S.V - 1.0) / 1.5);
        S.coat = Math.min(1.2, S.coat + rate * .018 * s); if (S.V > 3.4) S.flaky = Math.min(1, S.flaky + .02 * s);
        coatMat.opacity = Math.min(.95, S.coat * .95); coatMat.color.set(S.flaky > .3 ? 0x8f7c70 : 0x6d5146);
        bub.children.forEach((b, i) => { b.userData.ph = (b.userData.ph + dt / 1000 * (.4 + rate)) % 1; b.position.set(1.8 + Math.sin(i * 2.1) * .3, 3.8 + b.userData.ph * 5, 2 + Math.cos(i * 1.3) * .3); });
        const m = ctx.pane.querySelector("#pxCoat"); if (m) m.style.width = Math.min(100, S.coat * 100) + "%";
        const t = ctx.pane.querySelector("#pxCoatT"); if (t) t.textContent = Math.min(100, Math.round(S.coat * 100)) + "%";
      }
      return true;
    });
    const TOTAL = 6;
    function render() {
      let h = "";
      if (S.step === 1) h = ui.step(1, TOTAL, "රිදී කම්බිය පිරිසිදු කිරීම", "සෙන්ටිමීටර 5 ක රිදී කම්බි කැබැල්ලක් සියුම් වැලි කඩදාසියෙන් හොඳින් ඔප දමන්න. එක් කෙළවරක් සෙන්ටිමීටර 30 ක පරිපථ කම්බියකට පාස්සන්න. පාස්සා නොමැති කෙළවර සාන්ද්‍ර HNO₃ වලින් සෝදා, ඉන් පසු ආසුත ජලයෙන් සෝදන්න.",
        '<div class="px-chips"><button type="button" class="px-chip" id="pxGog" aria-pressed="' + S.goggles + '">ආරක්ෂක ඇස් කණ්ණාඩි ' + (S.goggles ? "✓" : "") + "</button></div>" +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxSand"' + (S.sanded ? " disabled" : "") + ">" + (S.sanded ? "✓ ඔප දැමුවා" : "වැලි කඩදාසියෙන් ඔප දමන්න") + '</button><button type="button" class="px-btn pri wide" id="pxWash">HNO₃ හා ජලයෙන් සෝදන්න</button></div>' +
        '<p class="px-tip">⚠ සාන්ද්‍ර HNO₃ ඉතා දාහකයි. එය භාවිත කිරීමට පෙර ආරක්ෂක ඇස් කණ්ණාඩි පළඳින්න.</p>');
      else if (S.step === 2) h = ui.step(2, TOTAL, "තනුක KCl ද්‍රාවණය සෑදීම", "100 cm³ බීකරයකට 3 mol dm⁻³ KCl 20 cm³ හා අයනීකරණය නොකළ ජලය 40 cm³ එක් කර තනුක KCl ද්‍රාවණයක් සාදන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxMake">KCl 20 cm³ හා ජලය 40 cm³ එක් කරන්න</button></div>');
      else if (S.step === 3) h = ui.step(3, TOTAL, "පරිපථය සම්බන්ධ කිරීම", "රිදී කම්බියේ පාස්සා නොමැති කෙළවර (සෙන්ටිමීටර 3) හා දෙකෙළවර මුවහත් කළ පැන්සල ද්‍රාවණයේ ගිල්වන්න. රිදී කම්බිය විචල්‍ය DC සැපයුමේ කුමන අග්‍රයට සම්බන්ධ කළ යුතු ද?",
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxPlus">ධන (+) අග්‍රයට</button><button type="button" class="px-btn wide" id="pxMinus">ඍණ (−) අග්‍රයට</button></div>' +
        (S.conn === "-" ? '<p class="px-tip">✗ ඍණ අග්‍රයට සම්බන්ධ කළ විට රිදී කම්බිය කැතෝඩය වී එහි H₂ පමණක් පිට වේ; AgCl සෑදෙන්නේ නැත. AgCl සෑදීමට Ag ඔක්සිකරණය විය යුතු ය: Ag(s) + Cl⁻(aq) → AgCl(s) + e⁻. එබැවින් රිදී කම්බිය ඇනෝඩය (ධන අග්‍රය) විය යුතු ය.</p>' : ""));
      else if (S.step === 4) h = ui.step(4, TOTAL, "AgCl ආලේපනය වර්ධනය කිරීම", "බුබුළු පිට වීමට පටන් ගන්නා තෙක් යොදන වෝල්ටීයතාව සෙමින් වැඩි කර, මිනිත්තු කිහිපයක් සම්බන්ධව තබන්න. ගිල්වා ඇති රිදී කොටස AgCl නිසා දුඹුරු පැහැ ගැන්වේ. AgCl ආලේපනය සම්පූර්ණයෙන් වර්ධනය වූ පසු සැපයුම විසන්ධි කරන්න.",
        '<div class="px-slider"><label><span>0 V</span><span>යොදන වෝල්ටීයතාව ' + S.V.toFixed(1) + ' V</span><span>5 V</span></label><input type="range" id="pxV" min="0" max="5" step="0.1" value="' + S.V + '"></div>' +
        '<div class="px-chips">' + [1, 5].map(sp => '<button type="button" class="px-chip" data-sp="' + sp + '" aria-pressed="' + (sp === S.speed) + '">×' + sp + "</button>").join("") + "</div>" +
        '<div class="px-meter-row"><span>AgCl ආලේපනය</span><div class="px-bar"><i id="pxCoat" style="width:' + Math.min(100, S.coat * 100) + '%"></i></div><b id="pxCoatT">' + Math.min(100, Math.round(S.coat * 100)) + "%</b></div>" +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxOff">සැපයුම විසන්ධි කරන්න</button></div>' +
        '<p class="px-tip">පැන්සල (කැතෝඩය) අසල පිට වන බුබුළු H₂ වේ: 2H₂O + 2e⁻ → H₂ + 2OH⁻. ඉතා ඉහළ වෝල්ටීයතාවක් යොදන්නේ නම් ආලේපනය ඉක්මනින් සෑදුණත් එය අසමාන හා ගැලවී යන සුළු වේ.</p>');
      else if (S.step === 5) {
        const steps = ["පෑන් කවචයෙන් සෙන්ටිමීටර 7 ක කොටසක් කපා අයනීකරණය නොකළ ජලයෙන් සෝදන්න.", "ඒගාර් ජෙලිය හා 3 mol dm⁻³ KCl මිශ්‍ර කර රත් කර, සෙන්ටිමීටර 2 ක් පමණ උසට පිරවී ඒගාර් ප්ලග් එකක් සෑදීමට සිසිල් වීමට තබන්න.", "වෛද්‍ය සිරින්ජයක් භාවිතයෙන් පෑන් කවචය සංතෘප්ත KCl ද්‍රාවණයෙන් පුරවා, AgCl ආලේපිත රිදී කම්බිය ඇතුළු කරන්න.", "පෑන් කවචයේ ඉහළ කෙළවර පරිවාරක ටේප් හා සිලිකෝන් සීලරයෙන් මුද්‍රා තබන්න."];
        h = ui.step(5, TOTAL, "ඉලෙක්ට්‍රෝඩය එකලස් කිරීම", steps.map((t, i) => (i < S.built ? "✓ " : i === S.built ? "→ " : "") + t).join("<br>"),
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxBuild">' + (S.built < 4 ? "ඊළඟ පියවර කරන්න" : "✓ සූදානම්") + "</button></div>");
      } else {
        const E = .197, ok = S.flaky < .3;
        h = ui.step(6, TOTAL, "ඉලෙක්ට්‍රෝඩය පරීක්ෂා කිරීම", "සම්මත හයිඩ්‍රජන් ඉලෙක්ට්‍රෝඩයට සාපේක්ෂව සංතෘප්ත KCl සහිත Ag/AgCl ඉලෙක්ට්‍රෝඩයේ විභවය +0.197 V පමණ වේ. Zn/Zn²⁺ (1 mol dm⁻³) ඉලෙක්ට්‍රෝඩයක් සමඟ කෝෂයක් සෑදූ විට,",
          '<div class="px-readout"><div><small>E (Ag/AgCl, සංතෘප්ත KCl)</small><b>+' + (ok ? E : E - .012).toFixed(3) + ' V</b></div><div><small>කෝෂ විභවය (Zn සමඟ)</small><b>' + ((ok ? E : E - .012) + .762).toFixed(3) + " V</b></div></div>" +
          '<div class="eq">Zn(s) | Zn²⁺(aq) || Cl⁻(aq) | AgCl(s) | Ag(s)</div><p class="px-tip">ඇනෝඩය: Zn(s) → Zn²⁺(aq) + 2e⁻ &nbsp;·&nbsp; කැතෝඩය: AgCl(s) + e⁻ → Ag(s) + Cl⁻(aq).' + (ok ? "" : " ⚠ ආලේපනය අසමාන නිසා විභවය ස්ථායී නොවේ; සුදුසු වෝල්ටීයතාවකින් නැවත සාදන්න.") + "</p>" +
          '<div class="px-row"><button type="button" class="px-btn wide" id="pxAgain">නැවත කරන්න</button></div>');
      }
      ctx.pane.innerHTML = h; wire(); drawDisp();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxGog", () => { S.goggles = !S.goggles; render(); });
      on(pane, "#pxSand", async () => { await st.tween(900, k => { agMat.roughness = .3 - .22 * k; agMat.color.set(0xdfe3e8); }); S.sanded = true; render(); });
      on(pane, "#pxWash", async () => {
        if (!S.sanded) { ctx.hint("පළමුව කම්බිය වැලි කඩදාසියෙන් ඔප දමන්න", 2400); return; }
        if (!S.goggles) { ctx.hint("සාන්ද්‍ර HNO₃ භාවිත කිරීමට පෙර ආරක්ෂක ඇස් කණ්ණාඩි පළඳින්න", 2800); return; }
        await st.tween(800, k => { agMat.metalness = .95; });
        S.step = 2; render();
      });
      on(pane, "#pxMake", async () => { await B.pour(kcl3, bk, 20, 0xe6f4ff, null, true); await B.pour(water, bk, 40, 0xdff1ff, null, true); bk.color(0xd8ecff, .45); S.step = 3; st.fly(VIEWS.beaker); render(); });
      const connect = sign => {
        S.conn = sign;
        if (sign === "+") {
          leads.clear(); mkLead(new T.Vector3(-1.6, 14, 2), new T.Vector3(16 - 2.5, 1.5, 1.6), 0xd62828); mkLead(new T.Vector3(1.8, 14, 2), new T.Vector3(16 + 2.5, 1.5, 1.6), 0x222222); leads.visible = true;
          S.step = 4; S.V = 0;
        }
        render();
      };
      on(pane, "#pxPlus", () => connect("+"));
      on(pane, "#pxMinus", () => connect("-"));
      const v = pane.querySelector("#pxV");
      if (v) v.oninput = () => { S.V = +v.value; drawDisp(); const lab = v.parentNode.querySelector("label span:nth-child(2)"); if (lab) lab.textContent = "යොදන වෝල්ටීයතාව " + S.V.toFixed(1) + " V"; if (S.V > 3.4) ctx.hint("වෝල්ටීයතාව ඉතා ඉහළයි — ආලේපනය අසමාන වේ. බුබුළු පිට වීමට ප්‍රමාණවත් තරම් පමණක් යොදන්න.", 2600); };
      pane.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => { S.speed = +b.dataset.sp; pane.querySelectorAll("[data-sp]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
      on(pane, "#pxOff", () => {
        if (S.coat < .85) { ctx.hint("AgCl ආලේපනය තවම සම්පූර්ණ නැත (" + Math.round(S.coat * 100) + "%). බුබුළු පිට වන වෝල්ටීයතාවක තවත් ටික වේලාවක් තබන්න.", 3200); return; }
        S.V = 0; S.conn = null; leads.visible = false; S.step = 5; pen.visible = true; st.fly(VIEWS.pen); render();
      });
      on(pane, "#pxBuild", async () => {
        if (S.built >= 4) { S.step = 6; render(); return; }
        if (S.built === 1) agar.visible = true;
        if (S.built === 2) { fillK.visible = true; const from = agW.position.clone(); await st.tween(1000, k => { agW.position.lerpVectors(from, new T.Vector3(-8, 13.5, 10), k); agW.position.y += Math.sin(k * Math.PI) * 6; }); }
        if (S.built === 3) seal.visible = true;
        S.built++; st.invalidate(); render();
      });
      on(pane, "#pxAgain", () => {
        Object.assign(S, { step: 1, sanded: false, goggles: false, washed: false, conn: null, V: 0, coat: 0, flaky: 0, built: 0 });
        coatMat.opacity = 0; agMat.roughness = .3; agMat.color.set(0xc9cdd2); agW.position.set(-1.6, 14, 2); pen.visible = false; agar.visible = fillK.visible = seal.visible = false; leads.visible = false;
        bk.set(0); kcl3.userData.set(20); water.userData.set(40); st.fly(VIEWS.bench); render();
      });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     Guides (NIE A/L Chemistry Practical Handbook, Units 12 and 13), in Sinhala
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) රසායන විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  function guide37() {
    return SRC + "37</div><h3>කැල්සියම් හයිඩ්‍රොක්සයිඩ්වල ද්‍රාව්‍යතා ගුණිතය පරීක්ෂණාත්මකව නිර්ණය කිරීම</h3>" +
      "<h4>අරමුණු</h4><ol><li>Ca(OH)₂ හි ද්‍රාව්‍යතා ගුණිතය පරීක්ෂණාත්මකව නිර්ණය කිරීම.</li><li>Ca(OH)₂ හි ද්‍රාව්‍යතාව කෙරෙහි පොදු අයන, උෂ්ණත්වය හා pH හි බලපෑම විමර්ශනය කිරීම.</li></ol>" +
      "<h4>පූර්ව ප්‍රායෝගික ප්‍රශ්න</h4><p>“කැල්සියම් හයිඩ්‍රොක්සයිඩ්වල සංතෘප්ත ද්‍රාවණයක්” යන්නෙන් අදහස් වන්නේ කුමක් ද? සමතුලිත සමීකරණය දක්වමින් පිළිතුර පැහැදිලි කරන්න.</p>" +
      "<h4>හැඳින්වීම</h4><p>කැල්සියම් හයිඩ්‍රොක්සයිඩ් අයනික සංයෝගයක් වන අතර දී ඇති උෂ්ණත්වයක දී ජලයේ ස්වල්ප වශයෙන් දිය වී පහත සමතුලිතතාව ඇති කරයි.</p>" +
      '<div class="eq">Ca(OH)₂(s) ⇌ Ca²⁺(aq) + 2OH⁻(aq) &nbsp;&nbsp; K<sub>sp</sub> = [Ca²⁺(aq)][OH⁻(aq)]²</div>' +
      "<p>[Ca²⁺(aq)] වැඩි කළ හොත් (උදා. CaCl₂ වැනි ද්‍රාව්‍ය ලවණයක් එක් කිරීමෙන් හෝ දන්නා සාන්ද්‍රණයක් ඇති CaCl₂ ද්‍රාවණයක Ca(OH)₂ දිය කිරීමෙන්) ලෙ ෂැටලියේ මූලධර්මයට අනුව නියත උෂ්ණත්වයේ දී K<sub>sp</sub> නියතව තබා ගැනීමට සමතුලිතතාව වමට විස්ථාපනය වේ. එලෙසම NaOH එක් කිරීමෙන් [OH⁻(aq)] ද වැඩි කළ හැකි ය. මෙම විස්ථාපනය නිසා වැඩිපුර Ca(OH)₂(s) සෑදී Ca(OH)₂ හි ද්‍රාව්‍යතාව අඩු වේ. සමතුලිතතාවට දැනටමත් අයත් (පොදු) අයනයක් එක් කිරීම නිසා මෙය “පොදු අයන ආචරණය” ලෙස හැඳින්වේ.</p>" +
      "<p>ප්‍රතිවිරුද්ධ ලෙස Ca²⁺(aq) හෝ OH⁻(aq) අයන පරිභෝජනය කරන ප්‍රතිකාරකයක් (උදා. අම්ලයක H⁺(aq)) එක් කළ හොත් සමතුලිතතාව දකුණට විස්ථාපනය වී Ca(OH)₂ හි ද්‍රාව්‍යතාව වැඩි වේ. දන්නා සාන්ද්‍රණ ඇති HNO₃ ද්‍රාවණවල Ca(OH)₂ දිය කිරීමෙන් pH හි බලපෑම විමර්ශනය කළ හැකි ය. විවිධ උෂ්ණත්වවල ඇති ආසුත ජලයේ Ca(OH)₂ දිය කිරීමෙන් K<sub>sp</sub> උෂ්ණත්වය මත රඳා පවතින ආකාරය විමර්ශනය කළ හැකි ය.</p>" +
      "<h4>අවශ්‍ය උපකරණ හා රසායන ද්‍රව්‍ය</h4><table><tr><th>උපකරණ</th><th>රසායන ද්‍රව්‍ය</th></tr><tr><td>250 cm³ අනුමාපන ප්ලාස්කු, පිපෙට්ටුව, බියුරෙට්ටුව, බීකර, මිනුම් සිලින්ඩර, උෂ්ණත්වමානය</td><td>ඝන Ca(OH)₂; 0.100 mol dm⁻³ HCl; 0.100, 0.01 හා 1.0 mol dm⁻³ HNO₃; 0.050 හා 0.025 mol dm⁻³ NaOH; 0.050 හා 0.025 mol dm⁻³ CaCl₂; ෆීනොප්තලීන් දර්ශකය; ආසුත ජලය</td></tr></table>" +
      "<h4>ක්‍රමය</h4><ul><li>පහත එක් එක් ද්‍රවයේ 100 cm³ ක Ca(OH)₂(s) 1 g පමණ දිය කර සංතෘප්ත ස්ථාවර ද්‍රාවණ සාදන්න: කාමර උෂ්ණත්වයේ (25 °C), ~50 °C හා ~90 °C ආසුත ජලය; 0.050 හා 0.025 mol dm⁻³ CaCl₂; 0.050 හා 0.025 mol dm⁻³ NaOH; HNO₃ ද්‍රාවණ. <b>සටහන:</b> දිය කිරීමෙන් පසු බීකරයේ පතුලේ ඝන Ca(OH)₂ ස්වල්පයක් ඉතිරි විය යුතු ය.</li><li>ඉහත එක් එක් ද්‍රාවණයෙන් 25.00 cm³ බැගින් වෙන වෙනම අනුමාපන ප්ලාස්කුවකට පිපෙට්ටු කර, ෆීනොප්තලීන් දර්ශක බිංදු කිහිපයක් එක් කර 0.100 mol dm⁻³ HCl ද්‍රාවණයට එරෙහිව අනුමාපනය කරන්න.</li><li>එක් එක් සාම්පලයෙන් තවත් කොටස් දෙකක් සඳහා අනුමාපනය නැවත කරන්න.</li></ul>" +
      "<h4>ගණනය</h4><ol><li>එක් එක් අවස්ථාවේ [OH⁻(aq)] ගණනය කරන්න (බියුරෙට්ටු පාඨාංකවල සාමාන්‍යය භාවිත කරන්න).</li><li>පළමුව ස්ථාවර ද්‍රාවණය 1 (කාමර උෂ්ණත්වයේ ආසුත ජලය) සඳහා K<sub>sp</sub> ගණනය කරන්න.</li><li>අනෙක් ද්‍රාවණවල K<sub>sp</sub> අගයන් ගණනය කරන්න.</li><li>3 හි ලැබුණු අගයන් 2 හි අගය සමඟ සසඳා ඔබේ නිරීක්ෂණ පිළිබඳව අදහස් දක්වන්න.</li></ol>" +
      "<h4>පශ්චාත් ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>OH⁻(aq) සාන්ද්‍රණය වැඩි වන විට සංතෘප්ත Ca(OH)₂ ද්‍රාවණවල Ca²⁺(aq) සාන්ද්‍රණය වෙනස් වන ආකාරය පැහැදිලි කරන්න.</li><li>කැටායන කාණ්ඩ විශ්ලේෂණයේ දී K<sub>sp</sub> හි යෙදීම සාකච්ඡා කරන්න.</li><li>සංතෘප්ත Ca(OH)₂ ද්‍රාවණයකින් 25 cm³ ක් 0.1 mol dm⁻³ HCl සමඟ අනුමාපනය කළ විට බියුරෙට්ටු පාඨාංකය 12.5 cm³ විය. Ca(OH)₂ හි K<sub>sp</sub> ගණනය කරන්න.</li><li>0.1 mol dm⁻³ NaOH 25 cm³ ක් ජලය 75 cm³ සමඟ මිශ්‍ර කර එම ද්‍රාවණය Ca(OH)₂ වලින් සංතෘප්ත කරන ලදී. එම ද්‍රාවණයෙන් 25 cm³ ක් 0.1 mol dm⁻³ HCl සමඟ අනුමාපනය කළ විට පාඨාංකය 14.3 cm³ විය. Ca(OH)₂ හි K<sub>sp</sub> ගණනය කරන්න.</li></ol>";
  }
  function guide38() {
    return SRC + "38</div><h3>ජලය හා බියුටනෝල් අතර එතනොයික් අම්ලයේ ව්‍යාප්ති සංගුණකය පරීක්ෂණාත්මකව නිර්ණය කිරීම</h3>" +
      "<h4>අරමුණ</h4><p>අමිශ්‍ර ද්‍රව දෙකක ද්‍රාව්‍යයක දිය වීම හා ව්‍යාප්තිය විමර්ශනය කිරීම.</p>" +
      "<h4>පූර්ව ප්‍රායෝගික ප්‍රශ්න</h4><p>“ව්‍යාප්ති සංගුණකය” යන්නෙන් අදහස් වන්නේ කුමක් ද? සමතුලිත සමීකරණය දක්වමින් පිළිතුර පැහැදිලි කරන්න.</p>" +
      "<h4>හැඳින්වීම</h4><p>අමිශ්‍ර ද්‍රාවක දෙකක් A හා B බීකරයකට දැමූ විට ඒවා මිශ්‍ර නොවී වෙන් වෙන් ස්ථර සාදයි. නියත උෂ්ණත්වයක දී, ද්‍රාවක දෙකෙහිම ද්‍රාව්‍ය වන, දෙකෙහිම එකම අණුක ආකාරයෙන් පවතින හා කිසිවක් සමඟ ප්‍රතික්‍රියා නොකරන X ද්‍රාව්‍යයක් එක් කර පද්ධතිය හොඳින් සෙලවූ විට X එක් එක් ද්‍රාවකයේ ද්‍රාව්‍යතාව අනුව ද්‍රාවක දෙකෙහිම දිය වේ. ද්‍රාවණ නිස්සාරණයේ (solvent extraction) දී මෙම ස්වභාවය බහුලව භාවිත වේ.</p>" +
      "<p>දී ඇති උෂ්ණත්වයක දී ද්‍රාවක දෙකෙහි ද්‍රාව්‍යයේ සාන්ද්‍රණ අනුපාතය නියතයක් වන අතර එය ව්‍යාප්ති (විභාජන) සංගුණකය K<sub>D</sub> ලෙස හැඳින්වේ.</p>" +
      '<div class="eq">K<sub>D</sub> = [CH₃COOH]<sub>බියුටනෝල්</sub> / [CH₃COOH]<sub>ජලය</sub></div>' +
      "<p>මෙම පරීක්ෂණයේ දී අමිශ්‍ර ලෙස සැලකිය හැකි බියුටන්-1-ඕල් හා ජලය අතර එතනොයික් අම්ලයේ ව්‍යාප්තිය අධ්‍යයනය කෙරේ. ද්‍රාවණ එකට සොලවා, ස්ථර වෙන් වීමට ඉඩ හැර, එක් එක් ස්ථරයෙන් සාම්පලයක් සෝඩියම් හයිඩ්‍රොක්සයිඩ් සමඟ අනුමාපනය කර විශ්ලේෂණය කෙරේ. අම්ලයේ විවිධ සාන්ද්‍රණ සඳහා ක්‍රියාවලිය කිහිප වරක් නැවත කෙරේ.</p>" +
      "<h4>අවශ්‍ය උපකරණ හා රසායන ද්‍රව්‍ය</h4><table><tr><th>උපකරණ</th><th>රසායන ද්‍රව්‍ය</th></tr><tr><td>පිපෙට්ටු (10/25 cm³), බියුරෙට්ටුව, වෙන් කිරීමේ පුනීල, ප්‍රතිකාරක බෝතල් (250 cm³), අනුමාපන ප්ලාස්කු, බීකර, මිනුම් සිලින්ඩරය</td><td>බියුටන්-1-ඕල් 150 cm³; 2 mol dm⁻³ එතනොයික් අම්ලය 150 cm³; ~0.50 mol dm⁻³ NaOH 150 cm³; ෆීනොප්තලීන් දර්ශකය</td></tr></table>" +
      "<h4>ක්‍රමය</h4><ol><li>වෙන් කිරීමේ පුනීලයකට / ප්‍රතිකාරක බෝතලයකට අවශ්‍ය පරිමාවන්ගෙන් එතනොයික් අම්ලය, බියුටනෝල් හා ආසුත ජලය මැන දමා පහත මිශ්‍රණ සාදන්න: බියුටන්-1-ඕල් 20 cm³ බැගින්; අම්ලය / ජලය = 10/25, 15/20, 20/15, 25/10 cm³.</li><li>එතනොයික් අම්ලය ස්ථර දෙකෙහිම දිය වී ව්‍යාප්ත වීමට මිශ්‍රණය මිනිත්තු 5 ක් පමණ හොඳින් සොලවන්න. ඉන් පසු එය මේසය මත තබා ස්ථර වෙන් වීමට ඉඩ හරින්න. ඉහළ ස්ථරය බියුටන්-1-ඕල් ද පහළ ස්ථරය ජලය ද වේ.</li><li>පිපෙට්ටු පිරවුමක් භාවිතයෙන් ඉහළ (බියුටනෝල්) ස්ථරයෙන් 10 cm³ ක් අනුමාපන ප්ලාස්කුවකට ගන්න. මිනුම් සිලින්ඩරයකින් ජලය 25 cm³ පමණ හා ෆීනොප්තලීන් බිංදු 3 ක් එක් කර 0.50 mol dm⁻³ NaOH ද්‍රාවණයට එරෙහිව අනුමාපනය කරන්න.</li><li>දෙවන පිපෙට්ටුවක් භාවිතයෙන් ඉහළ ස්ථරය හරහා පහළ (ජලීය) ස්ථරයෙන් 10 cm³ ක් ගෙන අනුමාපන ප්ලාස්කුවකට දමා, ආසුත ජලය 25 cm³ එක් කර පෙර පරිදිම අනුමාපනය කරන්න.</li><li>අනෙක් මිශ්‍රණ සමඟ 3 හා 4 පියවර නැවත කර ප්‍රතිඵල වගුවේ අදාළ තීරුවල සටහන් කරන්න.</li></ol>" +
      "<h4>ගණනය</h4><p>එක් එක් අනුමාපනයේ එතනොයික් අම්ල සාන්ද්‍රණ ගණනය කර [CH₃COOH]<sub>බියුටනෝල්</sub> / [CH₃COOH]<sub>ජලය</sub> අනුපාතය ඇස්තමේන්තු කරන්න. ලැබුණු අගයන් පිළිබඳව අදහස් දක්වා, බියුටනෝල් හා ජලය අතර එතනොයික් අම්ලයේ ව්‍යාප්ති සංගුණකය K<sub>D</sub> සඳහා අගයක් දෙන්න.</p>" +
      "<h4>පශ්චාත් ප්‍රායෝගික ප්‍රශ්නය</h4><p>එතනොයික් අම්ලය අනුමාපනය කිරීමට පෙර අමිශ්‍ර ද්‍රාවණ වෙන් කළ යුත්තේ ඇයි?</p>";
  }
  function guide39() {
    return SRC + "39</div><h3>සුලභ ලෝහ කීපයක් විද්‍යුත් රසායනික ශ්‍රේණියේ පවතින සාපේක්ෂ ස්ථානය පරීක්ෂණාත්මකව නිර්ණය කිරීම</h3>" +
      "<h4>අරමුණු</h4><ol><li>ලෝහ හා ලෝහ අයන අතර විස්ථාපන ප්‍රතික්‍රියා නිරීක්ෂණය කිරීම.</li><li>ලෝහ ඒවායේ සක්‍රියතාව වැඩි වන පිළිවෙළට ශ්‍රේණියක් ලෙස සකස් කිරීම.</li><li>විද්‍යුත් රසායනික ශ්‍රේණියේ ලෝහවල සාපේක්ෂ පිහිටීම නිර්ණය කිරීම.</li></ol>" +
      "<h4>පූර්ව ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>(a) Mg(s) හා Al₂(SO₄)₃(aq) ද්‍රාවණයක් අතර Al(s) හා MgSO₄(aq) සෑදෙන ප්‍රතික්‍රියාව සඳහා ද (b) Al(s) හා MgSO₄(aq) ද්‍රාවණයක් අතර Mg(s) නොසෑදෙන අවස්ථාව සඳහා ද ඔක්සිකරණ හා ඔක්සිහරණ අර්ධ ප්‍රතික්‍රියා ලියන්න.</li><li>මැග්නීසියම්, ඇලුමිනියම්වලට වඩා සක්‍රියයි. Mg(s) හා Al₂(SO₄)₃(aq) හෝ Al(s) හා MgSO₄(aq) යන සංයෝජනවලින් කුමක් මෙම ප්‍රකාශයට සාක්ෂි දක්වයි දැයි පුරෝකථනය කරන්න.</li></ol>" +
      "<h4>හැඳින්වීම</h4><p>සක්‍රියතා ශ්‍රේණිය යනු ලෝහ ඔක්සිකරණය වීමේ පහසුව අනුව ඒවා ශ්‍රේණිගත කරන ක්‍රමයකි. ලෝහයක් හා වෙනත් ලෝහ අයනයක් අතර ප්‍රතික්‍රියාව පුරෝකථනය කිරීමට සක්‍රියතා ශ්‍රේණිය භාවිත කළ හැකි ය. වැඩි සක්‍රියතාවක් ඇති ලෝහයක් ඔක්සිකරණය වී අඩු සක්‍රියතාවක් ඇති ලෝහයක අයනය ඔක්සිහරණය කරයි. ලෝහවල සාපේක්ෂ සක්‍රියතාව ජලය, අම්ල හා ලෝහ අයන ද්‍රාවණ සමඟ ඒවායේ ප්‍රතික්‍රියාශීලීතාව භාවිතයෙන් නිර්ණය කළ හැකි ය.</p>" +
      "<h4>පූර්වාරක්ෂාව</h4><p>රසායන ද්‍රව්‍ය සමේ ගැටුණු විට ඒවා බොහෝ ජලයෙන් සෝදා හරින්න.</p>" +
      "<h4>අවශ්‍ය උපකරණ හා රසායන ද්‍රව්‍ය</h4><table><tr><th>උපකරණ</th><th>රසායන ද්‍රව්‍ය</th></tr><tr><td>පරීක්ෂා නළ 24; තඹ, ඊයම්, මැග්නීසියම්, සින්ක් හා යකඩ කුඩා කැබලි</td><td>1.0 mol dm⁻³ සින්ක් සල්ෆේට්, ෆෙරස් සල්ෆේට්, කොපර් සල්ෆේට්, ලෙඩ් නයිට්‍රේට්, මැග්නීසියම් සල්ෆේට් හා සෝඩියම් සල්ෆේට් ද්‍රාවණ 30 ml බැගින්</td></tr></table>" +
      "<h4>ක්‍රමය</h4><ul><li>සියලු පරීක්ෂා නළ ආසුත ජලයෙන් හොඳින් පිරිසිදු කරන්න. ඒවා ලේබල් කර, පහත වගුවේ දැක්වෙන පරිදි එක් එක් නළයට ලෝහ කැබැල්ලක් දමන්න. එක් එක් නළයට අදාළ ලෝහ අයන ද්‍රාවණය 5 ml බැගින් එක් කරන්න (A: Cu; B: Pb; C: Mg; D: Fe — Zn²⁺, Fe²⁺, Cu²⁺, Pb²⁺, Mg²⁺, Na⁺ යන ද්‍රාවණ සමඟ).</li><li>මිනිත්තු 5 – 10 ක කාලයක් නිරීක්ෂණය කර එක් එක් පරීක්ෂා නළයේ රසායනික ප්‍රතික්‍රියාවලට ඇති සාක්ෂි සටහන් කරන්න.</li><li>නිරීක්ෂණ දී ඇති වගුවේ සටහන් කරන්න. කිසියම් නළයක ප්‍රතික්‍රියාවක් නිරීක්ෂණය නොවූයේ නම් “ප්‍රතික්‍රියාවක් නැත” (NR) ලෙස සටහන් කරන්න.</li></ul>" +
      "<h4>සාකච්ඡාව</h4><ol type=\"a\"><li>වැඩිම ලෝහ අයන ද්‍රාවණ සංඛ්‍යාවක් සමඟ ප්‍රතික්‍රියා කරන්නේ කුමන ලෝහය ද?</li><li>අඩුම ලෝහ අයන ද්‍රාවණ සංඛ්‍යාවක් සමඟ ප්‍රතික්‍රියා කරන්නේ කුමන ලෝහය ද?</li><li>Cu, Fe, Mg, Pb හා Zn හි සක්‍රියතාවේ පොදු ප්‍රවණතාව සසඳා, ලෝහ වඩාත්ම සක්‍රිය (පළමු) සිට අඩුම සක්‍රිය (අවසාන) දක්වා ශ්‍රේණිගත කරන්න.</li></ol>" +
      "<h4>පශ්චාත් ප්‍රායෝගික ප්‍රශ්නය</h4><p>මෙම පරීක්ෂණයේ දී පරීක්ෂා කළ වඩාත්ම සක්‍රිය ලෝහයේ ප්‍රතික්‍රියා සඳහා තුලිත රසායනික සමීකරණ ලියන්න.</p>";
  }
  function guide40() {
    return SRC + "40</div><h3>සම්මත Ag(s), AgCl(s)/Cl⁻(aq) ඉලෙක්ට්‍රෝඩය පිළියෙල කිරීම</h3>" +
      "<h4>අරමුණ</h4><p>සම්මත Ag(s), AgCl(s) | Cl⁻(aq) ඉලෙක්ට්‍රෝඩය පිළියෙල කිරීමේ ක්‍රමය අවබෝධ කර ගැනීම.</p>" +
      "<h4>පූර්ව ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>සම්මත ඉලෙක්ට්‍රෝඩයක් යනු කුමක් ද?</li><li>සම්මත හයිඩ්‍රජන් ඉලෙක්ට්‍රෝඩයක් Zn/Zn²⁺ අයන ඉලෙක්ට්‍රෝඩයකට සම්බන්ධ කර සාදන විද්‍යුත් රසායනික කෝෂයක ඇනෝඩය, කැතෝඩය හා තුලිත කෝෂ ප්‍රතික්‍රියා ලියන්න.</li><li>(2) හි දී ඇති විද්‍යුත් රසායනික කෝෂය සඳහා සම්පූර්ණ කෝෂ අංකනය ලියන්න.</li><li>සම්මත හයිඩ්‍රජන් ඉලෙක්ට්‍රෝඩයට සාපේක්ෂව සම්මත Ag(s), AgCl(s) | Cl⁻(aq) හා කැලමල් ඉලෙක්ට්‍රෝඩවල සම්මත ඉලෙක්ට්‍රෝඩ විභව කවරේ ද?</li></ol>" +
      "<h4>හැඳින්වීම</h4><p>සම්මත ඉලෙක්ට්‍රෝඩ, නිර්දේශ (reference) ඉලෙක්ට්‍රෝඩ ලෙසද හැඳින්වේ. ඒවාට තමන්ටම ආවේණික නිශ්චිත හා ස්ථායී විභවයක් ඇත. සම්මත හයිඩ්‍රජන් ඉලෙක්ට්‍රෝඩයට (SHE) අත්තනෝමතික ලෙස ශුන්‍ය විභවයක් පවරා ඇති අතර එය ගෝලීය වශයෙන් බහුලවම පිළිගත් නිර්දේශ ඉලෙක්ට්‍රෝඩයයි. නිර්දේශ ඉලෙක්ට්‍රෝඩ කාණ්ඩ දෙකකට බෙදිය හැකි ය: 1. ප්‍රාථමික නිර්දේශ ඉලෙක්ට්‍රෝඩ — සම්මත හයිඩ්‍රජන් ඉලෙක්ට්‍රෝඩය; 2. ද්විතීයික නිර්දේශ ඉලෙක්ට්‍රෝඩ — රිදී-රිදී ක්ලෝරයිඩ් හා සංතෘප්ත කැලමල් ඉලෙක්ට්‍රෝඩ වැනි SHE හැර අනෙක් නිර්දේශ ඉලෙක්ට්‍රෝඩ. හැසිරවීමේ හා පිළියෙල කිරීමේ පහසුව නිසා ද්විතීයික නිර්දේශ ඉලෙක්ට්‍රෝඩ බහුලව භාවිත වේ.</p>" +
      "<h4>පූර්වාරක්ෂාව</h4><p>සාන්ද්‍ර HNO₃ අතිශයින් විඛාදකයි. සාන්ද්‍ර HNO₃ හසුරුවන විට සිසුන් අනිවාර්යයෙන්ම ඇස් ආරක්ෂක පැළඳිය යුතු ය.</p>" +
      "<h4>අවශ්‍ය උපකරණ හා රසායන ද්‍රව්‍ය</h4><table><tr><th>උපකරණ</th><th>රසායන ද්‍රව්‍ය</th></tr><tr><td>විචල්‍ය DC විභව සැපයුමක්, රිදී කම්බියක් (විෂ්කම්භය 1 mm), පාස්සන යකඩයක්, හිස් විනිවිද පෙනෙන ප්ලාස්ටික් පෑන් කවචයක්, පරිපථ කම්බියක් (1 m), පරිවාරක ඇලෙන ටේප්, මිනිරන් ඉලෙක්ට්‍රෝඩයක් (දෙකෙළවරම මුවහත් කළ පැන්සලක්)</td><td>සංතෘප්ත KCl ද්‍රාවණය, සාන්ද්‍ර HNO₃, සිලිකෝන් සීලර්</td></tr></table>" +
      "<h4>ක්‍රමය</h4><ul><li>රිදී කම්බියෙන් සෙන්ටිමීටර 5 ක කැබැල්ලක් කපා (රිදී කම්බි ප්‍රාදේශීය රන්කරුවෙකුගෙන් ලබා ගත හැකි ය) සියුම් වැලි කඩදාසියෙන් හොඳින් මදින්න. රිදී කම්බියේ එක් කෙළවරක් පරිපථ කම්බි කැබැල්ලකට (30 cm) පාස්සන්න. පාස්සා නොමැති කෙළවර සාන්ද්‍ර HNO₃ වලින් සෝදන්න. ඉන් පසු කම්බිය ආසුත ජලයෙන් සෝදන්න.</li><li>100 cm³ බීකරයක් භාවිත කර 3 mol dm⁻³ KCl 20 cm³ හා අයනීකරණය නොකළ ජලය 40 cm³ එක් කර තනුක KCl ද්‍රාවණයක් සාදන්න. රිදී කම්බියේ පාස්සා නොමැති කෙළවර (3 cm) හා දෙකෙළවර මුවහත් කළ පැන්සල මෙම ද්‍රාවණයේ ගිල්වන්න. විචල්‍ය DC වෝල්ටීයතා සැපයුමේ ධන අග්‍රය රිදී කම්බියට සම්බන්ධ පරිපථ කම්බියට ද අනෙක් අග්‍රය දෙකෙළවර මුවහත් කළ පැන්සලට ද සම්බන්ධ කරන්න.</li><li>බුබුළු පෙනෙන්නට පටන් ගන්නා තෙක් යොදන වෝල්ටීයතාව වැඩි කර, පිහිටුම මිනිත්තු කිහිපයක් විදුලි සැපයුමට සම්බන්ධව තබන්න. කාලයත් සමඟ AgCl නිෂ්පාදනය වීම නිසා රිදී කම්බියේ ගිල්වා ඇති කොටස දුඹුරු පැහැයට හැරේ. රිදී කම්බිය වටා AgCl සම්පූර්ණයෙන් වර්ධනය වූ විට විදුලි සැපයුම විසන්ධි කරන්න.</li><li>පෑන් කවචයෙන් සෙන්ටිමීටර 7 ක කොටසක් වෙන් කර අයනීකරණය නොකළ ජලයෙන් සෝදන්න.</li><li>ඒගාර් ජෙලිය හා 3 mol dm⁻³ KCl මිශ්‍ර කර හොඳින් රත් කරන්න. සෙන්ටිමීටර 2 ක් පමණ උසට පිරවීමට එය ප්‍රමාණවත් ය. හිස් පෑන් කවචය තාපාංක නළයක තිරස්ව තබා පැය 24 ක් සිසිල් වීමට තබන්න.</li><li>වෛද්‍ය සිරින්ජයක් භාවිතයෙන් ප්ලාස්ටික් පෑන් කවචය සංතෘප්ත KCl ද්‍රාවණයෙන් පුරවන්න. එක් කෙළවරක් ඒගාර් වලින් මුද්‍රා තැබූ හිස් පෑන් කවචයට පෙර පිළියෙල කළ රිදී කම්බිය ඇතුළු කරන්න.</li><li>ඉන් පසු පෑන් කවචයේ ඉහළ කෙළවර ඇලෙන ටේප් හා සිලිකෝන් සීලර් භාවිතයෙන් මුද්‍රා තබන්න.</li></ul>" +
      "<h4>සටහන</h4><ol><li>හිස් පෑන් කවචය වෙනුවට වෛද්‍ය සිරින්ජයක් / ස්වයංක්‍රීය පිපෙට්ටු තුඩක් භාවිත කළ හැකි ය.</li><li>පිරිසිදු කළ Ag කම්බිය විරංජක කුඩු ද්‍රාවණයක මිනිත්තු 1 – 2 ක් ගිල්වීමෙන් ද Ag කම්බිය මත AgCl(s) අවක්ෂේප කළ හැකි ය.</li></ol>" +
      "<h4>පශ්චාත් ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>පිළියෙල කළ Ag/AgCl ඉලෙක්ට්‍රෝඩයේ සීමාවන් සාකච්ඡා කරන්න (ඉඟිය: නිරාවරණය වූ රිදී කම්බිය කටුක තත්ත්ව යටතේ ප්‍රතික්‍රියා කළ හැකි ය).</li><li>පිළියෙල කළ Ag/AgCl ඉලෙක්ට්‍රෝඩය භාවිතයෙන් ලෝහ/ලෝහ අයන ඉලෙක්ට්‍රෝඩවල විභව මනින්න.</li><li>ඇතුළත පිරවූ KCl ද්‍රාවණයේ සාන්ද්‍රණය නොවෙනස්ව තබා ගැනීමේ වැදගත්කම සාකච්ඡා කරන්න.</li><li>Ag/AgCl ඉලෙක්ට්‍රෝඩය තැනීමට සංතෘප්ත KCl වෙනුවට 3 mol dm⁻³ KCl ද්‍රාවණයක් භාවිත කළ හොත් ඉලෙක්ට්‍රෝඩ විභවයට කුමක් සිදු විය හැකි ද?</li><li>සම්මත Ag/AgCl ඉලෙක්ට්‍රෝඩයක් Zn/සින්ක් අයන ඉලෙක්ට්‍රෝඩයකට සම්බන්ධ කර සාදන විද්‍යුත් රසායනික කෝෂයක ඇනෝඩය, කැතෝඩය හා තුලිත සම්පූර්ණ ප්‍රතික්‍රියා ලියන්න.</li><li>එම කෝෂය සඳහා සම්පූර්ණ විද්‍යුත් රසායනික කෝෂ අංකනය ලියන්න.</li></ol>";
  }
})();
