/* Lumen Practicals · Chemistry · Experiments 3, 4 and 12 (NIE A/L Chemistry Practical Handbook)
    3: Identifying laboratory glassware; using a four beam balance (zeroing, sliders, known masses).
    4: Preparing 250 cm³ of 1 mol dm⁻³ Na₂CO₃ with a four beam balance and a volumetric flask.
   12: Nitrogen in air: Mg burned in a covered crucible gives Mg₃N₂; water/Nessler's reagent shows NH₃.
   Exports PX.beamBalance. Uses PX.chemBench (px-chem2.js), PX.labKit (px-chem6.js), PX.titKit (px-chem8.js). */
(function () {
  "use strict";
  const PX = window.PX;
  const on = (pane, id, fn) => { const b = pane.querySelector(id); if (b) b.onclick = fn; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const camSet = (st, V) => { const o = st.orbit; o.minDist = 8; o.maxDist = 170; o.panLimit = 40; Object.assign(o, V); o.target.copy(V.target); o.apply(); st.panCenter = V.target.clone(); };
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) රසායන විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';

  /* ---------- the four beam balance: a 3D model and a large 2D view of the beams ---------- */
  const BEAMS = [{ max: 200, step: 100, name: "100 g දණ්ඩ" }, { max: 100, step: 10, name: "10 g දණ්ඩ" }, { max: 10, step: 1, name: "1 g දණ්ඩ" }, { max: 1, step: .01, name: "0.01 g දණ්ඩ" }];
  function beamBalance(B, x, z, zeroErr) {
    const T = B.T, st = B.st;
    const g = new T.Group(); g.position.set(x, 0, z); B.scene.add(g);
    const base = new T.Mesh(new T.BoxGeometry(22, 1.6, 8), new T.MeshStandardMaterial({ color: 0x3a3f47, roughness: .5 })); base.position.set(2, .8, 0); g.add(base);
    const post = new T.Mesh(new T.BoxGeometry(1.4, 5, 1.4), new T.MeshStandardMaterial({ color: 0x9aa3ad, metalness: .7, roughness: .3 })); post.position.set(-6, 4, 0); g.add(post);
    const pan = new T.Mesh(new T.CylinderGeometry(4.2, 4.2, .3, 36), new T.MeshStandardMaterial({ color: 0xc8ccd2, metalness: .85, roughness: .25 })); pan.position.set(-6, 6.7, 0); g.add(pan);
    const beamG = new T.Group(); beamG.position.set(4, 4.6, 0); g.add(beamG);
    const bm = new T.MeshStandardMaterial({ color: 0xd9dde2, metalness: .6, roughness: .35 }), rm = new T.MeshStandardMaterial({ color: 0x1f2937, roughness: .5 });
    const riders = BEAMS.map((b, i) => { const beam = new T.Mesh(new T.BoxGeometry(16, .5, .5), bm); beam.position.set(0, -i * .25, 2.6 - i * 1.6); beamG.add(beam); const r = new T.Mesh(new T.BoxGeometry(.6, .9, .7), rm); r.position.copy(beam.position); r.position.y += .4; beamG.add(r); return r; });
    const ptr = new T.Mesh(new T.BoxGeometry(.2, 2.2, .2), new T.MeshBasicMaterial({ color: 0xd62828 })); ptr.position.set(12.4, 5.2, 2); g.add(ptr);
    const zm = new T.Mesh(new T.BoxGeometry(.6, 2.6, .1), new T.MeshStandardMaterial({ color: 0xf4f4f0 })); zm.position.set(12.8, 5.2, 2); g.add(zm);
    st.label("සිවු දඬු තුලාව", new T.Vector3(x + 2, 9, z + 3), "tag");
    const bb = {
      g, panTop: new T.Vector3(x - 6, 6.9, z), pos: [0, 0, 0, 0], adj: 0, load: 0, zero: zeroErr || 0,
      sum: () => bb.pos[0] + bb.pos[1] + bb.pos[2] + Math.round(bb.pos[3] * 100) / 100,
      diff: () => bb.load + bb.zero + bb.adj - bb.sum(),             // > 0: the pan side is heavier, the pointer rises
      balanced: () => Math.abs(bb.diff()) < .006,
      tilt: () => Math.max(-1, Math.min(1, bb.diff() / .08)),
      vis() {
        bb.pos.forEach((p, i) => { riders[i].position.x = -7.5 + p / BEAMS[i].max * 15; });
        const t = bb.tilt(); beamG.rotation.z = -t * .05; ptr.position.y = 5.2 + t * 1; pan.position.y = 6.7 - t * .25; st.invalidate();
      },
      draw(cv) {
        if (!cv) return; const c = cv.getContext("2d"), W = cv.width, H = cv.height; c.clearRect(0, 0, W, H);
        c.fillStyle = "#f7f8fa"; c.fillRect(0, 0, W, H);
        const x0 = 40, x1 = W - 150;
        BEAMS.forEach((b, i) => {
          const y = 34 + i * 62; c.fillStyle = "#c9ced6"; c.fillRect(x0, y, x1 - x0, 18); c.strokeStyle = "#333"; c.lineWidth = 1.5; c.strokeRect(x0, y, x1 - x0, 18);
          c.fillStyle = "#111"; c.font = "bold 15px sans-serif"; c.textAlign = "center";
          const n = b.max / b.step, maj = i === 3 ? 10 : 1;
          for (let k = 0; k <= n; k++) { const xx = x0 + k / n * (x1 - x0), big = k % maj === 0; c.fillRect(xx - 1, y + (big ? 0 : 10), 2, big ? 18 : 8); if (big) c.fillText(String(Math.round(k * b.step * 100) / 100), xx, y - 4); }
          const rx = x0 + bb.pos[i] / b.max * (x1 - x0); c.fillStyle = "#1c7ed6"; c.beginPath(); c.moveTo(rx - 11, y + 32); c.lineTo(rx + 11, y + 32); c.lineTo(rx + 7, y + 20); c.lineTo(rx, y + 9); c.lineTo(rx - 7, y + 20); c.closePath(); c.fill();
          c.fillStyle = "#555"; c.font = "13px sans-serif"; c.textAlign = "left"; c.fillText(b.name, x1 + 10, y + 14);
        });
        // the pointer and the zero mark
        const px = W - 40, py = H / 2; c.strokeStyle = "#333"; c.lineWidth = 2; c.strokeRect(px - 22, py - 90, 44, 180);
        c.fillStyle = "#111"; c.fillRect(px - 22, py - 1.5, 44, 3); c.font = "bold 14px sans-serif"; c.textAlign = "center"; c.fillText("0", px - 34, py + 5);
        const t = bb.tilt(); c.fillStyle = "#d62828"; c.beginPath(); c.moveTo(px - 18, py - t * 80); c.lineTo(px + 18, py - t * 80 - 7); c.lineTo(px + 18, py - t * 80 + 7); c.closePath(); c.fill();
      },
      ui(withZero) {
        return '<canvas id="pxBeam" class="px-scale" width="760" height="270"></canvas>' +
          BEAMS.map((b, i) => '<div class="px-row"><button type="button" class="px-btn wide" data-bm="' + i + '" data-d="-1">◀ ' + b.name + '</button><button type="button" class="px-btn wide" data-bm="' + i + '" data-d="1">' + b.name + " ▶</button></div>").join("") +
          (withZero ? '<div class="px-row"><button type="button" class="px-btn wide" data-z="-1">⟲ ශුන්‍ය සීරුමාරු ඉස්කුරුප්පුව</button><button type="button" class="px-btn wide" data-z="1">ශුන්‍ය සීරුමාරු ඉස්කුරුප්පුව ⟳</button></div>' : "") +
          '<div class="px-readout"><div><small>දඬු පාඨාංක</small><b id="pxBsum">' + bb.pos.map((p, i) => i === 3 ? p.toFixed(2) : p).join(" + ") + " = " + bb.sum().toFixed(2) + ' g</b></div><div><small>දර්ශකය</small><b id="pxBptr">' + (bb.balanced() ? "ශුන්‍යයේ" : bb.diff() > 0 ? "ඉහළට" : "පහළට") + "</b></div></div>";
      },
      wire(pane, changed) {
        const upd = () => { bb.vis(); bb.draw(pane.querySelector("#pxBeam")); const s = pane.querySelector("#pxBsum"); if (s) s.textContent = bb.pos.map((p, i) => i === 3 ? p.toFixed(2) : p).join(" + ") + " = " + bb.sum().toFixed(2) + " g"; const p = pane.querySelector("#pxBptr"); if (p) p.textContent = bb.balanced() ? "ශුන්‍යයේ" : bb.diff() > 0 ? "ඉහළට" : "පහළට"; changed && changed(); };
        pane.querySelectorAll("[data-bm]").forEach(b => b.onclick = () => { const i = +b.dataset.bm, d = +b.dataset.d, s = BEAMS[i]; bb.pos[i] = Math.max(0, Math.min(s.max, Math.round((bb.pos[i] + d * s.step) * 100) / 100)); upd(); });
        pane.querySelectorAll("[data-z]").forEach(b => b.onclick = () => { bb.adj = Math.round((bb.adj + +b.dataset.z * .01) * 100) / 100; upd(); });
        upd();
      },
      reset() { bb.pos = [0, 0, 0, 0]; bb.vis(); }
    };
    bb.vis();
    return bb;
  }
  PX.beamBalance = beamBalance;

  /* ============================================================
     3 Glassware and the four beam balance
     ============================================================ */
  PX.register({ id: "glass3", guide: guide3, build: build3 });
  // [name, purpose, precaution]
  const GW = [
    ["පරීක්ෂා නළය", "කුඩා ප්‍රමාණවලින් ප්‍රතික්‍රියා / පරීක්ෂා සිදු කිරීමට", "රත් කරන විට කට තමා දෙසට හෝ අන් අය දෙසට හරවා නොතබන්න"],
    ["තාපාංක නළය", "ද්‍රව හා ඝන ද්‍රව්‍ය දැඩි ලෙස රත් කිරීමට", "දැල්ල තුළ කරකවමින් රත් කරන්න; ¼ කට වඩා නොපුරවන්න"],
    ["බීකරය", "ද්‍රාවණ මිශ්‍ර කිරීමට, රත් කිරීමට, රඳවා තබා ගැනීමට (ආසන්න පරිමා)", "පරිමා සලකුණු නිවැරදි මිනුම් සඳහා නොවේ; කම්බි දැලක් මත රත් කරන්න"],
    ["කේතු ප්ලාස්කුව", "කලතන විට ඉසීම අඩු වන සේ ද්‍රාවණ මිශ්‍ර කිරීමට, අනුමාපනයට", "පතුලේ ඉරිතැලීම් පරීක්ෂා කරන්න"],
    ["පරිමාමිතික ෆ්ලාස්කුව", "නිශ්චිත පරිමාවක සම්මත ද්‍රාවණ සෑදීමට", "රත් නොකරන්න; උදුනක වියළා නොගන්න (ක්‍රමාංකනය වෙනස් වේ)"],
    ["වට පතුල් ප්ලාස්කුව", "ඒකාකාරව රත් කිරීමට, ආසවනය හා පසු වැගිරීම", "ආධාරකයක රඳවා රත් කරන්න; තනිව තැබිය නොහැක"],
    ["පැතලි පතුල් ප්ලාස්කුව", "ද්‍රව රඳවා තබා ගැනීමට, වායු නිෂ්පාදනයට", "අධික රත් කිරීම වළක්වන්න"],
    ["මිනුම් සිලින්ඩරය", "ද්‍රව පරිමා ආසන්න වශයෙන් මැනීමට", "මාවකයේ පතුල ඇස් මට්ටමින් කියවන්න; රත් නොකරන්න"],
    ["පිපෙට්ටුව", "නිශ්චිත පරිමාවක් නිවැරදිව මාරු කිරීමට", "පිපෙට්ටු පිරවුමක් භාවිත කරන්න; කටින් උරා නොගන්න"],
    ["බියුරෙට්ටුව", "අනුමාපනයේ දී එක් කළ පරිමාව නිවැරදිව මැනීමට", "කරාමයට පහළ වායු බුබුළු ඉවත් කරන්න; ද්‍රාවණයෙන් සෝදා ගන්න"],
    ["පුනීලය", "ද්‍රව හා ඝන ද්‍රව්‍ය පටු කටක් ඇති භාජනවලට මාරු කිරීමට, පෙරීමට", "පුනීලය භාජනයේ කට තදින් වසා නොතබන්න (වාතයට යාමට ඉඩ තබන්න)"],
    ["ඔරලෝසු වීදුරුව", "ඝන ද්‍රව්‍ය කිරීමට, බීකර වැසීමට, කුඩා ප්‍රමාණ වාෂ්ප කිරීමට", "දැඩි ලෙස සෘජුව රත් නොකරන්න"],
    ["පෙට්‍රි දීසිය", "කුඩා ප්‍රමාණ ඝන / ද්‍රව නිරීක්ෂණයට, ක්ෂුද්‍ර ජීවී වගාවට", "පිරිසිදුව හා වසා තබා ගන්න"],
    ["සෝදන බෝතලය", "ආසුත ජලයෙන් සේදීමට, සලකුණට ජලය එක් කිරීමට", "ආසුත ජලය පමණක් පුරවන්න; ලේබල් කරන්න"],
    ["බිංදු පෙරනය", "ද්‍රව බිංදුවෙන් බිංදුව එක් කිරීමට", "ප්‍රතිකාරක දූෂණය වැළැක්වීමට වෙන් වෙන්ව භාවිත කරන්න"],
    ["පියන සහිත මූෂාව", "ඝන ද්‍රව්‍ය ඉහළ උෂ්ණත්වවලට රත් කිරීමට", "අඬුවකින් හසුරුවන්න; රත් වූ මූෂාව තෙත් පෘෂ්ඨ මත නොතබන්න"],
    ["ලීබිග් සංඝනකය", "ආසවනයේ දී වාෂ්ප සිසිල් කර ද්‍රව බවට පත් කිරීමට", "සිසිල් ජලය පහළ ආදාරයෙන් ඇතුළු කර ඉහළින් පිට කරන්න"],
    ["ඇබය සහිත බෝතලය (ප්‍රතිකාරක බෝතලය)", "ප්‍රතිකාරක ගබඩා කිරීමට", "ලේබල් කරන්න; ඇබය මේසය මත උඩු යටිකුරු කර තබන්න"]
  ];
  function glassModels(B) {
    const T = B.T, gm = B.glassMat(.3), V = p => p.map(q => new T.Vector2(q[0], q[1]));
    const lathe = (p, m) => { const o = new T.Mesh(new T.LatheGeometry(V(p), 32), m || gm); o.renderOrder = 7; return o; };
    const grp = (...o) => { const g = new T.Group(); o.forEach(x => g.add(x)); return g; };
    const cyl = (r, h, m, y) => { const o = new T.Mesh(new T.CylinderGeometry(r, r, h, 20, 1, true), m || gm); o.position.y = y == null ? h / 2 : y; o.renderOrder = 7; return o; };
    const blue = new T.MeshStandardMaterial({ color: 0x1e40af, roughness: .4 }), white = new T.MeshStandardMaterial({ color: 0xf4f4f0, roughness: .6 }), rubber = new T.MeshStandardMaterial({ color: 0xd9822b, roughness: .6 }), poly = new T.MeshStandardMaterial({ color: 0xeef6fb, transparent: true, opacity: .8, roughness: .3 });
    return [
      () => lathe([[0, .05], [.5, .2], [.6, .6], [.6, 6], [.7, 6.1]]),
      () => lathe([[0, .05], [.8, .25], [.9, .8], [.9, 8], [1, 8.1]]),
      () => lathe([[0, .05], [2.2, .05], [2.3, .2], [2.3, 5], [2.6, 5.3]]),
      () => lathe([[0, .05], [2.6, .05], [2.8, .4], [.8, 5.2], [.8, 6.8], [1, 7]]),
      () => lathe([[0, .05], [2, .05], [2.3, .9], [2, 2.8], [.45, 4.2], [.45, 9.5], [.6, 9.7]]),
      () => { const g = lathe([[0, .05], [1.2, .4], [2.2, 1.8], [2, 3.2], [.6, 4.4], [.6, 7], [.8, 7.2]]); return g; },
      () => lathe([[0, .05], [1.9, .05], [2.3, 1], [2, 3], [.6, 4.4], [.6, 7], [.8, 7.2]]),
      () => grp(lathe([[0, .05], [1.4, .05], [1.4, .3], [.6, .4], [.6, 9], [.75, 9.2]]), (() => { const s = new T.Mesh(new T.BoxGeometry(.05, 7, .4), new T.MeshBasicMaterial({ color: 0x223 })); s.position.set(.62, 5, 0); return s; })()),
      () => grp(lathe([[0, 0], [.08, .1], [.1, 3], [.5, 3.6], [.5, 5.2], [.1, 5.8], [.1, 10]])),
      () => grp(cyl(.3, 10, gm, 6), (() => { const t = new T.Mesh(new T.BoxGeometry(.9, .2, .2), blue); t.position.y = .8; return t; })(), lathe([[0, 0], [.05, .1], [.3, 1]])),
      () => lathe([[.15, 0], [.18, 2], [2.2, 4.5], [2.3, 4.6]]),
      () => { const o = new T.Mesh(new T.SphereGeometry(3, 24, 8, 0, Math.PI * 2, Math.PI * .82, Math.PI * .18), gm); o.position.y = 3; o.renderOrder = 7; return o; },
      () => grp(lathe([[0, .02], [2.4, .02], [2.4, .6]]), (() => { const l = lathe([[0, .7], [2.55, .7], [2.55, .45]]); return l; })()),
      () => grp(lathe([[0, .05], [1.6, .05], [1.7, .4], [1.7, 4.8], [.5, 5.6], [.5, 6]], poly), (() => { const t = new T.Mesh(new T.CylinderGeometry(.12, .12, 3, 8), poly); t.position.set(.9, 6.4, 0); t.rotation.z = -1; return t; })()),
      () => grp(lathe([[0, 0], [.05, .1], [.12, 3.2], [.12, 3.4]]), (() => { const b = new T.Mesh(new T.SphereGeometry(.38, 14, 10), rubber); b.scale.y = 1.6; b.position.y = 4; return b; })()),
      () => grp(lathe([[0, .05], [.8, .05], [1.4, 1.8], [1.45, 1.9]], white), (() => { const l = lathe([[0, 2.15], [1.6, 2.05], [1.6, 1.9]], white); return l; })()),
      () => { const g = grp(cyl(.6, 11, gm, 0), cyl(.25, 13, gm, 0)); g.rotation.z = Math.PI / 2 - .2; g.position.y = 3; const a = cyl(.12, 1.2, gm, 0); a.position.set(3, -.2, 0); g.add(a); return g; },
      () => grp(lathe([[0, .05], [1.5, .05], [1.6, .3], [1.6, 4], [.6, 5], [.6, 5.6]], new T.MeshPhysicalMaterial({ color: 0x9a6a2a, transparent: true, opacity: .6, roughness: .1 })), (() => { const s = lathe([[0, 6.4], [.65, 6.4], [.55, 5.3]], gm); return s; })())
    ];
  }
  function build3(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui;
    let d = PX.store.get("px-glass3", null);
    if (!d) { d = { z: (Math.random() < .5 ? -1 : 1) * (.04 + Math.round(rnd(0, 8)) / 100), obj: Math.round(rnd(31, 48) * 100) / 100 }; PX.store.set("px-glass3", d); }
    const shelf = new T.Group(); shelf.position.set(-6, 0, -6); B.scene.add(shelf);
    const mk = glassModels(B), items = [];
    mk.forEach((f, i) => { const o = f(), col = i % 9, row = Math.floor(i / 9); o.position.set(-24 + col * 6, 0, row * 9); shelf.add(o); items.push(o); });
    const marker = new T.Mesh(new T.ConeGeometry(.8, 1.6, 4), new T.MeshBasicMaterial({ color: 0xf08c00 })); marker.rotation.x = Math.PI; B.scene.add(marker);
    const bal = beamBalance(B, 26, 6, d.z);
    const mass = (m, c) => { const o = new T.Mesh(new T.CylinderGeometry(.6 + Math.cbrt(m) * .35, .6 + Math.cbrt(m) * .35, .8 + Math.cbrt(m) * .5, 18), new T.MeshStandardMaterial({ color: c || 0xc9a227, metalness: .9, roughness: .25 })); o.visible = false; B.scene.add(o); return o; };
    const MASSES = [[5, "5 g ස්කන්ධය", mass(5)], [10, "10 g ස්කන්ධය", mass(10)], [50, "50 g ස්කන්ධය", mass(50)], [d.obj, "කුඩා බීකරය", (() => { const o = mk[2](); o.scale.setScalar(.6); o.visible = false; B.scene.add(o); return o; })()]];
    const VIEWS = { shelf: { theta: 0, phi: 1.2, dist: st.camera.aspect < .9 ? 92 : 66, target: new T.Vector3(-6, 5, -2) }, bal: { theta: .1, phi: 1.15, dist: st.camera.aspect < .9 ? 46 : 34, target: new T.Vector3(28, 5, 6) } };
    camSet(st, VIEWS.shelf);
    ctx.views([["shelf", "වීදුරු භාණ්ඩ"], ["bal", "සිවු දඬු තුලාව"]], "shelf", k => st.fly(VIEWS[k]));
    const recG = PX.store.get("px-glass3-g", {}), recB = PX.store.get("px-glass3-b", {});
    const save = () => { PX.store.set("px-glass3-g", recG); PX.store.set("px-glass3-b", recB); };
    const S = { part: 0, i: 0, opts: [], wrong: 0, zeroed: false, m: 0 };
    const pick = () => { const left = GW.map((g, i) => i).filter(i => !recG[i]); if (!left.length) return; S.i = left[Math.floor(Math.random() * left.length)]; const o = [S.i]; while (o.length < 4) { const k = Math.floor(Math.random() * GW.length); if (!o.includes(k)) o.push(k); } S.opts = o.sort(() => Math.random() - .5); S.wrong = 0; };
    const mark = () => { const it = items[S.i], p = new T.Vector3(); it.getWorldPosition(p); marker.position.set(p.x, 12.5, p.z); marker.visible = S.part === 0 && Object.keys(recG).length < GW.length; items.forEach((o, k) => o.position.y = k === S.i && marker.visible ? 1 : 0); if (marker.visible && S.flyTo !== S.i) { S.flyTo = S.i; st.fly({ theta: 0, phi: 1.2, dist: st.camera.aspect < .9 ? 34 : 28, target: new T.Vector3(p.x, 4.5, p.z) }); } st.invalidate(); };
    st.tick(() => { if (marker.visible) { marker.rotation.y += .04; marker.position.y = 12.5 + Math.sin(performance.now() / 300) * .4; st.invalidate(); } return true; });
    function put(k) { MASSES.forEach((m, j) => { m[2].visible = j === k; if (j === k) { m[2].position.copy(bal.panTop); m[2].position.y += .4; } }); bal.load = k == null ? 0 : MASSES[k][0]; bal.vis(); }
    function tables() {
      const g = GW.map((x, i) => recG[i] ? "<tr><td>" + x[0] + "</td><td>" + x[1] + "</td><td>" + x[2] + "</td></tr>" : "").join("");
      const b = MASSES.map((m, i) => recB[i] ? "<tr><td>" + m[1] + "</td>" + recB[i].pos.map((p, k) => "<td>" + (k === 3 ? p.toFixed(2) : p) + "</td>").join("") + "<td>" + recB[i].sum.toFixed(2) + "</td></tr>" : "").join("");
      return '<div class="px-tbl"><h4>3.1 වීදුරු භාණ්ඩ (' + Object.keys(recG).length + " / " + GW.length + ')<button type="button" id="pxClear">මකන්න</button></h4>' + (g ? '<div class="px-tw"><table><thead><tr><th>භාණ්ඩය</th><th>අරමුණ</th><th>පූර්වෝපාය</th></tr></thead><tbody>' + g + "</tbody></table></div>" : '<div class="px-empty">සලකුණු කළ භාණ්ඩය හඳුනා ගන්න.</div>') + "</div>" +
        '<div class="px-tbl"><h4>3.2 සිවු දඬු තුලාව</h4>' + (b ? '<div class="px-tw"><table><thead><tr><th>වස්තුව</th><th>දණ්ඩ 1 (w₁) / g</th><th>දණ්ඩ 2 (w₂) / g</th><th>දණ්ඩ 3 (w₃) / g</th><th>දණ්ඩ 4 (w₄) / g</th><th>ස්කන්ධය (w₁ + w₂ + w₃ + w₄) / g</th></tr></thead><tbody>' + b + "</tbody></table></div>" : '<div class="px-empty">තුලාව ශුන්‍ය කර දන්නා ස්කන්ධ කිරන්න.</div>') + "</div>";
    }
    function render() {
      let h;
      const chips = '<div class="px-chips">' + ["3.1 වීදුරු භාණ්ඩ", "3.2 සිවු දඬු තුලාව"].map((t, i) => '<button type="button" class="px-chip" data-p="' + i + '" aria-pressed="' + (S.part === i) + '">' + t + "</button>").join("") + "</div>";
      if (S.part === 0) {
        const all = Object.keys(recG).length >= GW.length;
        h = ui.step(1, 2, "වීදුරු භාණ්ඩ හඳුනා ගැනීම", "විද්‍යාගාර අත්පොතේ හැඳින්වීම භාවිතයෙන් පහත වීදුරු භාණ්ඩ හඳුනා ගන්න. එක් එක් භාණ්ඩයේ භාවිතය හා පරීක්ෂණවල දී භාවිත කරන විට ගත යුතු පූර්වෝපායන් සාකච්ඡා කරන්න. (තැඹිලි ඊතලයෙන් සලකුණු කළ භාණ්ඩය කුමක් ද?)",
          chips + (all ? '<p class="px-tip">✓ සියලු භාණ්ඩ හඳුනා ගෙන ඇත.</p>' : '<div class="px-chips" style="flex-direction:column;align-items:stretch">' + S.opts.map(k => '<button type="button" class="px-chip" style="text-align:left" data-g="' + k + '">' + GW[k][0] + "</button>").join("") + "</div>"));
      } else {
        const st2 = !S.zeroed ? 0 : 1;
        h = ui.step(2, 2, st2 === 0 ? "තුලාව ශුන්‍ය කිරීම" : "ස්කන්ධ මැනීම",
          st2 === 0 ? "සිවු දඬු තුලාවේ කොටස් හඳුනා ගන්න. චලනය කළ හැකි ස්කන්ධ (සර්පණ) හතරම ‘ශුන්‍ය’ කියවන සේ තබන්න. තැටිය මත කිසිවක් නැති බවත් එය පිරිසිදු බවත් තහවුරු කරන්න. තුලාව ශුන්‍යය කියවයි දැයි බලන්න. එසේ නොවේ නම්, තුලාව ශුන්‍යය කියවන තෙක් ශුන්‍ය සීරුමාරු ඉස්කුරුප්පුව කරකවන්න."
            : "වස්තුව තැටිය මත තබන්න. විශාලතම සර්පණයේ සිට ආරම්භ කර සර්පණ චලනය කරන්න; සර්පණයක් චලනය කළ විට තුලාව ඇල වේ නම් එය පෙර ස්ථානයට ගෙන යන්න. ඊළඟ සර්පණය තුලාව ඇල වන තෙක් චලනය කර පෙර ස්ථානයට තබන්න. අවසාන සර්පණය තුලාව ශුන්‍යය කියවන තෙක් චලනය කරන්න. සර්පණ පාඨාංක එකතු කරන්න.",
          chips + (st2 === 1 ? '<div class="px-chips">' + MASSES.map((m, i) => '<button type="button" class="px-chip" data-w="' + i + '" aria-pressed="' + (bal.load === m[0]) + '">' + m[1] + (recB[i] ? " ✓" : "") + "</button>").join("") + "</div>" : "") +
          bal.ui(st2 === 0) + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxOk">' + (st2 === 0 ? "තුලාව ශුන්‍යය කියවයි" : "ස්කන්ධය සටහන් කරන්න") + "</button></div>");
      }
      ctx.pane.innerHTML = h + tables(); wire(); mark();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු සටහන් මකන්නද?")) { for (const k in recG) delete recG[k]; for (const k in recB) delete recB[k]; save(); ctx.results.clear(); pick(); render(); } });
      pane.querySelectorAll("[data-p]").forEach(b => b.onclick = () => { S.part = +b.dataset.p; S.flyTo = -1; st.fly(S.part ? VIEWS.bal : VIEWS.shelf); render(); });
      pane.querySelectorAll("[data-g]").forEach(b => b.onclick = () => {
        if (+b.dataset.g !== S.i) { S.wrong++; b.disabled = true; ctx.hint(S.wrong >= 2 ? "මෙය " + GW[S.i][0] + " යි." : "නැවත උත්සාහ කරන්න", 2600); if (S.wrong < 2) return; }
        recG[S.i] = 1; save(); ctx.results.add({ g: S.i, ts: Date.now() }); pick(); render();
      });
      pane.querySelectorAll("[data-w]").forEach(b => b.onclick = () => { put(+b.dataset.w); bal.reset(); render(); });
      if (S.part === 1) bal.wire(pane);
      on(pane, "#pxOk", () => {
        if (!S.zeroed) {
          if (bal.sum() !== 0) { ctx.hint("පළමුව සියලු සර්පණ ශුන්‍යයට ගෙන යන්න", 2400); return; }
          if (!bal.balanced()) { ctx.hint("දර්ශකය තවම ශුන්‍ය සලකුණේ නැත. ශුන්‍ය සීරුමාරු ඉස්කුරුප්පුව කරකවන්න.", 2800); return; }
          S.zeroed = true; put(0); render(); return;
        }
        const k = MASSES.findIndex(m => m[0] === bal.load);
        if (k < 0 || !bal.load) { ctx.hint("පළමුව වස්තුවක් තැටිය මත තබන්න", 2200); return; }
        if (!bal.balanced()) { ctx.hint("තුලාව තවම සමතුලිත නැත (දර්ශකය ශුන්‍යයේ නැත).", 2400); return; }
        recB[k] = { pos: bal.pos.slice(), sum: bal.sum() }; save(); ctx.results.add({ b: k, ts: Date.now() }); render();
      });
    }
    pick(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     4 Standard solution of Na₂CO₃
     ============================================================ */
  PX.register({ id: "std4", guide: guide4, build: build4 });
  function build4(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui, TK = PX.titKit;
    let d = PX.store.get("px-std4", null);
    if (!d) { d = { w: Math.round(rnd(17, 24) * 100) / 100 }; PX.store.set("px-std4", d); }
    const bal = beamBalance(B, -18, 4, 0); bal.adj = 0;
    const wg = new T.Mesh(new T.SphereGeometry(3.4, 28, 8, 0, Math.PI * 2, Math.PI * .84, Math.PI * .16), B.glassMat(.35)); wg.renderOrder = 7; B.scene.add(wg);
    const pile = new T.Mesh(new T.SphereGeometry(1.6, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: 0xf6f6f2, roughness: .95 })); B.scene.add(pile);
    const jar = new T.Mesh(new T.CylinderGeometry(2.4, 2.4, 6, 24), new T.MeshStandardMaterial({ color: 0xf2f2ee, transparent: true, opacity: .9, roughness: .4 })); jar.position.set(-30, 3, 10); B.scene.add(jar);
    st.label("Na₂CO₃(s)", new T.Vector3(-30, 8, 10), "tag");
    const vf = TK.volFlask(B, 6, 2, 250, "250 cm³ පරිමාමිතික ෆ්ලාස්කුව"); vf.mat.color.set(0xf4f8ff);
    const fun = new T.Mesh(new T.LatheGeometry([[.25, 0], [.3, 2], [2.4, 4.5], [2.5, 4.6]].map(p => new T.Vector2(p[0], p[1])), 28), B.glassMat(.35)); fun.renderOrder = 7; fun.visible = false; fun.position.set(6, 15.4, 2); B.scene.add(fun);
    const wb = new T.Mesh(new T.CylinderGeometry(1.6, 1.7, 5, 20), new T.MeshStandardMaterial({ color: 0xeef6fb, transparent: true, opacity: .8 })); wb.position.set(18, 2.5, 8); B.scene.add(wb); st.label("සෝදන බෝතලය", new T.Vector3(18, 7, 8), "tag");
    const lbl = new T.Mesh(new T.PlaneGeometry(4, 2.4), new T.MeshBasicMaterial({ map: B.kit.canvasTex(256, 150, (g, w, h) => { g.fillStyle = "#fffdf2"; g.fillRect(0, 0, w, h); g.strokeStyle = "#333"; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); g.fillStyle = "#111"; g.font = "bold 30px sans-serif"; g.fillText("Na₂CO₃", 14, 42); g.font = "24px sans-serif"; g.fillText("1.00 mol dm⁻³", 14, 82); g.fillText(new Date().toISOString().slice(0, 10), 14, 122); }) })); lbl.position.set(6, 3.4, 2 + 3.95); lbl.visible = false; B.scene.add(lbl);
    const VIEWS = { all: { theta: -.1, phi: 1.15, dist: st.camera.aspect < .9 ? 88 : 64, target: new T.Vector3(-6, 8, 4) }, bal: { theta: .1, phi: 1.15, dist: st.camera.aspect < .9 ? 46 : 34, target: new T.Vector3(-16, 5, 4) }, flask: { theta: 0, phi: 1.35, dist: 28, target: new T.Vector3(6, 10, 2) } };
    camSet(st, VIEWS.all);
    ctx.views([["all", "සියල්ල"], ["bal", "තුලාව"], ["flask", "ෆ්ලාස්කුව"]], "all", k => st.fly(VIEWS[k]));
    const S = { step: 1, salt: 0, busy: false, calc: null };
    const onPan = () => { wg.position.copy(bal.panTop); wg.position.y += 3.4 * Math.cos(Math.PI * .84) * -1 - 2.75; pile.position.copy(bal.panTop); pile.position.y += .25; const k = Math.min(1.2, S.salt / 26.5); pile.visible = S.salt > .05; pile.scale.set(.4 + .8 * Math.cbrt(k), .5 * Math.cbrt(k) + .05, .4 + .8 * Math.cbrt(k)); bal.load = d.w + S.salt; bal.vis(); st.invalidate(); };
    const target = () => Math.round((26.5 + d.w) * 100) / 100;
    function render() {
      let h; const TOT = 6, b = S.busy ? " disabled" : "";
      if (S.step === 1) h = ui.step(1, TOT, "අවශ්‍ය ස්කන්ධය ගණනය කිරීම", "1 mol dm⁻³ Na₂CO₃ ද්‍රාවණ 250 cm³ සාදන්න. එම පරිමාවේ ඇති Na₂CO₃ ප්‍රමාණය හා ස්කන්ධය ගණනය කරන්න (Na₂CO₃ = 106 g mol⁻¹).",
        '<label class="px-in-row"><span>Na₂CO₃ ස්කන්ධය / g</span><input id="pxM" class="px-in" type="number" step="0.1" inputmode="decimal"></label><div class="px-row"><button type="button" class="px-btn pri wide" id="pxCk">පරීක්ෂා කරන්න</button></div>');
      else if (S.step === 2) h = ui.step(2, TOT, "ඔරලෝසු වීදුරුව කිරීම", "ඔරලෝසු වීදුරුව සිවු දඬු තුලාවේ තැටිය මත තබා කිරන්න. එය w g යැයි සිතන්න. සර්පණ චලනය කර තුලාව සමතුලිත කරන්න.",
        bal.ui(false) + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxW1">w සටහන් කරන්න</button></div>');
      else if (S.step === 3) h = ui.step(3, TOT, "Na₂CO₃ 26.5 g කිරීම", "සර්පණ (26.5 + w) g = " + target().toFixed(2) + " g ලෙස සකසන්න. එවිට තුලාවේ අග ශුන්‍යයට පහළින් පවතී. තුලාව ශුන්‍යය කියවන තෙක් ඔරලෝසු වීදුරුවට ඝන Na₂CO₃ එක් කරන්න. එවිට ඔරලෝසු වීදුරුවේ Na₂CO₃ 26.5 g ඇත.",
        bal.ui(false) + '<div class="px-row"><button type="button" class="px-btn wide" id="pxBig"' + b + '>හැන්දකින් එක් කරන්න</button><button type="button" class="px-btn wide" id="pxSmall"' + b + '>ස්වල්පයක් එක් කරන්න</button></div><div class="px-row"><button type="button" class="px-btn wide" id="pxPinch"' + b + '>ඉතා ස්වල්පයක්</button><button type="button" class="px-btn wide" id="pxOut"' + b + '>ස්වල්පයක් ඉවත් කරන්න</button></div><div class="px-row"><button type="button" class="px-btn pri wide" id="pxW2"' + b + ">ශුන්‍යයයි — 26.5 g ඇත</button></div>");
      else if (S.step === 4) h = ui.step(4, TOT, "ෆ්ලාස්කුවට මාරු කිරීම හා දිය කිරීම", "250 cm³ පරිමාමිතික ෆ්ලාස්කුව මත පුනීලය තබා Na₂CO₃ සාම්පලය එක් කරන්න. සෝදන බෝතලයෙන් ආසුත ජලයෙන් ඔරලෝසු වීදුරුව සෝදන්න. පුනීලය ආසුත ජලයෙන් සෝදන්න. පුනීලය ඉවත් කර ඇබය දමා Na₂CO₃ දිය වන තෙක් ෆ්ලාස්කුව සොලවන්න.",
        '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxTr"' + b + ">මාරු කර, සෝදා, සොලවා දිය කරන්න</button></div>");
      else if (S.step === 5) h = ui.step(5, TOT, "250 cm³ සලකුණ දක්වා", "250 cm³ සලකුණ දක්වා ආසුත ජලය ප්‍රවේශමෙන් එක් කරන්න. අවසාන පරිමාව සීරුමාරු කිරීමට බිංදු පෙරනයක් හෝ වීදුරු නළයක් භාවිත කරන්න. ඉන් පසු ඇබය දමා හොඳින් මිශ්‍ර කරන්න.",
        '<div class="px-readout" id="pxVf"><div><small>ෆ්ලාස්කුවේ පරිමාව</small><b>' + vf.state() + '</b></div></div><div class="px-row"><button type="button" class="px-btn wide" id="pxWf"' + b + '>ආසුත ජලය වත් කරන්න</button><button type="button" class="px-btn wide" id="pxWd"' + b + '>බිංදුවක් එක් කරන්න</button></div><div class="px-row"><button type="button" class="px-btn pri wide" id="pxMix"' + b + ">ඇබය දමා උඩු යටිකුරු කරමින් මිශ්‍ර කරන්න</button></div>");
      else h = ui.step(6, TOT, "ලේබල් කිරීම", "ද්‍රාවණය ලේබල් කරන්න. ලේබලයේ ද්‍රාවණයේ නම, සාන්ද්‍රණය හා ද්‍රාවණය පිළියෙල කළ දිනය සඳහන් කරන්න.",
        lbl.visible ? '<p class="px-tip">✓ 1.00 mol dm⁻³ Na₂CO₃ සම්මත ද්‍රාවණ 250 cm³ සකස් කර ලේබල් කර ඇත.</p><div class="px-row"><button type="button" class="px-btn wide" id="pxAgain">නැවත කරන්න</button></div>' : '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxLbl">ලේබලය අලවන්න</button></div>');
      const calc = S.step > 1 ? '<div class="px-calc">Na₂CO₃ ප්‍රමාණය = 1 mol dm⁻³ × 250 cm³ / 1000 cm³ dm⁻³ = 0.25 mol<br>Na₂CO₃ ස්කන්ධය = 106 g mol⁻¹ × 0.25 mol = <b class="px-good">26.5 g</b>' + (S.w != null ? "<br>ඔරලෝසු වීදුරුව w = " + S.w.toFixed(2) + " g ⇒ සර්පණ (26.5 + w) = " + target().toFixed(2) + " g" : "") + "</div>" : "";
      ctx.pane.innerHTML = h + calc; wire();
    }
    const rdVf = () => { const r = ctx.pane.querySelector("#pxVf"); if (r) r.innerHTML = '<div><small>ෆ්ලාස්කුවේ පරිමාව</small><b>' + vf.state() + "</b></div>"; };
    function wire() {
      const pane = ctx.pane;
      if (S.step === 2 || S.step === 3) bal.wire(pane);
      on(pane, "#pxCk", () => { const v = parseFloat((pane.querySelector("#pxM").value || "").replace(",", ".")); if (Math.abs(v - 26.5) > .05) { ctx.hint("නැවත ගණනය කරන්න: n = c × V, m = n × M", 2800); return; } S.step = 2; onPan(); st.fly(VIEWS.bal); render(); });
      on(pane, "#pxW1", () => { if (!bal.balanced()) { ctx.hint("තුලාව තවම සමතුලිත නැත", 2200); return; } S.w = bal.sum(); S.step = 3; render(); });
      const add = async g => { if (Math.abs(bal.sum() - target()) > .001) { ctx.hint("පළමුව සර්පණ " + target().toFixed(2) + " g ලෙස සකසන්න", 2600); return; } S.busy = true; render(); const s0 = S.salt; await st.tween(500, k => { S.salt = Math.max(0, s0 + g * k); onPan(); }); S.busy = false; render(); };
      on(pane, "#pxBig", () => add(rnd(4, 7))); on(pane, "#pxSmall", () => add(rnd(.4, .9))); on(pane, "#pxPinch", () => add(Math.round(rnd(.02, .05) * 100) / 100)); on(pane, "#pxOut", () => add(-rnd(.1, .4)));
      on(pane, "#pxW2", () => { if (!bal.balanced()) { ctx.hint(bal.diff() > 0 ? "Na₂CO₃ වැඩියි (දර්ශකය ඉහළට). ස්වල්පයක් ඉවත් කරන්න." : "තවම ශුන්‍යයට පහළින් ය. Na₂CO₃ එක් කරන්න.", 2800); return; } S.step = 4; st.fly(VIEWS.all); render(); });
      on(pane, "#pxTr", async () => {
        S.busy = true; render(); fun.visible = true;
        const from = wg.position.clone(), to = new T.Vector3(6, 21, 2);
        await st.tween(1100, k => { wg.position.lerpVectors(from, to, k); wg.position.y += Math.sin(k * Math.PI) * 6; pile.position.copy(wg.position); pile.position.y += 3; wg.rotation.z = k * .8; pile.rotation.z = k * .8; });
        await st.tween(700, k => { pile.scale.multiplyScalar(.9); if (k > .9) pile.visible = false; });
        vf.salt = true; vf.dissolved = 0; vf.vis();
        await st.tween(1200, k => { vf.vol = 60 * k; vf.vis(); });
        wg.visible = false; fun.visible = false;
        await st.tween(1600, k => { vf.g.rotation.y = Math.sin(k * Math.PI * 6) * .3; vf.dissolved = k; vf.vis(); }); vf.g.rotation.y = 0;
        S.busy = false; S.step = 5; st.fly(VIEWS.flask); render();
      });
      on(pane, "#pxWf", async () => { if (vf.vol > 245) { ctx.hint("සලකුණට ඉතා ආසන්නයි. දැන් බිංදු පෙරනයෙන් එක් කරන්න.", 2400); return; } S.busy = true; render(); const v0 = vf.vol, a = 244 + rnd(0, 1) - v0; await st.tween(1400, k => { vf.vol = v0 + a * k; vf.vis(); }); S.busy = false; render(); });
      on(pane, "#pxWd", () => { vf.vol = Math.round((vf.vol + .05) * 100) / 100; vf.vis(); rdVf(); if (vf.vol > 250.125) ctx.hint("සලකුණ ඉක්මවා ගොස් ඇත. ද්‍රාවණය 1.00 mol dm⁻³ නොවේ; නැවත සකස් කළ යුතු ය.", 3200); });
      on(pane, "#pxMix", async () => {
        if (vf.vol > 250.125) { ctx.hint("සලකුණ ඉක්මවූ නිසා ආරම්භයේ සිට නැවත කරන්න.", 2600); restart(); return; }
        if (vf.vol < 248.75) { ctx.hint("මාවකයේ පතුල සලකුණ මත වන තෙක් ජලය එක් කරන්න", 2400); return; }
        S.busy = true; render(); await st.tween(1600, k => { vf.g.rotation.z = Math.sin(k * Math.PI * 3) * Math.PI * .9; }); vf.g.rotation.z = 0;
        S.busy = false; S.step = 6; render();
      });
      on(pane, "#pxLbl", () => { lbl.visible = true; st.invalidate(); ctx.results.add({ ok: 1, ts: Date.now() }); render(); });
      on(pane, "#pxAgain", restart);
    }
    function restart() { S.step = 1; S.salt = 0; S.w = null; vf.vol = 0; vf.salt = false; vf.dissolved = 0; vf.vis(); lbl.visible = false; wg.visible = true; wg.rotation.z = 0; pile.rotation.z = 0; bal.reset(); onPan(); st.fly(VIEWS.all); render(); }
    onPan(); vf.vis(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     12 Nitrogen in air
     ============================================================ */
  PX.register({ id: "n2air12", guide: guide12, build: build12 });
  function build12(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui, L = PX.labKit(B), G = PX.glassware(B);
    const metal = new T.MeshStandardMaterial({ color: 0x6b7280, metalness: .7, roughness: .4 });
    const burn = L.burner(0, 0);
    // tripod, pipe clay triangle, crucible with lid
    for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3, l = new T.Mesh(new T.CylinderGeometry(.22, .22, 12.4, 8), metal); l.position.set(Math.cos(a) * 3.6, 6.1, Math.sin(a) * 3.6); l.rotation.set(Math.sin(a) * .12, 0, -Math.cos(a) * .12); B.scene.add(l); }
    const ring = new T.Mesh(new T.TorusGeometry(4, .25, 8, 30), metal); ring.rotation.x = Math.PI / 2; ring.position.y = 12.3; B.scene.add(ring);
    const tri = new T.Mesh(new T.TorusGeometry(2.4, .3, 6, 3), new T.MeshStandardMaterial({ color: 0xf0ead8, roughness: .9 })); tri.rotation.x = Math.PI / 2; tri.position.y = 12.6; B.scene.add(tri);
    const crM = new T.MeshStandardMaterial({ color: 0xf3f1ea, roughness: .6 });
    const cr = new T.Group(); cr.position.set(0, 11.2, 0); B.scene.add(cr);
    const body = new T.Mesh(new T.LatheGeometry([[0, .05], [1.3, .05], [2.6, 3.2], [2.7, 3.3]].map(p => new T.Vector2(p[0], p[1])), 32), crM); cr.add(body);
    const lid = new T.Mesh(new T.LatheGeometry([[0, 3.75], [.3, 3.75], [.3, 3.55], [2.9, 3.35], [2.9, 3.15], [2.4, 3.2]].map(p => new T.Vector2(p[0], p[1])), 32), crM); cr.add(lid);
    const glowM = new T.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0 }); const glow = new T.Mesh(new T.LatheGeometry([[1.32, .1], [2.62, 3.25]].map(p => new T.Vector2(p[0], p[1])), 32), glowM); cr.add(glow);
    const resM = new T.MeshStandardMaterial({ color: 0xc8ccd2, metalness: .7, roughness: .3 });
    const res = new T.Mesh(new T.SphereGeometry(1.4, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), resM); res.scale.y = .35; res.position.y = .6; res.visible = false; cr.add(res);
    const strip = new T.Mesh(new T.BoxGeometry(6, .06, .6), new T.MeshStandardMaterial({ color: 0x8d8f86, metalness: .6, roughness: .5 })); strip.position.set(-14, 9, 6); B.scene.add(strip);
    st.label("Mg පටිය", new T.Vector3(-14, 11, 6), "tag");
    const paper = new T.Mesh(new T.BoxGeometry(1.6, 2.6, .06), new T.MeshStandardMaterial({ color: 0xe03131, roughness: .9 })); paper.visible = false; B.scene.add(paper);
    const steam = new T.Mesh(new T.ConeGeometry(1.6, 5, 16, 1, true), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); steam.position.set(0, 17.5, 0); steam.rotation.x = Math.PI; B.scene.add(steam);
    const drop = G.dropper(0xfbf7d8);
    const VIEWS = { all: { theta: .1, phi: 1.15, dist: st.camera.aspect < .9 ? 64 : 48, target: new T.Vector3(-4, 10, 2) }, cr: { theta: 0, phi: .75, dist: 16, target: new T.Vector3(0, 13, 0) } };
    camSet(st, VIEWS.all);
    ctx.views([["all", "සියල්ල"], ["cr", "මූෂාව තුළ"]], "all", k => st.fly(VIEWS[k]));
    const rec = PX.store.get("px-n2air12", {}); const save = () => PX.store.set("px-n2air12", rec);
    const S = { step: 1, busy: false, wrong: 0 };
    const Q = [{ q: "අවක්ෂේපයට ජලීය නෙස්ලර් ප්‍රතිකාරකය එක් කළ විට නිරීක්ෂණය වන වර්ණ වෙනස කුමක් ද?", o: ["ලා කහ සිට දුඹුරු (තද දුඹුරු)", "අවර්ණ සිට නිල්", "රෝස සිට අවර්ණ", "වෙනසක් නැත"], a: 0 },
      { q: "ඉහත ප්‍රතිඵල මත පිට වූ වායුව හඳුනා ගන්න.", o: ["ඔක්සිජන් (O₂)", "හයිඩ්‍රජන් (H₂)", "ඇමෝනියා (NH₃) — එනම් Mg₃N₂ සෑදී ඇත; එබැවින් වාතයේ N₂ ඇත", "කාබන් ඩයොක්සයිඩ් (CO₂)"], a: 2 }];
    function render() {
      let h; const TOT = 6, b = S.busy ? " disabled" : "";
      const btn = (id, t) => '<div class="px-row"><button type="button" class="px-btn pri wide" id="' + id + '"' + b + ">" + t + "</button></div>";
      if (S.step === 1) h = ui.step(1, TOT, "Mg පටිය පිරිසිදු කිරීම", "Mg පටියක් වැලි කඩදාසියකින් පිරිසිදු කරන්න.", btn("pxSand", "වැලි කඩදාසියෙන් අතුල්ලන්න"));
      else if (S.step === 2) h = ui.step(2, TOT, "කැබලිවලට කැපීම", "එය ඉතා කුඩා කැබලිවලට කපා මූෂාවට දමන්න. පියනෙන් වසන්න.", btn("pxCut", "කපා මූෂාවට දමා පියන වසන්න"));
      else if (S.step === 3) h = ui.step(3, TOT, "රත් කිරීම", "පියනෙන් වැසූ මූෂාව පැය ½ ක් පමණ රත් කරන්න. රත් කරන අතරතුර පියන විවෘත නොකරන්න. දැවෙන Mg සහිත මූෂාව දෙස කිසිවිටෙක සෘජුව නොබලන්න.", btn("pxHeat", "පැය ½ ක් රත් කරන්න (කාලය වේගවත් කර ඇත)"));
      else if (S.step === 4) h = ui.step(4, TOT, "සිසිල් කිරීම", "මූෂාව කාමර උෂ්ණත්වයට සිසිල් වීමට ඉඩ හරින්න. පියන ඉවත් කර ඉතිරි වූ ද්‍රව්‍යය නිරීක්ෂණය කරන්න.", btn("pxCool", "සිසිල් කර පියන ඉවත් කරන්න"));
      else if (S.step === 5) h = ui.step(5, TOT, "නෙස්ලර් ප්‍රතිකාරකය", "සුදු අවශේෂයට ජලීය නෙස්ලර් ප්‍රතිකාරකය ස්වල්පයක් එක් කර ද්‍රාවණයේ ඕනෑම වර්ණ වෙනසක් නිරීක්ෂණය කරන්න. පිට වන වායුවට තෙත් රතු ලිට්මස් පත්‍රයක් ද අල්ලන්න.", btn("pxNes", "නෙස්ලර් ප්‍රතිකාරකය එක් කර තෙත් රතු ලිට්මස් අල්ලන්න"));
      else { const k = rec.q0 ? (rec.q1 ? 2 : 1) : 0;
        h = ui.step(6, TOT, "ප්‍රතිඵල", k < 2 ? Q[k].q : "✓ 3Mg + N₂ → Mg₃N₂;  Mg₃N₂ + 6H₂O → 3Mg(OH)₂ + 2NH₃. NH₃ නෙස්ලර් ප්‍රතිකාරකය සමඟ දුඹුරු පැහැයක් ද, තෙත් රතු ලිට්මස් නිල් පැහැයක් ද ලබා දෙයි. එබැවින් වාතයේ නයිට්‍රජන් ඇත.",
          k < 2 ? '<div class="px-chips" style="flex-direction:column;align-items:stretch">' + Q[k].o.map((o, i) => '<button type="button" class="px-chip" style="text-align:left" data-q="' + i + '">' + o + "</button>").join("") + "</div>" : '<div class="px-row"><button type="button" class="px-btn wide" id="pxAgain">නැවත කරන්න</button></div>'); }
      const obs = S.step >= 4 ? '<div class="px-tbl"><h4>නිරීක්ෂණ</h4><div class="px-tw"><table><tbody><tr><td>රත් කිරීමෙන් පසු</td><td>සුදු (මඳ කහ පැහැ ගැන්වුණු) අවශේෂයක් (MgO හා Mg₃N₂)</td></tr>' + (S.step >= 6 ? "<tr><td>නෙස්ලර් ප්‍රතිකාරකය</td><td>ලා කහ → තද දුඹුරු</td></tr><tr><td>තෙත් රතු ලිට්මස්</td><td>නිල් පැහැ වේ</td></tr>" : "") + "</tbody></table></div></div>" : "";
      ctx.pane.innerHTML = h + '<p class="px-tip">පූර්වෝපායන්: මූෂාව හසුරුවන විට ප්‍රවේශම් වන්න. දැවෙන Mg සහිත මූෂාව දෙස සෘජුව නොබලන්න. ඇස් ආවරණ හා අත්වැසුම් පළඳින්න.</p>' + obs; wire();
    }
    function wire() {
      const pane = ctx.pane, run = async f => { S.busy = true; render(); await f(); S.busy = false; S.step++; render(); };
      on(pane, "#pxSand", () => run(async () => { await st.tween(1400, k => { strip.material.color.copy(new T.Color(0x8d8f86).lerp(new T.Color(0xe6e8ec), k)); strip.material.metalness = .6 + .3 * k; strip.position.x = -14 + Math.sin(k * Math.PI * 8) * .3; }); }));
      on(pane, "#pxCut", () => run(async () => {
        const from = strip.position.clone(), to = new T.Vector3(0, 17, 0); lid.position.y = 3;
        await st.tween(1100, k => { strip.position.lerpVectors(from, to, k); strip.scale.x = 1 - .85 * k; });
        strip.visible = false; res.visible = true; resM.color.set(0xc8ccd2);
        await st.tween(600, k => { lid.position.y = 3 * (1 - k); }); st.fly(VIEWS.all);
      }));
      on(pane, "#pxHeat", () => run(async () => {
        const clk = st.label("", new T.Vector3(0, 21, 0), "tag"); burn.on(true);
        await st.tween(4000, k => { glowM.opacity = Math.min(.55, k * 2) * (k > .85 ? (1 - k) / .15 : 1); clk.text("මිනිත්තු " + Math.round(k * 30)); });
        burn.on(false); clk.remove(); glowM.opacity = 0;
      }));
      on(pane, "#pxCool", () => run(async () => { st.fly(VIEWS.cr); await st.tween(1200, k => { lid.position.set(-6 * k, 3 * Math.sin(k * Math.PI) - 10 * k * k, 0); resM.color.copy(new T.Color(0xc8ccd2).lerp(new T.Color(0xf2efdc), k)); resM.metalness = .7 * (1 - k); res.scale.set(1 + .2 * k, .35 + .1 * k, 1 + .2 * k); }); }));
      on(pane, "#pxNes", () => run(async () => {
        const into = { mouth: () => new T.Vector3(0, 14.5, 0), set() {}, level: 0, g: cr };
        await G.drops(drop, into, 4, 0xfbf7d8, () => {});
        await st.tween(1500, k => { resM.color.copy(new T.Color(0xf2efdc).lerp(new T.Color(0x7a3e10), k)); steam.material.opacity = .25 * Math.sin(k * Math.PI); });
        paper.visible = true; paper.position.set(1.5, 17.5, 0);
        await st.tween(1500, k => { paper.material.color.copy(new T.Color(0xe03131).lerp(new T.Color(0x3b5bdb), k)); });
      }));
      pane.querySelectorAll("[data-q]").forEach(b => b.onclick = () => {
        const k = rec.q0 ? 1 : 0;
        if (+b.dataset.q !== Q[k].a) { S.wrong++; b.disabled = true; ctx.hint(S.wrong >= 2 ? "නිවැරදි පිළිතුර: " + Q[k].o[Q[k].a] : "නැවත සිතන්න", 3000); if (S.wrong < 2) return; }
        S.wrong = 0; rec["q" + k] = 1; save(); ctx.results.add({ q: k, ts: Date.now() }); render();
      });
      on(pane, "#pxAgain", () => { for (const k in rec) delete rec[k]; save(); S.step = 1; strip.visible = true; strip.scale.x = 1; strip.position.set(-14, 9, 6); strip.material.color.set(0x8d8f86); res.visible = false; res.scale.set(1, .35, 1); lid.position.set(0, 0, 0); paper.visible = false; st.fly(VIEWS.all); render(); });
    }
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     Guides
     ============================================================ */
  function guide3() {
    return SRC + "3</div><h3>වීදුරු භාණ්ඩ පරිහරණය හා සිවු දඬු තුලාව පරිහරණය</h3>" +
      "<h4>අරමුණු</h4><p>සිසුන්ට පහත දෑ සඳහා අවශ්‍ය දැනුම ලබා දීම:<br>1. විද්‍යාගාරයේ භාවිත වන විවිධ වර්ගයේ වීදුරු භාණ්ඩ හා ඒවායේ අරමුණු හඳුනා ගැනීම.<br>2. ස්කන්ධ මැනීම සඳහා සිවු දඬු තුලාව භාවිත කිරීම.</p>" +
      "<h4>පූර්ව විද්‍යාගාර ප්‍රශ්නය</h4><p>විද්‍යාගාර අත්පොතේ හැඳින්වීම කියවා, රසායන විද්‍යාගාරයක දැකීමට අපේක්ෂා කරන විවිධ වීදුරු භාණ්ඩ ලැයිස්තුගත කරන්න.</p>" +
      "<h4>හැඳින්වීම</h4><p>වීදුරු භාණ්ඩ සියලු විද්‍යාගාරවල පාහේ ඇති අත්‍යවශ්‍ය අයිතමයකි. එබැවින් දිගු කාලීන භාවිතය සඳහා වීදුරු භාණ්ඩ නිසි ලෙස හැසිරවීම හා පිරිසිදු කිරීම අවශ්‍ය ය. භාවිත කරන අරමුණ අනුව වීදුරු භාණ්ඩ වෙනස් වේ. පරීක්ෂණයක දී දෝෂ අවම කිරීමට සුදුසු වීදුරු භාණ්ඩ භාවිත කිරීම වැදගත් ය.</p>" +
      "<p>කැඩුණු වීදුරු භාණ්ඩ නිසා විද්‍යාගාර පන්ති අතරතුර තුවාල සිදු විය හැකි ය. එබැවින් පරීක්ෂණයක භාවිතයට පෙර ඉරිතැලීම් හා කැඩීම් තිබේ දැයි පරීක්ෂා කිරීම වැදගත් ය. හදිසි උෂ්ණත්ව වෙනසකට ලක් වූ විට (උදා: රත් කළ වීදුරු භාණ්ඩ අහම්බෙන් තෙත් පෘෂ්ඨයක් මත තැබීම) වීදුරු ඉරිතැලිය හැකි ය. නිවැරදි ප්‍රතිඵල සඳහා විද්‍යාගාරයේ පිරිසිදු වීදුරු භාණ්ඩ භාවිත කරන්න. වීදුරු භාණ්ඩ පිරිසිදු කිරීමේ නිසි ක්‍රමය නම්, පළමුව සුදුසු දියර ඩිටර්ජන්ට් එකකින් සේදීම, ඉන් පසු (ලෝහ හෝඩුවාවන් ඉවත් කිරීමට) කෙටි කාලයක් භාස්ම ස්නානයක (KOH / එතනෝල්) පොඟවා තැබීම යි. ඉන් පසු මිනිත්තු 30 ක් පමණ අම්ල ස්නානයක (තනුක HCl) ගිල්වන්න. අවසානයේ වියළන කුටියට දැමීමට පෙර ජලය, ආසුත ජලය හා ඇසිටෝන්වලින් සෝදන්න. ක්‍රමාංකනය ආරක්ෂා කිරීමට කිසිදු පරිමාමිතික වීදුරු භාණ්ඩයක් උදුනක හෝ වියළන කුටියක නොතැබිය යුතු ය. එක් එක් පරීක්ෂණය අවසානයේ හැකි ඉක්මනින් වීදුරු භාණ්ඩ පිරිසිදු කරන්න.</p>" +
      "<p>විද්‍යාගාරවල ස්කන්ධ මැනීමට විවිධ තුලා භාවිත වේ. මේවා සරල සිවු දඬු තුලාවේ සිට වඩාත් සංකීර්ණ ඩිජිටල් තුලා දක්වා වෙනස් විය හැකි ය.</p>" +
      "<h4>අවශ්‍ය උපකරණ</h4><p>වගුවේ ලැයිස්තුගත වීදුරු භාණ්ඩ, සිව් / තුන් දඬු තුලාව, කිරන බඳුන්, ස්කන්ධ කට්ටලය (5 g, 10 g, 50 g).</p><h4>පූර්වෝපාය</h4><p>භාවිතයට පෙර වීදුරු භාණ්ඩ කැඩීම් හා දූෂණය සඳහා පරීක්ෂා කරන්න.</p>" +
      "<h4>ක්‍රමය</h4><p><b>3.1 වීදුරු භාණ්ඩ හැසිරවීම:</b> විද්‍යාගාර අත්පොතේ හැඳින්වීම භාවිතයෙන් පහත වීදුරු භාණ්ඩ හඳුනාගෙන ඒවා වගුවේ අඳින්න. එක් එක් භාණ්ඩයේ භාවිතය හා පරීක්ෂණවල දී භාවිත කරන විට ගත යුතු පූර්වෝපායන් සාකච්ඡා කරන්න.</p>" +
      "<p><b>3.2 සිවු දඬු තුලාවක් හැසිරවීම:</b><br>• සිවු දඬු තුලාවේ විවිධ සංරචක හඳුනා ගන්න.<br>• තුලාවේ සර්පණ (චලනය කළ හැකි ස්කන්ධ) හතරම ‘ශුන්‍ය’ කියවන සේ චලනය කරන්න.<br>• තැටිය මත කිසිවක් නැති බවත් එය පිරිසිදු බවත් තහවුරු කරන්න.<br>• තුලාව ශුන්‍යය කියවයි දැයි බලන්න. එසේ නොවේ නම් තුලාව ශුන්‍යය කියවන තෙක් මාපට ඉස්කුරුප්පුව (ශුන්‍ය සීරුමාරු ඉස්කුරුප්පුව) කරකවන්න.<br>• විශාලතම සර්පණයේ සිට ආරම්භ කර සර්පණ චලනය කරන්න; සර්පණයක් චලනය කිරීමෙන් තුලාව ඇල වේ නම් සර්පණය පෙර ස්ථානයට ගෙන යන්න.<br>• ඊළඟ සර්පණය තුලාව ඇල වන තෙක් චලනය කරන්න. එය පෙර ස්ථානයට තබන්න.<br>• අවසාන සර්පණය තුලාව ශුන්‍යය කියවන තෙක් චලනය කරන්න.<br>• එක් එක් සර්පණය කියවා ඒවායේ ස්කන්ධ එකතු කරන්න.<br>• දී ඇති දන්නා ස්කන්ධ භාවිතයෙන් මිනුම් ගැනීම පුහුණු වන්න.</p>" +
      "<h4>ප්‍රතිඵල</h4><table><tr><th>වීදුරු භාණ්ඩය / අයිතමය</th><th>රූප සටහන</th><th>අරමුණ</th><th>පූර්වෝපායන්</th></tr>" + ["පරීක්ෂා නළ", "තාපාංක නළය", "බීකරය", "කේතු ප්ලාස්කුව", "අනුමාපන ප්ලාස්කුව", "පරිමාමිතික ෆ්ලාස්කුව", "වට පතුල් ප්ලාස්කුව", "පැතලි පතුල් ප්ලාස්කුව", "ඇබය සහිත බෝතලය (ප්‍රතිකාරක බෝතල)", "සෝදන බෝතලය", "පුනීලය", "මිනුම් සිලින්ඩරය", "පිපෙට්ටුව", "පිපෙට්ටු පිරවුම", "බියුරෙට්ටුව", "බිංදු පෙරන", "පෙට්‍රි දීසිය", "ඔරලෝසු වීදුරුව", "ලීබිග් සංඝනකය", "පියන සහිත මූෂාව", "හැන්ද", "අඬුව", "ෆෝසෙප්ස්", "පරීක්ෂා නළ රාක්කය", "පරීක්ෂා නළ රඳවන"].map(x => "<tr><td>" + x + "</td><td></td><td></td><td></td></tr>").join("") + "</table>" +
      "<table><tr><th>වස්තුව</th><th>සර්පණ 1 පාඨාංකය (w₁) / g</th><th>සර්පණ 2 (w₂) / g</th><th>සර්පණ 3 (w₃) / g</th><th>සර්පණ 4 (w₄) / g</th><th>ස්කන්ධ පාඨාංකය (w₁ + w₂ + w₃ + w₄) / g</th></tr><tr><td></td><td></td><td></td><td></td><td></td><td></td></tr></table>" +
      "<h4>සාකච්ඡාව</h4><p>• විද්‍යාගාර අපද්‍රව්‍ය වර්ගීකරණය කරන ආකාරය සාකච්ඡා කරන්න.<br>• MSDS පත්‍රිකා පවත්වා ගැනීමේ වැදගත්කම සාකච්ඡා කරන්න.<br>• විද්‍යාගාර අපද්‍රව්‍ය ආරක්ෂිතව බැහැර කිරීමේ ක්‍රමයක් සකස් කරන ආකාරය සාකච්ඡා කරන්න.</p>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>1. පරිමා මිනුම් සඳහා භාවිත කළ හැකි වීදුරු භාණ්ඩ ලැයිස්තුගත කරන්න. එක් එක් භාණ්ඩයට මැනිය හැකි අවම පරිමාව කුමක් ද?<br>2. දූෂණය වූ වීදුරු භාණ්ඩ (පරීක්ෂා නළ, පිපෙට්ටු, බියුරෙට්ටු) පිරිසිදු කිරීමට ඔබට ගත හැකි පියවර පැහැදිලි කරන්න.</p>";
  }
  function guide4() {
    return SRC + "4</div><h3>ප්‍රාමාණික ද්‍රාවණ පිළියෙල කිරීම</h3>" +
      "<h4>අරමුණු</h4><p>වීදුරු භාණ්ඩ හා සිවු දඬු තුලාව භාවිත කිරීමේ කුසලතාව ලබා ගැනීම.<br>1. පරිමා මැනීමේ කුසලතාව වර්ධනය කිරීම<br>2. අවශ්‍ය සාන්ද්‍රණවලින් ද්‍රාවණ පිළියෙල කිරීමේ නිපුණතාව ලබා ගැනීම</p>" +
      "<h4>පූර්ව විද්‍යාගාර ප්‍රශ්න</h4><p>1. ද්‍රාවණයක සංයුතිය නිර්ණය කිරීමේ ක්‍රම මොනවා ද?<br>2. මවුලික සාන්ද්‍රණය අර්ථ දක්වන්න.<br>3. දන්නා සාන්ද්‍රණයක ද්‍රාවණයක් පිළියෙල කිරීමට භාවිත කරන වීදුරු භාණ්ඩ මොනවා ද?</p>" +
      "<h4>හැඳින්වීම</h4><p>සාන්ද්‍රණය පහත පරිදි අර්ථ දැක්විය හැකි ය.</p><div class=\"eq\">සාන්ද්‍රණය = ද්‍රාව්‍යයේ ප්‍රමාණය / ද්‍රාවණයේ පරිමාව</div>" +
      "<p>1 mol dm⁻³ ද්‍රාවණයක, ද්‍රාවණ 1 dm³ ක ද්‍රාව්‍යය 1 mol ක් ඇත. ඒ අනුව c mol dm⁻³ ද්‍රාවණයක, ද්‍රාවණ 1 dm³ ක ද්‍රාව්‍යය c mol ඇත. සකස් කළ යුතු පරිමාවේ ඇති මවුල ප්‍රමාණය අප දන්නේ නම් අවශ්‍ය පරිමාව සකස් කළ හැකි ය. උදාහරණයක් ලෙස 1 mol dm⁻³ Na₂CO₃ ද්‍රාවණ 250 cm³ ක් සකස් කිරීමට අවශ්‍ය යැයි සිතමු.</p>" +
      "<div class=\"eq\">එම ද්‍රාවණ පරිමාවේ ඇති Na₂CO₃ ප්‍රමාණය = 1 mol dm⁻³ × 250 cm³ / 1000 cm³ dm⁻³ = 0.25 mol<br>Na₂CO₃ 0.25 mol හි ස්කන්ධය = 106 g mol⁻¹ × 0.25 mol = 26.5 g</div><p>මෙම ස්කන්ධය ජලයේ දිය කර 250 cm³ දක්වා තනුක කළ විට අවශ්‍ය ද්‍රාවණය ලැබේ.</p>" +
      "<h4>උපකරණ හා රසායන ද්‍රව්‍ය</h4><p>පරිමාමිතික ෆ්ලාස්කුවක් (250 cm³), බීකර, පුනීලයක්, ඔරලෝසු වීදුරු, සිවු දඬු තුලාව, සෝදන බෝතලයක්; Na₂CO₃(s).</p>" +
      "<h4>පූර්වෝපායන්</h4><p>රසායන ද්‍රව්‍ය ස්පර්ශ කිරීමෙන් වළකින්න. වීදුරු භාණ්ඩ හොඳින් පිරිසිදු කළ යුතු ය.</p>" +
      "<h4>ක්‍රමය</h4><p><b>1 mol dm⁻³ Na₂CO₃ ද්‍රාවණ 250 cm³ පිළියෙල කිරීම</b><br>• ඔරලෝසු වීදුරුව සිවු දඬු තුලාවේ තැටිය මත තබා කිරන්න. එය w g යැයි සිතන්න.<br>• මැනිය යුතු Na₂CO₃ සාම්පලයේ අවශ්‍ය ස්කන්ධය හා w g එකතු කරන්න: (26.5 + w) g.<br>• ඉහත ස්කන්ධය දක්වන සේ දඬුවල සර්පණ සකසන්න. එවිට තුලාවේ අග ශුන්‍යයට පහළින් පවතී.<br>• තුලාව ශුන්‍යය කියවන තෙක් ඔරලෝසු වීදුරුවට ඝන Na₂CO₃ එක් කරන්න. එවිට ඔරලෝසු වීදුරුවේ ඝන Na₂CO₃ 26.5 g ඇත.<br>• 250 cm³ පරිමාමිතික ෆ්ලාස්කුව මත පුනීලය තබා Na₂CO₃ සාම්පලය එක් කරන්න. සෝදන බෝතලය භාවිතයෙන් ආසුත ජලයෙන් ඔරලෝසු වීදුරුව සෝදන්න. පුනීලය ආසුත ජලයෙන් සෝදන්න. ඉන් පසු පුනීලය ඉවත් කර ඇබය දමා Na₂CO₃ දිය වන තෙක් පරිමාමිතික ෆ්ලාස්කුව සොලවා, 250 cm³ සලකුණ දක්වා ආසුත ජලය ප්‍රවේශමෙන් එක් කරන්න. අවසාන පරිමාව සීරුමාරු කිරීමට බිංදු පෙරනය හෝ වීදුරු නළයක් භාවිත කරන්න.<br>• ද්‍රාවණය ලේබල් කරන්න. ලේබලයේ ද්‍රාවණයේ නම, ද්‍රාවණයේ සාන්ද්‍රණය හා ද්‍රාවණය පිළියෙල කළ දිනය සඳහන් කරන්න.</p>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>1. පහත ද්‍රාවණ පිළියෙල කරන ආකාරය කෙටියෙන් පැහැදිලි කරන්න. a. 2 mol dm⁻³ NaOH ද්‍රාවණ 500 cm³ (Na = 23, O = 16, H = 1) b. 0.2 mol dm⁻³ K₂C₂O₄ ද්‍රාවණ 100 cm³ (K = 39, C = 12, O = 16)<br>2. 1 (a) හි සඳහන් ද්‍රාවණයේ සාන්ද්‍රණය මඳ ප්‍රමාණයකින් වෙනස් විය හැකි බව සිසුවෙක් පවසයි. NaOH මගින් නිවැරදි සාන්ද්‍රණයක් ඇති සම්මත ද්‍රාවණයක් සකස් කළ නොහැක්කේ ඇයි දැයි සාකච්ඡා කරන්න.<br>3. නිවැරදි සාන්ද්‍රණ ඇති ද්‍රාවණ සකස් කිරීමට භාවිත කළ හැකි ප්‍රාථමික සම්මත ද්‍රව්‍ය නම් කරන්න.</p>";
  }
  function guide12() {
    return SRC + "12</div><h3>වාතයේ නයිට්‍රජන් ඇති බව පරීක්ෂණාත්මකව පෙන්වීම</h3>" +
      "<h4>අරමුණ</h4><p>වාතය සමඟ Mg හි ප්‍රතික්‍රියා හා Mg₃N₂ සෑදීම ආදර්ශනය කිරීම.</p>" +
      "<h4>පූර්ව විද්‍යාගාර ප්‍රශ්න</h4><p>1. Mg පටියක් වාතයට නිරාවරණය වූ විට හා වාතයේ දැවූ විට සිදු වන ප්‍රතික්‍රියා සඳහා තුලිත රසායනික සමීකරණ ලියන්න.<br>2. Mg ලෝහය සීතල ජලය හා උණු ජලය සමඟ ප්‍රතික්‍රියා කරන විට තුලිත රසායනික සමීකරණ ලියන්න.</p>" +
      "<h4>හැඳින්වීම</h4><p>අප ආශ්වාස කරන වාතය වායු කිහිපයක මිශ්‍රණයකි. වාතයේ ප්‍රධාන සංඝටකය 79% ක් පමණ වන නයිට්‍රජන් වන අතර 20% ක් පමණ වන ඔක්සිජන් දෙවැනි ස්ථානයේ වේ. කාබන් ඩයොක්සයිඩ්, අක්‍රිය වායු ආදී ඉතිරි වායු 1% ක් පමණ දායක වේ. එබැවින් නයිට්‍රජන් වායුව නිස්සාරණය කිරීමේ ප්‍රධාන සම්පත වාතය යි. මෙම පරීක්ෂණයේ දී Mg පටියක් වාතයේ දැවූ විට Mg₃N₂ සෑදීමෙන් වාතයේ නයිට්‍රජන් ඇති බව ආදර්ශනය කෙරේ. ඉන් පසු Mg₃N₂ ජලය සමඟ ප්‍රතික්‍රියා කළ විට සෑදෙන ඇමෝනියා වායුව හඳුනා ගැනීම මගින් Mg₃N₂ සෑදීම හා එමගින් වාතයේ නයිට්‍රජන් ඇති බව තහවුරු කෙරේ.</p>" +
      "<h4>උපකරණ හා රසායන ද්‍රව්‍ය</h4><p>පියන සහිත මූෂාවක්, නල මැටි ත්‍රිකෝණයක්, බිංදු පෙරන (පාස්චර් පිපෙට්ටු), වීදුරු කූරක්, බන්සන් දාහකයක්, අඬුවක්, වැලි කඩදාසි, ලිට්මස් පත්‍ර, ත්‍රිපාදයක්; Mg පටිය, නෙස්ලර් ප්‍රතිකාරකය.</p>" +
      "<h4>පූර්වෝපායන්</h4><p>• මූෂාව හසුරුවන විට ප්‍රවේශම් විය යුතු ය.<br>• දැවෙන Mg පටිය සහිත මූෂාව දෙස කිසිවිටෙක සෘජුව නොබලන්න.<br>• ආරක්ෂිත ඇස් ආවරණ හා අත්වැසුම් භාවිත කරන්න.</p>" +
      "<h4>ක්‍රමය</h4><p>• Mg පටියක් වැලි කඩදාසියකින් පිරිසිදු කරන්න.<br>• එය ඉතා කුඩා කැබලිවලට කපන්න.<br>• Mg කැබලි මූෂාවට දමා පියනෙන් වසා පැය ½ ක් පමණ රත් කරන්න. රත් කරන අතරතුර පියන විවෘත නොකරන්න.<br>• මූෂාව කාමර උෂ්ණත්වයට සිසිල් වීමට ඉඩ හරින්න.<br>• සුදු අවශේෂයට ජලීය නෙස්ලර් ප්‍රතිකාරකය ස්වල්පයක් එක් කරන්න.<br>• ද්‍රාවණයේ ඕනෑම වර්ණ වෙනසක් නිරීක්ෂණය කරන්න.</p>" +
      "<h4>ප්‍රතිඵල</h4><p>1. අවශේෂයට ජලීය නෙස්ලර් ප්‍රතිකාරකය එක් කළ විට නිරීක්ෂණය වන වර්ණ වෙනස කුමක් ද?<br>2. ඉහත ප්‍රතිඵල මත පිට වූ වායුව හඳුනා ගන්න.</p>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>1. පරීක්ෂණය ආරම්භ කිරීමට පෙර Mg පටිය පිරිසිදු කිරීමට අවශ්‍ය වන්නේ ඇයි?<br>2. Mg₃N₂ ජලය සමඟ ප්‍රතික්‍රියාව සඳහා තුලිත රසායනික සමීකරණය ලියන්න. මෙම ප්‍රතික්‍රියාවේ පිට වන වායුවට තෙත් රතු ලිට්මස් පත්‍රයක් අල්ලා විට නිරීක්ෂණය වන වර්ණ වෙනස කුමක් ද?</p>";
  }
})();
