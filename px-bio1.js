/* Lumen Practicals · Biology · Experiments 1 and 5 (NIE A/L Biology Practical Handbook)
    1: Simple tests for starch, non-reducing sugars, reducing sugars, proteins and lipids (Appendix 01 of the handbook).
    5: The starch-amylase reaction and the effect of temperature on its rate.
   Uses PX.bio (px-bio.js), PX.obsLab (px-chem9.js), PX.chemBench, PX.glassware and PX.labKit. */
(function () {
  "use strict";
  const PX = window.PX, on = PX.bio.on, SRC = PX.bio.SRC;

  /* ============================================================
     1 Food tests
     ============================================================ */
  PX.register({ id: "food_b1", guide: guide1, build: ctx => { PX.obsLab(ctx, LAB1); return { dispose() {} }; } });
  const CLEAR = 0xf4f8ff, BEN = 0x2f7fd8, BRICK = 0x7d1f0c, H = { hide: true, level: 0 };
  const sugar = name => ({ name, c: CLEAR, op: .3, level: 2.6 });
  const red = { c: 0x9c2f12, op: .88, ppt: BRICK, size: 1.2, txt: "නිල් → කොළ → කහ → තැඹිලි → ගඩොල් රතු අවක්ෂේපයක්" };
  const LAB1 = {
    key: "food_b1", gap: 6,
    tubes: [sugar("1% ග්ලූකෝස්"), sugar("1% ෆ්රක්ටෝස්"), sugar("1% ලැක්ටෝස්"), sugar("1% සුක්‍රෝස්")],
    tests: [
      { name: "ඔක්සිහාරක සීනි: බෙනඩික්ට් පරීක්ෂාව", chip: "ඔක්සිහාරක සීනි", desc: "සීනි ද්‍රාවණයෙන් 2 cm³ බැගින් ගෙන, බෙනඩික්ට් ද්‍රාවණයෙන් සමාන පරිමාවක් එකතු කර, මිශ්‍රණය නටන තෙක් සෙමින් රත් කරන්න.",
        steps: [
          { btn: "බෙනඩික්ට් ද්‍රාවණය 2 cm³ බැගින් එකතු කරන්න", drops: 6, col: BEN, fx: [0, 1, 2, 3].map(() => ({ c: BEN, op: .6, level: 5, txt: "නිල් පැහැති ද්‍රාවණය" })) },
          { btn: "නටන තෙක් සෙමින් රත් කරන්න", heat: true, fx: [red, red, red, { txt: "නිල් පැහැය වෙනස් නොවේ" }] }
        ], inf: ["ඔක්සිහාරක සීනියකි", "ඔක්සිහාරක සීනියකි", "ඔක්සිහාරක සීනියකි", "ඔක්සිහාරක සීනියක් නොවේ"] },
      { name: "නිර්ඔක්සිහාරක සීනි පරීක්ෂාව", chip: "නිර්ඔක්සිහාරක සීනි", desc: "සුක්‍රෝස් ද්‍රාවණ 2 cm³ කට තනුක HCl 1 cm³ ක් එකතු කර මිනිත්තුවක් පමණ නටවන්න. NaHCO₃ දමා උදාසීන කර pH කඩදාසිවලින් පරීක්ෂා කරන්න. ඉන්පසු බෙනඩික්ට් පරීක්ෂාව සිදු කරන්න.",
        init: [H, H, H, sugar("1% සුක්‍රෝස්")],
        steps: [
          { btn: "තනුක HCl 1 cm³ එකතු කරන්න", only: [3], drops: 4, fx: [null, null, null, { level: 3.8, txt: "පෙනෙන වෙනසක් නැත" }] },
          { btn: "මිනිත්තුවක් පමණ නටවන්න", only: [3], heat: true, fx: [null, null, null, { txt: "අවර්ණ ද්‍රාවණය නටයි" }] },
          { btn: "NaHCO₃ එකතු කර උදාසීන කරන්න", only: [3], ms: 1800, fx: [null, null, null, { bub: 9, txt: "වායු බුබුළු (CO₂) පිට වේ", later: { ms: 900, bub: 0 } }] },
          { btn: "pH කඩදාසියකින් පරීක්ෂා කරන්න", only: [3], ms: 1300, fx: [null, null, null, { paper: 0x57b947, paperFrom: 0xe6c84a, txt: "pH කඩදාසිය කොළ පැහැ වේ (pH 7, උදාසීන)" }] },
          { btn: "බෙනඩික්ට් ද්‍රාවණය එකතු කරන්න", only: [3], drops: 6, col: BEN, fx: [null, null, null, { paperOff: true, c: BEN, op: .6, level: 6.2, txt: "නිල් පැහැති ද්‍රාවණය" }] },
          { btn: "නටන තෙක් රත් කරන්න", only: [3], heat: true, fx: [null, null, null, red] }
        ], inf: "අම්ලය සමඟ නැටවූ විට සුක්‍රෝස් ජල විච්ඡේදනය වී ග්ලූකෝස් හා ෆ්රක්ටෝස් බවට පත් වේ. ඒවා ඔක්සිහාරක සීනි බැවින් දැන් ගඩොල් රතු අවක්ෂේපය ලැබේ. සුක්‍රෝස් නිර්ඔක්සිහාරක සීනියකි." },
      { name: "පිෂ්ට පරීක්ෂාව", chip: "පිෂ්ටය", desc: "1% පිෂ්ට ද්‍රාවණයෙන් 2 cm³ ක් ගෙන I₂/KI ද්‍රාවණ බිංදු කිහිපයක් එකතු කරන්න. සැසඳීමට ජලය අඩංගු නළයක් ද යොදා ගන්න.",
        init: [{ name: "1% පිෂ්ටය", c: 0xf1f3f0, op: .5, level: 2.6 }, { name: "ජලය (පාලකය)", c: CLEAR, op: .3, level: 2.6 }, H, H],
        steps: [{ btn: "I₂/KI ද්‍රාවණ බිංදු කිහිපයක් එකතු කරන්න", drops: 4, col: 0xa8601c, fx: [{ c: 0x14163f, op: .92, txt: "තද නිල් / නිල්-කළු පැහැය" }, { c: 0xe0a84c, op: .5, txt: "ලා කහ-දුඹුරු පැහැය (අයඩීන්වල වර්ණය)" }] }],
        inf: ["පිෂ්ටය ඇත", "පිෂ්ටය නැත"] },
      { name: "ලිපිඩ පරීක්ෂාව: සුඩෑන් III", chip: "ලිපිඩ", desc: "පරීක්ෂා නළයකට ජලය 2 cm³ සහ තෙල් 2 cm³ ගෙන, සුඩෑන් III බිංදු කිහිපයක් එකතු කර හොඳින් මිශ්‍රණය කලතන්න. සැසඳීමට ජලය පමණක් ඇති නළයක් ද යොදා ගන්න.",
        init: [{ name: "ජලය + පොල් තෙල්", c: 0xf3efcf, op: .42, level: 5 }, { name: "ජලය (පාලකය)", c: CLEAR, op: .3, level: 5 }, H, H],
        steps: [
          { btn: "සුඩෑන් III බිංදු කිහිපයක් එකතු කරන්න", drops: 4, col: 0xd02a1e, fx: [{ c: 0xe88a6c, op: .5, txt: "රතු වර්ණකය තෙල්වලට එකතු වේ" }, { c: 0xf0c9c0, op: .35, txt: "වර්ණකය ජලයේ දිය නොවේ" }] },
          { btn: "හොඳින් කලතා ටික වේලාවක් තබන්න", shake: true, ms: 900, fx: [{ c: 0xe88a6c, op: .7, txt: "", later: { ms: 2200, c: CLEAR, op: .3, layer: 0xd3261b, layerOp: .85, layerTop: true, txt: "රතු පැහැති තෙල් ස්තරය ජලය මත වෙන් වේ" } }, { txt: "රතු පැහැති ස්තරයක් සෑදෙන්නේ නැත" }] }
        ], inf: ["ලිපිඩ ඇත: සුඩෑන් III ලිපිඩවල දිය වී ඒවා රතු පැහැ ගන්වයි", "ලිපිඩ නැත"] },
      { name: "ප්‍රෝටීන: බයියුරට් පරීක්ෂාව", chip: "ප්‍රෝටීන", desc: "ප්‍රෝටීන ද්‍රාවණයෙන් 2 cm³ ක් ගෙන 5% KOH ද්‍රාවණයෙන් සමාන පරිමාවක් මිශ්‍ර කරන්න. ඉන්පසු 1% CuSO₄ ද්‍රාවණයෙන් බිංදු දෙකක් මිශ්‍ර කරන්න.",
        init: [{ name: "බිත්තර සුදු මදය", c: 0xf3f1e2, op: .5, level: 2.6 }, { name: "ජලය (පාලකය)", c: CLEAR, op: .3, level: 2.6 }, H, H],
        steps: [
          { btn: "5% KOH 2 cm³ එකතු කරන්න", drops: 6, fx: [{ c: 0xf4f3ea, op: .4, level: 5, txt: "පැහැදිලි ද්‍රාවණයක්" }, { level: 5, txt: "වෙනසක් නැත" }] },
          { btn: "1% CuSO₄ බිංදු දෙකක් එකතු කරන්න", drops: 2, col: 0x3f8fe0, shake: true, fx: [{ c: 0x8a5cc0, op: .7, txt: "දම් පැහැය" }, { c: 0xbcdcf6, op: .45, txt: "ලා නිල් පැහැය" }] }
        ], inf: ["ප්‍රෝටීන ඇත: පෙප්ටයිඩ බන්ධන හා Cu²⁺ අතර සංකීර්ණය දම් පැහැති ය", "ප්‍රෝටීන නැත"] }
    ],
    note: "පූර්වෝපාය: නළයේ කට තමා දෙසට හෝ වෙනත් අයකු දෙසට යොමු නොකර රත් කරන්න. KOH හා HCl සමට විඛාදක ය."
  };
  function guide1() {
    return SRC + "1</div><h3>සරල විද්‍යාගාර පරීක්ෂණ යොදා ගනිමින් පිෂ්ටය, නිර්ඔක්සිහාරක සීනි, ඔක්සිහාරක සීනි, ප්‍රෝටීන හා ලිපිඩ හඳුනා ගැනීම</h3>" +
      "<h4>අරමුණු</h4><p>• දෙන ලද ආහාර ද්‍රව්‍යවල ඇති ජෛව අණු හඳුනා ගැනීම සඳහා පරීක්ෂණ සිදු කිරීම<br>• නිවැරදි හා ආරක්ෂාකාරී විද්‍යාගාර ක්‍රියා පිළිවෙත් අනුගමනය කිරීම<br>• නිරීක්ෂණ වාර්තා කර ඒවා විශ්ලේෂණාත්මකව ඉදිරිපත් කිරීම</p>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>1% ලැක්ටෝස්, ෆ්රක්ටෝස්, ග්ලූකෝස්, සුක්‍රෝස් හා පිෂ්ට ද්‍රාවණ; පොල් තෙල් හෝ තල තෙල්; බිත්තර සුදු මදය; I₂/KI ද්‍රාවණය; තනුක HCl; NaHCO₃; බෙනඩික්ට් ද්‍රාවණය; සුඩෑන් III; 5% KOH; 1% CuSO₄; pH කඩදාසි; පරීක්ෂා නළ හා රාක්කය; බන්සන් දාහකය; 1 cm³ සිරින්ජය.</p>" +
      "<h4>ක්‍රමය</h4><p><b>ඔක්සිහාරක සීනි:</b> ද්‍රාවණය 2 cm³ + බෙනඩික්ට් 2 cm³; නටන තෙක් සෙමින් රත් කරන්න.<br><b>නිර්ඔක්සිහාරක සීනි:</b> සුක්‍රෝස් 2 cm³ + තනුක HCl 1 cm³; මිනිත්තුවක් නටවන්න; NaHCO₃ මගින් උදාසීන කරන්න; pH කඩදාසියෙන් පරීක්ෂා කරන්න; බෙනඩික්ට් පරීක්ෂාව කරන්න.<br><b>පිෂ්ටය:</b> 1% පිෂ්ටය 2 cm³ + I₂/KI බිංදු කිහිපයක්.<br><b>ලිපිඩ:</b> ජලය 2 cm³ + තෙල් 2 cm³ + සුඩෑන් III බිංදු කිහිපයක්; හොඳින් කලතන්න.<br><b>ප්‍රෝටීන:</b> ද්‍රාවණය 2 cm³ + 5% KOH 2 cm³ + 1% CuSO₄ බිංදු දෙකක්.</p>" +
      "<h4>පැහැදිලි කිරීම</h4><p>ඔක්සිහාරක සීනි, බෙනඩික්ට් ද්‍රාවණයේ Cu²⁺ (නිල්) අයන, අද්‍රාව්‍ය Cu₂O (ගඩොල් රතු) බවට ඔක්සිහරණය කරයි. සුක්‍රෝස්වලට එය කළ නොහැකි ය; ජල විච්ඡේදනයෙන් පසු ලැබෙන ග්ලූකෝස් හා ෆ්රක්ටෝස්වලට හැකි ය.</p>" +
      '<h4>අයඩීන් ද්‍රාවණය</h4><p>අයඩීන් ස්ඵටික 1.0 g ක් හා පොටෑසියම් අයඩයිඩ් 2 g ක් ආසුත ජලය 300 cm³ හි දිය කරන්න.</p>';
  }

  /* ============================================================
     5 Starch and amylase: the effect of temperature
     ============================================================ */
  PX.register({ id: "amylase_b5", guide: guide5, build: build5 });
  const TEMPS = [{ t: 5, name: "5 °C", how: "අයිස් කැට" }, { t: 28, name: "කාමර උෂ්ණත්වය (28 °C)", how: "කාමර ජලය" }, { t: 40, name: "40 °C", how: "උණු ජලය" }, { t: 60, name: "60 °C", how: "උණු ජලය" }];
  const BASE = [35, 11, 5.4, 17];                                       // minutes until no starch is left; 60 °C is slow because the enzyme is losing its shape
  /** Colour of iodine with a sample in which the part k (0 to 1) of the starch has been digested. */
  const STAGE = [[0, 0x12143c], [.45, 0x2a2350], [.68, 0x5a2f5c], [.85, 0x7a3326], [.97, 0x9a5716], [1, 0xb06f14]];
  function spotCol(T, k) { for (let i = 1; i < STAGE.length; i++) if (k <= STAGE[i][0]) { const a = STAGE[i - 1], b = STAGE[i]; return new T.Color(a[1]).lerp(new T.Color(b[1]), (k - a[0]) / (b[0] - a[0])); } return new T.Color(STAGE[STAGE.length - 1][1]); }

  function build5(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui, G = PX.glassware(B), L = PX.labKit(B);
    let d = PX.store.get("px-amylase_b5", null); if (!d) { d = { full: BASE.map(b => +(b * (1 + (Math.random() - .5) * .08)).toFixed(2)), rows: {} }; PX.store.set("px-amylase_b5", d); }
    const save = () => PX.store.set("px-amylase_b5", d);
    const S = { k: 1, phase: "set", min: 0, n: 0, busy: false, dead: false };       // phase: set → warm → run
    const wide = st.camera.aspect < .9 ? 1.4 : 1, VIEW = { all: { theta: .12, phi: 1.02, dist: 52 * wide, target: new T.Vector3(4, 4, 2) }, tile: { theta: .02, phi: .5, dist: 30 * wide, target: new T.Vector3(15, 0, 4) }, bath: { theta: .1, phi: 1.2, dist: 32 * wide, target: new T.Vector3(-9, 6, 0) } };
    PX.bio.camSet(st, VIEW.all); const look = (k, ms) => { ctx.setViewBtn(k); return st.fly(VIEW[k], ms); };
    ctx.views([["all", "සියල්ල"], ["bath", "ජල තාපකය"], ["tile", "පෝසිලේන් ගඩොල"]], "all", k => st.fly(VIEW[k]));

    // the water bath with both tubes standing in it
    const bath = B.beaker(-9, 0, 6, 12, "ජල තාපකය"); bath.set(720);
    const amy = G.tube(-11.6, 0, "ඇමයිලේස් 5 ml", 13), sta = G.tube(-6.6, 0, "පිෂ්ටය 10 ml", 13, 3); [amy, sta].forEach(t => { t.g.position.y = .5; });
    const th = L.thermometer(17, 100); th.g.position.set(-9, .4, -3);
    const ice = []; for (let i = 0; i < 7; i++) { const m = new T.Mesh(new T.BoxGeometry(1.7, 1.5, 1.6), B.kit.liquid(0xe6f5ff, .55)); m.position.set(-9 + Math.cos(i * 2.4) * (2.2 + i % 2 * 1.6), 6.3 + (i % 3) * .3, Math.sin(i * 2.4) * (2.4 + i % 2 * 1.4)); m.rotation.set(i, i * 1.7, i * .6); B.scene.add(m); ice.push(m); }
    // the white tile with its rows of iodine drops
    const tile = new T.Mesh(new T.BoxGeometry(16, 1, 12), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .18 })); tile.position.set(15, .5, 4); B.scene.add(tile);
    const spots = []; for (let i = 0; i < 24; i++) { const m = new T.Mesh(new T.SphereGeometry(.82, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshPhysicalMaterial({ color: 0xb06f14, roughness: .08, clearcoat: 1 })); m.scale.y = .3; m.position.set(8.9 + (i % 6) * 2.44, 1, -.2 + Math.floor(i / 6) * 2.8); m.visible = false; B.scene.add(m); spots.push(m); }
    st.label("සුදු පෝසිලේන් ගඩොල", new T.Vector3(15, 2.6, -3), "tag");
    const watch = st.label("0 min", new T.Vector3(4, 15, -3), "tag"), drp = G.dropper(0xf1f3f0);
    const tween = (ms, f) => S.dead ? Promise.resolve() : st.tween(ms, f);
    function reset() {
      amy.g.visible = true; amy.label.visible(true); amy.g.rotation.z = 0; amy.g.position.set(-11.6, .5, 0); amy.set(3.6, 0xf3f0e0, .4); sta.set(7, 0xf1f3f0, .55); sta.label.text("පිෂ්ටය 10 ml");
      spots.forEach(m => { m.visible = false; }); S.phase = "set"; S.min = 0; S.n = 0; watch.text("0 min"); th.set(28); ice.forEach(m => { m.visible = false; }); bath.color(0xeaf6ff, .38); st.invalidate();
    }
    async function warm() {
      S.busy = true; render(); look("bath"); const t = TEMPS[S.k].t; ice.forEach(m => { m.visible = t === 5; });
      await tween(2200, k => th.set(28 + (t - 28) * k)); if (S.dead) return; S.busy = false; S.phase = "warm"; render();
    }
    async function mix() {
      S.busy = true; render(); const from = new T.Vector3(-11.6, .5, 0), up = new T.Vector3(-17.6, 12.6, 0);
      await tween(700, k => { amy.g.position.lerpVectors(from, up, k); });
      await tween(500, k => { amy.g.position.set(-17.6 + 1.2 * k, 12.6 + 3.4 * k, 0); amy.g.rotation.z = -1.35 * k; });
      await tween(900, k => { amy.set(3.6 * (1 - k)); sta.set(7 + 3.3 * k); }); await tween(400, k => { amy.g.rotation.z = -1.35 * (1 - k); amy.g.position.set(-16.4 - 1.2 * k, 16, 0); });
      if (S.dead) return; amy.g.visible = false; amy.label.visible(false); sta.label.text("පිෂ්ටය + ඇමයිලේස්"); S.phase = "run"; await take();
    }
    async function take() {                                               // one drop of the mixture on to a drop of iodine
      S.busy = true; render(); look("tile", 700); const m = spots[S.n], p = m.position, a = new T.Vector3(p.x + 5, 12, p.z), b = new T.Vector3(p.x, 2.4, p.z);
      m.material.color.set(0xb06f14); m.visible = true; drp.visible = true; await tween(420, k => drp.position.lerpVectors(a, b, k));
      const c = spotCol(T, Math.min(1, S.min / d.full[S.k])), c0 = new T.Color(0xb06f14); await tween(420, k => { m.material.color.copy(c0).lerp(c, k); m.scale.y = .3 + .06 * k; }); await tween(260, k => drp.position.lerpVectors(b, a, k));
      if (S.dead) return; drp.visible = false; S.n++; S.busy = false; render();
    }
    const clear = () => S.min >= d.full[S.k];
    function render() {
      if (S.dead) return; const t = TEMPS[S.k], row = d.rows[S.k], all = Object.keys(d.rows).length === 4; let h;
      const chips = '<div class="px-chips">' + TEMPS.map((x, i) => '<button type="button" class="px-chip" data-tp="' + i + '" aria-pressed="' + (i === S.k) + '"' + (S.busy ? " disabled" : "") + ">" + x.name + (d.rows[i] ? '<span class="ok">✓</span>' : "") + "</button>").join("") + "</div>";
      const b = (id, txt, pri, off) => '<button type="button" class="px-btn wide' + (pri ? " pri" : "") + '" id="' + id + '"' + (off || S.busy ? " disabled" : "") + ">" + txt + "</button>";
      if (S.phase === "set") h = ui.step(1, 3, "උෂ්ණත්වය තෝරා ගන්න", "වෙන් වෙන් පරීක්ෂා නළවලට 1% ඇමයිලේස් 5 ml හා 1% පිෂ්ට ද්‍රාවණය 10 ml මැන ගෙන ඇත. මිශ්‍ර කිරීමට පෙර ද්‍රාවණ දෙක ම එක ම උෂ්ණත්වයකට පත් වීමට ඉඩ හරින්න.", chips + '<div class="px-row">' + b("pxWarm", t.how + " යොදා " + t.t + " °C ට ගෙන එන්න", true) + "</div>");
      else if (S.phase === "warm") h = ui.step(2, 3, "මිශ්‍ර කර විරාම ඝටිකාව ක්‍රියාත්මක කරන්න", "ද්‍රාවණ දෙක ම දැන් " + t.t + " °C හි ඇත. පිෂ්ටයට ඇමයිලේස් එකතු කර, විරාම ඝටිකාව ක්‍රියාත්මක කරන්න.", '<div class="px-row">' + b("pxMix", "මිශ්‍ර කරන්න", true) + "</div>");
      else h = ui.step(3, 3, "සෑම මිනිත්තු 2 කට ම වරක් පරීක්ෂා කරන්න", "මිශ්‍රණයෙන් බිංදුවක්, අයඩීන් බිංදුවක් සමඟ සුදු පෝසිලේන් ගඩොල මත තබන්න. තද නිල් පැහැය තවදුරටත් නොපෙනී, අයඩීන්වල කහ-දුඹුරු පැහැය පමණක් ලැබුණු විට කාලය සටහන් කරන්න.",
        '<div class="px-readout"><div><small>උෂ්ණත්වය</small><b>' + t.t + " °C</b></div><div><small>කාලය</small><b>" + S.min + " min</b></div></div>" +
        (row && row.t === S.min && clear() ? '<p class="px-tip">✓ ' + t.t + " °C හි දී පිෂ්ටය සම්පූර්ණයෙන් ජල විච්ඡේදනය වීමට ගත වූ කාලය: <b>" + row.t + ' min</b></p><div class="px-row">' + b("pxAgain", all ? "නැවත කරන්න" : "ඊළඟ උෂ්ණත්වය", true) + "</div>" : '<div class="px-row">' + b("pxTwo", "තවත් මිනිත්තු 2 කින් බිංදුවක්", !clear()) + b("pxStop", "නිල් පැහැය නැත: කාලය සටහන් කරන්න", clear()) + "</div>"));
      const rs = TEMPS.map((x, i) => d.rows[i] ? "<tr><td>" + x.t + "</td><td>" + d.rows[i].t + "</td><td>" + (1 / d.rows[i].t).toFixed(3) + "</td></tr>" : "").join("");
      h += '<div class="px-tbl"><h4>ප්‍රතිඵල' + (rs ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" + (rs ? '<div class="px-tw"><table><thead><tr><th>උෂ්ණත්වය / °C</th><th>කාලය t / min</th><th>1/t / min⁻¹</th></tr></thead><tbody>' + rs + "</tbody></table></div>" : '<div class="px-empty">තවම ප්‍රතිඵල නැත.</div>') + "</div>";
      if (Object.keys(d.rows).length > 1) h += '<div class="px-tbl"><h4>1/t ඉදිරියෙන් උෂ්ණත්වය</h4><canvas id="pxPlot" class="px-plot" width="640" height="440" style="width:100%"></canvas>' + (all ? '<p class="px-tip" style="margin:10px">ශීඝ්‍රතාව 40 °C දක්වා වැඩි වේ: අණුවල චාලක ශක්තිය වැඩි වී එන්සයිම-උපස්තර සංකීර්ණ වැඩියෙන් සෑදේ. 60 °C හි දී එන්සයිමය දුස්වාභාවික වීම නිසා ශීඝ්‍රතාව අඩු වේ. 5 °C හි දී එන්සයිමය දුස්වාභාවික නොවේ; එහි ක්‍රියාව මන්දගාමී වේ.</p>' : "") + "</div>";
      ctx.pane.innerHTML = h; wire();
    }
    function wire() {
      const p = ctx.pane; p.querySelectorAll("[data-tp]").forEach(b => b.onclick = () => { S.k = +b.dataset.tp; reset(); render(); });
      on(p, "#pxWarm", warm); on(p, "#pxMix", mix);
      on(p, "#pxTwo", () => { if (S.n >= spots.length) return; S.min += 2; watch.text(S.min + " min"); take(); });
      on(p, "#pxStop", () => {
        if (!clear()) return ctx.hint("අවසන් බිංදුවේ තවමත් පිෂ්ටය ඇත. තවදුරටත් පරීක්ෂා කරන්න.", 3000);
        d.rows[S.k] = { t: S.min }; save(); ctx.results.add({ t: TEMPS[S.k].t, min: S.min, ts: Date.now() }); render();
      });
      on(p, "#pxAgain", () => { const n = TEMPS.findIndex((x, i) => !d.rows[i]); if (n >= 0) S.k = n; reset(); look("all"); ctx.scrollPane(); render(); });
      on(p, "#pxClear", async () => { if (await LumenPick.ask("ප්‍රතිඵල මකන්නද?")) { d.rows = {}; save(); ctx.results.clear(); reset(); render(); } });
      const c = p.querySelector("#pxPlot"); if (c) { const pts = TEMPS.map((x, i) => d.rows[i] ? [x.t, 1 / d.rows[i].t] : null).filter(Boolean); ui.plot(c, { series: [{ pts, color: "#7c5cff", curve: pts.length > 2 ? pts : null }], xLabel: "උෂ්ණත්වය / °C", yLabel: "1/t / min⁻¹", xRange: [0, 70], yRange: [0, .2], dx: 10, dy: .05 }); }
    }
    reset(); render(); ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3000);
    return { dispose() { S.dead = true; }, S };
  }
  function guide5() {
    return SRC + "5</div><h3>එන්සයිම ක්‍රියාකාරීත්වය ආදර්ශනය සහ එන්සයිම ප්‍රතික්‍රියාවේ ශීඝ්‍රතාව කෙරෙහි උෂ්ණත්වයේ බලපෑම නිර්ණය කිරීම සඳහා විද්‍යාගාර පරීක්ෂණ (පිෂ්ටය - ඇමයිලේස්)</h3>" +
      "<h4>අරමුණු</h4><p>• පිෂ්ට-ඇමයිලේස් ප්‍රතික්‍රියාව සඳහා ඇටවුම සකස් කිරීම<br>• ප්‍රතික්‍රියාව සඳහා ගත වූ කාලය වාර්තා කිරීම<br>• විවිධ උෂ්ණත්ව යටතේ පරීක්ෂණ හසුරුවා, ප්‍රතිඵල වගුගත කිරීම</p>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>1% [w/v] ඇමයිලේස් ද්‍රාවණය, 1% [w/v] පිෂ්ට ද්‍රාවණය, අයඩීන් ද්‍රාවණය (I₂/KI), විරාම ඝටිකාවක්, සුදු පෝසිලේන් ගඩොළක්, උෂ්ණත්වමානයක්, පිපෙට්ටු, ජලතාපකයක්, කැකෑරුම් නළ හා පරීක්ෂා නළ.</p>" +
      "<h4>ක්‍රමය</h4><p>1. වෙන් වෙන් පරීක්ෂා නළවලට ඇමයිලේස් 5 ml හා පිෂ්ට ද්‍රාවණය 10 ml මැන ගන්න.<br>2. ද්‍රාවණ එක ම උෂ්ණත්වයකට පත් වීමට ඉඩ හරින්න.<br>3. පිෂ්ටයට ඇමයිලේස් මිශ්‍ර කර විරාම ඝටිකාව ක්‍රියාත්මක කරන්න.<br>4. සෑම මිනිත්තු දෙකකට ම වරක් මිශ්‍රණයෙන් බිංදුවක් අයඩීන් බිංදුවක් සමඟ පරීක්ෂා කරන්න.<br>5. තද නිල් පැහැය නොපෙනී යන තුරු කර ගෙන යන්න; ගත වූ කාලය සටහන් කරන්න.<br>6. 5 °C, කාමර උෂ්ණත්වය, 40 °C හා 60 °C යටතේ වෙන වෙන ම සිදු කරන්න.<br>7. උෂ්ණත්වය ඉදිරියෙන් 1/t ප්‍රස්තාරගත කරන්න.</p>" +
      "<h4>සටහන</h4><p>ප්‍රතික්‍රියාවේ ශීඝ්‍රතාව 1/t ට සමානුපාතික ලෙස සලකනු ලැබේ. පරීක්ෂා කරන්නේ මිනිත්තු 2 කට වරක් බැවින් සටහන් කරන කාලය සැබෑ කාලයට වඩා මිනිත්තු 2 ක් දක්වා වැඩි විය හැකි ය.</p>";
  }
})();
