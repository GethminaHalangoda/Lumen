/* Lumen Practicals · Biology · shared microscope tools and Experiment 2 (NIE A/L Biology Practical Handbook)
    2: The parts of the light microscope, their functions, and using it to observe specimens.
   Exports PX.bio: { Scope (the 3D microscope), Eye (the eyepiece view with its controls), rng, on, SRC }.
   Specimens are drawn in micrometres, so sizes, magnification and the field of view always agree.
   Uses PX.chemBench (px-chem2.js). */
(function () {
  "use strict";
  const PX = window.PX;
  const on = (pane, id, fn) => { const b = pane.querySelector(id); if (b) b.onclick = fn; };
  const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // living cells are never perfect shapes: every corner is moved a little, and cells that share a corner move it together
  const hash = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const nudged = (x, y, a) => { const i = Math.round(x * 2), j = Math.round(y * 2); return [x + (hash(i, j) - .5) * 2 * a, y + (hash(j + 7919, i - 104729) - .5) * 2 * a]; };
  /** Path through a list of corners; r rounds them off (0 to .5), which leaves the small air spaces between plant cells. */
  const cellPath = (g, P, r) => { const n = P.length; g.beginPath(); if (!r) { P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); return; } const at = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; for (let i = 0; i < n; i++) { const p = P[i], a = at(p, P[(i + n - 1) % n], r), b = at(p, P[(i + 1) % n], r); i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1]); g.quadraticCurveTo(p[0], p[1], b[0], b[1]); } g.closePath(); };
  const hexPts = (x, y, s, a) => [0, 1, 2, 3, 4, 5].map(k => nudged(x + s * Math.sin(k * Math.PI / 3), y + s * Math.cos(k * Math.PI / 3), a));
  const SRC = '<div class="px-src">ජාතික අධ්‍යාපන ආයතනය · අ.පො.ස. (උ.පෙළ) ජීව විද්‍යාව ප්‍රායෝගික අත්පොත · පරීක්ෂණ අංක ';
  const camSet = (st, v) => { const o = st.orbit; o.minDist = 10; o.maxDist = 130; o.panLimit = 26; Object.assign(o, v); o.target.copy(v.target); o.apply(); st.panCenter = v.target.clone(); };

  /* field = diameter of the field of view (µm) with a 10× eyepiece; dof = how forgiving the focus is; light = the brightness it needs */
  const OBJ = [
    { x: 4, name: "අවබල", field: 4500, dof: 5.5, light: .35, band: 0xd9342b },
    { x: 10, name: "මධ්‍යබල", field: 1800, dof: 2.4, light: .5, band: 0xf2c230 },
    { x: 40, name: "අධිබල", field: 450, dof: .6, light: .75, band: 0x2f74d0 }
  ];
  const EYE = 10;

  /* ============================================================
     The microscope in 3D. Units are cm; every part carries userData.part for tapping.
     ============================================================ */
  function Scope(B, x, z) {
    const T = B.T, st = B.st, g = new T.Group(); g.position.set(x || 0, 0, z || 0); B.scene.add(g);
    const body = new T.MeshStandardMaterial({ color: 0xe9ecef, roughness: .38, metalness: .05 }), dark = new T.MeshStandardMaterial({ color: 0x20252c, roughness: .45, metalness: .25 }), steel = new T.MeshStandardMaterial({ color: 0xc3cad1, roughness: .25, metalness: .85 });
    const parts = {}, add = (key, geo, mat, px, py, pz, parent) => { const m = new T.Mesh(geo, mat.clone()); m.position.set(px, py, pz); m.userData.part = key; (parent || g).add(m); (parts[key] = parts[key] || []).push(m); return m; };
    const cyl = (r1, r2, h, n) => new T.CylinderGeometry(r1, r2, h, n || 36), box = (a, b, c) => new T.BoxGeometry(a, b, c);
    add("base", box(11, 2, 15), body, 0, 1, 0); add("base", box(5, 3.4, 5), body, 0, 3.4, -5);
    // the arm: a curved limb from the base to the tube
    const curve = new T.CatmullRomCurve3([[0, 4, -5.4], [0, 10, -7], [0, 17, -7.2], [0, 22.5, -5], [0, 24, -1.6]].map(p => new T.Vector3(...p)));
    add("arm", new T.TubeGeometry(curve, 40, 1.35, 18), body, 0, 0, 0);
    // stage: moves up and down with the focus knobs
    const stage = new T.Group(); g.add(stage);
    const plate = new T.Shape(); plate.moveTo(-5.5, -5); plate.lineTo(5.5, -5); plate.lineTo(5.5, 5); plate.lineTo(-5.5, 5); plate.closePath(); const hole = new T.Path(); hole.absarc(0, 0, 1, 0, Math.PI * 2, true); plate.holes.push(hole);
    const pg = new T.ExtrudeGeometry(plate, { depth: .55, bevelEnabled: false, curveSegments: 30 }); pg.rotateX(-Math.PI / 2);
    add("stage", pg, dark, 0, 12, 0, stage); add("stage", box(3, 1.6, 3), dark, 0, 12, -5.6, stage);
    [-1, 1].forEach(s => { const c = add("clips", box(.5, .08, 4), steel, s * 3.2, 12.72, .5, stage); c.rotation.y = s * .35; add("clips", cyl(.35, .35, .4, 16), steel, s * 3.9, 12.7, -1.4, stage); });
    add("condenser", cyl(1.5, 1.2, 1.8), steel, 0, 10.9, 0, stage);
    add("diaphragm", cyl(1.65, 1.65, .4), dark, 0, 9.8, 0, stage); const lever = add("diaphragm", box(2.4, .16, .3), steel, 2.4, 9.8, .6, stage);
    const mirror = add("mirror", cyl(2, 2, .3, 40), new T.MeshStandardMaterial({ color: 0xdfefff, roughness: .04, metalness: 1 }), 0, 4.6, 1); mirror.rotation.x = .7;
    [-1, 1].forEach(s => add("mirror", box(.25, 2.6, .5), dark, s * 2.2, 3.6, 1));
    // tube, eyepiece and the rotating nosepiece
    add("tube", cyl(1.45, 1.45, 9), dark, 0, 25.5, 0); add("tube", cyl(1.9, 1.9, 2.4), body, 0, 21.8, 0);
    add("eyepiece", cyl(1.35, 1.2, 2.6), steel, 0, 31.2, 0); add("eyepiece", cyl(1.62, 1.35, .7), dark, 0, 32.7, 0);
    const lens = add("eyepiece", new T.CircleGeometry(.95, 32), new T.MeshPhysicalMaterial({ color: 0x9fc4ff, roughness: .02, metalness: .2, clearcoat: 1 }), 0, 33.07, 0); lens.rotation.x = -Math.PI / 2;
    const nose = new T.Group(); nose.position.set(0, 20.4, 0); g.add(nose);                           // turns about an axis leaning back, so one lens points straight down
    const lean = .42, axis = new T.Vector3(0, Math.cos(lean), Math.sin(lean)), disc = add("nose", cyl(2.6, 2.4, 1), steel, 0, 0, -1, nose); disc.rotation.x = lean;
    const spin = new T.Group(); nose.add(spin);
    OBJ.forEach((o, i) => {
      const h = [2.4, 3.6, 5][i], hold = new T.Group(); hold.quaternion.setFromAxisAngle(axis, i * Math.PI * 2 / 3); spin.add(hold);
      const p = "objective"; add(p, cyl(1, .95, h * .62, 28), steel, 0, -.6 - h * .31, 0, hold); add(p, cyl(.95, .5, h * .38, 28), steel, 0, -.6 - h * .81, 0, hold); add(p, cyl(1.02, 1.02, .28, 28), new T.MeshStandardMaterial({ color: o.band, roughness: .4 }), 0, -.6 - h * .45, 0, hold);
    });
    const knob = (key, r, w, y) => [-1, 1].forEach(s => { const k = add(key, cyl(r, r, w, 30), dark, s * (2.2 + w / 2), y, -5.6); k.rotation.z = Math.PI / 2; const c = add(key, cyl(r * .55, r * .55, w + .1, 24), steel, s * (2.2 + w / 2), y, -5.6); c.rotation.z = Math.PI / 2; });
    knob("coarse", 1.7, 1.5, 8.4); knob("fine", 1, 1.3, 5.4);
    const sh = B.kit.shadow(24, 26, .35); sh.position.y = .02; g.add(sh);
    // the slide on the stage
    const slide = new T.Group(); slide.visible = false; stage.add(slide);
    const glass = new T.Mesh(box(7.6, .1, 2.5), new T.MeshPhysicalMaterial({ color: 0xe6f6fb, transparent: true, opacity: .45, roughness: .05, depthWrite: false })); slide.add(glass);
    const speck = new T.Mesh(cyl(.75, .75, .04, 28), new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .8 })); speck.position.y = .08; slide.add(speck);
    const cover = new T.Mesh(box(2, .03, 2), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .3, roughness: .02, depthWrite: false })); cover.position.y = .11; slide.add(cover); slide.position.set(0, 12.66, 0);
    let cur = 0, turning = Promise.resolve();
    const s = {
      g, parts, slide, speck, stage,
      /** Turn the nosepiece until objective i points at the slide. */
      turn(i) { const from = cur; cur = i; let d = ((from - i) % 3 + 3) % 3; if (d === 2) d = -1; const a0 = -from * Math.PI * 2 / 3, a1 = a0 + d * Math.PI * 2 / 3; turning = st.tween(520, k => { spin.quaternion.setFromAxisAngle(axis, a0 + (a1 - a0) * k); }); return turning; },
      focus(v) { stage.position.y = -1.2 + v * .012; st.invalidate(); },
      light(v) { lever.position.set(2.4 * Math.cos(v - .5), 9.8, 2.4 * Math.sin(v - .5)); lever.rotation.y = -(v - .5); mirror.rotation.x = .45 + v * .5; st.invalidate(); },
      place(dx, dy) { slide.position.x = dx; slide.position.z = dy; st.invalidate(); },
      mark(key) { for (const k in parts) parts[k].forEach(m => { if (m.material.emissive) { m.material.emissive.setHex(k === key ? 0x5b46d8 : 0); m.material.emissiveIntensity = .75; } }); st.invalidate(); },
      hit(ndc) { const h = st.ray(ndc).intersectObject(g, true).find(q => q.object.userData.part); return h ? h.object.userData.part : null; }
    };
    s.focus(0); s.light(.5);
    return s;
  }

  /* ============================================================
     Looking through the eyepiece. spec = { draw(g, o), focus, live, tint, w, h, opt }
     draw paints in micrometres around (0, 0); o = { i: objective, x, per: µm per pixel, box: [x0, y0, x1, y1], t: seconds }.
     The picture is turned by 180 degrees, as in a real microscope: push the slide right and the image goes left.
     ============================================================ */
  function Eye(ctx, scope) {
    const V = { spec: null, i: 0, z: 8, fine: 0, light: .5, x: 0, y: 0 }; let cv = null, stop = null, t = 0, acc = 0, tiles = new Map();
    const err = () => V.spec ? V.z + V.fine - V.spec.focus - [0, .9, -1.1][V.i] : 99;           // nearly parfocal: changing lens needs only a touch of the fine knob
    const blur = () => Math.max(0, Math.abs(err()) - OBJ[V.i].dof * .35) / OBJ[V.i].dof * 5;
    const bright = () => Math.max(.04, Math.min(1.5, V.light / OBJ[V.i].light));
    const eye = {
      V, OBJ,
      set(spec) { tiles.clear(); Object.assign(V, { spec, i: 0, z: 8, fine: 0, light: .15, x: spec.at ? spec.at[0] : 900, y: spec.at ? spec.at[1] : -500 }); scope.turn(0); scope.focus(8); scope.light(.15); move(); if (spec.color != null) scope.speck.material.color.setHex(spec.color); },
      sharp: () => blur() < .55, lit: () => { const b = bright(); return b > .72 && b < 1.28; },
      /** Why the view is not good enough yet, or "". */
      why() {
        if (!V.spec) return "පළමුව කදාව වේදිකාව මත තබන්න.";
        if (!eye.sharp()) return "ප්‍රතිබිම්බය තවම පැහැදිලි නැත. " + (V.i === 2 ? "සියුම් සීරුමාරුව පමණක් භාවිත කරන්න." : "දළ සීරුමාරුවෙන් නාභිගත කර සියුම් සීරුමාරුවෙන් පැහැදිලි කරන්න.");
        if (!eye.lit()) return bright() < 1 ? "ආලෝකය මදි. දර්පණය සකසන්න." : "ආලෝකය වැඩියි. දර්පණය සකසන්න.";
        if (V.spec.seen && !V.spec.seen(V, OBJ[V.i].field)) return "නිදර්ශකය දෘෂ්ටි ක්ෂේත්‍රයේ නැත. කදාව සෙමින් එහා මෙහා කරන්න.";
        return "";
      },
      html() {
        const sl = (id, name, a, b, step, v, off) => '<label class="px-eyes"><span>' + name + '</span><input type="range" id="' + id + '" min="' + a + '" max="' + b + '" step="' + step + '" value="' + v + '"' + (off ? " disabled" : "") + "></label>";
        return '<div class="px-eye"><canvas id="pxEye" width="640" height="640" role="img" aria-label="උපනෙතෙන් පෙනෙන දසුන"></canvas></div>' +
          '<div class="px-readout"><div><small>අවනෙත</small><b>' + OBJ[V.i].name + " " + OBJ[V.i].x + '×</b></div><div><small>දෘෂ්ටි ක්ෂේත්‍රයේ විෂ්කම්භය</small><b>' + (OBJ[V.i].field / 1000) + " mm</b></div></div>" +
          '<div class="px-chips" role="group" aria-label="අවනෙත">' + OBJ.map((o, i) => '<button type="button" class="px-chip" data-ob="' + i + '" aria-pressed="' + (i === V.i) + '">' + o.name + " " + o.x + "×</button>").join("") + "</div>" +
          sl("pxCo", "දළ සීරුමාරුව", 0, 100, .5, V.z, V.i === 2) + sl("pxFi", "සියුම් සීරුමාරුව", -5, 5, .05, V.fine) + sl("pxLi", "දර්පණය (ආලෝකය)", .05, 1.1, .01, V.light) +
          '<div class="px-eyem" role="group" aria-label="කදාව චලනය කිරීම"><button type="button" class="px-btn" data-mv="-1,0" aria-label="කදාව වමට">←</button><button type="button" class="px-btn" data-mv="0,-1" aria-label="කදාව ඉදිරියට">↑</button><button type="button" class="px-btn" data-mv="0,1" aria-label="කදාව පසුපසට">↓</button><button type="button" class="px-btn" data-mv="1,0" aria-label="කදාව දකුණට">→</button></div>';
      },
      /** Connect the controls after the panel is drawn. changed() runs when another objective is chosen. */
      wire(changed) {
        cv = ctx.pane.querySelector("#pxEye"); if (!cv) return; paint();
        const r = (id, f) => { const e = ctx.pane.querySelector(id); if (e) e.oninput = () => { f(+e.value); paint(); }; };
        r("#pxCo", v => { V.z = v; scope.focus(v); }); r("#pxFi", v => { V.fine = v; scope.focus(V.z + v); }); r("#pxLi", v => { V.light = v; scope.light(v); });
        ctx.pane.querySelectorAll("[data-mv]").forEach(b => b.onclick = () => nudge(...b.dataset.mv.split(",").map(Number)));
        ctx.pane.querySelectorAll("[data-ob]").forEach(b => b.onclick = () => {
          const i = +b.dataset.ob; if (i === V.i) return;
          if (i > V.i + 1 || (i > V.i && !eye.sharp())) { ctx.hint(i > V.i + 1 ? "අවබලයෙන් මධ්‍යබලයට, ඉන්පසු අධිබලයට පියවරෙන් පියවර යන්න." : "පළමුව මේ අවනෙතෙන් ප්‍රතිබිම්බය පැහැදිලි කර ගන්න.", 3200); return; }
          V.i = i; scope.turn(i); if (changed) changed();
        });
        let d = null;                                                                                // dragging the picture moves the slide the other way
        let far = 0; cv.onpointerdown = e => { far = 0; d = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); };
        cv.onpointermove = e => { if (!d) return; far += Math.abs(e.clientX - d[0]) + Math.abs(e.clientY - d[1]); if (eye.onTap && far < 7) return; const k = OBJ[V.i].field / cv.clientWidth; V.x += (e.clientX - d[0]) * k; V.y += (e.clientY - d[1]) * k; d = [e.clientX, e.clientY]; move(); paint(); };
        cv.onpointercancel = () => { d = null; };
        cv.onpointerup = e => { if (d && far < 7 && eye.onTap) { const q = cv.getBoundingClientRect(), k = OBJ[V.i].field / q.width; eye.onTap(V.x - (e.clientX - q.left - q.width / 2) * k, V.y - (e.clientY - q.top - q.height / 2) * k); } d = null; };   // a tap names a place on the slide, in micrometres
      },
      paint: () => paint(), dispose() { if (stop) stop(); stop = null; cv = null; tiles.clear(); }
    };
    const move = () => { const s = V.spec || {}, X = s.w || 5000, Y = s.h || 4000; V.x = Math.max(-X, Math.min(X, V.x)); V.y = Math.max(-Y, Math.min(Y, V.y)); scope.place(-V.x / 1e4, -V.y / 1e4); };
    const nudge = (dx, dy) => { const s = OBJ[V.i].field * .22; V.x -= dx * s; V.y -= dy * s; move(); paint(); };
    function paint() {
      if (!cv || !cv.isConnected) return;
      const g = cv.getContext("2d"), W = cv.width, o = OBJ[V.i], per = o.field / W, b = Math.min(26, blur()), R = o.field / 2;
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#050506"; g.fillRect(0, 0, W, W); g.beginPath(); g.arc(W / 2, W / 2, W / 2 - 3, 0, 7); g.clip();
      g.fillStyle = (V.spec && V.spec.tint) || "#f6f5ea"; g.fillRect(0, 0, W, W);
      if (V.spec && b < 25) {
        g.filter = b > .3 ? "blur(" + b.toFixed(1) + "px)" : "none"; g.globalAlpha = Math.max(.12, 1 - b / 30);
        if (V.spec.live) { g.translate(W / 2, W / 2); g.scale(-1 / per, -1 / per); g.translate(-V.x, -V.y); V.spec.draw(g, { i: V.i, x: o.x, per, t, box: [V.x - R, V.y - R, V.x + R, V.y + R] }); }   // turned by 180 degrees
        else if (b > .3) { const s = sheet(W); s.g.setTransform(1, 0, 0, 1, 0, 0); s.g.fillStyle = V.spec.tint || "#f6f5ea"; s.g.fillRect(0, 0, W, W); lay(s.g, W, per); g.drawImage(s.c, 0, 0); } else lay(g, W, per);
        g.setTransform(1, 0, 0, 1, 0, 0); g.filter = "none"; g.globalAlpha = 1;
      }
      const br = bright(); if (br < 1) { g.fillStyle = "rgba(0,0,0," + (1 - br).toFixed(3) + ")"; g.fillRect(0, 0, W, W); } else if (br > 1.02) { g.fillStyle = "rgba(255,255,255," + Math.min(.9, (br - 1) * 1.5).toFixed(3) + ")"; g.fillRect(0, 0, W, W); }
      const v = g.createRadialGradient(W / 2, W / 2, W * .36, W / 2, W / 2, W * .5); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.42)"); g.fillStyle = v; g.fillRect(0, 0, W, W);
      // names the student has already found
      const used = []; (V.tags || []).forEach(m => { if (V.i < (m.i || 0)) return; const X = W / 2 - (m.x - V.x) / per, Y = W / 2 - (m.y - V.y) / per; if (Math.hypot(X - W / 2, Y - W / 2) > W * .47) return; g.lineWidth = 4; g.strokeStyle = "#fff"; g.beginPath(); g.arc(X, Y, 11, 0, 7); g.stroke(); g.lineWidth = 2.5; g.strokeStyle = "#5b46d8"; g.stroke(); g.font = "700 21px system-ui"; g.textAlign = "center"; const w = g.measureText(m.name).width + 18, y = Y > W * .2 ? Y - 46 : Y + 18, x = Math.max(W * .12 + w / 2, Math.min(W * .88 - w / 2, X)); if (used.some(u => Math.abs(u[0] - x) < (u[2] + w) / 2 + 4 && Math.abs(u[1] - y) < 34)) return; used.push([x, y, w]); g.fillStyle = "rgba(20,20,28,.86)"; g.fillRect(x - w / 2, y, w, 30); g.fillStyle = "#fff"; g.fillText(m.name, x, y + 22); });
      g.restore();
    }
    /* A slide that does not move is painted once in squares of 160 pixels and kept, so moving it or turning a knob only copies pictures. */
    const TS = 160; let sc = null; const sheet = W => { if (!sc) { const c = document.createElement("canvas"); c.width = c.height = W; sc = { c, g: c.getContext("2d") }; } return sc; };
    function lay(g, W, per) {
      const X = Math.round(V.x / per), Y = Math.round(V.y / per), h = W / 2; g.setTransform(-1, 0, 0, -1, h + X, h + Y);
      for (let j = Math.floor((Y - h) / TS); j * TS < Y + h; j++) for (let i = Math.floor((X - h) / TS); i * TS < X + h; i++) {
        const k = V.i + "," + i + "," + j; let c = tiles.get(k);
        if (!c) { c = document.createElement("canvas"); c.width = c.height = TS + 2; const q = c.getContext("2d"); q.fillStyle = V.spec.tint || "#f6f5ea"; q.fillRect(0, 0, TS + 2, TS + 2); q.setTransform(1 / per, 0, 0, 1 / per, 1 - i * TS, 1 - j * TS); V.spec.draw(q, { i: V.i, x: OBJ[V.i].x, per, t: 0, box: [(i * TS - 1) * per, (j * TS - 1) * per, ((i + 1) * TS + 1) * per, ((j + 1) * TS + 1) * per] }); } else tiles.delete(k);
        tiles.set(k, c); if (tiles.size > 90) tiles.delete(tiles.keys().next().value); g.drawImage(c, 1, 1, TS, TS, i * TS, j * TS, TS, TS);
      }
    }
    // living specimens swim: about 24 pictures a second, only while the view is on screen
    stop = ctx.stage.tick(dt => { if (V.spec && V.spec.live && cv && cv.isConnected && cv.offsetParent) { t += dt / 1000; acc += dt; if (acc > 40) { acc = 0; paint(); } } return true; });
    return eye;
  }

  /* ============================================================
     Specimens, in micrometres
     ============================================================ */
  const inBox = (b, x, y, m) => x > b[0] - m && x < b[2] + m && y > b[1] - m && y < b[3] + m;
  const blob = (g, x, y, rx, ry, a) => { g.beginPath(); g.ellipse(x, y, rx, ry, a || 0, 0, 7); };

  /** Onion scale epidermis: long cells in rows, thin walls, one nucleus pushed to the side by the vacuole. */
  function onion(g, o) {
    const H = 78, L = 310, b = o.box, r0 = Math.floor(b[1] / H) - 1, r1 = Math.ceil(b[3] / H) + 1;
    for (let r = r0; r <= r1; r++) {
      const R = rng(Math.abs(r * 7919 + 13) + 1), off = R() * L, c0 = Math.floor((b[0] - off) / L) - 1, c1 = Math.ceil((b[2] - off) / L) + 1;
      for (let c = c0; c <= c1; c++) {
        const q = rng(Math.abs(r * 131 + c * 977) + 3), x = off + c * L, y = r * H, s = 20, e = k => 26 * (rng(Math.abs(r * 57 + k * 389) + 11)() - .5) * 2, a = e(c), d = e(c + 1);   // slanted end walls, shared with the next cell
        g.beginPath(); g.moveTo(x + a, y); g.lineTo(x + L + d, y); g.lineTo(x + L - d, y + H); g.lineTo(x - a, y + H); g.closePath();
        g.fillStyle = q() > .5 ? "#f4f0dc" : "#f1ecd4"; g.fill(); g.strokeStyle = "#8d8357"; g.lineWidth = Math.max(3.2, o.per * 1.1); g.stroke();
        const nx = x + 50 + q() * (L - 100), top = q() > .5, ny = top ? y + 14 : y + H - 14;
        if (o.i > 0) { g.strokeStyle = "rgba(150,140,90,.5)"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x + a + 9, y + 7); g.lineTo(x + L + d - 9, y + 7); g.lineTo(x + L - d - 9, y + H - 7); g.lineTo(x - a + 9, y + H - 7); g.closePath(); g.stroke(); }
        blob(g, nx, ny, 12, 9); g.fillStyle = "#b9a463"; g.fill();
        if (o.i > 0) { g.strokeStyle = "#7d6c35"; g.lineWidth = 1.2; g.stroke(); }
        if (o.i === 2) { blob(g, nx - 3, ny, 2.4, 2.4); g.fillStyle = "#6b5a28"; g.fill(); g.fillStyle = "rgba(120,105,60,.55)"; for (let k = 0; k < 26; k++) { blob(g, x + 18 + q() * (L - 36), q() > .5 ? y + 4 + q() * 5 : y + H - 4 - q() * 5, 1, 1); g.fill(); } }
      }
    }
  }
  /** Lower epidermis of Rhoeo (Tradescantia): polygonal cells with purple cell sap; stomata with green guard cells inside four subsidiary cells. */
  function rhoeo(g, o) {
    const S = 52, w = S * Math.sqrt(3), h = S * 1.5, b = o.box, stoma = (c, r) => r % 4 === 0 && ((c % 5) + 5) % 5 === (((r / 4) % 2 + 2) % 2) * 2;
    const at = (c, r) => [c * w + ((r % 2 + 2) % 2) * w / 2, r * h];
    const hexa = (x, y, s) => cellPath(g, hexPts(x, y, s, 9), .12);
    const r0 = Math.floor(b[1] / h) - 2, r1 = Math.ceil(b[3] / h) + 2, c0 = Math.floor(b[0] / w) - 2, c1 = Math.ceil(b[2] / w) + 2;
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const [x, y] = at(c, r), q = rng(Math.abs(r * 173 + c * 911) + 5);
      hexa(x, y, S); g.fillStyle = ["#a14f9e", "#ab5ba6", "#96468f", "#b066ab"][Math.floor(q() * 4)]; if (stoma(c, r)) g.fillStyle = "#e6dfcf"; g.fill(); g.strokeStyle = "#f0e2ee"; g.lineWidth = Math.max(3.4, o.per); g.stroke();
      if (!stoma(c, r) && o.i > 0) { blob(g, x + 26 * (q() - .5), y + 30, 6.5, 5); g.fillStyle = "rgba(235,215,232,.75)"; g.fill(); }
    }
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (stoma(c, r)) {
      const [x, y] = at(c, r);
      g.strokeStyle = "#a99d86"; g.lineWidth = 2; if (o.i > 0) { g.beginPath(); g.moveTo(x - 45, y - 22); g.lineTo(x - 17, y - 13); g.moveTo(x + 45, y - 22); g.lineTo(x + 17, y - 13); g.moveTo(x - 45, y + 22); g.lineTo(x - 17, y + 13); g.moveTo(x + 45, y + 22); g.lineTo(x + 17, y + 13); g.stroke(); }     // four subsidiary cells
      [-1, 1].forEach(s => { g.beginPath(); g.ellipse(x, y + s * 7, 25, 10, 0, 0, 7); g.fillStyle = "#8fbf62"; g.fill(); g.strokeStyle = "#4d7a2c"; g.lineWidth = 1.6; g.stroke(); });
      blob(g, x, y, 15, 3.6); g.fillStyle = "#2c3a1c"; g.fill();
      if (o.i === 2) { const q = rng(Math.abs(r * 31 + c * 17) + 9); g.fillStyle = "#3f7a22"; [-1, 1].forEach(s => { for (let k = 0; k < 8; k++) { blob(g, x - 19 + k * 5.4, y + s * (8 + q() * 4), 2.3, 1.8); g.fill(); } }); }
    }
  }
  /** Lining of the cheek: flat, irregular cells without a wall, one central nucleus. */
  const CHEEK = (() => { const R = rng(4177), L = []; for (let k = 0; k < 520; k++) { const cl = k % 5, a = R() * 7; if (!cl) L.push([(R() - .5) * 9000, (R() - .5) * 7000]); else { const p = L[L.length - 1]; L.push([p[0] + Math.cos(a) * (60 + R() * 60), p[1] + Math.sin(a) * (50 + R() * 50)]); } } return L.map(p => ({ x: p[0], y: p[1], s: 30 + R() * 9, k: [...Array(9)].map(() => .82 + R() * .34), r: Math.floor(R() * 9999) + 1 })); })();
  function cheek(g, o) {
    CHEEK.forEach(c => {
      if (!inBox(o.box, c.x, c.y, 60)) return; const P = c.k.map((k, i) => [c.x + c.s * k * Math.cos(i / 9 * Math.PI * 2), c.y + c.s * k * Math.sin(i / 9 * Math.PI * 2)]), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      g.beginPath(); g.moveTo(...mid(P[8], P[0])); P.forEach((p, i) => g.quadraticCurveTo(p[0], p[1], ...mid(p, P[(i + 1) % 9]))); g.closePath();
      g.fillStyle = "rgba(190,196,182,.6)"; g.fill(); g.strokeStyle = "#7f877a"; g.lineWidth = Math.max(1, o.per * .8); g.stroke();
      if (o.i > 0) { const q = rng(c.r); if (o.i === 2) { g.fillStyle = "rgba(95,102,88,.45)"; for (let k = 0; k < 40; k++) { const a = q() * 7, d = Math.sqrt(q()) * c.s * .78; blob(g, c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, .7, .7); g.fill(); } } }
      blob(g, c.x + 2, c.y - 1, 4.6, 3.9, .4); g.fillStyle = "#5d6656"; g.fill();
    });
  }
  /* ---- living things in water samples ---- */
  const LIVE = (seed, list) => { const R = rng(seed), A = []; list.forEach(([kind, n]) => { for (let k = 0; k < n; k++) A.push({ kind, x: (R() - .5) * 7000, y: (R() - .5) * 5600, a: R() * 7, v: .6 + R() * .8, p: R() * 9, s: .85 + R() * .3 }); }); return A; };
  const ART = {
    paramecium(g, m, o, t) {                                                                          // slipper shape, cilia, oral groove, macronucleus, two contractile vacuoles
      const P = () => { g.beginPath(); g.moveTo(-105, 4); g.bezierCurveTo(-100, -32, -30, -34, 40, -30); g.bezierCurveTo(88, -26, 116, -8, 108, 6); g.bezierCurveTo(90, 32, 20, 38, -34, 30); g.bezierCurveTo(-74, 26, -102, 20, -105, 4); g.closePath(); };
      if (o.i > 0) { g.strokeStyle = "rgba(90,96,72,.55)"; g.lineWidth = 7; g.setLineDash([.8, 3]); g.lineDashOffset = -t * 14; P(); g.stroke(); g.setLineDash([]); }
      P(); g.fillStyle = "rgba(196,201,170,.92)"; g.fill(); g.strokeStyle = "#6e7452"; g.lineWidth = Math.max(1.6, o.per * .7); g.stroke();
      if (o.i > 0) {
        g.beginPath(); g.moveTo(-70, -27); g.quadraticCurveTo(-26, -10, 8, 6); g.strokeStyle = "#7d8460"; g.lineWidth = 5; g.stroke();
        blob(g, 20, 2, 24, 13, .3); g.fillStyle = "#9aa07a"; g.fill(); if (o.i === 2) { blob(g, 2, 13, 4, 3); g.fillStyle = "#747a55"; g.fill(); }
        [-66, 74].forEach((x, k) => { const c = 5 + 5 * Math.abs(Math.sin(t * .9 + k * 1.6)); if (o.i === 2) { g.strokeStyle = "rgba(240,244,230,.9)"; g.lineWidth = 1.6; for (let j = 0; j < 7; j++) { const a = j / 7 * 6.283; g.beginPath(); g.moveTo(x + Math.cos(a) * 7, Math.sin(a) * 7); g.lineTo(x + Math.cos(a) * 17, Math.sin(a) * 15); g.stroke(); } } blob(g, x, 0, c, c); g.fillStyle = "#f0f3e4"; g.fill(); });
        [[-30, 16], [-8, -16], [48, 16], [54, -12]].forEach(p => { blob(g, p[0], p[1], 6, 6); g.fillStyle = "#8a7f4c"; g.fill(); });
      }
    },
    euglena(g, m, o, t) {                                                                             // spindle, green chloroplasts, red eyespot, flagellum at the front
      const w = 1 + .12 * Math.sin(t * 2 + m.p); g.beginPath(); g.moveTo(-30, 0); g.quadraticCurveTo(-8, -10 * w, 16, -7); g.quadraticCurveTo(25, -4, 25, 0); g.quadraticCurveTo(25, 4, 16, 7); g.quadraticCurveTo(-8, 10 * w, -30, 0); g.closePath(); g.fillStyle = "#9cc65f"; g.fill(); g.strokeStyle = "#4f7a26"; g.lineWidth = Math.max(.9, o.per * .6); g.stroke();
      if (o.i > 0) { g.strokeStyle = "#5d6a48"; g.lineWidth = .8; g.beginPath(); g.moveTo(24, 0); for (let k = 1; k < 16; k++) g.lineTo(24 + k * 2.2, Math.sin(k * .8 - t * 16) * 3.4); g.stroke(); }
      if (o.i === 2) { g.fillStyle = "#3f8a23"; [[-14, -2], [-8, 3], [-3, -4], [3, 3], [8, -3], [-1, 1]].forEach(p => { blob(g, p[0], p[1], 3.2, 1.9, .5); g.fill(); }); blob(g, 1, 0, 3.4, 3); g.fillStyle = "#cfe0a4"; g.fill(); blob(g, 18, -2.2, 1.9, 1.6); g.fillStyle = "#d6361f"; g.fill(); }
    },
    diatom(g, m, o) {                                                                                 // boat-shaped silica case with fine cross lines
      g.beginPath(); g.moveTo(-38, 0); g.quadraticCurveTo(0, -17, 38, 0); g.quadraticCurveTo(0, 17, -38, 0); g.closePath(); g.fillStyle = "#d9c37a"; g.fill(); g.strokeStyle = "#7a6426"; g.lineWidth = Math.max(1.2, o.per * .6); g.stroke();
      if (o.i > 0) { g.fillStyle = "#a88a2f"; blob(g, -13, 0, 11, 4); g.fill(); blob(g, 13, 0, 11, 4); g.fill(); }
      if (o.i === 2) { g.strokeStyle = "rgba(95,76,24,.7)"; g.lineWidth = .5; for (let x = -32; x <= 32; x += 2.6) { const y = 8 * (1 - (x / 38) * (x / 38)); g.beginPath(); g.moveTo(x, -y); g.lineTo(x, y); g.stroke(); } g.lineWidth = .8; g.beginPath(); g.moveTo(-36, 0); g.lineTo(36, 0); g.stroke(); }
    },
    spirogyra(g, m, o) {                                                                              // unbranched filament, one spiral chloroplast in each cell
      const n = 14, L = 120, w = 24; for (let k = 0; k < n; k++) {
        const x = (k - n / 2) * L; g.fillStyle = "rgba(214,232,190,.9)"; g.fillRect(x, -w, L, w * 2); g.strokeStyle = "#56763a"; g.lineWidth = Math.max(2, o.per * .7); g.strokeRect(x, -w, L, w * 2);
        g.strokeStyle = "#3f9128"; g.lineWidth = 7; g.beginPath(); for (let j = 0; j <= 40; j++) { const X = x + 5 + j / 40 * (L - 10), Y = Math.sin(j / 40 * Math.PI * 5) * (w - 6); j ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke();
        if (o.i === 2) { blob(g, x + L / 2, 0, 6, 5); g.fillStyle = "#a9b98a"; g.fill(); g.fillStyle = "#e4f0c8"; for (let j = 4; j < 40; j += 8) { blob(g, x + 5 + j / 40 * (L - 10), Math.sin(j / 40 * Math.PI * 5) * (w - 6), 2.2, 2.2); g.fill(); } }
      }
    },
    bacteria(g, m, o, t) { if (o.i < 2) return; g.fillStyle = "#6f7560"; for (let k = 0; k < 7; k++) { g.save(); g.translate(Math.sin(k * 2.3 + m.p) * 30 + Math.sin(t * 5 + k * 3) * .8, Math.cos(k * 1.7 + m.p) * 26 + Math.cos(t * 6 + k) * .8); g.rotate(k); g.fillRect(-1.6, -.45, 3.2, .9); g.restore(); } }
  };
  const SPEED = { paramecium: 260, euglena: 60, diatom: 6, spirogyra: 0, bacteria: 0 }, REACH = { paramecium: 130, euglena: 70, diatom: 45, spirogyra: 860, bacteria: 50 };
  const where = (m, t) => { const v = SPEED[m.kind]; if (!v) return [m.x, m.y, m.a]; const w = .16 * m.v, R = v * m.v / w * .5, a = m.a + t * w; return [m.x + Math.cos(a) * R, m.y + Math.sin(a) * R, a + Math.PI / 2]; };
  const water = A => (g, o) => A.forEach(m => { const [x, y, a] = where(m, o.t); if (!inBox(o.box, x, y, REACH[m.kind])) return; g.save(); g.translate(x, y); g.rotate(a); g.scale(m.s, m.s); ART[m.kind](g, m, o, o.t); g.restore(); });

  const POND = LIVE(911, [["paramecium", 16], ["euglena", 60], ["diatom", 70], ["spirogyra", 7]]), HAY = LIVE(77, [["paramecium", 95], ["bacteria", 900]]), PADDY = LIVE(3001, [["euglena", 130], ["diatom", 130], ["spirogyra", 5], ["paramecium", 6]]);
  const SPECS = [
    { id: "onion", name: "ලූනු අපිචර්මීය සිවිය", peel: true, color: 0xf4efd8, focus: 58, draw: onion, see: "දිගටි, රික්තකයක් සහිත සෛල පේළි; සෛල බිත්තිය; සෛල ප්ලාස්මය; පැත්තකට තල්ලු වූ න්‍යෂ්ටිය", ask: ["ලූනු අපිචර්මීය සෛලවල හරිතලව දක්නට ලැබේ ද?", ["ඔව්", "නැත"], 1, "ලූනු බල්බයේ ශල්ක පත්‍ර ආලෝකයට නිරාවරණය නොවන බැවින් ඒවායේ හරිතලව නැත."] },
    { id: "rhoeo", name: "Rhoeo (Tradescantia) අපිචර්මීය සිවිය", peel: true, color: 0xa14f9e, focus: 55, draw: rhoeo, see: "දම් පැහැති රික්තක යුෂය සහිත බහුඅස්‍රාකාර සෛල; හරිතලව සහිත පාලක සෛල දෙකකින් වට වූ පූටිකා", ask: ["දම් පැහැය ඇත්තේ සෛලයේ කුමන කොටසේ ද?", ["සෛල බිත්තියේ", "රික්තකයේ", "න්‍යෂ්ටියේ"], 1, "දම් පැහැති ඇන්තොසයනින් වර්ණකය රික්තක යුෂයේ ද්‍රාවණය වී ඇත."] },
    { id: "cheek", name: "මුඛ කුහර ආස්තරණයෙන් ගත් සෛල", color: 0xe9e6de, focus: 61, draw: cheek, see: "අක්‍රමවත් හැඩැති තුනී සෛල; සෛල පටලය; මධ්‍යයේ න්‍යෂ්ටිය; සෛල බිත්තියක් නැත", seen: (V, f) => CHEEK.some(c => Math.hypot(c.x - V.x, c.y - V.y) < f * .42), ask: ["මේ සෛලවල නොමැත්තේ කුමක් ද?", ["න්‍යෂ්ටිය", "සෛල පටලය", "සෛල බිත්තිය"], 2, "සත්ත්ව සෛලවල සෛල බිත්තියක් නැත."] },
    { id: "pond", name: "පොකුණු ජලය", live: true, tint: "#eef2e2", color: 0xcfe0c0, focus: 60, draw: water(POND), see: "Paramecium, Euglena, ඩයටම හා සර්පිල හරිතලවයක් සහිත Spirogyra සූත්‍රිකා", ask: ["සර්පිලාකාර හරිතලවයක් සහිත සූත්‍රිකාව කුමක් ද?", ["Paramecium", "Spirogyra", "ඩයටමයක්"], 1, "Spirogyra සෛලවල සර්පිලාකාර හරිතලව ඇත."] },
    { id: "hay", name: "පිදුරු පල් කළ ජලය", live: true, tint: "#f0ead2", color: 0xe0cf98, focus: 60, draw: water(HAY), see: "පක්ෂ්ම මගින් පිහිනන Paramecium විශාල සංඛ්‍යාවක්; අධිබලයෙන් ඉතා කුඩා බැක්ටීරියා", ask: ["Paramecium සංචරණය කරන්නේ කුමක් ආධාරයෙන් ද?", ["පක්ෂ්ම", "කශිකා", "ව්‍යාජ පාද"], 0, "Paramecium දේහය පුරා ඇති පක්ෂ්ම මගින් පිහිනයි."] },
    { id: "paddy", name: "කුඹුරු ජලය", live: true, tint: "#edf0da", color: 0xc4d49c, focus: 60, draw: water(PADDY), see: "Euglena, ඩයටම, සූත්‍රිකාමය ඇල්ගී හා Paramecium", ask: ["Euglena හි රතු පැහැති ලපය කුමක් ද?", ["න්‍යෂ්ටිය", "අක්ෂි ලපය", "ආහාර රික්තකය"], 1, "අක්ෂි ලපය ආලෝකයේ දිශාව හඳුනා ගැනීමට උපකාරී වේ."] }
  ];

  const css = document.createElement("style");
  css.textContent = ".px-eye{display:grid;place-items:center;margin:2px 0 10px}.px-eye canvas{width:min(100%,360px);aspect-ratio:1;border-radius:50%;background:#050506;touch-action:none;cursor:grab;box-shadow:0 0 0 10px #15171b,0 10px 26px rgba(0,0,0,.35);margin:10px}" +
    ".px-eyes{display:grid;grid-template-columns:minmax(92px,.8fr) 2fr;gap:12px;align-items:center;margin:10px 0;font:700 .8rem/1.35 var(--px-si)}.px-eyes input{width:100%;min-width:0;height:32px;accent-color:var(--accent)}.px-eyes input:disabled{opacity:.35}.px-eyem{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0}.px-eyem .px-btn{font-size:1.05rem;padding:9px 0}.px-chips+.px-eyes{margin-top:14px}.px-num{display:flex;gap:8px;align-items:center}.px-num input{flex:1;min-width:0}";
  document.head.appendChild(css);

  PX.bio = { Scope, Eye, OBJ, EYE, rng, on, SRC, camSet, blob, inBox, SPECS, ART, hash, nudged, cellPath, hexPts };

  /* ============================================================
     2 The light microscope
     ============================================================ */
  PX.register({ id: "scope_b2", guide: guide2, build: build2 });
  const PART = [
    ["eyepiece", "උපනෙත", "අවනෙතෙන් සෑදෙන ප්‍රතිබිම්බය තවදුරටත් විශාල කරයි (10×). ඇස තබා බලන්නේ මෙතැනිනි. වෙනත් බලයක් ඇති උපනෙතකට මාරු කළ හැකි ය."],
    ["tube", "අණ්වීක්ෂ බඳ", "උපනෙත හා අවනෙත අතර නියත දුර පවත්වා ගෙන, ආලෝකය ඒ හරහා ගමන් කරවයි."],
    ["nose", "අවනෙත් රඳවනය", "අවනෙත් සවි වී ඇති, භ්‍රමණය කළ හැකි කොටසයි. අවශ්‍ය අවනෙත නියමිත ස්ථානයට ගෙන එයි."],
    ["objective", "අවනෙත්", "නිදර්ශකයේ පළමු විශාලිත ප්‍රතිබිම්බය සාදයි: අවබල (4×), මධ්‍යබල (10×) හා අධිබල (40×)."],
    ["stage", "වේදිකාව", "කදාව තබන තලයයි. මධ්‍යයේ ඇති වෘත්තාකාර විවරයෙන් ආලෝකය නිදර්ශකයට ලැබේ."],
    ["clips", "වේදිකා ක්ලිප", "කදාව නොසෙල්වී වේදිකාව මත රඳවා තබයි."],
    ["condenser", "කන්ඩෙන්සරය", "ආලෝක කිරණ නිදර්ශකය මතට නාභිගත කරයි."],
    ["diaphragm", "ප්‍රාචීරය", "නිදර්ශකයට ලැබෙන ආලෝක ප්‍රමාණය පාලනය කරයි."],
    ["mirror", "දර්පණය", "ආලෝකය පරාවර්තනය කර කන්ඩෙන්සරය හා වේදිකාවේ විවරය හරහා යොමු කරයි. අවශ්‍ය ලෙස හැරවිය හැකි ය."],
    ["coarse", "දළ සීරුමාරුව", "වේදිකාව වැඩි දුරක් චලනය කර ප්‍රතිබිම්බය ආසන්න වශයෙන් නාභිගත කරයි. අධිබලය යටතේ භාවිත නොකරයි."],
    ["fine", "සියුම් සීරුමාරුව", "ඉතා සුළු චලනයකින් ප්‍රතිබිම්බය තියුණු කරයි."],
    ["arm", "අණ්වීක්ෂයේ දේහය", "බඳ හා වේදිකාව දරා සිටියි. අණ්වීක්ෂය ගෙන යන විට අල්ලන්නේ මෙතැනිනි; අනෙක් අත පාදය යට තබයි."],
    ["base", "පාදය", "අණ්වීක්ෂය මේසය මත ස්ථායීව රඳවයි."]
  ];

  function build2(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui, scope = Scope(B, 0, 0), eye = Eye(ctx, scope);
    const tall = st.camera.aspect < .9, VIEW = { all: { theta: .75, phi: 1.2, dist: tall ? 66 : 56, target: new T.Vector3(0, 16, 0) }, bench: { theta: .15, phi: .72, dist: tall ? 34 : 28, target: new T.Vector3(19, 1, 9) }, stage: { theta: .5, phi: 1.08, dist: tall ? 34 : 28, target: new T.Vector3(0, 13.5, 0) } };
    camSet(st, VIEW.all);
    const rec = PX.store.get("px-scope_b2", { parts: {}, rows: [], ans: {} }), save = () => PX.store.set("px-scope_b2", rec);
    const S = { step: 1, part: null, sp: 0, ready: false, busy: false, dead: false };
    const tag = st.label("", new T.Vector3(0, 36, 0), "tag").visible(false);

    // the slide being prepared on the bench
    const prep = new T.Group(); prep.position.set(19, .1, 9); B.scene.add(prep);
    const glassM = new T.MeshPhysicalMaterial({ color: 0xdff2fa, transparent: true, opacity: .55, roughness: .04, depthWrite: false });
    prep.add(new T.Mesh(new T.BoxGeometry(11.4, .16, 3.8), glassM));
    const drop = new T.Mesh(new T.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), B.kit.liquid(0xcfe6f5, .5)); drop.scale.set(1.5, .5, 1.5); drop.position.y = .09; prep.add(drop);
    const peel = new T.Mesh(new T.BoxGeometry(1.5, .04, 1.2), new T.MeshStandardMaterial({ color: 0xf4efd8, transparent: true, opacity: .9, roughness: .6 })); prep.add(peel);
    const cover = new T.Group(), cg = new T.Mesh(new T.BoxGeometry(3, .05, 3), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .42, roughness: .02, depthWrite: false })); cg.position.x = 1.5; cover.add(cg); prep.add(cover);
    const needle = new T.Group(), nh = new T.Mesh(new T.CylinderGeometry(.22, .28, 5, 14), new T.MeshStandardMaterial({ color: 0x9a5b2c, roughness: .6 })), nt = new T.Mesh(new T.CylinderGeometry(.05, .02, 2.6, 8), new T.MeshStandardMaterial({ color: 0xc8ced4, metalness: .9, roughness: .25 })); nh.position.y = 5; nt.position.y = 1.3; needle.add(nh, nt); needle.rotation.z = -.95; prep.add(needle);
    const pip = new T.Group(), pg = new T.Mesh(new T.CylinderGeometry(.35, .1, 6, 16), glassM.clone()), pb = new T.Mesh(new T.SphereGeometry(.7, 18, 14), new T.MeshStandardMaterial({ color: 0xb23a48, roughness: .6 })); pg.position.y = 3; pb.position.y = 6.5; pb.scale.y = 1.4; pip.add(pg, pb); prep.add(pip);
    function clean() { drop.visible = peel.visible = cover.visible = needle.visible = pip.visible = false; cover.rotation.z = 0; st.invalidate(); }
    clean();

    const look = (k, ms) => { ctx.setViewBtn(k); return st.fly(VIEW[k], ms); };
    const tween = (ms, f) => S.dead ? Promise.resolve() : st.tween(ms, f);
    async function makeSlide() {
      if (S.busy) return; S.busy = true; S.ready = false; render(); clean(); scope.slide.visible = false; const sp = SPECS[S.sp]; look("bench", 800);
      peel.material.color.setHex(sp.color); drop.material.color.setHex(sp.peel ? 0xcfe6f5 : sp.color);
      pip.visible = true; await tween(700, k => pip.position.set(4 - 4 * k, 6 - 4.6 * k, 0)); drop.visible = true; await tween(500, k => drop.scale.set(1.5 * k + .01, .5 * k + .01, 1.5 * k + .01)); await tween(450, k => pip.position.set(4 * k, 1.4 + 5 * k, 0)); pip.visible = false;
      if (sp.peel) { peel.visible = true; await tween(800, k => peel.position.set(-5 * (1 - k), .3 + 4 * (1 - k), 0)); }
      cover.visible = needle.visible = true; cover.position.set(-1.5, .16, 0);                         // one edge touches the water first, then the needle lets it down slowly
      await tween(500, k => { cover.rotation.z = .85; cover.position.y = .16 + 3 * (1 - k); const a = .85; needle.position.set(-1.5 + 3 * Math.cos(a), cover.position.y + 3 * Math.sin(a), 0); });
      await tween(1700, k => { const a = .85 * (1 - k) + .02; cover.rotation.z = a; needle.position.set(-1.5 + 3 * Math.cos(a), .16 + 3 * Math.sin(a), 0); drop.scale.set(1.5 + .5 * k, .5 - .42 * k, 1.5 + .5 * k); peel.position.y = .3 - .16 * k; });
      await tween(400, k => needle.position.set(1.5 + 4 * k, .2 + 3 * k, 0)); needle.visible = false;
      if (S.dead) return; S.busy = false; S.ready = true; render();
    }
    async function toStage() {
      if (S.busy || !S.ready) return; S.busy = true; const p0 = prep.position.clone(), to = new T.Vector3(0, 13, 0); look("stage", 900);
      await tween(900, k => { prep.position.lerpVectors(p0, to, k); prep.position.y += Math.sin(k * Math.PI) * 5; prep.scale.setScalar(1 - .33 * k); }); if (S.dead) return;
      prep.position.copy(p0); prep.scale.setScalar(1); clean(); scope.slide.visible = true; eye.set(SPECS[S.sp]); S.busy = false; S.step = 3; ctx.scrollPane(); render();
    }
    function pick(k) { S.part = k; rec.parts[k] = 1; save(); scope.mark(k); const p = PART.find(q => q[0] === k), m = scope.parts[k][0], w = new T.Vector3(); new T.Box3().setFromObject(m).getCenter(w); w.y += 2; tag.text(p[1]).set(w).visible(true); render(); }
    st.onTap = ndc => { if (S.step !== 1) return; const k = scope.hit(ndc); if (k) pick(k); };

    function table() {
      const r = rec.rows.map(x => { const o = OBJ[x.i], sp = SPECS.find(q => q.id === x.id); return "<tr><td>" + sp.name + "</td><td>" + o.name + " " + o.x + "×</td><td>" + EYE * o.x + "×</td></tr>"; }).join("");
      return '<div class="px-tbl"><h4>නිරීක්ෂණ (' + rec.rows.length + ")" + (r ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" + (r ? '<div class="px-tw"><table><thead><tr><th>නිදර්ශකය</th><th>අවනෙත</th><th>මුළු විශාලනය</th></tr></thead><tbody>' + r + "</tbody></table></div>" : '<div class="px-empty">තවම නිරීක්ෂණ සටහන් කර නැත.</div>') + "</div>";
    }
    function render() {
      if (S.dead) return; const sp = SPECS[S.sp], n = PART.filter(p => rec.parts[p[0]]).length; let h = "";
      tag.visible(S.step === 1 && !!S.part); if (S.step !== 1) scope.mark(null);
      if (S.step === 1) {
        const p = PART.find(q => q[0] === S.part);
        h = ui.step(1, 3, "අණ්වීක්ෂයේ කොටස් හඳුනා ගැනීම", "ත්‍රිමාණ අණ්වීක්ෂයේ කොටසක් හෝ පහත නමක් ස්පර්ශ කරන්න. කොටස් සියල්ල හා ඒවායේ කෘත්‍ය බලන්න (" + n + " / " + PART.length + ").",
          (p ? '<p class="px-tip"><b>' + p[1] + ":</b> " + p[2] + "</p>" : "") + '<div class="px-chips">' + PART.map(q => '<button type="button" class="px-chip" data-p="' + q[0] + '" aria-pressed="' + (q[0] === S.part) + '">' + q[1] + (rec.parts[q[0]] ? '<span class="ok">✓</span>' : "") + "</button>").join("") + '</div><div class="px-row"><button type="button" class="px-btn wide' + (n === PART.length ? " pri" : "") + '" id="pxNext">නිදර්ශකය සකස් කරන්න</button></div>');
      } else if (S.step === 2) {
        h = ui.step(2, 3, "තාවකාලික කදාව සකස් කිරීම", sp.peel ? "පිරිසිදු කදාවක් මධ්‍යයේ ජල බිංදුවක් තබා, සියුම් පින්සලකින් තුනී සිවිය ඊට මාරු කරන්න. වැසුම් පෙත්තේ එක් දාරයක් ජලයට ස්පර්ශ කර, නැංවුම් කටුව ආධාරයෙන් සෙමින් පහත් කරන්න. එවිට වායු බුබුළු සිර නොවේ." : "පිරිසිදු කදාවක් මධ්‍යයේ සාම්පලයෙන් බිංදුවක් තබන්න. වැසුම් පෙත්තේ එක් දාරයක් බිංදුවට ස්පර්ශ කර, නැංවුම් කටුව ආධාරයෙන් සෙමින් පහත් කරන්න.",
          '<div class="px-chips">' + SPECS.map((q, i) => '<button type="button" class="px-chip" data-s="' + i + '" aria-pressed="' + (i === S.sp) + '"' + (S.busy ? " disabled" : "") + ">" + q.name + (rec.rows.some(r => r.id === q.id) ? '<span class="ok">✓</span>' : "") + "</button>").join("") + "</div>" +
          '<div class="px-row"><button type="button" class="px-btn wide' + (S.ready ? "" : " pri") + '" id="pxMake"' + (S.busy ? " disabled" : "") + ">" + (S.ready ? "නැවත සකස් කරන්න" : "කදාව සකස් කරන්න") + '</button><button type="button" class="px-btn wide' + (S.ready ? " pri" : "") + '" id="pxPut"' + (S.ready && !S.busy ? "" : " disabled") + ">වේදිකාව මත තබන්න</button></div>" + '<div class="px-row"><button type="button" class="px-btn sm" id="pxBack">← අණ්වීක්ෂයේ කොටස්</button></div>');
      } else {
        const o = OBJ[eye.V.i], got = rec.rows.some(r => r.id === sp.id && r.i === eye.V.i), a = rec.ans[sp.id];
        h = ui.step(3, 3, sp.name, eye.V.i === 0 ? "අවබලයෙන් ආරම්භ කරන්න. දර්පණය සකසා ආලෝකය ලබා ගෙන, දළ සීරුමාරුවෙන් ප්‍රතිබිම්බය සොයා, සියුම් සීරුමාරුවෙන් තියුණු කරන්න." : eye.V.i === 1 ? "මධ්‍යබලය: කදාව මධ්‍යයට ගෙන, සීරුමාරුවෙන් තියුණු ප්‍රතිබිම්බයක් ලබා ගන්න." : "අධිබලය: සියුම් සීරුමාරුව පමණක් භාවිත කරන්න. ආලෝකය වැඩි කිරීමට ද අවශ්‍ය වේ.",
          eye.html() + (got ? '<p class="px-tip">✓ මුළු විශාලනය = උපනෙත ' + EYE + "× × අවනෙත " + o.x + "× = <b>" + EYE * o.x + "×</b>. පෙනෙන දේ: " + sp.see + ".</p>"
            : '<label class="px-in-row"><span>මුළු විශාලනය (උපනෙත ' + EYE + "×)</span><input class=\"px-in\" id=\"pxMag\" type=\"number\" inputmode=\"numeric\" placeholder=\"?\"></label>" + '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">නිරීක්ෂණය සටහන් කරන්න</button></div>') +
          (got ? '<p style="margin-top:12px"><b>' + sp.ask[0] + '</b></p><div class="px-chips">' + sp.ask[1].map((t, i) => '<button type="button" class="px-chip" data-q="' + i + '" aria-pressed="' + (a === i) + '">' + t + (a != null && i === sp.ask[2] ? '<span class="ok">✓</span>' : "") + "</button>").join("") + "</div>" + (a != null ? '<p class="px-tip">' + (a === sp.ask[2] ? "✓ නිවැරදියි. " : "නිවැරදි පිළිතුර: " + sp.ask[1][sp.ask[2]] + ". ") + sp.ask[3] + "</p>" : "") : "") +
          '<div class="px-row"><button type="button" class="px-btn wide" id="pxNew">වෙනත් නිදර්ශකයක්</button></div>');
      }
      ctx.pane.innerHTML = h + table(); wire();
    }
    function wire() {
      const p = ctx.pane, sp = SPECS[S.sp];
      on(p, "#pxClear", async () => { if (await LumenPick.ask("නිරීක්ෂණ මකන්නද?")) { rec.rows = []; rec.ans = {}; save(); ctx.results.clear(); render(); } });
      p.querySelectorAll("[data-p]").forEach(b => b.onclick = () => pick(b.dataset.p));
      on(p, "#pxNext", () => { S.step = 2; look("bench"); ctx.scrollPane(); render(); }); on(p, "#pxBack", () => { if (S.busy) return; S.step = 1; look("all"); render(); });
      p.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { S.sp = +b.dataset.s; S.ready = false; clean(); render(); });
      on(p, "#pxMake", makeSlide); on(p, "#pxPut", toStage);
      on(p, "#pxNew", () => { S.step = 2; S.ready = false; scope.slide.visible = false; clean(); look("bench"); ctx.scrollPane(); render(); });
      if (S.step === 3) eye.wire(render);
      on(p, "#pxRec", () => {
        const w = eye.why(); if (w) return ctx.hint(w, 3400);
        const v = +p.querySelector("#pxMag").value; if (!v) return ctx.hint("මුළු විශාලනය ගණනය කර ලියන්න.", 2600);
        if (v !== EYE * OBJ[eye.V.i].x) return ctx.hint("නැවත බලන්න: මුළු විශාලනය = උපනෙතේ බලය × අවනෙතේ බලය", 3600);
        rec.rows.push({ id: sp.id, i: eye.V.i }); save(); ctx.results.add({ id: sp.id, x: v, ts: Date.now() }); render();
      });
      p.querySelectorAll("[data-q]").forEach(b => b.onclick = () => { rec.ans[sp.id] = +b.dataset.q; save(); render(); });
    }
    ctx.views([["all", "සම්පූර්ණ"], ["stage", "වේදිකාව"], ["bench", "කදාව"]], "all", k => st.fly(VIEW[k]));
    render(); ctx.hint("කොටසක් ස්පර්ශ කරන්න · ඇඟිල්ලකින් කරකවන්න", 3200);
    return { dispose() { S.dead = true; eye.dispose(); }, eye, S, scope };
  }

  function guide2() {
    return SRC + "2</div><h3>ආලෝක අණ්වීක්ෂයේ කොටස් සහ එහි කෘත්‍ය හඳුනා ගැනීම හා නිදර්ශක නිරීක්ෂණය සඳහා අණ්වීක්ෂය භාවිතය</h3>" +
      "<h4>අරමුණු</h4><p>• අණ්වීක්ෂයේ කොටස් නම් කර ඒවායේ කෘත්‍ය පැහැදිලි කිරීම<br>• සජීව පටක හා සෛලවල තාවකාලික කදා සකස් කිරීම<br>• අණ්වීක්ෂය නිවැරදිව හසුරුවමින් නිදර්ශක නිරීක්ෂණය කිරීම<br>• විශාලනය ගණනය කිරීම හා සෛල නිවැරදි සමානුපාතයට ඇඳීම</p>" +
      "<h4>අවශ්‍ය දේ</h4><p>අවබල, මධ්‍යබල හා අධිබල අවනෙත් සහිත ආලෝක අණ්වීක්ෂය, පිරිසිදු වියළි කදා හා වැසුම් පෙති, බීකරය, ඔරලෝසු වීදුරු හෝ පෙට්‍රි දීසි, සියුම් පින්සල, රේසර් තල, නැංවුම් කටු; ලූනු හා Rhoeo අපිචර්මීය සිවි, මුඛ කුහර ආස්තරණයෙන් ගත් සෛල, කුඹුරු ජලය, පොකුණු ජලය, පිදුරු පල් කළ ජලය.</p>" +
      "<h4>කදාව සකස් කිරීම</h4><p>1. ලූනු හෝ Rhoeo අපිචර්මයෙන් තුනී සිවියක් ගෙන ජලයට දමන්න.<br>2. කදාවේ මධ්‍යයේ ඇති ජල බිංදුවට එය සියුම් පින්සලකින් මාරු කරන්න.<br>3. වැසුම් පෙත්ත ජල බිංදුවේ දාරයට ස්පර්ශ කර, නැංවුම් කටුවකින් රඳවා ගෙන සෙමින් පහත් කරන්න. වායු බුබුළු සිර වීමට ඉඩ නොදෙන්න.</p>" +
      "<h4>නිරීක්ෂණය</h4><p>1. කදාව වේදිකාව මත තබා අවබල අවනෙත නියමිත ස්ථානයට ගන්න.<br>2. දර්පණය සකසා ප්‍රශස්ත ආලෝකය ලබා ගන්න.<br>3. දළ සීරුමාරුවෙන් ප්‍රතිබිම්බය ලබා ගෙන සියුම් සීරුමාරුවෙන් පැහැදිලි කරන්න.<br>4. රඳවනය කරකවා මධ්‍යබලයට, ඉන්පසු අධිබලයට යන්න. අධිබලය යටතේ සියුම් සීරුමාරුව පමණක් භාවිත කරන්න.<br>5. එක් එක් බලය යටතේ පෙනෙන දේ සටහන් කර රූපසටහන් අඳින්න.</p>" +
      "<h4>ගණනය</h4><p>මුළු විශාලනය = උපනෙතේ බලය × අවනෙතේ බලය<br>රූපසටහනක විශාලනය = රූපයේ දිග ÷ වස්තුවේ සැබෑ දිග</p>" +
      "<h4>මතක තබා ගන්න</h4><p>• අණ්වීක්ෂයෙන් පෙනෙන ප්‍රතිබිම්බය යටිකුරු ය; කදාව දකුණට ගෙන යන විට ප්‍රතිබිම්බය වමට යයි.<br>• බලය වැඩි වන විට දෘෂ්ටි ක්ෂේත්‍රය කුඩා වන අතර වැඩි ආලෝකයක් අවශ්‍ය වේ.</p>";
  }
})();
