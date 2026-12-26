/* Lumen Practicals · Chemistry · Experiment 30 (NIE A/L Chemistry Practical Handbook, Unit 11)
   Effect of acid concentration on the rate of the reaction between Mg and HCl.

   As in the handbook: a boiling tube is filled completely with HCl of a chosen concentration and closed with a
   rubber stopper carrying a glass tube with a 3 cm Mg strip on its inner end. The tube is turned upside down and
   the stopwatch started; the H2 formed collects at the top and pushes the acid out through the glass tube.
   The time for the liquid level to reach a mark 3 cm from the (now upper) end measures a constant volume of H2.
   Model: H2 forms at k[HCl]^m (m = 1), after a short start while the oxide layer goes, with a small run-to-run
   scatter, so students find the order from their own readings. */
(function () {
  "use strict";
  const PX = window.PX;
  const CONCS = [1.0, 0.8, 0.6, 0.4, 0.2];
  const V_TUBE = 50.0;                 // cm3: the tube's total volume (filled completely)
  const RI = 1.1;                      // tube inner radius (cm)
  const CAP_V = 2 / 3 * Math.PI * RI * RI * RI;
  const AREA = Math.PI * RI * RI;
  const hOf = v => v <= CAP_V ? RI * Math.cbrt(Math.max(0, v) / CAP_V) : RI + (v - CAP_V) / AREA;   // height from the closed end
  const H_FULL = hOf(V_TUBE);          // ≈ 13.5 cm
  const MARK_H = 3.0;                  // the pen mark, 3 cm from the bottom of the tube
  const V_MARK = CAP_V + (MARK_H - RI) * AREA;   // ≈ 10.0 cm3 of H2
  const K = V_MARK / 24;               // cm3 s-1 per mol dm-3 (1.0 M reaches the mark in about 25 s)
  const STOP_TOP = 13.6, TUBE_TOP = 14.6, Y0 = 26;   // stopper starts here; inverted tube's closed end height

  PX.register({ id: "mgrate", guide, build });

  function build(ctx) {
    const T = ctx.THREE, st = ctx.stage, kit = PX.kit(T), ui = PX.ui, scene = st.scene;

    /* ---------- bench ---------- */
    const benchTex = kit.canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = "#cfd5dc"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { g.fillStyle = "rgba(40,50,60," + Math.random() * .05 + ")"; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    });
    benchTex.wrapS = benchTex.wrapT = T.RepeatWrapping; benchTex.repeat.set(4, 3);
    const bench = new T.Mesh(new T.BoxGeometry(110, 2, 60), new T.MeshStandardMaterial({ map: benchTex, roughness: .55 }));
    bench.position.set(4, -1, 0); scene.add(bench);
    const wall = new T.Mesh(new T.PlaneGeometry(140, 70), new T.MeshStandardMaterial({ color: 0xe8ebf0, roughness: .9 }));
    wall.position.set(4, 34, -26); scene.add(wall);

    const glassMat = (op) => new T.MeshPhysicalMaterial({ color: 0xf2fbff, transparent: true, opacity: (op || .2) * .7, roughness: .04, metalness: 0, envMapIntensity: 1.1, clearcoat: 1, clearcoatRoughness: .04, side: T.DoubleSide, depthWrite: false });
    const liquidMat = () => kit.liquidFx(new T.MeshPhysicalMaterial({ color: 0xbfe3ff, transparent: true, opacity: .5, roughness: .08, metalness: 0, envMapIntensity: 1.2, depthWrite: false, side: T.DoubleSide }));
    const metal = new T.MeshStandardMaterial({ color: 0x9aa3ad, metalness: .9, roughness: .32 });
    const dark = new T.MeshStandardMaterial({ color: 0x2b3038, metalness: .5, roughness: .5 });

    /* ---------- retort stand and clamp ---------- */
    const stand = new T.Group();
    const base = new T.Mesh(new T.BoxGeometry(14, 0.8, 11), dark); base.position.set(-4, 0.4, -1.5); stand.add(base);
    const rod = new T.Mesh(new T.CylinderGeometry(0.45, 0.45, 36, 16), metal); rod.position.set(-8.5, 18, -3.5); stand.add(rod);
    const boss = new T.Mesh(new T.BoxGeometry(1.6, 1.6, 1.6), dark); boss.position.set(-8.5, 19, -3.5); stand.add(boss);
    const arm = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 9.4, 12), metal); arm.rotation.z = Math.PI / 2; arm.position.set(-4.2, 19, -3.5); stand.add(arm);
    const arm2 = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 3.6, 12), metal); arm2.rotation.x = Math.PI / 2; arm2.position.set(0, 19, -1.8); stand.add(arm2);
    const claw = new T.Mesh(new T.TorusGeometry(1.42, 0.2, 10, 28, Math.PI * 1.55), new T.MeshStandardMaterial({ color: 0x8a5a2b, roughness: .8 }));
    claw.rotation.x = Math.PI / 2; claw.rotation.z = -Math.PI * .27 + Math.PI / 2; claw.position.set(0, 19, 0); stand.add(claw);
    scene.add(stand);

    /* ---------- beaker under the clamp ---------- */
    const beaker = new T.Group();
    const bProf = [[0, 0.05], [3.9, 0.05], [4.0, 0.2], [4.0, 9.0], [4.3, 9.3]].map(p => new T.Vector2(p[0], p[1]));
    const bGlass = new T.Mesh(new T.LatheGeometry(bProf, 40), glassMat(.16)); bGlass.renderOrder = 6; beaker.add(bGlass);
    const bLiq = new T.Mesh(new T.CylinderGeometry(3.86, 3.86, 1, 40), liquidMat()); bLiq.renderOrder = 3; bLiq.visible = false; beaker.add(bLiq);
    const bSh = kit.shadow(11, 11, .25); bSh.position.y = 0.02; beaker.add(bSh);
    scene.add(beaker);
    let beakerVol = 0;
    function setBeaker(v) { beakerVol = v; const h = Math.max(0.001, v / (Math.PI * 3.86 * 3.86)); bLiq.visible = v > 0.05; bLiq.scale.y = h; bLiq.position.y = 0.06 + h / 2; }

    /* ---------- the boiling tube with its stopper (one group; origin at the closed end) ---------- */
    const tube = new T.Group();
    const tProf = [];
    for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; tProf.push(new T.Vector2(Math.sin(a) * 1.2, 1.2 - Math.cos(a) * 1.2)); }
    tProf.push(new T.Vector2(1.2, TUBE_TOP - .1), new T.Vector2(1.34, TUBE_TOP), new T.Vector2(1.34, TUBE_TOP + .08));
    const tGlass = new T.Mesh(new T.LatheGeometry(tProf, 36), glassMat(.2)); tGlass.renderOrder = 7; tube.add(tGlass);
    const mark = new T.Mesh(new T.CylinderGeometry(1.215, 1.215, 0.07, 36, 1, true), new T.MeshBasicMaterial({ color: 0x111827, side: T.DoubleSide }));
    mark.position.y = MARK_H; mark.renderOrder = 8; tube.add(mark);
    // liquid: a cap in the round end, a cylinder, and a bright surface disc
    const lMat = liquidMat();
    const lCap = new T.Mesh(new T.SphereGeometry(RI - .02, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lMat); lCap.position.y = RI; lCap.renderOrder = 3;
    const lCyl = new T.Mesh(new T.CylinderGeometry(RI - .02, RI - .02, 1, 28, 1, true), lMat); lCyl.renderOrder = 3;
    const lTop = new T.Mesh(new T.CircleGeometry(RI - .02, 28), new T.MeshPhysicalMaterial({ color: 0xe6f5ff, transparent: true, opacity: .7, roughness: .05, envMapIntensity: 2, depthWrite: false, side: T.DoubleSide }));
    lTop.rotation.x = -Math.PI / 2; lTop.renderOrder = 4;
    tube.add(lCap, lCyl, lTop);
    function setLiquid(lo, hi) {             // liquid between heights lo..hi from the closed end
      const vis = hi - lo > 0.02;
      lCap.visible = vis && lo < 0.25 && hi > 0.3;
      if (lCap.visible) { const k = Math.min(1, hi / RI); lCap.scale.set(1, k, 1); lCap.position.y = RI; }
      const c0 = Math.max(lo, RI), c1 = hi;
      lCyl.visible = vis && c1 > c0 + .01;
      if (lCyl.visible) { lCyl.scale.y = c1 - c0; lCyl.position.y = (c0 + c1) / 2; }
      lTop.visible = vis;
      const sy = flipped ? lo : hi;
      lTop.position.y = sy;
      const r = sy >= RI ? RI - .02 : Math.sqrt(Math.max(0, RI * RI - (RI - sy) * (RI - sy))) - .02;
      lTop.scale.setScalar(Math.max(.01, r / (RI - .02)));
    }
    tube.add(kit.shadow(4, 4, .2));
    // stopper assembly: rubber stopper, glass tube through it, Mg strip on the inner end
    const stopper = new T.Group();
    const rub = new T.Mesh(new T.CylinderGeometry(1.42, 1.18, 2.4, 28), new T.MeshStandardMaterial({ color: 0x5b2a1a, roughness: .85 }));
    rub.position.y = STOP_TOP + 1.2; stopper.add(rub);
    const gt = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 8.5, 14), glassMat(.35)); gt.position.y = 11.0 + 4.25; gt.renderOrder = 7; stopper.add(gt);
    const mgMat = new T.MeshStandardMaterial({ color: 0xc9ced6, metalness: .85, roughness: .28 });
    const mg = new T.Mesh(new T.BoxGeometry(0.34, 3.0, 0.035), mgMat);
    mg.geometry.translate(0, -1.5, 0);           // hangs from the inner end of the glass tube
    mg.position.set(0.16, 11.05, 0); stopper.add(mg);
    stopper.position.y = 9;                      // starts lifted above the tube
    stopper.visible = false;
    tube.add(stopper);
    scene.add(tube);
    let flipped = false;
    const RACK = new T.Vector3(12, 0.6, 3);
    const rack = new T.Group();
    const rb = new T.Mesh(new T.BoxGeometry(9, 0.6, 4.5), new T.MeshStandardMaterial({ color: 0xa87b4f, roughness: .7 })); rb.position.set(12, 0.3, 3); rack.add(rb);
    const rt = new T.Mesh(new T.BoxGeometry(9, 0.5, 4.5), new T.MeshStandardMaterial({ color: 0xa87b4f, roughness: .7 })); rt.position.set(12, 7, 3); rack.add(rt);
    [[-4.2, -2], [4.2, -2], [-4.2, 2], [4.2, 2]].forEach(([x, z]) => { const p = new T.Mesh(new T.BoxGeometry(.4, 6.7, .4), rb.material); p.position.set(12 + x, 3.6, 3 + z); rack.add(p); });
    scene.add(rack);

    /* ---------- measuring cylinders and reagent bottle ---------- */
    function mCyl(x, z, color) {
      const g = new T.Group();
      const prof = [[0, .05], [1.25, .05], [1.3, .15], [1.3, 17.6], [1.55, 17.9]].map(p => new T.Vector2(p[0], p[1]));
      const gl = new T.Mesh(new T.LatheGeometry(prof, 28), glassMat(.2)); gl.position.y = .6; gl.renderOrder = 7; g.add(gl);
      const ft = new T.Mesh(new T.CylinderGeometry(2.4, 2.6, .6, 6), new T.MeshStandardMaterial({ color: 0x334155, roughness: .5 })); ft.position.y = .3; g.add(ft);
      // graduations
      const scale = kit.canvasTex(64, 512, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = "rgba(15,23,42,.85)"; for (let i = 0; i <= 50; i++) { const y = h - 8 - i * (h - 16) / 50; c.fillRect(0, y, i % 10 === 0 ? 40 : i % 5 === 0 ? 28 : 16, i % 10 === 0 ? 3 : 2); } });
      const sc = new T.Mesh(new T.CylinderGeometry(1.31, 1.31, 16.4, 20, 1, true, -0.5, 1.0), new T.MeshBasicMaterial({ map: scale, transparent: true, depthWrite: false }));
      sc.position.y = .7 + 8.4; sc.renderOrder = 8; g.add(sc);
      const liq = new T.Mesh(new T.CylinderGeometry(1.24, 1.24, 1, 24), new T.MeshPhysicalMaterial({ color, transparent: true, opacity: .55, roughness: .08, depthWrite: false }));
      liq.renderOrder = 3; liq.visible = false; g.add(liq);
      g.userData.set = v => { const h = v / 50 * 16.2; liq.visible = v > .05; liq.scale.y = Math.max(.001, h); liq.position.y = .75 + h / 2; };
      g.add(kit.shadow(6, 6, .22));
      g.position.set(x, 0, z);
      scene.add(g);
      return g;
    }
    const cylA = mCyl(19, -2.5, 0xbfe3ff), cylW = mCyl(24, -2.5, 0xdff1ff);
    const bottle = new T.Group();
    const bt = new T.Mesh(new T.CylinderGeometry(2.6, 2.6, 9, 28), new T.MeshPhysicalMaterial({ color: 0x8a5a2b, transparent: true, opacity: .82, roughness: .1, envMapIntensity: 1.4 }));
    bt.position.y = 4.5; bottle.add(bt);
    const neck = new T.Mesh(new T.CylinderGeometry(1, 2.6, 2, 28), bt.material); neck.position.y = 10; bottle.add(neck);
    const cap = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 1.4, 20), new T.MeshStandardMaterial({ color: 0x1e293b, roughness: .5 })); cap.position.y = 11.7; bottle.add(cap);
    const lab = new T.Mesh(new T.CylinderGeometry(2.62, 2.62, 4.2, 28, 1, true, -0.9, 1.8), new T.MeshStandardMaterial({
      map: kit.canvasTex(512, 256, (c, w, h) => { c.fillStyle = "#fffdf5"; c.fillRect(0, 0, w, h); c.fillStyle = "#b91c1c"; c.fillRect(0, 0, w, 34); c.fillStyle = "#111"; c.textAlign = "center"; c.font = "bold 70px sans-serif"; c.fillText("HCl", w / 2, 120); c.font = "bold 40px sans-serif"; c.fillText("1.00 mol dm⁻³", w / 2, 190); c.font = "26px sans-serif"; c.fillText("Hydrochloric acid", w / 2, 236); }), roughness: .6
    }));
    lab.position.y = 4.6; bottle.add(lab);
    bottle.add(kit.shadow(8, 8, .25));
    bottle.position.set(29, 0, -6); bottle.rotation.y = -0.5; scene.add(bottle);

    /* ---------- bubbles and drops (instanced: one draw call each) ---------- */
    const MAXB = 140, MAXD = 40;
    const bubMesh = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .75, roughness: .05, envMapIntensity: 2.2, depthWrite: false }), MAXB);
    bubMesh.renderOrder = 5; bubMesh.frustumCulled = false; bubMesh.count = 0; scene.add(bubMesh);
    const dropMesh = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshPhysicalMaterial({ color: 0xcfeaff, transparent: true, opacity: .8, roughness: .05, depthWrite: false }), MAXD);
    dropMesh.renderOrder = 5; dropMesh.frustumCulled = false; dropMesh.count = 0; scene.add(dropMesh);
    const bubbles = [], drops = [];
    const M4 = new T.Matrix4(), Q0 = new T.Quaternion(), S3 = new T.Vector3(), P3 = new T.Vector3();
    function syncInst() {
      bubbles.forEach((b, i) => { P3.set(b.x, b.y, b.z); S3.setScalar(b.r); M4.compose(P3, Q0, S3); bubMesh.setMatrixAt(i, M4); });
      bubMesh.count = bubbles.length; bubMesh.instanceMatrix.needsUpdate = true;
      drops.forEach((d, i) => { P3.set(d.x, d.y, d.z); S3.set(d.r, d.r * 1.25, d.r); M4.compose(P3, Q0, S3); dropMesh.setMatrixAt(i, M4); });
      dropMesh.count = drops.length; dropMesh.instanceMatrix.needsUpdate = true;
    }

    /* ---------- labels ---------- */
    const lblA = st.label("1.00 mol dm⁻³ HCl", new T.Vector3(19, 20.5, -2.5), "tag");
    const lblW = st.label("ආසුත ජලය", new T.Vector3(24, 18.9, -2.5), "tag");
    const lblMark = st.label("ලකුණ", new T.Vector3(0, 0, 0), "tag"); lblMark.visible(false);
    const lblMg = st.label("Mg පටිය", new T.Vector3(0, 0, 0), "tag"); lblMg.visible(false);

    /* ---------- camera ---------- */
    const o = st.orbit;
    const VIEWS = {
      bench: st.camera.aspect < 0.9 ? { theta: 0.42, phi: 1.12, dist: 56, target: new T.Vector3(9, 9, 0) } : { theta: 0.42, phi: 1.12, dist: 64, target: new T.Vector3(8, 9, 0) },
      prep: { theta: 0.25, phi: 1.2, dist: 36, target: new T.Vector3(15, 9, 1) },
      run: { theta: 0.35, phi: 1.42, dist: 22, target: new T.Vector3(0, 20.5, 0) }
    };
    o.minDist = 10; o.maxDist = 110; o.panLimit = 30; o.minPhi = 0.25; o.maxPhi = 1.52;
    Object.assign(o, { theta: VIEWS.bench.theta, phi: VIEWS.bench.phi, dist: VIEWS.bench.dist }); o.target.copy(VIEWS.bench.target); o.apply();
    st.panCenter = new T.Vector3(8, 10, 0);
    ctx.views([["bench", "මේසය"], ["prep", "සූදානම"], ["run", "නළය"]], "bench", k => st.fly(VIEWS[k]));
    const fly = k => { ctx.setViewBtn(k); return st.fly(VIEWS[k]); };

    /* ---------- state ---------- */
    let step = 1, conc = null, poured = { a: false, w: false }, busy = false;
    let run = null;          // {t, v, speed, k, ...}
    let speed = 5, result = null;
    const vols = c => ({ a: +(V_TUBE * c / 1.0).toFixed(1), w: +(V_TUBE * (1 - c)).toFixed(1) });
    const doneSet = () => new Set(ctx.results.all().map(r => r.c));
    function nextConc() { const d = doneSet(); return CONCS.find(c => !d.has(c)) || CONCS[0]; }
    conc = nextConc();

    function resetTube() {
      flipped = false;
      tube.position.copy(RACK); tube.rotation.set(0, 0, 0);
      stopper.visible = false; stopper.position.y = 9;
      mg.scale.set(1, 1, 1);
      setLiquid(0, 0);
      bubbles.length = 0; drops.length = 0; syncInst();
      setBeaker(0);
      cylA.userData.set(0); cylW.userData.set(0);
      cylA.position.set(19, 0, -2.5); cylA.rotation.set(0, 0, 0);
      cylW.position.set(24, 0, -2.5); cylW.rotation.set(0, 0, 0);
      lblMark.visible(false); lblMg.visible(false);
      lblA.visible(true); lblW.visible(true);
      ctx.watch(null); ctx.meter(null);
      poured = { a: false, w: false }; run = null; result = null;
      st.invalidate();
    }

    /* ---------- pouring ---------- */
    let tubeVol = 0;
    async function pour(cyl, vol, color) {
      busy = true; render();
      fly("prep");
      lblA.visible(false); lblW.visible(false);
      cyl.userData.set(vol);
      const home = cyl.position.clone();
      const LIP = new T.Vector3(-1.45, 18.5, 0);
      const lipAt = new T.Vector3(RACK.x + .35, RACK.y + TUBE_TOP + 1.1, RACK.z);
      // base position that puts the lip over the tube mouth at tilt a
      const pose = a => { const c = Math.cos(a), s2 = Math.sin(a); return new T.Vector3(lipAt.x - (LIP.x * c - LIP.y * s2), lipAt.y - (LIP.x * s2 + LIP.y * c), lipAt.z); };
      const p0 = pose(0.35);
      await st.tween(800, k => { cyl.position.lerpVectors(home, p0, k); cyl.position.y += Math.sin(k * Math.PI) * 2; cyl.rotation.z = 0.35 * k; });
      await st.tween(600, k => { const a = 0.35 + k * 1.55; cyl.rotation.z = a; cyl.position.copy(pose(a)); });
      const stream = new T.Mesh(new T.CylinderGeometry(0.09, 0.07, 1, 8), new T.MeshPhysicalMaterial({ color, transparent: true, opacity: .55, roughness: .05, depthWrite: false }));
      stream.renderOrder = 4; scene.add(stream);
      const v0 = tubeVol;
      await st.tween(1400 + vol * 18, k => {
        const a = 1.9 + k * .3; cyl.rotation.z = a; cyl.position.copy(pose(a));
        cyl.userData.set(vol * (1 - k));
        tubeVol = v0 + vol * k;
        setLiquid(0, hOf(tubeVol));
        const top = lipAt.y - .1, end = RACK.y + hOf(tubeVol);
        stream.position.set(lipAt.x - .1, (top + end) / 2, lipAt.z); stream.scale.y = Math.max(.05, top - end);
      }, k => k);
      kit.dispose(stream);
      await st.tween(600, k => { const a = 2.2 - k * 1.85; cyl.rotation.z = a; cyl.position.copy(pose(a)); });
      await st.tween(800, k => { cyl.position.lerpVectors(p0, home, k); cyl.position.y += Math.sin(k * Math.PI) * 2; cyl.rotation.z = 0.35 * (1 - k); });
      cyl.rotation.z = 0; cyl.position.copy(home);
      lblA.visible(true); lblW.visible(true);
      busy = false;
    }

    async function closeTube() {
      busy = true; render();
      stopper.visible = true; stopper.position.y = 9;
      await st.tween(1000, k => { stopper.position.y = 9 * (1 - k); }, k => 1 - Math.pow(1 - k, 3));
      busy = false; step = 3; render();
    }

    async function invertAndStart() {
      busy = true; render();
      lblA.visible(false); lblW.visible(false);
      const from = tube.position.clone(), to = new T.Vector3(0, Y0, 0);
      flipped = true; setLiquid(0, H_FULL);      // still full: nothing changes as it turns
      fly("run");
      await st.tween(1500, k => {
        tube.position.lerpVectors(from, to, k);
        tube.position.y += Math.sin(k * Math.PI) * 8;
        tube.rotation.x = Math.PI * k;
        tube.rotation.z = Math.sin(k * Math.PI) * .15;
      });
      tube.rotation.set(Math.PI, 0, 0); tube.position.copy(to);
      busy = false;
      startRun();
    }

    /* ---------- the reaction ---------- */
    function startRun() {
      const scatter = 1 + (Math.random() * 2 - 1) * 0.04;
      run = { t: 0, v: 0, k: K * scatter, c: conc, induct: 0.8 + Math.random() * 0.9, stopped: false, spawnB: 0, spawnD: 0, slowed: false };
      step = 4; render();
      lblMark.set(new T.Vector3(1.9, Y0 - MARK_H, 0)).visible(true);
      lblMg.set(new T.Vector3(1.9, Y0 - 9.5, 0)).visible(true);
      setTimeout(() => lblMg.visible(false), 3500);
      const mgWorld = () => new T.Vector3(0.16, Y0 - 11.05, 0);
      const tMark = V_MARK / (run.k * run.c);
      st.tick(dt => {
        if (!run) return false;
        const realS = dt / 1000;
        // near the mark the clock slows down so the stop can be timed well
        const frac = run.v / V_MARK;
        let sp = speed;
        if (!run.stopped && frac > 0.8 && frac < 1.08) { const near = Math.max(1, Math.round(0.2 * tMark / 3.5)); if (sp > near) { sp = near; if (!run.slowed) { run.slowed = true; ctx.hint("ලකුණට ළඟා වෙමින් · ඝටිකාව සාමාන්‍ය වේගයට", 2500); } } }
        const simDt = realS * sp;
        if (!run.stopped) run.t += simDt;
        // gas volume (keeps going after the stop, as a real reaction would, until the tube is half empty)
        const ramp = Math.min(1, Math.max(0, (run.tg = (run.tg || 0) + simDt) - run.induct) / 1.2);
        const rate = run.k * run.c * ramp;              // cm3 s-1
        const vMax = V_TUBE * .55;
        if (run.v < vMax) run.v = Math.min(vMax, run.v + rate * simDt);
        const g = hOf(run.v);
        setLiquid(g, STOP_TOP);
        // the Mg strip gets used up slowly (about 40% of it by the mark)
        const used = Math.min(.85, run.v / V_MARK * .4);
        mg.scale.set(1 - used * .35, 1 - used, 1);
        // displaced liquid goes into the beaker
        setBeaker(run.v);
        // bubbles: from the strip up to the gas
        const surfY = Y0 - g;
        if (run.v < vMax) {
          run.spawnB += realS * Math.min(70, 6 + rate * sp * 40) * ramp;
          while (run.spawnB > 1 && bubbles.length < MAXB) {
            run.spawnB -= 1;
            const p = mgWorld(), along = Math.random() * 3 * (1 - used);
            bubbles.push({ x: p.x + (Math.random() - .5) * .3, y: p.y + along, z: (Math.random() - .5) * .25, r: .035 + Math.random() * .055, vy: 3 + Math.random() * 3, ph: Math.random() * 6 });
          }
          run.spawnD += realS * Math.min(14, rate * sp / 0.05) * ramp;
          while (run.spawnD > 1 && drops.length < MAXD) { run.spawnD -= 1; drops.push({ x: 0, y: Y0 - 19.4, z: 0, vy: 0, r: .11 + Math.random() * .04 }); }
        }
        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i]; b.vy += 4 * realS; b.y += b.vy * realS; b.ph += realS * 9;
          b.x += Math.sin(b.ph) * .006; b.z += Math.cos(b.ph * .8) * .005;
          b.x = Math.max(-RI + .12, Math.min(RI - .12, b.x)); b.z = Math.max(-RI + .12, Math.min(RI - .12, b.z));
          if (b.y >= surfY - b.r) bubbles.splice(i, 1);
        }
        const floor = 0.06 + beakerVol / (Math.PI * 3.86 * 3.86);
        for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.vy -= 980 * realS * .6; d.y += d.vy * realS * .1; if (d.y <= floor + .05) drops.splice(i, 1); }
        syncInst();
        // stopwatch
        if (!run.stopped) ctx.watch(clock(run.t) + "<small>විරාම ඝටිකාව · ×" + sp + "</small>");
        const live = !run.stopped || run.v < vMax || bubbles.length || drops.length;
        if (!live) return false;
      });
    }
    const clock = t => { const m = Math.floor(t / 60), s = t - m * 60; return String(m).padStart(2, "0") + ":" + (s < 10 ? "0" : "") + s.toFixed(1); };

    function stopWatch() {
      if (!run || run.stopped) return;
      run.stopped = true;
      const frac = run.v / V_MARK;
      result = { c: run.c, t: +run.t.toFixed(1), frac };
      ctx.watch(clock(run.t) + "<small>නවතා ඇත</small>");
      step = 5; render();
    }

    /* ---------- panel ---------- */
    const TOTAL = 5;
    let justAdded = false;
    function table() {
      const rows = ctx.results.all().slice().sort((a, b) => b.c - a.c || a.ts - b.ts);
      const body = rows.map(r => "<tr" + (justAdded && r.ts === lastTs ? ' class="new"' : "") + "><td>" + r.c.toFixed(2) + "</td><td>" + vols(r.c).a.toFixed(1) + " + " + vols(r.c).w.toFixed(1) + "</td><td>" + r.t.toFixed(1) + "</td><td>" + (1000 / r.t).toFixed(2) + "</td></tr>").join("");
      return '<div class="px-tbl"><h4>පාඨාංක' + (rows.length ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" +
        (rows.length ? '<div class="px-tw"><table><thead><tr><th>[HCl] / mol dm⁻³</th><th>HCl + ජලය / cm³</th><th>කාලය t / s</th><th>1/t / 10⁻³ s⁻¹</th></tr></thead><tbody>' + body + "</tbody></table></div>"
          : '<div class="px-empty">සාන්ද්‍රණ කිහිපයක් සඳහා කාලය මැන්න විට පාඨාංක මෙහි සටහන් වේ.</div>') + "</div>" + graph(rows);
    }
    let lastTs = 0, gmode = "lin";
    function graph(rows) {
      const cs = new Set(rows.map(r => r.c));
      if (cs.size < 2) return rows.length ? '<div class="px-graph"><h4>ප්‍රස්තාරය</h4><p>ප්‍රස්තාරය ඇඳීමට අවම වශයෙන් වෙනස් සාන්ද්‍රණ දෙකක් සඳහා පාඨාංක ගන්න.</p></div>' : "";
      const fit = order(rows);
      return '<div class="px-graph"><h4>ප්‍රස්තාරය</h4><div class="px-chips"><button type="button" class="px-chip" data-g="lin" aria-pressed="' + (gmode === "lin") + '">1/t එදිරියෙන් [HCl]</button><button type="button" class="px-chip" data-g="log" aria-pressed="' + (gmode === "log") + '">lg(1/t) එදිරියෙන් lg[HCl]</button></div>' +
        '<canvas id="pxPlot" width="640" height="440"></canvas>' +
        "<p>" + (gmode === "lin" ? "1/t, [HCl] සමඟ රේඛීයව වැඩි වේ නම් (මූල ලක්ෂ්‍යය හරහා සරල රේඛාවක්) ශීඝ්‍රතාව ∝ [HCl] වේ." : "අනුක්‍රමණය = m (HCl සම්බන්ධයෙන් පෙළ).") +
        " ඔබේ පාඨාංක අනුව lg(1/t) – lg[HCl] අනුක්‍රමණය <b>m = " + fit.m.toFixed(2) + "</b>, එනම් HCl සම්බන්ධයෙන් ප්‍රතික්‍රියාව <b class=\"px-good\">" + (Math.abs(fit.m - 1) < .25 ? "පළමු පෙළ" : Math.abs(fit.m - 2) < .25 ? "දෙවන පෙළ" : Math.abs(fit.m) < .25 ? "ශූන්‍ය පෙළ" : "පෙළ ≈ " + fit.m.toFixed(1)) + "</b> වේ.</p></div>";
    }
    function order(rows) {
      const xs = rows.map(r => Math.log10(r.c)), ys = rows.map(r => Math.log10(1 / r.t)), n = xs.length;
      const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
      let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) * (xs[i] - mx); }
      const m = sxx ? sxy / sxx : 0; return { m, b: my - m * mx };
    }
    function drawPlot() {
      const cv = ctx.pane.querySelector("#pxPlot"); if (!cv) return;
      const rows = ctx.results.all(); const g = cv.getContext("2d");
      const css = getComputedStyle(document.documentElement);
      const ink = css.getPropertyValue("--ink").trim() || "#14171f", muted = css.getPropertyValue("--muted").trim() || "#667085", acc = css.getPropertyValue("--accent").trim() || "#3b4cff";
      const W = cv.width, H = cv.height, L = 78, R = 20, Tp = 20, B = 62;
      g.clearRect(0, 0, W, H);
      const lin = gmode === "lin";
      const pts = rows.map(r => lin ? [r.c, 1000 / r.t] : [Math.log10(r.c), Math.log10(1 / r.t)]);
      let x0, x1, y0, y1;
      if (lin) { x0 = 0; x1 = 1.1; y0 = 0; y1 = Math.max(...pts.map(p => p[1])) * 1.15; }
      else { x0 = -0.8; x1 = 0.05; const ys = pts.map(p => p[1]); y0 = Math.min(...ys) - .15; y1 = Math.max(...ys) + .15; }
      const X = x => L + (x - x0) / (x1 - x0) * (W - L - R), Y = y => H - B - (y - y0) / (y1 - y0) * (H - Tp - B);
      g.strokeStyle = muted; g.lineWidth = 1.5; g.globalAlpha = .25;
      for (let i = 0; i <= 5; i++) { const y = y0 + (y1 - y0) * i / 5; g.beginPath(); g.moveTo(L, Y(y)); g.lineTo(W - R, Y(y)); g.stroke(); }
      g.globalAlpha = 1; g.strokeStyle = ink; g.lineWidth = 2;
      g.beginPath(); g.moveTo(L, Tp); g.lineTo(L, H - B); g.lineTo(W - R, H - B); g.stroke();
      g.fillStyle = muted; g.font = "600 20px system-ui, sans-serif"; g.textAlign = "right"; g.textBaseline = "middle";
      for (let i = 0; i <= 5; i++) { const y = y0 + (y1 - y0) * i / 5; g.fillText(y.toFixed(lin ? 0 : 2), L - 8, Y(y)); }
      g.textAlign = "center"; g.textBaseline = "top";
      const xt = lin ? [0, .2, .4, .6, .8, 1.0] : [-.8, -.6, -.4, -.2, 0];
      xt.forEach(x => g.fillText(x.toFixed(1), X(x), H - B + 8));
      g.fillStyle = ink; g.font = "700 20px system-ui, sans-serif";
      g.fillText(lin ? "[HCl] / mol dm⁻³" : "lg([HCl] / mol dm⁻³)", (L + W - R) / 2, H - 28);
      g.save(); g.translate(20, (Tp + H - B) / 2); g.rotate(-Math.PI / 2); g.fillText(lin ? "1/t / 10⁻³ s⁻¹" : "lg(1/t / s⁻¹)", 0, -8); g.restore();
      // best line
      g.strokeStyle = acc; g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath();
      if (lin) { let sxy = 0, sxx = 0; pts.forEach(p => { sxy += p[0] * p[1]; sxx += p[0] * p[0]; }); const k = sxy / sxx; g.moveTo(X(0), Y(0)); g.lineTo(X(1.05), Y(k * 1.05)); }
      else { const f = order(rows); g.moveTo(X(x0 + .02), Y(f.m * (x0 + .02) + f.b)); g.lineTo(X(x1 - .02), Y(f.m * (x1 - .02) + f.b)); }
      g.stroke(); g.setLineDash([]);
      g.fillStyle = acc; pts.forEach(p => { g.beginPath(); g.arc(X(p[0]), Y(p[1]), 7, 0, Math.PI * 2); g.fill(); });
    }

    function render() {
      let h = "";
      const v = vols(conc), done = doneSet();
      if (step === 1) {
        const need = [];
        h = ui.step(1, TOTAL, "ද්‍රාවණය සකස් කිරීම",
          "තාපන නළයේ මුළු පරිමාව " + V_TUBE.toFixed(1) + " cm³ කි. HCl සාන්ද්‍රණයක් තෝරා, 1.00 mol dm⁻³ HCl සහ ආසුත ජලය සුදුසු පරිමාවලින් මැන නළයට දමා එය සම්පූර්ණයෙන් පුරවන්න.",
          '<div class="px-chips">' + CONCS.map(c => '<button type="button" class="px-chip" data-c="' + c + '" aria-pressed="' + (c === conc) + '"' + (busy || poured.a ? " disabled" : "") + ">" + c.toFixed(1) + " mol dm⁻³" + (done.has(c) ? '<span class="ok">✓</span>' : "") + "</button>").join("") + "</div>" +
          '<div class="px-readout"><div><small>1.00 mol dm⁻³ HCl</small><b>' + v.a.toFixed(1) + ' cm³</b></div><div><small>ආසුත ජලය</small><b>' + v.w.toFixed(1) + " cm³</b></div></div>" +
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxPourA"' + (busy || poured.a ? " disabled" : "") + ">" + (poured.a ? "✓ HCl දමා ඇත" : "HCl " + v.a.toFixed(1) + " cm³ මැන දමන්න") + "</button>" +
          (v.w > 0 ? '<button type="button" class="px-btn wide" id="pxPourW"' + (busy || !poured.a || poured.w ? " disabled" : "") + ">" + (poured.w ? "✓ ජලය දමා ඇත" : "ජලය " + v.w.toFixed(1) + " cm³ එක් කරන්න") + "</button>" : "") + "</div>");
        void need;
      } else if (step === 2) {
        h = ui.step(2, TOTAL, "Mg පටිය සහිත ඇබයෙන් වැසීම",
          "වැලි කඩදාසියෙන් පිරිසිදු කළ 3 cm දිග Mg පටියක්, රබර් ඇබය හරහා යවා ඇති වීදුරු නළයේ කෙළවරට සවි කර ඇත. සෑම පරීක්ෂණයකදීම ප්‍රතික්‍රියාවට නිරාවරණය වන Mg පටියේ දිග සමාන විය යුතු ය. දැන් එම ඇබයෙන් නළය වසන්න.",
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxClose"' + (busy ? " disabled" : "") + ">ඇබයෙන් නළය වසන්න</button></div>");
      } else if (step === 3) {
        h = ui.step(3, TOTAL, "නළය උඩුයටිකුරු කිරීම",
          "නළය උඩුයටිකුරු කර, ආධාරකයේ තබා වහාම විරාම ඝටිකාව ආරම්භ කරන්න. පිට වන H₂ වායුව නළයේ ඉහළට එක් රැස් වී, අම්ලය වීදුරු නළය හරහා බීකරයට තල්ලු කරයි.",
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxFlip"' + (busy ? " disabled" : "") + ">උඩුයටිකුරු කර ඝටිකාව ආරම්භ කරන්න</button></div>");
      } else if (step === 4) {
        h = ui.step(4, TOTAL, "කාලය මැනීම",
          "නළයේ ද්‍රව මට්ටම ලකුණට ළඟා වූ විගස විරාම ඝටිකාව නවත්වන්න. දිගු වේලාවක් ගත වන තනුක ද්‍රාවණ සඳහා ඝටිකාව වේගවත් කළ හැකි ය; ලකුණ අසලදී එය ස්වයංක්‍රීයව සෙමින් ධාවනය වේ.",
          '<div class="px-chips">' + [1, 5, 20].map(s => '<button type="button" class="px-chip" data-sp="' + s + '" aria-pressed="' + (s === speed) + '">×' + s + "</button>").join("") + "</div>" +
          '<div class="px-row"><button type="button" class="px-btn warn wide" id="pxStop">ඝටිකාව නවත්වන්න</button></div>');
      } else if (step === 5 && result) {
        const early = result.frac < 0.96, late = result.frac > 1.06;
        h = ui.step(5, TOTAL, "ප්‍රතිඵලය",
          "[HCl] = " + result.c.toFixed(1) + " mol dm⁻³ සඳහා නියත H₂ පරිමාවක් (≈ " + V_MARK.toFixed(1) + " cm³) එක් රැස් වීමට ගත වූ කාලය සටහන් කරන්න.",
          '<div class="px-readout"><div><small>කාලය t</small><b>' + result.t.toFixed(1) + ' s</b></div><div><small>1/t</small><b>' + (1000 / result.t).toFixed(2) + "×10⁻³ s⁻¹</b></div></div>" +
          (early ? '<p class="px-tip">ද්‍රව මට්ටම තවම ලකුණට ළඟා වී නොතිබුණි. නිවැරදි පාඨාංකයක් සඳහා නැවත කරන්න.</p>' : late ? '<p class="px-tip">ද්‍රව මට්ටම ලකුණ පසු කළ පසු ඝටිකාව නවතා ඇත. නිවැරදි පාඨාංකයක් සඳහා නැවත කරන්න.</p>' : '<p class="px-tip px-good">හොඳයි! ලකුණේ දී නිවැරදිව නවතා ඇත.</p>') +
          '<div class="px-row"><button type="button" class="px-btn" id="pxRedo">නැවත කරන්න</button><button type="button" class="px-btn pri wide" id="pxAdd">වගුවට එක් කර ඊළඟ සාන්ද්‍රණය</button></div>');
      }
      ctx.pane.innerHTML = h + table();
      justAdded = false;
      wire();
      drawPlot();
    }
    function wire() {
      const pane = ctx.pane, on = (id, f) => { const b = pane.querySelector(id); if (b) b.onclick = f; };
      pane.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { conc = +b.dataset.c; render(); });
      pane.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => { speed = +b.dataset.sp; if (run) run.slowed = false; render(); });
      pane.querySelectorAll("[data-g]").forEach(b => b.onclick = () => { gmode = b.dataset.g; render(); });
      on("#pxClear", async () => { if (await LumenPick.ask("සියලු පාඨාංක මකන්නද?")) { ctx.results.clear(); render(); } });
      on("#pxPourA", async () => { tubeVol = 0; const v = vols(conc); await pour(cylA, v.a, 0xbfe3ff); poured.a = true; if (v.w <= 0) step = 2; render(); });
      on("#pxPourW", async () => { const v = vols(conc); await pour(cylW, v.w, 0xdff1ff); poured.w = true; step = 2; render(); });
      on("#pxClose", closeTube);
      on("#pxFlip", invertAndStart);
      on("#pxStop", stopWatch);
      on("#pxRedo", () => { resetTube(); step = 1; fly("prep"); render(); ctx.scrollPane(); });
      on("#pxAdd", () => {
        lastTs = Date.now();
        ctx.results.add({ c: result.c, t: result.t, ts: lastTs });
        justAdded = true;
        resetTube(); conc = nextConc(); step = 1;
        fly("prep"); render();
        if (doneSet().size >= CONCS.length) ctx.hint("සියලු සාන්ද්‍රණ සම්පූර්ණයි! ප්‍රස්තාරය බලන්න.", 3500);
      });
    }

    resetTube();
    render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() { run = null; } };
  }

  /* ============================================================
     Guide (NIE A/L Chemistry Practical Handbook, Unit 11, Experiment 30), in Sinhala
     ============================================================ */
  function guide() {
    const rows = CONCS.map(c => "<tr><td>" + c.toFixed(1) + "</td><td>" + (V_TUBE * c).toFixed(1) + "</td><td>" + (V_TUBE * (1 - c)).toFixed(1) + "</td><td></td><td></td></tr>").join("");
    return '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) රසායන විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — 11 ඒකකය: රසායනික චාලක විද්‍යාව, පරීක්ෂණ අංක 30</div>' +
      "<h3>මැග්නීසියම් සහ අම්ල අතර ප්‍රතික්‍රියාවේ අම්ල සාන්ද්‍රණය ප්‍රතික්‍රියාවේ ශීඝ්‍රතාව කෙරෙහි බලපෑම පරීක්ෂණාත්මකව නිර්ණය කිරීම</h3>" +
      "<h4>අරමුණු</h4><ol>" +
      "<li>ප්‍රතික්‍රියාවක ශීඝ්‍රතාව කෙරෙහි ප්‍රතික්‍රියකවල සාන්ද්‍රණයේ බලපෑම විමර්ශනය කිරීම.</li>" +
      "<li>පිට වන H₂ වායු පරිමාව මැනීම මඟින් Mg සහ HCl අම්ලය අතර ප්‍රතික්‍රියාවේ පෙළ නිර්ණය කිරීම.</li></ol>" +
      "<h4>පූර්ව ප්‍රායෝගික ප්‍රශ්න</h4><ol>" +
      "<li>ප්‍රතික්‍රියාවකට සහභාගී වන ප්‍රතික්‍රියකයක සාන්ද්‍රණය කාලයත් සමඟ අඩු වන ආකාරය පෙන්වන සාමාන්‍ය ප්‍රස්තාරය අඳින්න. එහි ආරම්භක ශීඝ්‍රතාව, ක්ෂණික ශීඝ්‍රතාව සහ සාමාන්‍ය ශීඝ්‍රතාව දක්වන්න.</li>" +
      "<li>A → B සරල ප්‍රතික්‍රියාවක් (i) ශූන්‍ය පෙළ (ii) පළමු පෙළ (iii) දෙවන පෙළ වන විට, සාන්ද්‍රණය එදිරියෙන් කාලය ප්‍රස්තාරවල සාමාන්‍ය හැඩය අඳින්න.</li>" +
      "<li>බීකරයක තැබූ CaCO₃ 100.0 g ක සාම්පලයකට 1.0 mol dm⁻³ HCl අම්ලය 100 cm³ ක් එක් කරන ලදී. තත්පර 30 කට පසු ඉතිරි වූ CaCO₃ ස්කන්ධය 70.0 g විය.<br>(i) ප්‍රතික්‍රියාවේ සාමාන්‍ය ශීඝ්‍රතාව ගණනය කරන්න.<br>(ii) පළමු තත්පර 10 තුළ ප්‍රතික්‍රියාව 0.20 mol s⁻¹ සාමාන්‍ය ශීඝ්‍රතාවකින් CaCO₃ පරිභෝජනය කරයි නම්, ප්‍රතික්‍රියා නොකර ඉතිරි වන CaCO₃ ස්කන්ධය කොපමණ ද?</li></ol>" +
      "<h4>හැඳින්වීම</h4>" +
      "<p>රසායනික ප්‍රතික්‍රියාවල ශීඝ්‍රතා අධ්‍යයනය කිරීම සහ ඒවා පාලනය කිරීමේ හැකියාව ලබා ගැනීම රසායනික චාලක විද්‍යාව හැදෑරීමේ අරමුණු වේ. සාන්ද්‍රණය, උෂ්ණත්වය, උත්ප්‍රේරක සහ ප්‍රතික්‍රියකවල භෞතික ස්වභාවය වැනි සාධක ප්‍රතික්‍රියාවක ශීඝ්‍රතාවට මෙන් ම එය සිදු වන යාන්ත්‍රණයට ද බලපායි. ප්‍රතික්‍රියාවක ශීඝ්‍රතාව වැඩි නම්, දෙන ලද කාල පරාසයක් තුළ අණුවලින් විශාල කොටසක් ප්‍රතික්‍රියා කර ඵල සාදයි; ශීඝ්‍රතාව අඩු නම් ප්‍රතික්‍රියා කරන්නේ කුඩා කොටසක් පමණි.</p>" +
      "<p>A + B → C + D වැනි ප්‍රතික්‍රියාවක් සඳහා ශීඝ්‍රතාව, ප්‍රතික්‍රියකවල සාන්ද්‍රණ සමඟ මෙසේ සම්බන්ධ වේ.</p>" +
      '<div class="eq">ශීඝ්‍රතාව ∝ [A]<sup>n</sup>[B]<sup>m</sup> &nbsp; හෝ &nbsp; ශීඝ්‍රතාව = k[A]<sup>n</sup>[B]<sup>m</sup></div>' +
      "<p>මෙය ප්‍රතික්‍රියාවේ ශීඝ්‍රතා නියමය (ශීඝ්‍රතා ප්‍රකාශනය) ලෙස හැඳින්වේ. n හා m පිළිවෙළින් A හා B සම්බන්ධයෙන් ප්‍රතික්‍රියාවේ පෙළ වේ.</p>" +
      "<p>මෙම පරීක්ෂණයේ දී HCl සාන්ද්‍රණය සමඟ ප්‍රතික්‍රියා ශීඝ්‍රතාව වෙනස් වන ආකාරය මැනීමට පරීක්ෂණයක් සැලසුම් කරන අයුරු සහ HCl සම්බන්ධයෙන් ප්‍රතික්‍රියාවේ පෙළ නිමානය කරන අයුරු අවබෝධ කර ගනිමු.</p>" +
      '<div class="eq">Mg(s) + 2HCl(aq) → MgCl₂(aq) + H₂(g)<br>ශීඝ්‍රතාව = k[Mg(s)]<sup>n</sup>[HCl(aq)]<sup>m</sup></div>' +
      "<p>Mg(s) ඝන ද්‍රව්‍යයක් බැවින් [Mg(s)] නියතයකි. එබැවින්,</p>" +
      '<div class="eq">ශීඝ්‍රතාව ∝ [HCl(aq)]<sup>m</sup></div>' +
      "<p>H₂ වායුව පිට වන බැවින්, HCl ද්‍රාවණයේ සාන්ද්‍රණය වෙනස් කරමින් නියත H₂ පරිමාවක් නිපදවීමට ගත වන කාලය (t) මැනීමෙන් ප්‍රතික්‍රියාවේ චාලක විද්‍යාව අධ්‍යයනය කළ හැකි ය. H₂ පරිමාව නියත බැවින්,</p>" +
      '<div class="eq">ශීඝ්‍රතාව ∝ H₂ පරිමාව / t ∝ 1/t &nbsp;&nbsp; ⇒ &nbsp;&nbsp; 1/t ∝ [HCl(aq)]<sup>m</sup></div>' +
      "<h4>අවශ්‍ය උපකරණ හා රසායන ද්‍රව්‍ය</h4>" +
      "<table><tr><th>උපකරණ</th><th>රසායන ද්‍රව්‍ය</th></tr>" +
      "<tr><td>තාපන නළ (boiling tubes)<br>තාපන නළවලට ගැළපෙන රබර් ඇබ<br>වීදුරු නළ<br>විරාම ඝටිකාවක්<br>බීකර<br>මිනුම් සරා</td><td>1.0 mol dm⁻³ HCl අම්ලය 500 cm³<br>3 cm දිගැති පිරිසිදු කළ Mg පටි<br>ආසුත ජලය</td></tr></table>" +
      "<h4>ක්‍රමය</h4><ol>" +
      "<li>තාපන නළයේ පතුලේ සිට ආසන්න වශයෙන් 3 cm ක් ඉහළින් පෑනකින් ලකුණක් යොදන්න.</li>" +
      "<li>ඇබයකට වීදුරු නළයක් සවි කර, එම වීදුරු නළයේ කෙළවරට Mg පටියක් සවි කරන්න. (සෑම පරීක්ෂණයකදීම ප්‍රතික්‍රියාවට නිරාවරණය වන Mg පටියේ දිග සමාන විය යුතු ය.)</li>" +
      "<li>තාපන නළය 1.0 mol dm⁻³ HCl අම්ලයෙන් සම්පූර්ණයෙන් පුරවා, වීදුරු නළය හා Mg පටිය සවි කළ රබර් ඇබයෙන් වසන්න.</li>" +
      "<li>තාපන නළය උඩුයටිකුරු කර වහාම විරාම ඝටිකාව ක්‍රියාත්මක කරන්න.</li>" +
      "<li>නළය තුළ ද්‍රව මට්ටම ලකුණට ළඟා වීමට ගත වන කාලය සටහන් කරන්න.</li>" +
      "<li>HCl අම්ලයේ වෙනත් සාන්ද්‍රණ (උදා: 0.80, 0.60, 0.40 හා 0.20 mol dm⁻³) සමඟ නව Mg පටි යොදා 3 සිට 5 දක්වා පියවර නැවත කරන්න.</li></ol>" +
      "<p><b>සටහන:</b> තාපන නළයේ මුළු පරිමාව සලකා, 1.00 mol dm⁻³ HCl සහ ආසුත ජලය සුදුසු පරිමාවලින් ගැනීමෙන් HCl ද්‍රාවණවල සාන්ද්‍රණ සකසා ගත හැකි ය. උදාහරණයක් ලෙස නළයේ පරිමාව " + V_TUBE.toFixed(0) + " cm³ නම්, 0.80 mol dm⁻³ ද්‍රාවණයක් සඳහා HCl " + (V_TUBE * .8).toFixed(1) + " cm³ ක් හා ජලය " + (V_TUBE * .2).toFixed(1) + " cm³ ක් ගන්න.</p>" +
      "<h4>පාඨාංක</h4>" +
      "<p>විවිධ HCl සාන්ද්‍රණ සඳහා නියත H₂ පරිමාවක් එක් රැස් වීමට ගත වූ කාලය වගුගත කර, එක් එක් සාන්ද්‍රණයේ දී ශීඝ්‍රතාව ගණනය කරන්න.</p>" +
      "<table><tr><th>[HCl] / mol dm⁻³</th><th>HCl / cm³</th><th>ජලය / cm³</th><th>කාලය / s</th><th>ශීඝ්‍රතාව (1/t) / s⁻¹</th></tr>" + rows + "</table>" +
      "<h4>ගණනය හා ප්‍රස්තාරය</h4>" +
      "<p>ඉහත දත්ත භාවිතයෙන් [HCl(aq)] සම්බන්ධයෙන් ප්‍රතික්‍රියාවේ පෙළ නිර්ණය කරන්න. ඉහත දත්ත සඳහා සුදුසු ප්‍රස්තාරයක් ඇඳ ඒ පිළිබඳ අදහස් දක්වන්න.</p>" +
      '<div class="eq">1/t = k′[HCl]<sup>m</sup> &nbsp; ⇒ &nbsp; lg(1/t) = m lg[HCl] + lg k′</div>' +
      "<ul><li>1/t එදිරියෙන් [HCl] ප්‍රස්තාරය මූල ලක්ෂ්‍යය හරහා යන සරල රේඛාවක් නම්, ශීඝ්‍රතාව ∝ [HCl] වන අතර m = 1 වේ.</li>" +
      "<li>lg(1/t) එදිරියෙන් lg[HCl] ප්‍රස්තාරයේ අනුක්‍රමණය HCl සම්බන්ධයෙන් පෙළ (m) ලබා දෙයි.</li>" +
      "<li>සාන්ද්‍රණ දෙකක් සඳහා: m = lg(t₁/t₂) / lg(c₂/c₁) ලෙස ද පෙළ ගණනය කළ හැකි ය.</li></ul>" +
      "<h4>සැලකිය යුතු කරුණු</h4><ul>" +
      "<li>ආරක්ෂිත ඇස් කණ්ණාඩි පළඳින්න. අම්ලය සමේ හෝ ඇසේ ගැටුණහොත් වහාම ජලයෙන් හොඳින් සෝදන්න.</li>" +
      "<li>Mg පටියේ මතුපිට ඇති ඔක්සයිඩ් ස්තරය ඉවත් කිරීමට එය වැලි කඩදාසියෙන් පිරිසිදු කරන්න. සෑම වතාවකම එකම දිගැති (3 cm) නව පටියක් භාවිත කරන්න.</li>" +
      "<li>නළය තුළ වායු බුබුළු ඉතිරි නොවන සේ එය සම්පූර්ණයෙන් පුරවන්න.</li>" +
      "<li>සියලු පරීක්ෂණ එකම උෂ්ණත්වයේ දී සිදු කරන්න; උෂ්ණත්වය ද ප්‍රතික්‍රියා ශීඝ්‍රතාවට බලපායි.</li>" +
      "<li>ද්‍රව මට්ටම ලකුණට ළඟා වන මොහොත ඇසේ මට්ටමින් නිරීක්ෂණය කරන්න.</li>" +
      "<li>H₂ ජ්වලනශීලී වායුවක් බැවින් ගිනිදැල්වලින් ඈත්ව පරීක්ෂණය කරන්න.</li></ul>";
  }
})();
