/* Lumen Practicals · Chemistry · Experiments 1 and 2 (NIE A/L Chemistry Practical Handbook, Units 01–02)
    1: Properties of cathode rays (Crookes tubes with a Maltese cross, a paddle wheel and a fluorescent strip;
       induction coil, electric field of a charged copper sheet, a bar magnet).
    2: Shapes of molecules and ions with ball-and-stick models (VSEPR).
   Uses PX.chemBench (px-chem2.js) and PX.labKit (px-chem6.js). */
(function () {
  "use strict";
  const PX = window.PX;
  const on = (pane, id, fn) => { const b = pane.querySelector(id); if (b) b.onclick = fn; };
  const camSet = (st, V) => { const o = st.orbit; o.minDist = 8; o.maxDist = 160; o.panLimit = 36; Object.assign(o, V); o.target.copy(V.target); o.apply(); st.panCenter = V.target.clone(); };
  const SRC = '<div class="g-src">ආශ්‍රය: අ.පො.ස. (උසස් පෙළ) රසායන විද්‍යාව ප්‍රායෝගික අත්පොත, විද්‍යා දෙපාර්තමේන්තුව, ජාතික අධ්‍යාපන ආයතනය — පරීක්ෂණ අංක ';
  const chipsQ = (opts, name) => '<div class="px-chips" style="flex-direction:column;align-items:stretch">' + opts.map((o, i) => '<button type="button" class="px-chip" style="text-align:left" data-' + name + '="' + i + '">' + o + "</button>").join("") + "</div>";

  /* ============================================================
     1 Cathode rays
     ============================================================ */
  PX.register({ id: "cathode1", guide: guide1, build: build1 });
  const EXP = [
    { n: "I", name: "පරීක්ෂණය I: ලෝහ කුරුසය සහිත නළය", tube: "cross",
      desc: "1.2 (a) රූපයේ පරිදි පරිපථය සකසා ඇත (6 V ප්‍රභවය → ස්විචය → ප්‍රේරණ දඟරය → කැතෝඩ කිරණ නළය). ස්විචය වසා, A හා B අතර විද්‍යුත් පුපුරක් ඇති වන සේ දෝලක ඉස්කුරුප්පුව වමට හෝ දකුණට කරකවන්න. නළය තුළ කොළ පැහැති දීප්තියක් ඇති වේ (නොපෙනේ නම් ප්‍රභවයේ + හා − අග්‍ර මාරු කරන්න). ස්විචය විවෘත කර නළය තුළ ඇති ලෝහ කුරුසය සිරස් කර නැවත ධාරාව යවන්න.",
      q: ["කැතෝඩ කිරණ සරල රේඛීයව ගමන් කරයි", "කැතෝඩ කිරණ ධන ආරෝපිත ය", "කැතෝඩ කිරණ ඇනෝඩයේ සිට කැතෝඩය දෙසට ගමන් කරයි", "කැතෝඩ කිරණ ලෝහ හරහා ගමන් කරයි"], a: 0,
      obs: "ස්විචය වසා ඉස්කුරුප්පුව සැකසූ විට නළයේ කෙළවර කොළ පැහැයෙන් දිලිසේ. කුරුසය සිරස් කළ විට කොළ දීප්තිය මත කුරුසයේ තියුණු සෙවණැල්ලක් ඇති වේ." },
    { n: "II", name: "පරීක්ෂණය II: රෝදය සහිත නළය", tube: "wheel",
      desc: "රෝද (ඉපිලි) සහිත කැතෝඩ කිරණ නළය ඉහත පරිපථයටම සම්බන්ධ කරන්න. නළය හැකි තරම් තිරස්ව තබන්න. ස්විචය වසා නිරීක්ෂණ සටහන් කරන්න. ඉන් පසු ධාරාව ප්‍රතිවිරුද්ධ දිශාවට ගලන සේ කෝෂයේ + හා − අග්‍ර මාරු කර නළයේ වෙනස නිරීක්ෂණය කරන්න.",
      q: ["කැතෝඩ කිරණ සරල රේඛීයව ගමන් කරයි", "කැතෝඩ කිරණ ස්කන්ධයක් (ගම්‍යතාවක්) ඇති අංශු වන අතර ඒවා කැතෝඩයේ සිට ඇනෝඩය දෙසට ගමන් කරයි", "කැතෝඩ කිරණ චුම්බක ක්ෂේත්‍රයකින් අපගමනය නොවේ", "කැතෝඩ කිරණ තාපය නිසා ඇති වේ"], a: 1,
      obs: "රෝදය කැතෝඩයේ සිට ඇනෝඩය දෙසට පෙරළී යයි. අග්‍ර මාරු කළ විට රෝදය ප්‍රතිවිරුද්ධ දිශාවට පෙරළේ." },
    { n: "III", name: "පරීක්ෂණය III: විද්‍යුත් ක්ෂේත්‍රය", tube: "strip",
      desc: "1.2 (b) රූපයේ පරිදි ප්‍රතිදීප්ත තීරුවක් සහිත නළය සකසන්න. Cu තහඩුව සෘණ ලෙස ආරෝපණය වන සේ පරිපථය සකසා, එම සෘණ ආරෝපිත Cu තහඩුව කැතෝඩ කිරණ කදම්බය අසල තබා කිරණවල හැසිරීම නිරීක්ෂණය කරන්න. Cu තහඩුව නළයට පහළින් තැබූ විට ද නිරීක්ෂණ සටහන් කරන්න.",
      q: ["කැතෝඩ කිරණ ධන ආරෝපිත ය", "කැතෝඩ කිරණ ආරෝපණයක් නැත", "කැතෝඩ කිරණ සෘණ ආරෝපිත ය (සෘණ තහඩුවෙන් විකර්ෂණය වේ)", "කැතෝඩ කිරණ ආලෝකය වේ"], a: 2,
      obs: "සෘණ Cu තහඩුව ඉහළින් තැබූ විට කදම්බය පහළට නැමේ; පහළින් තැබූ විට ඉහළට නැමේ (තහඩුවෙන් ඈත් වේ)." },
    { n: "IV", name: "පරීක්ෂණය IV: චුම්බක ක්ෂේත්‍රය", tube: "strip",
      desc: "පරීක්ෂණය III හි නළයම 1.2 (b) සැකසුමේ භාවිත කරන්න. ධාරාව යවා නිරීක්ෂණ සටහන් කරන්න. ඊළඟට චුම්බකයක දක්ෂිණ ධ්‍රැවය කැතෝඩ කිරණ අසල (නළය ඉදිරියෙන්) අල්ලා නිරීක්ෂණ සටහන් කරන්න. ඉන් පසු උත්තර ධ්‍රැවය අල්ලා නිරීක්ෂණ සටහන් කරන්න.",
      q: ["කැතෝඩ කිරණ චුම්බක ක්ෂේත්‍රයකින් අපගමනය නොවේ", "කැතෝඩ කිරණ ආරෝපිත අංශු නිසා චුම්බක ක්ෂේත්‍රයකින් අපගමනය වේ; ධ්‍රැවය මාරු කළ විට අපගමන දිශාව ප්‍රතිවිරුද්ධ වේ", "කැතෝඩ කිරණ චුම්බකයට ආකර්ෂණය වේ පමණි", "කැතෝඩ කිරණ ධන ආරෝපිත ය"], a: 1,
      obs: "චුම්බකයේ දක්ෂිණ ධ්‍රැවය ඉදිරියෙන් අල්ලා විට කදම්බය ඉහළට නැමේ; උත්තර ධ්‍රැවය අල්ලා විට පහළට නැමේ." }
  ];
  function build1(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, kit = B.kit, ui = PX.ui;
    const metal = new T.MeshStandardMaterial({ color: 0xb0b8c0, metalness: .85, roughness: .3 }), dark = new T.MeshStandardMaterial({ color: 0x2b3038, roughness: .5 });
    const Y = 14, LEN = 28, R0 = 2.3;
    // stands and the glass tube
    [-9, 9].forEach(x => { const s = new T.Mesh(new T.CylinderGeometry(.35, .35, Y - 1, 10), metal); s.position.set(x, (Y - 1) / 2, 0); B.scene.add(s); const c = new T.Mesh(new T.TorusGeometry(R0 + .15, .2, 8, 24), metal); c.rotation.y = Math.PI / 2; c.position.set(x, Y, 0); B.scene.add(c); const f = new T.Mesh(new T.CylinderGeometry(2, 2, .5, 18), dark); f.position.set(x, .25, 0); B.scene.add(f); });
    const glass = new T.Mesh(new T.CylinderGeometry(R0, R0, LEN, 32, 1, true), B.glassMat(.32)); glass.rotation.z = Math.PI / 2; glass.position.y = Y; glass.renderOrder = 7; B.scene.add(glass);
    const capL = new T.Mesh(new T.SphereGeometry(R0, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), B.glassMat(.18)); capL.rotation.z = Math.PI / 2; capL.position.set(-LEN / 2, Y, 0); capL.scale.y = .4; B.scene.add(capL);
    const cath = new T.Mesh(new T.CylinderGeometry(1.4, 1.4, .25, 24), metal); cath.rotation.z = Math.PI / 2; cath.position.set(-LEN / 2 + 1, Y, 0); B.scene.add(cath);
    const anode = new T.Mesh(new T.CylinderGeometry(.9, .9, .25, 24), metal); anode.rotation.z = Math.PI / 2; anode.position.set(LEN / 2 - 3, Y, 0); B.scene.add(anode);
    // the fluorescent end window
    const endC = document.createElement("canvas"); endC.width = endC.height = 256; const endTex = new T.CanvasTexture(endC); endTex.colorSpace = T.SRGBColorSpace;
    const endM = new T.MeshBasicMaterial({ map: endTex, transparent: true, depthWrite: false });
    const endW = new T.Mesh(new T.CircleGeometry(R0 - .05, 40), endM); endW.rotation.y = -Math.PI / 2; endW.position.set(LEN / 2, Y, 0); B.scene.add(endW);
    const capR = new T.Mesh(new T.CircleGeometry(R0, 40), B.glassMat(.15)); capR.rotation.y = -Math.PI / 2; capR.position.set(LEN / 2 + .02, Y, 0); B.scene.add(capR);
    const haze = new T.Mesh(new T.CylinderGeometry(R0 - .1, R0 - .1, LEN - 1, 24, 1, true), new T.MeshBasicMaterial({ color: 0x55ff88, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); haze.rotation.z = Math.PI / 2; haze.position.y = Y; haze.renderOrder = 6; B.scene.add(haze);
    const glowL = new T.PointLight(0x66ff88, 0, 30); glowL.position.set(LEN / 2 - 1, Y, 0); B.scene.add(glowL);
    // Maltese cross on a hinge
    const cross = new T.Group(); cross.position.set(3, Y - 1.8, 0); B.scene.add(cross);
    const crossM = new T.MeshStandardMaterial({ color: 0xcfd4da, metalness: .8, roughness: .3, side: T.DoubleSide });
    [0, 1].forEach(k => { const a = new T.Mesh(new T.BoxGeometry(.1, 2.6, .7), crossM); a.rotation.x = k ? Math.PI / 2 : 0; a.position.y = 1.8; cross.add(a); });
    // paddle wheel on two glass rails
    const rails = new T.Group(); B.scene.add(rails);
    [-.9, .9].forEach(z => { const r = new T.Mesh(new T.CylinderGeometry(.08, .08, LEN - 6, 8), B.glassMat(.5)); r.rotation.z = Math.PI / 2; r.position.set(0, Y - 1.2, z); rails.add(r); });
    const wheel = new T.Group(); rails.add(wheel);
    const axle = new T.Mesh(new T.CylinderGeometry(.1, .1, 2.2, 8), metal); axle.rotation.x = Math.PI / 2; wheel.add(axle);
    for (let i = 0; i < 8; i++) { const p = new T.Mesh(new T.BoxGeometry(.06, 1.6, 1.4), new T.MeshStandardMaterial({ color: 0xe7dcc0, transparent: true, opacity: .85, side: T.DoubleSide })); p.rotation.z = i * Math.PI / 4; p.position.set(Math.sin(i * Math.PI / 4) * -.8, Math.cos(i * Math.PI / 4) * .8, 0); wheel.add(p); }
    // fluorescent strip with a slit
    const stripC = document.createElement("canvas"); stripC.width = 1024; stripC.height = 192; const stripTex = new T.CanvasTexture(stripC); stripTex.colorSpace = T.SRGBColorSpace;
    const strip = new T.Mesh(new T.PlaneGeometry(LEN - 6, 3.6), new T.MeshBasicMaterial({ map: stripTex, transparent: true, side: T.DoubleSide, depthWrite: false })); strip.position.set(1, Y, -.1); strip.renderOrder = 5; B.scene.add(strip);
    const slit = new T.Mesh(new T.BoxGeometry(.15, 3.8, 1.2), metal); slit.position.set(-LEN / 2 + 3, Y, 0); B.scene.add(slit);
    // copper sheet and magnet
    const cu = new T.Mesh(new T.BoxGeometry(14, .2, 5), new T.MeshStandardMaterial({ color: 0xc87533, metalness: .7, roughness: .35 })); cu.visible = false; B.scene.add(cu);
    const mag = new T.Group(); mag.visible = false; B.scene.add(mag);
    const mN = new T.Mesh(new T.BoxGeometry(1.6, 1.6, 3), new T.MeshStandardMaterial({ color: 0xd62828, roughness: .4 })); mN.position.z = -1.5; mag.add(mN);
    const mS = new T.Mesh(new T.BoxGeometry(1.6, 1.6, 3), new T.MeshStandardMaterial({ color: 0x1c5fd6, roughness: .4 })); mS.position.z = 1.5; mag.add(mS);
    const magL = st.label("", new T.Vector3(2, Y + 4, 8), "tag"); magL.visible(false);
    // the circuit: battery, switch, induction coil with spark gap
    const bat = new T.Mesh(new T.BoxGeometry(6, 4, 4), new T.MeshStandardMaterial({ color: 0x3a3f47, roughness: .6 })); bat.position.set(-22, 2, 10); B.scene.add(bat);
    st.label("6 V ප්‍රභවය", new T.Vector3(-22, 6, 10), "tag");
    const swB = new T.Mesh(new T.BoxGeometry(3, .6, 2), dark); swB.position.set(-12, .3, 12); B.scene.add(swB);
    const lever = new T.Mesh(new T.BoxGeometry(2.6, .2, .3), metal); lever.position.set(-12, 1, 12); B.scene.add(lever);
    st.label("ස්විචය", new T.Vector3(-12, 3, 12), "tag");
    const coil = new T.Mesh(new T.CylinderGeometry(2.2, 2.2, 9, 24), new T.MeshStandardMaterial({ color: 0x8a4b12, roughness: .5 })); coil.rotation.z = Math.PI / 2; coil.position.set(0, 2.6, 12); B.scene.add(coil);
    st.label("ප්‍රේරණ දඟරය", new T.Vector3(0, 6.5, 12), "tag");
    const ga = new T.Mesh(new T.SphereGeometry(.4, 12, 10), metal), gb = ga.clone(); ga.position.set(5.6, 4, 12); gb.position.set(7, 4, 12); B.scene.add(ga, gb);
    st.label("A  B", new T.Vector3(6.3, 5.4, 12), "tag");
    const spark = new T.Mesh(new T.CylinderGeometry(.06, .06, 1, 6), new T.MeshBasicMaterial({ color: 0xbfe0ff })); spark.rotation.z = Math.PI / 2; spark.position.set(6.3, 4, 12); spark.visible = false; B.scene.add(spark);
    const wireM = new T.LineBasicMaterial({ color: 0x222222 });
    const cable = pts => { const g = new T.BufferGeometry().setFromPoints(pts.map(p => new T.Vector3(...p))); B.scene.add(new T.Line(g, wireM)); };
    cable([[-19, 3, 10], [-13.5, .6, 12]]); cable([[-10.5, .6, 12], [-4.5, 2.6, 12]]); cable([[-25, 3, 10], [-25, .2, 16], [4.5, .2, 16], [4.5, 2.6, 12]]);
    cable([[5.6, 4, 12], [-LEN / 2 - .5, Y, 0]]); cable([[7, 4, 12], [LEN / 2 - 3, Y + 2.5, 0], [LEN / 2 - 3, Y, 0]]);
    const tl = st.label("කැතෝඩය (−)", new T.Vector3(-LEN / 2 + 1, Y + 4, 0), "tag"), al = st.label("ඇනෝඩය (+)", new T.Vector3(LEN / 2 - 3, Y + 4, 0), "tag");
    camSet(st, { theta: .15, phi: 1.2, dist: st.camera.aspect < .9 ? 125 : 70, target: new T.Vector3(-4, 9, 4) });
    const VIEWS = { all: { theta: .15, phi: 1.2, dist: st.camera.aspect < .9 ? 125 : 70, target: new T.Vector3(-4, 9, 4) }, tube: { theta: .02, phi: 1.35, dist: st.camera.aspect < .9 ? 72 : 42, target: new T.Vector3(0, Y, 0) }, end: { theta: 1.25, phi: 1.45, dist: 18, target: new T.Vector3(LEN / 2, Y, 0) } };
    ctx.views([["all", "සියල්ල"], ["tube", "නළය"], ["end", "ප්‍රතිදීප්ත කෙළවර"]], "all", k => st.fly(VIEWS[k]));
    // state
    const rec = PX.store.get("px-cathode1", {}); const save = () => PX.store.set("px-cathode1", rec);
    const S = { e: 0, sw: false, screw: false, pol: Math.random() < .5, crossUp: false, wx: -8, dir: 0, seen: {}, cu: 0, mag: 0, wrong: 0 };
    const glowing = () => S.sw && S.screw && (S.e === 1 || S.pol);
    const dirNow = () => S.pol ? 1 : -1;                              // + : rays go left → right
    function drawEnd() {
      const g = endC.getContext("2d"), W = 256; g.clearRect(0, 0, W, W);
      if (glowing() && EXP[S.e].tube === "cross") {
        const rg = g.createRadialGradient(W / 2, W / 2, 10, W / 2, W / 2, W / 2); rg.addColorStop(0, "rgba(120,255,140,.95)"); rg.addColorStop(1, "rgba(40,200,80,.55)"); g.fillStyle = rg; g.fillRect(0, 0, W, W);
        if (S.crossUp) { g.fillStyle = "rgba(10,40,15,.85)"; g.save(); g.translate(W / 2, W / 2); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(-34, 96); g.lineTo(34, 96); g.closePath(); g.fill(); } g.restore(); }
      } else if (glowing()) { g.fillStyle = "rgba(80,230,110,.35)"; g.beginPath(); g.arc(W / 2, W / 2, W / 2, 0, Math.PI * 2); g.fill(); }
      endTex.needsUpdate = true; glowL.intensity = glowing() ? 60 : 0; haze.material.opacity = glowing() ? .1 : 0;
    }
    const defl = () => S.e === 2 ? (S.cu === 1 ? -1 : S.cu === 2 ? 1 : 0) : S.e === 3 ? (S.mag === 1 ? 1 : S.mag === 2 ? -1 : 0) : 0;   // +1 bends up
    function drawStrip() {
      const g = stripC.getContext("2d"), W = 1024, H = 192; g.clearRect(0, 0, W, H);
      g.fillStyle = "rgba(235,245,240,.35)"; g.fillRect(0, 0, W, H);
      if (glowing() && EXP[S.e].tube === "strip") {
        const k = defl() * .9; g.strokeStyle = "rgba(60,255,110,.95)"; g.lineWidth = 9; g.shadowColor = "#5f5"; g.shadowBlur = 18; g.beginPath();
        for (let i = 0; i <= 60; i++) { const u = i / 60, x = 40 + u * (W - 60), y = H / 2 - k * u * u * H * .45; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
      }
      stripTex.needsUpdate = true;
    }
    function vis() {
      const tb = EXP[S.e].tube;
      cross.visible = tb === "cross"; rails.visible = tb === "wheel"; strip.visible = slit.visible = tb === "strip";
      cross.rotation.z = S.crossUp ? 0 : -Math.PI / 2;
      wheel.position.set(S.wx, Y - .2, 0);
      cu.visible = S.e === 2 && S.cu > 0; cu.position.set(1, S.cu === 2 ? Y - R0 - 1.4 : Y + R0 + 1.4, 0);
      mag.visible = S.e === 3 && S.mag > 0; mag.position.set(2, Y, 5.8); mag.rotation.y = S.mag === 2 ? Math.PI : 0;
      magL.text(S.mag === 1 ? "දක්ෂිණ ධ්‍රැවය (S) නළය දෙසට" : "උත්තර ධ්‍රැවය (N) නළය දෙසට").visible(mag.visible);
      lever.rotation.z = S.sw ? 0 : .5; lever.position.y = S.sw ? .8 : 1.2;
      const c = S.pol ? 1 : -1; tl.text(c > 0 ? "කැතෝඩය (−)" : "ඇනෝඩය (+)"); al.text(c > 0 ? "ඇනෝඩය (+)" : "කැතෝඩය (−)");
      drawEnd(); drawStrip(); st.invalidate();
    }
    st.tick(dt => {
      let busy = false;
      if (S.sw && S.screw) { spark.visible = Math.random() < .6; spark.scale.x = .8 + Math.random() * .4; busy = true; } else spark.visible = false;
      if (EXP[S.e].tube === "wheel" && glowing()) {
        const d = dirNow(), nx = Math.max(-9, Math.min(9, S.wx + d * dt / 1000 * 1.6));
        if (nx !== S.wx) { wheel.rotation.z -= (nx - S.wx) / .8; S.wx = nx; const k = d > 0 ? "f" : "b"; if (!S.seen[k]) { S.seen[k] = true; if (done()) setTimeout(render, 600); } }
        wheel.position.x = S.wx; busy = true;
      }
      if (busy) st.invalidate();
      return true;
    });
    function results() {
      const rows = EXP.map((x, i) => rec[i] ? "<tr><td>" + x.n + "</td><td>" + x.obs + "</td><td>" + x.q[x.a] + "</td></tr>" : "").join("");
      return '<div class="px-tbl"><h4>ප්‍රතිඵල හා සාකච්ඡාව' + (rows ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" + (rows ? '<div class="px-tw"><table><thead><tr><th>පරීක්ෂණය</th><th>නිරීක්ෂණ</th><th>පෙන්නුම් කරන ගුණය</th></tr></thead><tbody>' + rows + "</tbody></table></div>" : '<div class="px-empty">පරීක්ෂණ හතර කර එක් එක් ගුණය හඳුනා ගන්න.</div>') + "</div>";
    }
    const done = () => S.e === 0 ? S.seen.glow && S.seen.cross : S.e === 1 ? S.seen.f && S.seen.b : S.e === 2 ? S.seen.cu1 && S.seen.cu2 : S.seen.m1 && S.seen.m2;
    function render() {
      const x = EXP[S.e], b = (id, t, pri, dis) => '<button type="button" class="px-btn ' + (pri ? "pri " : "") + 'wide" id="' + id + '"' + (dis ? " disabled" : "") + ">" + t + "</button>";
      let c = '<div class="px-chips">' + EXP.map((y, i) => '<button type="button" class="px-chip" data-e="' + i + '" aria-pressed="' + (i === S.e) + '">' + y.n + (rec[i] ? " ✓" : "") + "</button>").join("") + "</div>";
      c += '<div class="px-readout"><div><small>ස්විචය</small><b>' + (S.sw ? "වසා ඇත (ධාරාව ගලයි)" : "විවෘත") + "</b></div><div><small>A–B පුපුර</small><b>" + (S.sw && S.screw ? "ඇත" : "නැත") + "</b></div><div><small>නළයේ දීප්තිය</small><b>" + (glowing() ? "කොළ පැහැ" : "නැත") + "</b></div></div>";
      c += '<div class="px-row">' + b("pxSw", S.sw ? "ස්විචය විවෘත කරන්න" : "ස්විචය වසන්න", !S.sw) + b("pxScrew", "දෝලක ඉස්කුරුප්පුව කරකවන්න", false, !S.sw || S.screw) + "</div>";
      c += '<div class="px-row">' + b("pxPol", "ප්‍රභවයේ + හා − අග්‍ර මාරු කරන්න") + "</div>";
      if (S.e === 0) c += '<div class="px-row">' + b("pxCross", S.crossUp ? "කුරුසය පහත් කරන්න" : "කුරුසය සිරස් කරන්න (ස්විචය විවෘතව)") + "</div>";
      if (S.e === 2) c += '<div class="px-chips"><span style="align-self:center;font-weight:700">සෘණ Cu තහඩුව:</span>' + ["ඉවත් කරන්න", "නළයට ඉහළින්", "නළයට පහළින්"].map((t, i) => '<button type="button" class="px-chip" data-cu="' + i + '" aria-pressed="' + (S.cu === i) + '">' + t + "</button>").join("") + "</div>";
      if (S.e === 3) c += '<div class="px-chips"><span style="align-self:center;font-weight:700">චුම්බකය:</span>' + ["ඉවත් කරන්න", "S ධ්‍රැවය ඉදිරියෙන්", "N ධ්‍රැවය ඉදිරියෙන්"].map((t, i) => '<button type="button" class="px-chip" data-mg="' + i + '" aria-pressed="' + (S.mag === i) + '">' + t + "</button>").join("") + "</div>";
      if (done() && !rec[S.e]) c += "<h4 style=\"margin:10px 0 4px\">මෙම පරීක්ෂණයෙන් පෙන්නුම් කරන කැතෝඩ කිරණවල ගුණය කුමක් ද?</h4>" + chipsQ(x.q, "q");
      else if (rec[S.e]) c += '<p class="px-tip">✓ ' + x.q[x.a] + "</p>";
      ctx.pane.innerHTML = ui.step(S.e + 1, 4, x.name, x.desc, c) + '<p class="px-tip">පූර්වෝපාය: අධි වෝල්ටීයතා උපකරණ හා සම්බන්ධක කම්බි ශරීරයට නොගැටෙන සේ තබන්න. නිරීක්ෂණය නොකරන විට ස්විචය විවෘතව තබන්න.</p>' + results(); wire();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සටහන් මකන්නද?")) { for (const k in rec) delete rec[k]; save(); ctx.results.clear(); render(); } });
      pane.querySelectorAll("[data-e]").forEach(b => b.onclick = () => { S.e = +b.dataset.e; S.sw = false; S.screw = false; S.crossUp = false; S.cu = 0; S.mag = 0; S.seen = {}; S.wx = -8; S.wrong = 0; if (S.e >= 2) S.pol = true; vis(); st.fly(VIEWS.tube); render(); });
      on(pane, "#pxSw", () => { S.sw = !S.sw; if (!S.sw) S.screw = false; vis(); note(); render(); });
      on(pane, "#pxScrew", () => { S.screw = true; vis(); note(); render(); if (!glowing()) ctx.hint("පුපුර ඇත, නමුත් කොළ දීප්තියක් නැත. ප්‍රභවයේ + හා − අග්‍ර මාරු කර බලන්න.", 3200); });
      on(pane, "#pxPol", () => { S.pol = !S.pol; vis(); note(); render(); });
      on(pane, "#pxCross", () => { if (S.sw) { ctx.hint("කුරුසය චලනය කිරීමට පෙර ස්විචය විවෘත කර ධාරාව නවත්වන්න.", 2600); return; } S.crossUp = !S.crossUp; vis(); render(); });
      pane.querySelectorAll("[data-cu]").forEach(b => b.onclick = () => { S.cu = +b.dataset.cu; vis(); note(); render(); });
      pane.querySelectorAll("[data-mg]").forEach(b => b.onclick = () => { S.mag = +b.dataset.mg; vis(); note(); render(); });
      pane.querySelectorAll("[data-q]").forEach(b => b.onclick = () => {
        const x = EXP[S.e];
        if (+b.dataset.q !== x.a) { S.wrong++; b.disabled = true; ctx.hint(S.wrong >= 2 ? "නිවැරදි පිළිතුර: " + x.q[x.a] : "එය නොවේ. නිරීක්ෂණය ගැන නැවත සිතන්න.", 3000); if (S.wrong < 2) return; }
        rec[S.e] = 1; save(); ctx.results.add({ e: S.e, ts: Date.now() }); render();
      });
    }
    function note() {
      if (!glowing()) return;
      if (S.e === 0) { S.seen.glow = true; if (S.crossUp) S.seen.cross = true; st.fly(VIEWS.end); }
      if (S.e === 2 && S.cu) S.seen["cu" + S.cu] = true;
      if (S.e === 3 && S.mag) S.seen["m" + S.mag] = true;
    }
    vis(); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     2 Shapes of molecules and ions (VSEPR models)
     ============================================================ */
  PX.register({ id: "vsepr2", guide: guide2, build: build2 });
  const EG = ["රේඛීය", "තලීය ත්‍රිකෝණාකාර", "චතුස්තලීය", "ත්‍රිආනති ද්විපිරමිඩාකාර", "අෂ්ටතලීය"];
  const SH = ["රේඛීය", "කෝණික (V හැඩය)", "තලීය ත්‍රිකෝණාකාර", "චතුස්තලීය", "ත්‍රිආනති පිරමිඩාකාර", "ත්‍රිආනති ද්විපිරමිඩාකාර", "සී-සෝ (විකෘත චතුස්තලීය)", "T හැඩය", "අෂ්ටතලීය", "සමචතුරස්‍ර පිරමිඩාකාර", "සමචතුරස්‍ර තලීය"];
  // [name, central, ligands [[el, bond order]], total pairs, VSEPR pairs, lone pairs, electron geometry, shape]
  const MOL = [
    ["O₃", "O", [["O", 2], ["O", 1]], 4, 3, 1, 1, 1], ["BeCl₂", "Be", [["Cl", 1], ["Cl", 1]], 2, 2, 0, 0, 0], ["BF₃", "B", [["F", 1], ["F", 1], ["F", 1]], 3, 3, 0, 1, 2],
    ["CH₄", "C", [["H", 1], ["H", 1], ["H", 1], ["H", 1]], 4, 4, 0, 2, 3], ["NH₃", "N", [["H", 1], ["H", 1], ["H", 1]], 4, 4, 1, 2, 4], ["H₂O", "O", [["H", 1], ["H", 1]], 4, 4, 2, 2, 1],
    ["PCl₃", "P", [["Cl", 1], ["Cl", 1], ["Cl", 1]], 4, 4, 1, 2, 4], ["SF₆", "S", Array(6).fill(["F", 1]), 6, 6, 0, 4, 8], ["SF₄", "S", Array(4).fill(["F", 1]), 5, 5, 1, 3, 6],
    ["ClF₃", "Cl", Array(3).fill(["F", 1]), 5, 5, 2, 3, 7], ["XeF₂", "Xe", Array(2).fill(["F", 1]), 5, 5, 3, 3, 0], ["XeF₄", "Xe", Array(4).fill(["F", 1]), 6, 6, 2, 4, 10],
    ["IF₅", "I", Array(5).fill(["F", 1]), 6, 6, 1, 4, 9], ["NH₄⁺", "N", Array(4).fill(["H", 1]), 4, 4, 0, 2, 3], ["SO₄²⁻", "S", [["O", 2], ["O", 2], ["O", 1], ["O", 1]], 6, 4, 0, 2, 3],
    ["CO₃²⁻", "C", [["O", 2], ["O", 1], ["O", 1]], 4, 3, 0, 1, 2], ["NO₃⁻", "N", [["O", 2], ["O", 1], ["O", 1]], 4, 3, 0, 1, 2],
    ["O₂", "O", [["O", 2]], 4, 3, 2, 1, 0], ["N₂", "N", [["N", 3]], 4, 2, 1, 0, 0], ["H₂", "H", [["H", 1]], 1, 1, 0, 0, 0]
  ];
  const COL = { H: 0xf2f2f2, Be: 0xc9b37a, B: 0xf0a080, C: 0x333333, N: 0x2f5fd6, O: 0xd62828, F: 0x9be37a, Cl: 0x2fa84f, P: 0xf08c00, S: 0xf2d13a, Xe: 0x3ab0b8, I: 0x7b3fa0 };
  function dirs(g) {                                                  // electron-pair directions for each electron geometry
    const s3 = Math.sqrt(3) / 2, t = 1 / Math.sqrt(3);
    return [[[1, 0, 0], [-1, 0, 0]], [[1, 0, 0], [-.5, 0, s3], [-.5, 0, -s3]], [[t, t, t], [-t, -t, t], [-t, t, -t], [t, -t, -t]],
      [[1, 0, 0], [-.5, 0, s3], [-.5, 0, -s3], [0, 1, 0], [0, -1, 0]], [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]][g];
  }
  function build2(ctx) {
    const B = PX.chemBench(ctx), T = B.T, st = B.st, ui = PX.ui;
    const mol = new T.Group(); mol.position.set(0, 14, 0); B.scene.add(mol);
    const pedestal = new T.Mesh(new T.CylinderGeometry(3, 3.6, 1, 32), new T.MeshStandardMaterial({ color: 0x2b3038, roughness: .5 })); pedestal.position.y = .5; B.scene.add(pedestal);
    const pole = new T.Mesh(new T.CylinderGeometry(.18, .18, 8, 10), new T.MeshStandardMaterial({ color: 0x9aa3ad, metalness: .8, roughness: .3 })); pole.position.y = 4.5; B.scene.add(pole);
    camSet(st, { theta: .3, phi: 1.2, dist: st.camera.aspect < .9 ? 40 : 30, target: new T.Vector3(0, 13, 0) });
    const name = st.label("", new T.Vector3(0, 21, 0), "tag");
    const rec = PX.store.get("px-vsepr2", {}); const save = () => PX.store.set("px-vsepr2", rec);
    const S = { i: 0, shown: false, wrong: 0, spin: true, ans: {} };
    st.tick(dt => { if (S.spin && mol.children.length) { mol.rotation.y += dt / 1000 * .5; st.invalidate(); } return true; });
    const ballG = new T.SphereGeometry(1, 28, 20), stickG = new T.CylinderGeometry(.16, .16, 1, 12), lobeG = new T.SphereGeometry(1, 20, 14);
    const lobeM = new T.MeshPhysicalMaterial({ color: 0xffd8a8, transparent: true, opacity: .45, roughness: .4, depthWrite: false });
    function model(m, full) {
      while (mol.children.length) mol.remove(mol.children[0]);
      const [nm, c, lig, , vp, lp, eg] = m;
      const cen = new T.Mesh(ballG, new T.MeshStandardMaterial({ color: COL[c], roughness: .35 })); cen.scale.setScalar(c === "H" ? .7 : 1.15); mol.add(cen);
      if (!full) return;
      const D = dirs(eg), L = 3.4;
      // lone pairs take the equatorial places of a trigonal bipyramid and opposite places of an octahedron
      const all = D.map((d, k) => k);
      const lpIdx = eg === 3 ? [0, 1, 2].slice(0, lp) : eg === 4 ? [4, 5].slice(0, lp) : all.slice(D.length - lp);
      const bondIdx = all.filter(k => !lpIdx.includes(k));
      lig.forEach(([el, bo], j) => {
        const d = new T.Vector3(...D[bondIdx[j]]).normalize(), p = d.clone().multiplyScalar(L);
        const a = new T.Mesh(ballG, new T.MeshStandardMaterial({ color: COL[el], roughness: .35 })); a.scale.setScalar(el === "H" ? .6 : .85); a.position.copy(p); mol.add(a);
        const side = new T.Vector3().crossVectors(d, Math.abs(d.y) > .9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0)).normalize();
        for (let b = 0; b < bo; b++) {
          const off = side.clone().multiplyScalar((b - (bo - 1) / 2) * .45), s = new T.Mesh(stickG, new T.MeshStandardMaterial({ color: 0xbfc5cc, roughness: .4 }));
          s.scale.y = L; s.position.copy(p.clone().multiplyScalar(.5).add(off)); s.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d); mol.add(s);
        }
      });
      lpIdx.forEach(k => { const d = new T.Vector3(...D[k]).normalize(), l = new T.Mesh(lobeG, lobeM); l.scale.set(.75, 1.5, .75); l.position.copy(d.clone().multiplyScalar(1.9)); l.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d); l.renderOrder = 6; mol.add(l); });
      st.invalidate();
    }
    const sel = (id, n, opts, v) => '<label class="px-in-row"><span>' + n + '</span><select id="' + id + '" class="px-in">' + '<option value="">—</option>' + opts.map((o, i) => '<option value="' + i + '"' + (v === i ? " selected" : "") + ">" + o + "</option>").join("") + "</select></label>";
    const nums = [0, 1, 2, 3, 4, 5, 6].map(String);
    function table() {
      const rows = MOL.map((m, i) => rec[i] ? "<tr><td>" + m[0] + "</td><td>" + m[3] + "</td><td>" + m[4] + "</td><td>" + m[5] + "</td><td>" + EG[m[6]] + "</td><td>" + SH[m[7]] + "</td></tr>" : "").join("");
      return '<div class="px-tbl"><h4>ප්‍රතිඵල (' + Object.keys(rec).length + " / " + MOL.length + ")" + (rows ? '<button type="button" id="pxClear">මකන්න</button>' : "") + "</h4>" + (rows ? '<div class="px-tw"><table><thead><tr><th>අණුව / අයනය</th><th>මධ්‍ය පරමාණුව වටා සංයුජතා කවචයේ මුළු ඉලෙක්ට්‍රෝන යුගල</th><th>VSEPR යුගල</th><th>එකසර යුගල</th><th>ඉලෙක්ට්‍රෝන යුගල ජ්‍යාමිතිය</th><th>හැඩය</th></tr></thead><tbody>' + rows + "</tbody></table></div>" : '<div class="px-empty">අණුවක් තෝරා ආකෘතිය සාදන්න.</div>') + "</div>";
    }
    function render() {
      const m = MOL[S.i], a = S.ans;
      const chips = '<div class="px-chips">' + MOL.map((x, i) => '<button type="button" class="px-chip" data-m="' + i + '" aria-pressed="' + (i === S.i) + '">' + x[0] + (rec[i] ? " ✓" : "") + "</button>").join("") + "</div>";
      const form = S.shown ? '<p class="px-tip">✓ ' + m[0] + ": " + m[4] + " VSEPR යුගල (" + (m[4] - m[5]) + " බන්ධන කලාප, එකසර යුගල " + m[5] + ") ⇒ ඉලෙක්ට්‍රෝන යුගල ජ්‍යාමිතිය " + EG[m[6]] + "; හැඩය <b>" + SH[m[7]] + "</b>. ලා තැඹිලි පැහැති වලාකුළු එකසර යුගල පෙන්වයි.</p>"
        : sel("pxA", "මධ්‍ය පරමාණුව වටා මුළු ඉලෙක්ට්‍රෝන යුගල", nums, a.t) + sel("pxB", "VSEPR යුගල ගණන", nums, a.v) + sel("pxC", "එකසර යුගල ගණන", nums, a.l) + sel("pxD", "ඉලෙක්ට්‍රෝන යුගල ජ්‍යාමිතිය", EG, a.g) + sel("pxE", "අණුවේ / අයනයේ හැඩය", SH, a.s) +
          '<div class="px-row"><button type="button" class="px-btn pri wide" id="pxBuild">ආකෘතිය සාදා පරීක්ෂා කරන්න</button></div>';
      const h = ui.step(1, 1, m[0] + " ආකෘතිය", "ආකෘති කට්ටලයෙන් මධ්‍ය පරමාණුව සඳහා එයට සෑදිය හැකි බන්ධන ගණනට ගැළපෙන බෝලය තෝරා ඇත. VSEPR වාදය භාවිතයෙන් පහත අගයන් අපෝහනය කර ආකෘතිය සාදන්න." + (m[2].length === 1 ? " (O₂, N₂ හා H₂ සඳහා එක් පරමාණුවක් මධ්‍ය පරමාණුව ලෙස සලකන්න.)" : ""),
        chips + form + '<div class="px-row"><button type="button" class="px-btn wide" id="pxSpin">' + (S.spin ? "⏸ කැරකීම නවත්වන්න" : "▶ කරකවන්න") + "</button></div>");
      ctx.pane.innerHTML = h + table(); wire();
    }
    function wire() {
      const pane = ctx.pane;
      on(pane, "#pxClear", async () => { if (await LumenPick.ask("සියලු ප්‍රතිඵල මකන්නද?")) { for (const k in rec) delete rec[k]; save(); ctx.results.clear(); render(); } });
      pane.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { S.i = +b.dataset.m; S.wrong = 0; S.ans = {}; S.shown = !!rec[S.i]; model(MOL[S.i], S.shown); name.text(MOL[S.i][0]); render(); });
      on(pane, "#pxSpin", () => { S.spin = !S.spin; render(); });
      const val = id => { const e = pane.querySelector(id); return e && e.value !== "" ? +e.value : null; };
      on(pane, "#pxBuild", () => {
        const m = MOL[S.i], g = { t: val("#pxA"), v: val("#pxB"), l: val("#pxC"), g: val("#pxD"), s: val("#pxE") }; S.ans = g;
        if (Object.values(g).some(v => v == null)) { ctx.hint("සියලු කොටු පුරවන්න", 2200); return; }
        const bad = []; if (g.t !== m[3]) bad.push("මුළු යුගල"); if (g.v !== m[4]) bad.push("VSEPR යුගල"); if (g.l !== m[5]) bad.push("එකසර යුගල"); if (g.g !== m[6]) bad.push("ජ්‍යාමිතිය"); if (g.s !== m[7]) bad.push("හැඩය");
        if (bad.length) { S.wrong++; if (S.wrong < 2) { ctx.hint("නැවත බලන්න: " + bad.join(", "), 3000); return; } ctx.hint("නිවැරදි පිළිතුරු ආකෘතිය සමඟ පෙන්වා ඇත.", 2600); }
        S.shown = true; rec[S.i] = 1; save(); ctx.results.add({ i: S.i, ts: Date.now() }); model(m, true); render();
      });
    }
    model(MOL[0], !!rec[0]); S.shown = !!rec[0]; name.text(MOL[0][0]); render();
    ctx.hint("ඇඟිල්ලකින් කරකවන්න · ඇඟිලි දෙකකින් විශාලනය කරන්න", 3200);
    return { dispose() {} };
  }

  /* ============================================================
     Guides
     ============================================================ */
  function guide1() {
    return SRC + "1</div><h3>කැතෝඩ කිරණවල ගුණ ආදර්ශනය කිරීම</h3>" +
      "<h4>අරමුණු</h4><p>1. කැතෝඩ කිරණ නළයක් ක්‍රියා කරවීමට භාවිත කරන විද්‍යුත් පරිපථයක සංරචක හඳුනා ගැනීමට අවශ්‍ය කුසලතා හා දැනුම ලබා දීම<br>2. කැතෝඩ කිරණවල ගුණ නිරීක්ෂණය කර පැහැදිලි කිරීම</p>" +
      "<h4>පූර්ව විද්‍යාගාර ප්‍රශ්න</h4><p>1. උප පරමාණුක අංශු නම් කරන්න.<br>2. උප පරමාණුක අංශු සොයා ගැනීමට පුරෝගාමී වූ විද්‍යාඥයන් ලැයිස්තුගත කරන්න.<br>3. කැතෝඩ කිරණවල e/m අනුපාතය සොයා ගත්තේ කවුද?</p>" +
      "<h4>හැඳින්වීම</h4><p>කැතෝඩ කිරණවල ගුණ නිරීක්ෂණය කිරීමට “ක්‍රූක්ස් නළ” නම් විශේෂ නළ භාවිත වේ. මෙම නළ තුළ අඩු පීඩනයක ඇති වායුවක් අඩංගු වේ. විද්‍යුත් විසර්ජනය නිරීක්ෂණය කිරීමේ දී නළයේ දෙකෙළවර ඇති ලෝහ තහඩු දෙකට සැලකිය යුතු විභව අන්තරයක් යෙදිය යුතු ය. එවිට “කැතෝඩය” නම් සෘණ ආරෝපිත තහඩුවෙන් අදෘශ්‍ය කිරණ නිකුත් වී නළයේ අනෙක් කෙළවරට ගමන් කරයි. මෙම කෙළවර, කැතෝඩ කිරණ වැටුණු විට දිලිසෙන ප්‍රතිදීප්ත ද්‍රව්‍යයකින් විශේෂයෙන් ආලේප කර ඇත. 1.1 රූපයේ විවිධ වර්ගයේ ක්‍රූක්ස් නළ දැක්වේ (කැතෝඩ කිරණ ඇති විට කැරකෙමින් චලනය වන වීදුරු රෝදය, ලෝහ කුරුසය, සිදුර හා ප්‍රතිදීප්ත පසුබිම් තීරුව).</p>" +
      "<h4>අවශ්‍ය උපකරණ</h4><p>කැතෝඩ කිරණ නළ (ක්‍රූක්ස් නළ), ප්‍රේරණ දඟරය, 6 V සරල ධාරා ප්‍රභවයක් (ඊයම් සංචායකය හෝ Ni/Fe කෝෂය හෝ බල සැපයුමක් / ඉලෙක්ට්‍රොනික අධි වෝල්ටීයතා සැපයුමක්), සම්බන්ධක කම්බි, ස්විචයක්.</p>" +
      "<h4>පූර්වෝපායන්</h4><p>• අධි වෝල්ටීයතා උපකරණ හෝ සම්බන්ධක කම්බි ශරීරයට ස්පර්ශ නොවන සේ තබා විදුලි සැර වැදීම වළක්වා ගැනීමට සැලකිලිමත් වන්න.<br>• කැතෝඩ කිරණවල ගුණ නිරීක්ෂණය නොකරන විට පරිපථය හරහා ධාරාව ගලා යාම වැළැක්වීමට ස්විචය විවෘතව තබන්න.</p>" +
      "<h4>ක්‍රමය</h4><p><b>පරීක්ෂණය I:</b> 1.2 (a) රූපයේ පරිදි පරීක්ෂණය සකසන්න. පරිපථය හරහා ධාරාව ගලා යාමට ස්විචය වසන්න. A හා B අතර විද්‍යුත් පුපුරක් ඇති කිරීමට දෝලක ඉස්කුරුප්පුව වමට හෝ දකුණට කරකවන්න. මෙම අවස්ථාවේ දී කැතෝඩ කිරණ නළය තුළ කොළ පැහැති දීප්තියක් දිස් වේ (කොළ දීප්තියක් නොපෙනේ නම් වෝල්ටීයතා ප්‍රභවයේ + හා − අග්‍ර මාරු කරන්න). මෙම දීප්තිය කැතෝඩ කිරණ නිසා ඇති වේ. ධාරාව නැවැත්වීමට ස්විචය විවෘත කරන්න. කැතෝඩ කිරණ නළය තුළ ඇති ලෝහ කුරුසය සිරස්ව සකසා නැවත පරිපථය හරහා ධාරාව යවන්න. නිරීක්ෂණ සටහන් කරන්න. නිරීක්ෂණවලින් පසු ධාරාව නැවැත්වීමට ස්විචය විවෘත කරන්න.</p>" +
      "<p><b>පරීක්ෂණය II:</b> රෝද සහිත කැතෝඩ කිරණ නළය ඉහත පරිපථයට සම්බන්ධ කරන්න (1.2 (a) රූපය). නළය හැකි තරම් තිරස්ව තබා ගැනීමට වග බලා ගන්න. ධාරාව ගලා යාමට ස්විචය වසා නිරීක්ෂණ සටහන් කරන්න. දැන් ධාරාව ප්‍රතිවිරුද්ධ දිශාවට ගලා යන සේ කෝෂවල + හා − අග්‍ර මාරු කර කැතෝඩ කිරණ නළයේ ඕනෑම වෙනසක් නිරීක්ෂණය කරන්න. පරීක්ෂණය අවසානයේ ධාරාව නවත්වන්න.</p>" +
      "<p><b>පරීක්ෂණය III:</b> 1.2 (b) රූපයේ පරිදි පරීක්ෂණ සැකසුම සකසන්න. Cu තහඩුව සෘණ ලෙස ආරෝපණය වන සේ පරිපථය සකසන්න. ඉන් පසු විද්‍යුත් ක්ෂේත්‍රයක් ඉදිරියේ කැතෝඩ කිරණවල හැසිරීම නිරීක්ෂණය කිරීමට මෙම සෘණ ආරෝපිත Cu තහඩුව භාවිත කරන්න. නිරීක්ෂණ සටහන් කරන්න. Cu තහඩුව කැතෝඩ කිරණ නළයට පහළින් ගෙන ගිය විට ද නිරීක්ෂණ සටහන් කරන්න.</p>" +
      "<p><b>පරීක්ෂණය IV:</b> පරීක්ෂණය III හි භාවිත කළ කැතෝඩ කිරණ නළය සමඟ 1.2 (b) රූපයේ පරීක්ෂණ සැකසුම භාවිත කරන්න. පරිපථය හරහා ධාරාව යවා නිරීක්ෂණ සටහන් කරන්න. ඊළඟට චුම්බකයක දක්ෂිණ ධ්‍රැවය කැතෝඩ කිරණ අසල අල්ලන්න. නිරීක්ෂණ සටහන් කරන්න. චුම්බකයේ උත්තර ධ්‍රැවය කැතෝඩ කිරණ අසල අල්ලා නිරීක්ෂණ සටහන් කරන්න.</p>" +
      "<h4>ප්‍රතිඵල හා සාකච්ඡාව</h4><p>එක් එක් පරීක්ෂණය සඳහා: නිරීක්ෂණ: ...... මෙම පරීක්ෂණයෙන් පෙන්නුම් කරන කැතෝඩ කිරණවල ගුණය කුමක් ද? ......</p>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>1. කැතෝඩ කිරණවලට වර්ණයක් ඇතැයි ඔබ අපේක්ෂා කරන්නේ ද? එසේ නම් කැතෝඩ කිරණ කොළ පැහැති දීප්තියක් ලෙස දෘශ්‍යමාන වන්නේ කෙසේ දැයි පැහැදිලි කරන්න.<br>2. අධි වෝල්ටීයතා ප්‍රභවයක් භාවිත කිරීමට අවශ්‍ය වන්නේ ඇයි?<br>3. මෙම පරීක්ෂණයේ දී නිරීක්ෂණය කළ කැතෝඩ කිරණවල ගුණ ලැයිස්තුගත කරන්න.</p>";
  }
  function guide2() {
    return SRC + "2</div><h3>ආකෘති මඟින් අණු සහ අයනවල හැඩ පෙන්නුම් කිරීම</h3>" +
      "<h4>අරමුණ</h4><p>සරල අණු හා අයන සඳහා පරමාණු අතර විවිධ බන්ධන වර්ග හා ත්‍රිමාන අවකාශයේ පරමාණුවල දිශානතිය පිළිබඳ අවබෝධයක් ලබා දීම.</p>" +
      "<h4>පූර්ව විද්‍යාගාර ප්‍රශ්න</h4><p>1. සහසංයුජ බන්ධන, අයනික බන්ධන හා ලෝහක බන්ධන අතර වෙනස කෙටියෙන් පැහැදිලි කරන්න.<br>2. VSEPR වාදය ලියා සුදුසු උදාහරණ දෙමින් අණු හා අයනවල ව්‍යුහය අපෝහනය කරන්න.<br>3. සහසංයුජ බන්ධන සාදන විට පහත එක් එක් පරමාණුවේ සංයුජතා කවචයේ තිබිය හැකි උපරිම ඉලෙක්ට්‍රෝන ගණන ලියන්න (Li, Be, B, C, N, O, F, Mg, Al, Si, P, S, Cl).</p>" +
      "<h4>හැඳින්වීම</h4><p>දී ඇති අණුවක හෝ අයනයක පරමාණු අතර බන්ධන වර්ගය ද්‍රවාංකය, තාපාංකය, ධ්‍රැවීයතාව, ද්‍රාව්‍යතාව ආදී බොහෝ භෞතික ලක්ෂණ සඳහා වගකියයි. එබැවින් මෙම භෞතික ගුණ පැහැදිලි කිරීමේ දී අණුවල ව්‍යුහය හා ත්‍රිමාන අවකාශයේ පරමාණුවල දිශානතිය අවබෝධ කර ගැනීම වැදගත් ය. අණු / අයනවල හැඩ VSEPR වාදය භාවිතයෙන් පුරෝකථනය කළ හැකි ය.</p>" +
      "<h4>අවශ්‍ය උපකරණ</h4><p>අණුක ආකෘති කට්ටලයක්; ආකෘති ලෙස භාවිත කළ හැකි විකල්ප ද්‍රව්‍ය (කූරු, දෙහි, මැටි, බැලූන); s හා p කාක්ෂික පෙන්වීමට පෙර සකස් කළ ආකෘති කට්ටල.</p>" +
      "<h4>ක්‍රමය</h4><p>• මධ්‍ය පරමාණුවට සෑදිය හැකි බන්ධන ගණන සලකා ඒ සඳහා සුදුසු බෝලය තෝරන්න.<br>• පහත ලැයිස්තුගත අණු සාදා හැඩය අපෝහනය කරන්න.</p>" +
      "<h4>ප්‍රතිඵල</h4><table><tr><th>අණුව / අයනය</th><th>මධ්‍ය පරමාණුව වටා සංයුජතා කවචයේ මුළු ඉලෙක්ට්‍රෝන යුගල ගණන</th><th>මධ්‍ය පරමාණුව වටා VSEPR යුගල ගණන</th><th>මධ්‍ය පරමාණුවේ එකසර ඉලෙක්ට්‍රෝන යුගල ගණන</th><th>ඉලෙක්ට්‍රෝන යුගල ජ්‍යාමිතිය</th><th>අණුවේ / අයනයේ හැඩය</th></tr>" + MOL.map(m => "<tr><td>" + m[0] + "</td><td></td><td></td><td></td><td></td><td></td></tr>").join("") + "</table><p>H₂, N₂ හා O₂ සඳහා එක් පරමාණුවක් මධ්‍ය පරමාණුව ලෙස සලකන්න.</p>" +
      "<h4>සාකච්ඡාව</h4><p>ආකෘති මගින් අණුවක් 100% ක් නිරූපණය කළ නොහැකි බව පැහැදිලි කිරීමට ආකෘති ව්‍යුහය හා අණුවල සත්‍ය ව්‍යුහය අතර වෙනස්කම් සාකච්ඡා කරන්න (සම්ප්‍රයුක්ත ව්‍යුහ).</p>" +
      "<h4>පශ්චාත් විද්‍යාගාර ප්‍රශ්න</h4><p>1. H₂O හා CH₄ ආකෘති භාවිතයෙන් අණුවක් ධ්‍රැවීය ද නිර්ධ්‍රැවීය ද යන්න තීරණය කරන ආකාරය පැහැදිලි කරන්න.<br>2. CO₂ ධ්‍රැවීය අණුවක් ද නිර්ධ්‍රැවීය අණුවක් ද? හේතු දෙන්න.</p>";
  }
})();
