/* Lumen Practicals · Chemistry · Experiments 33–36 (NIE A/L Chemistry Practical Handbook, Unit 12)
   33: Dynamic equilibrium Fe3+ + SCN- ⇌ [FeSCN]2+ and Le Chatelier's principle (concentration).
   34: Effect of temperature on 2NO2 ⇌ N2O4 (ΔH = −58 kJ mol-1).
   35: Acidic, basic or neutral nature of salt solutions by pH (universal indicator).
   36: Titration of Na2CO3 with HCl using phenolphthalein and methyl orange.

   Colours come from the chemistry: the [FeSCN]2+ fraction from the equilibrium, the NO2 colour from Kp(T)
   by van 't Hoff, indicator colours from the pH, and the titration pH from the full carbonate charge balance. */
(function () {
  "use strict";
  const PX = window.PX;
  const lerpHex = (a, b, k, T) => new T.Color(a).lerp(new T.Color(b), Math.max(0, Math.min(1, k)));
  const UI_COL = { 1: "#e01b24", 2: "#f2502b", 3: "#f77f27", 4: "#f9a825", 5: "#f6d32d", 6: "#c8d43c", 7: "#57b947", 8: "#2aa85d", 9: "#1d8f8a", 10: "#1d5fa8", 11: "#3a3fa8", 12: "#5a3a9a", 13: "#6a2a8a", 14: "#5a1f6e" };
  const uiColor = pH => { const a = Math.max(1, Math.min(14, Math.floor(pH))), b = Math.min(14, a + 1), k = pH - a; return "#" + new window.THREE.Color(UI_COL[a]).lerp(new window.THREE.Color(UI_COL[b]), Math.max(0, Math.min(1, k))).getHexString(); };

  /* ---------- test tubes, a rack and a dropper ---------- */
  function Glassware(B) {
    const T = B.T, st = B.st, kit = B.kit, scene = B.scene;
    function tube(x, z, name, h, labelUp) {
      h = h || 13;
      const g = new T.Group(); g.position.set(x, 1.2, z);
      const prof = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; prof.push(new T.Vector2(Math.sin(a) * .9, .9 - Math.cos(a) * .9)); }
      prof.push(new T.Vector2(.9, h), new T.Vector2(1.02, h + .1));
      const gl = new T.Mesh(new T.LatheGeometry(prof, 28), B.glassMat(.22)); gl.renderOrder = 7; g.add(gl);
      const mat = B.liquidMat(0xffffff, .0);
      const lp = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; lp.push(new T.Vector2(Math.sin(a) * .84, .9 - Math.cos(a) * .84)); }
      const liq = new T.Group();
      const cap = new T.Mesh(new T.LatheGeometry(lp, 24), mat); cap.renderOrder = 3; liq.add(cap);
      const body = new T.Mesh(new T.CylinderGeometry(.84, .84, 1, 24, 1, true), mat); body.renderOrder = 3; liq.add(body);
      const top = new T.Mesh(new T.CircleGeometry(.84, 24), mat); top.rotation.x = -Math.PI / 2; top.renderOrder = 4; liq.add(top);
      g.add(liq);
      const ppt = new T.Mesh(new T.SphereGeometry(.7, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new T.MeshStandardMaterial({ color: 0x8a3b12, roughness: .9, transparent: true, opacity: 0 })); ppt.position.y = .85; ppt.scale.y = .45; g.add(ppt);
      scene.add(g);
      const t = {
        g, h, level: 0, mat, ppt,
        set(level, color, op) {
          t.level = level; const on = level > .05; liq.visible = on;
          if (on) { const bh = Math.max(.001, level - .9); body.scale.y = bh; body.position.y = .9 + bh / 2; body.visible = level > .9; top.position.y = Math.max(.2, level); }
          if (color != null) mat.color.set(color); if (op != null) mat.opacity = op; st.invalidate();
        },
        mouth: () => new T.Vector3(g.position.x, g.position.y + h + .3, g.position.z)
      };
      if (name) t.label = st.label(name, new T.Vector3(x, h + 3.6 + (labelUp || 0), z), "tag");
      return t;
    }
    function rack(x, z, w) {
      const m = new T.MeshStandardMaterial({ color: 0xa87b4f, roughness: .7 });
      const g = new T.Group();
      const b = new T.Mesh(new T.BoxGeometry(w, .6, 4.6), m); b.position.set(x, .3, z); g.add(b);
      const t = new T.Mesh(new T.BoxGeometry(w, .5, 4.6), m); t.position.set(x, 7.4, z); g.add(t);
      [-1, 1].forEach(s => { const p = new T.Mesh(new T.BoxGeometry(.5, 7.2, 4.2), m); p.position.set(x + s * (w / 2 - .3), 3.8, z); g.add(p); });
      scene.add(g); return g;
    }
    function dropper(color) {
      const g = new T.Group();
      const gl = new T.Mesh(new T.CylinderGeometry(.18, .07, 5, 12), B.glassMat(.4)); gl.position.y = 2.5; g.add(gl);
      const liq = new T.Mesh(new T.CylinderGeometry(.13, .06, 2, 10), B.liquidMat(color, .7)); liq.position.y = 1.3; g.add(liq);
      const bulb = new T.Mesh(new T.SphereGeometry(.55, 14, 10), new T.MeshStandardMaterial({ color: 0x2b2f38, roughness: .6 })); bulb.scale.y = 1.5; bulb.position.y = 5.6; g.add(bulb);
      g.visible = false; scene.add(g); return g;
    }
    /** Move a dropper over a tube and let n drops fall; onDrop(i) after each. */
    async function drops(drp, t, n, color, onDrop) {
      const m = t.mouth(), home = new T.Vector3(m.x + 6, m.y + 8, m.z);
      drp.visible = true; drp.position.copy(home);
      await st.tween(600, k => drp.position.lerpVectors(home, new T.Vector3(m.x, m.y + 2.2, m.z), k));
      const drop = new T.Mesh(new T.SphereGeometry(.16, 10, 8), B.liquidMat(color, .9)); drop.renderOrder = 5; scene.add(drop);
      for (let i = 0; i < n; i++) {
        drop.visible = true;
        await st.tween(220, k => { drop.position.set(m.x, m.y + 2.1 - k * (m.y + 2.1 - t.g.position.y - Math.max(.5, t.level)), m.z); }, k => k * k);
        drop.visible = false; if (onDrop) onDrop(i);
      }
      kit.dispose(drop);
      await st.tween(500, k => drp.position.lerpVectors(new T.Vector3(m.x, m.y + 2.2, m.z), home, k));
      drp.visible = false;
    }
    return { tube, rack, dropper, drops };
  }
  PX.glassware = Glassware;                                  // shared with px-chem7.js
  function setupCam(ctx, views, first) {
    const st = ctx.stage, o = st.orbit;
    o.minDist = 8; o.maxDist = 120; o.panLimit = 30; Object.assign(o, views[first]); o.target.copy(views[first].target); o.apply();
    st.panCenter = views[first].target.clone();
    const fly = k => { ctx.setViewBtn(k); return st.fly(views[k]); };
    return fly;
  }
  const quiz = (id, q, opts) => '<div class="px-step" style="gap:8px"><b style="font:700 .9rem/1.5 var(--px-si)">' + q + '</b><div class="px-chips">' + opts.map((o, i) => '<button type="button" class="px-chip" data-q="' + id + ":" + i + '">' + o + "</button>").join("") + "</div></div>";

  /* ============================================================
     33 Fe3+ + SCN- ⇌ [FeSCN]2+
     ============================================================ */
  PX.register({ id: "eq33", guide: guide33, build: build33 });

  function build33(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, G = Glassware(B), ui = PX.ui;
    const K = 138;                                                  // equilibrium constant (dm3 mol-1)
    const fracRed = (fe, scn) => { const a = K, b = -(K * (fe + scn) + 1), c = K * fe * scn; const x = (-b - Math.sqrt(b * b - 4 * a * c)) / (2 * a); return x; };
    // colour from the amount of [FeSCN]2+ compared with the starting mixture: less -> yellow, the same -> orange, more -> blood red
    let x0 = 0;
    const colorOf = (fe, scn, oh) => {
      const k = fracRed(fe, scn) / (x0 || fracRed(fe, scn));
      const c = k < 1 ? lerpHex(0xf2cf3a, 0xec7a1c, Math.pow(k, .7), T) : lerpHex(0xec7a1c, 0x9c0a16, Math.min(1, (k - 1) / .7), T);
      return oh ? c.lerp(new T.Color(0xf0d75a), .5) : c;
    };
    G.rack(-2, 2, 22);
    const tubes = [1, 2, 3, 4].map((n, i) => G.tube(-9.5 + i * 5, 2, String(n)));
    const bk = B.beaker(14, 2, 2.6, 7, "මිශ්‍රණය");
    bk.g.userData.lip = new T.Vector3(-2.7, 7.2, 0); bk.g.userData.tilt = [.25, 1.25, 1.7]; bk.g.userData.label = bk.label;
    const cFe = B.cylinder(22, -3, 0xf6e7a6, "Fe³⁺", 20.4), cS = B.cylinder(26.5, -3, 0xf4f7ff, "SCN⁻", 22.4), cW = B.cylinder(31, -3, 0xdff1ff, "ජලය", 20.4);
    const dNa = G.dropper(0xf4f7ff), dFe = G.dropper(0xf6e7a6), dS = G.dropper(0xf4f7ff);
    const fly = setupCam(ctx, { bench: { theta: .3, phi: 1.08, dist: st.camera.aspect < .9 ? 62 : 54, target: new T.Vector3(10, 7, 0) }, tubes: { theta: .1, phi: 1.25, dist: 30, target: new T.Vector3(-2, 7, 2) } }, "bench");
    ctx.views([["bench", "මේසය"], ["tubes", "පරීක්ෂා නළ"]], "bench", k => fly(k));

    const base = { fe: 1.25e-3, scn: 4.2e-4 };                      // mol dm-3 in the diluted mixture
    x0 = fracRed(base.fe, base.scn);
    const state = [Object.assign({}, base), Object.assign({}, base), Object.assign({}, base), Object.assign({}, base)];
    const obs = PX.store.get("px-eq33-obs", {});
    let step = 1, busy = false;
    const COLNAMES = { orange: "තැඹිලි", yellow: "ලා කහ (දුඹුරු අවක්ෂේපයක් සමඟ)", red: "තද රතු (ලේ රතු)" };
    const QUESTIONS = {
      2: ["NaOH එක් කළ විට සමතුලිතතාවේ පිහිටීම විස්ථාපනය වූයේ කුමන දිශාවට ද?", ["වමට (Fe³⁺ + SCN⁻ දෙසට)", "දකුණට ([FeSCN]²⁺ දෙසට)", "වෙනසක් නැත"], 0, "OH⁻ අයන Fe³⁺ සමඟ Fe(OH)₃ අවක්ෂේපය සාදන නිසා [Fe³⁺] අඩු වේ. ලෙ ෂැටලියේ මූලධර්මයට අනුව එම අඩුව පියවීමට සමතුලිතතාව වමට විස්ථාපනය වේ; වර්ණය ලා කහ වේ."],
      3: ["Fe³⁺ එක් කළ විට සමතුලිතතාව විස්ථාපනය වූයේ කුමන දිශාවට ද?", ["වමට", "දකුණට ([FeSCN]²⁺ දෙසට)", "වෙනසක් නැත"], 1, "[Fe³⁺] වැඩි වූ විට එම වෙනස අඩු කිරීමට සමතුලිතතාව දකුණට විස්ථාපනය වී [FeSCN]²⁺ වැඩිපුර සෑදේ; වර්ණය තද රතු වේ."],
      4: ["SCN⁻ එක් කළ විට සමතුලිතතාව විස්ථාපනය වූයේ කුමන දිශාවට ද?", ["වමට", "දකුණට ([FeSCN]²⁺ දෙසට)", "වෙනසක් නැත"], 1, "[SCN⁻] වැඩි වූ විට සමතුලිතතාව දකුණට විස්ථාපනය වී [FeSCN]²⁺ වැඩිපුර සෑදේ; වර්ණය තද රතු වේ. K_c නියතව පවතී."]
    };
    const answered = {};
    function paint(i) { const s = state[i]; tubes[i].set(tubes[i].level, colorOf(s.fe, s.scn, s.oh), .62); tubes[i].ppt.material.opacity = s.oh ? .85 : 0; }
    function table() {
      const row = n => { const o = obs[n] || {}; return "<tr><td>" + n + (n === 1 ? " (පාලක)" : "") + "</td><td>" + (o.oh || (n === 1 ? COLNAMES.orange : "")) + "</td><td>" + (o.fe || (n === 1 ? COLNAMES.orange : "")) + "</td><td>" + (o.scn || (n === 1 ? COLNAMES.orange : "")) + "</td></tr>"; };
      return '<div class="px-tbl"><h4>නිරීක්ෂණ</h4><div class="px-tw"><table><thead><tr><th>නළය</th><th>NaOH එක් කළ පසු</th><th>Fe³⁺ එක් කළ පසු</th><th>SCN⁻ එක් කළ පසු</th></tr></thead><tbody>' + [1, 2, 3, 4].map(row).join("") + "</tbody></table></div></div>";
    }
    function render() {
      let h = "";
      const TOTAL = 4;
      if (step === 1) h = ui.step(1, TOTAL, "සමතුලිත මිශ්‍රණය සකස් කිරීම", "Fe³⁺ ද්‍රාවණය 2 cm³ හා තයෝසයනේට් ද්‍රාවණය 2 cm³ පරීක්ෂා නළයකට එක් කර හොඳින් මිශ්‍ර කරන්න. ලා තැඹිලි පැහැති ද්‍රාවණයක් ලැබෙන තෙක් සුදුසු ලෙස තනුක කරන්න.",
        '<p class="px-tip">Fe³⁺(aq) (ලා කහ) + SCN⁻(aq) ⇌ [FeSCN]²⁺(aq) (ලේ රතු)</p><div class="px-row"><button type="button" class="px-btn pri wide" id="pxMix"' + (busy ? " disabled" : "") + ">මිශ්‍ර කර තනුක කරන්න</button></div>");
      else if (step === 2) h = ui.step(2, TOTAL, "නළ හතරකට බෙදීම", "සකස් කළ ද්‍රාවණය පරීක්ෂා නළ හතරකට බෙදන්න. පළමු නළය වෙනස් නොකර පාලකය ලෙස තබා ගන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxSplit"' + (busy ? " disabled" : "") + ">නළ හතරට බෙදන්න</button></div>");
      else if (step === 3) {
        const todo = [2, 3, 4].find(n => !answered[n]);
        const names = { 2: ["NaOH බිංදු 10ක්", "#pxOH"], 3: ["Fe(NO₃)₃ බිංදු 10ක්", "#pxFe"], 4: ["KSCN බිංදු 10ක්", "#pxSCN"] };
        h = ui.step(3, TOTAL, "ආතතියක් යෙදීම", "දෙවන නළයට සෝඩියම් හයිඩ්‍රොක්සයිඩ් බිංදු 10ක්, තුන්වන නළයට Fe(NO₃)₃ බිංදු 10ක් හා හතරවන නළයට KSCN බිංදු 10ක් එක් කර නිරීක්ෂණ සටහන් කරන්න. එක් එක් අවස්ථාවේ දී පාලක නළය සමඟ සසඳන්න.",
          (todo ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="' + names[todo][1].slice(1) + '"' + (busy ? " disabled" : "") + ">නළය " + todo + " ට " + names[todo][0] + " එක් කරන්න</button></div>" : "") +
          (todo && obs[todo] && !answered[todo] ? quiz(todo, QUESTIONS[todo][0], QUESTIONS[todo][1]) : "") +
          Object.keys(answered).map(n => '<p class="px-tip">' + (answered[n].ok ? "✓ " : "✗ ") + QUESTIONS[n][3] + "</p>").join(""));
      } else h = ui.step(4, TOTAL, "සාකච්ඡාව", "ලෙ ෂැටලියේ මූලධර්මය: “සමතුලිතතාවේ පවතින පද්ධතියකට ආතතියක් යෙදූ විට, එම ආතතිය සමනය වන පරිදි පද්ධතිය ප්‍රතික්‍රියා කරයි.” සාන්ද්‍රණ වෙනස් කිරීමෙන් සමතුලිතතාවේ පිහිටීම වෙනස් වුව ද K_c නොවෙනස්ව පවතී.",
        Object.keys(answered).map(n => '<p class="px-tip">' + (answered[n].ok ? "✓ " : "✗ ") + QUESTIONS[n][3] + "</p>").join("") + '<div class="px-row"><button type="button" class="px-btn wide" id="pxAgain">නැවත කරන්න</button></div>');
      ctx.pane.innerHTML = h + table(); wire();
    }
    function wire() {
      const pane = ctx.pane, on = (id, fn) => { const b = pane.querySelector(id); if (b) b.onclick = fn; };
      on("#pxMix", async () => {
        busy = true; render(); fly("bench");
        await B.pour(cFe, bk, 2, 0xf6e7a6, null, true); bk.color(0xf6e7a6, .55);
        await B.pour(cS, bk, 2, 0xf4f7ff, null, true); bk.color(0x8d0c18, .8);
        await B.pour(cW, bk, 20, 0xdff1ff, k => bk.color(lerpHex(0x8d0c18, colorOf(base.fe, base.scn), k, T), .8 - .2 * k), true);
        busy = false; step = 2; render();
      });
      on("#pxSplit", async () => {
        busy = true; render(); fly("tubes");
        for (let i = 0; i < 4; i++) {
          const t = tubes[i], v = bk.vol;
          const into = { mouth: t.mouth, vol: 0, r: .84, set() {} };      // the pour helper's view of a test tube
          await B.pour(bk.g, into, 0, 0xf2a35a, k => { bk.set(v - 5.5 * k); t.set(7 * k, colorOf(base.fe, base.scn), .62); }, true);
        }
        bk.set(0); busy = false; step = 3; render();
      });
      const add = async (n, drp, col, change, key, name) => {
        busy = true; render(); fly("tubes");
        await G.drops(drp, tubes[n - 1], 10, col, i => { change(state[n - 1], (i + 1) / 10); paint(n - 1); });
        obs[n] = obs[n] || {}; obs[n][key] = name; PX.store.set("px-eq33-obs", obs);
        busy = false; render();
      };
      on("#pxOH", () => add(2, dNa, 0xf4f7ff, (s, k) => { s.fe = base.fe * (1 - .92 * k); s.oh = k > .3; }, "oh", COLNAMES.yellow));
      on("#pxFe", () => add(3, dFe, 0xf6e7a6, (s, k) => { s.fe = base.fe * (1 + 5 * k); }, "fe", COLNAMES.red));
      on("#pxSCN", () => add(4, dS, 0xf4f7ff, (s, k) => { s.scn = base.scn * (1 + 5 * k); }, "scn", COLNAMES.red));
      pane.querySelectorAll("[data-q]").forEach(b => b.onclick = () => {
        const [n, i] = b.dataset.q.split(":").map(Number);
        answered[n] = { ok: i === QUESTIONS[n][2] };
        if (Object.keys(answered).length === 3) step = 4;
        render();
      });
      on("#pxAgain", () => { for (const k in obs) delete obs[k]; PX.store.set("px-eq33-obs", obs); for (const k in answered) delete answered[k]; state.forEach(s => Object.assign(s, base, { oh: false })); tubes.forEach(t => { t.set(0); t.ppt.material.opacity = 0; }); bk.set(0); step = 1; fly("bench"); render(); });
    }
    tubes.forEach(t => t.set(0)); render();
    return { dispose() {} };
  }

  /* ============================================================
     34 2NO2 ⇌ N2O4 and temperature
     ============================================================ */
  PX.register({ id: "no2_34", guide: guide34, build: build34 });

  function build34(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, G = Glassware(B), ui = PX.ui, kit = B.kit;
    // fraction of NO2 at temperature T (K) for 0.30 atm of "NO2 equivalent": Kp(298) = 6.8 atm-1, ΔH = −57.2 kJ
    const pNO2 = TK => { const Kp = 6.8 * Math.exp(57200 / 8.314 * (1 / TK - 1 / 298)), P0 = .3; return (-1 + Math.sqrt(1 + 8 * Kp * P0)) / (4 * Kp); };
    const brown = k => lerpHex(0xf1dcc4, 0x6e2a08, Math.min(1, k * 1.35), T);   // NO2 is a clearly brown gas
    // fume cupboard
    const fc = new T.Group(); B.scene.add(fc);
    const back = new T.Mesh(new T.BoxGeometry(26, 26, .6), new T.MeshStandardMaterial({ color: 0xdfe3e8, roughness: .8 })); back.position.set(-12, 13, -9); fc.add(back);
    const glassF = new T.Mesh(new T.PlaneGeometry(26, 14), B.glassMat(.12)); glassF.position.set(-12, 19, 4); glassF.renderOrder = 8; fc.add(glassF);
    const lblF = st.label("ධූම කුටීරය", new T.Vector3(-12, 27, -8), "tag");
    // generator: boiling tube with Cu turnings and conc. HNO3, delivery tube
    const gen = G.tube(-18, -2, "Cu + සාන්ද්‍ර HNO₃", 15);
    const cu = new T.Group(); for (let i = 0; i < 18; i++) { const p = new T.Mesh(new T.DodecahedronGeometry(.18 + Math.random() * .12), new T.MeshStandardMaterial({ color: 0xb8673a, metalness: .8, roughness: .35 })); p.position.set((Math.random() - .5) * 1.1, .4 + Math.random() * .8, (Math.random() - .5) * 1.1); cu.add(p); } gen.g.add(cu);
    const stopper = new T.Mesh(new T.CylinderGeometry(1.15, .95, 1.6, 16), new T.MeshStandardMaterial({ color: 0x5b2a1a, roughness: .85 })); stopper.position.set(0, 15.6, 0); stopper.visible = false; gen.g.add(stopper);
    const dt = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-18, 17.8, -2), new T.Vector3(-18, 21, -2), new T.Vector3(-12, 21.5, -2), new T.Vector3(-7, 18, 0)]), 40, .18, 8), B.glassMat(.45)); dt.visible = false; dt.renderOrder = 7; B.scene.add(dt);
    const gasTubes = [0, 1, 2].map(i => G.tube(-7 + i * 3.4, 0, null, 13));
    gasTubes.forEach(t => { t.mat.roughness = 1; t.mat.envMapIntensity = .15; t.mat.needsUpdate = true; });   // a gas: matte colour, no glassy shine
    G.rack(-3.6, 0, 13);
    const corks = gasTubes.map(t => { const c = new T.Mesh(new T.CylinderGeometry(1.1, .9, 1.4, 14), new T.MeshStandardMaterial({ color: 0xc28a52, roughness: .8 })); c.position.set(0, 13.5, 0); c.visible = false; t.g.add(c); return c; });
    // three beakers: ice water, room temperature, hot water
    const temps = [276, 300, 343];
    const bks = [["අයිස් ජලය", 0xd6f0ff], ["කාමර උෂ්ණත්වය", 0xe2f2ff], ["උණු ජලය", 0xffe9d8]].map(([n, c], i) => { const b = B.beaker(12 + i * 8, 3, 3, 10, n); b.set(110); b.color(c, .35); return b; });
    const ice = new T.Group(); for (let i = 0; i < 6; i++) { const cube = new T.Mesh(new T.BoxGeometry(.9, .9, .9), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .6, roughness: .1, depthWrite: false })); cube.position.set(12 + (Math.random() - .5) * 3, 3.6 + Math.random() * .4, 3 + (Math.random() - .5) * 3); cube.rotation.set(Math.random(), Math.random(), 0); ice.add(cube); } B.scene.add(ice);
    const steam = new T.Group(); B.scene.add(steam);
    const steamTex = kit.canvasTex(64, 64, (g, W) => { const r = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); r.addColorStop(0, "rgba(255,255,255,.55)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, W, W); });
    for (let i = 0; i < 5; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false })); s.scale.set(3, 3, 1); s.userData.ph = Math.random(); steam.add(s); }
    const fly = setupCam(ctx, { bench: { theta: .25, phi: 1.1, dist: st.camera.aspect < .9 ? 66 : 56, target: new T.Vector3(4, 9, 0) }, baths: { theta: .1, phi: 1.3, dist: 32, target: new T.Vector3(20, 6, 3) } }, "bench");
    ctx.views([["bench", "මේසය"], ["baths", "ජල තාපක"]], "bench", k => fly(k));

    let step = 1, busy = false, inBath = false;
    const cur = [0, 0, 0];                                         // colour intensity in each tube (0..1)
    const k298 = pNO2(298) / .3;
    st.tick(dt2 => {
      const s = dt2 / 1000;
      steam.children.forEach((sp, i) => { sp.userData.ph = (sp.userData.ph + s * .25) % 1; sp.position.set(28 + Math.sin(i * 2) * 1.2, 11 + sp.userData.ph * 6, 3 + Math.cos(i) * 1); sp.material.opacity = (1 - sp.userData.ph) * .8; });
      if (inBath) gasTubes.forEach((t, i) => { const target = pNO2(temps[i]) / .3 / k298 * .62; cur[i] += (target - cur[i]) * Math.min(1, s * .7); t.set(13, brown(cur[i]), .3 + .65 * Math.min(1, cur[i] * 1.2)); });
      return true;
    });
    const answered = {};
    const Q = [["අයිස් ජලයේ දී ගැස්වල වර්ණය හා සමතුලිතතාව?", ["ලා වේ · දකුණට (N₂O₄)", "තද වේ · වමට (NO₂)"], 0],
      ["උණු ජලයේ දී ගැස්වල වර්ණය හා සමතුලිතතාව?", ["ලා වේ · දකුණට (N₂O₄)", "තද වේ · වමට (NO₂)"], 1]];
    function render() {
      let h = "";
      const TOTAL = 3;
      if (step === 1) h = ui.step(1, TOTAL, "NO₂ වායුව සාදා එකතු කිරීම", "බොයිලිං නළයකට Cu ගැටිති 5 g පමණ දමා සාන්ද්‍ර HNO₃ 5 cm³ පමණ එක් කරන්න. වහාම නිර්ගම නළය සම්බන්ධ කර, පිට වන වායුව එකම වර්ණ තීව්‍රතාවක් ලැබෙන සේ සමාන පරීක්ෂා නළ තුනකට එකතු කර රබර් ඇබවලින් තදින් වසන්න.",
        '<p class="px-tip">⚠ සාන්ද්‍ර HNO₃ ඉතා දාහකයි; NO₂ විෂ වායුවකි. මෙය ධූම කුටීරයක් තුළ පමණක් කරන්න.</p><div class="px-row"><button type="button" class="px-btn pri wide" id="pxGen"' + (busy ? " disabled" : "") + ">වායුව සාදා නළ තුනට එකතු කරන්න</button></div>");
      else if (step === 2) h = ui.step(2, TOTAL, "උෂ්ණත්ව තුනක තැබීම", "NO₂/N₂O₄ නළ එකක් බැගින් සීතල ජලය, කාමර උෂ්ණත්වයේ ජලය හා උණු ජලය සහිත බීකරවල තබන්න. කාමර උෂ්ණත්වයේ ඇති නළය සමඟ සසඳමින් වර්ණ තීව්‍රතාවේ වෙනස නිරීක්ෂණය කරන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxBath"' + (busy ? " disabled" : "") + ">නළ ජල තාපකවල තබන්න</button></div>");
      else h = ui.step(3, TOTAL, "නිරීක්ෂණ හා අර්ථකථනය", "2NO₂(g) (දුඹුරු) ⇌ N₂O₄(g) (අවර්ණ) ΔH = −58 kJ mol⁻¹. ඉදිරි ප්‍රතික්‍රියාව තාපදායක වේ. උෂ්ණත්වය වැඩි කළ විට තාපාවශෝෂක (ප්‍රතිවර්ත) ප්‍රතික්‍රියාව වාසිදායක වන අතර, උෂ්ණත්වය අඩු කළ විට තාපදායක ප්‍රතික්‍රියාව වාසිදායක වේ.",
        Q.map((q, i) => answered[i] ? '<p class="px-tip">' + (answered[i] ? (answered[i].ok ? "✓ " : "✗ ") : "") + q[0] + " → " + q[1][q[2]] + "</p>" : quiz(i, q[0], q[1])).join("") +
        '<div class="px-readout">' + ["අයිස් ජලය", "කාමර උෂ්ණත්වය", "උණු ජලය"].map((n, i) => "<div><small>" + n + " (" + (temps[i] - 273) + " °C)</small><b>" + (i === 0 ? "ලා දුඹුරු" : i === 1 ? "දුඹුරු" : "තද දුඹුරු") + "</b></div>").join("") + "</div>");
      ctx.pane.innerHTML = h; wire();
    }
    function wire() {
      const pane = ctx.pane, on = (id, fn) => { const b = pane.querySelector(id); if (b) b.onclick = fn; };
      on("#pxGen", async () => {
        busy = true; render(); fly("bench");
        gen.set(4, 0x6fa36a, .5);
        stopper.visible = true; dt.visible = true;
        // the reaction: the acid turns green-blue, brown gas fills the generator and then the tubes
        await st.tween(1600, k => { gen.mat.color.copy(lerpHex(0xeaf6ff, 0x3f8f72, k, T)); cu.scale.setScalar(1 - .25 * k); });
        for (let i = 0; i < 3; i++) await st.tween(1100, k => { gasTubes[i].set(13, brown(.62 * k), .3 + .48 * k); });
        corks.forEach(c => c.visible = true); dt.visible = false;
        cur.fill(.62); busy = false; step = 2; render();
      });
      on("#pxBath", async () => {
        busy = true; render(); fly("baths");
        for (let i = 0; i < 3; i++) {
          const t = gasTubes[i], from = t.g.position.clone(), to = new T.Vector3(12 + i * 8, 1.6, 3);
          await st.tween(900, k => { t.g.position.lerpVectors(from, to, k); t.g.position.y += Math.sin(k * Math.PI) * 10; });
        }
        inBath = true; busy = false; step = 3; render();
      });
      pane.querySelectorAll("[data-q]").forEach(b => b.onclick = () => { const [n, i] = b.dataset.q.split(":").map(Number); answered[n] = { ok: i === Q[n][2] }; render(); });
    }
    gasTubes.forEach(t => t.set(13, 0xf6efe6, 0)); render();
    return { dispose() {} };
  }

  /* ============================================================
     35 pH of salt solutions
     ============================================================ */
  const SALTS = [["NaCl", 7.0, "neutral"], ["CH₃COONa", 8.8, "basic"], ["CH₃COONH₄", 7.0, "neutral"], ["NH₄Cl", 5.0, "acidic"], ["ZnCl₂", 5.5, "acidic"], ["AlCl₃", 3.3, "acidic"], ["MgSO₄", 6.6, "neutral"], ["ජලය", 6.5, "neutral"]];
  const NATURE = { acidic: "ආම්ලික", basic: "භාස්මික", neutral: "උදාසීන" };
  PX.register({ id: "ph35", guide: guide35, build: build35 });

  function build35(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, G = Glassware(B), ui = PX.ui;
    G.rack(0, 2, 40);
    const tubes = SALTS.map((s, i) => G.tube(-17 + i * 4.85, 2, s[0], 13, i % 2 ? 3.4 : 0));   // labels staggered so neighbours never overlap
    const paper = new T.Mesh(new T.PlaneGeometry(42, 16), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .9 })); paper.position.set(0, 9, -1.4); B.scene.add(paper);
    const drp = G.dropper(0x57b947);
    const fly = setupCam(ctx, { rack: { theta: 0, phi: 1.36, dist: st.camera.aspect < .9 ? 57 : 42, target: new T.Vector3(0, 9, 2) } }, "rack");
    ctx.views([["rack", "පරීක්ෂා නළ"]], "rack", k => fly(k));
    let step = 1, busy = false, sel = 0;
    const picks = PX.store.get("px-ph35", {});
    function render() {
      let h = "";
      const TOTAL = 3;
      if (step === 1) h = ui.step(1, TOTAL, "ලවණ ද්‍රාවණ සකස් කිරීම", "එක් එක් ලවණයෙන් 0.5 g පමණ කිරා, පිරිසිදු පරීක්ෂා නළවලට වෙන වෙනම දමා ආසුත ජලය 10 cm³ බැගින් දිය කරන්න. වෙනත් නළයකට ආසුත ජලය 10 cm³ පමණක් දමන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxDis"' + (busy ? " disabled" : "") + ">ලවණ දිය කරන්න</button></div>");
      else if (step === 2) h = ui.step(2, TOTAL, "සාර්වත්‍රික දර්ශකය එක් කිරීම", "එක් එක් නළයට සාර්වත්‍රික දර්ශක බිංදු 2ක් එක් කරන්න. වර්ණ පැහැදිලිව නිරීක්ෂණය කිරීමට නළ පිටුපසින් සුදු කඩදාසියක් තබා ඇත.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxInd"' + (busy ? " disabled" : "") + ">දර්ශකය එක් කරන්න</button></div>");
      else {
        const s = SALTS[sel], p = picks[sel];
        h = ui.step(3, TOTAL, "දළ pH අගය හා වර්ගීකරණය", "නළයක් තෝරා, එහි වර්ණය වර්ණ කේතය සමඟ සසඳා දළ pH අගය තෝරන්න. ඉන් පසු ලවණය ආම්ලික, භාස්මික හෝ උදාසීන ලෙස වර්ගීකරණය කරන්න.",
          '<div class="px-chips">' + SALTS.map((x, i) => '<button type="button" class="px-chip" data-t="' + i + '" aria-pressed="' + (i === sel) + '">' + x[0] + (picks[i] && picks[i].nat ? '<span class="ok">✓</span>' : "") + "</button>").join("") + "</div>" +
          '<div style="display:flex;align-items:center;gap:10px"><span style="width:42px;height:42px;border-radius:12px;border:1px solid var(--line-strong);background:' + uiColor(s[1]) + '"></span><b style="font:700 .9rem var(--px-si)">' + s[0] + " ද්‍රාවණයේ වර්ණය</b></div>" +
          '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px">' + Array.from({ length: 14 }, (_, i) => '<button type="button" data-ph="' + (i + 1) + '" style="border:' + (p && p.ph === i + 1 ? "3px solid var(--ink)" : "1px solid rgba(0,0,0,.15)") + ";border-radius:10px;padding:8px 0;background:" + UI_COL[i + 1] + ';color:#fff;font:800 .82rem system-ui;cursor:pointer;text-shadow:0 1px 2px rgba(0,0,0,.4)">' + (i + 1) + "</button>").join("") + "</div>" +
          (p && p.ph ? '<div class="px-chips">' + ["acidic", "neutral", "basic"].map(n => '<button type="button" class="px-chip" data-n="' + n + '" aria-pressed="' + (p.nat === n) + '">' + NATURE[n] + "</button>").join("") + "</div>" : "") +
          (p && p.nat ? '<p class="px-tip ' + (p.nat === s[2] ? "px-good" : "") + '">' + (p.nat === s[2] ? "✓ නිවැරදියි. " : "✗ නැවත සලකා බලන්න. ") + explain(sel) + "</p>" : ""));
      }
      ctx.pane.innerHTML = h + table(); wire();
      tubes.forEach((t, i) => { t.g.position.y = 1.2 + (step === 3 && i === sel ? 1.6 : 0); if (t.label) t.label.pos.y = 13 + 3.6 + (i % 2 ? 3.4 : 0) + (step === 3 && i === sel ? 1.6 : 0); });   // the tube being judged stands up
      st.invalidate();
    }
    function explain(i) {
      return ["ප්‍රබල අම්ලයක් (HCl) හා ප්‍රබල භස්මයක් (NaOH) අතර ලවණයකි; අයන ජලවිච්ඡේදනය නොවේ.", "දුබල අම්ලයක් (CH₃COOH) හා ප්‍රබල භස්මයක ලවණයකි; CH₃COO⁻ ජලවිච්ඡේදනයෙන් OH⁻ සෑදේ.", "දුබල අම්ලයක් හා දුබල භස්මයක ලවණයකි; අයන දෙකම සමාන ලෙස ජලවිච්ඡේදනය වේ.", "ප්‍රබල අම්ලයක් හා දුබල භස්මයක (NH₃) ලවණයකි; NH₄⁺ ජලවිච්ඡේදනයෙන් H₃O⁺ සෑදේ.", "Zn²⁺ සජලීය අයනය ජලවිච්ඡේදනයෙන් H₃O⁺ නිකුත් කරයි.", "කුඩා, ඉහළ ආරෝපණ Al³⁺ අයනය ප්‍රබල ලෙස ජලවිච්ඡේදනය වී H₃O⁺ සාදයි.", "Mg²⁺ ඉතා සුළු වශයෙන් ජලවිච්ඡේදනය වේ; ද්‍රාවණය ආසන්න වශයෙන් උදාසීන ය.", "ආසුත ජලයේ දියවූ CO₂ නිසා pH 7 ට මඳක් අඩු විය හැකි ය."][i];
    }
    function table() {
      return '<div class="px-tbl"><h4>නිරීක්ෂණ</h4><div class="px-tw"><table><thead><tr><th>ලවණ ද්‍රාවණය</th><th>දළ pH</th><th>ස්වභාවය</th></tr></thead><tbody>' +
        SALTS.map((s, i) => { const p = picks[i] || {}; return "<tr><td>" + s[0] + "</td><td>" + (p.ph || "") + "</td><td>" + (p.nat ? NATURE[p.nat] + (p.nat === s[2] ? " ✓" : " ✗") : "") + "</td></tr>"; }).join("") + "</tbody></table></div></div>";
    }
    function wire() {
      const pane = ctx.pane, on = (id, fn) => { const b = pane.querySelector(id); if (b) b.onclick = fn; };
      on("#pxDis", async () => { busy = true; render(); await st.tween(1600, k => tubes.forEach((t, i) => t.set(6 * Math.min(1, k * 1.6 - i * .08), 0xf2f7ff, .32))); busy = false; step = 2; render(); });
      on("#pxInd", async () => {
        busy = true; render();
        for (let i = 0; i < tubes.length; i++) { await G.drops(drp, tubes[i], 2, 0x57b947, () => {}); await st.tween(350, k => tubes[i].set(6, lerpHex(0xf2f7ff, uiColor(SALTS[i][1]), k, T), .32 + .45 * k)); }
        busy = false; step = 3; render();
      });
      pane.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { sel = +b.dataset.t; render(); });
      pane.querySelectorAll("[data-ph]").forEach(b => b.onclick = () => { picks[sel] = { ph: +b.dataset.ph }; PX.store.set("px-ph35", picks); render(); });
      pane.querySelectorAll("[data-n]").forEach(b => b.onclick = () => { picks[sel].nat = b.dataset.n; PX.store.set("px-ph35", picks); render(); });
    }
    tubes.forEach(t => t.set(0)); render();
    return { dispose() {} };
  }

  /* ============================================================
     36 Na2CO3 + HCl titration with two indicators
     ============================================================ */
  PX.register({ id: "tit36", guide: guide36, build: build36 });

  function build36(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, G = Glassware(B), ui = PX.ui, kit = B.kit;
    const Ka1 = 4.45e-7, Ka2 = 4.69e-11, Kw = 1e-14, cHCl = .100;
    let mass = PX.store.get("px-tit36-m", null); if (!mass) { mass = .2 + Math.random() * .02; PX.store.set("px-tit36-m", mass); }
    const n0 = mass / 105.99 * 50 / 250;                           // mol Na2CO3 in the 50.00 cm3 aliquot
    /** pH after va cm3 of HCl, from the charge balance (CO2 kept in solution unless warmed off). */
    function pH(va, co2Lost) {
      const V = (50 + va) / 1000, nH = cHCl * va / 1000;
      let Ct = n0 / V, Na = 2 * n0 / V, Cl = nH / V;
      if (co2Lost) Ct = Math.max(0, Ct - Math.max(0, nH - n0) / V * .9);
      const f = h => { const d = h * h + Ka1 * h + Ka1 * Ka2, a1 = Ka1 * h / d, a2 = Ka1 * Ka2 / d; return h + Na - Kw / h - Cl - Ct * (a1 + 2 * a2); };
      let lo = 0, hi = 14;
      for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f(Math.pow(10, -m)) > 0) lo = m; else hi = m; }
      return (lo + hi) / 2;
    }
    // burette on a stand over a conical flask on a white tile
    const stand = new T.Group(); B.scene.add(stand);
    const sb = new T.Mesh(new T.BoxGeometry(14, .8, 11), new T.MeshStandardMaterial({ color: 0x2b3038, roughness: .5 })); sb.position.set(-2.2, .4, 0); stand.add(sb);
    const rod = new T.Mesh(new T.CylinderGeometry(.45, .45, 64, 14), new T.MeshStandardMaterial({ color: 0x9aa3ad, metalness: .85, roughness: .3 })); rod.position.set(-6.8, 32.8, 0); stand.add(rod);
    [21, 61].forEach(y => { const c = new T.Mesh(new T.BoxGeometry(6, .6, .6), rod.material); c.position.set(-3.8, y, 0); stand.add(c); });
    const tile = new T.Mesh(new T.BoxGeometry(9, .4, 9), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .4 })); tile.position.set(0, 1, 0); B.scene.add(tile);
    const BURH = 44, by0 = 16;                                     // burette: 50 cm3 over ~36 cm of scale
    const bur = new T.Group(); bur.position.set(0, by0, 0); B.scene.add(bur);
    const bGlass = new T.Mesh(new T.CylinderGeometry(.6, .6, BURH, 16, 1, true), B.glassMat(.3)); bGlass.position.y = BURH / 2 + 3; bGlass.renderOrder = 7; bur.add(bGlass);
    const bTip = new T.Mesh(new T.CylinderGeometry(.6, .1, 3, 14), B.glassMat(.35)); bTip.position.y = 1.5; bur.add(bTip);
    const tap = new T.Mesh(new T.BoxGeometry(1.6, .35, .35), new T.MeshStandardMaterial({ color: 0x1e40af, roughness: .4 })); tap.position.set(0, 2.6, .5); bur.add(tap);
    const bScaleTex = kit.canvasTex(128, 1024, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = "rgba(10,15,30,.9)"; for (let i = 0; i <= 500; i++) { const y = 10 + i * (h - 20) / 500, l = i % 10 === 0 ? 50 : i % 5 === 0 ? 34 : 18; g.fillRect(0, y, l, i % 10 === 0 ? 3 : 1.5); if (i % 10 === 0) { g.font = "bold 26px sans-serif"; g.fillText(String(i / 10), 58, y + 9); } } });
    const bScale = new T.Mesh(new T.CylinderGeometry(.61, .61, 36, 16, 1, true, -0.55, 1.1), new T.MeshBasicMaterial({ map: bScaleTex, transparent: true, depthWrite: false })); bScale.position.y = 5 + 36 / 2 + 2; bScale.renderOrder = 8; bur.add(bScale);
    const bLiq = new T.Mesh(new T.CylinderGeometry(.54, .54, 1, 14), B.liquidMat(0xeaf6ff, .35)); bLiq.renderOrder = 3; bur.add(bLiq);
    const TOP_Y = 7 + 36;                                          // the 0.00 mark
    const yOfReading = r => TOP_Y - r / 50 * 36;
    // conical flask
    const flask = new T.Group(); flask.position.set(0, 1.2, 0); B.scene.add(flask);
    const fprof = [[0, .05], [3.6, .05], [3.8, .4], [1.3, 7.2], [1.3, 9.6], [1.5, 9.8]].map(p => new T.Vector2(p[0], p[1]));
    const fGlass = new T.Mesh(new T.LatheGeometry(fprof, 40), B.glassMat(.2)); fGlass.renderOrder = 7; flask.add(fGlass);
    const fMat = B.liquidMat(0xffffff, .5);
    const fLiq = new T.Mesh(new T.CylinderGeometry(2.55, 3.55, 2.6, 40), fMat); fLiq.position.y = 1.4; fLiq.renderOrder = 3; flask.add(fLiq);
    const drop = new T.Mesh(new T.SphereGeometry(.14, 10, 8), B.liquidMat(0xeaf6ff, .9)); drop.visible = false; B.scene.add(drop);
    const flame = new T.Mesh(new T.ConeGeometry(.9, 3.6, 14, 1, true), new T.MeshBasicMaterial({ color: 0x5a8dff, transparent: true, opacity: .7, depthWrite: false, blending: T.AdditiveBlending })); flame.position.set(13, 8.6, 1); flame.visible = false; B.scene.add(flame);
    const bnBase = new T.Mesh(new T.CylinderGeometry(2.2, 2.5, 1, 24), sb.material); bnBase.position.set(13, .5, 1); B.scene.add(bnBase);
    const bnTube = new T.Mesh(new T.CylinderGeometry(.7, .8, 6, 24), rod.material); bnTube.position.set(13, 3.8, 1); B.scene.add(bnTube);
    const lblB = st.label("0.100 M HCl", new T.Vector3(0, by0 + BURH + 5, 0), "tag"), lblF = st.label("Na₂CO₃ 50.00 cm³", new T.Vector3(0, 12, 0), "tag");
    const fly = setupCam(ctx, { bench: { theta: -.5, phi: 1.2, dist: st.camera.aspect < .9 ? 74 : 66, target: new T.Vector3(1, 21, 0) }, flask: { theta: .25, phi: 1.3, dist: 24, target: new T.Vector3(0, 6, 0) }, burette: { theta: .02, phi: 1.52, dist: 13, target: new T.Vector3(0, 30, 0) } }, "bench");
    ctx.views([["bench", "සියල්ල"], ["flask", "ප්ලාස්කුව"], ["burette", "බියුරෙට්ටුව"]], "bench", k => { if (k === "burette") { const v = { theta: .02, phi: 1.52, dist: 13, target: new T.Vector3(0, by0 + yOfReading(S.r0 + S.va), 0) }; st.fly(v); ctx.setViewBtn(k); } else fly(k); });

    const S = { r0: 0, va: 0, flow: 0, pp: false, mo: false, warm: false, v1: null, v2: null, curve: [] };
    function newTrial() { S.r0 = Math.round((.1 + Math.random() * .9) * 20) / 20; S.va = 0; S.flow = 0; S.pp = false; S.mo = false; S.warm = false; S.v1 = null; S.v2 = null; S.curve = []; flame.visible = false; visuals(); }
    function colour() {
      const p = pH(S.va, S.warm);
      let c = new T.Color(0xf4f8ff), op = .35;
      if (S.pp) { const k = Math.max(0, Math.min(1, (p - 8.2) / 1.6)); c = lerpHex(0xf4f8ff, 0xe0469a, k, T); op = .35 + .4 * k; }
      if (S.mo) { const fr = 1 / (1 + Math.pow(10, p - 3.47)); c = c.lerp(lerpHex(0xf2c12e, 0xd62828, fr, T), .85); op = .62; }
      return { c, op, p };
    }
    function visuals() {
      const r = S.r0 + S.va, top = yOfReading(r), bot = 3;
      bLiq.scale.y = Math.max(.01, top - bot); bLiq.position.y = (top + bot) / 2;
      const col = colour(); fMat.color.copy(col.c); fMat.opacity = col.op;
      const vol = 50 + S.va + (S.pp ? .2 : 0) + (S.mo ? .2 : 0); fLiq.scale.y = vol / 50; fLiq.position.y = .1 + 1.3 * vol / 50;
      tap.rotation.z = S.flow > 0 ? Math.PI / 2 : 0;
      const el = ctx.pane.querySelector("#pxRd"); if (el) el.innerHTML = readout();
      st.invalidate();
    }
    const readBur = () => Math.round((S.r0 + S.va) * 20) / 20;
    const readout = () => '<div><small>බියුරෙට්ටු පාඨාංකය</small><b>' + readBur().toFixed(2) + ' cm³</b></div><div><small>ආරම්භක පාඨාංකය</small><b>' + S.r0.toFixed(2) + " cm³</b></div>";
    let dropT = 0;
    st.tick(dt => {
      const s = dt / 1000;
      if (S.flow > 0) {
        const before = S.va; S.va = Math.min(49 - S.r0, S.va + S.flow * s);
        if (Math.floor(before * 10) !== Math.floor(S.va * 10)) S.curve.push([S.va, pH(S.va, S.warm)]);
        dropT += s; drop.visible = true; drop.position.set(0, by0 - ((dropT * 3) % 1) * 8, 0);
        visuals();
      } else drop.visible = false;
      return true;
    });

    let step = 1, busy = false, justAdded = 0;
    function trials() {
      const rows = ctx.results.all();
      const avg = k => rows.length ? (rows.reduce((a, r) => a + r[k], 0) / rows.length) : null;
      return '<div class="px-tbl"><h4>අනුමාපන පාඨාංක' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" +
        (rows.length ? '<div class="px-tw"><table><thead><tr><th>උත්සාහය</th><th>1 වන අන්ත ලක්ෂ්‍යය / cm³</th><th>2 වන අන්ත ලක්ෂ්‍යය / cm³</th></tr></thead><tbody>' +
          rows.map((r, i) => "<tr" + (justAdded === r.ts ? ' class="new"' : "") + "><td>" + (i + 1) + "</td><td>" + r.v1.toFixed(2) + "</td><td>" + r.v2.toFixed(2) + "</td></tr>").join("") +
          "</tbody><tfoot><tr><td>සාමාන්‍යය</td><td>" + avg("v1").toFixed(2) + "</td><td>" + avg("v2").toFixed(2) + "</td></tr></tfoot></table></div>"
          : '<div class="px-empty">අවම වශයෙන් තුන් වරක් අනුමාපනය කරන්න.</div>') + "</div>" +
        (S.curve.length > 4 ? '<div class="px-graph"><h4>අනුමාපන වක්‍රය (pH එදිරියෙන් HCl පරිමාව)</h4><canvas id="pxCurve" width="640" height="420"></canvas><p>සමක ලක්ෂ්‍ය දෙකක් ඇත: පළමුවැන්න (CO₃²⁻ → HCO₃⁻) pH ≈ 8.3 දී (ෆීනොප්තලීන්), දෙවැන්න (HCO₃⁻ → H₂CO₃) pH ≈ 4 දී (මෙතිල් ඔරේන්ජ්).</p></div>' : "");
    }
    function render() {
      let h = "";
      const TOTAL = 3;
      if (step === 1) h = ui.step(1, TOTAL, "ද්‍රාවණ සකස් කිරීම", "Na₂CO₃ " + mass.toFixed(4) + " g ක් නිවැරදිව කිරා 250 cm³ පරිමාමිතික ප්ලාස්කුවකට දමා ආසුත ජලයෙන් දිය කර සලකුණ තෙක් පුරවා ඇත. එයින් 50.00 cm³ ක් අනුමාපන ප්ලාස්කුවට පිපෙට්ටු කර ෆීනොප්තලීන් බිංදු 4–5 ක් එක් කරන්න. බියුරෙට්ටුව 0.100 mol dm⁻³ HCl වලින් පුරවා ඇත.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxPP">ෆීනොප්තලීන් එක් කරන්න</button></div>');
      else if (step === 2) {
        h = ui.step(2, TOTAL, S.v1 == null ? "පළමු අන්ත ලක්ෂ්‍යය (ෆීනොප්තලීන්)" : S.mo ? "දෙවන අන්ත ලක්ෂ්‍යය (මෙතිල් ඔරේන්ජ්)" : "මෙතිල් ඔරේන්ජ් එක් කිරීම",
          S.v1 == null ? "HCl සෙමින් එක් කරන්න. ද්‍රාවණයේ රෝස පැහැය අවර්ණ වූ විගස නවතා බියුරෙට්ටු පාඨාංකය සටහන් කරන්න."
            : S.mo ? "HCl දිගටම එක් කරන්න. අන්ත ලක්ෂ්‍යය ආසන්නයේ CO₂ ඉවත් කිරීමට මිශ්‍රණය රත් කරන්න. වර්ණය තැඹිලි සිට රතු වූ විගස නවතා පාඨාංකය සටහන් කරන්න."
              : "දැන් මෙතිල් ඔරේන්ජ් දර්ශක බිංදු කිහිපයක් එක් කරන්න.",
          '<div class="px-readout" id="pxRd">' + readout() + "</div>" +
          (S.v1 == null || S.mo ? '<div class="px-chips">' + [[0, "කරාමය වසන්න"], [.3, "සෙමින්"], [1.2, "වේගයෙන්"]].map(f => '<button type="button" class="px-chip" data-f="' + f[0] + '" aria-pressed="' + (S.flow === f[0]) + '">' + f[1] + "</button>").join("") + '<button type="button" class="px-chip" id="pxDrop">බිංදුවක් (0.05)</button></div>' : "") +
          (S.v1 != null && !S.mo ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxMO">මෙතිල් ඔරේන්ජ් එක් කරන්න</button></div>' : "") +
          (S.mo ? '<div class="px-row"><button type="button" class="px-btn wide" id="pxWarm"' + (S.warm ? " disabled" : "") + ">" + (S.warm ? "✓ රත් කළා" : "රත් කරන්න (CO₂ ඉවත් කිරීමට)") + "</button></div>" : "") +
          (S.v1 == null || S.mo ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxEnd">' + (S.v1 == null ? "පළමු" : "දෙවන") + " අන්ත ලක්ෂ්‍යය සටහන් කරන්න</button></div>" : "") +
          (S.v1 != null ? '<p class="px-tip">පළමු අන්ත ලක්ෂ්‍යය: ' + S.v1.toFixed(2) + " cm³</p>" : ""));
      } else h = ui.step(3, TOTAL, "ප්‍රතිඵලය", "පළමු අන්ත ලක්ෂ්‍යය: " + S.v1.toFixed(2) + " cm³, දෙවන අන්ත ලක්ෂ්‍යය: " + S.v2.toFixed(2) + " cm³. CO₃²⁻ ද්වි-ප්‍රෝටික භස්මයක් ලෙස ක්‍රියා කරන නිසා දෙවන අගය පළමු අගය මෙන් දෙගුණයක් පමණ වේ.",
        '<div class="px-readout"><div><small>අපේක්ෂිත 1 වන</small><b>' + (n0 / cHCl * 1000).toFixed(2) + ' cm³</b></div><div><small>අපේක්ෂිත 2 වන</small><b>' + (2 * n0 / cHCl * 1000).toFixed(2) + " cm³</b></div></div>" +
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxNew">නව උත්සාහයක්</button></div>');
      ctx.pane.innerHTML = h + trials(); justAdded = 0; wire();
      const c = ctx.pane.querySelector("#pxCurve");
      if (c) PX.ui.plot(c, { series: [{ pts: [], color: "#4b5bff", curve: S.curve.slice() }], xLabel: "HCl පරිමාව / cm³", yLabel: "pH", xRange: [0, Math.max(10, S.va + 1)], yRange: [0, 13], dy: 2 });
    }
    function wire() {
      const pane = ctx.pane, on = (id, fn) => { const b = pane.querySelector(id); if (b) b.onclick = fn; };
      on("#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      on("#pxPP", async () => { fly("flask"); await st.tween(700, k => { S.pp = true; fMat.color.copy(lerpHex(0xf4f8ff, colour().c, k, T)); }); S.curve.push([0, pH(0)]); visuals(); step = 2; render(); });
      pane.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { S.flow = +b.dataset.f; render(); });
      on("#pxDrop", () => { S.flow = 0; S.va = Math.min(49, S.va + .05); S.curve.push([S.va, pH(S.va, S.warm)]); visuals(); render(); });
      on("#pxMO", () => { S.flow = 0; S.mo = true; visuals(); render(); });
      on("#pxWarm", async () => { S.flow = 0; S.warm = true; const f0 = flask.position.clone(), f1 = new T.Vector3(13, 10.6, 1), go = (a, b) => st.tween(650, k => { flask.position.lerpVectors(a, b, k); flask.position.y += Math.sin(k * Math.PI) * 2; });
        await go(f0, f1); flame.visible = true; await st.tween(1500, () => visuals()); flame.visible = false; await go(f1, f0); flask.position.copy(f0); visuals(); render(); });
      on("#pxEnd", () => {
        S.flow = 0; const v = Math.round(S.va * 20) / 20;
        if (S.v1 == null) { S.v1 = v; ctx.hint("පළමු අන්ත ලක්ෂ්‍යය සටහන් කළා: " + v.toFixed(2) + " cm³", 2400); render(); }
        else {
          if (!S.warm) ctx.hint("සටහන: අන්ත ලක්ෂ්‍යය ආසන්නයේ රත් කිරීම නිවැරදි අගයට උපකාරී වේ.", 3000);
          S.v2 = v; const ts = Date.now(); ctx.results.add({ v1: S.v1, v2: S.v2, ts }); justAdded = ts; step = 3; render();
        }
      });
      on("#pxNew", () => { newTrial(); step = 1; fly("bench"); render(); });
    }
    newTrial(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     Guides (NIE A/L Chemistry Practical Handbook, Unit 12), in Sinhala
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) රසායන විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — 12 ඒකකය: සමතුලිතතාව, පරීක්ෂණ අංක ';
  function guide33() {
    return SRC + "33</div><h3>Fe³⁺/SCN⁻ පද්ධතිය උපයෝගි කර ගනිමින් ගතික සමතුලිතතාවේ පවත්නා පද්ධතියක ලාක්ෂණික ගුණ පරීක්ෂණාත්මකව අධ්‍යයනය කිරීම</h3>" +
      "<h4>අරමුණු</h4><ol><li>ගතික රසායනික සමතුලිතතාව පිළිබඳ වඩා හොඳ අවබෝධයක් ලබා ගැනීම.</li><li>සමතුලිත පද්ධතියකට ආතතියක් යෙදීම සමතුලිතතාවේ පිහිටීමට බලපාන ආකාරය විමර්ශනය කිරීම.</li></ol>" +
      "<h4>පූර්ව ප්‍රායෝගික ප්‍රශ්න</h4><p>යකඩ(III) හි සංගත අංකය 6 වන අතර, යකඩ(III) ලවණවල ජලීය ද්‍රාවණ යකඩ(III) කැටායනයේ හයිඩ්‍රොක්සෝ සංකීර්ණ නිසා සාමාන්‍යයෙන් කහ පැහැති වේ. අම්ලයක් ඇති විට ඒවා දුඹුරු ඇක්වා සංකීර්ණ බවට පරිවර්තනය වේ.</p><ol><li>ඉහත පද්ධතිය සඳහා තුලිත සමතුලිත ප්‍රතික්‍රියාව ලියන්න.</li><li>ජලීය සංකීර්ණය හා ජලීය SCN⁻ අයන අතර ප්‍රතික්‍රියාව සඳහා තුලිත සමීකරණය ලියන්න.</li></ol>" +
      "<h4>හැඳින්වීම</h4><p>පද්ධතියකට ආතතියක් යෙදීමෙන් සමතුලිතතාව අවශ්‍ය දිශාවකට විස්ථාපනය කළ හැකි ය. මෙම ක්‍රියාවලිය ලෙ ෂැටලියේ මූලධර්මයෙන් පැහැදිලි වේ: “සමතුලිතතාවේ පවතින පද්ධතියකට ආතතියක් යෙදූ විට, එම ආතතිය සමනය වන පරිදි පද්ධතිය ප්‍රතික්‍රියා කරයි.” සමතුලිත පද්ධතියකට යෙදිය හැකි ආතති සඳහා උදාහරණ ලෙස සාන්ද්‍රණ වෙනස් කිරීම (වැඩි කිරීම හා අඩු කිරීම), පීඩනය (වායු සහිත පද්ධති සඳහා) හා උෂ්ණත්වය දැක්විය හැකි ය.</p>" +
      "<p><b>සටහන:</b> ප්‍රතික්‍රියක සහ/හෝ ඵලවල සාන්ද්‍රණ වෙනස් කිරීමෙන් ප්‍රතික්‍රියාවක සමතුලිතතා නියතය කිසිවිටෙක වෙනස් නොවේ. මෙම පරීක්ෂණයේ දී සාන්ද්‍රණ වෙනසේ බලපෑම නිරීක්ෂණය කෙරේ.</p>" +
      '<div class="eq">Fe³⁺(aq) (ලා කහ) + SCN⁻(aq) ⇌ [FeSCN]²⁺(aq) (ලේ රතු) &nbsp;&nbsp; K<sub>c</sub> = [FeSCN²⁺] / ([Fe³⁺][SCN⁻])</div>' +
      "<p>ඉහත සමතුලිත පද්ධතියේ මුල් වර්ණය තැඹිලි වේ (ලා කහ හා රතු මිශ්‍රණයකි). ද්‍රාවණයේ වර්ණයෙන් සමතුලිතතාවේ පිහිටීම නිර්ණය කළ හැකි ය. සමතුලිතතාව දකුණට පවතී නම් ද්‍රාවණය ලේ රතු වන අතර, වමට පවතී නම් ලා කහ වේ.</p>" +
      "<h4>අවශ්‍ය උපකරණ හා රසායන ද්‍රව්‍ය</h4><table><tr><th>උපකරණ</th><th>රසායන ද්‍රව්‍ය</th></tr><tr><td>පරීක්ෂා නළ</td><td>0.5 mol dm⁻³ HNO₃ හි 0.05 mol dm⁻³ යකඩ(III) නයිට්‍රේට් (හෝ FeCl₃) 100 cm³<br>0.005 mol dm⁻³ පොටෑසියම් තයෝසයනේට් (KSCN) 100 cm³<br>තනුක (1.0 mol dm⁻³) සෝඩියම් හයිඩ්‍රොක්සයිඩ්<br>ඝන Fe(NO₃)₃ හෝ FeCl₃ හා KSCN</td></tr></table>" +
      "<h4>ක්‍රමය</h4><ul><li>යකඩ(III) ද්‍රාවණය 2 cm³ පමණ හා තයෝසයනේට් ද්‍රාවණය 2 cm³ පරීක්ෂා නළයකට එක් කර හොඳින් මිශ්‍ර කරන්න. ලා තැඹිලි පැහැති ද්‍රාවණයක් ලැබෙන සේ සුදුසු ලෙස තනුක කරන්න.</li><li>සකස් කළ ද්‍රාවණය පරීක්ෂා නළ හතරකට බෙදන්න.</li><li>එක් පරීක්ෂා නළයක ද්‍රාවණය වෙනස් නොකර පාලකය ලෙස තබා ගන්න.</li><li>දෙවන පරීක්ෂා නළයට සෝඩියම් හයිඩ්‍රොක්සයිඩ් බිංදු 10 ක් එක් කර නිරීක්ෂණ සටහන් කරන්න.</li><li>තුන්වන පරීක්ෂා නළයට ඝන Fe(NO₃)₃ ස්වල්පයක් එක් කර දිය කරන්න (නැතහොත් යකඩ(III) නයිට්‍රේට් බිංදු 10 ක් එක් කරන්න). නිරීක්ෂණ සටහන් කරන්න.</li><li>හතරවන නළයට ඝන KSCN ස්වල්පයක් (හෝ පොටෑසියම් තයෝසයනේට් බිංදු 10 ක්) එක් කර නිරීක්ෂණ සටහන් කරන්න.</li></ul>" +
      "<h4>නිරීක්ෂණ</h4><table><tr><th>නළය</th><th>NaOH එක් කළ පසු වර්ණය</th><th>Fe³⁺ එක් කළ පසු වර්ණය</th><th>SCN⁻ එක් කළ පසු වර්ණය</th></tr><tr><td>1 (පාලක)</td><td>තැඹිලි</td><td>තැඹිලි</td><td>තැඹිලි</td></tr><tr><td>2</td><td></td><td></td><td></td></tr><tr><td>3</td><td></td><td></td><td></td></tr><tr><td>4</td><td></td><td></td><td></td></tr></table>" +
      "<h4>පශ්චාත් ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>ඉහත නිරීක්ෂණ පැහැදිලි කිරීමට ලෙ ෂැටලියේ මූලධර්මය භාවිත කරන්න.</li><li>ඉහත අධ්‍යයනය කළ පද්ධතිය සඳහා ආම්ලික මාධ්‍යයක් අවශ්‍ය වන්නේ ඇයි?</li><li>එක් පරීක්ෂණයක දී 2.0 × 10⁻³ mol dm⁻³ Fe(NO₃)₃ 10.0 cm³ හා 2.0 × 10⁻³ mol dm⁻³ KSCN 10.0 cm³ මිශ්‍ර කරන ලදී. පද්ධතිය සමතුලිතතාවට පැමිණි පසු කාමර උෂ්ණත්වයේ දී [FeSCN]²⁺ සාන්ද්‍රණය 1.5 × 10⁻⁴ mol dm⁻³ විය. ප්‍රතික්‍රියාවේ සමතුලිතතා නියතය ගණනය කරන්න.</li></ol>";
  }
  function guide34() {
    return SRC + "34</div><h3>NO₂/N₂O₄ සමතුලිත පද්ධතිය කෙරෙහි උෂ්ණත්වයේ බලපෑම පරීක්ෂණාත්මකව අධ්‍යයනය කිරීම</h3>" +
      "<h4>අරමුණු</h4><ol><li>වායු පද්ධතියක ගතික රසායනික සමතුලිතතාව පිළිබඳ වඩා හොඳ අවබෝධයක් ලබා ගැනීම.</li><li>සමතුලිත පද්ධතියකට ආතතියක් යෙදීම සමතුලිතතාවේ පිහිටීමට බලපාන ආකාරය විමර්ශනය කිරීම.</li></ol>" +
      "<h4>පූර්ව ප්‍රායෝගික ප්‍රශ්න</h4><ul><li>රසායනාගාරයේ දී NO₂ වායුව සාදා ගන්නා ක්‍රම මොනවා ද?</li><li>ඉහත රසායනික ප්‍රතික්‍රියා සඳහා තුලිත රසායනික සමීකරණ ලියන්න.</li><li>NO₂ වායු සාම්පලයක වර්ණය කුමක් ද?</li></ul>" +
      "<h4>හැඳින්වීම</h4><p>සාන්ද්‍රණය, උෂ්ණත්වය හෝ පීඩනය වෙනස් කිරීම සමතුලිත පද්ධතියකට ආතතියක් ඇති කර සමතුලිතතාවේ පිහිටීම විස්ථාපනය කළ හැකි බව අපි දනිමු. මෙම ආදර්ශනයේ දී පහත සමතුලිත පද්ධතිය කෙරෙහි උෂ්ණත්වයේ බලපෑම විමර්ශනය කෙරේ. NO₂ වායු සාම්පලයක් ගත් විට එය NO₂ හා N₂O₄ මිශ්‍රණයක් ලෙස පවතී.</p>" +
      '<div class="eq">2NO₂(g) (දුඹුරු) ⇌ N₂O₄(g) (අවර්ණ) &nbsp;&nbsp; ΔH = −58 kJ mol⁻¹</div>' +
      "<p>මෙම ප්‍රතික්‍රියාව ඉදිරි දිශාවට (N₂O₄ සාදන) තාපදායක වන අතර, ප්‍රතිවර්ත දිශාවට (NO₂ සාදන) තාපාවශෝෂක වේ. ඊට හේතුව N₂O₄, NO₂ ට වඩා ස්ථායී වීමයි (N₂O₄ හි බන්ධන NO₂ හි බන්ධනවලට වඩා ප්‍රබල ය). උෂ්ණත්වය වැඩි කිරීම අතිරික්ත තාපය භාවිත වන ආකාරයට ප්‍රතික්‍රියාව විස්ථාපනය කරන අතර (තාපාවශෝෂක ප්‍රතික්‍රියාවට වාසිදායක), උෂ්ණත්වය අඩු කිරීම තාපය නිපදවන දිශාවට විස්ථාපනය කරයි (තාපදායක ප්‍රතික්‍රියාවට වාසිදායක).</p>" +
      "<h4>අවශ්‍ය උපකරණ හා රසායන ද්‍රව්‍ය</h4><table><tr><th>උපකරණ</th><th>රසායන ද්‍රව්‍ය</th></tr><tr><td>පරීක්ෂා නළ<br>රබර් ඇබ<br>ඇබයක් සහිත නිර්ගම නළයක්<br>බීකර</td><td>සාන්ද්‍ර HNO₃ අම්ලය<br>අයිස්<br>උණු ජලය<br>Cu ගැටිති</td></tr></table>" +
      "<h4>ක්‍රමය</h4><ul><li>බොයිලිං නළයකට Cu ගැටිති 5 g පමණ දමා සාන්ද්‍ර HNO₃ අම්ලය 5 cm³ පමණ එක් කරන්න.</li><li>වහාම නිර්ගම නළය සම්බන්ධ කර, පිට වන වායුව වීදුරු නළවලට එකම වර්ණ තීව්‍රතාවක් ලැබෙන සේ සමාන පරීක්ෂා නළ තුනකට එකතු කරන්න.</li><li>පරීක්ෂා නළ රබර් ඇබවලින් තදින් වසන්න.</li><li>NO₂/N₂O₄ නළ එකක් බැගින් සීතල ජලය, කාමර උෂ්ණත්වයේ ජලය හා උණු ජලය අඩංගු බීකරවල තබන්න.</li><li>ඒවායේ වර්ණ තීව්‍රතාවේ සාපේක්ෂ වෙනස (කාමර උෂ්ණත්වයේ ඇති නළයට සාපේක්ෂව) නිරීක්ෂණය කරන්න.</li><li>ප්‍රතික්‍රියාවේ සමතුලිතතාවේ පිහිටීම විස්ථාපනය වන දිශාව නිර්ණය කරන්න.</li><li>උෂ්ණත්ව තුන සඳහා ඔබේ නිරීක්ෂණ සුදුසු ලෙස අර්ථකථනය කරන්න.</li></ul>" +
      '<p class="warn">⚠ සාන්ද්‍ර HNO₃ ඉතා දාහක අම්ලයකි. NO₂ විෂ වායුවකි. මෙම පරීක්ෂණය ධූම කුටීරයක් තුළ, ආරක්ෂිත ඇස් කණ්ණාඩි හා අත්වැසුම් සමඟ පමණක් කරන්න.</p>' +
      "<h4>පශ්චාත් ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>2NO₂(g) ⇌ N₂O₄(g) සමතුලිත පද්ධතියට පහත ක්ෂණික වෙනස් කිරීම් යෙදූ විට NO₂(g) හා N₂O₄(g) සාන්ද්‍රණවල විචලනය සුදුසු ප්‍රස්තාර ආධාරයෙන් පැහැදිලි කරන්න. පද්ධතිය නැවත සමතුලිතතාවට පැමිණෙන තෙක් ඉදිරි හා ප්‍රතිවර්ත ප්‍රතික්‍රියාවලට යෙදූ වෙනස්කම් බලපාන ආකාරය ප්‍රස්තාරිකව පෙන්වන්න.<br>a. තවත් NO₂(g) එක් කිරීම &nbsp; b. NO₂(g) ඉවත් කිරීම &nbsp; c. තවත් N₂O₄(g) එක් කිරීම &nbsp; d. N₂O₄(g) ඉවත් කිරීම &nbsp; e. උෂ්ණත්වය වැඩි කිරීම &nbsp; f. උෂ්ණත්වය අඩු කිරීම</li><li>ඉහත පද්ධතියේ පීඩනය වැඩි කිරීමේ දී ඔබ බලාපොරොත්තු වන නිරීක්ෂණ පැහැදිලි කරන්න.</li></ol>";
  }
  function guide35() {
    return SRC + "35</div><h3>pH අගය පරීක්ෂා කිරීමෙන් ජලීය ලවණ ද්‍රාවණවල ආම්ලික, භාස්මික, උදාසීන ස්වභාවය පරීක්ෂණාත්මකව නිර්ණය කිරීම</h3>" +
      "<h4>අරමුණ</h4><p>දී ඇති ලවණ ඒවායේ ජලීය ද්‍රාවණවල pH අගය අනුව ආම්ලික, භාස්මික හෝ උදාසීන ලෙස වර්ගීකරණය කිරීම.</p>" +
      "<h4>පූර්ව ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>එදිනෙදා ජීවිතයේ භාවිත වන ලවණ තුනක් නම් කරන්න.</li><li>NaCl, (NH₄)₂SO₄, CH₃COONa යන ලවණ අම්ල හා භස්ම අතර උදාසීනීකරණ ප්‍රතික්‍රියාවලින් සෑදෙන ආකාරය තුලිත රසායනික සමීකරණ මඟින් දක්වන්න.</li></ol>" +
      "<h4>හැඳින්වීම</h4><p>ලවණ අම්ල හා භස්ම අතර උදාසීනීකරණ ප්‍රතික්‍රියාවලින් ව්‍යුත්පන්න වේ. ලවණ කැටායන හා ඇනායනවලින් සමන්විත ඝන ස්ඵටිකරූපී අයනික සංයෝග වේ. ඒවාට ඉහළ ද්‍රවාංක ඇත. ලවණවල ජලීය ද්‍රාවණ හෝ විලීන ද්‍රව ප්‍රබල විද්‍යුත් විච්ඡේද්‍ය වේ. ලවණයක සංඝටක අයන ජලවිච්ඡේදනයට ලක් වන ආකාරය අනුව ලවණ ප්‍රවර්ග තුනක් යටතේ කාණ්ඩ කළ හැකි ය.</p>" +
      "<h4>අවශ්‍ය උපකරණ හා රසායන ද්‍රව්‍ය</h4><table><tr><th>උපකරණ</th><th>රසායන ද්‍රව්‍ය</th></tr><tr><td>පරීක්ෂා නළ<br>මිනුම් සරාව (10 cm³)<br>තුලාව<br>සුදු කඩදාසි</td><td>සෝඩියම් ක්ලෝරයිඩ්, සෝඩියම් ඇසිටේට්, ඇමෝනියම් ඇසිටේට්, ඇමෝනියම් ක්ලෝරයිඩ්, සින්ක් ක්ලෝරයිඩ්, ඇලුමිනියම් ක්ලෝරයිඩ්, මැග්නීසියම් සල්ෆේට්, වෙනත් සුදුසු ලවණ<br>සාර්වත්‍රික දර්ශකය හෝ pH කඩදාසි<br>ආසුත ජලය</td></tr></table>" +
      "<h4>ක්‍රමය</h4><ul><li>එක් එක් ලවණයෙන් 0.5 g පමණ කිරා පිරිසිදු කළ පරීක්ෂා නළවලට වෙන වෙනම දමන්න.</li><li>එක් එක් ලවණය ආසුත ජලය 10 cm³ ක දිය කර ජලීය ද්‍රාවණ සකස් කරන්න.</li><li>වෙනම පරීක්ෂා නළයකට ජලය 10 cm³ ක් එක් කරන්න.</li><li>එක් එක් පරීක්ෂා නළයට සාර්වත්‍රික දර්ශක බිංදු 2 ක් හෝ pH කඩදාසි කැබැල්ලක් එක් කරන්න.</li><li>ද්‍රාවණවල වර්ණ පැහැදිලිව නිරීක්ෂණය කිරීම සඳහා පරීක්ෂා නළ පිටුපසින් සුදු කඩදාසියක් තබන්න.</li><li>අදාළ වර්ණ කේතය සමඟ සසඳා එක් එක් ද්‍රාවණයේ දළ pH අගය නිර්ණය කරන්න.</li><li>ආසුත ජලය සාම්පලය අඩංගු පරීක්ෂා නළය සමඟ සසඳා සමහර ලවණ දිය වීමෙන් ආසුත ජලයේ pH අගය වෙනස් වන බව නිරීක්ෂණය කරන්න.</li></ul>" +
      "<h4>නිරීක්ෂණ</h4><table><tr><th>ලවණ ද්‍රාවණය</th><th>NaCl</th><th>CH₃COONa</th><th>CH₃COONH₄</th><th>NH₄Cl</th><th>ZnCl₂</th><th>AlCl₃</th><th>MgSO₄</th><th>ජලය</th></tr><tr><td>දළ pH අගය</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr></table>" +
      "<p>a. භාවිත කළ ලවණ, ඒවායේ ජලීය ද්‍රාවණවල දළ pH අගයන් මත පදනම්ව ආම්ලික, භාස්මික හෝ උදාසීන ලෙස වර්ගීකරණය කරන්න.<br>b. ලවණය සෑදී ඇති අම්ලය හා භස්මය මත පදනම්ව ලවණයේ ආම්ලික, භාස්මික හෝ උදාසීන ස්වභාවය අනාවැකි කරන්න.</p>" +
      "<h4>පශ්චාත් ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>රසායනාගාරයේ ඇති ආම්ලික, භාස්මික හා උදාසීන ලවණ සඳහා උදාහරණ දෙන්න.</li><li>ලවණය සෑදීමට සහභාගී වූ අම්ලයේ හා භස්මයේ ස්වභාවය හා ලවණයේ ආම්ලික/භාස්මික/උදාසීන ස්වභාවය අතර සම්බන්ධයක් ලියන්න.</li><li>පහත ලවණ ආම්ලික, භාස්මික හෝ උදාසීන ලෙස වර්ගීකරණය කරන්න: C₆H₅COONa, CH₃COOK, Na₃PO₄, BaSO₄, KBr, Na₂CO₃, NaNO₃, (NH₄)₂SO₄</li></ol>";
  }
  function guide36() {
    return SRC + "36</div><h3>ෆීනොප්තලීන් සහ මෙතිල් ඔරේන්ජ් භාවිත කර සෝඩියම් කාබනේට් හා හයිඩ්රොක්ලෝරික් අම්ලය අතර අනුමාපනය</h3>" +
      "<h4>අරමුණු</h4><ol><li>ද්වි-ප්‍රෝටික භස්මයක් ලෙස ක්‍රියා කරන Na₂CO₃ ද්‍රාවණයක් හා HCl අතර අනුමාපනයේ අනුමාපන වක්‍රයේ හැඩය ඉගෙනීම.</li><li>සමක ලක්ෂ්‍යවල pH පරාස විමර්ශනය කර ඒවා සුදුසු දර්ශක මඟින් හඳුනා ගැනීම.</li></ol>" +
      "<h4>හැඳින්වීම</h4><p>කාබනේට් අයනය, CO₃²⁻(aq), ද්වි-ප්‍රෝටික භස්මයක් වන අතර ජලීය ද්‍රාවණයේ දී පහත පරිදි පියවර දෙකකින් අයනීකරණය වේ. පහත එක් එක් සමතුලිතතාව සඳහා භස්ම අයනීකරණ නියත K<sub>b1</sub> හා K<sub>b2</sub> අර්ථ දැක්විය හැකි ය.</p>" +
      '<div class="eq">CO₃²⁻(aq) + H₂O(l) ⇌ HCO₃⁻(aq) + OH⁻(aq) &nbsp; K<sub>b1</sub><br>HCO₃⁻(aq) + H₂O(l) ⇌ H₂CO₃(aq) + OH⁻(aq) &nbsp; K<sub>b2</sub></div>' +
      "<p>එබැවින් Na₂CO₃, HCl සමඟ ප්‍රතික්‍රියා කරන විට උදාසීනීකරණය අනුයාත පියවර දෙකකින් සිදු වේ. අනුමාපනය ආරම්භයේ දී, HCl(aq) හි H⁺(aq) අයන, මුල් මිශ්‍රණයේ ඇති ප්‍රබලතම භස්මය වන CO₃²⁻(aq) සමඟ ප්‍රතික්‍රියා කරයි. දෙවන ප්‍රතික්‍රියාවේ දී HCl(aq) හි ප්‍රෝටෝන, පළමු ප්‍රතික්‍රියාවේ දී සෑදුණු හයිඩ්‍රජන් කාබනේට් අයන සමඟ ප්‍රතික්‍රියා කරයි.</p>" +
      '<div class="eq">H⁺(aq) + CO₃²⁻(aq) → HCO₃⁻(aq)<br>H⁺(aq) + HCO₃⁻(aq) → H₂CO₃(aq)</div>' +
      "<p>සමක ලක්ෂ්‍ය දෙකක් හඳුනා ගත හැකි ය: සියලු CO₃²⁻(aq) උභයප්‍රෝටික HCO₃⁻(aq) බවට පරිවර්තනය වූ විට පළමුවැන්න ද, ඉන් පසු සියලු HCO₃⁻(aq) H₂CO₃(aq) බවට පරිවර්තනය වූ විට දෙවැන්න ද වේ. පළමු සමක ලක්ෂ්‍යයේ දී මිශ්‍රණය භාස්මික වන අතර දෙවන සමක ලක්ෂ්‍යයේ දී එය ආම්ලික වේ.</p>" +
      "<p>මෙම පරීක්ෂණයේ දී නිවැරදිව කිරූ ඝන සෝඩියම් කාබනේට් සාම්පලයක් දන්නා පරිමාවක ආසුත ජලයේ දිය කර ආසන්න වශයෙන් 0.1 mol dm⁻³ HCl භාවිතයෙන් අනුමාපනය කෙරේ. ෆීනොප්තලීන් pH 9.8 දී පමණ රෝස සිට අවර්ණ දක්වා වර්ණය වෙනස් කරයි. පළමු සමක ලක්ෂ්‍යයෙන් ඔබ්බට මාධ්‍යය ආම්ලික වන නිසා ෆීනොප්තලීන් අවර්ණ වන අතර, ඉන් පසු එක් කරන මෙතිල් ඔරේන්ජ් වලට එය බාධා නොකරයි. මෙතිල් ඔරේන්ජ් pH 3.8 දී පමණ තැඹිලි සිට රතු දක්වා වර්ණය වෙනස් කරයි. දෙවන සමක ලක්ෂ්‍යයේ pH මෙම වර්ණ සංක්‍රාන්ති පරාසය තුළ පිහිටයි. දෙවන සමක ලක්ෂ්‍යයේ දී CO₂ හි බලපෑම වැළැක්වීමට මිශ්‍රණය රත් කිරීම අවශ්‍ය වේ.</p>" +
      "<h4>අවශ්‍ය උපකරණ හා රසායන ද්‍රව්‍ය</h4><table><tr><th>උපකරණ</th><th>රසායන ද්‍රව්‍ය</th></tr><tr><td>250 cm³ පරිමාමිතික ප්ලාස්කුව<br>පිපෙට්ටුව<br>බියුරෙට්ටුව</td><td>Na₂CO₃ 0.20 – 0.22 g සාම්පලයක්<br>ෆීනොප්තලීන්<br>මෙතිල් ඔරේන්ජ්<br>0.100 mol dm⁻³ HCl ද්‍රාවණය</td></tr></table>" +
      "<h4>ක්‍රමය</h4><ul><li>Na₂CO₃ 0.20 – 0.22 g සාම්පලයක් ප්ලාස්ටික් කිරුම් භාජනයකට නිවැරදිව (0.1 mg දක්වා) කිරන්න. ඝන ද්‍රව්‍යය 250 cm³ පරිමාමිතික ප්ලාස්කුවකට දමන්න.</li><li>ආසුත ජලය 50.00 cm³ පිපෙට්ටුවකින් පරිමාමිතික ප්ලාස්කුවට එක් කරන්න. කිරුම් භාජනයේ ඉතිරි වූ ඝන ද්‍රව්‍ය පිපෙට්ටුවේ ජලයෙන් ප්ලාස්කුවට සෝදා හැර, කලතා දිය කර, ආසුත ජලයෙන් සලකුණ තෙක් ද්‍රාවණය පුරවන්න.</li><li>ඉහත ද්‍රාවණයෙන් 50.00 cm³ අනුමාපන ප්ලාස්කුවට පිපෙට්ටු කර ෆීනොප්තලීන් බිංදු 4 – 5 ක් එක් කරන්න.</li><li>50 cm³ බියුරෙට්ටුවක් ආසන්න වශයෙන් 0.100 mol dm⁻³ HCl ද්‍රාවණය cm³ කිහිපයකින් සෝදන්න. බියුරෙට්ටුව 0.100 mol dm⁻³ HCl ද්‍රාවණයෙන් පුරවන්න. බියුරෙට්ටුවේ තුඩේ වායු බුබුළු නොමැති බව තහවුරු කර ගන්න.</li><li>Na₂CO₃ ද්‍රාවණය සහිත අනුමාපන ප්ලාස්කුව බියුරෙට්ටුවේ තුඩට යටින් තබා HCl ද්‍රාවණය සෙමින් එක් කරන්න.</li><li>ද්‍රාවණයේ වර්ණය අවර්ණ වන මොහොතේ අම්ලය එක් කිරීම නවත්වා බියුරෙට්ටු පාඨාංකය සටහන් කරන්න.</li><li>වර්ණ වෙනස නිරීක්ෂණය කළ පසු මෙතිල් ඔරේන්ජ් දර්ශක බිංදු කිහිපයක් ද්‍රාවණයට එක් කර HCl එක් කිරීම දිගටම කරගෙන යන්න.</li><li>ද්‍රාවණයේ වර්ණය රතු (තැඹිලි සිට රතු) වන මොහොතේ අම්ලය එක් කිරීම නවත්වා බියුරෙට්ටු පාඨාංකය සටහන් කරන්න.</li><li>අනුමාපනය අවම වශයෙන් තුන් වරක් නැවත කර එක් එක් අන්ත ලක්ෂ්‍යයේ පරිමා සාමාන්‍යය කර පහත වගුවේ සටහන් කරන්න.</li></ul>" +
      "<table><tr><th>උත්සාහය</th><th>පළමු අන්ත ලක්ෂ්‍යය සඳහා අවශ්‍ය 0.100 mol dm⁻³ HCl පරිමාව / cm³</th><th>දෙවන අන්ත ලක්ෂ්‍යය සඳහා අවශ්‍ය 0.100 mol dm⁻³ HCl පරිමාව / cm³</th></tr><tr><td>1</td><td></td><td></td></tr><tr><td>2</td><td></td><td></td></tr><tr><td>3</td><td></td><td></td></tr><tr><td>සාමාන්‍යය</td><td></td><td></td></tr></table>" +
      "<h4>පශ්චාත් ප්‍රායෝගික ප්‍රශ්න</h4><ol><li>0.2 mol dm⁻³ Na₂CO₃ ද්‍රාවණයේ 50 cm³ සාම්පල දෙකක් වෙනම ප්ලාස්කු දෙකකට ගෙන එකකට මෙතිල් ඔරේන්ජ් ද අනෙකට ෆීනොප්තලීන් ද එක් කරන ලදී. මෙම ද්‍රාවණ 0.2 mol dm⁻³ HCl ද්‍රාවණයකින් අනුමාපනය කෙරේ. බියුරෙට්ටු පාඨාංක දෙක ගණනය කරන්න.</li><li>NaOH හා Na₂CO₃ මිශ්‍රණයක් අඩංගු ද්‍රාවණයක 25 cm³ ක්, මුලින් ෆීනොප්තලීන් ද ඉන් පසු මෙතිල් ඔරේන්ජ් ද සමඟ 0.2 mol dm⁻³ HCl වලින් අනුමාපනය කරන ලදී. ෆීනොප්තලීන් ඇති විට බියුරෙට්ටු පාඨාංකය 25 cm³ විය. මෙතිල් ඔරේන්ජ් භාවිත කළ විට පාඨාංකය 30 cm³ විය. [OH⁻(aq)] හා [Na₂CO₃(aq)] අතර අනුපාතය ගණනය කරන්න.</li></ol>";
  }
})();
