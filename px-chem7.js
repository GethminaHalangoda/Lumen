/* Lumen Practicals · Chemistry · Experiments 10, 13, 22 and 23 (NIE A/L Chemistry Practical Handbook, Unit 06)
   10: Flame tests (Li, Na, K, Mg, Ca, Sr, Ba salts) with a nichrome wire, conc. HCl and cobalt glass.
   13: Identifying Cl⁻, Br⁻ and I⁻ (AgNO₃ then NH₃, lead acetate then heating, chlorine water with CHCl₃).
   22: Oxidation states +7, +6, +4 and +2 of manganese by redox reactions.
   23: Ni²⁺, Fe²⁺, Fe³⁺, Cu²⁺ and Cr³⁺ with NaOH, NH₃, K₃[Fe(CN)₆], K₄[Fe(CN)₆], KSCN, NaOH/H₂O₂ and DMG.
   Uses PX.chemBench (px-chem2.js), PX.glassware (px-chem3.js) and PX.labKit (px-chem6.js). */
(function () {
  "use strict";
  const PX = window.PX;
  const on = (pane, id, fn) => { const b = pane.querySelector(id); if (b) b.onclick = fn; };
  const camSet = (st, VIEWS, first) => { const o = st.orbit; o.minDist = 8; o.maxDist = 160; o.panLimit = 36; Object.assign(o, VIEWS[first]); o.target.copy(VIEWS[first].target); o.apply(); st.panCenter = VIEWS[first].target.clone(); };
  const hex = c => "#" + c.toString(16).padStart(6, "0");
  const swatch = c => '<i style="display:inline-block;width:.8em;height:.8em;border-radius:50%;vertical-align:-.05em;margin-right:4px;background:' + hex(c) + ';box-shadow:0 0 0 1px rgba(0,0,0,.25)"></i>';

  /** Extra parts on a Glassware test tube: an organic layer at the bottom and a gas cloud above. */
  function dress(B, t) {
    const T = B.T;
    const lm = B.liquidMat(0xffffff, 0); const layer = new T.Mesh(new T.CylinderGeometry(.8, .8, 1, 20), lm); layer.position.y = 1.1; layer.scale.y = .9; layer.renderOrder = 4; t.g.add(layer);
    const gas = new T.Mesh(new T.CylinderGeometry(.82, .82, 4, 16, 1, true), new T.MeshBasicMaterial({ color: 0xc8e86a, transparent: true, opacity: 0, depthWrite: false })); gas.renderOrder = 5; t.g.add(gas);
    t.layer = (c, op) => { lm.color.set(c); lm.opacity = op; B.st.invalidate(); };
    t.gas = (op, y) => { gas.material.opacity = op; gas.position.y = y || 9; B.st.invalidate(); };
    t.pptSet = (c, op, size) => { t.ppt.material.color.set(c); t.ppt.material.opacity = op; t.ppt.scale.set(size || 1, .45 * (size || 1), size || 1); B.st.invalidate(); };
    return t;
  }

  /* ============================================================
     10 Flame tests
     ============================================================ */
  PX.register({ id: "flame10", guide: guide10, build: build10 });
  const SALTS = [
    { f: "Li₂CO₃", m: "Li", col: 0xff1744 }, { f: "NaCl", m: "Na", col: 0xffb300 }, { f: "Na₂SO₄", m: "Na", col: 0xffb300 }, { f: "Na₂CO₃", m: "Na", col: 0xffb300 },
    { f: "KCl", m: "K", col: 0xc084fc }, { f: "MgCl₂", m: "Mg", col: null }, { f: "MgSO₄", m: "Mg", col: null }, { f: "CaCl₂", m: "Ca", col: 0xff6a1a },
    { f: "SrCl₂", m: "Sr", col: 0xff0f3a }, { f: "BaCl₂", m: "Ba", col: 0x9be15d }
  ];
  const COLOURS = [["crimson", "තද රතු (ක්‍රිම්සන්)"], ["yellow", "දීප්තිමත් රන්වන් කහ"], ["lilac", "ලා දම් (ලයිලැක්)"], ["brick", "ගඩොල් රතු (තැඹිලි රතු)"], ["red", "රතු (ක්‍රිම්සන් රතු)"], ["green", "කොළ (ඇපල් කොළ)"], ["none", "වර්ණයක් නැත"]];
  const ANSWER = { Li: ["crimson", "red"], Na: ["yellow"], K: ["lilac"], Mg: ["none"], Ca: ["brick"], Sr: ["red", "crimson"], Ba: ["green"] };

  function build10(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui, L = PX.labKit(B);
    const burn = L.burner(0, 0); burn.on(true);
    const colorFl = new T.Mesh(new T.ConeGeometry(1.6, 6.5, 18, 1, true), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); colorFl.position.set(0, 10.8, 0); colorFl.renderOrder = 9; B.scene.add(colorFl);
    const colorCore = new T.Mesh(new T.ConeGeometry(.9, 4.2, 16, 1, true), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); colorCore.position.set(0, 10.2, 0); colorCore.renderOrder = 10; B.scene.add(colorCore);
    const glow = new T.PointLight(0xffffff, 0, 30); glow.position.set(0, 11, 2); B.scene.add(glow);
    // the watch glasses: the salts in a row, then conc. HCl
    const dish = (x, z, c) => { const g = new T.Group(); g.position.set(x, 0, z); B.scene.add(g); const gl = new T.Mesh(new T.SphereGeometry(2, 24, 8, 0, Math.PI * 2, Math.PI * .72, Math.PI * .28), B.glassMat(.35)); gl.position.y = 2.2; gl.renderOrder = 7; g.add(gl); const pile = new T.Mesh(new T.SphereGeometry(.9, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), c ? B.liquidMat(c, .55) : new T.MeshStandardMaterial({ color: 0xf7f7f2, roughness: .9 })); pile.scale.y = .45; pile.position.y = .35; g.add(pile); return g; };
    const pos = SALTS.map((s, i) => [-27 + (i % 5) * 5.2, i < 5 ? 10 : 16]);
    SALTS.forEach((s, i) => { dish(pos[i][0], pos[i][1]); st.label(s.f, new T.Vector3(pos[i][0], 3, pos[i][1] + (i < 5 ? -2.6 : 2.6)), "tag"); });
    const hclPos = [16, 12]; dish(hclPos[0], hclPos[1], 0xf6fbe4); st.label("සාන්ද්‍ර HCl", new T.Vector3(16, 3.4, 15), "tag");
    // the wire: a glass handle with a nichrome loop
    const wire = new T.Group(); B.scene.add(wire);
    const handle = new T.Mesh(new T.CylinderGeometry(.22, .22, 9, 10), B.glassMat(.7)); handle.rotation.z = Math.PI / 2; handle.position.x = 6; wire.add(handle);
    const nic = new T.Mesh(new T.CylinderGeometry(.05, .05, 4, 6), new T.MeshStandardMaterial({ color: 0x9aa0a6, metalness: .9, roughness: .3 })); nic.rotation.z = Math.PI / 2; nic.position.x = -.4; wire.add(nic);
    const loopMat = new T.MeshStandardMaterial({ color: 0x9aa0a6, metalness: .9, roughness: .3, emissive: 0xff6a00, emissiveIntensity: 0 });
    const loop = new T.Mesh(new T.TorusGeometry(.35, .06, 6, 16), loopMat); loop.position.x = -2.7; wire.add(loop);
    const coat = new T.Mesh(new T.SphereGeometry(.3, 10, 8), new T.MeshStandardMaterial({ color: 0xf7f7f2, roughness: .9 })); coat.position.x = -2.7; coat.visible = false; wire.add(coat);
    const HOME = new T.Vector3(18, 6, -2);
    wire.position.copy(HOME);
    const cob = new T.Mesh(new T.BoxGeometry(7, 7, .3), new T.MeshPhysicalMaterial({ color: 0x1f3fff, transparent: true, opacity: .55, roughness: .05 })); cob.position.set(0, 11, 7); cob.visible = false; B.scene.add(cob);
    st.label("නයික්‍රෝම් කම්බිය", new T.Vector3(20, 9, -2), "tag"); st.label("බන්සන් දාහකය", new T.Vector3(-6, 3, -2), "tag");
    const VIEWS = { all: { theta: 0, phi: 1.05, dist: st.camera.aspect < .9 ? 84 : 66, target: new T.Vector3(-4, 7, 6) }, flame: { theta: 0, phi: 1.35, dist: 26, target: new T.Vector3(0, 10, 0) } };
    camSet(st, VIEWS, "all");
    ctx.views([["all", "සියල්ල"], ["flame", "දැල්ල"]], "all", k => st.fly(VIEWS[k]));
    // the state of the wire: what is on it (each metal with an amount) and whether it is wet with HCl
    const S = { on: {}, wet: false, busy: false, cobalt: false, sel: 0, cleanedOnce: false, shown: null, asked: null };
    const obs = PX.store.get("px-flame10", {});
    const save = () => PX.store.set("px-flame10", obs);
    const flameOf = () => {
      // the colours on the wire mix; sodium is so bright it hides the others
      let c = new T.Color(0, 0, 0), w = 0; const met = Object.entries(S.on).filter(e => e[1] > .02);
      met.forEach(([m, a]) => { const s = SALTS.find(x => x.m === m); if (!s.col) return; let k = a * (m === "Na" ? 6 : 1); if (S.cobalt && m === "Na") k = 0; let col = new T.Color(s.col); if (S.cobalt && m === "K") col = new T.Color(0xff3d9a); c.add(col.multiplyScalar(k)); w += k; });
      return w > .02 ? { c: c.multiplyScalar(1 / w), k: Math.min(1, w * (S.wet ? 1 : .45)) } : null;
    };
    async function moveTo(p, ms) { const from = wire.position.clone(); await st.tween(ms || 650, k => { wire.position.lerpVectors(from, p, k); wire.position.y += Math.sin(k * Math.PI) * 4; }); }
    async function inFlame(sec) {
      await moveTo(new T.Vector3(2.6, 11.2, 0));
      const f = flameOf();
      if (f) { colorFl.material.color.copy(f.c); colorCore.material.color.copy(f.c).lerp(new T.Color(0xffffff), .25); glow.color.copy(f.c); }
      loopMat.emissiveIntensity = 1.2;
      await st.tween(sec, k => { const a = f ? f.k * Math.sin(Math.min(1, k * 4) * Math.PI / 2) * (1 - Math.max(0, k - .85) / .15) : 0; colorFl.material.opacity = a * .75; colorCore.material.opacity = a * .9; glow.intensity = a * 40; });
      colorFl.material.opacity = 0; colorCore.material.opacity = 0; glow.intensity = 0; loopMat.emissiveIntensity = 0;
      return f;
    }
    function render() {
      const s = SALTS[S.sel];
      const tbl = '<div class="px-tbl"><h4>නිරීක්ෂණ හා අනුමිති' + (Object.keys(obs).length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + '</h4><div class="px-tw"><table><thead><tr><th></th><th>සංයෝගය</th><th>දැල්ලේ වර්ණය</th></tr></thead><tbody>' +
        SALTS.map((x, i) => "<tr><td>" + (i + 1) + "</td><td>" + x.f + "</td><td>" + (obs[x.f] ? (x.col ? swatch(x.col) : "") + obs[x.f] : "") + "</td></tr>").join("") + "</tbody></table></div></div>";
      const chips = '<div class="px-chips">' + SALTS.map((x, i) => '<button type="button" class="px-chip" data-s="' + i + '" aria-pressed="' + (i === S.sel) + '">' + x.f + (obs[x.f] ? " ✓" : "") + "</button>").join("") + "</div>";
      const dirty = Object.values(S.on).some(a => a > .02);
      let h = ui.step(1, 1, "පහන් සිළු පරීක්ෂාව",
        "නයික්‍රෝම් කම්බිය සාන්ද්‍ර HCl වල ගිල්වා බන්සන් දැල්ලේ රඳවමින් පිරිසිදු කරන්න; දැල්ලට වර්ණයක් නොලැබෙන තෙක් නැවත කරන්න. පිරිසිදු කම්බිය ලෝහ ලවණයේ ගිල්වා සාන්ද්‍ර HCl වලින් තෙත් කර, බන්සන් දැල්ලේ නිල් (දීප්ත නොවන) කලාපයේ රඳවා දැල්ලේ වර්ණය සටහන් කරන්න.",
        chips +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxClean"' + (S.busy ? " disabled" : "") + '>HCl වල ගිල්වා දැල්ලේ රඳවා පිරිසිදු කරන්න</button></div>' +
        '<div class="px-row"><button type="button" class="px-btn wide" id="pxDip"' + (S.busy ? " disabled" : "") + ">" + s.f + ' වල ගිල්වා HCl වලින් තෙත් කරන්න</button><button type="button" class="px-btn pri wide" id="pxFlame"' + (S.busy ? " disabled" : "") + ">දැල්ලේ රඳවන්න</button></div>" +
        '<div class="px-chips"><button type="button" class="px-chip" id="pxCob" aria-pressed="' + S.cobalt + '">කොබෝල්ට් වීදුරුව හරහා බලන්න</button></div>' +
        (S.asked ? '<div class="px-step" style="gap:8px"><b>' + S.asked.f + " — ඔබ දුටු දැල්ලේ වර්ණය කුමක් ද?</b><div class=\"px-chips\">" + COLOURS.map(c => '<button type="button" class="px-chip" data-c="' + c[0] + '">' + c[1] + "</button>").join("") + "</div></div>" : "") +
        '<p class="px-tip">කම්බියේ තත්ත්වය: ' + (dirty ? "ලවණ ශේෂ ඇත" : "පිරිසිදුයි") + (S.wet ? " · HCl වලින් තෙත්" : "") + "</p>");
      ctx.pane.innerHTML = h + tbl; wire2();
    }
    function wire2() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු නිරීක්ෂණ මකන්නද?")) { for (const k in obs) delete obs[k]; save(); render(); } });
      pane.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { S.sel = +b.dataset.s; S.asked = null; render(); });
      on(pane, "#pxCob", () => { S.cobalt = !S.cobalt; cob.visible = S.cobalt; render(); });
      on(pane, "#pxClean", async () => {
        S.busy = true; S.asked = null; render();
        await moveTo(new T.Vector3(hclPos[0] + 2.4, 1.6, hclPos[1])); S.wet = true;
        const f = await inFlame(1700);
        for (const m in S.on) S.on[m] *= m === "Na" ? .45 : .15;
        S.wet = false; await moveTo(HOME);
        S.busy = false; render();
        ctx.hint(f && f.k > .05 ? "දැල්ලට තවමත් වර්ණයක් ලැබේ. කම්බිය නැවත පිරිසිදු කරන්න." : "කම්බිය පිරිසිදුයි — දැල්ලට වර්ණයක් නොලැබේ.", 2600);
      });
      on(pane, "#pxDip", async () => {
        const s = SALTS[S.sel]; S.busy = true; S.asked = null; render();
        await moveTo(new T.Vector3(pos[S.sel][0] + 2.4, 1.6, pos[S.sel][1])); coat.visible = true; S.on[s.m] = (S.on[s.m] || 0) + 1;
        await moveTo(new T.Vector3(hclPos[0] + 2.4, 1.6, hclPos[1])); S.wet = true;
        await moveTo(HOME); S.last = s; S.busy = false; render();
      });
      on(pane, "#pxFlame", async () => {
        if (!S.last || !coat.visible) { ctx.hint("පළමුව කම්බිය ලවණයේ ගිල්වා HCl වලින් තෙත් කරන්න", 2400); return; }
        S.busy = true; render(); st.fly(VIEWS.flame);
        const others = Object.entries(S.on).filter(e => e[0] !== S.last.m && e[1] > .05).map(e => e[0]);
        await inFlame(2600);
        coat.visible = false; for (const m in S.on) S.on[m] *= .55; S.wet = false;
        await moveTo(HOME);
        S.busy = false; S.asked = S.last; render();
        if (others.length) ctx.hint("අවවාදයයි: කම්බිය පිරිසිදු කර නොතිබූ නිසා පෙර ලවණයේ (" + others.join(", ") + ") වර්ණය ද මිශ්‍ර විය හැකි ය. පිරිසිදු කර නැවත කරන්න.", 3600);
      });
      pane.querySelectorAll("[data-c]").forEach(b => b.onclick = () => {
        const s = S.asked, ok = ANSWER[s.m].includes(b.dataset.c);
        if (!ok) { ctx.hint("නැවත දැල්ල නිරීක්ෂණය කරන්න. " + (s.m === "K" ? "සෝඩියම් අපද්‍රව්‍යවල කහ පැහැය සැඟවීමට කොබෝල්ට් වීදුරුව හරහා බලන්න." : ""), 3200); return; }
        obs[s.f] = COLOURS.find(c => c[0] === ANSWER[s.m][0])[1]; save(); ctx.results.add({ f: s.f, ts: Date.now() }); S.asked = null; render();
      });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     A test-tube bench shared by 13, 22 and 23
     ============================================================ */
  function TubeLab(ctx, names, opt) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, G = PX.glassware(B), L = PX.labKit(B);
    const n = names.length, gap = opt.gap || 5;
    G.rack(-2, 2, n * gap + 2);
    const tubes = names.map((nm, i) => dress(B, G.tube(-2 - (n - 1) * gap / 2 + i * gap, 2, nm, opt.h || 13, opt.stagger && i % 2 ? 3.4 : 0)));
    const burn = L.burner(24, 4);
    const VIEWS = { all: { theta: .12, phi: 1.1, dist: st.camera.aspect < .9 ? 70 : 54, target: new T.Vector3(4, 7, 2) }, tubes: { theta: .05, phi: 1.25, dist: n > 3 ? 40 : 30, target: new T.Vector3(-2, 7, 2) } };
    camSet(st, VIEWS, "all");
    ctx.views([["all", "සියල්ල"], ["tubes", "පරීක්ෂා නළ"]], "all", k => st.fly(VIEWS[k]));
    const lab = { B, T, st, G, L, tubes, burn, VIEWS,
      droppers: {},
      dropper(c) { return lab.droppers[c] || (lab.droppers[c] = G.dropper(c)); },
      /** Add drops of a reagent to tube i; step(k) runs after each drop with k from 0 to 1. */
      async drops(i, color, nDrops, step) { await G.drops(lab.dropper(color), tubes[i], nDrops, color, j => step && step((j + 1) / nDrops)); },
      /** Shake a tube. */
      async shake(i) { const g = tubes[i].g, x0 = g.position.x; await st.tween(900, k => { g.rotation.z = Math.sin(k * Math.PI * 8) * .25 * (1 - k); g.position.x = x0 + Math.sin(k * Math.PI * 8) * .3 * (1 - k); }, k => k); g.rotation.z = 0; g.position.x = x0; },
      /** Lift a tube to the flame, warm it and put it back. */
      async heat(i, during) {
        const g = tubes[i].g, home = g.position.clone(), at = new T.Vector3(24, 12.4, 4);
        await st.tween(800, k => { g.position.lerpVectors(home, at, k); g.position.y += Math.sin(k * Math.PI) * 6; g.rotation.z = -.5 * k; });
        burn.on(true); await st.tween(1800, k => during && during(k)); burn.on(false);
        await st.tween(800, k => { g.position.lerpVectors(at, home, k); g.position.y += Math.sin(k * Math.PI) * 6; g.rotation.z = -.5 * (1 - k); });
        g.rotation.z = 0; g.position.copy(home);
      }
    };
    return lab;
  }
  const lerpC = (T, a, b, k) => new T.Color(a).lerp(new T.Color(b), Math.max(0, Math.min(1, k)));

  /* ============================================================
     13 Identifying halides
     ============================================================ */
  PX.register({ id: "halide13", guide: guide13, build: build13 });
  const HAL = ["Cl⁻", "Br⁻", "I⁻"];
  const T13 = [
    { name: "පරීක්ෂාව 1: AgNO₃, තනුක HNO₃, ඉන් පසු තනුක NH₃", steps: [
      { b: "AgNO₃ ද්‍රාවණය ටිකෙන් ටික එක් කරන්න", c: 0xf4f7ff, n: 4, ppt: [0xf7f7f2, 0xf3ebc4, 0xf2d64b], o: ["සුදු අවක්ෂේපයක්", "ලා ක්‍රීම් (ලා කහ) අවක්ෂේපයක්", "කහ අවක්ෂේපයක්"] },
      { b: "තනුක HNO₃ එක් කරන්න", c: 0xf4f7ff, n: 3, o: ["අවක්ෂේපය ද්‍රාව්‍ය නොවේ", "අවක්ෂේපය ද්‍රාව්‍ය නොවේ", "අවක්ෂේපය ද්‍රාව්‍ය නොවේ"] },
      { b: "තනුක NH₃ ද්‍රාවණය එක් කරන්න", c: 0xf2f6fb, n: 6, dissolve: [1, .45, 0], o: ["අවක්ෂේපය දිය වී අවර්ණ ද්‍රාවණයක් ලැබේ", "අවක්ෂේපය අර්ධ වශයෙන් (අපහසුවෙන්) දිය වේ", "අවක්ෂේපය දිය නොවේ"] }],
      inf: ["Ag⁺(aq) + Cl⁻(aq) → AgCl(s) (සුදු); AgCl(s) + 2NH₃(aq) → [Ag(NH₃)₂]⁺(aq) + Cl⁻(aq)", "Ag⁺(aq) + Br⁻(aq) → AgBr(s) (ලා ක්‍රීම්); තනුක NH₃ හි අර්ධ වශයෙන් දිය වේ", "Ag⁺(aq) + I⁻(aq) → AgI(s) (කහ); NH₃ හි දිය නොවේ"] },
    { name: "පරීක්ෂාව 2: ලෙඩ් ඇසිටේට්, ඉන් පසු තනුක කර රත් කිරීම", steps: [
      { b: "Pb(CH₃COO)₂ ද්‍රාවණය එක් කරන්න", c: 0xf4f7ff, n: 4, ppt: [0xf7f7f2, 0xf5f1e2, 0xf6c915], o: ["සුදු අවක්ෂේපයක්", "සුදු (ලා ක්‍රීම්) අවක්ෂේපයක්", "දීප්තිමත් කහ අවක්ෂේපයක්"] },
      { b: "ජලයෙන් තනුක කර රත් කරන්න", heat: true, o: ["රත් කළ විට අවක්ෂේපය දිය වේ", "රත් කළ විට අවක්ෂේපය දිය වේ", "රත් කළ විට අවක්ෂේපය දිය වී අවර්ණ ද්‍රාවණයක් ලැබේ"] },
      { b: "සිසිල් වීමට ඉඩ හරින්න", cool: true, ppt: [0xf7f7f2, 0xf5f1e2, 0xf2c200], o: ["සිසිල් වූ විට සුදු ඉඳිකටු වැනි ස්ඵටික නැවත සෑදේ", "සිසිල් වූ විට සුදු ස්ඵටික නැවත සෑදේ", "සිසිල් වූ විට රන්වන් කහ දිලිසෙන තහඩු ස්ඵටික (“රන් වැසි”) සෑදේ"] }],
      inf: ["Pb²⁺(aq) + 2Cl⁻(aq) → PbCl₂(s); උණු ජලයේ ද්‍රාව්‍ය ය", "Pb²⁺(aq) + 2Br⁻(aq) → PbBr₂(s); උණු ජලයේ ද්‍රාව්‍ය ය", "Pb²⁺(aq) + 2I⁻(aq) → PbI₂(s) (කහ); උණු ජලයේ දිය වී සිසිල් වන විට රන්වන් ස්ඵටික ලෙස නැවත සෑදේ"] },
    { name: "පරීක්ෂාව 3: CHCl₃ හා ක්ලෝරීන් ජලය", steps: [
      { b: "CHCl₃ බිංදු කිහිපයක් එක් කරන්න", c: 0xf7fbff, n: 3, layer: true, o: ["පතුලේ අවර්ණ කාබනික ස්තරයක්", "පතුලේ අවර්ණ කාබනික ස්තරයක්", "පතුලේ අවර්ණ කාබනික ස්තරයක්"] },
      { b: "ක්ලෝරීන් ජලය ටිකක් එක් කර හොඳින් සොලවන්න", c: 0xeef6d0, n: 4, shake: true, lay: [0xf7fbff, 0xe07a1a, 0x8a2be2], o: ["කාබනික ස්තරය අවර්ණව පවතී", "කාබනික ස්තරය තැඹිලි / දුඹුරු-කහ පැහැ වේ", "කාබනික ස්තරය දම් (වයලට්) පැහැ වේ"] }],
      inf: ["Cl⁻ ක්ලෝරීන් මගින් ඔක්සිකරණය නොවේ", "Cl₂(aq) + 2Br⁻(aq) → 2Cl⁻(aq) + Br₂ (CHCl₃ හි තැඹිලි)", "Cl₂(aq) + 2I⁻(aq) → 2Cl⁻(aq) + I₂ (CHCl₃ හි දම්)"] }
  ];
  function build13(ctx) {
    const lab = TubeLab(ctx, HAL, { gap: 6 }), { T, st, tubes } = lab, ui = PX.ui;
    const S = { test: 0, k: 0, busy: false, ppt: [0, 0, 0] };
    const obs = PX.store.get("px-halide13", {}); const save = () => PX.store.set("px-halide13", obs);
    const fresh = () => { tubes.forEach(t => { t.set(2.6, 0xf4f8ff, .35); t.pptSet(0xffffff, 0); t.layer(0xffffff, 0); }); S.k = 0; S.ppt = [0, 0, 0]; };
    function render() {
      const t = T13[S.test], step = t.steps[S.k];
      const chips = '<div class="px-chips">' + T13.map((x, i) => '<button type="button" class="px-chip" data-t="' + i + '" aria-pressed="' + (i === S.test) + '"' + (S.busy ? " disabled" : "") + ">" + (i + 1) + (obs[i] && Object.keys(obs[i]).length === T13[i].steps.length ? " ✓" : "") + "</button>").join("") + "</div>";
      const h = ui.step(S.test + 1, 3, t.name, "හේලයිඩ ද්‍රාවණ (0.10 mol dm⁻³) 1 cm³ පමණ බැගින් වෙන වෙනම පරීක්ෂා නළවලට ගෙන ඇත. පියවරෙන් පියවර ප්‍රතිකාරක එක් කර නිරීක්ෂණ සටහන් කරන්න.",
        chips + (step ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxDo"' + (S.busy ? " disabled" : "") + ">නළ තුනටම: " + step.b + "</button></div>" : '<p class="px-tip">✓ මෙම පරීක්ෂාව අවසන්. අනුමිති පහත වගුවේ ඇත.</p><div class="px-row"><button type="button" class="px-btn wide" id="pxFresh">නළ සෝදා නැවත ද්‍රාවණ ගන්න</button></div>'));
      const tb = T13.map((x, i) => '<div class="px-tbl"><h4>' + x.name + (i === 0 && Object.keys(obs).length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + '</h4><div class="px-tw"><table><thead><tr><th>පියවර</th>' + HAL.map(hl => "<th>" + hl + "</th>").join("") + "</tr></thead><tbody>" +
        x.steps.map((s, j) => "<tr><td>" + s.b + "</td>" + HAL.map((hl, q) => "<td>" + (obs[i] && obs[i][j] ? s.o[q] : "") + "</td>").join("") + "</tr>").join("") +
        (obs[i] && Object.keys(obs[i]).length === x.steps.length ? "<tr><td>අනුමිතිය</td>" + x.inf.map(v => "<td>" + v + "</td>").join("") + "</tr>" : "") + "</tbody></table></div></div>").join("");
      ctx.pane.innerHTML = h + tb; wire();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු නිරීක්ෂණ මකන්නද?")) { for (const k in obs) delete obs[k]; save(); fresh(); render(); } });
      pane.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { S.test = +b.dataset.t; fresh(); render(); });
      on(pane, "#pxFresh", () => { fresh(); render(); });
      on(pane, "#pxDo", async () => {
        const step = T13[S.test].steps[S.k]; S.busy = true; render(); lab.st.fly(lab.VIEWS.tubes);
        for (let i = 0; i < 3; i++) {
          if (step.heat) { await lab.heat(i, k => { tubes[i].pptSet(tubes[i].ppt.material.color, .9 * (1 - k), 1); tubes[i].set(5.5); }); S.ppt[i] = 0; continue; }
          if (step.cool) { await lab.st.tween(700, k => tubes[i].pptSet(step.ppt[i], .9 * k, .8 + .3 * k)); continue; }
          await lab.drops(i, step.c, step.n, k => {
            if (step.ppt) { S.ppt[i] = k; tubes[i].pptSet(step.ppt[i], .92 * k, 1); tubes[i].set(2.6 + k * .6, lerpC(T, 0xf4f8ff, step.ppt[i], k * .7), .5 + .3 * k); }
            if (step.dissolve) { const left = 1 - step.dissolve[i] * k; tubes[i].pptSet(tubes[i].ppt.material.color, .92 * left, left); tubes[i].set(tubes[i].level + .1, lerpC(T, tubes[i].mat.color.getHex(), 0xf4f8ff, step.dissolve[i] * k * .9), .35 + .45 * left); }
            if (step.layer) tubes[i].layer(0xf7fbff, .55 * k);
            if (step.c && !step.ppt && !step.dissolve) tubes[i].set(tubes[i].level + .08);
          });
          if (step.shake) { await lab.shake(i); tubes[i].layer(step.lay[i], i ? .85 : .55); }
        }
        obs[S.test] = obs[S.test] || {}; obs[S.test][S.k] = 1; save(); ctx.results.add({ t: S.test, s: S.k, ts: Date.now() });
        S.k++; S.busy = false; render();
      });
    }
    fresh(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     22 Oxidation states of manganese
     ============================================================ */
  PX.register({ id: "mn22", guide: guide22, build: build22 });
  const MN = [
    { b: "ආසුත KMnO₄ 2 cm³ ක් තාපාංක නළයකට ගන්න", col: 0x8e1f8f, op: .85, o: "දම් (තද රෝස-දම්) ද්‍රාවණය", ox: "+7", eq: "MnO₄⁻(aq) — Mn(VII)" },
    { b: "තනුක H₂SO₄ වලින් ස්වල්පයක් ආම්ලික කර, වර්ණය වෙනස් වන තෙක් සාන්ද්‍ර KOH එක් කරන්න", col: 0x1f7a3c, op: .85, o: "දම් පැහැය කොළ පැහැයට හැරේ", ox: "+6", eq: "2KMnO₄(aq) + 2KOH(aq) → 2K₂MnO₄(aq) + H₂O(l) + ½O₂ — MnO₄²⁻ (කොළ), Mn(VI)" },
    { b: "හයිඩ්‍රජන් පෙරොක්සයිඩ් බිංදු දෙකක් පමණ එක් කරන්න", col: 0x7a5a32, op: .6, ppt: 0x4a2c14, o: "කොළ පැහැය අතුරුදහන් වී දුඹුරු-කළු අවක්ෂේපයක් සෑදේ", ox: "+4", eq: "MnO₄²⁻ H₂O₂ මගින් MnO₂(s) (දුඹුරු-කළු), Mn(IV) බවට ඔක්සිහරණය වේ" },
    { b: "සාන්ද්‍ර HCl එක් කරන්න", col: 0xf9e9ee, op: .35, gas: true, o: "අවක්ෂේපය දිය වී ඉතා ලා රෝස (අවර්ණ ආසන්න) ද්‍රාවණයක් ලැබේ; කොළ-කහ වායුවක් (Cl₂) පිට වේ", ox: "+2", eq: "MnO₂(s) + 4HCl(aq) → MnCl₂(aq) + 2H₂O(l) + Cl₂(g) — Mn²⁺, Mn(II)" }
  ];
  function build22(ctx) {
    const lab = TubeLab(ctx, ["තාපාංක නළය"], { gap: 6, h: 15 }), { T, st, tubes } = lab, ui = PX.ui, t = tubes[0];
    const S = { k: 0, busy: false, ask: false };
    const ans = PX.store.get("px-mn22", {}); const save = () => PX.store.set("px-mn22", ans);
    const reset = () => { t.set(0); t.pptSet(0xffffff, 0); t.gas(0); S.k = 0; S.ask = false; };
    function render() {
      const st0 = MN[S.k];
      let h = ui.step(Math.min(S.k + 1, 4), 4, S.k < 4 ? "පරීක්ෂාව " + (S.k + 1) : "සාරාංශය", S.k < 4 ? st0.b + "." : "මැංගනීස් හි විවිධ ඔක්සිකරණ අවස්ථා ඉතා වෙනස් වර්ණ පෙන්වයි. සුදුසු ඔක්සිහාරකයක් භාවිතයෙන් ලැබෙන ඔක්සිකරණ අවස්ථාව පාලනය කළ හැකි ය.",
        (S.k < 4 && !S.ask ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxDo"' + (S.busy ? " disabled" : "") + ">" + st0.b + "</button></div>" : "") +
        (S.ask ? '<div class="px-step" style="gap:8px"><b>දැන් ද්‍රාවණයේ/අවක්ෂේපයේ Mn හි ඔක්සිකරණ අවස්ථාව කුමක් ද?</b><div class="px-chips">' + ["+7", "+6", "+4", "+2"].map(o => '<button type="button" class="px-chip" data-o="' + o + '">' + o + "</button>").join("") + "</div></div>" : "") +
        (S.k >= 4 ? '<div class="px-row"><button type="button" class="px-btn wide" id="pxAgain">නැවත කරන්න</button></div>' : ""));
      const tb = '<div class="px-tbl"><h4>නිරීක්ෂණ හා අනුමිති' + (Object.keys(ans).length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + '</h4><div class="px-tw"><table><thead><tr><th>පරීක්ෂාව</th><th>නිරීක්ෂණය</th><th>අනුමිතිය හා ප්‍රතික්‍රියාව</th></tr></thead><tbody>' +
        MN.map((m, i) => "<tr><td>" + (i + 1) + "</td><td>" + (ans[i] ? swatch(m.ppt || m.col) + m.o : "") + "</td><td>" + (ans[i] ? (ans[i] === m.ox ? "✓ " : "✗ (ඔබ: " + ans[i] + ") ") + "ඔක්සිකරණ අවස්ථාව " + m.ox + " · " + m.eq : "") + "</td></tr>").join("") + "</tbody></table></div></div>";
      ctx.pane.innerHTML = h + tb; wire();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු නිරීක්ෂණ මකන්නද?")) { for (const k in ans) delete ans[k]; save(); reset(); render(); } });
      on(pane, "#pxAgain", () => { reset(); render(); });
      on(pane, "#pxDo", async () => {
        const m = MN[S.k]; S.busy = true; render(); st.fly(lab.VIEWS.tubes);
        const from = t.mat.color.getHex(), op0 = t.mat.opacity;
        if (S.k === 0) await lab.st.tween(900, k => t.set(4.5 * k, m.col, m.op));
        else await lab.drops(0, S.k === 1 ? 0xf4f7ff : S.k === 2 ? 0xf2f8ff : 0xf6fbe4, S.k === 2 ? 2 : 5, k => {
          t.set(t.level + (S.k === 2 ? .05 : .2), lerpC(T, from, m.col, k), op0 + (m.op - op0) * k);
          if (m.ppt) t.pptSet(m.ppt, .9 * k, 1.05);
          if (S.k === 3) { t.pptSet(0x4a2c14, .9 * (1 - k), 1.05 * (1 - k * .6)); t.gas(.25 * k, t.level + 4); }
        });
        S.busy = false; S.ask = true; render();
      });
      pane.querySelectorAll("[data-o]").forEach(b => b.onclick = () => { ans[S.k] = b.dataset.o; save(); ctx.results.add({ k: S.k, a: b.dataset.o, ts: Date.now() }); if (b.dataset.o !== MN[S.k].ox) ctx.hint("නිවැරදි පිළිතුර " + MN[S.k].ox + " ය. වගුවේ පැහැදිලි කිරීම බලන්න.", 2800); S.ask = false; S.k++; render(); });
    }
    reset(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     23 Ni²⁺, Fe²⁺, Fe³⁺, Cu²⁺ and Cr³⁺
     ============================================================ */
  PX.register({ id: "ions23", guide: guide23, build: build23 });
  const IONS = ["Ni²⁺", "Fe²⁺", "Fe³⁺", "Cu²⁺", "Cr³⁺"];
  const START = [[0x6fbf73, .6], [0xcfe8c0, .45], [0xd9a441, .6], [0x4fa3e0, .6], [0x4f7552, .7]];
  // each result: [solution colour, opacity, precipitate colour or null, text]
  const NONE = null;
  const T23 = [
    { b: "NaOH බිංදුවෙන් බිංදුව", c: 0xf4f7ff, ex: "NaOH වැඩිපුර", r: [
      [0xdfeedd, .3, 0x8fd18a, "ලා කොළ අවක්ෂේපයක්"], [0xe6eddc, .3, 0x4f6b3a, "අපිරිසිදු කොළ අවක්ෂේපයක්"], [0xf1e2cc, .3, 0x8b3a12, "රතු-දුඹුරු අවක්ෂේපයක්"], [0xdcebf6, .3, 0x5ab0e8, "ලා නිල් අවක්ෂේපයක්"], [0xdde7dc, .3, 0x5e7b62, "අළු-කොළ අවක්ෂේපයක්"]],
      x: [[0xdfeedd, .3, 0x8fd18a, "අවක්ෂේපය දිය නොවේ"], [0xe6eddc, .3, 0x5a5a2a, "දිය නොවේ; පෘෂ්ඨයේ ක්‍රමයෙන් දුඹුරු පැහැ වේ"], [0xf1e2cc, .3, 0x8b3a12, "දිය නොවේ"], [0xdcebf6, .3, 0x5ab0e8, "දිය නොවේ"], [0x2e8b57, .7, NONE, "අවක්ෂේපය දිය වී කොළ ද්‍රාවණයක් ලැබේ"]] },
    { b: "NH₄OH බිංදුවෙන් බිංදුව", c: 0xf2f6fb, ex: "NH₄OH වැඩිපුර", r: [
      [0xdfeedd, .3, 0x8fd18a, "කොළ අවක්ෂේපයක්"], [0xe6eddc, .3, 0x4f6b3a, "අපිරිසිදු කොළ අවක්ෂේපයක්"], [0xf1e2cc, .3, 0x8b3a12, "රතු-දුඹුරු අවක්ෂේපයක්"], [0xdcebf6, .3, 0x5ab0e8, "ලා නිල් අවක්ෂේපයක්"], [0xdde7dc, .3, 0x5e7b62, "අළු-කොළ අවක්ෂේපයක්"]],
      x: [[0x7b6fd6, .65, NONE, "අවක්ෂේපය දිය වී නිල්-දම් ද්‍රාවණයක් ලැබේ"], [0xe6eddc, .3, 0x4f6b3a, "දිය නොවේ"], [0xf1e2cc, .3, 0x8b3a12, "දිය නොවේ"], [0x1d3fbf, .85, NONE, "අවක්ෂේපය දිය වී තද නිල් ද්‍රාවණයක් ලැබේ"], [0xc9b6d6, .45, 0x5e7b62, "බොහෝ දුරට දිය නොවේ; ද්‍රාවණය ලා දම් පැහැ ගනී"]] },
    { b: "K₃[Fe(CN)₆] බිංදු කිහිපයක්", c: 0xf2e36b, r: [
      [0xd8c98a, .5, 0xb8862b, "කහ-දුඹුරු අවක්ෂේපයක්"], [0x2a3fa0, .7, 0x1c2c8c, "තද නිල් අවක්ෂේපයක් (ටර්න්බුල්ගේ නිල්)"], [0x8a6a2a, .7, NONE, "දුඹුරු (කොළ-දුඹුරු) පැහැයක්; අවක්ෂේපයක් නැත"], [0xb9c27a, .5, 0x9aa84a, "කහ-කොළ අවක්ෂේපයක්"], [0x6f8f5a, .65, NONE, "පැහැදිලි වෙනසක් නැත"]] },
    { b: "K₄[Fe(CN)₆] බිංදු කිහිපයක්", c: 0xf6efb0, r: [
      [0xcfe3c2, .45, 0xb6d7a8, "ලා කොළ අවක්ෂේපයක්"], [0xc9dbef, .45, 0x8fb4e0, "සුදු-ලා නිල් අවක්ෂේපයක් (ක්‍රමයෙන් නිල් වේ)"], [0x2a3c9a, .8, 0x1a2f8a, "තද නිල් අවක්ෂේපයක් (ප්‍රෂියන් නිල්)"], [0xb48a70, .5, 0x7a3b1e, "රතු-දුඹුරු (චොකලට් දුඹුරු) අවක්ෂේපයක්"], [0x557a55, .65, NONE, "පැහැදිලි වෙනසක් නැත"]] },
    { b: "KSCN / NH₄SCN බිංදු කිහිපයක්", c: 0xf7f7ff, r: [
      [0x6fbf73, .6, NONE, "වෙනසක් නැත"], [0xe9d9cf, .45, NONE, "වෙනසක් නැත (ලා රෝස පැහැයක් Fe³⁺ හි අංශු මාත්‍ර නිසා විය හැකි ය)"], [0x8b0a14, .9, NONE, "ලේ රතු පැහැයක්"], [0x4fa3e0, .6, NONE, "වෙනසක් නැත"], [0x4f7552, .7, NONE, "වෙනසක් නැත"]] },
    { b: "NaOH 1 cm³ හා H₂O₂", c: 0xf4f7ff, warm: true, r: [
      [0xdfeedd, .3, 0x6f9a6a, "කොළ අවක්ෂේපයක් (ස්වල්ප වශයෙන් අඳුරු වේ)"], [0xf1e2cc, .3, 0x8b3a12, "රතු-දුඹුරු අවක්ෂේපයක් (Fe²⁺ → Fe³⁺)"], [0xf1e2cc, .3, 0x8b3a12, "රතු-දුඹුරු අවක්ෂේපයක්"], [0xdcebf6, .3, 0x4a90c8, "නිල් අවක්ෂේපයක්; H₂O₂ වියෝජනය වී බුබුළු පිට වේ"], [0xf2c200, .8, NONE, "කහ ද්‍රාවණයක් (CrO₄²⁻)"]] },
    { b: "DMG ද්‍රාවණය", c: 0xf9fbff, r: [
      [0xf0c0c8, .5, 0xe0405a, "රෝස-රතු අවක්ෂේපයක්"], [0xcfe8c0, .45, NONE, "අවක්ෂේපයක් නැත"], [0xd9a441, .6, NONE, "අවක්ෂේපයක් නැත"], [0x4fa3e0, .6, NONE, "අවක්ෂේපයක් නැත"], [0x4f7552, .7, NONE, "අවක්ෂේපයක් නැත"]] }
  ];
  function build23(ctx) {
    const lab = TubeLab(ctx, IONS, { gap: 4.6, stagger: true }), { T, st, tubes } = lab, ui = PX.ui;
    const S = { test: 0, k: 0, busy: false };
    const obs = PX.store.get("px-ions23", {}); const save = () => PX.store.set("px-ions23", obs);
    const fresh = () => { tubes.forEach((t, i) => { t.set(2.6, START[i][0], START[i][1]); t.pptSet(0xffffff, 0); t.gas(0); }); S.k = 0; };
    const parts = x => x.ex ? 2 : 1;
    function render() {
      const x = T23[S.test];
      const chips = '<div class="px-chips">' + T23.map((y, i) => '<button type="button" class="px-chip" data-t="' + i + '" aria-pressed="' + (i === S.test) + '"' + (S.busy ? " disabled" : "") + ">" + (i + 1) + ". " + y.b + (obs[i] && obs[i].length === parts(y) ? " ✓" : "") + "</button>").join("") + "</div>";
      const label = S.k === 0 ? x.b : x.ex;
      const h = ui.step(1, 1, "අයන හඳුනා ගැනීමේ පරීක්ෂා", "එක් එක් ලෝහ අයන ද්‍රාවණයෙන් (0.1 mol dm⁻³) 1 cm³ බැගින් වෙන වෙනම පරීක්ෂා නළවලට ගෙන ඇත. පරීක්ෂාවක් තෝරා ප්‍රතිකාරකය නළ පහටම එක් කර නිරීක්ෂණ සටහන් කරන්න. සෑම පරීක්ෂාවකටම නැවුම් ද්‍රාවණ භාවිත කරන්න.",
        chips + (S.k < parts(x) ? '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxDo"' + (S.busy ? " disabled" : "") + ">නළ පහටම: " + label + "</button></div>" : '<p class="px-tip">✓ මෙම පරීක්ෂාව අවසන්. ඊළඟ පරීක්ෂාව තෝරන්න.</p>'));
      const tb = '<div class="px-tbl"><h4>නිරීක්ෂණ' + (Object.keys(obs).length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + '</h4><div class="px-tw"><table><thead><tr><th>පරීක්ෂාව</th>' + IONS.map(n => "<th>" + n + "</th>").join("") + "</tr></thead><tbody>" +
        T23.map((y, i) => { const rows = [["(i) " + y.b, y.r]]; if (y.ex) rows.push(["(ii) " + y.ex, y.x]); return rows.map((r, j) => "<tr><td>" + (i + 1) + " " + r[0] + "</td>" + IONS.map((n, q) => "<td>" + (obs[i] && obs[i][j] ? swatch(r[1][q][2] != null ? r[1][q][2] : r[1][q][0]) + r[1][q][3] : "") + "</td>").join("") + "</tr>").join(""); }).join("") + "</tbody></table></div></div>";
      ctx.pane.innerHTML = h + tb; wire();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු නිරීක්ෂණ මකන්නද?")) { for (const k in obs) delete obs[k]; save(); fresh(); render(); } });
      pane.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { S.test = +b.dataset.t; fresh(); render(); });
      on(pane, "#pxDo", async () => {
        const x = T23[S.test], res = S.k === 0 ? x.r : x.x; S.busy = true; render(); st.fly(lab.VIEWS.tubes);
        for (let i = 0; i < 5; i++) {
          const t = tubes[i], c0 = t.mat.color.getHex(), op0 = t.mat.opacity, p0 = t.ppt.material.opacity, pc0 = t.ppt.material.color.getHex(), r = res[i];
          await lab.drops(i, x.c, S.k === 0 ? 4 : 6, k => {
            t.set(t.level + .12, lerpC(T, c0, r[0], k), op0 + (r[1] - op0) * k);
            if (r[2] != null) t.pptSet(lerpC(T, pc0, r[2], p0 > .1 ? k : 1), p0 + (.92 - p0) * k, 1); else t.pptSet(pc0, p0 * (1 - k), 1);
            if (x.warm && i === 3) t.gas(.12 * k, t.level + 2);
          });
        }
        obs[S.test] = obs[S.test] || []; obs[S.test][S.k] = 1; save(); ctx.results.add({ t: S.test, k: S.k, ts: Date.now() });
        S.k++; S.busy = false; render();
      });
    }
    fresh(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     Guides (NIE A/L Chemistry Practical Handbook, Experiments 10, 13, 22, 23), in Sinhala
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) රසායන විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  function guide10() {
    return SRC + "10</div><h3>පහන් සිළු පරීක්ෂාව මඟින් සංයෝගවල ඇති Li⁺, Na⁺, K⁺, Ca²⁺, Sr²⁺, Ba²⁺ මූලද්‍රව්‍ය හඳුනා ගැනීම</h3>" +
      "<h4>අරමුණු</h4><p>1. නිසි ක්‍රම භාවිතයෙන් විවිධ ලෝහ ලවණ පරීක්ෂා කිරීම.<br>2. දැල්ලේ වර්ණය මත පදනම්ව ලෝහ අයන හඳුනා ගැනීම.<br>3. අදාළ ලෝහ අයනය අනුව දැල්ලේ විවිධ වර්ණ නිරීක්ෂණය වීමේ විද්‍යාත්මක පසුබිම පැහැදිලි කිරීම.</p>" +
      "<h4>හැඳින්වීම</h4><p>දෘශ්‍ය ආලෝකය යනු අප හොඳින් හුරු විද්‍යුත් චුම්බක විකිරණ කලාපය යි. දෘශ්‍ය කලාපයේ තරංග ආයාමවල වෙනස නිසා අපට විවිධ වර්ණ පෙනේ. පරමාණුවක් ශක්තිය අවශෝෂණය කළ විට ඉලෙක්ට්‍රෝන පහළ ශක්ති මට්ටමක සිට ඉහළ ශක්ති මට්ටමකට පැන යා හැකි ය. පහන් සිළු පරීක්ෂාවේ දී ඉලෙක්ට්‍රොනික සංක්‍රමණයට අවශ්‍ය ශක්තිය තාපය ලෙස සැපයේ. ඉහළ ශක්ති මට්ටම්වල ඉලෙක්ට්‍රෝන පහළ ශක්ති මට්ටම්වලට ආපසු එන විට ශක්තිය විද්‍යුත් චුම්බක විකිරණ ලෙස මුදා හැරේ. මෙම විකිරණය දෘශ්‍ය කලාපයේ තරංග ආයාම පරාසයේ නම් අපට වර්ණ පෙනේ. විවිධ ලෝහ දෘශ්‍ය කලාපයේ විවිධ ප්‍රදේශවල විකිරණ නිකුත් කරන නිසා දැල්ලේ ලාක්ෂණික වර්ණ හඳුනා ගැනීමේ මෙවලමක් ලෙස භාවිත කළ හැකි ය.</p>" +
      "<h4>උපකරණ හා රසායන ද්‍රව්‍ය</h4><p>ඔරලෝසු වීදුරු, බිංදු පෙරන (පාස්චර් පිපෙට්ටු), වීදුරු කූරු, ප්ලැටිනම් කම්බියක් / නයික්‍රෝම් කම්බියක් / මිනිරන් කූරක්, බන්සන් දාහකයක්, කොබෝල්ට් වීදුරුවක්; Li⁺, Na⁺, K⁺, Mg²⁺, Ca²⁺, Sr²⁺, Ba²⁺ අඩංගු ලවණ (ජලයේ ද්‍රාව්‍ය ලවණ), සාන්ද්‍ර HCl.</p>" +
      "<h4>පූර්වෝපාය</h4><p>• පිළිස්සීම් වැළැක්වීමට සාන්ද්‍ර HCl හසුරුවන විට සැලකිලිමත් වන්න.<br>• නිශ්චිත ලෝහයක් සඳහා පරීක්ෂා කිරීමට පෙර, දැල්ලට කිසිදු වර්ණයක් නොලැබෙන තෙක් ප්ලැටිනම් / නයික්‍රෝම් කම්බිය / මිනිරන් කූර පිරිසිදු කළ යුතු ය.</p>" +
      "<h4>ක්‍රමය</h4><p>• නයික්‍රෝම් හෝ ප්ලැටිනම් කම්බිය සාන්ද්‍ර HCl වල ගිල්වා බන්සන් දැල්ලේ රඳවා පිරිසිදු කරන්න. දැල්ලට වර්ණයක් නොලැබෙන තෙක් නැවත කරන්න.<br>• පිරිසිදු කළ නයික්‍රෝම් හෝ Pt කම්බිය ලෝහ ලවණයේ ගිල්වා, ඉන් පසු සාන්ද්‍ර HCl වලින් තෙත් කරන්න. ඉන් පසු කම්බිය බන්සන් දැල්ලේ නිල් කලාපයේ රඳවා දැල්ලේ වර්ණය සටහන් කරන්න.<br>• නිරීක්ෂණ සටහන් කිරීමට පහත වගුව භාවිත කරන්න. හැකි නම් වර්ණ පැන්සල් භාවිත කරන්න.</p>" +
      "<h4>නිරීක්ෂණ හා අනුමිති</h4><table><tr><th></th><th>සංයෝගය</th><th>දැල්ලේ වර්ණය</th></tr>" + SALTS.map((s, i) => "<tr><td>" + (i + 1) + "</td><td>" + s.f + "</td><td></td></tr>").join("") + "</table>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>1. නයික්‍රෝම් හෝ Pt කම්බිය සාන්ද්‍ර HCl වලින් පිරිසිදු කරන්නේ ඇයි?<br>2. ලෝහ ලවණය සහිත කම්බිය බන්සන් දැල්ලේ රඳවීමට පෙර සාන්ද්‍ර HCl වලින් තෙත් කරන්නේ ඇයි?<br>3. දැල්ලට කිසිදු වර්ණයක් නොදුන් මූලද්‍රව්‍යය කුමක් ද?<br>4. පොදු කැටායනයක් හා වෙනස් ඇනායන සහිත ලවණ (උදා: NaCl, Na₂SO₄) සඳහා දැල්ලේ එකම වර්ණය ද වෙනස් වර්ණ ද නිරීක්ෂණය කළේ?<br>5. පහන් සිළු පරීක්ෂාව සඳහා බන්සන් දැල්ලේ දීප්ත නොවන කලාපය භාවිත කරන්නේ ඇයි?<br>6. යකඩ හෝ Cu කම්බියක් වෙනුවට Pt හෝ නයික්‍රෝම් කම්බියක් භාවිත කිරීම නිර්දේශ කරන්නේ ඇයි? Pt හා නයික්‍රෝම් අතරින් වඩාත් නිර්දේශිත කුමක් ද?<br>7. වෙනස් කැටායන සහිත ලෝහ ලවණ මිශ්‍රණයක් සඳහා පහන් සිළු පරීක්ෂාව භාවිත කළ හැකි ද?<br>8. s ගොනුවට අයත් නොවන නමුත් දැල්ලට වර්ණ දෙන වෙනත් ලෝහ සංයෝග නම් කරන්න.<br>9. K⁺ හා Na⁺ මිශ්‍රණයක් වෙන්කර හඳුනා ගැනීමට කොබෝල්ට් වීදුරුව භාවිත කරන්නේ කෙසේ ද? පැහැදිලි කරන්න.</p>";
  }
  function guide13() {
    return SRC + "13</div><h3>හේලයිඩ හඳුනා ගැනීම</h3>" +
      "<h4>අරමුණ</h4><p>ක්ලෝරයිඩ, බ්‍රෝමයිඩ හා අයඩයිඩ අයන ද්‍රාවණයේ වෙන වෙනම පවතින විට ඒවා හඳුනා ගැනීමේ කුසලතාව වර්ධනය කිරීම.</p>" +
      "<h4>පූර්ව විද්‍යාගාර ප්‍රශ්න</h4><p>ක්ලෝරයිඩ, බ්‍රෝමයිඩ හා අයඩයිඩ අයන ක්ලෝරීන් ජලය, සිල්වර් නයිට්‍රේට් හා ලෙඩ් ඇසිටේට් සමඟ දක්වන ප්‍රතික්‍රියා සඳහා තුලිත රසායනික සමීකරණ ලියන්න.</p>" +
      "<h4>උපකරණ හා රසායන ද්‍රව්‍ය</h4><p>පරීක්ෂා නළ, තාපාංක නළ, බිංදු පෙරන (පාස්චර් පිපෙට්ටු), වීදුරු කූරු, බීකර (400 ml), බන්සන් දාහකයක්, පරීක්ෂා නළ රඳවන, පෙරහන් කඩදාසි, ජල තාපකයක්, ලිට්මස් කඩදාසි; Cl⁻, Br⁻, I⁻ හි Na⁺ හෝ K⁺ හෝ NH₄⁺ ලවණ (0.10 mol dm⁻³ ද්‍රාවණ), AgNO₃ ද්‍රාවණය (0.10 mol dm⁻³), සාන්ද්‍ර H₂SO₄, Pb(NO₃)₂(aq) හෝ Pb(CH₃COO)₂(aq), ක්ලෝරීන් ජලය, ක්ලෝරෝෆෝම් හෝ කාබන් ටෙට්‍රාක්ලෝරයිඩ්, තනුක NH₄OH ද්‍රාවණය (1.0 mol dm⁻³), තනුක HNO₃, පිෂ්ට ද්‍රාවණය.</p>" +
      "<h4>ක්‍රමය</h4><p>ක්ලෝරයිඩ, බ්‍රෝමයිඩ හා අයඩයිඩ සඳහා වෙන වෙනම පහත පරීක්ෂා කිරීමට වගුව භාවිත කර නිරීක්ෂණ සටහන් කරන්න.</p>" +
      "<p><b>පරීක්ෂාව 1:</b> හේලයිඩ ද්‍රාවණ 1 cm³ පමණ බැගින් වෙන වෙනම පරීක්ෂා නළවලට ගන්න.<br>(i) සිල්වර් නයිට්‍රේට් ද්‍රාවණය ටිකෙන් ටික එක් කර අවක්ෂේපයක් සෑදේ දැයි නිරීක්ෂණය කරන්න. තනුක HNO₃ එක් කරන්න.<br>(ii) මෙම අවක්ෂේපවලට තනුක ඇමෝනියා ද්‍රාවණය එක් කර නිරීක්ෂණ සටහන් කරන්න.</p>" +
      "<p><b>පරීක්ෂාව 2:</b> හේලයිඩ ද්‍රාවණ වෙන වෙනම පරීක්ෂා නළවලට ගන්න.<br>(i) Pb(CH₃COO)₂ ද්‍රාවණය හේලයිඩ ද්‍රාවණයට එක් කර සෑදෙන අවක්ෂේපයේ වර්ණය නිරීක්ෂණය කරන්න.<br>(ii) අවක්ෂේප ජලයෙන් තනුක කර රත් කරන්න; ඉන් පසු නැවත සිසිල් වීමට ඉඩ හරින්න.</p>" +
      "<p><b>පරීක්ෂාව 3:</b> හේලයිඩ ද්‍රාවණ වෙන වෙනම පරීක්ෂා නළවලට ගන්න. CHCl₃ බිංදු කිහිපයක් එක් කර ඉන් පසු ක්ලෝරීන් ජලය ස්වල්පයක් එක් කරන්න. නළ හොඳින් සොලවා කාබනික ස්තරයේ වර්ණය නිරීක්ෂණය කරන්න.</p>" +
      "<p>සටහන: හයිඩ්‍රොක්ලෝරික් අම්ලයෙන් ආම්ලික කළ තනුක සෝඩියම් හයිපොක්ලෝරයිට් ද්‍රාවණය ද ක්ලෝරීන් ජලය ලෙස භාවිත කළ හැකි ය.</p>" +
      "<h4>නිරීක්ෂණ වගුව</h4><table><tr><th>පරීක්ෂාව</th><th>නිරීක්ෂණය</th><th>තුලිත රසායනික සමීකරණ සහිත අනුමිති</th></tr><tr><td>1 (i), (ii) — Cl⁻, Br⁻, I⁻</td><td></td><td></td></tr><tr><td>2 (i), (ii) — Cl⁻, Br⁻, I⁻</td><td></td><td></td></tr><tr><td>3 — Cl⁻, Br⁻, I⁻</td><td></td><td></td></tr></table>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>(i) ඝන NaCl, NaBr හා NaI සාන්ද්‍ර H₂SO₄ සමඟ රත් කළ විට සිදු විය හැකි ප්‍රතික්‍රියා සඳහා තුලිත සමීකරණ ලියන්න.</p>";
  }
  function guide22() {
    return SRC + "22</div><h3>+2, +4, +6 හා +7 ඔක්සිකරණ අවස්ථාවලට අනුරූප මැංගනීස් අයනවල වර්ණ නිරීක්ෂණය</h3>" +
      "<h4>අරමුණ</h4><p>විවිධ ඔක්සිකරණ අවස්ථාවල ඇති Mn සංයෝගවල වර්ණ නිරීක්ෂණය කිරීම සහ ඔක්සිකරණ අවස්ථා අතර අන්තර් පරිවර්තනය කරන ආකාරය අධ්‍යයනය කිරීම.</p>" +
      "<h4>පූර්ව විද්‍යාගාර ප්‍රශ්න</h4><p>1. විවිධ ඔක්සිකරණ අවස්ථා සහිත සංයෝගවල Mn හි ඉලෙක්ට්‍රෝන වින්‍යාස ලියන්න.<br>2. ආම්ලික මාධ්‍යයේ හා භාස්මික මාධ්‍යයේ MnO₄⁻ අයන ප්‍රතික්‍රියාවල දී නිරීක්ෂණය වන ඔක්සිකරණ අවස්ථා අතර වෙනස කුමක් ද? ඔබේ පිළිතුරට උදාහරණ ප්‍රතික්‍රියා දෙන්න.</p>" +
      "<h4>හැඳින්වීම</h4><p>මැංගනීස් [Ar] 3d⁵ 4s² ඉලෙක්ට්‍රෝන වින්‍යාසය සහිත d ගොනුවේ මූලද්‍රව්‍යයකි. එබැවින් Mn හි ඔක්සිකරණ අවස්ථා 0 සිට +7 දක්වා නිරීක්ෂණය වේ. ඔක්සිකරණ අවස්ථා වෙනස් වන විට Mn සංයෝගවල වර්ණය ඉතා වෙනස් වීම සිත්ගන්නා කරුණකි. සුදුසු ඔක්සිහාරකයක් භාවිතයෙන් ලැබෙන Mn සංයෝගයේ ඔක්සිකරණ අවස්ථාව පාලනය කළ හැකි ය.</p>" +
      "<p>KMnO₄ ජලීය ද්‍රාවණයේ ඇති Mn(VII) දම් පැහැ වේ. සාන්ද්‍ර පොටෑසියම් හයිඩ්‍රොක්සයිඩ් මගින් මැංගනීස්හි +7 ඔක්සිකරණ අවස්ථාව කොළ පැහැති +6 අවස්ථාවට පරිවර්තනය වේ.</p>" +
      '<div class="eq">2KMnO₄(aq) + 2KOH(aq) → 2K₂MnO₄(aq) + H₂O(l)</div><p>හයිඩ්‍රජන් පෙරොක්සයිඩ් මගින් K₂MnO₄ දුඹුරු පැහැති Mn(IV) අඩංගු MnO₂ බවට ඔක්සිහරණය වේ. MnO₂ ට සාන්ද්‍ර HCl එක් කළ විට එය Mn²⁺ අයන බවට පරිවර්තනය වේ. Mn²⁺ අයන අවර්ණ ආසන්න ය.</p><div class="eq">MnO₂(s) + 4HCl(aq) → MnCl₂(aq) + 2H₂O(l) + Cl₂(g)</div><p>එබැවින් මැංගනීස්හි විවිධ ඔක්සිකරණ අවස්ථා විවිධ වර්ණ පෙන්වයි.</p>' +
      "<h4>උපකරණ හා රසායන ද්‍රව්‍ය</h4><p>පරීක්ෂා නළ, වීදුරු කූරු; තනුක KMnO₄ ද්‍රාවණය, තනුක H₂SO₄, සාන්ද්‍ර NaOH ද්‍රාවණය / ඝන NaOH, H₂O₂ ද්‍රාවණය, සාන්ද්‍ර HCl.</p>" +
      "<h4>ක්‍රමය</h4><p>පහත වගුව භාවිතයෙන් පරීක්ෂණය සිදු කර ද්‍රාවණයේ වර්ණය සටහන් කරන්න.</p><table><tr><th></th><th>පරීක්ෂාව</th><th>නිරීක්ෂණය</th><th>අනුමිති හා රසායනික ප්‍රතික්‍රියා</th></tr>" +
      "<tr><td>1</td><td>තනුක පොටෑසියම් පර්මැංගනේට් ද්‍රාවණය 2 cm³ පමණ තාපාංක නළයකට ගෙන ද්‍රාවණයේ වර්ණය සටහන් කරන්න.</td><td></td><td></td></tr>" +
      "<tr><td>2</td><td>තනුක පොටෑසියම් පර්මැංගනේට් ද්‍රාවණය 2 cm³ පමණ තාපාංක නළයකට ගෙන, තනුක සල්ෆියුරික් අම්ලයෙන් ස්වල්පයක් ආම්ලික කර, වර්ණ වෙනසක් ඇති වන තෙක් සාන්ද්‍ර පොටෑසියම් හයිඩ්‍රොක්සයිඩ් ද්‍රාවණය එක් කරන්න. වර්ණ වෙනස සටහන් කරන්න.</td><td></td><td></td></tr>" +
      "<tr><td>3</td><td>ද්‍රාවණයට හයිඩ්‍රජන් පෙරොක්සයිඩ් බිංදු දෙකක් පමණ එක් කරන්න. වර්ණ වෙනස නිරීක්ෂණය කරන්න.</td><td></td><td></td></tr>" +
      "<tr><td>4</td><td>ද්‍රාවණයට සාන්ද්‍ර හයිඩ්‍රොක්ලෝරික් අම්ලය එක් කර වර්ණයේ වෙනස්වීම් නිරීක්ෂණය කරන්න.</td><td></td><td></td></tr></table>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>1. පරීක්ෂණයේ එක් එක් පියවර සඳහා තුලිත අර්ධ අයනික සමීකරණ ලියන්න.<br>2. පහත ඔක්සිහාරක සමඟ MnO₄⁻ අයනවල ප්‍රතික්‍රියා සඳහා තුලිත රසායනික සමීකරණ ලියන්න: (a) H₂O₂ (ආම්ලික මාධ්‍යයේ) (b) H₂S (භාස්මික මාධ්‍යයේ) (c) SO₂ (ආම්ලික මාධ්‍යයේ)</p>";
  }
  function guide23() {
    return SRC + "23</div><h3>Ni²⁺, Fe²⁺, Fe³⁺, Cu²⁺ හා Cr³⁺ හඳුනා ගැනීමේ පරීක්ෂා</h3>" +
      "<h4>අරමුණු</h4><p>1. ජලීය මාධ්‍යයේ Ni²⁺, Fe²⁺, Fe³⁺, Cu²⁺ හා Cr³⁺ අයන පවතින බව හඳුනා ගැනීම.<br>2. සංයෝගවල ද්‍රාව්‍යතාවේ වෙනස්කම් භාවිතයෙන් හඳුනා ගැනීමේ පරීක්ෂා පැහැදිලි කිරීම.<br>3. ඇතැම් කැටායන මගින් සංකීර්ණ සෑදීම හඳුනා ගැනීම.<br>4. d ගොනුවේ මූලද්‍රව්‍යවල කැටායනවල වර්ණ හඳුනා ගැනීම.</p>" +
      "<h4>පූර්ව විද්‍යාගාර ප්‍රශ්න</h4><p>1. Ni²⁺, Fe²⁺, Fe³⁺, Cu²⁺ හා Cr³⁺ අයනවල ඉලෙක්ට්‍රෝන වින්‍යාස ලියන්න.<br>2. Ni²⁺, Fe²⁺, Fe³⁺, Cu²⁺ හා Cr³⁺ අයනවල ජලයේ ද්‍රාව්‍ය සංයෝග මොනවා ද?</p>" +
      "<h4>හැඳින්වීම</h4><p>හයිඩ්‍රොක්සයිඩවල ද්‍රාව්‍යතාවේ වෙනස්කම් හා රත් කිරීමට පෙර සහ පසු සෑදෙන වර්ණ මෙම අයන වෙන්කර හඳුනා ගැනීමට තොරතුරු සපයයි. තවද Ni²⁺, Fe²⁺, Fe³⁺, Cu²⁺ හා Cr³⁺ අයන ඇමෝනියා සමඟ වර්ණවත් සංකීර්ණ සාදන අතර එය ද හඳුනා ගැනීමට වැදගත් තොරතුරු සපයයි.</p>" +
      "<h4>උපකරණ හා රසායන ද්‍රව්‍ය</h4><p>පරීක්ෂා නළ, වීදුරු කූරු, බන්සන් දාහකයක්; Ni²⁺, Fe²⁺, Fe³⁺, Cu²⁺ හා Cr³⁺ අයනවල ජලීය ද්‍රාවණ (0.1 mol dm⁻³), තනුක H₂SO₄ (2 mol dm⁻³), NaOH ද්‍රාවණය (4 mol dm⁻³), NH₄OH ද්‍රාවණය (4 mol dm⁻³), K₃Fe(CN)₆, K₄Fe(CN)₆, KSCN/NH₄SCN, H₂O₂ හා ඩයිමෙතිල්ග්ලයොක්සිම් (DMG) ජලීය ද්‍රාවණ.</p>" +
      "<h4>ක්‍රමය</h4><p>• පහත වගුව භාවිතයෙන් පරීක්ෂණය සිදු කර ද්‍රාවණයේ වර්ණය සටහන් කරන්න. පරීක්ෂණය සඳහා එක් එක් ලෝහ අයනයේ ජලීය ද්‍රාවණයෙන් 1 cm³ බැගින් වෙන වෙනම පරීක්ෂා නළවලට ගන්න.</p>" +
      "<table><tr><th>පරීක්ෂාව</th><th>Ni²⁺</th><th>Fe²⁺</th><th>Fe³⁺</th><th>Cu²⁺</th><th>Cr³⁺</th></tr>" +
      ["1 (i) NaOH බිංදුවෙන් බිංදුව එක් කර අවක්ෂේප සටහන් කරන්න<br>(ii) අවක්ෂේපයක් නිරීක්ෂණය වේ නම් තවදුරටත් NaOH එක් කර නිරීක්ෂණ සටහන් කරන්න", "2 (i) NH₄OH ද්‍රාවණය බිංදුවෙන් බිංදුව එක් කර අවක්ෂේප හා ද්‍රාවණයේ වර්ණය සටහන් කරන්න<br>(ii) අවක්ෂේපයක් නිරීක්ෂණය වේ නම් තවදුරටත් NH₄OH එක් කර නිරීක්ෂණ සටහන් කරන්න", "3 K₃Fe(CN)₆ ද්‍රාවණය බිංදු කිහිපයක් එක් කරන්න", "4 K₄Fe(CN)₆ ද්‍රාවණය බිංදු කිහිපයක් එක් කරන්න", "5 KSCN/NH₄SCN ද්‍රාවණය බිංදු කිහිපයක් එක් කරන්න", "6 NaOH 1 cm³ හා H₂O₂ ද්‍රාවණය එක් කරන්න", "7 DMG ද්‍රාවණය එක් කරන්න"].map(r => "<tr><td>" + r + "</td><td></td><td></td><td></td><td></td><td></td></tr>").join("") + "</table>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>1. ඉහත නිරීක්ෂණ පැහැදිලි කිරීමට තුලිත රසායනික ප්‍රතික්‍රියා ලියන්න.<br>2. භාස්මික Cr³⁺ ද්‍රාවණයකට H₂O₂ බිංදු කිහිපයක් එක් කළහොත් ඔබ බලාපොරොත්තු වන නිරීක්ෂණය තුලිත රසායනික ප්‍රතික්‍රියා සහිතව පැහැදිලි කරන්න.<br>3. සංකීර්ණ අයනවල සූත්‍ර ලියා IUPAC නීතිවලට අනුව ඒවා නම් කරන්න.</p>";
  }
})();
