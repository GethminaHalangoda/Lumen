/* Lumen Practicals · Physics · Experiments 19 and 20 (NIE A/L Physics Practical Handbook)
   19: Adjustment of a spectrometer and using it to find the refracting angle of a prism.
   20: Angle of minimum deviation and the refractive index of the prism material, with the spectrometer.

   One 3D spectrometer serves both. The optics are exact: reflections from the prism faces (19) and
   refraction through the prism (20) are traced with vectors in the plane of the table; the levelling
   screws P, Q, R tilt the table for real, and a tilted face lifts or lowers the slit image in the
   eyepiece. Readings come from a main scale in half degrees and a 30-division vernier (least count 1′). */
(function () {
  "use strict";
  const PX = window.PX;
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const AXIS_Y = 10.4;                 // height of the optical axis (cm)
  const FOV = 1.25;                    // half field of view of the telescope (degrees)

  /** The prism on this device: a real prism angle near 60° and n for sodium light; the same in both labs. */
  function prismData() {
    let p = PX.store.get("px-spectro", null);
    if (!p || !p.A) { p = { A: 60 + (Math.random() * 2 - 1) * 0.12, n: 1.5168, off: 30 + Math.random() * 280 }; PX.store.set("px-spectro", p); }
    return p;
  }
  const norm360 = a => ((a % 360) + 360) % 360;
  const dms = a => { a = norm360(a); let d = Math.floor(a), m = Math.round((a - d) * 60); if (m === 60) { d = (d + 1) % 360; m = 0; } return d + "° " + String(m).padStart(2, "0") + "′"; };
  const dmsSpan = a => { const d = Math.floor(a + 1e-9), m = Math.round((a - d) * 60); return m === 60 ? (d + 1) + "° 00′" : d + "° " + String(m).padStart(2, "0") + "′"; };
  const roundMin = a => Math.round(a * 60) / 60;

  /* 2D vectors in the plane of the table: x to the right, y away from the student (azimuth anticlockwise from above) */
  const V2 = (x, y) => ({ x, y });
  const add = (a, b) => V2(a.x + b.x, a.y + b.y), sub = (a, b) => V2(a.x - b.x, a.y - b.y), mul = (a, k) => V2(a.x * k, a.y * k);
  const dot = (a, b) => a.x * b.x + a.y * b.y, len = a => Math.hypot(a.x, a.y), unit = a => mul(a, 1 / len(a));
  const rot = (v, deg) => { const c = Math.cos(deg * D2R), s = Math.sin(deg * D2R); return V2(v.x * c - v.y * s, v.x * s + v.y * c); };
  const ang = v => norm360(Math.atan2(v.y, v.x) * R2D);
  const dirOf = deg => V2(Math.cos(deg * D2R), Math.sin(deg * D2R));
  function refract(d, n, n1, n2) {            // d unit incident, n unit normal against d (d·n < 0)
    const r = n1 / n2, c = -dot(n, d), k = 1 - r * r * (1 - c * c);
    if (k < 0) return null;
    return unit(add(mul(d, r), mul(n, r * c - Math.sqrt(k))));
  }
  function hitSeg(p, d, a, b) {
    const e = sub(b, a), den = d.x * (-e.y) + d.y * e.x;
    if (Math.abs(den) < 1e-12) return null;
    const w = sub(a, p), t = (w.x * (-e.y) + w.y * e.x) / den, u = (d.x * w.y - d.y * w.x) / den;
    return t > 1e-6 && u >= 0 && u <= 1 ? { t, u, p: add(p, mul(d, t)) } : null;
  }

  /* ============================================================
     The spectrometer (shared by both labs)
     ============================================================ */
  function Spectrometer(ctx, opts) {
    const T = ctx.THREE, st = ctx.stage, kit = PX.kit(T), scene = st.scene, P3 = (p, y) => new T.Vector3(p.x, y, -p.y);
    const pd = prismData();
    const dark = new T.MeshStandardMaterial({ color: 0x23272f, metalness: .55, roughness: .45 });
    const brass = new T.MeshStandardMaterial({ color: 0xb08d57, metalness: .85, roughness: .3 });
    const black = new T.MeshStandardMaterial({ color: 0x15171c, metalness: .3, roughness: .6 });
    const chrome = new T.MeshStandardMaterial({ color: 0xc9ced6, metalness: .95, roughness: .2 });

    // bench and a soft shadow
    const benchTex = kit.canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#3a3f47"; g.fillRect(0, 0, w, h); for (let i = 0; i < 2400; i++) { g.fillStyle = "rgba(255,255,255," + Math.random() * .03 + ")"; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
    benchTex.wrapS = benchTex.wrapT = T.RepeatWrapping; benchTex.repeat.set(3, 3);
    const bench = new T.Mesh(new T.BoxGeometry(120, 2, 80), new T.MeshStandardMaterial({ map: benchTex, roughness: .7 }));
    bench.position.y = -1; scene.add(bench);
    const sh = kit.shadow(40, 40, .35); sh.position.y = .02; scene.add(sh);

    // base, pillar
    const base = new T.Mesh(new T.CylinderGeometry(7, 8, 2.6, 48), dark); base.position.y = 1.3; scene.add(base);
    [0, 120, 240].forEach(a => { const f = new T.Mesh(new T.BoxGeometry(9, 1.4, 2.4), dark); const d = dirOf(a + 90); f.position.copy(P3(mul(d, 7), .7)); f.rotation.y = (a + 90) * D2R; scene.add(f); });
    const pillar = new T.Mesh(new T.CylinderGeometry(1.4, 1.8, 4.6, 24), dark); pillar.position.y = 4.9; scene.add(pillar);

    // main circular scale (half degrees, numbered every 10°) — fixed to the base
    const scaleTex = kit.canvasTex(2048, 2048, (g, W) => {
      const c = W / 2, rO = W / 2 - 6, rI = rO * (7.4 / 10);
      g.clearRect(0, 0, W, W);
      g.fillStyle = "#d7d2c4"; g.beginPath(); g.arc(c, c, rO, 0, Math.PI * 2); g.arc(c, c, rI, 0, Math.PI * 2, true); g.fill();
      g.strokeStyle = "#1a1a1a"; g.fillStyle = "#1a1a1a"; g.textAlign = "center"; g.textBaseline = "middle";
      for (let k = 0; k < 720; k++) {
        const az = k / 2, val = norm360(az + pd.off), a = -az * D2R;   // canvas y down: anticlockwise from above
        const major = Math.abs(val - Math.round(val / 10) * 10) < 1e-6, mid = Math.abs(val - Math.round(val)) < 1e-6 && !major;
        const l = major ? 46 : mid ? 30 : 18;
        g.lineWidth = major ? 3 : 1.6;
        g.beginPath(); g.moveTo(c + Math.cos(a) * rO, c + Math.sin(a) * rO); g.lineTo(c + Math.cos(a) * (rO - l), c + Math.sin(a) * (rO - l)); g.stroke();
        if (major) { g.save(); g.translate(c + Math.cos(a) * (rO - 76), c + Math.sin(a) * (rO - 76)); g.rotate(a + Math.PI / 2); g.font = "bold 30px sans-serif"; g.fillText(String(Math.round(val) % 360), 0, 0); g.restore(); }
      }
    });
    const scale = new T.Mesh(new T.RingGeometry(7.4, 10, 180, 1), new T.MeshStandardMaterial({ map: scaleTex, transparent: true, roughness: .55, metalness: .2 }));
    // RingGeometry UVs map the square canvas over the ring's bounding square
    scale.rotation.x = -Math.PI / 2; scale.position.y = 7.25; scene.add(scale);
    const scaleRim = new T.Mesh(new T.CylinderGeometry(10.1, 10.1, .5, 64, 1, true), dark); scaleRim.position.y = 7; scene.add(scaleRim);
    const scaleBack = new T.Mesh(new T.CylinderGeometry(10.05, 10.05, .3, 64), dark); scaleBack.position.y = 7.05; scene.add(scaleBack);

    // prism table with three levelling screws P, Q, R
    const table = new T.Group(); table.position.y = 8.2; scene.add(table);
    const lower = new T.Mesh(new T.CylinderGeometry(4.2, 4.2, .35, 40), dark); table.add(lower);
    const top = new T.Group(); top.position.y = 1.1; table.add(top);
    const plate = new T.Mesh(new T.CylinderGeometry(4.6, 4.6, .35, 48), new T.MeshStandardMaterial({ color: 0x2c3038, metalness: .5, roughness: .35 }));
    top.add(plate);
    // concentric lines and a centre mark on the plate
    const plateTex = kit.canvasTex(512, 512, (g, W) => { g.clearRect(0, 0, W, W); g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 2; [60, 120, 180, 240].forEach(r => { g.beginPath(); g.arc(W / 2, W / 2, r, 0, Math.PI * 2); g.stroke(); }); g.beginPath(); g.moveTo(W / 2 - 20, W / 2); g.lineTo(W / 2 + 20, W / 2); g.moveTo(W / 2, W / 2 - 20); g.lineTo(W / 2, W / 2 + 20); g.stroke(); });
    const plateTop = new T.Mesh(new T.CircleGeometry(4.55, 48), new T.MeshBasicMaterial({ map: plateTex, transparent: true, depthWrite: false }));
    plateTop.rotation.x = -Math.PI / 2; plateTop.position.y = .18; top.add(plateTop);
    const SCREW = { P: 210, Q: 330, R: 90 };          // table-local angles: the line QR is parallel to the AB face normal (120°)
    const screws = {};
    Object.keys(SCREW).forEach(k => {
      const d = dirOf(SCREW[k]), g = new T.Group();
      const rod = new T.Mesh(new T.CylinderGeometry(.18, .18, 1.6, 10), chrome); rod.position.y = .5; g.add(rod);
      const knob = new T.Mesh(new T.CylinderGeometry(.75, .75, .45, 18), brass); knob.position.y = -.25; g.add(knob);
      const groove = new T.Mesh(new T.TorusGeometry(.75, .06, 6, 18), black); groove.rotation.x = Math.PI / 2; groove.position.y = -.25; g.add(groove);
      g.position.copy(P3(mul(d, 3.6), 0)); table.add(g); screws[k] = { g, knob, h: 0 };
    });

    // the prism (vertex A near the centre, AB and AC the refracting faces)
    const L = 4.4, PH = 3.2;
    const shape = new T.Shape();
    const A2 = pd.A / 2, Av = V2(-1.25, 0), Bv = add(Av, mul(dirOf(A2), L)), Cv = add(Av, mul(dirOf(-A2), L));
    shape.moveTo(Av.x, Av.y); shape.lineTo(Bv.x, Bv.y); shape.lineTo(Cv.x, Cv.y); shape.closePath();
    const pg = new T.ExtrudeGeometry(shape, { depth: PH, bevelEnabled: false }); pg.rotateX(-Math.PI / 2);
    const glass = new T.MeshPhysicalMaterial({ color: 0xe6f4ff, transparent: true, opacity: .3, roughness: .03, ior: 1.5, envMapIntensity: 1.7, clearcoat: 1, depthWrite: false, side: T.DoubleSide });
    const prism = new T.Group();
    const pm = new T.Mesh(pg, glass); pm.renderOrder = 5; prism.add(pm);
    const pe = new T.LineSegments(new T.EdgesGeometry(pg), new T.LineBasicMaterial({ color: 0x8ab8d8, transparent: true, opacity: .9 })); pe.renderOrder = 6; prism.add(pe);
    prism.position.y = .18; top.add(prism);
    const prismLocal = { A: Av, B: Bv, C: Cv };

    // collimator (fixed, pointing along +x from the left) with slit and lamp
    const coll = new T.Group(); scene.add(coll);
    const cPost = new T.Mesh(new T.BoxGeometry(1.2, 6, 1.2), dark); cPost.position.set(-15, 5.2, 0); coll.add(cPost);
    const cArm = new T.Mesh(new T.BoxGeometry(10, 1, 1.4), dark); cArm.position.set(-10.5, 2.6, 0); coll.add(cArm);
    const cTube = new T.Mesh(new T.CylinderGeometry(1.05, 1.05, 14, 28), black); cTube.rotation.z = Math.PI / 2; cTube.position.set(-13, AXIS_Y, 0); coll.add(cTube);
    const cLens = new T.Mesh(new T.CylinderGeometry(1.15, 1.15, .6, 28), brass); cLens.rotation.z = Math.PI / 2; cLens.position.set(-6.2, AXIS_Y, 0); coll.add(cLens);
    const slitBox = new T.Mesh(new T.CylinderGeometry(1.3, 1.3, 1.2, 28), brass); slitBox.rotation.z = Math.PI / 2; slitBox.position.set(-20.4, AXIS_Y, 0); coll.add(slitBox);
    const slitFace = new T.Mesh(new T.PlaneGeometry(.12, 1.6), new T.MeshBasicMaterial({ color: 0xfff6c8 })); slitFace.rotation.y = -Math.PI / 2; slitFace.position.set(-21.02, AXIS_Y, 0); coll.add(slitFace);
    const cKnob = new T.Mesh(new T.CylinderGeometry(.5, .5, .8, 14), chrome); cKnob.position.set(-17, AXIS_Y + 1.3, 0); coll.add(cKnob);
    // lamp
    const lamp = new T.Group(); lamp.position.set(-25.5, 0, 0); scene.add(lamp);
    const lStand = new T.Mesh(new T.CylinderGeometry(.35, .5, AXIS_Y, 12), dark); lStand.position.y = AXIS_Y / 2; lamp.add(lStand);
    const lFoot = new T.Mesh(new T.CylinderGeometry(2, 2.2, .5, 24), dark); lFoot.position.y = .25; lamp.add(lFoot);
    const bulbMat = new T.MeshBasicMaterial({ color: 0xfff3c4 });
    const bulb = new T.Mesh(new T.SphereGeometry(1.1, 24, 16), bulbMat); bulb.position.y = AXIS_Y; lamp.add(bulb);
    const glowTex = kit.canvasTex(128, 128, (g, W) => { const r = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); r.addColorStop(0, "rgba(255,240,190,.95)"); r.addColorStop(.35, "rgba(255,210,120,.35)"); r.addColorStop(1, "rgba(255,200,100,0)"); g.fillStyle = r; g.fillRect(0, 0, W, W); });
    const glow = new T.Sprite(new T.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    glow.scale.set(7, 7, 1); glow.position.y = AXIS_Y; lamp.add(glow);
    function setLamp(kind) { const c = kind === "sodium" ? 0xffc23a : 0xfff3c4; bulbMat.color.setHex(c); glow.material.color.setHex(c); slitFace.material.color.setHex(kind === "sodium" ? 0xffd66b : 0xfff6c8); st.invalidate(); }

    // telescope on its arm, with the vernier, turning about the centre
    const tele = new T.Group(); scene.add(tele);
    const tArm = new T.Mesh(new T.BoxGeometry(9, .9, 1.6), dark); tArm.position.set(11, 7.75, 0); tele.add(tArm);
    const tPost = new T.Mesh(new T.BoxGeometry(1.2, 2.6, 1.2), dark); tPost.position.set(14.5, 9, 0); tele.add(tPost);
    const tTube = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 15, 28), black); tTube.rotation.z = Math.PI / 2; tTube.position.set(13.5, AXIS_Y, 0); tele.add(tTube);
    const tLens = new T.Mesh(new T.CylinderGeometry(1.2, 1.2, .6, 28), brass); tLens.rotation.z = Math.PI / 2; tLens.position.set(6.2, AXIS_Y, 0); tele.add(tLens);
    const tEye = new T.Mesh(new T.CylinderGeometry(.62, .7, 2.6, 20), brass); tEye.rotation.z = Math.PI / 2; tEye.position.set(22.3, AXIS_Y, 0); tele.add(tEye);
    const tKnob = new T.Mesh(new T.CylinderGeometry(.5, .5, .8, 14), chrome); tKnob.position.set(17, AXIS_Y + 1.35, 0); tele.add(tKnob);
    const vern = new T.Mesh(new T.RingGeometry(10.15, 11.1, 24, 1, -7.25 * D2R, 14.5 * D2R), new T.MeshStandardMaterial({ color: 0xcfc9b8, roughness: .5, side: T.DoubleSide }));
    vern.rotation.x = -Math.PI / 2; vern.position.y = 7.35; tele.add(vern);
    const tickMat = new T.MeshBasicMaterial({ color: 0x1a1a1a });
    for (let k = 0; k <= 30; k++) { const a = (-7.25 + k * 14.5 / 30) * D2R, l = k % 5 === 0 ? .55 : .32, t = new T.Mesh(new T.BoxGeometry(l, .02, .035), tickMat); t.position.set(Math.cos(a) * (10.15 + l / 2), 7.37, -Math.sin(a) * (10.15 + l / 2)); t.rotation.y = a; tele.add(t); }
    const vIdx = new T.Mesh(new T.BoxGeometry(1.2, .08, .06), new T.MeshBasicMaterial({ color: 0xd61f45 })); vIdx.position.set(10.6, 7.42, 0); tele.add(vIdx);

    // light beams (thin glowing lines)
    const beamMat = new T.LineBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: .9, depthTest: false });
    const beams = new T.Group(); beams.renderOrder = 9; scene.add(beams);
    let showBeams = true;
    function setBeams(paths) {
      while (beams.children.length) { const c = beams.children.pop(); c.geometry.dispose(); }
      if (!showBeams) { st.invalidate(); return; }
      paths.forEach(pts => { const l = new T.Line(new T.BufferGeometry().setFromPoints(pts.map(p => P3(p, AXIS_Y))), beamMat); l.renderOrder = 9; beams.add(l); });
      st.invalidate();
    }

    // labels
    const lab = (t, p) => st.label(t, p, "tag");
    const labels = [lab("සමාන්තරකය", new T.Vector3(-13, AXIS_Y + 2.4, 0)), lab("දුරේක්ෂය", new T.Vector3(0, 0, 0)), lab("ප්‍රිස්ම මේසය", new T.Vector3(0, 6.3, 5.6))];
    const sLabels = Object.keys(SCREW).map(k => st.label(k, new T.Vector3(), "pt"));

    // state
    const S = { alpha: 90, psi: 0, prismOn: false, lamp: "white", slitW: 70, fe: 12, ft: 15, fc: 88, fe0: 45 + Math.random() * 20, ft0: 40 + Math.random() * 25, fc0: 35 + Math.random() * 25, lift: 0 };
    function prismWorld() {               // the prism corners in the table plane, after the table's rotation
      const r = p => rot(p, S.psi);
      return { A: r(prismLocal.A), B: r(prismLocal.B), C: r(prismLocal.C) };
    }
    /** Table tilt from the screw heights: the horizontal part of the table's normal (radians, small). */
    function tilt() {
      const pts = Object.keys(SCREW).map(k => { const d = rot(dirOf(SCREW[k]), S.psi); return new T.Vector3(d.x * 3.6, screws[k].h, -d.y * 3.6); });
      const n = new T.Vector3().subVectors(pts[1], pts[0]).cross(new T.Vector3().subVectors(pts[2], pts[0])).normalize();
      if (n.y < 0) n.negate();
      return V2(n.x, -n.z);
    }
    function outwardNormal(a, b, inside) { const e = unit(sub(b, a)); let n = V2(-e.y, e.x); if (dot(n, sub(inside, a)) > 0) n = mul(n, -1); return n; }

    /** Every slit image the telescope could see: {az (deg), v (vertical shift, field radii), lit}. */
    function images() {
      const d = V2(1, 0), list = [];
      if (!S.prismOn) { list.push({ az: 0, v: 0, kind: "direct", path: [V2(-21, 0), V2(26, 0)] }); return list; }
      const w = prismWorld(), cen = mul(add(add(w.A, w.B), w.C), 1 / 3), t = tilt();
      if (opts.mode === "reflect") {
        // light from the collimator reflects from AB and AC (the part of the beam that misses the prism goes straight on)
        [[w.A, w.B], [w.A, w.C]].forEach(([a, b], i) => {
          const n = outwardNormal(a, b, cen);
          if (dot(d, n) >= -0.02) return;                       // face not lit
          const r = sub(d, mul(n, 2 * dot(d, n)));
          const mid = add(a, mul(sub(b, a), .45)), y0 = mid.y;
          const hp = V2(mid.x, y0);
          list.push({ az: ang(r), v: 2 * dot(t, n) * R2D / FOV, kind: i ? "AC" : "AB", path: [V2(-21, y0), hp, add(hp, mul(r, 24))] });
        });
        list.push({ az: 0, v: 0, kind: "direct", dim: true, path: [V2(-21, 2.6), V2(26, 2.6)] });
      } else {
        // refraction through AB then out of AC (sodium light)
        const n1 = outwardNormal(w.A, w.B, cen), n2 = outwardNormal(w.A, w.C, cen);
        const mid = mul(add(w.A, w.B), .5), p0 = V2(-21, mid.y);
        const h1 = hitSeg(p0, d, w.A, w.B);
        if (h1) {
          const d1 = refract(d, n1, 1, pd.n);
          const h2 = d1 && hitSeg(add(h1.p, mul(d1, 1e-4)), d1, w.A, w.C);
          if (h2) {
            const d2 = refract(d1, mul(n2, -1), pd.n, 1);
            if (d2) list.push({ az: ang(d2), v: 0, kind: "refr", path: [p0, h1.p, h2.p, add(h2.p, mul(d2, 24))] });
          }
        }
        list.push({ az: 0, v: 0, kind: "direct", dim: true, path: [V2(-21, -2.8), V2(26, -2.8)] });
      }
      return list;
    }
    /** Angle of incidence on AB (degrees), for Experiment 20. */
    function incidence() { const w = prismWorld(), cen = mul(add(add(w.A, w.B), w.C), 1 / 3), n1 = outwardNormal(w.A, w.B, cen); return Math.acos(Math.min(1, -dot(V2(1, 0), n1))) * R2D; }

    function update() {
      tele.rotation.y = S.alpha * D2R;
      table.rotation.y = S.psi * D2R;
      prism.visible = S.prismOn; prism.position.y = .18 + S.lift;
      Object.keys(screws).forEach(k => { screws[k].knob.rotation.y = screws[k].h * 40; });
      const tp = rot(V2(17, 0), S.alpha); labels[1].set(P3(tp, AXIS_Y + 2.4));
      Object.keys(SCREW).forEach((k, i) => { const d = rot(dirOf(SCREW[k]), S.psi); sLabels[i].set(P3(mul(d, 5.4), 7.9)); });
      // beams: lamp to slit, then the prism paths
      const paths = [[V2(-25.5, 0), V2(-21, 0)]];
      images().forEach(im => { if (!im.dim || !S.prismOn) paths.push(im.path); });
      setBeams(paths);
      st.invalidate();
    }

    /* ---------- the eyepiece and the vernier, drawn on a canvas over the 3D view ---------- */
    const ov = document.createElement("canvas"); ov.className = "px-ov"; ov.hidden = true; st.host.appendChild(ov);
    let ovMode = null;
    function showOverlay(m) { ovMode = m; ov.hidden = !m; draw(); }
    function draw() {
      if (!ovMode) return;
      const r = st.host.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = Math.max(1, Math.round(r.width * dpr)), H = Math.max(1, Math.round(r.height * dpr));
      if (ov.width !== W || ov.height !== H) { ov.width = W; ov.height = H; }
      const g = ov.getContext("2d");
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = "#06070a"; g.fillRect(0, 0, W, H);
      if (ovMode === "eye") drawEye(g, W, H, dpr); else drawVernier(g, W, H, dpr);
    }
    function drawEye(g, W, H, dpr) {
      const R = Math.min(W, H) * .43, cx = W / 2, cy = H / 2 + 6 * dpr;
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.clip();
      const bg = g.createRadialGradient(cx, cy, 0, cx, cy, R); bg.addColorStop(0, "#14161c"); bg.addColorStop(1, "#050608"); g.fillStyle = bg; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      const blurT = Math.abs(S.ft - S.ft0) * .22 * dpr, blurC = Math.abs(S.fc - S.fc0) * .22 * dpr;
      if (opts.distant && opts.distant()) {
        // a distant window and tree, upside down as in an astronomical telescope
        g.save(); g.filter = "blur(" + blurT.toFixed(1) + "px)"; g.translate(cx, cy); g.rotate(Math.PI);
        g.fillStyle = "#3a5068"; g.fillRect(-R, -R, 2 * R, 2 * R);
        g.fillStyle = "#c9d6e2"; g.fillRect(-R * .5, -R * .55, R * .9, R * 1.05);
        g.strokeStyle = "#2b3440"; g.lineWidth = R * .05; g.strokeRect(-R * .5, -R * .55, R * .9, R * 1.05); g.beginPath(); g.moveTo(-R * .05, -R * .55); g.lineTo(-R * .05, R * .5); g.moveTo(-R * .5, -R * .05); g.lineTo(R * .4, -R * .05); g.stroke();
        g.fillStyle = "#2e5b36"; g.beginPath(); g.arc(R * .62, R * .1, R * .3, 0, Math.PI * 2); g.fill(); g.fillStyle = "#4b3424"; g.fillRect(R * .58, R * .35, R * .08, R * .5);
        g.restore();
      }
      // slit images
      const col = S.lamp === "sodium" ? "255,205,90" : "255,247,220";
      images().forEach(im => {
        let da = im.az - S.alpha; da = ((da + 540) % 360) - 180;
        if (Math.abs(da) > FOV * 1.6) return;
        const x = cx + da / FOV * R, y = cy + (im.v || 0) * R, w = Math.max(1.2 * dpr, (S.slitW / 100) * R * .09), h = R * 1.1;
        const blur = (im.kind === "direct" && !S.prismOn ? 0 : 0) + blurT + blurC;
        g.save(); g.filter = "blur(" + (blur + 1.5 * dpr).toFixed(1) + "px)";
        const gr = g.createLinearGradient(x - w * 3, 0, x + w * 3, 0); gr.addColorStop(0, "rgba(" + col + ",0)"); gr.addColorStop(.5, "rgba(" + col + "," + (im.dim ? .5 : .98) + ")"); gr.addColorStop(1, "rgba(" + col + ",0)");
        g.fillStyle = gr; g.fillRect(x - w * 3, y - h / 2, w * 6, h);
        g.restore();
      });
      // cross-wires
      g.save(); g.filter = "blur(" + (Math.abs(S.fe - S.fe0) * .2 * dpr).toFixed(1) + "px)"; g.strokeStyle = "rgba(225,230,240,.85)"; g.lineWidth = 1.6 * dpr;
      g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.stroke(); g.restore();
      g.restore();
      // where the image is if it is outside the field (a small arrow)
      const list = images().filter(im => !im.dim);
      if (list.length) {
        let near = list[0], best = 1e9;
        list.forEach(im => { let da = ((im.az - S.alpha + 540) % 360) - 180; if (Math.abs(da) < best) { best = Math.abs(da); near = im; } });
        let da = ((near.az - S.alpha + 540) % 360) - 180;
        if (Math.abs(da) > FOV * 1.05 && Math.abs(da) < 25 && opts.arrows && opts.arrows()) {
          const s = da > 0 ? 1 : -1; g.fillStyle = "rgba(255,255,255,.6)"; g.beginPath();
          const ax = cx + s * (R + 22 * dpr); g.moveTo(ax + s * 12 * dpr, cy); g.lineTo(ax - s * 6 * dpr, cy - 12 * dpr); g.lineTo(ax - s * 6 * dpr, cy + 12 * dpr); g.fill();
        }
      }
      g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 3 * dpr; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
      g.fillStyle = "rgba(255,255,255,.72)"; g.font = (13 * dpr) + "px 'Nirmala UI','Iskoola Pota',sans-serif"; g.textAlign = "center";
      wrapText(g, "දුරේක්ෂය තුළින් පෙනෙන දර්ශන පථය", cx, cy + R + 22 * dpr > H - 6 * dpr ? H - 8 * dpr : cy + R + 22 * dpr, W - 24 * dpr, 16 * dpr);
    }
    function drawVernier(g, W, H, dpr) {
      const read = norm360(S.alpha + pd.off), M = Math.floor(read * 2) / 2, k = Math.round((read - M) * 60);
      const ppd = (W * .84) / 14.5;                             // the whole vernier (14.5°) fits across
      const x0 = W * .08, X = v => x0 + (v - read) * ppd, y0 = H * .46;
      g.fillStyle = "#d9d3c2"; g.fillRect(0, y0 - 84 * dpr, W, 84 * dpr);
      g.fillStyle = "#cbc4b0"; g.fillRect(0, y0, W, 80 * dpr);
      g.strokeStyle = "#222"; g.fillStyle = "#1a1a1a"; g.textAlign = "center"; g.textBaseline = "alphabetic";
      // main scale (half degrees)
      for (let v = Math.floor(read - 3); v <= read + 17; v += .5) {
        const x = X(v); if (x < -20 || x > W + 20) continue;
        const whole = Math.abs(v - Math.round(v)) < 1e-6, ten = whole && Math.round(norm360(v)) % 10 === 0, five = whole && Math.round(norm360(v)) % 5 === 0;
        g.lineWidth = (ten ? 2.4 : 1.3) * dpr;
        g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 - (ten ? 40 : five ? 30 : whole ? 24 : 14) * dpr); g.stroke();
        if (ten || five) { g.font = (ten ? "bold " : "") + (ten ? 15 : 11) * dpr + "px sans-serif"; g.fillText(String(Math.round(norm360(v))), x, y0 - (ten ? 48 : 36) * dpr); }
      }
      // vernier: 30 divisions over 29 half degrees, so one division = 1′
      for (let j = 0; j <= 30; j++) {
        const x = X(read + j * (14.5 / 30)), hit = j === k;
        g.strokeStyle = hit ? "#d61f45" : "#222"; g.lineWidth = (hit ? 2.6 : j % 5 === 0 ? 1.9 : 1.2) * dpr;
        g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + (j % 5 === 0 ? 30 : 18) * dpr); g.stroke();
        if (j % 10 === 0) { g.fillStyle = "#1a1a1a"; g.font = "bold " + 12 * dpr + "px sans-serif"; g.fillText(String(j), x, y0 + 46 * dpr); }
      }
      g.fillStyle = "#d61f45"; g.beginPath(); g.moveTo(x0, y0 + 2 * dpr); g.lineTo(x0 - 6 * dpr, y0 + 13 * dpr); g.lineTo(x0 + 6 * dpr, y0 + 13 * dpr); g.fill();
      g.fillStyle = "rgba(255,255,255,.85)"; g.font = "600 " + 13 * dpr + "px 'Nirmala UI','Iskoola Pota',sans-serif";
      wrapText(g, "ප්‍රධාන පරිමාණය (අංශක ½ කොටස්)", W / 2, y0 - 98 * dpr, W - 24 * dpr, 18 * dpr);
      const n2 = wrapText(g, "ව’නියර පරිමාණය (කොටස් 30 · කුඩාම මිනුම 1′) · රතු ඉර සමපාත වන කොටස", W / 2, y0 + 102 * dpr, W - 24 * dpr, 18 * dpr);
      g.font = "700 " + 18 * dpr + "px 'Nirmala UI','Iskoola Pota',sans-serif"; g.fillStyle = "#fff";
      g.fillText(dms(M) + "  +  " + k + "′  =  " + dms(M + k / 60), W / 2, Math.min(H - 14 * dpr, y0 + (124 + n2 * 18) * dpr));
    }
    /** Canvas text that wraps onto more lines when the screen is narrow (centred on x). */
    function wrapText(g, text, x, y, maxW, lh) {
      const words = text.split(" "), lines = []; let line = "";
      for (const w of words) { const t = line ? line + " " + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
      if (line) lines.push(line);
      lines.forEach((l, i) => g.fillText(l, x, y + i * lh));
      return lines.length;
    }
    const ro = new ResizeObserver(() => draw()); ro.observe(st.host);

    return {
      S, pd, update, draw, images, incidence, setLamp, showOverlay, screws, tilt, prismWorld, outwardNormal,
      setBeamsOn(v) { showBeams = v; update(); },
      reading() { return roundMin(norm360(S.alpha + pd.off)); },
      faceNormals() { const w = prismWorld(), cen = mul(add(add(w.A, w.B), w.C), 1 / 3); return { n1: outwardNormal(w.A, w.B, cen), n2: outwardNormal(w.A, w.C, cen) }; },
      dispose() { ro.disconnect(); ov.remove(); },
      get ovMode() { return ovMode; }
    };
  }

  /* ---------- shared UI pieces ---------- */
  const slider = (id, label, min, max, step, val, ends) => '<div class="px-slider"><label><span>' + (ends ? ends[0] : "") + "</span><span>" + label + "</span><span>" + (ends ? ends[1] : "") + '</span></label><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"></div>';
  const fine = (pre, steps) => '<div class="px-fine">' + steps.map(s => '<button type="button" class="px-btn sm" data-' + pre + '="' + s[0] + '">' + s[1] + "</button>").join("") + "</div>";
  const TELE_STEPS = [[-10, "◀ 10′"], [-1, "◀ 1′"], [1, "1′ ▶"], [10, "10′ ▶"]];
  function setupViews(ctx, sp, extra) {
    const st = ctx.stage, T = ctx.THREE, o = st.orbit;
    const VIEWS = {
      "3d": { theta: .75, phi: .95, dist: st.camera.aspect < .9 ? 62 : 54, target: new T.Vector3(0, 7, 0) },
      top: { theta: 0, phi: .02, dist: st.camera.aspect < .9 ? 70 : 60, target: new T.Vector3(0, 7, 0) }
    };
    o.minDist = 18; o.maxDist = 120; o.panLimit = 24;
    Object.assign(o, { theta: VIEWS["3d"].theta, phi: VIEWS["3d"].phi, dist: VIEWS["3d"].dist }); o.target.copy(VIEWS["3d"].target); o.apply();
    st.panCenter = new T.Vector3(0, 7, 0);
    const pick = k => {
      ctx.setViewBtn(k);
      if (k === "eye" || k === "scale") { sp.showOverlay(k); return; }
      sp.showOverlay(null);
      o.minPhi = k === "top" ? .001 : .12;
      st.fly(VIEWS[k]);
    };
    ctx.views([["3d", "3D"], ["top", "ඉහළින්"], ["eye", "දුරේක්ෂය"], ["scale", "පරිමාණය"]], "3d", pick);
    return pick;
  }

  /* ============================================================
     Experiment 19: adjusting the spectrometer, prism angle
     ============================================================ */
  PX.register({ id: "spec19", guide: guide19, build: build19 });

  function build19(ctx) {
    const ui = PX.ui;
    let step = 1, telDone = false, levelDone = false, t1 = null, t2 = null, justAdded = false, sub2 = 0;
    const sp = Spectrometer(ctx, { mode: "reflect", distant: () => step === 1, arrows: () => step >= 4 });
    const S = sp.S;
    if (window.__pxDebug) window.__pxDebug.sp = sp;           // for automated testing only
    // a table that is not level: the screws start at different heights
    sp.screws.P.h = (Math.random() * 2 - 1) * .025; sp.screws.Q.h = .022 + Math.random() * .016; sp.screws.R.h = -(.012 + Math.random() * .016);
    S.psi = 34 + Math.random() * 6;                                // one face not lit at first
    const pick = setupViews(ctx, sp);
    sp.update();
    pick("eye");

    const levelOf = () => { const ims = sp.images().filter(i => i.kind === "AB" || i.kind === "AC"); const v = {}; ims.forEach(i => v[i.kind] = i.v); return v; };
    const bothLit = () => { const v = levelOf(); return v.AB != null && v.AC != null; };
    const level = () => { const v = levelOf(); return bothLit() && Math.abs(v.AB) < .07 && Math.abs(v.AC) < .07; };
    const target = k => { const im = sp.images().find(i => i.kind === k); return im ? im.az : null; };

    function setAlphaAnim(to, ms) {
      const from = S.alpha; let d = ((to - from + 540) % 360) - 180;
      return ctx.stage.tween(ms || 900, k => { S.alpha = norm360(from + d * k); sp.update(); sp.draw(); syncTele(); });
    }
    function syncTele() { const s = ctx.pane.querySelector("#pxTel"); if (s) s.value = S.alpha.toFixed(2); const r = ctx.pane.querySelector("#pxRead"); if (r) r.textContent = dms(sp.reading()); }

    const TOTAL = 6;
    function table() {
      const rows = ctx.results.all();
      const body = rows.map((r, i) => "<tr" + (justAdded && i === rows.length - 1 ? ' class="new"' : "") + "><td>" + (i + 1) + "</td><td>" + dms(r.t1) + "</td><td>" + dms(r.t2) + "</td><td>" + dmsSpan(r.th) + "</td><td><b>" + dmsSpan(r.A) + "</b></td></tr>").join("");
      return '<div class="px-tbl"><h4>පාඨාංක හා ගණනය' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" +
        (rows.length ? '<div class="px-tw"><table><thead><tr><th>#</th><th>T₁</th><th>T₂</th><th>θ</th><th>A = θ/2</th></tr></thead><tbody>' + body + "</tbody></table></div>"
          : '<div class="px-empty">පරීක්ෂණය අවසන් කළ විට ඔබේ පාඨාංක මෙහි සටහන් වේ.</div>') + "</div>";
    }
    function render() {
      let h = "";
      if (step === 1) {
        h = ui.step(1, TOTAL, "දුරේක්ෂය සීරුමාරු කිරීම",
          "පළමුව හරස් කම්බි පැහැදිලිව පෙනෙන තුරු උපනෙත සීරුමාරු කරන්න. ඉන් පසු ඈත ඇති වස්තුවක පැහැදිලි ප්‍රතිබිම්බයක් හරස් කම්බි මත සෑදෙන තුරු දුරේක්ෂය සීරුමාරු කරන්න.",
          slider("pxFe", "උපනෙත (හරස් කම්බි)", 0, 100, .5, S.fe) + slider("pxFt", "දුරේක්ෂයේ නාභිගත කිරීම (ඈත වස්තුව)", 0, 100, .5, S.ft) +
          '<p class="px-tip">දුරේක්ෂය ඈත ජනේලයක් දෙසට යොමු කර ඇත. තාරකා දුරේක්ෂයක ප්‍රතිබිම්බය යටිකුරු බව සලකන්න.</p>' +
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxGo">ඊළඟ: සමාන්තරකය</button></div>');
      } else if (step === 2) {
        h = ui.step(2, TOTAL, "සමාන්තරකය සීරුමාරු කිරීම",
          "සමාන්තරකයේ සිදුර පටු සහ සිරස් වන සේ සකස් කර ආලෝක ප්‍රභවයෙන් ආලෝකවත් කරන්න. සමාන්තරකය හා ඒක රේඛීය වන සේ දුරේක්ෂය සකස් කර, සිදුරේ තියුණු ප්‍රතිබිම්බයක් හරස් කම්බි මත සෑදෙන තුරු සමාන්තරකය සීරුමාරු කරන්න.",
          (Math.abs(((S.alpha + 540) % 360) - 180) > .5 ? '<div class="px-row"><button type="button" class="px-btn wide" id="pxAlign">දුරේක්ෂය සමාන්තරකය හා ඒක රේඛීය කරන්න</button></div>' : "") +
          slider("pxSlit", "සිදුරේ පළල", 4, 100, 1, S.slitW, ["පටු", "පළල්"]) + slider("pxFc", "සමාන්තරකයේ නාභිගත කිරීම", 0, 100, .5, S.fc) +
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxGo">ඊළඟ: ප්‍රිස්මය</button></div>');
      } else if (step === 3) {
        h = ui.step(3, TOTAL, "ප්‍රිස්මය ප්‍රිස්ම මේසය මත තැබීම",
          "ප්‍රිස්මයේ ශීර්ෂය ප්‍රිස්ම මේසයේ කේන්ද්‍රයට ආසන්න වන සේ ද, AB මුහුණත Q සහ R සංතුලන ඉස්කුරුප්පු යා කරන රේඛාවට ලම්බක වන සේ ද ප්‍රිස්මය තබන්න. සමාන්තරකයෙන් එන ආලෝකය ශීර්ෂය දෙපස මුහුණත් දෙක මතම වැටෙන සේ ප්‍රිස්ම මේසය කරකවන්න.",
          (S.prismOn ? slider("pxPsi", "ප්‍රිස්ම මේසය කරකවන්න", -45, 45, .5, S.psi) + '<p class="px-tip">' + (bothLit() ? "✓ ආලෝකය මුහුණත් දෙක මතම වැටේ." : "ආලෝකය එක් මුහුණතක් මත පමණක් වැටේ. මේසය තවත් කරකවන්න.") + "</p>"
            : '<div class="px-row"><button type="button" class="px-btn wide" id="pxPlace">ප්‍රිස්මය තබන්න</button></div>') +
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxGo"' + (S.prismOn && bothLit() && Math.abs(S.psi) < 14 ? "" : " disabled") + ">ඊළඟ: මේසය මට්ටම් කිරීම</button></div>");
      } else if (step === 4) {
        const v = levelOf(), on = sub2 === 0 ? "AB" : "AC";
        h = ui.step(4, TOTAL, "ප්‍රිස්ම මේසය මට්ටම් කිරීම",
          sub2 === 0 ? "AB මුහුණතෙන් පරාවර්තිත ආලෝකය බැලීමට දුරේක්ෂය T₁ පිහිටුමට කරකවන්න. සිදුරේ ප්‍රතිබිම්බය දර්ශන පථයේ ඉහළට හෝ පහළට විතැන් වී ඇත්නම්, එය සමමිතික වන තුරු Q හෝ R ඉස්කුරුප්පු දෙකෙන් එකක් පමණක් සකස් කරන්න."
            : "දැන් AC මුහුණතෙන් පරාවර්තිත ආලෝකය බැලීමට දුරේක්ෂය T₂ පිහිටුමට කරකවන්න. ප්‍රතිබිම්බය සමමිතික වන තුරු P ඉස්කුරුප්පුව පමණක් සකස් කරන්න. දෙපිහිටුමේම ප්‍රතිබිම්බය සමමිතික වන තුරු කිහිප වරක් නැවත කරන්න.",
          '<div class="px-chips"><button type="button" class="px-chip" data-go="AB" aria-pressed="' + (sub2 === 0) + '">T₁ (AB මුහුණත)</button><button type="button" class="px-chip" data-go="AC" aria-pressed="' + (sub2 === 1) + '">T₂ (AC මුහුණත)</button></div>' +
          '<div class="px-readout">' + ["P", "Q", "R"].map(k => '<div><small>' + k + " ඉස්කුරුප්පුව</small><div class=\"px-fine\" style=\"margin-top:6px\"><button type=\"button\" class=\"px-btn sm\" data-scr=\"" + k + ':-1">↺</button><button type="button" class="px-btn sm" data-scr="' + k + ':1">↻</button></div></div>').join("") + "</div>" +
          '<p class="px-tip">' + (level() ? "✓ ප්‍රතිබිම්බය දෙපිහිටුමේම සමමිතිකයි. ප්‍රිස්ම මේසය මට්ටම් වී ඇත." : "දුරේක්ෂය හරහා බලමින් ප්‍රතිබිම්බය දර්ශන පථයේ මැදට (සමමිතික) ගෙන එන්න.") + "</p>" +
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxGo"' + (level() ? "" : " disabled") + ">ඊළඟ: පාඨාංක ගැනීම</button></div>");
        void on; void v;
      } else if (step === 5) {
        const which = t1 == null ? "T₁" : "T₂";
        h = ui.step(5, TOTAL, "ප්‍රිස්ම කෝණය සෙවීම: " + which + " පාඨාංකය",
          (t1 == null ? "AB මුහුණතෙන් පරාවර්තිත සිදුරේ ප්‍රතිබිම්බය සමඟ සිරස් හරස් කම්බිය සමපාත වන තුරු දුරේක්ෂය කරකවා, පරිමාණයේ පාඨාංකය සටහන් කරගන්න."
            : "දැන් දුරේක්ෂය T₂ පිහිටුමට කරකවා, AC මුහුණතෙන් පරාවර්තිත ප්‍රතිබිම්බය සමඟ සිරස් හරස් කම්බිය සමපාත කර ව’නියර පරිමාණයෙන් පාඨාංකය ගන්න."),
          slider("pxTel", "දුරේක්ෂය කරකවන්න", 0, 360, .05, S.alpha.toFixed(2)) + fine("tf", TELE_STEPS) +
          '<div class="px-readout"><div><small>ව’නියර පාඨාංකය</small><b id="pxRead">' + dms(sp.reading()) + "</b></div>" + (t1 != null ? "<div><small>T₁</small><b>" + dms(t1) + "</b></div>" : "") + "</div>" +
          '<p class="px-tip">සමපාත වීම බැලීමට “දුරේක්ෂය” දසුනද, පාඨාංකය කියවීමට “පරිමාණය” දසුනද භාවිත කරන්න.</p>' +
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">' + which + " පාඨාංකය සටහන් කරන්න</button></div>");
      } else if (step === 6) {
        let th = Math.abs(t2 - t1); if (th > 180) th = 360 - th; th = roundMin(th);
        const A = th / 2, added = justAdded || (ctx.results.all().slice(-1)[0] || {}).key === t1 + "|" + t2;
        h = ui.step(6, TOTAL, "ගණනය",
          "දුරේක්ෂයේ T₁ හා T₂ පිහිටුම් අතර කෝණය θ නම්, ප්‍රිස්මයේ වර්තක කෝණය A = θ / 2 වේ.",
          '<div class="px-readout"><div><small>T₁</small><b>' + dms(t1) + '</b></div><div><small>T₂</small><b>' + dms(t2) + '</b></div><div><small>θ</small><b>' + dmsSpan(th) + '</b></div><div><small>A = θ/2</small><b>' + dmsSpan(A) + "</b></div></div>" +
          (Math.abs(t2 - t1) > 180 ? '<p class="px-tip">ප්‍රධාන පරිමාණයේ ශූන්‍යය T₁ හා T₂ අතර පිහිටන නිසා θ = 360° − (පාඨාංකවල අන්තරය) ලෙස ගන්නා ලදී.</p>' : "") +
          (added ? '<p class="px-tip px-good">ප්‍රිස්මයේ සැබෑ කෝණය ≈ ' + dmsSpan(sp.pd.A) + " · ඔබේ අගය පරීක්ෂණ අංක 20 සඳහා සුරැකිණි.</p>" : "") +
          '<div class="px-row">' + (added ? '<button type="button" class="px-btn pri wide" id="pxAgain">නැවත පාඨාංක ගන්න</button>' : '<button type="button" class="px-btn pri wide" id="pxAdd">වගුවට එක් කරන්න</button>') + "</div>");
      }
      ctx.pane.innerHTML = h + table(); justAdded = false; wire();
    }
    function wire() {
      const pane = ctx.pane, on = (id, f) => { const b = pane.querySelector(id); if (b) b.onclick = f; }, inp = (id, f) => { const s = pane.querySelector(id); if (s) s.oninput = () => f(+s.value); };
      on("#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      inp("#pxFe", v => { S.fe = v; sp.draw(); }); inp("#pxFt", v => { S.ft = v; sp.draw(); });
      inp("#pxFc", v => { S.fc = v; sp.draw(); }); inp("#pxSlit", v => { S.slitW = v; sp.draw(); });
      inp("#pxPsi", v => { S.psi = v; sp.update(); sp.draw(); const tip = pane.querySelector(".px-step .px-tip"); if (tip) tip.textContent = bothLit() ? "✓ ආලෝකය මුහුණත් දෙක මතම වැටේ." : "ආලෝකය එක් මුහුණතක් මත පමණක් වැටේ. මේසය තවත් කරකවන්න."; const g = pane.querySelector("#pxGo"); if (g) g.disabled = !(bothLit() && Math.abs(S.psi) < 14); });
      inp("#pxTel", v => { S.alpha = v; sp.update(); sp.draw(); syncTele(); });
      pane.querySelectorAll("[data-tf]").forEach(b => b.onclick = () => { S.alpha = norm360(S.alpha + (+b.dataset.tf) / 60); sp.update(); sp.draw(); syncTele(); });
      on("#pxAlign", async () => { await setAlphaAnim(0); render(); });
      on("#pxPlace", async () => {
        S.prismOn = true; S.lift = 6; sp.update();
        await ctx.stage.tween(700, k => { S.lift = 6 * (1 - k); sp.update(); }, k => 1 - Math.pow(1 - k, 3));
        ctx.setViewBtn("3d"); sp.showOverlay(null); render();
      });
      pane.querySelectorAll("[data-go]").forEach(b => b.onclick = async () => { sub2 = b.dataset.go === "AB" ? 0 : 1; const a = target(b.dataset.go); render(); if (a != null) { ctx.setViewBtn("eye"); sp.showOverlay("eye"); await setAlphaAnim(a + (Math.random() - .5) * .6, 900); } });
      pane.querySelectorAll("[data-scr]").forEach(b => b.onclick = () => {
        const [k, s] = b.dataset.scr.split(":"); sp.screws[k].h += (+s) * .004; sp.update(); sp.draw();
        const tip = pane.querySelector(".px-step .px-tip"); if (tip) tip.textContent = level() ? "✓ ප්‍රතිබිම්බය දෙපිහිටුමේම සමමිතිකයි. ප්‍රිස්ම මේසය මට්ටම් වී ඇත." : "දුරේක්ෂය හරහා බලමින් ප්‍රතිබිම්බය දර්ශන පථයේ මැදට (සමමිතික) ගෙන එන්න.";
        const g = pane.querySelector("#pxGo"); if (g) g.disabled = !level();
      });
      on("#pxRec", () => {
        const r = sp.reading(), want = t1 == null ? "AB" : "AC", im = sp.images().find(i => i.kind === want);
        const dev = im ? Math.abs(((im.az - S.alpha + 540) % 360) - 180) : 99;
        if (dev > .3) { ctx.hint("සිරස් හරස් කම්බිය " + (want === "AB" ? "AB" : "AC") + " මුහුණතෙන් පරාවර්තිත ප්‍රතිබිම්බය සමඟ සමපාත කර නැත.", 2800); return; }
        if (t1 == null) { t1 = r; ctx.hint("T₁ = " + dms(r) + " සටහන් කළා. දැන් T₂ පිහිටුමට යන්න.", 3000); }
        else { t2 = r; step = 6; }
        render(); ctx.scrollPane();
      });
      on("#pxAdd", () => {
        let th = Math.abs(t2 - t1); if (th > 180) th = 360 - th; th = roundMin(th);
        ctx.results.add({ t1, t2, th, A: th / 2, key: t1 + "|" + t2, ts: Date.now() });
        const p = PX.store.get("px-spectro", {}); p.measuredA = th / 2; PX.store.set("px-spectro", p);
        justAdded = true; render();
      });
      on("#pxAgain", () => { t1 = t2 = null; step = 5; render(); ctx.scrollPane(); });
      on("#pxGo", async () => {
        if (step === 1) { step = 2; render(); await setAlphaAnim(178 - 180 + 6, 600); render(); }
        else if (step === 2) { step = 3; ctx.setViewBtn("3d"); sp.showOverlay(null); render(); ctx.stage.fly({ theta: .5, phi: .78, dist: 46 }); }
        else if (step === 3) { step = 4; sub2 = 0; render(); const a = target("AB"); if (a != null) { ctx.setViewBtn("eye"); sp.showOverlay("eye"); await setAlphaAnim(a, 900); } }
        else if (step === 4) { step = 5; render(); ctx.hint("“පරිමාණය” දසුනෙන් ව’නියර පාඨාංකය කියවන්න", 3200); }
        ctx.scrollPane();
      });
    }
    render();
    return { dispose() { sp.dispose(); } };
  }

  /* ============================================================
     Experiment 20: minimum deviation and refractive index
     ============================================================ */
  PX.register({ id: "spec20", guide: guide20, build: build20 });

  function build20(ctx) {
    const ui = PX.ui;
    const sp = Spectrometer(ctx, { mode: "refract", arrows: () => step >= 2 && step <= 3 });
    const S = sp.S, pd = sp.pd;
    if (window.__pxDebug) window.__pxDebug.sp = sp;
    let step = 1, t2 = null, t3 = null, justAdded = false;
    // an adjusted spectrometer: everything in focus, the table level
    S.fe = S.fe0; S.ft = S.ft0; S.fc = S.fc0; S.slitW = 22; S.lamp = "sodium"; sp.setLamp("sodium");
    const AB_NORMAL_LOCAL = 90 + pd.A / 2;                        // outward normal of AB in the prism's own frame
    const psiFor = i => (180 + i) - AB_NORMAL_LOCAL;              // table angle giving incidence i on AB (apex across the beam, light leaves through AC)
    S.psi = psiFor(32); S.alpha = 60;
    const pick = setupViews(ctx, sp);
    sp.update();

    const img = () => sp.images().find(i => i.kind === "refr");
    const Aused = () => { const p = PX.store.get("px-spectro", {}); return p.measuredA || null; };
    function setAlphaAnim(to, ms) { const from = S.alpha; let d = ((to - from + 540) % 360) - 180; return ctx.stage.tween(ms || 900, k => { S.alpha = norm360(from + d * k); sp.update(); sp.draw(); sync(); }); }
    function sync() { const s = ctx.pane.querySelector("#pxTel"); if (s) s.value = S.alpha.toFixed(2); const r = ctx.pane.querySelector("#pxRead"); if (r) r.textContent = dms(sp.reading()); const p = ctx.pane.querySelector("#pxPsi"); if (p) p.value = S.psi.toFixed(2); }

    const TOTAL = 5;
    function table() {
      const rows = ctx.results.all();
      const body = rows.map((r, i) => "<tr" + (justAdded && i === rows.length - 1 ? ' class="new"' : "") + "><td>" + (i + 1) + "</td><td>" + dms(r.t2) + "</td><td>" + dms(r.t3) + "</td><td>" + dmsSpan(r.D) + "</td><td>" + dmsSpan(r.A) + "</td><td><b>" + r.n.toFixed(3) + "</b></td></tr>").join("");
      return '<div class="px-tbl"><h4>පාඨාංක හා ගණනය' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" +
        (rows.length ? '<div class="px-tw"><table><thead><tr><th>#</th><th>T₂</th><th>T₃</th><th>Dₘ</th><th>A</th><th>n</th></tr></thead><tbody>' + body + "</tbody></table></div>"
          : '<div class="px-empty">පරීක්ෂණය අවසන් කළ විට ඔබේ පාඨාංක මෙහි සටහන් වේ.</div>') + "</div>";
    }
    function render() {
      let h = "";
      const teleCtl = slider("pxTel", "දුරේක්ෂය කරකවන්න", 0, 360, .05, S.alpha.toFixed(2)) + fine("tf", TELE_STEPS) +
        '<div class="px-readout"><div><small>ව’නියර පාඨාංකය</small><b id="pxRead">' + dms(sp.reading()) + "</b></div></div>";
      if (step === 1) {
        h = ui.step(1, TOTAL, "සෝඩියම් ආලෝකය හා ප්‍රිස්මය",
          "සීරුමාරු කළ වර්ණාවලිමානයක සමාන්තරකයේ සිදුර සෝඩියම් ආලෝකයෙන් ආලෝකවත් කර ඇත. සමාන්තරකයෙන් එන ආලෝකය කුඩා පතන කෝණයකින් AB මුහුණතට වැටී වර්තනය වන සේ ප්‍රිස්මය ප්‍රිස්ම මේසය මත තබන්න.",
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxPlace">ප්‍රිස්මය තබන්න</button></div>');
      } else if (step === 2) {
        h = ui.step(2, TOTAL, "වර්තිත ප්‍රතිබිම්බය සොයා ගැනීම",
          "වර්තනය වූ කිරණ නිරීක්ෂණය කළ හැකි වන සේ දුරේක්ෂය T₁ පිහිටුමට කරකවන්න. සිදුරේ ප්‍රතිබිම්බය දර්ශන පථයට එන තුරු දුරේක්ෂය කරකවන්න.",
          teleCtl + '<p class="px-tip">ප්‍රතිබිම්බය දර්ශන පථයෙන් පිටත නම්, එය ඇති දිශාව ඊතලයකින් දැක්වේ.</p>' +
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxGo">ප්‍රතිබිම්බය පෙනේ · ඊළඟ</button></div>');
      } else if (step === 3) {
        h = ui.step(3, TOTAL, "අවම අපගමන පිහිටුම",
          "පතන කෝණය ක්‍රමයෙන් වැඩි වන දිශාවට ප්‍රිස්ම මේසය කරකවන්න. ප්‍රතිබිම්බය මුලින් එක් දිශාවකට ගමන් කර, එක්තරා ස්ථානයක නතර වී, නැවත ආපසු ගමන් කරයි. ප්‍රතිබිම්බය නතර වන ස්ථානයේ දී සිරස් හරස් කම්බිය එය සමඟ සමපාත කර (T₂) පාඨාංකය ගන්න.",
          slider("pxPsi", "ප්‍රිස්ම මේසය කරකවන්න (පතන කෝණය වැඩි වේ →)", (psiFor(29)).toFixed(1), (psiFor(75)).toFixed(1), .05, S.psi.toFixed(2)) +
          fine("pf", [[-.5, "◀ සියුම්ව"], [.5, "සියුම්ව ▶"]]) + teleCtl +
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">T₂ පාඨාංකය සටහන් කරන්න</button></div>');
      } else if (step === 4) {
        h = ui.step(4, TOTAL, "සෘජු කිරණය: T₃ පාඨාංකය",
          "ප්‍රිස්මය ඉවත් කර, දුරේක්ෂය සමාන්තරකය හා ඒක රේඛීය වන T₃ පිහිටුමට කරකවන්න. සිරස් හරස් කම්බිය සිදුරේ ප්‍රතිබිම්බය සමඟ සමපාත කර පාඨාංකය ගන්න.",
          (S.prismOn ? '<div class="px-row"><button type="button" class="px-btn wide" id="pxRemove">ප්‍රිස්මය ඉවත් කරන්න</button></div>' : teleCtl +
            '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxRec">T₃ පාඨාංකය සටහන් කරන්න</button></div>') +
          '<div class="px-readout"><div><small>T₂</small><b>' + dms(t2) + "</b></div></div>");
      } else if (step === 5) {
        let D = Math.abs(t3 - t2); if (D > 180) D = 360 - D; D = roundMin(D);
        const A = Aused() || 60, n = Math.sin((A + D) / 2 * D2R) / Math.sin(A / 2 * D2R);
        const added = justAdded || (ctx.results.all().slice(-1)[0] || {}).key === t2 + "|" + t3;
        h = ui.step(5, TOTAL, "ගණනය",
          "Dₘ = T₂ හා T₃ පාඨාංකවල අන්තරය. ප්‍රිස්ම කෝණය A සඳහා පරීක්ෂණ අංක 19 හි දී ලබාගත් අගය භාවිත කරන්න.",
          '<div class="px-readout"><div><small>T₂</small><b>' + dms(t2) + '</b></div><div><small>T₃</small><b>' + dms(t3) + '</b></div><div><small>Dₘ</small><b>' + dmsSpan(D) + '</b></div><div><small>A</small><b>' + dmsSpan(A) + "</b></div></div>" +
          (Aused() ? "" : '<p class="px-tip">පරීක්ෂණ අංක 19 තවම කර නැති නිසා A = 60° ලෙස ගන්නා ලදී.</p>') +
          '<div class="px-calc"><span class="m">n = sin((A + Dₘ)/2) / sin(A/2)</span><br>= sin(' + ((A + D) / 2).toFixed(2) + "°) / sin(" + (A / 2).toFixed(2) + "°) = <b>" + n.toFixed(3) + "</b>" +
          (added ? '<br><span class="px-good">සෝඩියම් ආලෝකය සඳහා සැබෑ අගය ≈ ' + pd.n.toFixed(4) + "</span>" : "") + "</div>" +
          '<div class="px-row">' + (added ? '<button type="button" class="px-btn pri wide" id="pxAgain">නැවත කරන්න</button>' : '<button type="button" class="px-btn pri wide" id="pxAdd">වගුවට එක් කරන්න</button>') + "</div>");
      }
      ctx.pane.innerHTML = h + table(); justAdded = false; wire();
    }
    function wire() {
      const pane = ctx.pane, on = (id, f) => { const b = pane.querySelector(id); if (b) b.onclick = f; }, inp = (id, f) => { const s = pane.querySelector(id); if (s) s.oninput = () => f(+s.value); };
      on("#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      inp("#pxTel", v => { S.alpha = v; sp.update(); sp.draw(); sync(); });
      pane.querySelectorAll("[data-tf]").forEach(b => b.onclick = () => { S.alpha = norm360(S.alpha + (+b.dataset.tf) / 60); sp.update(); sp.draw(); sync(); });
      inp("#pxPsi", v => { S.psi = v; sp.update(); sp.draw(); });
      pane.querySelectorAll("[data-pf]").forEach(b => b.onclick = () => { S.psi += (+b.dataset.pf) * .2; sp.update(); sp.draw(); sync(); });
      on("#pxPlace", async () => {
        S.prismOn = true; S.lift = 6; sp.update();
        await ctx.stage.tween(700, k => { S.lift = 6 * (1 - k); sp.update(); }, k => 1 - Math.pow(1 - k, 3));
        const im0 = img(); if (im0) { S.alpha = norm360(im0.az + 9); sp.update(); }
        step = 2; render(); ctx.stage.fly({ theta: .4, phi: .7, dist: 48 });
        setTimeout(() => { ctx.setViewBtn("eye"); sp.showOverlay("eye"); }, 1300);
      });
      on("#pxGo", () => { const im = img(); if (!im) return; let da = Math.abs(((im.az - S.alpha + 540) % 360) - 180); if (da > FOV) { ctx.hint("ප්‍රතිබිම්බය තවම දර්ශන පථයේ නැත. දුරේක්ෂය කරකවන්න.", 2600); return; } step = 3; render(); ctx.scrollPane(); });
      on("#pxRec", () => {
        if (step === 3) {
          const im = img(); t2 = sp.reading();
          const min = minDev(), dev = im ? Math.abs(((im.az - S.alpha + 540) % 360) - 180) : 99;
          if (!im || dev > .3) { ctx.hint("හරස් කම්බිය ප්‍රතිබිම්බය සමඟ සමපාත කර නැත.", 2600); t2 = null; return; }
          if (Math.abs(sp.incidence() - min.i) > 6) ctx.hint("සටහන් කළා. ප්‍රතිබිම්බය නතර වන ස්ථානය මීට වඩා ආසන්නව සොයා ගත හැකිද?", 3200);
          step = 4; render();
        } else if (step === 4) {
          const dev = Math.abs(((0 - S.alpha + 540) % 360) - 180);
          if (dev > .3) { ctx.hint("හරස් කම්බිය සෘජු ප්‍රතිබිම්බය සමඟ සමපාත කර නැත.", 2600); return; }
          t3 = sp.reading(); step = 5; render();
        }
        ctx.scrollPane();
      });
      on("#pxRemove", async () => {
        await ctx.stage.tween(700, k => { S.lift = 6 * k; sp.update(); sp.draw(); });
        S.prismOn = false; S.lift = 0; sp.update(); sp.draw(); render();
        await setAlphaAnim(.9 + Math.random() * .6, 900);
      });
      on("#pxAdd", () => {
        let D = Math.abs(t3 - t2); if (D > 180) D = 360 - D; D = roundMin(D);
        const A = Aused() || 60, n = Math.sin((A + D) / 2 * D2R) / Math.sin(A / 2 * D2R);
        ctx.results.add({ t2, t3, D, A, n, key: t2 + "|" + t3, ts: Date.now() }); justAdded = true; render();
      });
      on("#pxAgain", async () => {
        t2 = t3 = null; S.prismOn = true; S.lift = 0; S.psi = psiFor(32); sp.update(); step = 2; render();
        const im0 = img(); await setAlphaAnim(im0 ? norm360(im0.az + 9) : 50, 800); ctx.scrollPane();
      });
    }
    /** Where the deviation is least (to tell the student if the recorded position is far off). */
    function minDev() { let best = { D: 1e9, i: 0 }; for (let i = 28; i < 80; i += .1) { const r1 = Math.asin(Math.sin(i * D2R) / pd.n), r2 = pd.A * D2R - r1, s = pd.n * Math.sin(r2); if (Math.abs(s) >= 1) continue; const D = i + Math.asin(s) * R2D - pd.A; if (D < best.D) best = { D, i }; } return best; }
    render();
    void pick;
    return { dispose() { sp.dispose(); } };
  }

  /* ============================================================
     Guides (NIE A/L Physics Practical Handbook, Experiments 19 and 20)
     ============================================================ */
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) භෞතික විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  function guide19() {
    return SRC + "19</div>" +
      "<h3>වර්ණාවලිමානය සීරුමාරු කිරීම සහ එය භාවිතයෙන් ප්‍රිස්මයක වර්තක කෝණය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>වර්ණාවලිමානයක්, සමපාද ප්‍රිස්මයක්, ආලෝක ප්‍රභවයක් (විදුලි බුබුළක් හෝ පහන් දැල්ලක්).</p>" +
      "<h4>සිද්ධාන්තය</h4><p>19.1 රූපයේ දැක්වෙන පරිදි ප්‍රිස්ම මුහුණත්වලින් පරාවර්තනය වූ ආලෝක කිරණ අතර කෝණය θ නම්, දුරේක්ෂයේ T₁ සහ T₂ පිහිටුම්වලට අනුරූප පාඨාංකවල අන්තරය ද θ ට සමාන වේ.</p>" +
      '<div class="eq">ප්‍රිස්මයේ වර්තක කෝණය (ප්‍රිස්ම කෝණය) A = θ / 2</div>' +
      "<h4>ක්‍රමය</h4>" +
      "<p><b>දුරේක්ෂය සීරුමාරු කිරීම</b></p><ol><li>පළමුව හරස් කම්බි පැහැදිලිව පෙනෙන තුරු උපනෙත (හරස් කම්බි සහ උපනෙත් කාචය අතර පරතරය) සීරුමාරු කරන්න.</li>" +
      "<li>ඉන් පසු ඈත ඇති වස්තුවක පැහැදිලි ප්‍රතිබිම්බයක් හරස් කම්බි මත සෑදෙන තුරු (හරස් කම්බි හා සමපාත වන තුරු) දුරේක්ෂය සීරුමාරු කරන්න.</li></ol>" +
      "<p><b>සමාන්තරකය සීරුමාරු කිරීම</b></p><ol><li>සමාන්තරකයේ සිදුර පටු සහ සිරස් වන සේ සකස් කර, ආලෝක ප්‍රභවයෙන් ආලෝකවත් කරන්න.</li>" +
      "<li>සමාන්තරකය හා ඒක රේඛීය වන සේ දුරේක්ෂය සකස් කර, සමාන්තරකයෙන් ලැබෙන ආලෝකය දුරේක්ෂය තුළින් නිරීක්ෂණය කර සිදුරේ තියුණු ප්‍රතිබිම්බයක් හරස් කම්බි මත සෑදෙන තුරු සමාන්තරකය සීරුමාරු කරන්න.</li></ol>" +
      "<p><b>ප්‍රිස්ම මේසය මට්ටම් කිරීම</b></p>" +
      "<p>19.1 රූපයේ දැක්වෙන පරිදි ප්‍රිස්මයේ ශීර්ෂය ප්‍රිස්ම මේසයේ කේන්ද්‍රයට ආසන්න වන සේ ද, එහි එක් මුහුණතක් (AB මුහුණත) ඕනෑ ම සංතුලන ඉස්කුරුප්පු දෙකක් (Q සහ R) යා කරන රේඛාවට ලම්බක වන සේ ද ප්‍රිස්මය ප්‍රිස්ම මේසය මත තබන්න. සමාන්තරකයෙන් එළැඹෙන ආලෝකය ප්‍රිස්මයේ ශීර්ෂය දෙපස මුහුණත් මත පතිත වන සේ ප්‍රිස්මය සමඟ ප්‍රිස්ම මේසය කරකවන්න.</p>" +
      "<p>ප්‍රිස්මයේ AB මුහුණතෙන් පරාවර්තිත ආලෝකය නිරීක්ෂණය කළ හැකි වන පරිදි දුරේක්ෂය T₁ පිහිටුමට කරකවන්න. සිදුරේ ප්‍රතිබිම්බය 19.2 රූපයේ (1) හා (2) දර්ශන පථවල පරිදි පෙනේ නම්, එය (3) වන දර්ශන පථයේ දැක්වෙන ආකාරයට සමමිතික තත්ත්වයට පත් වන තුරු Q හෝ R සංතුලන ඉස්කුරුප්පු දෙකෙන් එකක් පමණක් සකස් කරන්න. ප්‍රිස්මයේ AC මුහුණතෙන් පරාවර්තිත ආලෝකය නිරීක්ෂණය කළ හැකි වන පරිදි දුරේක්ෂය T₂ පිහිටුමට කරකවන්න. ප්‍රතිබිම්බය (1) හා (2) දර්ශන පථවල පරිදි පෙනේ නම්, එය සමමිතික වන තුරු P සංතුලන ඉස්කුරුප්පුව පමණක් සකස් කරන්න.</p>" +
      "<p>දුරේක්ෂයේ පිහිටුම් දෙකේ දී ම සිදුරේ ප්‍රතිබිම්බය දර්ශන පථයේ සමමිතික තත්ත්වයට පත් වන තුරු මෙම සීරුමාරු කිරීම කිහිප වරක් කරන්න. මෙම සීරුමාරු කිරීම්වල දී සංතුලන ඉස්කුරුප්පු දෙකක් පමණක් යොදා ගත යුතු ය.</p>" +
      figure19() +
      "<p><b>ප්‍රිස්ම කෝණය සෙවීම</b></p><p>ප්‍රිස්ම මේසය සීරුමාරු කිරීමෙන් පසු දුරේක්ෂයේ T₁ පිහිටුමේ දී පරිමාණයේ දැක්වෙන පාඨාංකය සටහන් කර ගන්න. දුරේක්ෂය T₂ පිහිටුමට කරකවා ව’නියර පරිමාණයෙන් දැක්වෙන පාඨාංකය ද සටහන් කර ගන්න.</p>" +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th></th><th>T₁ පිහිටුමේ පාඨාංකය</th><th>T₂ පිහිටුමේ පාඨාංකය</th><th>θ</th></tr><tr><td>ව’නියර පරිමාණයෙන් දැක්වෙන පාඨාංකය</td><td></td><td></td><td></td></tr></table>" +
      "<p>සිද්ධාන්තයට අනුව ප්‍රිස්ම කෝණය A හි අගය ගණනය කරන්න.</p>" +
      "<h4>නිගමනය</h4><p>ඔබේ ගණනය කිරීම්වලට අනුව ප්‍රිස්ම කෝණයේ අගය නිගමනය කරන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>ප්‍රතිඵල සාර්ථක කර ගැනීම සඳහා අනුගමනය කළ හැකි පියවර පිළිබඳ සාකච්ඡා කරන්න.</p>" +
      "<h4>සටහන</h4><ul><li>වඩා සංවේදී හා නිරවද්‍ය වර්ණාවලිමාන සාදා ඇත්තේ අංශක භාගයේ කොටස්වලින් ක්‍රමාංකිත වෘත්තාකාර ප්‍රධාන පරිමාණයේ විෂ්කම්භයක දෙකෙළවර පිහිටන පරිදි ව’නියර පරිමාණ දෙකක් සහිතව ය. පාඨාංක ලබා ගැනීමේ දී ව’නියර පරිමාණ දෙකෙන් ම පාඨාංක ගත යුතු ය. පාඨාංකවල අන්තරය ලබා ගැනීමේ දී ඒ ඒ ව’නියර පරිමාණවල පිහිටුම් දෙකේ අන්තරය ගත යුතු ය. A සඳහා පරිමාණ දෙකෙන් ම ලැබෙන අගයන්වල මධ්‍යන්‍යය ගත යුතු ය. මෙසේ පාඨාංක ගැනීමෙන් උපකරණය නිෂ්පාදනයේ දී ඇති විය හැකි දෝෂ (ප්‍රිස්ම මේසයේ කේන්ද්‍රය සහ වෘත්තාකාර පරිමාණයේ කේන්ද්‍රය සමපාත නොවීමෙන් සිදු විය හැකි දෝෂය) ශෝධනය වේ.</li>" +
      "<li>යම් කිසි ආකාරයකින් ප්‍රධාන පරිමාණයේ ශූන්‍යය දුරේක්ෂයේ T₁ හා T₂ පිහිටුම් අතර පිහිටියේ නම්, ප්‍රිස්ම කෝණයේ අගය ලබා ගැනීම සඳහා පාඨාංකවල අන්තරය 360° න් අඩු කර 2 න් බෙදිය යුතු ය.</li>" +
      "<li>ව’නියර පරිමාණය: ප්‍රධාන පරිමාණයේ අංශක ½ කොටස් 29 ක් ව’නියර කොටස් 30 කට සමාන වේ. එබැවින් කුඩාම මිනුම (½° / 30) = 1′ වේ. පාඨාංකය = ප්‍රධාන පරිමාණ පාඨාංකය + (සමපාත වන ව’නියර කොටසේ අංකය × 1′).</li></ul>";
  }
  function guide20() {
    return SRC + "20</div>" +
      "<h3>වර්ණාවලිමානය භාවිතයෙන් ප්‍රිස්මයක අවම අපගමන කෝණය සෙවීම සහ ප්‍රිස්මය තනා ඇති ද්‍රව්‍යයේ වර්තන අංකය සෙවීම</h3>" +
      "<h4>ද්‍රව්‍ය හා උපකරණ</h4><p>සීරුමාරු කළ වර්ණාවලිමානයක්, සමපාද ප්‍රිස්මයක්, සෝඩියම් දැල්ලක් හෝ සෝඩියම් වාෂ්ප පහනක්.</p>" +
      "<h4>සිද්ධාන්තය</h4><p>ප්‍රිස්මයේ අවම අපගමන කෝණය Dₘ ද, ප්‍රිස්ම කෝණය A ද, ප්‍රිස්මය තනා ඇති ද්‍රව්‍යයේ වර්තන අංකය n ද නම්,</p>" +
      '<div class="eq">n = sin((A + Dₘ) / 2) / sin(A / 2)</div>' +
      "<h4>ක්‍රමය</h4>" +
      "<p>සීරුමාරු කළ වර්ණාවලිමානයක සමාන්තරකයේ සිදුර සෝඩියම් ආලෝකයෙන් ආලෝකවත් කරන්න. 20.1 රූපයේ දැක්වෙන පරිදි සමාන්තරකයෙන් ලැබෙන ආලෝකය ප්‍රිස්මයේ මුහුණත හරහා වර්තනය විය හැකි වන සේ ද, පතන කෝණය කුඩා වන සේ ද ප්‍රිස්මය ප්‍රිස්ම මේසය මත තබන්න. වර්තිත කිරණ නිරීක්ෂණය කළ හැකි වන සේ දුරේක්ෂය T₁ පිහිටුමට කරකවන්න. පතන කෝණය i ක්‍රමයෙන් වැඩි වන පරිදි ප්‍රිස්ම මේසය කරකවන්න. එවිට 20.2 රූපයේ දැක්වෙන පරිදි සිදුරේ ප්‍රතිබිම්බය දර්ශන පථයේ එක් දිශාවකට ගමන් කර එක්තරා ස්ථානයක නතර වී, අනතුරුව ආපසු ගමන් කරන බව පෙනේ.</p>" +
      "<p>දුරේක්ෂයේ දර්ශන පථයේ සිරස් හරස් කම්බිය, සිදුරේ ප්‍රතිබිම්බය නතර වන ස්ථානයේ දී එය හා සමපාත වන පරිදි දුරේක්ෂය T₂ පිහිටුමට කරකවන්න. පරිමාණයෙන් දැක්වෙන පාඨාංකය සටහන් කර ගන්න. ප්‍රිස්මය ඉවත් කර, දුරේක්ෂය සමාන්තරකය හා ඒක රේඛීය වන පරිදි T₃ පිහිටුමට කරකවන්න. දුරේක්ෂයේ දර්ශන පථයේ සිරස් හරස් කම්බිය සිදුරේ ප්‍රතිබිම්බය සමඟ සමපාත කර, පරිමාණයෙන් දැක්වෙන පාඨාංකය සටහන් කර ගන්න. පාඨාංක 20.1 වගුවේ සටහන් කර ගන්න.</p>" +
      figure20() +
      "<h4>පාඨාංක හා ගණනය</h4><table><tr><th></th><th>T₂ පිහිටුමේ පාඨාංකය</th><th>T₃ පිහිටුමේ පාඨාංකය</th><th>අවම අපගමන කෝණය Dₘ</th></tr><tr><td>ව’නියර පරිමාණයෙන් දැක්වෙන පාඨාංකය</td><td></td><td></td><td></td></tr></table>" +
      "<p>ප්‍රිස්ම කෝණය A සඳහා පරීක්ෂණ අංක 19 හි දී ලබා ගත් අගය භාවිත කරන්න. ඉහත සිද්ධාන්තයට අනුව ප්‍රිස්මය තනා ඇති ද්‍රව්‍යයේ වර්තන අංකය n ගණනය කරන්න.</p>" +
      "<h4>නිගමනය</h4><p>පරීක්ෂණයේ ප්‍රතිඵල අනුව ප්‍රිස්මයේ අවම අපගමන කෝණය Dₘ හා ප්‍රිස්මය තනා ඇති ද්‍රව්‍යයේ වර්තන අංකය n නිගමනය කරන්න.</p>" +
      "<h4>සටහන</h4><p>අවම අපගමන කෝණයේ අගය නිවැරදිව ලබා ගැනීම සඳහා පරීක්ෂණ අංක 17 සටහනෙහි සඳහන් ක්‍රමවේදය අනුගමනය කරන්න.</p>";
  }
  /** Figure 19.1 and 19.2: the reflections and the three fields of view. */
  function figure19() {
    return '<figure><svg viewBox="0 0 320 200" font-family="Times New Roman,serif" font-style="italic" font-size="12" fill="currentColor" style="color:var(--ink)">' +
      '<line x1="20" y1="100" x2="140" y2="88" stroke="#e0a800" stroke-width="1.6"/><line x1="20" y1="100" x2="140" y2="112" stroke="#e0a800" stroke-width="1.6"/>' +
      '<polygon points="130,100 190,64 190,136" fill="rgba(120,170,220,.18)" stroke="currentColor" stroke-width="1.4"/>' +
      '<line x1="152" y1="87" x2="210" y2="22" stroke="#e0a800" stroke-width="1.6"/><line x1="152" y1="113" x2="210" y2="178" stroke="#e0a800" stroke-width="1.6"/>' +
      '<text x="120" y="98">A</text><text x="194" y="62">B</text><text x="194" y="146">C</text><text x="214" y="22">T₁</text><text x="214" y="186">T₂</text><text x="8" y="96" font-style="normal" font-size="10">සමාන්තරකය</text>' +
      '<path d="M200 40 A 70 70 0 0 1 200 160" fill="none" stroke="currentColor" stroke-dasharray="3 3"/><text x="262" y="104">θ</text>' +
      [0, 1, 2].map(k => { const x = 248 + k * 0, y = 0; void x; void y; return ""; }).join("") +
      "</svg><figcaption>19.1 රූපය — ප්‍රිස්ම මුහුණත් දෙකෙන් පරාවර්තනය වූ කිරණ අතර කෝණය θ = 2A</figcaption></figure>" +
      '<figure><svg viewBox="0 0 300 100" font-size="11" fill="currentColor" style="color:var(--ink)">' +
      [[-14, "(1)"], [14, "(2)"], [0, "(3)"]].map((v, i) => { const cx = 50 + i * 100; return '<circle cx="' + cx + '" cy="48" r="34" fill="#0b0d12" stroke="currentColor"/><rect x="' + (cx - 3) + '" y="' + (48 - 22 + v[0]) + '" width="6" height="44" fill="#ffe9a8"/><line x1="' + (cx - 34) + '" y1="48" x2="' + (cx + 34) + '" y2="48" stroke="#aab"/><line x1="' + cx + '" y1="14" x2="' + cx + '" y2="82" stroke="#aab"/><text x="' + cx + '" y="97" text-anchor="middle">' + v[1] + "</text>"; }).join("") +
      "</svg><figcaption>19.2 රූපය — දර්ශන පථ: (1) හා (2) මේසය මට්ටම් නැත, (3) සමමිතික</figcaption></figure>";
  }
  function figure20() {
    return '<figure><svg viewBox="0 0 320 170" font-family="Times New Roman,serif" font-style="italic" font-size="12" fill="currentColor" style="color:var(--ink)">' +
      '<line x1="10" y1="70" x2="128" y2="70" stroke="#e8a400" stroke-width="1.8"/><polygon points="150,30 115,120 190,120" fill="rgba(120,170,220,.18)" stroke="currentColor" stroke-width="1.4"/>' +
      '<polyline points="128,70 172,82 300,150" fill="none" stroke="#e8a400" stroke-width="1.8"/><line x1="172" y1="82" x2="300" y2="82" stroke="currentColor" stroke-dasharray="4 3"/>' +
      '<path d="M250 82 A 80 80 0 0 1 244 118" fill="none" stroke="currentColor"/><text x="256" y="108">Dₘ</text><text x="150" y="24">A</text><text x="10" y="62" font-style="normal" font-size="10">සමාන්තරකය</text><text x="296" y="164">T₂</text><text x="296" y="76">T₃</text>' +
      "</svg><figcaption>20.1 රූපය — අවම අපගමන පිහිටුම (ප්‍රිස්මය තුළ කිරණය පාදයට සමාන්තර වේ)</figcaption></figure>";
  }
})();
