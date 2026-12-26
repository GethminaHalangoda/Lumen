/* Lumen Practicals · Chemistry · Experiments 9, 11, 15, 16, 18 and 21 (NIE A/L Chemistry Practical Handbook, Unit 06)
    9: Reactions of s block metals (Na, Mg) with air, water and acid.
   11: Identifying anions (SO₄²⁻, SO₃²⁻, S²⁻, S₂O₃²⁻, NO₃⁻, NO₂⁻, CO₃²⁻).
   15: Ammonia gas and ammonium salts (litmus, conc. HCl, Nessler's reagent).
   16: Solubility of salts of s block elements (K⁺, Mg²⁺, Ca²⁺, Sr²⁺, Ba²⁺ with 14 anions).
   18: Colours of d block ions in water.
   21: Colours of Cu(II), Ni(II) and Co(II) with hydrochloric acid and ammonia.
   Exports PX.obsLab: a data-driven test-tube bench (reagents, precipitates, gases, papers, layers, bubbles, heating)
   used here and by px-chem10.js. Uses PX.chemBench (px-chem2.js), PX.glassware (px-chem3.js), PX.labKit (px-chem6.js). */
(function () {
  "use strict";
  const PX = window.PX;
  const on = (pane, id, fn) => { const b = pane.querySelector(id); if (b) b.onclick = fn; };
  const hex = c => "#" + (c >>> 0).toString(16).padStart(6, "0");
  const sw = c => c == null ? "" : '<i style="display:inline-block;width:.8em;height:.8em;border-radius:50%;vertical-align:-.05em;margin-right:4px;background:' + hex(c) + ';box-shadow:0 0 0 1px rgba(0,0,0,.25)"></i>';
  const camSet = (st, VIEWS, first) => { const o = st.orbit; o.minDist = 8; o.maxDist = 160; o.panLimit = 36; Object.assign(o, VIEWS[first]); o.target.copy(VIEWS[first].target); o.apply(); st.panCenter = VIEWS[first].target.clone(); };

  /**
   * ObsLab(ctx, cfg)
   * cfg.tubes: [{ name, c, op, level, solid, solidOp }]   (c = solution colour; solid = a solid/precipitate colour at the bottom)
   * cfg.tests: [{ name, desc, fresh, steps: [{ btn, col, drops, heat, shake, pour, only, fx: [effect per tube] }], inf: [text per tube] or text }]
   * effect: { c, op, ppt, pptOp, size, gas, gasOp, paper, paperFrom, bub, layer, layerOp, ring, flash, solidGone, txt, later: { ms, ...effect } }
   */
  function ObsLab(ctx, cfg) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, G = PX.glassware(B), L = PX.labKit(B), ui = PX.ui, kit = B.kit;
    const n = cfg.tubes.length, gap = cfg.gap || (n > 6 ? 4.2 : n > 4 ? 4.6 : 5.6);
    G.rack(-2, 2, n * gap + 2);
    const burn = L.burner(cfg.burnerX || 26, 4);
    const glowL = new T.PointLight(0xffffff, 0, 40); B.scene.add(glowL);
    const tubes = cfg.tubes.map((tb, i) => {
      const t = G.tube(-2 - (n - 1) * gap / 2 + i * gap, 2, tb.name, 13, cfg.stagger && i % 2 ? 3.4 : 0);
      const lm = B.liquidMat(0xffffff, 0); const layer = new T.Mesh(new T.CylinderGeometry(.8, .8, 1, 20), lm); layer.position.y = 1.2; layer.scale.y = 1.1; layer.renderOrder = 4; t.g.add(layer);
      const gas = new T.Mesh(new T.CylinderGeometry(.82, .82, 5, 16, 1, true), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); gas.renderOrder = 5; t.g.add(gas);
      const paper = new T.Mesh(new T.BoxGeometry(1.6, 2.6, .06), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .9 })); paper.position.set(0, 15, 0); paper.visible = false; t.g.add(paper);
      const ring = new T.Mesh(new T.CylinderGeometry(.85, .85, .35, 20), new T.MeshBasicMaterial({ color: 0x6b3a12, transparent: true, opacity: 0, depthWrite: false })); ring.renderOrder = 6; t.g.add(ring);
      const bubs = []; for (let k = 0; k < 7; k++) { const b = new T.Mesh(new T.SphereGeometry(.12 + (k % 3) * .04, 8, 6), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .7, roughness: 0, depthWrite: false })); b.visible = false; t.g.add(b); bubs.push(b); }
      const s = { t, layer, lm, gas, paper, ring, bubs, bub: 0, ph: Math.random() * 10, def: tb };
      return s;
    });
    st.tick(dt => {
      let any = false;
      tubes.forEach(s => { const on2 = s.bub > 0; s.bubs.forEach((b, k) => { b.visible = on2; if (on2) { s.ph += dt / 1000 * s.bub * .25; const y = ((s.ph + k / 7) % 1); b.position.set(Math.sin(k * 2.1 + s.ph * 3) * .45, 1 + y * Math.max(.5, s.t.level - 1), Math.cos(k * 1.7) * .4); any = true; } }); });
      if (any) st.invalidate();
      return true;
    });
    const tubeOf = (ti, i) => Object.assign({}, cfg.tubes[i], (cfg.tests[ti] && cfg.tests[ti].init && cfg.tests[ti].init[i]) || {});
    const stateOf = i => tubeOf(S.test, i);
    function reset(i) {
      const tb = stateOf(i), s = tubes[i], t = s.t;
      t.g.visible = !tb.hide; if (t.label) t.label.text(tb.name).visible(!tb.hide);
      t.set(tb.level == null ? 2.6 : tb.level, tb.c == null ? 0xf4f8ff : tb.c, tb.op == null ? .35 : tb.op);
      t.ppt.material.color.set(tb.solid == null ? 0xffffff : tb.solid); t.ppt.material.opacity = tb.solid == null ? 0 : (tb.solidOp == null ? .95 : tb.solidOp); t.ppt.scale.set(tb.size || 1, .45 * (tb.size || 1), tb.size || 1);
      s.lm.opacity = 0; s.gas.material.opacity = 0; s.paper.visible = false; s.ring.material.opacity = 0; s.bub = 0; st.invalidate();
    }
    const lerp = (a, b, k) => new T.Color(a).lerp(new T.Color(b), Math.max(0, Math.min(1, k)));
    /** Move a tube towards the effect over k from 0 to 1. */
    function apply(i, fx, k, from) {
      const s = tubes[i], t = s.t;
      if (fx.c != null) { t.mat.color.copy(lerp(from.c, fx.c, k)); if (fx.op != null) t.mat.opacity = from.op + (fx.op - from.op) * k; }
      if (fx.ppt !== undefined) { if (fx.ppt == null) { t.ppt.material.opacity = from.pptOp * (1 - k); } else { t.ppt.material.color.copy(lerp(from.ppt, fx.ppt, from.pptOp > .1 ? k : 1)); t.ppt.material.opacity = from.pptOp + ((fx.pptOp == null ? .92 : fx.pptOp) - from.pptOp) * k; const sz = fx.size || 1; t.ppt.scale.set(sz, .45 * sz, sz); } }
      if (fx.solidGone) t.ppt.material.opacity = from.pptOp * (1 - k);
      if (fx.gas != null) { s.gas.material.color.set(fx.gas); s.gas.material.opacity = (fx.gasOp == null ? .35 : fx.gasOp) * k; s.gas.position.y = Math.max(4, t.level) + 2.6; }
      if (fx.paper != null) { s.paper.visible = true; s.paper.material.color.copy(lerp(fx.paperFrom == null ? 0xffffff : fx.paperFrom, fx.paper, k)); }
      if (fx.paperOff) s.paper.visible = false;
      if (fx.layer != null) { s.lm.color.set(fx.layer); s.lm.opacity = (fx.layerOp == null ? .7 : fx.layerOp) * Math.min(1, k * 1.5); s.layer.position.y = fx.layerTop ? Math.max(1.6, t.level - .55) : 1.2; }
      if (fx.ring != null) { s.ring.material.color.set(fx.ring); s.ring.material.opacity = .9 * k; s.ring.position.y = fx.ringY || 4.5; }
      if (fx.bub != null) s.bub = fx.bub * (k > .2 ? 1 : 0);
      if (fx.level != null) t.set(from.level + (fx.level - from.level) * k);
      st.invalidate();
    }
    const snap = i => { const t = tubes[i].t; return { c: t.mat.color.getHex(), op: t.mat.opacity, ppt: t.ppt.material.color.getHex(), pptOp: t.ppt.material.opacity, level: t.level }; };
    async function heat(i, during) {
      const g = tubes[i].t.g, home = g.position.clone(), at = new T.Vector3(burn.g.position.x, 12.4, 4);
      await st.tween(700, k => { g.position.lerpVectors(home, at, k); g.position.y += Math.sin(k * Math.PI) * 6; g.rotation.z = -.5 * k; });
      burn.on(true); await st.tween(1800, k => during && during(k)); burn.on(false);
      await st.tween(700, k => { g.position.lerpVectors(at, home, k); g.position.y += Math.sin(k * Math.PI) * 6; g.rotation.z = -.5 * (1 - k); });
      g.rotation.z = 0; g.position.copy(home);
    }
    async function shake(i) { const g = tubes[i].t.g, x0 = g.position.x; await st.tween(800, k => { g.rotation.z = Math.sin(k * Math.PI * 8) * .25 * (1 - k); g.position.x = x0 + Math.sin(k * Math.PI * 8) * .3 * (1 - k); }, k => k); g.rotation.z = 0; g.position.x = x0; }
    async function flash(i) { const p = tubes[i].t.g.position; glowL.position.set(p.x, p.y + 10, p.z + 3); await st.tween(1500, k => { glowL.intensity = Math.sin(k * Math.PI) * 400; }); glowL.intensity = 0; }
    const droppers = {};
    const dropper = c => droppers[c] || (droppers[c] = G.dropper(c));
    // camera
    const span = n * gap;
    const VIEWS = { all: { theta: .12, phi: 1.1, dist: (st.camera.aspect < .9 ? 1.35 : 1) * (40 + span * .9), target: new T.Vector3(6, 7, 2) }, tubes: { theta: .05, phi: 1.22, dist: (st.camera.aspect < .9 ? 1.3 : 1) * (18 + span * .85), target: new T.Vector3(-2, 7, 2) } };
    camSet(st, VIEWS, "all");
    ctx.views([["all", "සියල්ල"], ["tubes", "පරීක්ෂා නළ"]], "all", k => st.fly(VIEWS[k]));
    // state, rendering
    const key = "px-" + cfg.key + "-obs", obs = PX.store.get(key, {}); const save = () => PX.store.set(key, obs);
    const S = { test: 0, k: 0, busy: false };
    const freshAll = () => { tubes.forEach((s, i) => reset(i)); S.k = 0; };
    const only = step => step.only || tubes.map((s, i) => i).filter(i => !stateOf(i).hide);
    function table() {
      return cfg.tests.map((x, ti) => {
        const cols = cfg.tubes.map((tb, q) => q).filter(q => !tubeOf(ti, q).hide);
        const rows = x.steps.map((s, j) => "<tr><td>" + s.btn + "</td>" + cols.map(q => { const fx = s.fx[q]; return "<td>" + (obs[ti] && obs[ti][j] && fx ? sw(fx.ppt != null ? fx.ppt : fx.paper != null ? fx.paper : fx.ring != null ? fx.ring : fx.c) + (fx.txt || "") + (fx.later && fx.later.txt ? "; " + fx.later.txt : "") : obs[ti] && obs[ti][j] ? "—" : "") + "</td>"; }).join("") + "</tr>").join("");
        const done = obs[ti] && x.steps.every((s, j) => obs[ti][j]);
        const inf = done && x.inf ? (Array.isArray(x.inf) ? "<tr><td>අනුමිතිය</td>" + cols.map(q => "<td>" + (x.inf[q] || "") + "</td>").join("") + "</tr>" : '<tr><td>අනුමිතිය</td><td colspan="' + cols.length + '">' + x.inf + "</td></tr>") : "";
        return '<div class="px-tbl"><h4>' + x.name + (ti === 0 && Object.keys(obs).length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + '</h4><div class="px-tw"><table><thead><tr><th>පියවර</th>' + cols.map(q => { const tb = tubeOf(ti, q); return "<th>" + (tb.col || tb.name) + "</th>"; }).join("") + "</tr></thead><tbody>" + rows + inf + "</tbody></table></div></div>";
      }).join("");
    }
    function render() {
      const x = cfg.tests[S.test], step = x.steps[S.k];
      const chips = cfg.tests.length > 1 ? '<div class="px-chips">' + cfg.tests.map((y, i) => '<button type="button" class="px-chip" data-t="' + i + '" aria-pressed="' + (i === S.test) + '"' + (S.busy ? " disabled" : "") + ">" + (y.chip || (i + 1)) + (obs[i] && y.steps.every((s, j) => obs[i][j]) ? " ✓" : "") + "</button>").join("") + "</div>" : "";
      const who = step ? only(step).map(i => stateOf(i).name).join(", ") : "";
      const h = ui.step(S.test + 1, cfg.tests.length, x.name, x.desc || cfg.desc || "",
        chips + (step ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxDo"' + (S.busy ? " disabled" : "") + ">" + (only(step).length < tubes.length ? who + ": " : "") + step.btn + "</button></div>" : '<p class="px-tip">✓ මෙම පරීක්ෂාව අවසන්. නිරීක්ෂණ හා අනුමිති පහත වගුවේ ඇත.</p><div class="px-row"><button type="button" class="px-btn wide" id="pxFresh">නළ සෝදා නැවුම් සාම්පල ගන්න</button></div>') + (cfg.note ? '<p class="px-tip">' + cfg.note + "</p>" : ""));
      ctx.pane.innerHTML = h + table(); wire();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු නිරීක්ෂණ මකන්නද?")) { for (const k in obs) delete obs[k]; save(); ctx.results.clear(); freshAll(); render(); } });
      pane.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { S.test = +b.dataset.t; freshAll(); render(); });
      on(pane, "#pxFresh", () => { freshAll(); render(); });
      on(pane, "#pxDo", async () => {
        const step = cfg.tests[S.test].steps[S.k]; S.busy = true; render(); st.fly(VIEWS.tubes);
        for (const i of only(step)) {
          const fx = step.fx[i]; if (!fx) continue;
          const from = snap(i);
          if (step.heat) await heat(i, k => apply(i, fx, k, from));
          else if (step.drops) await G.drops(dropper(step.col == null ? 0xf4f7ff : step.col), tubes[i].t, step.drops, step.col == null ? 0xf4f7ff : step.col, j => { const k = (j + 1) / step.drops; if (fx.level == null) tubes[i].t.set(from.level + .1 * (j + 1)); apply(i, fx, k, Object.assign({}, from, { level: from.level })); });
          else await st.tween(step.ms || 900, k => apply(i, fx, k, from));
          if (step.shake) await shake(i);
          if (fx.flash) await flash(i);
          if (fx.later) { const f2 = snap(i), lt = fx.later; await st.tween(lt.ms || 1600, k => apply(i, lt, k, f2)); }
        }
        obs[S.test] = obs[S.test] || {}; obs[S.test][S.k] = 1; save(); ctx.results.add({ t: S.test, s: S.k, ts: Date.now() });
        S.k++; S.busy = false; render();
      });
    }
    freshAll(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { B, T, st, tubes, render, VIEWS };
  }
  PX.obsLab = ObsLab;

  /* ============================================================
     9 s block metals with air, water and acid
     ============================================================ */
  PX.register({ id: "sblock9", guide: guide9, build: ctx => { ObsLab(ctx, LAB9); return { dispose() {} }; } });
  const MG = 0xc8ccd2, NA = 0xe9edf1, PINK = 0xe0469a;
  const LAB9 = {
    key: "sblock9", stagger: true,
    tubes: [
      { name: "Na කැබැල්ල", col: "Na", level: 0, solid: NA, size: .9 },
      { name: "Mg පටිය", col: "Mg (වාතය)", level: 0, solid: MG, size: .7 },
      { name: "ජලය + ෆීනොප්තලීන් (Na)", col: "Na + ජලය", c: 0xeaf6ff, op: .35, level: 7 },
      { name: "Mg + සීතල ජලය", col: "Mg + සීතල ජලය", c: 0xeaf6ff, op: .35, level: 6, solid: MG, size: .6 },
      { name: "Mg + ජලය (රත්)", col: "Mg + උණු ජලය", c: 0xeaf6ff, op: .35, level: 6, solid: MG, size: .6 },
      { name: "Mg + තනුක HCl", col: "Mg + HCl", c: 0xf4f8ff, op: .35, level: 5, solid: MG, size: .6 }
    ],
    tests: [
      { name: "1 – 4: වාතය සමඟ", chip: "වාතය", desc: "s ගොනුවේ මූලද්‍රව්‍ය විද්‍යාගාරයේ ගබඩා කර ඇති ආකාරය සටහන් කරන්න (Na භූමිතෙල් තුළ). Na කැබැල්ලක් කපා අලුතින් කැපූ පෘෂ්ඨය මිනිත්තු 5 ක් පමණ වාතයට නිරාවරණය කළ විට සිදු වන වෙනස නිරීක්ෂණය කරන්න. 5 cm පමණ දිග Mg පටියක් වැලි කඩදාසියෙන් පිරිසිදු කර මිනිත්තු 15 ක් වාතයට නිරාවරණය කර නිරීක්ෂණ සටහන් කරන්න. Mg පටියක් වාතයේ රත් කරන්න.",
        steps: [
          { btn: "Na කැබැල්ල කපා මිනිත්තු 5 ක් වාතයේ තබන්න", only: [0], ms: 2200, fx: [{ ppt: 0xd7d4cc, txt: "අලුත් පෘෂ්ඨය දිලිසෙන රිදී පැහැ ය; මිනිත්තු 5 කින් අඳුරු වී සුදු ආවරණයකින් වැසේ" }] },
          { btn: "Mg පටිය වැලි කඩදාසියෙන් පිරිසිදු කර මිනිත්තු 15 ක් තබන්න", only: [1], ms: 1800, fx: [null, { ppt: 0xb9bdc2, txt: "පිරිසිදු කළ පෘෂ්ඨය දිලිසේ; මිනිත්තු 15 කින් ඉතා සෙමින් මඳක් අඳුරු වේ" }] },
          { btn: "Mg පටිය වාතයේ රත් කරන්න", only: [1], heat: true, fx: [null, { ppt: 0xf7f7f2, flash: true, txt: "දීප්තිමත් සුදු ආලෝකයක් සමඟ දැවී සුදු කුඩු (MgO) ඉතිරි වේ" }] }
        ], inf: ["4Na + O₂ → 2Na₂O (ඉක්මනින් ඔක්සිකරණය වේ; එබැවින් Na භූමිතෙල් තුළ ගබඩා කෙරේ)", "2Mg + O₂ → 2MgO (කාමර උෂ්ණත්වයේ දී ඉතා සෙමින්; රත් කළ විට දීප්තිමත්ව දැවේ)", "", "", "", ""] },
      { name: "5 – 8: ජලය හා අම්ල සමඟ", chip: "ජලය / අම්ල", desc: "ජල බඳුනක් අර්ධයක් පමණ ජලයෙන් පුරවා ෆීනොප්තලීන් ස්වල්පයක් එක් කරන්න. කුඩා Na කැබැල්ලක් පෙරහන් කඩදාසියකින් පිරිසිදු කර ජලයට දමන්න (ඇස් ආවරණ!). වැලි කඩදාසියෙන් පිරිසිදු කළ Mg පටි ෆීනොප්තලීන් සහිත ජලයට (සීතල හා රත් කළ) ද, තනුක HCl වලට ද දමා නිරීක්ෂණ සටහන් කරන්න.",
        steps: [
          { btn: "කුඩා Na කැබැල්ලක් දමන්න", only: [2], ms: 2600, fx: [null, null, { c: PINK, op: .7, bub: 9, gas: 0xffffff, gasOp: .15, txt: "Na ජලය මත පාවෙමින් දිය වී ගෝලයක් ලෙස ඉක්මනින් ඒ මේ අත දිව යයි; වායුව පිට වේ (හිස් ශබ්දය); ද්‍රාවණය රෝස පැහැ වේ" }] },
          { btn: "Mg පටියක් දමා ෆීනොප්තලීන් එක් කරන්න", only: [3], ms: 2400, fx: [null, null, null, { c: 0xf6dce8, op: .4, bub: 1, txt: "ඉතා සෙමින් ඉතා කුඩා බුබුළු; වර්ණය ඉතා ලා රෝස (දිගු වේලාවකට පසු)" }] },
          { btn: "Mg හා ජලය රත් කරන්න", only: [4], heat: true, fx: [null, null, null, null, { c: 0xe58ab8, op: .55, bub: 5, txt: "බුබුළු පිට වේ; ද්‍රාවණය රෝස පැහැ වේ" }] },
          { btn: "තනුක HCl එක් කරන්න", only: [5], drops: 6, fx: [null, null, null, null, null, { bub: 12, ppt: null, txt: "ප්‍රබල ලෙස බුබුළු (H₂) පිට වේ; Mg දිය වී යයි; නළය උණුසුම් වේ" }] }
        ], inf: ["", "", "2Na + 2H₂O → 2NaOH + H₂ (ඉතා ප්‍රබල; NaOH නිසා රෝස)", "Mg + 2H₂O → Mg(OH)₂ + H₂ (ඉතා සෙමින්)", "රත් කළ විට වේගවත් වේ", "Mg + 2HCl → MgCl₂ + H₂"] }
    ],
    note: "පූර්වෝපාය: සෝඩියම් අම්ල ද්‍රාවණයකට කිසිවිටෙක නොදමන්න (පුපුරා යා හැකි ය). ඇස් ආවරණ හා අත්වැසුම් පළඳින්න."
  };

  /* ============================================================
     11 Identifying anions
     ============================================================ */
  PX.register({ id: "anion11", guide: guide11, build: ctx => { ObsLab(ctx, LAB11); return { dispose() {} }; } });
  const W0 = 0xf4f8ff, WHITE = 0xf7f7f2;
  const LAB11 = {
    key: "anion11", stagger: true,
    tubes: [{ name: "SO₄²⁻" }, { name: "SO₃²⁻" }, { name: "S²⁻" }, { name: "S₂O₃²⁻" }, { name: "NO₃⁻" }, { name: "NO₂⁻" }, { name: "CO₃²⁻" }],
    tests: [
      { name: "SO₄²⁻, SO₃²⁻ හා BaCl₂", chip: "BaCl₂", desc: "එක් එක් ඇනායන ද්‍රාවණයෙන් 1 cm³ පමණ පරීක්ෂා නළවලට ගෙන ඇත. SO₄²⁻ හා SO₃²⁻ නළවලට BaCl₂ ද්‍රාවණය 1 cm³ පමණ එක් කර ඉන් පසු තනුක HCl එක් කරන්න.",
        steps: [{ btn: "BaCl₂ ද්‍රාවණය එක් කරන්න", only: [0, 1], drops: 5, col: W0, fx: [{ ppt: WHITE, txt: "සුදු අවක්ෂේපයක් (BaSO₄)" }, { ppt: WHITE, txt: "සුදු අවක්ෂේපයක් (BaSO₃)" }] },
          { btn: "තනුක HCl එක් කරන්න", only: [0, 1], drops: 5, col: W0, fx: [{ txt: "අවක්ෂේපය දිය නොවේ" }, { ppt: null, bub: 2, txt: "අවක්ෂේපය දිය වේ (SO₂ පිට වේ)" }] }],
        inf: ["Ba²⁺ + SO₄²⁻ → BaSO₄(s); අම්ලයේ අද්‍රාව්‍ය ය", "Ba²⁺ + SO₃²⁻ → BaSO₃(s); BaSO₃ + 2H⁺ → Ba²⁺ + SO₂ + H₂O", "", "", "", "", ""] },
      { name: "SO₃²⁻: තනුක HCl හා ආම්ලික K₂Cr₂O₇ පත්‍රය", chip: "SO₃²⁻", steps: [{ btn: "ඝන සංයෝගයට තනුක HCl එක් කර රත් කර, ආම්ලික K₂Cr₂O₇ තෙත් කළ පෙරහන් කඩදාසියක් කට අසල අල්ලන්න", only: [1], heat: true, fx: [null, { bub: 4, gas: 0xffffff, gasOp: .1, paper: 0x2e8b57, paperFrom: 0xf28c28, txt: "ගැස්සෙන ගන්ධයක් ඇති වායුවක්; තැඹිලි K₂Cr₂O₇ පත්‍රය කොළ පැහැ වේ" }] }],
        inf: ["", "SO₃²⁻ + 2H⁺ → SO₂ + H₂O; SO₂ මගින් Cr₂O₇²⁻ (තැඹිලි) Cr³⁺ (කොළ) බවට ඔක්සිහරණය වේ", "", "", "", "", ""] },
      { name: "S²⁻ අයන", chip: "S²⁻", steps: [{ btn: "AgNO₃ ද්‍රාවණය එක් කරන්න", only: [2], drops: 4, fx: [null, null, { ppt: 0x1a1a1a, txt: "කළු අවක්ෂේපයක් (Ag₂S)" }] },
        { btn: "ඝන සංයෝගයට තනුක HCl එක් කර Pb(CH₃COO)₂ තෙත් කළ පෙරහන් කඩදාසියක් අල්ලන්න", only: [2], drops: 5, fx: [null, null, { bub: 3, paper: 0x2a2a2a, txt: "කුණු බිත්තර ගන්ධය; පත්‍රය කළු පැහැ වේ (PbS)" }] }],
        inf: ["", "", "2Ag⁺ + S²⁻ → Ag₂S(s) (කළු); S²⁻ + 2H⁺ → H₂S; Pb²⁺ + H₂S → PbS(s) (කළු)", "", "", "", ""] },
      { name: "S₂O₃²⁻ අයන", chip: "S₂O₃²⁻", steps: [
        { btn: "තනුක HCl එක් කර වහාම හා ටික වේලාවකට පසු නිරීක්ෂණය කරන්න", only: [3], drops: 5, fx: [null, null, null, { bub: 1, txt: "වහාම වෙනසක් නැත", later: { ms: 2400, c: 0xf2e7a8, op: .75, txt: "ටික වේලාවකින් කහ පැහැති අවලම්බනයක් (S) සෑදේ" } }] },
        { btn: "ආම්ලික K₂Cr₂O₇ පත්‍රය කට අසල අල්ලන්න", only: [3], ms: 1200, fx: [null, null, null, { paper: 0x2e8b57, paperFrom: 0xf28c28, txt: "පත්‍රය තැඹිලි සිට කොළ පැහැ වේ (SO₂)" }] },
        { btn: "නැවුම් සාම්පලයකට AgNO₃ එක් කර රත් කරන්න", only: [3], heat: true, fx: [null, null, null, { c: 0xeaf6ff, op: .35, ppt: WHITE, txt: "සුදු අවක්ෂේපයක්", later: { ms: 2600, ppt: 0x1a1a1a, txt: "කහ → දුඹුරු → කළු බවට හැරේ (Ag₂S)" } }] },
        { btn: "Pb(CH₃COO)₂ එක් කර රත් කරන්න", only: [3], heat: true, fx: [null, null, null, { ppt: WHITE, txt: "සුදු අවක්ෂේපයක්", later: { ms: 2200, ppt: 0x1a1a1a, txt: "රත් කළ විට කළු වේ (PbS)" } }] }],
        inf: ["", "", "", "S₂O₃²⁻ + 2H⁺ → S(s) + SO₂ + H₂O; Ag₂S₂O₃ හා PbS₂O₃ රත් කළ විට කළු සල්ෆයිඩ බවට වියෝජනය වේ", "", "", ""] },
      { name: "NO₃⁻ හා NO₂⁻ අයන", chip: "NO₃⁻ / NO₂⁻", steps: [
        { btn: "දුඹුරු මුදු පරීක්ෂාව: FeSO₄ 3 cm³ එක් කර නළයේ බිත්තිය දිගේ සාන්ද්‍ර H₂SO₄ සෙමින් එක් කරන්න", only: [4], ms: 2400, fx: [null, null, null, null, { level: 6.5, layer: 0xf3f1ea, layerOp: .4, ring: 0x5a2d0c, ringY: 2.4, txt: "ස්තර දෙක අතුරු මුහුණතේ දුඹුරු මුද්දක් සෑදේ" }] },
        { btn: "ඝන NO₂⁻ සංයෝගයට තනුක HCl එක් කරන්න", only: [5], drops: 5, fx: [null, null, null, null, null, { bub: 3, gas: 0x9a4a1a, gasOp: .45, txt: "නළයේ කට අසල දුඹුරු වායුවක් (NO₂)" }] },
        { btn: "Al කුඩු / ඩෙවාඩාගේ මිශ්‍ර ලෝහය හා සාන්ද්‍ර NaOH එක් කර උණුසුම් කර, තෙත් රතු ලිට්මස් පත්‍රයක් අල්ලන්න", only: [4, 5], heat: true, fx: [null, null, null, null, { bub: 3, paper: 0x3b5bdb, paperFrom: 0xe03131, txt: "රතු ලිට්මස් නිල් පැහැ වේ (NH₃)" }, { bub: 3, paper: 0x3b5bdb, paperFrom: 0xe03131, txt: "රතු ලිට්මස් නිල් පැහැ වේ (NH₃)" }] }],
        inf: ["", "", "", "", "NO₃⁻ + 3Fe²⁺ + 4H⁺ → NO + 3Fe³⁺ + 2H₂O; Fe²⁺ + NO → [Fe(NO)]²⁺ (දුඹුරු මුද්ද); Al/OH⁻ මගින් NH₃ බවට ඔක්සිහරණය", "2NO₂⁻ + 2H⁺ → NO + NO₂ + H₂O (දුඹුරු); NH₃ ද ලැබේ", ""] },
      { name: "CO₃²⁻ අයන", chip: "CO₃²⁻", steps: [
        { btn: "ඝන කාබනේට් (~0.5 g) ට තනුක HCl එක් කර වායුව හුණු දියරය හරහා යවන්න", only: [6], drops: 6, fx: [null, null, null, null, null, null, { bub: 10, paper: 0xf3f3ee, paperFrom: 0xeaf6ff, txt: "ප්‍රබල බුබුළු; හුණු දියරය කිරි පැහැ වේ" }] },
        { btn: "වැඩිපුර වායුව හුණු දියරය හරහා යැවීම දිගටම කරන්න", only: [6], ms: 2200, fx: [null, null, null, null, null, null, { bub: 6, paper: 0xeaf6ff, paperFrom: 0xf3f3ee, txt: "කිරි පැහැය අතුරුදහන් වී නැවත පැහැදිලි වේ" }] }],
        inf: ["", "", "", "", "", "", "CO₃²⁻ + 2H⁺ → CO₂ + H₂O; Ca(OH)₂ + CO₂ → CaCO₃(s) + H₂O; CaCO₃ + CO₂ + H₂O → Ca(HCO₃)₂ (ද්‍රාව්‍ය)"] }
    ],
    note: "වර්ණ පත්‍රය (කඩදාසිය) නළයේ කට අසල පෙන්වා ඇත. CO₃²⁻ පරීක්ෂාවේ දී එය හුණු දියරයේ පෙනුම නිරූපණය කරයි."
  };

  /* ============================================================
     15 Ammonia and ammonium salts
     ============================================================ */
  PX.register({ id: "ammonia15", guide: guide15, build: ctx => { ObsLab(ctx, LAB15); return { dispose() {} }; } });
  const RL = 0xe03131, BL = 0x3b5bdb, NES = 0x8a4b12;
  const LAB15 = {
    key: "ammonia15", gap: 6,
    tubes: [{ name: "සාන්ද්‍ර NH₃ බෝතලය", col: "1. සාන්ද්‍ර NH₃", level: 9, c: 0xf2f6fb }, { name: "NH₄⁺ ලවණය + NaOH", col: "2. NH₄⁺ ලවණය + NaOH", level: 3, solid: WHITE, size: .7 }, { name: "තනුක NH₃ ද්‍රාවණය", col: "3. තනුක NH₃", level: 6, c: 0xf2f6fb }, { name: "NH₄Cl ද්‍රාවණය", col: "4. NH₄Cl ද්‍රාවණය", level: 6, c: 0xf4f8ff }],
    tests: [
      { name: "1. සාන්ද්‍ර ඇමෝනියා බෝතලය", chip: "1", desc: "සාන්ද්‍ර ඇමෝනියා බෝතලයේ කට අසල නෙස්ලර් ප්‍රතිකාරකයේ ගිල්වූ පෙරහන් කඩදාසියක්, සාන්ද්‍ර HCl තෙත් කළ වීදුරු කූරක් හා ලිට්මස් පත්‍ර අල්ලන්න.",
        steps: [{ btn: "තෙත් රතු ලිට්මස් අල්ලන්න", only: [0], ms: 1200, fx: [{ paper: BL, paperFrom: RL, txt: "තෙත් රතු ලිට්මස් නිල් වේ; නිල් ලිට්මස් වෙනසක් නැත" }] }, { btn: "සාන්ද්‍ර HCl තෙත් කළ වීදුරු කූර අල්ලන්න", only: [0], ms: 1400, fx: [{ gas: 0xffffff, gasOp: .55, txt: "ඝන සුදු දුමාරයක් (NH₄Cl)" }] }, { btn: "නෙස්ලර් පත්‍රය අල්ලන්න", only: [0], ms: 1400, fx: [{ paper: NES, paperFrom: 0xfbf7d8, txt: "පත්‍රය තද දුඹුරු පැහැ වේ" }] }],
        inf: ["NH₃ භාස්මික ය; NH₃ + HCl → NH₄Cl (සුදු දුමාරය); නෙස්ලර් ප්‍රතිකාරකය (K₂HgI₄) සමඟ දුඹුරු", "", "", ""] },
      { name: "2. ඇමෝනියම් ලවණයක් හා NaOH", chip: "2", desc: "බොයිලින් නළයකට ඇමෝනියම් ලවණයක් ස්වල්පයක් දමා ජලීය NaOH එක් කරන්න. පිට වන වායුව නෙස්ලර් ප්‍රතිකාරකයේ ගිල්වූ පත්‍රයකින්, සාන්ද්‍ර HCl ගිල්වූ වීදුරු කූරකින් හා ලිට්මස් පත්‍රවලින් පරීක්ෂා කරන්න.",
        steps: [{ btn: "ජලීය NaOH එක් කර උණුසුම් කරන්න", only: [1], heat: true, fx: [null, { c: 0xf2f6fb, op: .3, level: 5, solidGone: true, bub: 3, txt: "ඇමෝනියා ගන්ධය සහිත වායුවක් පිට වේ" }] }, { btn: "තෙත් රතු ලිට්මස්, HCl කූර හා නෙස්ලර් පත්‍රය අල්ලන්න", only: [1], ms: 1800, fx: [null, { paper: NES, paperFrom: RL, gas: 0xffffff, gasOp: .5, txt: "රතු ලිට්මස් නිල් වේ; සුදු දුමාරය; නෙස්ලර් පත්‍රය දුඹුරු වේ" }] }],
        inf: ["", "NH₄⁺ + OH⁻ → NH₃ + H₂O", "", ""] },
      { name: "3, 4. තනුක NH₃ හා NH₄Cl ද්‍රාවණ", chip: "3, 4", desc: "ඇමෝනියාවේ තනුක ද්‍රාවණයක් සාදා ලිට්මස් පත්‍රවලින් හා නෙස්ලර් ප්‍රතිකාරක බිංදු කිහිපයකින් පරීක්ෂා කරන්න. ඝන NH₄Cl ස්වල්පයක් ජලයේ දිය කර එලෙසම පරීක්ෂා කරන්න.",
        steps: [{ btn: "ලිට්මස් පත්‍රවලින් පරීක්ෂා කරන්න", only: [2, 3], ms: 1200, fx: [null, null, { paper: BL, paperFrom: RL, txt: "රතු ලිට්මස් නිල් වේ (භාස්මික)" }, { paper: 0xe8597a, paperFrom: BL, txt: "නිල් ලිට්මස් මඳක් රතු වේ (දුර්වල ආම්ලික)" }] }, { btn: "නෙස්ලර් ප්‍රතිකාරක බිංදු කිහිපයක් එක් කරන්න", only: [2, 3], drops: 3, col: 0xfbf7d8, fx: [null, null, { c: NES, op: .75, ppt: 0x6b3a12, txt: "දුඹුරු පැහැ / දුඹුරු අවක්ෂේපයක්" }, { c: NES, op: .7, ppt: 0x6b3a12, txt: "දුඹුරු පැහැ / දුඹුරු අවක්ෂේපයක්" }] }],
        inf: ["", "", "NH₃ + H₂O ⇌ NH₄⁺ + OH⁻", "NH₄⁺ + H₂O ⇌ NH₃ + H₃O⁺; NH₄⁺ ද නෙස්ලර් සමඟ දුඹුරු"] }
    ],
    note: "ලිට්මස් / නෙස්ලර් පත්‍රය හා දුමාරය නළයේ කට අසල පෙන්වා ඇත. පූර්වෝපාය: ඇමෝනියා ආශ්වාස නොකරන්න; නෙස්ලර් ප්‍රතිකාරකය විෂ ය."
  };

  /* ============================================================
     16 Solubility of salts of s block elements
     ============================================================ */
  PX.register({ id: "solub16", guide: guide16, build: ctx => { ObsLab(ctx, LAB16); return { dispose() {} }; } });
  const CAT = ["K⁺", "Mg²⁺", "Ca²⁺", "Sr²⁺", "Ba²⁺"];
  const P = (c, t) => ({ ppt: c == null ? WHITE : c, txt: t || "සුදු අවක්ෂේපයක්" }), N = () => ({ txt: "අවක්ෂේපයක් නැත" });
  const ANIONS = [
    ["NaCl", [N(), N(), N(), N(), N()]], ["NaBr", [N(), N(), N(), N(), N()]], ["NaI", [N(), N(), N(), N(), N()]],
    ["NaOH", [N(), P(), P(null, "සුදු අවක්ෂේපයක් (ස්වල්පයක්)"), P(null, "ඉතා සුළු සුදු ආවිලතාවක්"), N()]],
    ["Na₂S", [N(), P(null, "සුදු අවක්ෂේපයක් (Mg(OH)₂; S²⁻ ජල විච්ඡේදනය)"), N(), N(), N()]], ["NaNO₃", [N(), N(), N(), N(), N()]], ["NaNO₂", [N(), N(), N(), N(), N()]],
    ["Na₂CO₃", [N(), P(), P(), P(), P()]], ["NaHCO₃", [N(), N(), N(), N(), N()]],
    ["Na₂SO₄", [N(), N(), P(null, "සුදු අවක්ෂේපයක් (සෙමින්, ස්වල්පයක්)"), P(), P()]], ["Na₂SO₃", [N(), N(), P(), P(), P()]],
    ["Na₂C₂O₄", [N(), N(), P(), P(), P()]], ["Na₃PO₄", [N(), P(), P(), P(), P()]],
    ["Na₂CrO₄", [{ c: 0xf2d13a, op: .6, txt: "අවක්ෂේපයක් නැත (කහ ද්‍රාවණය)" }, { c: 0xf2d13a, op: .6, txt: "අවක්ෂේපයක් නැත (කහ)" }, { c: 0xf2d13a, op: .6, txt: "අවක්ෂේපයක් නැත (කහ)" }, { c: 0xf2d13a, op: .55, ppt: 0xf2c200, txt: "කහ අවක්ෂේපයක් (SrCrO₄)" }, { c: 0xf2d13a, op: .5, ppt: 0xf2c200, txt: "කහ අවක්ෂේපයක් (BaCrO₄)" }]]
  ];
  const LAB16 = {
    key: "solub16",
    tubes: CAT.map(c => ({ name: c, level: 2.6 })),
    tests: ANIONS.map(([a, fx]) => ({ name: a + " බිංදුවෙන් බිංදුව", chip: a, desc: "එක් එක් කැටායන ද්‍රාවණයෙන් (0.1 mol dm⁻³) 1 ml බැගින් වෙන වෙනම පරීක්ෂා නළවලට ගෙන ඇත. කලතමින් " + a + " ද්‍රාවණය බිංදුවෙන් බිංදුව එක් කර ඇති වන වර්ණ හෝ අවක්ෂේප සටහන් කරන්න.", steps: [{ btn: a + " බිංදුවෙන් බිංදුව එක් කරන්න", drops: 4, col: a === "Na₂CrO₄" ? 0xf2d13a : W0, fx: fx.map(f => Object.assign({}, f)) }] }))
  };

  /* ============================================================
     18 Colours of d block ions in water
     ============================================================ */
  PX.register({ id: "dcol18", guide: guide18, build: ctx => { ObsLab(ctx, LAB18); return { dispose() {} }; } });
  const D18 = [["CrCl₃", "Cr³⁺", 0x2f6e4f, .7, 0x3d6b4a, "තද කොළ"], ["MnSO₄", "Mn²⁺", 0xf6e3ea, .3, 0xf2d7df, "ඉතා ලා රෝස (අවර්ණ ආසන්න)"], ["FeSO₄", "Fe²⁺", 0xcfe8c0, .45, 0xa9d68f, "ලා කොළ"], ["FeCl₃", "Fe³⁺", 0xd9a441, .65, 0xc98b2a, "කහ දුඹුරු"], ["Co(NO₃)₂", "Co²⁺", 0xe78aa3, .6, 0xc2456a, "රෝස"], ["CuSO₄", "Cu²⁺", 0x4fa3e0, .65, 0x3b7fd0, "නිල්"], ["Ni(NO₃)₂", "Ni²⁺", 0x6fbf73, .6, 0x4f9f56, "කොළ"], ["ZnSO₄", "Zn²⁺", 0xf4f8ff, .3, 0xf7f7f2, "අවර්ණ"]];
  const LAB18 = {
    key: "dcol18", stagger: true,
    tubes: D18.map(x => ({ name: x[0], col: x[0] + " (" + x[1] + ")", level: 0, solid: x[4], size: .8 })),
    tests: [{ name: "ජලීය ද්‍රාවණවල වර්ණ", desc: "ඉහත සඳහන් රසායනික සංයෝගවලින් 0.5 g පමණ බැගින් කිරා වෙන වෙනම පරීක්ෂා නළවලට දමා ලේබල් කර ඇත. එක් එක් නළයට ආසුත ජලය 10 cm³ පමණ එක් කර වීදුරු කූරකින් හොඳින් දිය කරන්න. ජලීය ද්‍රාවණවල වර්ණ වගුවේ සටහන් කරන්න.",
      steps: [{ btn: "ආසුත ජලය 10 cm³ එක් කර දිය කරන්න", ms: 900, shake: true, fx: D18.map(x => ({ level: 7, c: x[2], op: x[3], solidGone: true, txt: x[5] })) }],
      inf: D18.map(x => x[1] === "Zn²⁺" ? "[Zn(H₂O)₆]²⁺ — 3d¹⁰; යුගල නොවූ ඉලෙක්ට්‍රෝන නැති නිසා අවර්ණ" : "[" + x[1].replace(/[²³]⁺/, "") + "(H₂O)₆]" + x[1].replace(/^[A-Za-z]+/, "") + " — අර්ධ පිරුණු 3d කාක්ෂික නිසා වර්ණවත්") }]
  };

  /* ============================================================
     21 Cu(II), Ni(II), Co(II) with HCl and NH3
     ============================================================ */
  PX.register({ id: "cplx21", guide: guide21, build: ctx => { ObsLab(ctx, LAB21); return { dispose() {} }; } });
  const LAB21 = {
    key: "cplx21", gap: 6,
    tubes: [{ name: "Cu²⁺", c: 0x4fa3e0, op: .6 }, { name: "Ni²⁺", c: 0x6fbf73, op: .6 }, { name: "Co²⁺", c: 0xe78aa3, op: .6 }],
    tests: [
      { name: "ඇමෝනියා ද්‍රාවණය සමඟ", chip: "NH₃", desc: "එක් එක් ලෝහ අයන ද්‍රාවණයෙන් 1 cm³ බැගින් ගෙන ජලීය ද්‍රාවණයේ වර්ණය සටහන් කරන්න. තනුක NH₄OH බිංදු කිහිපයක්, ඉන් පසු සාන්ද්‍ර NH₃ බිංදු කිහිපයක් හා අවසානයේ සාන්ද්‍ර NH₃ වැඩිපුර එක් කර වර්ණ සටහන් කරන්න.",
        steps: [
          { btn: "තනුක NH₄OH බිංදු කිහිපයක් එක් කරන්න", drops: 3, col: 0xf2f6fb, fx: [{ c: 0xb9dcf3, op: .4, ppt: 0x6fb4e8, txt: "ලා නිල් අවක්ෂේපයක්" }, { c: 0xcfe8c9, op: .4, ppt: 0x8fd18a, txt: "කොළ අවක්ෂේපයක්" }, { c: 0xe9c7d3, op: .4, ppt: 0x4f74c9, txt: "නිල් අවක්ෂේපයක් (ක්‍රමයෙන් රෝස වේ)" }] },
          { btn: "සාන්ද්‍ර NH₃ බිංදු කිහිපයක් එක් කරන්න", drops: 3, col: 0xf2f6fb, fx: [{ c: 0x3d6fd6, op: .65, ppt: 0x6fb4e8, pptOp: .5, txt: "අවක්ෂේපය දිය වීමට පටන් ගනී; තද නිල් පැහැය" }, { c: 0x8fb0d8, op: .5, ppt: 0x8fd18a, pptOp: .5, txt: "අවක්ෂේපය දිය වීමට පටන් ගනී" }, { c: 0xd8b98a, op: .5, ppt: 0xe08aa3, pptOp: .6, txt: "රෝස අවක්ෂේපයක්; ද්‍රාවණය කහ-දුඹුරු වෙයි" }] },
          { btn: "සාන්ද්‍ර NH₃ වැඩිපුර එක් කරන්න", drops: 5, col: 0xf2f6fb, fx: [{ c: 0x1d3fbf, op: .85, ppt: null, txt: "තද නිල් ද්‍රාවණය ([Cu(NH₃)₄]²⁺)" }, { c: 0x7b6fd6, op: .65, ppt: null, txt: "නිල්-දම් ද්‍රාවණය ([Ni(NH₃)₆]²⁺)" }, { c: 0xc9a25a, op: .65, ppt: null, txt: "කහ-දුඹුරු ද්‍රාවණය ([Co(NH₃)₆]²⁺, වාතයේ දී අඳුරු වේ)" }] }],
        inf: ["[Cu(H₂O)₆]²⁺ (නිල්) → Cu(OH)₂ → [Cu(NH₃)₄(H₂O)₂]²⁺ (තද නිල්)", "[Ni(H₂O)₆]²⁺ (කොළ) → Ni(OH)₂ → [Ni(NH₃)₆]²⁺ (නිල්-දම්)", "[Co(H₂O)₆]²⁺ (රෝස) → Co(OH)₂ → [Co(NH₃)₆]²⁺ (කහ-දුඹුරු)"] },
      { name: "සාන්ද්‍ර HCl සමඟ", chip: "HCl", desc: "නැවුම් ලෝහ අයන ද්‍රාවණ 1 cm³ බැගින් ගෙන සාන්ද්‍ර HCl එක් කර වර්ණ සටහන් කරන්න.",
        steps: [{ btn: "සාන්ද්‍ර HCl එක් කරන්න", drops: 6, col: 0xf6fbe4, fx: [{ c: 0x9bc93a, op: .65, txt: "කහ-කොළ පැහැය ([CuCl₄]²⁻)" }, { c: 0x9fc96a, op: .6, txt: "කොළ / කහ-කොළ පැහැය" }, { c: 0x2b55c7, op: .75, txt: "තද නිල් පැහැය ([CoCl₄]²⁻)" }] }],
        inf: ["[Cu(H₂O)₆]²⁺ + 4Cl⁻ ⇌ [CuCl₄]²⁻ + 6H₂O", "Cl⁻ ලිගන්ඩ සමඟ කොළ පැහැය", "[Co(H₂O)₆]²⁺ + 4Cl⁻ ⇌ [CoCl₄]²⁻ (නිල්) + 6H₂O"] }
    ]
  };

  /* ============================================================
     17 Thermal stability of carbonates, bicarbonates and nitrates
     ============================================================ */
  PX.register({ id: "therm17", guide: guide17, build: ctx => { ObsLab(ctx, LAB17); return { dispose() {} }; } });
  const LW = 0xeaf6ff, MILK = 0xf3f3ee, SPL = 0xff8c1a, NO2 = 0x9a4a1a;
  const CO3 = [["Na₂CO₃", null, "විනාඩි 5 කට පසුව ද හුණු දියරය වෙනස් නොවේ", "රත් කිරීමෙන් වියෝජනය නොවේ (ඉතා ස්ථායී)"],
    ["NaHCO₃", 20, "තත්පර 20 ක් පමණ තුළ හුණු දියරය කිරි පැහැ වේ; නළයේ බිත්තියේ ජල බිංදු", "2NaHCO₃ → Na₂CO₃ + CO₂ + H₂O"],
    ["K₂CO₃", null, "හුණු දියරය වෙනස් නොවේ", "වියෝජනය නොවේ (ඉතා ස්ථායී)"],
    ["MgCO₃", 45, "තත්පර 45 ක් පමණ තුළ හුණු දියරය කිරි පැහැ වේ", "MgCO₃ → MgO + CO₂"],
    ["CaCO₃", 180, "දැඩි ලෙස මිනිත්තු 3 ක් පමණ රත් කළ පසු හුණු දියරය මඳක් කිරි පැහැ වේ", "CaCO₃ → CaO + CO₂ (ඉහළ උෂ්ණත්වයක දී)"],
    ["SrCO₃", null, "බන්සන් දැල්ලෙන් වෙනසක් නැත (ඉතා සෙමින්)", "ඉතා ඉහළ උෂ්ණත්වයක දී පමණක් වියෝජනය වේ"],
    ["BaCO₃", null, "බන්සන් දැල්ලෙන් වෙනසක් නැත", "වඩාත්ම ස්ථායී II කාණ්ඩ කාබනේට්ටුව"]];
  const NO3 = [["NaNO₃", "o", 70, "දිය වී (විලයනය වී) අවර්ණ වායුවක්; ගිනි පුපුර සහිත කූර තත්පර 70 කින් පමණ දැල්වේ", "2NaNO₃ → 2NaNO₂ + O₂ (දුඹුරු වායුවක් නැත)"],
    ["KNO₃", "o", 90, "විලයනය වී අවර්ණ වායුවක්; ගිනි පුපුර සහිත කූර තත්පර 90 කින් පමණ දැල්වේ", "2KNO₃ → 2KNO₂ + O₂"],
    ["Mg(NO₃)₂", "b", 15, "තත්පර 15 ක් පමණ තුළ දුඹුරු වායුවක්; කූර දැල්වේ", "2Mg(NO₃)₂ → 2MgO + 4NO₂ + O₂"],
    ["Ca(NO₃)₂", "b", 35, "තත්පර 35 ක් පමණ තුළ දුඹුරු වායුවක්", "2Ca(NO₃)₂ → 2CaO + 4NO₂ + O₂"],
    ["Sr(NO₃)₂", "b", 55, "තත්පර 55 ක් පමණ තුළ දුඹුරු වායුවක්", "2Sr(NO₃)₂ → 2SrO + 4NO₂ + O₂"],
    ["Ba(NO₃)₂", "b", 80, "තත්පර 80 ක් පමණ තුළ දුඹුරු වායුවක් (මඳ ප්‍රමාණයක්)", "2Ba(NO₃)₂ → 2BaO + 4NO₂ + O₂"]];
  const LAB17 = {
    key: "therm17", stagger: true, gap: 4.2,
    tubes: CO3.map(x => ({ name: x[0], level: 0, solid: WHITE, size: .7 })),
    tests: [
      { name: "පරීක්ෂාව 1: කාබනේට් හා බයිකාබනේට්", chip: "කාබනේට්", desc: "ඝන කාබනේට් / බයිකාබනේට් 1 g පමණ තාපාංක නළයකට ගෙන නිර්ගම නළයක් සහිත ඇබයක් සවි කරන්න. නිර්ගම නළයේ නිදහස් කෙළවර, පරීක්ෂා නළයක ඇති ½ cm පමණ උස හුණු දියරයට ඇතුළු කරන්න. තාපාංක නළය රත් කරන්න. පිට වන වායුව හා හුණු දියරයේ වර්ණ වෙනස සටහන් කරන්න; වායුව පිට වීමට ගත වන සාපේක්ෂ කාලය සටහන් කරන්න.",
        steps: [{ btn: "එක් එක් නළය රත් කර හුණු දියරය නිරීක්ෂණය කරන්න", heat: true, fx: CO3.map(x => x[1] == null ? { paper: LW, paperFrom: LW, txt: x[2] } : { paper: MILK, paperFrom: LW, bub: 3, txt: x[2] }) }],
        inf: CO3.map(x => x[3]) },
      { name: "පරීක්ෂාව 2: නයිට්‍රේට්", chip: "නයිට්‍රේට්", init: NO3.map(x => ({ name: x[0], level: 0, solid: WHITE, size: .7 })).concat([{ name: "", hide: true }]), desc: "එක් එක් නයිට්‍රේටය තාපාංක නළයකට ගෙන රත් කරන්න. නළයේ කට අසල ගිනි පුපුරක් සහිත කූරක් අල්ලන්න. වර්ණවත් වායුවක් පිට වේ නම් එය පිට වීමට ගත වන කාලය සසඳන්න. අවර්ණ වායුවක් පිට වේ නම් කූර දැල්වීමට ගත වන කාලය මනින්න.",
        steps: [{ btn: "එක් එක් නළය රත් කර ගිනි පුපුර සහිත කූර අල්ලන්න", heat: true, only: [0, 1, 2, 3, 4, 5], fx: NO3.map(x => x[1] === "b" ? { gas: NO2, gasOp: .5, paper: SPL, paperFrom: 0x6b4a2a, ppt: WHITE, txt: x[3] } : { c: 0xf4f2ea, op: .5, level: 1, paper: SPL, paperFrom: 0x6b4a2a, txt: x[3] }).concat([null]) }],
        inf: NO3.map(x => x[4]).concat([""]) }
    ],
    note: "කාබනේට් පරීක්ෂාවේ දී පත්‍රය හුණු දියරය නිරූපණය කරයි; නයිට්‍රේට් පරීක්ෂාවේ දී එය ගිනි පුපුර සහිත කූර යි. පූර්වෝපාය: රත් කිරීම නවත්වන විට පළමුව නිර්ගම නළය හුණු දියරයෙන් ඉවත් කරන්න (නැත්නම් හුණු දියරය උණු නළයට ඇදී යයි)."
  };
  function guide17() {
    return SRC + "17</div><h3>s ගොනුවේ මූලද්‍රව්‍යවල නයිට්‍රේට හා කාබනේට්වල තාප ස්ථායීතාව පරීක්ෂා කිරීම</h3>" +
      "<h4>අරමුණ</h4><p>s ගොනුවේ මූලද්‍රව්‍යවල නයිට්‍රේට, කාබනේට හා බයිකාබනේටවල තාප ස්ථායීතාවේ රටාවක් සොයා ගැනීමට අවශ්‍ය දැනුම ලබා දීම.</p>" +
      "<h4>පූර්ව විද්‍යාගාර ප්‍රශ්න</h4><p>1. බේකිං පවුඩර් හා රෙදි සෝදන සෝඩාවල ඇති රසායනික සංයෝග මොනවා ද?<br>2. කාබනේට්, බයිකාබනේට් හා නයිට්‍රේට් සංයෝගවල වියෝජන උෂ්ණත්ව සාහිත්‍යයෙන් සොයා, අපේක්ෂිත තාප ස්ථායීතාවේ සාපේක්ෂ ප්‍රවණතාව පුරෝකථනය කරන්න.</p>" +
      "<h4>හැඳින්වීම</h4><p>II කාණ්ඩයේ බයිකාබනේට් අඩු තාප ස්ථායීතාව නිසා ඝන අවස්ථාවේ නොපවතී. සටහන: NaHCO₃ පමණක් භාවිත කරන්න.</p>" +
      "<h4>උපකරණ හා රසායන ද්‍රව්‍ය</h4><p>පරීක්ෂා නළ, තාපාංක නළ, ලිට්මස් පත්‍ර, වීදුරු කූරු, බන්සන් දාහකයක්, පරීක්ෂා නළ රඳවන; Na₂CO₃, NaHCO₃, NaNO₃, K₂CO₃, KNO₃, MgCO₃, Mg(NO₃)₂, CaCO₃, Ca(NO₃)₂, SrCO₃, Sr(NO₃)₂, BaCO₃, Ba(NO₃)₂.</p>" +
      "<h4>පූර්වෝපායන්</h4><p>තාපාංක නළය දිගු වේලාවක් එක තැනක අල්ලා නොසිට දැල්ල තුළ කරකවමින් රත් කළ යුතු ය. නිර්ගම නළය භාවිත කරන විට, හුණු දියරය තාපාංක නළයට ඇදී නොයාමට, පළමුව හුණු දියරය පැත්ත ඉවත් කර ඉන් පසු තාපාංක නළය දැල්ලෙන් ඉවත් කරන්න.</p>" +
      "<h4>ක්‍රමය</h4><p>පහත වගුව භාවිතයෙන් පරීක්ෂණය සිදු කර නිරීක්ෂණ සටහන් කරන්න.</p>" +
      "<p><b>පරීක්ෂාව 1: කාබනේට් හා බයිකාබනේට්</b> — ඝන කාබනේට් / බයිකාබනේට් 1 g පමණ තාපාංක නළයකට ගෙන නිර්ගම නළයක් සහිත ඇබයක් සවි කරන්න. නිර්ගම නළයේ නිදහස් කෙළවර පරීක්ෂා නළයක ඇති ½ cm පමණ උස හුණු දියරයට ඇතුළු කරන්න. තාපාංක නළය රත් කරන්න. පිට වන ඕනෑම වායුවක් හා පරීක්ෂා නළයේ හුණු දියරයේ වර්ණ වෙනස සටහන් කරන්න. වායුව පිට වීමට ගත වූ සාපේක්ෂ කාලය සටහන් කරන්න.</p>" +
      "<table><tr><th></th><th>සංයෝගය</th><th>නිරීක්ෂණය</th><th>තුලිත සමීකරණ සහිත අනුමිති</th></tr>" + CO3.map((x, i) => "<tr><td>" + (i + 1) + "</td><td>" + x[0] + "</td><td></td><td></td></tr>").join("") + "</table>" +
      "<p><b>පරීක්ෂාව 2: නයිට්‍රේට්</b> — එක් එක් නයිට්‍රේටය තාපාංක නළයකට ගෙන රත් කරන්න. කට අසල ගිනි පුපුරක් සහිත කූරක් අල්ලන්න. වර්ණවත් වායුවක් පිට වේ නම් එය පිට වීමට ගත වන කාලය සසඳන්න. අවර්ණ වායුවක් පිට වේ නම් කූර දැල්වීමට ගත වන කාලය මනින්න.</p>" +
      "<table><tr><th></th><th>සංයෝගය</th><th>නිරීක්ෂණය</th><th>තුලිත සමීකරණ සහිත අනුමිති</th></tr>" + NO3.map((x, i) => "<tr><td>" + (i + 1) + "</td><td>" + x[0] + "</td><td></td><td></td></tr>").join("") + "</table>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>1. ලබා ගත් ප්‍රතිඵල භාවිතයෙන් හා ව්‍යුහාත්මක ගුණ ඇසුරෙන් I හා II කාණ්ඩවල කාබනේට, බයිකාබනේට හා නයිට්‍රේටවල සාපේක්ෂ තාප ස්ථායීතාව සාකච්ඡා කරන්න.<br>2. ඉහත සංයෝගවලින් සමහරක එදිනෙදා ජීවිතයේ භාවිත සාකච්ඡා කරන්න.<br>3. සියලු වියෝජන ප්‍රතික්‍රියා සඳහා තුලිත සමීකරණ ලියන්න.</p>";
  }

  /* ============================================================
     Guides (NIE A/L Chemistry Practical Handbook), in Sinhala
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) රසායන විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  function guide9() {
    return SRC + "9</div><h3>වාතය, ජලය සහ අම්ල සමඟ s ගොනුවේ ලෝහවල ප්‍රතික්‍රියා සංසන්දනය</h3>" +
      "<h4>අරමුණු</h4><p>1. s ගොනුවේ මූලද්‍රව්‍ය වාතය, ජලය හා අම්ල සමඟ දක්වන ප්‍රතික්‍රියා හඳුනා ගැනීම.<br>2. ඉහත නිරීක්ෂණ සඳහා තුලිත රසායනික ප්‍රතික්‍රියා ලිවීම.<br>3. 1 හා 2 කාණ්ඩවල පහළට හා ආවර්තය හරහා නිරීක්ෂණය වන ආවර්තිතා ප්‍රවණතා හඳුනා ගෙන පැහැදිලි කිරීම.</p>" +
      "<h4>පූර්ව විද්‍යාගාර ප්‍රශ්න</h4><p>s ගොනුවේ මූලද්‍රව්‍ය 1. වාතයේ O₂ සමඟ, 2. සීතල හා උණු ජලය සමඟ, 3. තනුක HCl සමඟ දක්වන ප්‍රතික්‍රියා සඳහා තුලිත රසායනික සමීකරණ ලියන්න.</p>" +
      "<h4>හැඳින්වීම</h4><p>s ගොනුවේ මූලද්‍රව්‍ය යනු අවසන් ඉලෙක්ට්‍රෝනය සංයුජතා කවචයේ s කාක්ෂිකයකට පිරෙන මූලද්‍රව්‍ය යි. එබැවින් ආවර්තිතා වගුවේ I හා II කාණ්ඩ පමණක් s ගොනුවේ මූලද්‍රව්‍ය ලෙස සැලකේ. වාතය, ජලය හා අම්ල සමඟ ප්‍රතික්‍රියා සලකන විට කාණ්ඩය දිගේ පහළට හා ආවර්තය හරහා s ගොනුවේ මූලද්‍රව්‍යවල ප්‍රතික්‍රියාශීලීත්වයේ විචලන නිරීක්ෂණය වේ. මෙම විද්‍යාගාර අභ්‍යාසයේ දී මෙම ප්‍රවණතා පරීක්ෂණාත්මකව නිරීක්ෂණය කෙරේ.</p>" +
      "<h4>උපකරණ හා රසායන ද්‍රව්‍ය</h4><p>පරීක්ෂා නළ, තාපාංක නළ, බිංදු පෙරන, වීදුරු කූරු, බීකර (400 ml), බන්සන් දාහකයක්, පරීක්ෂා නළ රඳවන, වැලි කඩදාසි, පෙරහන් කඩදාසි; s ගොනුවේ මූලද්‍රව්‍ය (Na, Mg, Ca) (0.5 g බැගින්), තනුක HCl හෝ තනුක H₂SO₄ (25 ml), ෆීනොප්තලීන් දර්ශකය (බිංදු කිහිපයක්).</p>" +
      "<h4>පූර්වෝපායන්</h4><p>• සෝඩියම් ලෝහය හසුරුවන විට ප්‍රවේශම් විය යුතු ය; ප්‍රතික්‍රියා ප්‍රචණ්ඩ හෝ පුපුරන සුළු විය හැකි ය.<br>• සෝඩියම් ලෝහ කැබැල්ලක් කිසිවිටෙක අම්ල ද්‍රාවණයකට නොදමන්න.<br>• රසායන ද්‍රව්‍ය හසුරුවන විට ඇස් ආවරණ හා අත්වැසුම් භාවිත කරන්න.</p>" +
      "<h4>ක්‍රමය</h4><p>පහත වගුව භාවිතයෙන් පරීක්ෂණය සිදු කර නිරීක්ෂණ සටහන් කරන්න.</p><table><tr><th></th><th>පරීක්ෂාව</th><th>නිරීක්ෂණ</th><th>තුලිත සමීකරණ සහිත අනුමිති</th></tr>" +
      ["s ගොනුවේ මූලද්‍රව්‍ය විද්‍යාගාරයේ ගබඩා කර ඇති ආකාරය සටහන් කරන්න.", "Na ලෝහ කැබැල්ලක් කපා අලුතින් කැපූ පෘෂ්ඨය මිනිත්තු 5 ක් පමණ වාතයට නිරාවරණය වූ විට සිදු වන වෙනස් වීම් නිරීක්ෂණය කරන්න.", "5 cm පමණ දිග Mg ලෝහ පටියක් ගෙන වැලි කඩදාසියකින් පිරිසිදු කරන්න. එය මිනිත්තු 15 ක් වාතයට නිරාවරණය වීමට ඉඩ හැර නිරීක්ෂණ සටහන් කරන්න.", "මැග්නීසියම් පටියක් වාතයේ රත් කරන්න. ඔබ නිරීක්ෂණය කරන්නේ කුමක් ද?", "ද්‍රෝණියක් අර්ධයක් ජලයෙන් පුරවා ෆීනොප්තලීන් දර්ශකය ස්වල්පයක් එක් කරන්න. කුඩා සෝඩියම් කැබැල්ලක් පෙරහන් කඩදාසියකින් පිරිසිදු කර ජලයට දමන්න (ඇස් ආවරණ පළඳින්න!). නිරීක්ෂණ සටහන් කරන්න.", "වැලි කඩදාසියෙන් පිරිසිදු කළ මැග්නීසියම් පටියක් ජලය සහිත පරීක්ෂා නළයකට දමන්න. ෆීනොප්තලීන් ස්වල්පයක් ද එක් කරන්න. ඔබේ නිරීක්ෂණ මොනවා ද?", "පිරිසිදු මැග්නීසියම් පටියක් ජලය හා ෆීනොප්තලීන් ස්වල්පයක් සහිත තවත් පරීක්ෂා නළයකට දමන්න. රත් කර නිරීක්ෂණය කරන්න.", "පිරිසිදු මැග්නීසියම් පටියක් පරීක්ෂා නළයකට ගෙන තනුක හයිඩ්‍රොක්ලෝරික් අම්ලය එක් කරන්න. ඔබේ නිරීක්ෂණ මොනවා ද?"].map((t, i) => "<tr><td>" + (i + 1) + "</td><td>" + t + "</td><td></td><td></td></tr>").join("") + "</table>" +
      "<h4>සාකච්ඡාව</h4><p>• Na වැනි ප්‍රතික්‍රියාශීලී ලෝහ විද්‍යාගාරයේ ගබඩා කිරීමේ දී ඇතැම් පූර්වෝපායන් ගන්නේ ඇයි දැයි පැහැදිලි කරන්න.<br>• සෝඩියම් ලෝහය තනුක අම්ල සමඟ දක්වන ප්‍රතික්‍රියාව විද්‍යාගාරයේ සිදු නොකරන්නේ ඇයි?<br>• Mg පටිය ජලය සමඟ දක්වන ප්‍රතික්‍රියාව අධ්‍යයනය කිරීමේ දී ෆීනොප්තලීන්හි කාර්යය කුමක් ද? ජලයේ වර්ණය වෙනස් වනු ඇතැයි ඔබ අපේක්ෂා කරන්නේ ද? පැහැදිලි කරන්න.</p>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>වාතය, ජලය හා අම්ල සමඟ I කාණ්ඩයේ ලෝහවල හා II කාණ්ඩයේ ලෝහවල ප්‍රතික්‍රියාශීලීත්වය සසඳන්න.</p>";
  }
  function guide11() {
    const rows = [["SO₄²⁻ අයන සඳහා: BaCl₂ ද්‍රාවණය 1 cm³ පමණ එක් කරන්න. ඉන් පසු තනුක HCl එක් කරන්න."], ["SO₃²⁻ අයන සඳහා: (i) ඝන සංයෝගය 0.5 g පමණට තනුක HCl ස්වල්පයක් එක් කර උණුසුම් කරන්න. ආම්ලික K₂Cr₂O₇ වලින් තෙත් කළ පෙරහන් කඩදාසියක් තාපාංක නළයේ කට අසල අල්ලන්න. (ii) BaCl₂ ද්‍රාවණය 1 cm³ පමණ එක් කරන්න. ඉන් පසු තනුක HCl එක් කරන්න."], ["S²⁻ අයන සඳහා: (i) AgNO₃ හෝ CuSO₄ ද්‍රාවණය එක් කරන්න. (ii) ඝන සංයෝගයට තනුක HCl ද්‍රාවණය එක් කරන්න. Pb(CH₃COO)₂ ද්‍රාවණයේ පොඟවා ගත් පෙරහන් කඩදාසියක් අල්ලන්න."], ["S₂O₃²⁻ අයන සඳහා: (i) තනුක HCl ද්‍රාවණය එක් කර වහාම හා ටික වේලාවකට පසු නිරීක්ෂණ සටහන් කරන්න. (ii) ආම්ලික K₂Cr₂O₇ වලින් තෙත් කළ පෙරහන් කඩදාසියක් තාපාංක නළයේ කට අසල අල්ලන්න. (iii) AgNO₃ ද්‍රාවණය එක් කර ද්‍රාවණය උණුසුම් කරන්න. (iv) Pb(CH₃COO)₂ ද්‍රාවණය එක් කර ලැබෙන ද්‍රාවණය රත් කරන්න."], ["NO₃⁻ අයන සඳහා: NO₃⁻(aq) ද්‍රාවණය 2 cm³ ට අලුතින් සාදාගත් සංතෘප්ත FeSO₄ ද්‍රාවණය 3 cm³ එක් කර, ඉන් පසු සාන්ද්‍ර H₂SO₄ 3 – 4 cm³ පරීක්ෂා නළයේ පැත්ත දිගේ සෙමින් එක් කරන්න (දුඹුරු මුදු පරීක්ෂාව). ද්‍රාවණය සොලවා තිබේ නම් හෝ උණුසුම් නම් මුද්ද නොපෙනේ."], ["NO₂⁻ අයන සඳහා: ඝන සංයෝගයට තනුක HCl එක් කරන්න."], ["NO₃⁻ හා NO₂⁻ අයන සඳහා: NO₂⁻ / NO₃⁻ ද්‍රාවණය 1 cm³ ගෙන Al කුඩු / ඩෙවාඩාගේ මිශ්‍ර ලෝහය / Zn දූවිලි ද, ඉන් පසු සාන්ද්‍ර NaOH(aq) ද එක් කරන්න. අවශ්‍ය නම් ද්‍රාවණය සෙමින් උණුසුම් කරන්න. පිට වන වායුව තෙත් රතු ලිට්මස් පත්‍රයකින් හෝ නෙස්ලර් ප්‍රතිකාරකයේ පොඟවා ගත් පත්‍රයකින් පරීක්ෂා කරන්න."], ["CO₃²⁻ අයන හඳුනා ගැනීම: ඝන කාබනේට් (~0.5 g) සහිත පරීක්ෂා නළයකට තනුක HCl එක් කරන්න. පිට වන වායුව නිර්ගම නළය භාවිතයෙන් වහාම හුණු දියරය තුළට යවන්න. වැඩිපුර වායුව හුණු දියරය තුළට යැවීම දිගටම කරගෙන යන්න."]];
    return SRC + "11</div><h3>ඇනායන හඳුනා ගැනීම (SO₄²⁻, SO₃²⁻, S₂O₃²⁻, S²⁻, CO₃²⁻, NO₃⁻)</h3>" +
      "<h4>අරමුණු</h4><p>පහත දෑ සඳහා අවශ්‍ය දැනුම ලබා දීම:<br>1. ජලීය ද්‍රාවණයේ ඇති SO₄²⁻, SO₃²⁻, S₂O₃²⁻, S²⁻, CO₃²⁻, NO₃⁻, NO₂⁻ හඳුනා ගැනීම<br>2. කාබන් ඩයොක්සයිඩ් වායුව හඳුනා ගැනීම<br>3. නිර්ගම නළ භාවිතයේ කුසලතා ලබා ගැනීම</p>" +
      "<h4>පූර්ව විද්‍යාගාර ප්‍රශ්න</h4><p>පහත අයනික සමීකරණ සම්පූර්ණ කරන්න: 1. S₂O₃²⁻(aq) + H⁺(aq) → 2. SO₃²⁻(aq) + H⁺(aq) → 3. S²⁻(aq) + H⁺(aq) → 4. NO₂⁻(aq) + H⁺(aq) → 5. CO₃²⁻(aq) + H⁺(aq) →</p>" +
      "<h4>උපකරණ හා රසායන ද්‍රව්‍ය</h4><p>පරීක්ෂා නළ, තාපාංක නළ, බිංදු පෙරන, වීදුරු කූරු, බීකර (400 ml), බන්සන් දාහකයක්, පරීක්ෂා නළ රඳවන, පෙරහන් කඩදාසි, ජල තාපකයක්, රතු ලිට්මස්, අයිස් කැට, කේතු ප්ලාස්කුවක්, උෂ්ණත්වමානයක්, නිර්ගම නළයක්; AgNO₃ ද්‍රාවණය (0.10 mol dm⁻³), SO₄²⁻, SO₃²⁻, S₂O₃²⁻, S²⁻, CO₃²⁻, NO₃⁻, NO₂⁻ හි Na⁺ හෝ K⁺ ලවණ (1.0 mol dm⁻³), තනුක NaOH(aq), තනුක HCl, BaCl₂ ද්‍රාවණය (0.01 mol dm⁻³), Ni²⁺(aq) හා Cu²⁺(aq) ද්‍රාවණ (0.01 mol dm⁻³), Pb(NO₃)₂(aq), සාන්ද්‍ර H₂SO₄, Fe²⁺(aq) ද්‍රාවණ (1.0 mol dm⁻³), ඇලුමිනියම් කුඩු, සාන්ද්‍ර NaOH, සාන්ද්‍ර HCl, ඇනිලීන් හෝ p-ඇමිනොසල්ෆොනික් අම්ලය, ෆීනෝල්, Na₂CO₃ (ජලයේ ද්‍රාව්‍ය කාබනේට්), හුණු දියරය, CaCl₂(aq) ද්‍රාවණය.</p>" +
      "<h4>ක්‍රමය</h4><p>පහත වගුව භාවිතයෙන් පරීක්ෂණය සිදු කර නිරීක්ෂණ සටහන් කරන්න (එක් එක් ඇනායනයේ ද්‍රාවණයෙන් 1 cm³ පමණ පරීක්ෂා නළයකට ගන්න).</p><table><tr><th>පරීක්ෂාව</th><th>නිරීක්ෂණ (වර්ණය, අවක්ෂේපය, පිට වන වායුව ආදිය)</th><th>තුලිත සමීකරණ සහිත අනුමිති</th></tr>" + rows.map(r => "<tr><td>" + r[0] + "</td><td></td><td></td></tr>").join("") + "</table>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>(i) පහත අයන වෙන්කර හඳුනා ගන්නේ කෙසේ ද? (ඝන සංයෝග දී ඇත.) (i) SO₄²⁻ හා SO₃²⁻ (ii) SO₃²⁻ හා S₂O₃²⁻ (iii) NO₃⁻ හා NO₂⁻<br>(ii) නයිට්‍රේට් ද්‍රාවණයක් හා නයිට්‍රයිට් ද්‍රාවණයක් වෙන්කර හඳුනා ගැනීමට ඉහත දැක්වූ “දුඹුරු මුදු” පරීක්ෂාව භාවිත කළ හැකි ද? හේතු දක්වන්න.</p>";
  }
  function guide15() {
    return SRC + "15</div><h3>ඇමෝනියා වායුව හා ඇමෝනියම් ලවණ හඳුනා ගැනීම</h3>" +
      "<h4>අරමුණ</h4><p>ඇමෝනියා වායුව හා ඇමෝනියම් ලවණ පවතින බව හඳුනා ගැනීමට අවශ්‍ය දැනුම ලබා දීම.</p>" +
      "<h4>පූර්ව විද්‍යාගාර ප්‍රශ්න</h4><p>1. ඇමෝනියා වායුව නිපදවිය හැකි රසායනික ප්‍රතික්‍රියා ලැයිස්තුගත කරන්න.<br>2. ඇමෝනියා මුදා හැරිය හැකි ඇමෝනියා හෝ ඇමෝනියම් සංයෝග අඩංගු ගෘහස්ථ ද්‍රව්‍ය ලැයිස්තුගත කරන්න.</p>" +
      "<h4>හැඳින්වීම</h4><p>ඇමෝනියා යනු ස්වභාවධර්මය මෙන්ම මිනිසා විසින් ද නිපදවනු ලබන නයිට්‍රජන් අඩංගු සංයෝගයකි. එය ඉතා ක්ෂෝභකාරී, ලාක්ෂණික ගන්ධයක් ඇති අවර්ණ වායුවකි. ඇමෝනියා ජලයේ ඉතා ද්‍රාව්‍ය වී භාස්මික ද්‍රාවණයක් සාදයි. ස්වභාවයේ දී ඇමෝනියා බැක්ටීරියා, දිරා යන ශාක හා සත්ත්ව ද්‍රව්‍ය හා සත්ත්ව අපද්‍රව්‍ය මගින් නිපදවේ. කාර්මිකව ඇමෝනියා හේබර් ක්‍රමයෙන් නිපදවන අතර ශීතකාරක, පොහොර, පුපුරණ ද්‍රව්‍ය, සායම්, රූපලාවන්‍ය ද්‍රව්‍ය, පිරිසිදු කාරක ආදී විවිධ යෙදීම් ඇත.</p><p>ජලයේ දිය වූ විට දුර්වල භාස්මික ඇමෝනියම් හයිඩ්‍රොක්සයිඩ් සෑදෙන නිසා තෙත් රතු ලිට්මස් පත්‍රයකින් ඇමෝනියා හඳුනා ගත හැකි ය. තවද ඇති වන තද දුඹුරු වර්ණය හෝ අවක්ෂේපය මගින් ඇමෝනියා වායුව හා ඇමෝනියම් ලවණ තහවුරු කිරීමට නෙස්ලර් ප්‍රතිකාරකය (K₂HgI₄) භාවිත වේ. ඇමෝනියා වායුව සාන්ද්‍ර HCl වලට නිරාවරණය වූ විට NH₄Cl හි සුදු දුමාරයක් සෑදීම ද විද්‍යාගාරයේ ඇමෝනියා හඳුනා ගැනීමේ පරීක්ෂාවක් ලෙස බහුලව භාවිත වේ.</p>" +
      "<h4>උපකරණ හා රසායන ද්‍රව්‍ය</h4><p>පරීක්ෂා නළ, තාපාංක නළයක්, නිර්ගම නළයක්, බන්සන් දාහකයක්, වීදුරු කූරු, හැන්දක්, ලිට්මස් පත්‍ර, පෙරහන් කඩදාසි; සාන්ද්‍ර NH₄OH, ඝන (NH₄)₂CO₃, ඝන NH₄Cl, සාන්ද්‍ර HCl, නෙස්ලර් ප්‍රතිකාරකය.</p>" +
      "<h4>පූර්වෝපායන්</h4><p>ඇමෝනියා ක්ෂෝභකාරී වායුවක් නිසා ආශ්වාස නොකරන්න; සම හා ඇස් සමඟ ස්පර්ශ වීම වළක්වන්න. සාන්ද්‍ර අම්ල හසුරුවන විට පිළිස්සීම් වැළැක්වීමට ද ප්‍රවේශම් විය යුතු ය. රසදිය ලවණ අඩංගු නිසා නෙස්ලර් ප්‍රතිකාරකය විෂ සහිත ය; සම සමඟ ස්පර්ශ වීම වළක්වා විද්‍යාගාරයෙන් පිටවීමට පෙර අත් සෝදන්න. සාන්ද්‍ර ඇමෝනියා බෝතලය හොඳ වාතාශ්‍රය ඇති ස්ථානයක විවෘත කළ යුතු ය.</p>" +
      "<h4>ක්‍රමය</h4><p>පහත වගුව භාවිතයෙන් පරීක්ෂණය සිදු කර නිරීක්ෂණ සටහන් කරන්න.</p><table><tr><th></th><th>පරීක්ෂාව</th><th>තෙත් රතු හා නිල් ලිට්මස්</th><th>සාන්ද්‍ර HCl තෙත් කළ වීදුරු කූර</th><th>නෙස්ලර් ප්‍රතිකාරකයේ තෙත් කළ පෙරහන් කඩදාසිය / බිංදු</th><th>අනුමිති හා ප්‍රතික්‍රියා</th></tr>" +
      ["නෙස්ලර් ප්‍රතිකාරකයේ ගිල්වූ පෙරහන් කඩදාසියක්, සාන්ද්‍ර HCl තෙත් කළ වීදුරු කූරක් හා ලිට්මස් පත්‍ර සාන්ද්‍ර ඇමෝනියා බෝතලයේ කට අසල අල්ලන්න.", "ඇමෝනියම් ලවණයක් ස්වල්පයක් තාපාංක නළයකට දමා ජලීය NaOH එක් කරන්න. පිට වන වායුව නෙස්ලර් ප්‍රතිකාරකයේ ගිල්වූ පෙරහන් කඩදාසියකින්, සාන්ද්‍ර HCl ගිල්වූ වීදුරු කූරකින් හා ලිට්මස් පත්‍රවලින් පරීක්ෂා කරන්න.", "ඇමෝනියාවේ තනුක ද්‍රාවණයක් සාදා ලිට්මස් පත්‍රවලින් හා නෙස්ලර් ප්‍රතිකාරක බිංදු කිහිපයකින් පරීක්ෂා කරන්න.", "ඝන NH₄Cl ස්වල්පයක් ජලයේ දිය කර ලිට්මස් පත්‍රවලින් හා නෙස්ලර් ප්‍රතිකාරක බිංදු කිහිපයකින් පරීක්ෂා කරන්න."].map((t, i) => "<tr><td>" + (i + 1) + "</td><td>" + t + "</td><td></td><td></td><td></td><td></td></tr>").join("") + "</table>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>1. ඇමෝනියා වායුව හඳුනා ගැනීමේ දී ලිට්මස් පත්‍ර තෙත් කිරීම අවශ්‍ය වන්නේ ඇයි?<br>2. රත් කළ විට පහත ඒවායින් ඇමෝනියා වායුව මුදා හරින්නේ කුමක් ද? තුලිත සමීකරණ සහිතව පැහැදිලි කරන්න. (a) (NH₄)₂CO₃ (b) NH₄NO₃ (c) NH₄NO₂ (d) (NH₄)₂Cr₂O₇<br>3. පහත ප්‍රතික්‍රියා සඳහා තුලිත සමීකරණ ලියන්න. (a) NH₄Cl + NaOH → (b) (NH₄)₂CO₃ + KOH →<br>4. නෙස්ලර් ප්‍රතිකාරකය සෑදීමට භාවිත කරන රසායන ද්‍රව්‍ය මොනවා ද?</p>";
  }
  function guide16() {
    return SRC + "16</div><h3>s ගොනුවේ මූලද්‍රව්‍යවල ලවණ ද්‍රාව්‍යතා පරීක්ෂා කිරීම</h3>" +
      "<h4>අරමුණ</h4><p>පොදු ඇනායන සමඟ ජලයේ අවක්ෂේප වන s ගොනුවේ මූලද්‍රව්‍යවල ලවණ හඳුනා ගැනීමට අවශ්‍ය කුසලතා හා දැනුම ලබා දීම.</p>" +
      "<h4>පූර්ව විද්‍යාගාර ප්‍රශ්න</h4><p>1. පහත ඇනායන සමඟ s ගොනුවේ මූලද්‍රව්‍යවල රසායනික සූත්‍ර ලියන්න (හේලයිඩ, OH⁻, CrO₄²⁻, PO₄³⁻, C₂O₄²⁻, SO₄²⁻, SO₃²⁻, S²⁻, CO₃²⁻, HCO₃⁻, NO₃⁻, NO₂⁻).</p>" +
      "<h4>හැඳින්වීම</h4><p>ආවර්තිතා ප්‍රවණතා හා මූලද්‍රව්‍ය අතර වෙනස්කම් තේරුම් ගැනීමට, විවිධ ඇනායන සමඟ s ගොනුවේ මූලද්‍රව්‍යවල කැටායනවල ද්‍රාව්‍යතාව අධ්‍යයනය කිරීම වැදගත් ය.</p>" +
      "<h4>උපකරණ හා රසායන ද්‍රව්‍ය</h4><p>පරීක්ෂා නළ, තාපාංක නළයක්, බිංදු පෙරන (පාස්චර් පිපෙට්ටු), වීදුරු කූරු, බීකර (400 ml); K⁺, Mg²⁺, Ca²⁺, Sr²⁺, Ba²⁺ ලවණවල (ජලයේ ද්‍රාව්‍ය) 0.1 mol dm⁻³ ද්‍රාවණ; හේලයිඩ, CrO₄²⁻, PO₄³⁻, C₂O₄²⁻, SO₄²⁻, SO₃²⁻, S²⁻, CO₃²⁻, HCO₃⁻, NO₃⁻, NO₂⁻, OH⁻ යන ඇනායනවල Na⁺ ලවණවල 1.0 mol dm⁻³ ද්‍රාවණ.</p>" +
      "<h4>ක්‍රමය</h4><p>• පන්තියේ සියලු සිසුන්ට ප්‍රමාණවත් තරම් ඉහත සඳහන් ද්‍රාවණ සකසන්න.<br>• එක් එක් කැටායන ද්‍රාවණයෙන් 1 ml බැගින් වෙන වෙනම පරීක්ෂා නළවලට ගන්න.<br>• පහත වගුවට අනුව එක් එක් ඇනායනයේ Na⁺ ලවණය කලතමින් බිංදුවෙන් බිංදුව එක් කරන්න.<br>• ඇති වන ඕනෑම වර්ණයක් හෝ අවක්ෂේපයක් වගුවේ සටහන් කරන්න.</p>" +
      "<h4>නිරීක්ෂණ</h4><table><tr><th>කැටායන ද්‍රාවණය (1 ml)</th><th>NaCl</th><th>NaBr</th><th>NaI</th><th>NaOH</th><th>Na₂S</th><th>NaNO₃</th><th>NaNO₂</th></tr>" + CAT.map(c => "<tr><td>" + c + "</td>" + "<td></td>".repeat(7) + "</tr>").join("") + "</table><table><tr><th>කැටායන ද්‍රාවණය (1 ml)</th><th>Na₂CO₃</th><th>NaHCO₃</th><th>Na₂SO₄</th><th>Na₂SO₃</th><th>Na₂C₂O₄</th><th>Na₃PO₄</th><th>Na₂CrO₄</th></tr>" + CAT.map(c => "<tr><td>" + c + "</td>" + "<td></td>".repeat(7) + "</tr>").join("") + "</table>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>1. I කාණ්ඩයේ මූලද්‍රව්‍යවල සංයෝගවල ද්‍රාව්‍යතාවේ ප්‍රවණතාව හඳුනා ගන්න.<br>2. හයිඩ්‍රොක්සයිඩ, කාබනේට හා සල්ෆේට සමඟ II කාණ්ඩයේ කැටායනවල නිරීක්ෂණය වූ ද්‍රාව්‍යතා ප්‍රවණතාව සජලන එන්තැල්පිය හා දැලිස් එන්තැල්පිය භාවිතයෙන් පැහැදිලි කරන්න.<br>3. සෑදුණු වර්ණවත් අවක්ෂේප ලැයිස්තුගත කර වර්ණයේ මූලය (කැටායනය මත ද ඇනායනය මත ද පදනම් වූයේ) පැහැදිලි කරන්න.</p>";
  }
  function guide18() {
    return SRC + "18</div><h3>ජලීය මාධ්‍යයේ සංකීර්ණ අයනවල වර්ණ හඳුනා ගැනීම</h3>" +
      "<h4>අරමුණ</h4><p>d ගොනුවේ මූලද්‍රව්‍ය ජලීය මාධ්‍යයේ සාදන අයනවල වර්ණ හඳුනා ගැනීම.</p>" +
      "<h4>පූර්ව විද්‍යාගාර ප්‍රශ්න</h4><p>1. CuSO₄ ජලීය ද්‍රාවණයේ වර්ණය කුමක් ද?<br>2. එම ජලීය ද්‍රාවණයේ ඇති සංකීර්ණ කැටායනයේ සූත්‍රය ලියන්න.<br>3. d ගොනුවේ ඇතැම් ලෝහ අයන ජලීය ද්‍රාවණයේ වර්ණ පෙන්වන නමුත් ඇතැම් ඒවා වර්ණ නොපෙන්වයි. උදාහරණ දෙමින් හේතුව පැහැදිලි කරන්න.</p>" +
      "<h4>හැඳින්වීම</h4><p>d ගොනුවේ මූලද්‍රව්‍ය සාදන සංයෝගවල ලාක්ෂණික ලක්ෂණයක් වන්නේ ඒවායේ ජලීය ද්‍රාවණ වර්ණවත් වීම යි. d ගොනුවේ මූලද්‍රව්‍ය සාදන අයනවල අර්ධ වශයෙන් පිරුණු d කාක්ෂික ඇත්නම් ඒවා සංක්‍රාන්ති මූලද්‍රව්‍ය ලෙස හැඳින්වේ. සංක්‍රාන්ති ලෝහ අයනවල ලාක්ෂණික ලක්ෂණය වන්නේ ජලීය ද්‍රාවණයේ වර්ණ පෙන්වීම යි. මෙම අයන සුදු ආලෝකයට අයත් තෝරාගත් තරංග ආයාම අවශෝෂණය කර අදාළ වර්ණ පෙන්වයි. 3d මූලද්‍රව්‍ය සලකන විට Zn හා Sc යුගල නොවූ ඉලෙක්ට්‍රෝන සහිත අයන නොසාදන නිසා ඒවායේ ජලීය ද්‍රාවණ වර්ණවත් නොවේ. මෙහි H₂O ලිගන්ඩයක් ලෙස ක්‍රියා කර ලෝහ කැටායන සමඟ දායක බන්ධන සාදයි.</p>" +
      "<h4>උපකරණ හා රසායන ද්‍රව්‍ය</h4><p>පරීක්ෂා නළ, වීදුරු කූරු, මිනුම් සිලින්ඩරයක් (10 cm³); CrCl₃, MnSO₄, FeCl₃, FeSO₄, Co(NO₃)₂, ZnSO₄, CuSO₄, Ni(NO₃)₂, ආසුත ජලය.</p>" +
      "<h4>ක්‍රමය</h4><p>• ඉහත සඳහන් රසායනික සංයෝග 0.5 g පමණ බැගින් කිරා වෙන වෙනම පරීක්ෂා නළවලට දමා ලේබල් කරන්න.<br>• එක් එක් පරීක්ෂා නළයට ආසුත ජලය 10 cm³ පමණ එක් කර වීදුරු කූරකින් සංයෝගය හොඳින් දිය කරන්න.<br>• ජලීය ද්‍රාවණවල වර්ණ පහත වගුවේ සටහන් කරන්න.</p>" +
      "<table><tr><th>සංයෝගය</th><th>අයනය</th><th>ජලීය ද්‍රාවණයේ වර්ණය</th></tr>" + D18.map(x => "<tr><td>" + x[0] + "</td><td>" + x[1] + "</td><td></td></tr>").join("") + "</table>" +
      "<p>සටහන: අත්පොතේ වගුවට අනුව Fe²⁺ ද්‍රාවණය මලකඩ සෝදා ඉවත් කළ Fe කුඩු තනුක HCl හි දිය කිරීමෙන් ද ලබා ගත හැකි ය.</p>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>1. ඉහත අයනවල ජලීය සංකීර්ණයේ රසායනික සූත්‍රය හා ව්‍යුහය දෙන්න.<br>2. ඒවායේ IUPAC නාම ලියන්න.<br>3. (a) අවර්ණ ජලීය ද්‍රාවණයක් සාදන අයනය නම් කරන්න. (b) ඉලෙක්ට්‍රෝන වින්‍යාසය භාවිතයෙන් අවර්ණ ජලීය ද්‍රාවණය සෑදීමට හේතුව පැහැදිලි කරන්න.</p>";
  }
  function guide21() {
    return SRC + "21</div><h3>Cu(II), Ni(II) හා Co(II) හයිඩ්රොක්ලෝරික් අම්ලය හා ඇමෝනියා සමඟ සාදන සංයෝගවල වර්ණ ඔක්සිකරණ හා ඔක්සිහරණ ප්‍රතික්‍රියා ඇසුරෙන් නිරීක්ෂණය</h3>" +
      "<h4>අරමුණු</h4><p>පහත දෑ සඳහා අවශ්‍ය දැනුම ලබා දීම:<br>1. d ගොනුවේ මූලද්‍රව්‍යවලට සංගත සංකීර්ණ සෑදිය හැකි බව පැහැදිලි කිරීම.<br>2. සංකීර්ණ සංයෝග කිහිපයක් පිළියෙල කිරීම.<br>3. එම සංකීර්ණ සංයෝගවල සජලීය අයන වර්ණවත් බව ප්‍රකාශ කිරීම.</p>" +
      "<h4>පූර්ව විද්‍යාගාර ප්‍රශ්න</h4><p>1. Cu(II), Ni(II) හා Co(II) අයනවල ඉලෙක්ට්‍රෝන වින්‍යාස ලියන්න.<br>2. d ගොනුවේ ලෝහවලට සංකීර්ණ සෑදිය හැක්කේ ඇයි දැයි හේතු දෙන්න.</p>" +
      "<h4>හැඳින්වීම</h4><p>3 සිට 12 දක්වා කාණ්ඩවල ඇති මූලද්‍රව්‍ය සාමූහිකව d ගොනුවේ මූලද්‍රව්‍ය ලෙස වර්ගීකරණය කෙරේ. බොහෝ සංක්‍රාන්ති ලෝහ අයනවල ජලීය ද්‍රාවණ විද්‍යුත් චුම්බක වර්ණාවලියේ දෘශ්‍ය කලාපයේ විකිරණ අවශෝෂණය කර විවිධ වර්ණ ඇති කරයි. මෙම හැකියාව මෙම මූලද්‍රව්‍යවල අර්ධ වශයෙන් පිරුණු 3d උප කවච පැවතීම නිසා ය. කෙසේ වෙතත් d⁰ හෝ d¹⁰ වින්‍යාසය ඇති අයන ජලීය ද්‍රාවණයේ අවර්ණ ය. අර්ධ වශයෙන් පිරුණු 3d උප කවච පැවතීම නිසා මෙම මූලද්‍රව්‍යවලට ඉලෙක්ට්‍රෝන එකසර පිළිගෙන සංකීර්ණ අයන සෑදිය හැකි ය. මධ්‍ය ලෝහ අයනයට (ලුවිස් අම්ලය) ඉලෙක්ට්‍රෝන පරිත්‍යාග කළ හැකි විශේෂ (ලුවිස් භස්ම) “ලිගන්ඩ” ලෙස හැඳින්වේ. මධ්‍ය ලෝහ අයනයට සංගත වූ ලිගන්ඩ සංකීර්ණයේ සමස්ත වර්ණය තීරණය කිරීමේ ප්‍රධාන කාර්යභාරයක් ඉටු කරයි. මෙම පරීක්ෂණයේ දී H₂O, NH₃ හා Cl⁻ අයන සමඟ Cu(II), Ni(II) හා Co(II) අයන සාදන සංකීර්ණ හා ඒවායේ වර්ණ නිරීක්ෂණය කෙරේ.</p>" +
      "<h4>උපකරණ හා රසායන ද්‍රව්‍ය</h4><p>පරීක්ෂා නළ, වීදුරු කූරු; තනුක CuSO₄ ද්‍රාවණය, Ni²⁺ අයන සහිත ද්‍රාවණය, Co²⁺ අයන සහිත ද්‍රාවණය, සාන්ද්‍ර HCl, තනුක හා සාන්ද්‍ර NH₃ ද්‍රාවණ.</p>" +
      "<h4>ක්‍රමය</h4><p>එක් එක් ලෝහ අයනයෙන් 1 cm³ ට සාන්ද්‍ර HCl හා ඇමෝනියා ද්‍රාවණය එක් කරන්න. ද්‍රාවණයේ වර්ණය සටහන් කිරීමට පහත වගුව භාවිත කරන්න.</p>" +
      "<table><tr><th>ලෝහ අයනය</th><th>ජලීය ද්‍රාවණයේ වර්ණය</th><th>තනුක NH₄OH බිංදු කිහිපයක් සමඟ</th><th>සාන්ද්‍ර NH₃ බිංදු කිහිපයක් සමඟ</th><th>සාන්ද්‍ර NH₃ වැඩිපුර සමඟ</th><th>සාන්ද්‍ර HCl සමඟ</th></tr><tr><td>Cu²⁺</td><td></td><td></td><td></td><td></td><td></td></tr><tr><td>Ni²⁺</td><td></td><td></td><td></td><td></td><td></td></tr><tr><td>Co²⁺</td><td></td><td></td><td></td><td></td><td></td></tr></table>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>1. ඉහත ලෝහ අයනවල සංකීර්ණ අයනවල රසායනික සූත්‍රය හා ව්‍යුහය ලියන්න.<br>2. එම සංකීර්ණ අයන IUPAC ට අනුව නම් කරන්න.</p>";
  }
})();
