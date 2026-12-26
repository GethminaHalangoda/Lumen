/* Lumen Practicals · Biology · Experiments 20, 21 and 22 (NIE A/L Biology Practical Handbook)
   20: Solute potential of Rhoeo (Tradescantia) epidermal cells from the 50 % plasmolysis point.
   21: Water potential of Alocasia petiole strips (curvature) and potato tuber cylinders (length).
   22: Rate of transpiration with Ganong's potometer.
   Uses PX.bio (px-bio.js), PX.chemBench and PX.labKit. */
(function () {
  "use strict";
  const PX = window.PX, on = PX.bio.on, SRC = PX.bio.SRC, rnd = (a, b) => a + Math.random() * (b - a);
  const CONC = [.15, .20, .25, .30, .35, .40], M2 = c => c.toFixed(2) + " M";
  // solute potential of sucrose solutions at 20 °C, from the handbook
  const PSI = [[.05, -130], [.10, -260], [.15, -410], [.20, -540], [.25, -680], [.30, -820], [.35, -970], [.40, -1120], [.45, -1280], [.50, -1450]];
  const psi = c => { for (let i = 1; i < PSI.length; i++) if (c <= PSI[i][0]) { const a = PSI[i - 1], b = PSI[i]; return a[1] + (b[1] - a[1]) * (c - a[0]) / (b[0] - a[0]); } return NaN; };
  const psiTable = '<div class="px-tbl"><h4>සුක්‍රෝස් ද්‍රාවණවල ද්‍රාව්‍ය විභවය (20 °C)</h4><div class="px-tw"><table><thead><tr><th>සාන්ද්‍රණය / M</th><th>ද්‍රාව්‍ය විභවය / kPa</th></tr></thead><tbody>' + PSI.slice(1, 9).map(p => "<tr><td>" + p[0].toFixed(2) + "</td><td>" + String(p[1]).replace("-", "−") + "</td></tr>").join("") + "</tbody></table></div></div>";
  const btn = (id, txt, pri, off) => '<button type="button" class="px-btn wide' + (pri ? " pri" : "") + '" id="' + id + '"' + (off ? " disabled" : "") + ">" + txt + "</button>";
  const ask = (id, label, step, v) => '<label class="px-in-row"><span>' + label + '</span><input class="px-in" id="' + id + '" type="number" inputmode="decimal" step="' + (step || "any") + '" placeholder="?"' + (v != null ? ' value="' + v + '"' : "") + "></label>";
  const num = (p, id) => { const e = p.querySelector(id); return e && e.value.trim() !== "" ? +e.value : NaN; };
  /** x at which the line through the points crosses the height y. */
  const cross = (pts, y) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) return a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]); } return NaN; };
  const chips = (at, done, busy) => '<div class="px-chips">' + CONC.map((c, i) => '<button type="button" class="px-chip" data-c="' + i + '" aria-pressed="' + (i === at) + '"' + (busy ? " disabled" : "") + ">" + M2(c) + (done(i) ? '<span class="ok">✓</span>' : "") + "</button>").join("") + "</div>";
  /** The step both 20 and 21 begin with: how much 1 M stock and water make 20 ml of each solution. */
  function mixStep(n, total, d, extra) {
    return PX.ui.step(n, total, "සුක්‍රෝස් ද්‍රාවණ පිළියෙල කිරීම", "1 M සුක්‍රෝස් ද්‍රාවණය හා ආසුත ජලය යොදා, එක් එක් සාන්ද්‍රණයෙන් 20 ml බැගින් පිළියෙල කරන්න. එක් එක් ද්‍රාවණයට අවශ්‍ය 1 M ද්‍රාවණ පරිමාව ගණනය කරන්න (C₁V₁ = C₂V₂).",
      CONC.map((c, i) => ask("pxM" + i, M2(c) + ": 1 M ද්‍රාවණය / ml", ".5", d.mix ? c * 20 : null)).join("") + '<div class="px-row">' + btn("pxMixed", d.mix ? "ඉදිරියට" : "පරීක්ෂා කර පිළියෙල කරන්න", true) + "</div>" + (extra || ""));
  }
  const mixCheck = (ctx, p) => { for (let i = 0; i < 6; i++) { const v = num(p, "#pxM" + i); if (isNaN(v)) { ctx.hint("පරිමා හය ම ලියන්න.", 2600); return false; } if (Math.abs(v - CONC[i] * 20) > .05) { ctx.hint(M2(CONC[i]) + " නැවත බලන්න: V₁ = C₂ × 20 ÷ 1", 3200); return false; } } return true; };
  /** Six covered petri dishes in two rows; tap() tells which one was touched. */
  function dishes(B, x0, z0) {
    const T = B.T, st = B.st, all = CONC.map((c, i) => {
      const g = new T.Group(); g.position.set(x0 + (i % 3) * 11.4, 0, z0 + Math.floor(i / 3) * 12); B.scene.add(g);
      const cup = new T.Mesh(new T.LatheGeometry([[0, .08], [2.3, .08], [4.6, .08], [4.7, .2], [4.7, 1.5], [4.76, 1.5]].map(p => new T.Vector2(p[0], p[1])), 48), B.glassMat(.3)); cup.renderOrder = 7; g.add(cup);
      const liq = new T.Mesh(new T.CylinderGeometry(4.55, 4.55, .7, 48), B.liquidMat(0xd8ecfa, .4)); liq.position.y = .5; liq.renderOrder = 3; liq.visible = false; g.add(liq);
      const lid = new T.Mesh(new T.LatheGeometry([[0, 1.75], [4.9, 1.75], [5, 1.65], [5, .7]].map(p => new T.Vector2(p[0], p[1])), 48), B.glassMat(.3)); lid.renderOrder = 8; g.add(lid);
      const sh = B.kit.shadow(11, 11, .22); sh.position.y = .02; g.add(sh); st.label(M2(c), new T.Vector3(g.position.x, 3.2, g.position.z + 3), "tag");
      const items = new T.Group(); items.position.y = .55; g.add(items);
      return { g, liq, lid, items, async lift(v, ms) { const y0 = lid.position.y, x = lid.position.x; await st.tween(ms || 500, k => { lid.position.y = y0 + ((v ? 5 : 0) - y0) * k; lid.position.x = x + ((v ? 3 : 0) - x) * k; }); } };
    });
    return all;
  }

  /* ============================================================
     20 Solute potential of Rhoeo epidermal cells
     ============================================================ */
  PX.register({ id: "rhoeo_b20", guide: guide20, build: build20 });
  const S20 = 76, W20 = S20 * Math.sqrt(3), H20 = S20 * 1.5, FC = 8, FR = 5, N20 = FC * FR;       // cells of the counting frame: 8 across, 5 down
  const part20 = (c, c50) => 1 / (1 + Math.exp(-(c - c50) / .0275));
  /** Which cells are plasmolysed in solution i: a fixed set for the counting frame, chance elsewhere. */
  function cells20(i, c50) {
    const p = part20(CONC[i], c50), n = Math.round(p * N20), R = PX.bio.rng(500 + i * 31), ix = [...Array(N20).keys()]; for (let k = N20 - 1; k > 0; k--) { const j = Math.floor(R() * (k + 1)); [ix[k], ix[j]] = [ix[j], ix[k]]; } const set = new Set(ix.slice(0, n));
    return { n, set, is: (c, r) => c >= 0 && c < FC && r >= 0 && r < FR ? set.has(r * FC + c) : PX.bio.rng(Math.abs(r * 173 + c * 911 + i * 77) + 5)() < p };
  }
  const at20 = (c, r) => [(c - (FC - .5) / 2) * W20 + ((r % 2 + 2) % 2) * W20 / 2, (r - (FR - 1) / 2) * H20];
  function hexa(g, x, y, s) { g.beginPath(); for (let k = 0; k < 6; k++) g.lineTo(x + s * Math.sin(k * Math.PI / 3), y + s * Math.cos(k * Math.PI / 3)); g.closePath(); }
  function cell20(g, x, y, gone, strong, seed, fine) {
    const q = PX.bio.rng(seed); hexa(g, x, y, S20); g.fillStyle = gone ? "#f3ecee" : ["#a14f9e", "#ab5ba6", "#96468f"][Math.floor(q() * 3)]; g.fill();
    if (gone) { const s = S20 * (.8 - .2 * strong), a = q() * 7, m = S20 * (.1 + .08 * strong), X = x + Math.cos(a) * m, Y = y + Math.sin(a) * m, pt = k => { const r = s * (.86 + .16 * Math.sin(k * 2.4 + a)); return [X + r * Math.cos(k / 8 * 6.283), Y + r * Math.sin(k / 8 * 6.283)]; }, md = (u, v) => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]; g.beginPath(); g.moveTo(...md(pt(7), pt(0))); for (let k = 0; k < 8; k++) g.quadraticCurveTo(...pt(k), ...md(pt(k), pt((k + 1) % 8))); g.closePath(); g.fillStyle = "#7f2f86"; g.fill(); if (fine) { g.strokeStyle = "#5c1e64"; g.lineWidth = 2; g.stroke(); } }
    hexa(g, x, y, S20); g.strokeStyle = gone ? "#b49aa6" : "#ecd9ea"; g.lineWidth = 5; g.stroke();
  }
  function build20(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui, scope = PX.bio.Scope(B, -17, 0), eye = PX.bio.Eye(ctx, scope), D = dishes(B, 3, -5);
    let d = PX.store.get("px-rhoeo_b20", null); if (!d) { d = { c50: +rnd(.242, .268).toFixed(3), mix: false, rows: {}, c: null, psi: null }; PX.store.set("px-rhoeo_b20", d); } const save = () => PX.store.set("px-rhoeo_b20", d);
    const S = { step: d.mix ? 2 : 1, i: 0, soaked: false, seen: false, marks: new Set(), busy: false, dead: false, keep: null }, wide = st.camera.aspect < .9 ? 1.45 : 1;
    const V3 = (x, y, z) => new T.Vector3(x, y, z), VIEW = { all: { theta: .12, phi: 1, dist: 68 * wide, target: V3(1, 7, 0) }, dish: { theta: .05, phi: .7, dist: 40 * wide, target: V3(14, 0, 1) }, scope: { theta: .5, phi: 1.08, dist: 32 * wide, target: V3(-17, 13, 0) } };
    PX.bio.camSet(st, VIEW.all); const look = (k, ms) => { ctx.setViewBtn(k); return st.fly(VIEW[k], ms); }; ctx.views([["all", "සියල්ල"], ["dish", "පෙට්‍රි දීසි"], ["scope", "අණ්වීක්ෂය"]], "all", k => st.fly(VIEW[k]));
    const peelM = new T.MeshStandardMaterial({ color: 0x96468f, roughness: .6, side: T.DoubleSide }); D.forEach((k, i) => { for (let j = 0; j < 3; j++) { const m = new T.Mesh(new T.BoxGeometry(1.5, .05, 1.1), peelM); m.position.set(Math.cos(j * 2.1 + i) * 1.9, 0, Math.sin(j * 2.1 + i) * 1.9); m.rotation.y = j + i; k.items.add(m); } k.items.visible = false; k.liq.visible = d.mix; });
    const spec = i => { const C = cells20(i, d.c50), k = i / 5; return { focus: 55, color: 0xa14f9e, at: [500, -300], w: 2500, h: 2000, draw(g, o) {
      const b = o.box, r0 = Math.floor(b[1] / H20) - 1, r1 = Math.ceil(b[3] / H20) + 4, c0 = Math.floor(b[0] / W20) + 2, c1 = Math.ceil(b[2] / W20) + 6; for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const [x, y] = at20(c, r); if (x > b[0] - 90 && x < b[2] + 90 && y > b[1] - 90 && y < b[3] + 90) cell20(g, x, y, C.is(c, r), k, Math.abs(r * 173 + c * 911) + 5, o.i > 0); }
      if (o.i === 1) { g.strokeStyle = "#111"; g.lineWidth = 7; g.strokeRect(-W20 * FC / 2 - W20 * .3, -H20 * FR / 2 - 24, W20 * (FC + .6), H20 * FR + 48); } } }; };
    async function mixAll() { S.busy = true; look("dish"); D.forEach(k => { k.liq.visible = true; }); await st.tween(1200, k => D.forEach(q => { q.liq.scale.y = Math.max(.02, k); q.liq.position.y = .15 + .35 * k; })); if (S.dead) return; S.busy = false; d.mix = true; save(); S.step = 2; ctx.scrollPane(); render(); }
    async function soak() {
      S.busy = true; render(); look("dish"); await Promise.all(D.map(k => k.lift(true, 600))); D.forEach(k => { k.items.visible = true; }); await st.tween(800, k => D.forEach(q => { q.items.position.y = .55 + 5 * (1 - k); })); await Promise.all(D.map(k => k.lift(false, 600)));
      const lb = st.label("0 min", V3(14, 8, -10), "tag"); await st.tween(2600, k => lb.text(Math.round(20 * k) + " min"), k => k); lb.visible(false); if (S.dead) return; S.busy = false; S.soaked = true; S.step = 3; open(S.i);
    }
    function open(i) {
      S.i = i; S.marks = new Set(); S.count = false; scope.slide.visible = true; const k = eye.V.spec ? Object.assign({}, eye.V) : null; eye.set(spec(i)); if (k && S.seen) { Object.assign(eye.V, { i: 1, z: k.z, fine: k.i === 1 ? k.fine : .9, light: k.i === 1 ? k.light : .5, x: 60, y: -40 }); scope.turn(1); scope.focus(eye.V.z + eye.V.fine); scope.light(eye.V.light); } look("scope"); ctx.scrollPane(); render();
    }
    const pct = i => d.rows[i] / N20 * 100, full = () => Object.keys(d.rows).length === 6;
    function render() {
      if (S.dead) return; let h; const tot = 4;
      if (S.step === 1) h = mixStep(1, tot, d);
      else if (S.step === 2) h = ui.step(2, tot, "අපිචර්මීය සිවි ද්‍රාවණවල ගිල්වීම", "Tradescantia පත්‍රවල යටි අපිචර්මීය සිවි (දම් පැහැති) කුඩා කොටස් 2-3 බැගින් එක් එක් පෙට්‍රි දීසියට දමන්න. පියනෙන් වසා, ආස්‍රැතික සමතුලිතතාවට පත් වන තෙක් මිනිත්තු 20 ක් පමණ තබන්න.", '<div class="px-row">' + btn("pxSoak", "සිවි දමා මිනිත්තු 20 ක් තබන්න", true, S.busy) + "</div>");
      else if (S.step === 3) {
        const got = d.rows[S.i] != null;
        h = ui.step(3, tot, S.count ? "විශූන සෛල ගණන් කිරීම: " + M2(CONC[S.i]) : "අණ්වීක්ෂයෙන් නිරීක්ෂණය: " + M2(CONC[S.i]), S.count ? "මෙහි සෛල " + N20 + " ක් ඇත. සෛල බිත්තියෙන් ප්ලාස්ම පටලය ඈත් වූ (විශූන) සෛල සියල්ල ස්පර්ශ කර ලකුණු කරන්න." : "අව බලය යටතේ පැහැදිලි ක්ෂේත්‍රයක් තෝරා, මධ්‍ය බලයට මාරු වන්න. කළු රාමුව මධ්‍යයට ගන්න.",
          chips(S.i, i => d.rows[i] != null, S.busy) + (got ? '<p class="px-tip" style="margin-top:10px">✓ විශූන සෛල ' + d.rows[S.i] + " / " + N20 + " = <b>" + pct(S.i).toFixed(1) + '%</b></p><div class="px-row">' + btn("pxNextC", full() ? "ප්‍රස්තාරයට" : "ඊළඟ ද්‍රාවණය", true) + "</div>" :
          S.count ? '<canvas id="pxCnt" width="900" height="600" style="width:100%;border-radius:14px;margin-top:10px;touch-action:manipulation"></canvas><div class="px-readout"><div><small>මුළු සෛල</small><b>' + N20 + '</b></div><div><small>ලකුණු කළ විශූන සෛල</small><b id="pxN">' + S.marks.size + '</b></div></div><div class="px-row">' + btn("pxDone", "ගණන සටහන් කරන්න", true) + "</div>" : eye.html() + '<div class="px-row">' + btn("pxCount", "රාමුවේ සෛල ගණන් කරන්න", true) + "</div>"));
      } else h = ui.step(4, tot, "50% විශූනතාව සොයා ගැනීම", "ප්‍රස්තාරයෙන්, සෛල 50% ක් විශූන වන සුක්‍රෝස් සාන්ද්‍රණය කියවන්න. වගුව භාවිතයෙන් ඊට අදාළ ද්‍රාව්‍ය විභවය සොයන්න.",
        d.c == null ? ask("pxC", "50% ට අදාළ සාන්ද්‍රණය / M", ".005") + '<div class="px-row">' + btn("pxCok", "පරීක්ෂා කරන්න", true) + "</div>" : d.psi == null ? '<p class="px-tip">සාන්ද්‍රණය ' + d.c + " M. වගුවේ අගයන් දෙකක් අතර නම් අතර අගය ගණනය කරන්න.</p>" + ask("pxP", "ද්‍රාව්‍ය විභවය / kPa (සෘණ අගයක්)") + '<div class="px-row">' + btn("pxPok", "පරීක්ෂා කරන්න", true) + "</div>" : '<p class="px-tip">✓ Rhoeo අපිචර්මීය සෛලවල ද්‍රාව්‍ය විභවය ≈ <b>−' + Math.abs(d.psi) + " kPa</b>. ආරම්භක විශූනතාවේ දී පීඩන විභවය ශුන්‍ය බැවින්, සෛලයේ ජල විභවය එහි ද්‍රාව්‍ය විභවයට සමාන වන අතර, එය බාහිර ද්‍රාවණයේ ද්‍රාව්‍ය විභවයට ද සමාන වේ.</p>");
      const rs = CONC.map((c, i) => d.rows[i] != null ? "<tr><td>" + c.toFixed(2) + "</td><td>" + N20 + "</td><td>" + d.rows[i] + "</td><td>" + pct(i).toFixed(1) + "</td></tr>" : "").join("");
      if (S.step > 2) h += '<div class="px-tbl"><h4>ප්‍රතිඵල' + (rs ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" + (rs ? '<div class="px-tw"><table><thead><tr><th>සුක්‍රෝස් / M</th><th>මුළු සෛල</th><th>විශූන සෛල</th><th>විශූනතා %</th></tr></thead><tbody>' + rs + "</tbody></table></div>" : '<div class="px-empty">තවම ගණන් කර නැත.</div>') + "</div>";
      if (S.step === 4) h += '<div class="px-tbl"><h4>විශූනතා ප්‍රතිශතය ඉදිරියෙන් සාන්ද්‍රණය</h4><canvas id="pxPlot" width="640" height="460" style="width:100%"></canvas></div>' + psiTable;
      ctx.pane.innerHTML = h; wire();
    }
    function drawCount() {
      const c = ctx.pane.querySelector("#pxCnt"); if (!c) return; const g = c.getContext("2d"), C = cells20(S.i, d.c50), k = c.width / (W20 * (FC + .7)); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#f6f1ee"; g.fillRect(0, 0, c.width, c.height); g.translate(c.width / 2, c.height / 2); g.scale(k, k);
      for (let r = 0; r < FR; r++) for (let q = 0; q < FC; q++) { const [x, y] = at20(q, r); cell20(g, x, y, C.is(q, r), S.i / 5, Math.abs(r * 173 + q * 911) + 5, true); if (S.marks.has(r * FC + q)) { g.beginPath(); g.arc(x, y, 24, 0, 7); g.fillStyle = "#ffd43b"; g.fill(); g.strokeStyle = "#111"; g.lineWidth = 5; g.stroke(); g.beginPath(); g.moveTo(x - 10, y); g.lineTo(x - 2, y + 9); g.lineTo(x + 12, y - 9); g.stroke(); } }
    }
    function wire() {
      const p = ctx.pane; on(p, "#pxMixed", () => { if (S.busy || !mixCheck(ctx, p)) return; if (d.mix) { S.step = 2; render(); } else mixAll(); }); on(p, "#pxSoak", soak); p.querySelectorAll("[data-c]").forEach(b => b.onclick = () => open(+b.dataset.c));
      if (S.step === 3 && !S.count && d.rows[S.i] == null) eye.wire(render); drawCount();
      on(p, "#pxCount", () => { const w = eye.why(); if (w) return ctx.hint(w, 3400); if (eye.V.i !== 1) return ctx.hint("ගණන් කිරීම සඳහා මධ්‍ය බලය භාවිත කරන්න.", 3000); if (Math.hypot(eye.V.x, eye.V.y) > 420) return ctx.hint("කළු රාමුව දෘෂ්ටි ක්ෂේත්‍රයේ මධ්‍යයට ගන්න.", 3000); S.seen = true; S.count = true; render(); });
      const c = p.querySelector("#pxCnt"); if (c) c.onclick = e => { const b = c.getBoundingClientRect(), k = c.width / (W20 * (FC + .7)), X = ((e.clientX - b.left) / b.width * c.width - c.width / 2) / k, Y = ((e.clientY - b.top) / b.height * c.height - c.height / 2) / k; let best = -1, m = S20; for (let r = 0; r < FR; r++) for (let q = 0; q < FC; q++) { const [x, y] = at20(q, r), l = Math.hypot(X - x, Y - y); if (l < m) { m = l; best = r * FC + q; } } if (best < 0) return; S.marks.has(best) ? S.marks.delete(best) : S.marks.add(best); p.querySelector("#pxN").textContent = S.marks.size; drawCount(); };
      on(p, "#pxDone", () => { const C = cells20(S.i, d.c50), miss = [...C.set].filter(x => !S.marks.has(x)).length, extra = [...S.marks].filter(x => !C.set.has(x)).length; if (miss || extra) return ctx.hint((miss ? "විශූන සෛල " + miss + " ක් ලකුණු කර නැත. " : "") + (extra ? "ලකුණු කළ සෛල " + extra + " ක් විශූන නොවේ." : ""), 3600); d.rows[S.i] = C.n; save(); ctx.results.add({ c: CONC[S.i], pct: C.n / N20 * 100, ts: Date.now() }); render(); });
      on(p, "#pxNextC", () => { if (full()) { S.step = 4; look("all"); ctx.scrollPane(); render(); } else open(CONC.findIndex((x, i) => d.rows[i] == null)); });
      const pts = CONC.map((c, i) => d.rows[i] != null ? [c, pct(i)] : null).filter(Boolean), pl = p.querySelector("#pxPlot"); if (pl) ui.plot(pl, { series: [{ pts, color: "#9c36b5", curve: pts }, { pts: [], color: "#e8590c", curve: [[.1, 50], [.45, 50]] }], xLabel: "සුක්‍රෝස් සාන්ද්‍රණය / M", yLabel: "විශූනතා %", xRange: [.1, .45], yRange: [0, 100], dx: .05, dy: 10 });
      on(p, "#pxCok", () => { const v = num(p, "#pxC"); if (!(Math.abs(v - cross(pts, 50)) <= .012)) return ctx.hint("50% රේඛාව වක්‍රය කපන තැනින් පහළට බලන්න.", 3200); d.c = v; save(); render(); });
      on(p, "#pxPok", () => { const v = num(p, "#pxP"); if (v > 0) return ctx.hint("ද්‍රාව්‍ය විභවය සෘණ අගයකි.", 2800); if (!(Math.abs(v - psi(d.c)) <= 16)) return ctx.hint("වගුවේ ආසන්න අගයන් දෙක අතර ගණනය කරන්න.", 3200); d.psi = Math.round(v); save(); render(); });
      on(p, "#pxClear", async () => { if (await LumenPick.ask("ප්‍රතිඵල මකන්නද?")) { d.rows = {}; d.c = d.psi = null; save(); ctx.results.clear(); S.step = 2; S.soaked = false; look("all"); render(); } });
    }
    if (full()) S.step = 4; render(); ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3000);
    return { dispose() { S.dead = true; eye.dispose(); }, S, eye, d, cells: i => cells20(i, d.c50), at: at20 };
  }
  function guide20() {
    return SRC + "20</div><h3>Rhoeo (Tradescantia) අපිචර්මීය සිවිවල ද්‍රාව්‍ය විභවය නිර්ණය කිරීම</h3>" +
      "<h4>අරමුණු</h4><p>• මව් ද්‍රාවණයක් යොදා ගනිමින් විවිධ සාන්ද්‍රණවලින් යුත් ද්‍රාවණ පිළියෙල කිරීම<br>• ශූනතාව, විශූනතාව හා ආරම්භක විශූනතාව අණ්වීක්ෂීය නිරීක්ෂණ මගින් හඳුනා ගැනීම<br>• විශූනතා ප්‍රතිශතය නිර්ණය කර ප්‍රස්තාරයෙන් ද්‍රාව්‍ය විභවය සෙවීම</p>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>Rhoeo නැවුම් පත්‍ර, පියන් සහිත පෙට්‍රි දීසි හයක් හා පරීක්ෂා නළ හයක් (0.15 M, 0.20 M, 0.25 M, 0.30 M, 0.35 M, 0.40 M), 10.00 ml ක්‍රමාංකිත පිපෙට්ටු දෙකක්, ආසුත ජලය, 1 M සුක්‍රෝස්, බ්ලේඩ් තලයක්, සියුම් ඩැහි අඬු හා පින්සල්, කදා හා වැසුම් පෙති, ආලෝක අණ්වීක්ෂය, ප්‍රස්තාර කඩදාසි.</p>" +
      "<h4>ක්‍රමය</h4><p>1. එක් එක් සාන්ද්‍රණයෙන් 20 ml බැගින් පිළියෙල කර නම් කළ පෙට්‍රි දීසිවලට දමන්න.<br>2. යටි අපිචර්මීය සිවි කොටස් 2-3 බැගින් දමා, වසා, මිනිත්තු 20 ක් පමණ තබන්න.<br>3. ඒ ඒ ද්‍රාවණයෙන් බිංදුවක් ද සමඟ සිවිය කදාවක නංවන්න.<br>4. අව බලයෙන් ක්ෂේත්‍රයක් තෝරා මධ්‍ය බලයෙන් නිරීක්ෂණය කරන්න.<br>5. විශූන සෛල සංඛ්‍යාව හා මුළු සෛල සංඛ්‍යාව ගණන් කරන්න.<br>6. විශූනතා ප්‍රතිශතය (y) ඉදිරියෙන් සාන්ද්‍රණය (x) ප්‍රස්තාරගත කර, 50% ට අදාළ සාන්ද්‍රණය සොයන්න.<br>7. වගුවෙන් ද්‍රාව්‍ය විභවය ලබා ගන්න.</p>" +
      "<h4>පැහැදිලි කිරීම</h4><p>සෛල 50% ක් විශූන වූ විට පටකය ආරම්භක විශූනතාවේ ඇතැයි සැලකේ. එවිට ψp = 0 බැවින් ψ = ψs.</p>";
  }

  /* ============================================================
     21 Water potential: Alocasia strips and potato cylinders
     ============================================================ */
  PX.register({ id: "waterpot_b21", guide: guide21, build: build21 });
  const half = x => Math.round(x * 2) / 2;
  function build21(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui, D = dishes(B, -9, -6);
    let d = PX.store.get("px-waterpot_b21", null); if (!d) { d = { za: +rnd(.255, .285).toFixed(3), zb: +rnd(.262, .29).toFixed(3), mix: false, A: {}, B: {}, ac: null, ap: null, bc: null, bp: null }; PX.store.set("px-waterpot_b21", d); } const save = () => PX.store.set("px-waterpot_b21", d);
    const S = { step: d.mix ? 2 : 1, m: "A", i: 0, soaked: false, busy: false, dead: false }, wide = st.camera.aspect < .9 ? 1.4 : 1, V3 = (x, y, z) => new T.Vector3(x, y, z);
    // what each solution does. Potato: length in mm of both cylinders, 50 mm at first. Alocasia: angle ABC of the strips, before and after.
    const potato = i => { const z = CONC[i] - d.zb, ch = -46 * z + 55 * z * z; return [half(50 * (1 + (ch + .5) / 100)), half(50 * (1 + (ch - .5) / 100))]; };
    const strip = i => { const a0 = [148, 151, 149, 152, 150, 147][i], k = -255 * (CONC[i] - d.za) + 260 * (CONC[i] - d.za) ** 2; return [a0, Math.round(180 - (180 - a0) * (1 + k / 100))]; };
    const VIEW = { all: { theta: .1, phi: .92, dist: 58 * wide, target: V3(3, 2, 0) }, dish: { theta: .03, phi: .55, dist: 40 * wide, target: V3(2, 0, 0) } };
    PX.bio.camSet(st, VIEW.all); const look = (k, ms) => { ctx.setViewBtn(k); return st.fly(VIEW[k], ms); }; ctx.views([["all", "සියල්ල"], ["dish", "පෙට්‍රි දීසි"]], "all", k => st.fly(VIEW[k]));
    // the plant material beside the dishes: a potato with its cork borer and a piece of petiole
    const std = (c, r, m) => new T.MeshStandardMaterial({ color: c, roughness: r == null ? .6 : r, metalness: m || 0 }), pot = new T.Mesh(new T.SphereGeometry(3.4, 36, 26), std(0xc79a5a, .85)); pot.scale.set(1.35, .85, 1); pot.position.set(-24, 2.8, -4); B.scene.add(pot);
    const borer = new T.Group(); [[.6, .6, 9, 0, 0x9aa3ad, 1], [.35, .35, 5, 4, 0x9aa3ad, 2]].forEach(k => { const m = new T.Mesh(new T.CylinderGeometry(k[0], k[1], k[2], 24, 1, k[5] === 1), std(k[4], .25, .9)); if (k[5] === 2) { m.rotation.z = Math.PI / 2; m.position.y = 4.6; } borer.add(m); }); borer.rotation.z = Math.PI / 2; borer.position.set(-24, .7, 6); B.scene.add(borer); st.label("අර්තාපල් ආකන්දය", V3(-24, 7, -4), "tag");
    const pet = new T.Mesh(new T.CylinderGeometry(1.1, 1.2, 12, 28), std(0x6fae52, .5)); pet.rotation.set(Math.PI / 2, 0, .3); pet.position.set(27, 1.2, 0); B.scene.add(pet); st.label("හබරල පත්‍ර වෘන්තය", V3(27, 4.4, 0), "tag");
    const flesh = std(0xf0e2b0, .6), green = std(0x5f9f43, .5), pale = std(0xdcecb8, .6), setItems = () => D.forEach((k, i) => {
      while (k.items.children.length) { const c = k.items.children[0]; c.geometry.dispose(); k.items.remove(c); }
      if (S.m === "B") potato(i).forEach((l, j) => { const m = new T.Mesh(new T.CylinderGeometry(.5, .5, (S.soaked ? l : 50) / 10, 22), flesh); m.rotation.z = Math.PI / 2; m.position.set(0, 0, j ? 1 : -1); k.items.add(m); });
      else { const ang = strip(i)[S.soaked ? 1 : 0], bend = (180 - ang) * Math.PI / 180, half2 = bend * 2, R = 6 / half2; for (let j = 0; j < 4; j++) [[green, 0], [pale, .16]].forEach(q => { const pts = []; for (let n = 0; n <= 16; n++) { const a = (n / 16 - .5) * half2; pts.push(V3(Math.sin(a) * (R + q[1]), 0, -(Math.cos(a) - 1) * (R + q[1]) - q[1] + (j - 1.5) * 1.5)); } const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, .14, 8), q[0]); k.items.add(m); }); }
      k.liq.visible = d.mix; }); setItems(); D.forEach(k => { k.items.visible = false; });
    async function mixAll() { S.busy = true; look("dish"); D.forEach(k => { k.liq.visible = true; }); await st.tween(1200, k => D.forEach(q => { q.liq.scale.y = Math.max(.02, k); q.liq.position.y = .15 + .35 * k; })); if (S.dead) return; S.busy = false; d.mix = true; save(); S.step = 2; ctx.scrollPane(); render(); }
    async function soak() {
      S.busy = true; S.soaked = false; setItems(); render(); look("dish"); await Promise.all(D.map(k => k.lift(true, 500))); D.forEach(k => { k.items.visible = true; }); await st.tween(800, k => D.forEach(q => { q.items.position.y = .55 + 5 * (1 - k); })); await Promise.all(D.map(k => k.lift(false, 500)));
      const lb = st.label("0 min", V3(2, 8, -12), "tag"); await st.tween(2800, k => lb.text(Math.round(60 * k) + " min"), k => k); lb.visible(false); if (S.dead) return; S.soaked = true; setItems(); S.busy = false; S.step = 3; ctx.scrollPane(); render();
    }
    const rec = () => d[S.m], chg = i => { const r = rec()[i]; return S.m === "A" ? ((180 - r[1]) - (180 - r[0])) / (180 - r[0]) * 100 : ((r[0] + r[1]) / 2 - 50) / 50 * 100; }, full = () => Object.keys(rec()).length === 6, K = () => S.m === "A" ? ["ac", "ap"] : ["bc", "bp"];
    /** The measuring sheet: cylinders on graph paper, or a strip on white paper under a protractor. */
    function sheet() {
      const c = ctx.pane.querySelector("#pxSheet"); if (!c) return; const g = c.getContext("2d"), W = c.width, H = c.height; g.fillStyle = "#fffdf6"; g.fillRect(0, 0, W, H);
      if (S.m === "B") {
        const u = W / 64, x0 = 5 * u; for (let k = 0; k * u <= W; k++) { g.fillStyle = (k - 5) % 10 === 0 ? "rgba(200,60,40,.75)" : (k - 5) % 5 === 0 ? "rgba(210,90,60,.42)" : "rgba(220,120,90,.2)"; g.fillRect(k * u - 1, 0, (k - 5) % 10 === 0 ? 3 : 1.6, H); } for (let k = 0; k * u <= H; k++) { g.fillStyle = k % 10 === 0 ? "rgba(200,60,40,.6)" : "rgba(220,120,90,.2)"; g.fillRect(0, k * u, W, k % 10 === 0 ? 2.5 : 1.4); }
        g.fillStyle = "#14171f"; g.font = "700 22px system-ui"; g.textAlign = "center"; for (let k = 0; k <= 50; k += 10) g.fillText(k, x0 + k * u, 24); g.fillText("mm", W - 26, 24);
        potato(S.i).forEach((l, j) => { const y = H * (j ? .73 : .34), h = 10 * u, q = g.createLinearGradient(0, y - h / 2, 0, y + h / 2); q.addColorStop(0, "#fbf2cf"); q.addColorStop(.5, "#efdf9f"); q.addColorStop(1, "#cdb872"); g.fillStyle = q; g.globalAlpha = .82; g.fillRect(x0, y - h / 2, l * u, h); g.globalAlpha = 1; g.strokeStyle = "#8d7a3c"; g.lineWidth = 2; g.strokeRect(x0, y - h / 2, l * u, h); g.fillStyle = "#14171f"; g.fillText(j + 1, x0 - 26, y + 8); });
      } else [0, 1].forEach(n => {
        const X = W / 2, Y = n * H / 2 + 74, R = 392, ang = strip(S.i)[n], a = (180 - ang) / 2 * Math.PI / 180, t0 = Math.PI - a; g.save(); g.translate(X, Y);
        const L = R * 1.06, A = [-Math.cos(a) * L, Math.sin(a) * L], C = [-A[0], A[1]]; [["#dcecb8", 26], ["#4f8f36", 9]].forEach((q, j) => { g.strokeStyle = q[0]; g.lineWidth = q[1]; g.globalAlpha = .55; g.beginPath(); g.moveTo(A[0], A[1] + j * 13); g.quadraticCurveTo(0, -A[1] + j * 13, C[0], C[1] + j * 13); g.stroke(); }); g.globalAlpha = 1;
        // the protractor lies with its zero along BA; the reading is taken where BC cuts the edge
        g.fillStyle = "rgba(120,170,220,.14)"; g.strokeStyle = "#5b7fa6"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, t0, t0 - Math.PI, true); g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#274663"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 24px system-ui";
        for (let k = 0; k <= 180; k++) { const t = t0 - k * Math.PI / 180, l = k % 10 === 0 ? 34 : k % 5 === 0 ? 24 : 15; g.strokeStyle = "#41648a"; g.lineWidth = k % 10 ? 1.6 : 3; g.beginPath(); g.moveTo(Math.cos(t) * R, Math.sin(t) * R); g.lineTo(Math.cos(t) * (R - l), Math.sin(t) * (R - l)); g.stroke(); if (k % 10 === 0) g.fillText(k, Math.cos(t) * (R - 54), Math.sin(t) * (R - 54)); }
        g.strokeStyle = "#b02a37"; g.lineWidth = 2.6; g.setLineDash([12, 6]); g.beginPath(); g.moveTo(...A); g.lineTo(0, 0); g.lineTo(...C); g.stroke(); g.setLineDash([]);  g.fillStyle = "#b02a37"; g.font = "800 32px system-ui"; g.fillText("A", A[0], A[1] - 34); g.fillText("C", C[0], C[1] - 34); g.fillText("B", 0, -34);
        g.fillStyle = "#14171f"; g.font = "700 34px system-ui"; g.fillText(n ? "පැයකට පසු" : "ආරම්භයේ දී", 0, R * .5); g.restore(); });
    }
    function render() {
      if (S.dead) return; const tot = 4, A = S.m === "A", k = K(); let h; const sel = '<div class="px-chips"><button type="button" class="px-chip" data-m="A" aria-pressed="' + A + '"' + (S.busy ? " disabled" : "") + '>A: හබරල පත්‍ර වෘන්ත</button><button type="button" class="px-chip" data-m="B" aria-pressed="' + !A + '"' + (S.busy ? " disabled" : "") + ">B: අර්තාපල් තීරු</button></div>";
      if (S.step === 1) h = mixStep(1, tot, d);
      else if (S.step === 2) h = ui.step(2, tot, A ? "වෘන්ත තීරු ද්‍රාවණවල ගිල්වීම" : "අර්තාපල් සිලින්ඩර ද්‍රාවණවල ගිල්වීම", A ? "6 cm පමණ දිග වෘන්ත කැබලි අරීය ලෙස සමාන තීරු හතරකට පළා, සුදු කඩදාසියක් මත තබා ආරම්භක වක්‍රතාව (ABC කෝණය) මනින්න. තීරු හතර බැගින් ද්‍රාවණවල ගිල්වා, පියන වසා පැයක් පමණ තබන්න." : "අර්තාපල් ගෙඩියේ පොත්ත ඉවත් කර, ඇබ විදිනයෙන් 5 cm දිග සිලින්ඩර 12 ක් කපා ගන්න. සිලින්ඩර දෙක බැගින් ද්‍රාවණවල සම්පූර්ණයෙන් ගිල්වා, පියන වසා මිනිත්තු 60 ක් තබන්න.", sel + '<div class="px-row">' + btn("pxSoak", A ? "තීරු දමා පැයක් තබන්න" : "සිලින්ඩර දමා මිනිත්තු 60 ක් තබන්න", true, S.busy) + "</div>");
      else if (S.step === 3) {
        const r = rec()[S.i]; h = ui.step(3, tot, (A ? "වක්‍රතාව මැනීම: " : "දිග මැනීම: ") + M2(CONC[S.i]), A ? "කෝණමානයෙන් ABC කෝණය, BC රේඛාව පරිමාණය කපන තැනින් කියවන්න. පෙන්වා ඇත්තේ තීරු හතරේ මධ්‍යන්‍ය හැඩයයි." : "යටින් තැබූ ප්‍රස්තාර කඩදාසියේ කොටු භාවිතයෙන් සිලින්ඩර දෙකේ දිග 0.5 mm ට කියවන්න.",
          chips(S.i, i => rec()[i], false) + '<canvas id="pxSheet" width="900" height="' + (A ? 1080 : 420) + '" style="width:100%;border-radius:14px;margin-top:10px"></canvas>' + (r ? '<p class="px-tip">✓ ' + (A ? "වක්‍රතාව (180° − ABC): " + (180 - r[0]) + "° → " + (180 - r[1]) + "°. වෙනස = " : "මධ්‍යන්‍ය දිග = " + ((r[0] + r[1]) / 2).toFixed(2) + " mm. වෙනස = ") + "<b>" + (chg(S.i) > 0 ? "+" : "") + chg(S.i).toFixed(1).replace("-", "−") + '%</b></p><div class="px-row">' + btn("pxNx", full() ? "ප්‍රස්තාරයට" : "ඊළඟ ද්‍රාවණය", true) + "</div>" : ask("pxV0", A ? "ආරම්භක ABC / °" : "සිලින්ඩරය 1 / mm", A ? "1" : ".5") + ask("pxV1", A ? "අවසාන ABC / °" : "සිලින්ඩරය 2 / mm", A ? "1" : ".5") + '<div class="px-row">' + btn("pxOk", "සටහන් කරන්න", true) + "</div>"));
      } else h = ui.step(4, tot, "වෙනසක් නැති සාන්ද්‍රණය", (A ? "වක්‍රතාව" : "දිග") + " වෙනස් නොවන (0%) සුක්‍රෝස් සාන්ද්‍රණය ප්‍රස්තාරයෙන් සොයන්න. වගුවෙන් ඊට අදාළ විභවය ලබා ගන්න.", sel +
        (d[k[0]] == null ? ask("pxC", "0% ට අදාළ සාන්ද්‍රණය / M", ".005") + '<div class="px-row">' + btn("pxCok", "පරීක්ෂා කරන්න", true) + "</div>" : d[k[1]] == null ? '<p class="px-tip">සාන්ද්‍රණය ' + d[k[0]] + " M.</p>" + ask("pxP", "ජල විභවය / kPa (සෘණ අගයක්)") + '<div class="px-row">' + btn("pxPok", "පරීක්ෂා කරන්න", true) + "</div>" : '<p class="px-tip">✓ ' + (A ? "හබරල පත්‍ර වෘන්ත" : "අර්තාපල් ආකන්ද") + " සෛලවල ජල විභවය ≈ <b>−" + Math.abs(d[k[1]]) + " kPa</b>. මේ ද්‍රාවණයේ දී සෛල හා ද්‍රාවණය අතර ශුද්ධ ජල චලනයක් නැත. වඩා තනුක ද්‍රාවණවල දී ජලය ඇතුළු වී " + (A ? "ඇතුළත මෘදුස්තර සෛල ප්‍රසාරණය වන බැවින් තීරුව වැඩියෙන් වක්‍ර වේ" : "සිලින්ඩර දිගු වේ") + "; වඩා සාන්ද්‍ර ද්‍රාවණවල දී එහි ප්‍රතිවිරුද්ධය සිදු වේ.</p>"));
      const rs = CONC.map((c, i) => { const r = rec()[i]; return r ? "<tr><td>" + c.toFixed(2) + "</td><td>" + r[0] + "</td><td>" + r[1] + "</td><td>" + (chg(i) > 0 ? "+" : "") + chg(i).toFixed(1).replace("-", "−") + "</td></tr>" : ""; }).join("");
      if (S.step > 2) h += '<div class="px-tbl"><h4>ප්‍රතිඵල' + (rs ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" + (rs ? '<div class="px-tw"><table><thead><tr><th>සුක්‍රෝස් / M</th><th>' + (A ? "ආරම්භක ABC / °" : "දිග 1 / mm") + "</th><th>" + (A ? "අවසාන ABC / °" : "දිග 2 / mm") + "</th><th>" + (A ? "වක්‍රතා වෙනස %" : "මධ්‍යන්‍ය දිග වෙනස %") + "</th></tr></thead><tbody>" + rs + "</tbody></table></div>" : '<div class="px-empty">තවම මැනුම් නැත.</div>') + "</div>";
      if (S.step === 4) h += '<div class="px-tbl"><h4>වෙනසෙහි ප්‍රතිශතය ඉදිරියෙන් සාන්ද්‍රණය</h4><canvas id="pxPlot" width="640" height="460" style="width:100%"></canvas></div>' + psiTable; ctx.pane.innerHTML = h; wire();
    }
    function wire() {
      const p = ctx.pane; on(p, "#pxMixed", () => { if (S.busy || !mixCheck(ctx, p)) return; if (d.mix) { S.step = 2; render(); } else mixAll(); }); on(p, "#pxSoak", soak); sheet();
      p.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { S.m = b.dataset.m; S.i = 0; S.step = full() ? 4 : 2; S.soaked = full(); setItems(); D.forEach(k => { k.items.visible = S.soaked; }); render(); }); p.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { S.i = +b.dataset.c; render(); });
      on(p, "#pxOk", () => { const t = S.m === "A" ? strip(S.i) : potato(S.i), a = num(p, "#pxV0"), b = num(p, "#pxV1"), tol = S.m === "A" ? 1.01 : .51; if (isNaN(a) || isNaN(b)) return ctx.hint("අගයන් දෙක ම ලියන්න.", 2600); if (Math.abs(a - t[0]) > tol) return ctx.hint("පළමු අගය නැවත කියවන්න.", 2800); if (Math.abs(b - t[1]) > tol) return ctx.hint("දෙවන අගය නැවත කියවන්න.", 2800); rec()[S.i] = [a, b]; save(); ctx.results.add({ m: S.m, c: CONC[S.i], pct: +chg(S.i).toFixed(1), ts: Date.now() }); render(); });
      on(p, "#pxNx", () => { if (full()) S.step = 4; else S.i = CONC.findIndex((x, i) => !rec()[i]); ctx.scrollPane(); render(); });
      const pts = CONC.map((c, i) => rec()[i] ? [c, chg(i)] : null).filter(Boolean), pl = p.querySelector("#pxPlot"); if (pl) ui.plot(pl, { series: [{ pts, color: S.m === "A" ? "#2f9e44" : "#e67700", curve: pts }], xLabel: "සුක්‍රෝස් සාන්ද්‍රණය / M", yLabel: "වෙනස %", xRange: [.1, .45], yRange: S.m === "A" ? [-40, 40] : [-8, 8], dx: .05, dy: S.m === "A" ? 10 : 2 });
      on(p, "#pxCok", () => { const v = num(p, "#pxC"); if (!(Math.abs(v - cross(pts, 0)) <= .013)) return ctx.hint("වක්‍රය 0% රේඛාව කපන තැන නැවත බලන්න.", 3200); d[K()[0]] = v; save(); render(); });
      on(p, "#pxPok", () => { const v = num(p, "#pxP"); if (v > 0) return ctx.hint("ජල විභවය සෘණ අගයකි.", 2800); if (!(Math.abs(v - psi(d[K()[0]])) <= 16)) return ctx.hint("වගුවේ ආසන්න අගයන් දෙක අතර ගණනය කරන්න.", 3200); d[K()[1]] = Math.round(v); save(); render(); });
      on(p, "#pxClear", async () => { if (await LumenPick.ask("ප්‍රතිඵල මකන්නද?")) { d[S.m] = {}; d[K()[0]] = d[K()[1]] = null; save(); S.step = 2; S.i = 0; S.soaked = false; D.forEach(k => { k.items.visible = false; }); render(); } });
    }
    if (d.mix && full()) { S.step = 4; S.soaked = true; setItems(); D.forEach(k => { k.items.visible = true; }); } render(); ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3000);
    return { dispose() { S.dead = true; }, S, d, potato, strip, chg, cross, psi };
  }
  function guide21() {
    return SRC + "21</div><h3>Alocasia (හබරල), පත්‍ර වෘන්තවල/ අර්තාපල් ආකන්ද තීරුවල ජල විභවය නිර්ණය</h3>" +
      "<h4>A - හබරල පත්‍ර වෘන්තවල ජල විභවය නිර්ණය</h4><p>1. සුක්‍රෝස් ද්‍රාවණ (0.15 M සිට 0.40 M) 20 ml බැගින් පිළියෙල කර පෙට්‍රි දීසිවලට දමන්න.<br>2. 6 cm පමණ දිග, ඒකාකාර විෂ්කම්භයක් සහිත වෘන්ත කැබලි හයක් ගෙන මධ්‍ය ලක්ෂ්‍යය සලකුණු කරන්න.<br>3. එක් එක් කැබැල්ල අරීය ලෙස සමාන තීරු හතරකට දික් අක්ෂය ඔස්සේ පළන්න.<br>4. සුදු කඩදාසියක් මත තබා ආරම්භක වක්‍රතාව (ABC කෝණය) මනින්න.<br>5. තීරු හතර බැගින් ද්‍රාවණවල ගිල්වා පැයක් පමණ තබන්න.<br>6. තීන්ත පොවන කඩදාසියකින් වැඩිපුර ද්‍රාවණය ඉවත් කර වක්‍රතාව නැවත මනින්න.<br>7. වක්‍රතා වෙනසෙහි ප්‍රතිශතය (Y) ඉදිරියෙන් සාන්ද්‍රණය (X) ප්‍රස්තාරගත කරන්න.</p>" +
      "<h4>B - අර්තාපල් ආකන්ද තීරුවල ජල විභවය නිර්ණය</h4><p>1. පොත්ත ඉවත් කළ අර්තාපල් ගෙඩියෙන් ඇබ විදිනයක් මගින් 5 cm දිග සිලින්ඩර 12 ක් කපන්න.<br>2. පෙට්‍රි දීසි යටින් ප්‍රස්තාර කඩදාසියක් තබා, සිලින්ඩර දෙක බැගින් දමා වහා ම දිග මනින්න.<br>3. පියන වසා මිනිත්තු 30 සිට 60 ක් පමණ තබා දිග නැවත මනින්න.<br>4. දිග වෙනස් වීමේ මධ්‍යන්‍ය ප්‍රතිශතය (Y) ඉදිරියෙන් සාන්ද්‍රණය (X) ප්‍රස්තාරගත කරන්න.</p>" +
      "<h4>නිගමනය</h4><p>වක්‍රතාව හෝ දිග වෙනස් නොවන සාන්ද්‍රණයේ දී ද්‍රාවණයේ ජල විභවය පටකයේ ජල විභවයට සමාන ය. එම අගය පරීක්ෂණ අංක 20 හි වගුවෙන් ලබා ගන්න.</p>" +
      "<h4>සටහන</h4><p>මෙහි වක්‍රතාව ලෙස ගන්නේ 180° − ABC ය: තීරුව සෘජු නම් වක්‍රතාව ශුන්‍ය ය. තීරුව වැඩියෙන් වක්‍ර වන විට ABC කෝණය අඩු වේ.</p>";
  }

  /* ============================================================
     22 Ganong's potometer
     ============================================================ */
  PX.register({ id: "potometer_b22", guide: guide22, build: build22 });
  const COND = [["normal", "සාමාන්‍ය තත්ත්ව", 200, "කාමර ආලෝකය, නිසල වාතය"], ["wind", "සුළඟ", 105, "විදුලි පංකාවක් ක්‍රියාත්මකයි"], ["light", "තීව්‍ර ආලෝකය", 135, "පහනක් අසලින් තබා ඇත"], ["humid", "අධික ආර්ද්‍රතාව", 540, "අත්ත පොලිතීන් කවරයකින් වසා ඇත"]], RUN = 50, BORE22 = 1;
  function build22(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui, L = PX.labKit(B), scene = B.scene, V = (x, y, z) => new T.Vector3(x, y, z || 0);
    let d = PX.store.get("px-potometer_b22", null); if (!d) { const k = rnd(.92, 1.1); d = { t: COND.map(c => Math.round(c[2] * k * rnd(.98, 1.02))), rows: {} }; PX.store.set("px-potometer_b22", d); } const save = () => PX.store.set("px-potometer_b22", d);
    const S = { step: Object.keys(d.rows).length ? 3 : 1, c: 0, ran: false, busy: false, dead: false }, wide = st.camera.aspect < .9 ? 1.55 : 1;
    const VIEW = { all: { theta: .06, phi: 1.24, dist: 62 * wide, target: V(0, 12, 0) }, twig: { theta: .15, phi: 1.2, dist: 34 * wide, target: V(-13, 16, 0) }, scale: { theta: .01, phi: 1.36, dist: 20 * Math.min(wide, 1.15), target: V(3, 9.4, 0) } };
    PX.bio.camSet(st, VIEW.all); const look = (k, ms) => { ctx.setViewBtn(k); return st.fly(VIEW[k], ms); }; ctx.views([["all", "සියල්ල"], ["twig", "අත්ත"], ["scale", "පරිමාණය"]], "all", k => st.fly(VIEW[k]));
    const std = (c, r, m) => new T.MeshStandardMaterial({ color: c, roughness: r == null ? .5 : r, metalness: m || 0 }), glass = B.glassMat(.34), add = (g, m, x, y, z, to) => { const o = new T.Mesh(g, m); o.position.set(x, y, z || 0); (to || scene).add(o); return o; }, pipe = (pts, r, m, o) => { const q = add(new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, "catmullrom", .06), 120, r, 14), m, 0, 0); q.renderOrder = o || 7; return q; };
    const wat = new T.MeshBasicMaterial({ color: 0x5fb2e6 }), Y = 10;
    // shoot tube, level capillary with its scale, and the bend down into the beaker of eosin
    const path = [V(-13, 14.4), V(-13, 11.4), V(-12.6, 10.3), V(-11.6, Y), V(-6, Y), V(0, Y), V(9, Y), V(14.4, Y), V(15.4, 9.6), V(15.8, 8.6), V(15.8, 2)]; pipe(path, .36, glass); pipe(path, .16, wat, 3);
    const cup = add(new T.LatheGeometry([[.35, 0], [1.5, 1], [1.6, 1.6], [1.6, 5.4], [1.75, 5.6]].map(p => new T.Vector2(p[0], p[1])), 36), glass, -13, 13.8); cup.renderOrder = 7; add(new T.CylinderGeometry(1.5, 1.4, 3.4, 30), B.liquidMat(0x7fc4f0, .55), -13, 16.6).renderOrder = 3;
    const cork = add(new T.CylinderGeometry(1.72, 1.45, 1.8, 28), std(0x6b2f22, .8), -13, 19.4), seal = add(new T.TorusGeometry(1.7, .17, 10, 36), std(0xf6efc8, .35), -13, 19); seal.rotation.x = Math.PI / 2;
    // reservoir with its stopcock
    pipe([V(-6, Y), V(-6, 14), V(-6, 17)], .36, glass); pipe([V(-6, Y), V(-6, 14), V(-6, 17)], .16, wat, 3); const res = add(new T.LatheGeometry([[.36, 0], [1.6, 1.8], [1.7, 2.6], [1.7, 9], [1.8, 9.2]].map(p => new T.Vector2(p[0], p[1])), 36), glass, -6, 17); res.renderOrder = 7; add(new T.CylinderGeometry(1.6, 1.6, 5.4, 30), B.liquidMat(0x7fc4f0, .5), -6, 21.6).renderOrder = 3;
    const cock = new T.Group(); cock.position.set(-6, 13.4, 0); scene.add(cock); const ck = add(new T.CylinderGeometry(.5, .62, 2.4, 22), std(0xd8ecf5, .15), 0, 0, 0, cock); ck.rotation.z = Math.PI / 2; add(new T.BoxGeometry(.5, 1.7, .5), std(0xd8ecf5, .15), 1.5, 0, 0, cock);
    // the turned wooden stand under the tube
    add(new T.LatheGeometry([[0, 0], [3.4, 0], [3.5, .6], [2.6, 1.2], [1, 2], [.7, 3], [1.1, 4.6], [.9, 6.4], [.6, 8.2], [.8, 9.3], [.8, 9.6], [0, 9.6]].map(p => new T.Vector2(p[0], p[1])), 44), std(0x4a2a18, .45), -6, 0); L.stand(12, -2, 13); add(new T.BoxGeometry(1, .7, 3.4), std(0x59626c, .4, .7), 11.5, Y - .7, -2.6);
    const eos = B.beaker(15.8, 0, 3.4, 7); eos.set(150); eos.color(0xd6336c, .75); st.label("ඊයෝසින් මිශ්‍ර ජලය", V(16, -.5, 5), "tag"); st.label("ජල සංචිතය", V(-6, 28), "tag"); st.label("ඇළුම් කරාමය", V(-1.6, 13.6), "tag");
    // scale: 0 to 100 mm, drawn at the front of the tube so it reads true from any side. The bubble travels from 100 towards the shoot.
    const tex = B.kit.canvasTex(1100, 150, (g, W, H) => { g.fillStyle = "#fdfdf8"; g.fillRect(0, 0, W, H); g.fillStyle = "#14171f"; g.font = "700 38px system-ui"; g.textAlign = "center"; for (let i = 0; i <= 100; i++) { const x = 50 + i * 10, l = i % 10 === 0 ? 66 : i % 5 === 0 ? 48 : 30; g.fillRect(x - 1.5, 0, 3, l); if (i % 10 === 0) g.fillText(i, x, 112); } }), ruler = add(new T.PlaneGeometry(11, 1.5), new T.MeshBasicMaterial({ map: tex }), 3, Y - 1.2, .02); void ruler;
    const X = mm => -2 + mm / 10, bub = add(new T.CylinderGeometry(.2, .2, .5, 16), new T.MeshBasicMaterial({ color: 0xffffff }), X(90), Y, .02); bub.rotation.z = Math.PI / 2; bub.visible = false;
    // the leafy shoot
    const shoot = new T.Group(); shoot.position.set(-13, 17, 0); scene.add(shoot); const bark = std(0x6b8a3a, .7), leafM = std(0x2f7a2c, .5); leafM.side = T.DoubleSide; const stem = new T.CatmullRomCurve3([V(0, 0), V(0, 4), V(.3, 8), V(.1, 13)]); const sm = new T.Mesh(new T.TubeGeometry(stem, 40, .26, 10), bark); shoot.add(sm);
    const sh = new T.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(1.5, 1, 1.7, 3, 0, 5); sh.bezierCurveTo(-1.7, 3, -1.5, 1, 0, 0); const lg = new T.ShapeGeometry(sh, 14); { const p = lg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -.12 * p.getX(i) * p.getX(i) + .05 * Math.sin(p.getY(i) * 1.2)); lg.computeVertexNormals(); }
    const leaves = []; for (let i = 0; i < 12; i++) { const k = .36 + i * .053, p = stem.getPoint(k), h = new T.Group(); h.position.copy(p); h.rotation.set(0, i * 2.4, 0); const m = new T.Mesh(lg, leafM); m.scale.setScalar(1 - i * .035); m.position.z = .2; m.rotation.x = .95 - i * .03; h.add(m); shoot.add(h); leaves.push(h); }
    // the changes in the surroundings: a fan, a lamp, and a clear bag over the shoot
    const fan = new T.Group(); fan.position.set(-29, 0, 2); scene.add(fan); add(new T.CylinderGeometry(3, 3.4, .8, 32), std(0xe6eaed), 0, .4, 0, fan); add(new T.CylinderGeometry(.4, .4, 19, 14), std(0xc9ced4, .3, .6), 0, 10, 0, fan); const cage = add(new T.TorusGeometry(4.6, .16, 10, 48), std(0xc9ced4, .3, .7), 1.4, 21, 0, fan); cage.rotation.y = Math.PI / 2; const rot = new T.Group(); rot.position.set(1.2, 21, 0); fan.add(rot); for (let i = 0; i < 4; i++) { const b = add(new T.BoxGeometry(.14, 3.6, 1.8), std(0x3b82c4, .4), 0, Math.cos(i * Math.PI / 2) * 2.2, Math.sin(i * Math.PI / 2) * 2.2, rot); b.rotation.x = i * Math.PI / 2; b.rotation.y = .4; }
    const lamp = new T.Group(); lamp.position.set(-23, 0, 6); scene.add(lamp); add(new T.CylinderGeometry(2.6, 3, .8, 32), std(0x2b3038), 0, .4, 0, lamp); add(new T.CylinderGeometry(.3, .3, 25, 12), std(0x59626c, .3, .7), 0, 13, 0, lamp); const hd = add(new T.CylinderGeometry(1, 2.7, 3, 32, 1, true), new T.MeshStandardMaterial({ color: 0x2b3038, side: T.DoubleSide, roughness: .4 }), 1.6, 26, 0, lamp); hd.rotation.z = .9; add(new T.SphereGeometry(1, 22, 16), new T.MeshBasicMaterial({ color: 0xfff3cf }), 2.2, 25.5, 0, lamp); const pl = new T.PointLight(0xffe2a0, 500, 60); pl.position.set(4, 25, 0); lamp.add(pl);
    const bag = add(new T.SphereGeometry(6.4, 36, 26), new T.MeshPhysicalMaterial({ color: 0xeef6fb, transparent: true, opacity: .24, roughness: .15, depthWrite: false, side: T.DoubleSide }), -13, 26); bag.scale.y = 1.12; bag.renderOrder = 9;
    let ph = 0; st.tick(dt => { if (fan.visible) { ph += dt / 1000; rot.rotation.x = ph * 16; leaves.forEach((h, i) => { h.rotation.z = Math.sin(ph * 9 + i) * .13; }); st.invalidate(); } return true; });
    const env = () => { const c = COND[S.c][0]; fan.visible = c === "wind"; lamp.visible = c === "light"; bag.visible = c === "humid"; if (!fan.visible) leaves.forEach(h => { h.rotation.z = 0; }); st.invalidate(); }, parts = n => { shoot.visible = n > 1; cork.visible = n > 1; seal.visible = n > 2; bub.visible = n > 2; }, clock = st.label("", V(3, 13), "tag").visible(false);
    async function next() {
      S.busy = true; render();
      if (S.step === 1) { shoot.visible = cork.visible = true; look("twig"); await st.tween(1500, k => { shoot.position.y = 17 + 12 * (1 - k); cork.position.y = 19.4 + 12 * (1 - k); }); }
      else { seal.visible = true; await st.tween(500, k => seal.scale.setScalar(.3 + .7 * k)); look("scale"); bub.visible = true; await st.tween(1500, k => { const p = k < .4 ? V(15.8, 3 + 6 * k / .4) : V(15.8 - (15.8 - X(90)) * (k - .4) / .6, Y); bub.position.set(p.x, p.y, .02); bub.rotation.z = k < .4 ? 0 : Math.PI / 2; }); }
      if (S.dead) return; S.busy = false; S.step++; ctx.scrollPane(); render();
    }
    async function run() { S.busy = true; render(); look("scale"); clock.visible(true); const t = d.t[S.c], show = Math.max(2600, Math.min(9000, t * 17)); await st.tween(show, k => { bub.position.set(X(90 - RUN * k), Y, .02); const s = Math.round(t * k); clock.text(Math.floor(s / 60) + " min " + String(s % 60).padStart(2, "0") + " s"); }, k => k); if (S.dead) return; S.busy = false; S.ran = true; render(); }
    async function back() { S.busy = true; S.ran = false; clock.visible(false); await st.tween(900, k => { cock.rotation.x = Math.PI / 2 * Math.sin(Math.PI * k); bub.position.x = X(90 - RUN + RUN * k); }); if (S.dead) return; S.busy = false; render(); }
    const rate = i => RUN / d.t[i] * 60;
    function render() {
      if (S.dead) return; const tot = 3, c = COND[S.c], done = d.rows[S.c]; let h;
      if (S.step === 1) h = ui.step(1, tot, "අත්ත සවි කිරීම", "නීරෝගී ශාකයකින් ජලය තුළ දී කපා ගත් අත්තක්, ජලය තුළ දී ම ගැනොංග් පානමානයට සවි කරන්න. එවිට ශෛලම වාහිනී තුළට වාතය ඇතුළු නොවේ.", '<div class="px-row">' + btn("pxNext", "අත්ත සවි කරන්න", true, S.busy) + "</div>");
      else if (S.step === 2) h = ui.step(2, tot, "වායුරෝධක කර වායු බුබුළක් ඇතුළු කිරීම", "රබර් ඇබ ඇති ස්ථානවල වැස්ලින් / ක්ලේ ආලේප කර ජලය හා වාතය කාන්දු වීම වළක්වන්න. ඉන්පසු කේශික නළයට වායු බුබුළක් ඇතුළු කරන්න.", '<div class="px-row">' + btn("pxNext", "වැස්ලින් ආලේප කර බුබුළ ඇතුළු කරන්න", true, S.busy) + "</div>");
      else h = ui.step(3, tot, "බුබුළේ චලනය මැනීම", "බුබුළ 90 mm සිට 40 mm දක්වා (" + RUN + " mm) ගමන් කිරීමට ගත වන කාලය මනින්න. වරකට එක් පරිසර සාධකයක් පමණක් වෙනස් කරන්න.", '<div class="px-chips">' + COND.map((x, i) => '<button type="button" class="px-chip" data-e="' + i + '" aria-pressed="' + (i === S.c) + '"' + (S.busy ? " disabled" : "") + ">" + x[1] + (d.rows[i] ? '<span class="ok">✓</span>' : "") + "</button>").join("") + '</div><p class="px-tip" style="margin-top:10px">' + c[3] + "</p>" +
        (S.ran ? '<div class="px-readout"><div><small>දුර</small><b>' + RUN + " mm</b></div><div><small>කාලය</small><b>" + d.t[S.c] + " s</b></div></div>" + (done ? '<p class="px-tip">✓ වේගය = ' + RUN + " ÷ " + d.t[S.c] + " × 60 = <b>" + rate(S.c).toFixed(1) + ' mm min⁻¹</b></p><div class="px-row">' + btn("pxBack", "කරාමය විවෘත කර බුබුළ ආපසු යවන්න", true, S.busy) + "</div>" : ask("pxR", "බුබුළේ වේගය / mm min⁻¹", ".1") + '<div class="px-row">' + btn("pxOk", "සටහන් කරන්න", true) + "</div>") : '<div class="px-row">' + btn("pxRun", "විරාම ඝටිකාව ක්‍රියාත්මක කරන්න", true, S.busy) + "</div>"));
      const rs = COND.map((x, i) => d.rows[i] ? "<tr><td>" + x[1] + "</td><td>" + d.t[i] + "</td><td>" + rate(i).toFixed(1) + "</td><td>" + (rate(i) * Math.PI * BORE22 * BORE22 / 4).toFixed(1) + "</td></tr>" : "").join("");
      h += '<div class="px-tbl"><h4>ප්‍රතිඵල' + (rs ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" + (rs ? '<div class="px-tw"><table><thead><tr><th>තත්ත්වය</th><th>' + RUN + " mm ට කාලය / s</th><th>වේගය / mm min⁻¹</th><th>ජල අවශෝෂණය / mm³ min⁻¹</th></tr></thead><tbody>" + rs + "</tbody></table></div>" : '<div class="px-empty">තවම ප්‍රතිඵල නැත.</div>') + "</div>";
      if (Object.keys(d.rows).length === 4) h += '<p class="px-tip">සුළඟ, පත්‍ර අවට ඇති ජල වාෂ්පවලින් සංතෘප්ත වාතය ඉවත් කරයි; තීව්‍ර ආලෝකයේ දී පූටිකා විවෘත වී පත්‍රය උණුසුම් වේ: උත්ස්වේදනය වැඩි වේ. ආර්ද්‍රතාව වැඩි වූ විට පත්‍රය තුළ හා පිටත අතර ජල වාෂ්ප සාන්ද්‍රණ අනුක්‍රමණය අඩු වන බැවින් උත්ස්වේදනය අඩු වේ.</p>'; ctx.pane.innerHTML = h; wire();
    }
    function wire() {
      const p = ctx.pane; on(p, "#pxNext", next); on(p, "#pxRun", run); on(p, "#pxBack", async () => { await back(); if (S.dead) return; const n = COND.findIndex((x, i) => !d.rows[i]); if (n >= 0) { S.c = n; env(); look(n ? "all" : "scale"); } render(); });
      p.querySelectorAll("[data-e]").forEach(b => b.onclick = () => { S.c = +b.dataset.e; S.ran = false; clock.visible(false); bub.position.x = X(90); env(); look("all"); render(); });
      on(p, "#pxOk", () => { const v = num(p, "#pxR"); if (!(Math.abs(v - rate(S.c)) <= Math.max(.11, rate(S.c) * .012))) return ctx.hint("නැවත බලන්න: වේගය = දුර ÷ කාලය (තත්පර මිනිත්තුවලට හරවන්න)", 3600); d.rows[S.c] = 1; save(); ctx.results.add({ c: COND[S.c][0], r: +rate(S.c).toFixed(1), ts: Date.now() }); render(); });
      on(p, "#pxClear", async () => { if (await LumenPick.ask("ප්‍රතිඵල මකන්නද?")) { d.rows = {}; save(); ctx.results.clear(); S.c = 0; S.ran = false; clock.visible(false); bub.position.x = X(90); env(); render(); } });
    }
    env(); parts(S.step); render(); ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3000);
    return { dispose() { S.dead = true; }, S, d, rate };
  }
  function guide22() {
    return SRC + "22</div><h3>පානමානය භාවිතයෙන් ශාක පත්‍ර හා ප්‍රරෝහවල උත්ස්වේදන ශීඝ්‍රතාව නිර්ණය</h3>" +
      "<h4>අරමුණු</h4><p>• උපදෙස්වලට අනුව පරීක්ෂණ ඇටවුම සකස් කිරීම<br>• උත්ස්වේදන ශීඝ්‍රතාව නිර්ණය සඳහා පානමානයක් භාවිත කිරීම<br>• උත්ස්වේදනය කෙරෙහි පරිසර සාධකවල බලපෑම පරීක්ෂා කිරීම</p>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>නීරෝගී ශාකයකින් ජලය තුළ දී කපා ගත් රිකිල්ලක්, වැස්ලින් / ක්ලේ, ගැනොංග් පානමානයක් හෝ වෙනත් සුදුසු පානමානයක්.</p>" +
      "<h4>ක්‍රමය</h4><p>1. ජලය තුළ දී කපා ගත් අත්ත ජලය තුළ දී ම පානමානයට සවි කරන්න.<br>2. රබර් ඇබ ඇති ස්ථානවල වැස්ලින් / ක්ලේ ආලේප කරන්න.<br>3. කේශික නළයට වායු බුබුළක් ඇතුළු කරන්න.<br>4. ආලෝකය ඇති ස්ථානයක තබන්න.<br>5. බුබුළ ඒකක දුරක් ගමන් කිරීමට ගත වන කාලය සටහන් කරන්න.<br>6. සුළඟේ වේගය, ආලෝක තීව්‍රතාව හා ආර්ද්‍රතාව වෙනස් කරමින් නැවත මනින්න.</p>" +
      "<h4>ගණනය</h4><p>බුබුළේ වේගය = දුර ÷ කාලය<br>ජල අවශෝෂණ ශීඝ්‍රතාව = වේගය × කේශික නළයේ හරස්කඩ වර්ගඵලය (මෙහි විෂ්කම්භය " + BORE22 + " mm)</p>" +
      "<h4>සටහන</h4><p>පානමානයෙන් කෙළින් ම මැනෙන්නේ ජල අවශෝෂණ ශීඝ්‍රතාවයි. අවශෝෂණය කරන ජලයෙන් ඉතා කුඩා කොටසක් ප්‍රභාසංශ්ලේෂණයට හා ශූනතාව පවත්වා ගැනීමට යෙදෙන බැවින්, එය උත්ස්වේදන ශීඝ්‍රතාවට ආසන්න වශයෙන් සමාන යැයි සැලකේ.</p>";
  }
})();
