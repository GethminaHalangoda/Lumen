/* Friends tree: what stands on the lab's tables. Glass, metal, liquids and painted things each have their own mesh, so a whole
   table costs four draws. They mirror a simple picture of the room (windows, lamps, walls) that is worked out from its measurements. */
(function () {
  "use strict";
  const T = THREE, W = window.GW, { mix, rng, box, cyl, rod, lathe, coarse } = W, TAU = Math.PI * 2, HP = Math.PI / 2;
  W.labSky = { value: new T.Color("#c4dcf2") }; W.labDim = { value: new T.Color("#ffffff") };
  const ENV = `varying vec3 wP,wN;uniform vec3 skyC,org,dimC;
vec3 labEnv(vec3 p,vec3 r){ if(abs(p.x)>6.55||abs(p.z)>9.05)return skyC*.8;
 vec3 q=vec3(abs(r.x)<1e-4?1e-4:r.x,abs(r.y)<1e-4?1e-4:r.y,abs(r.z)<1e-4?1e-4:r.z);
 float sx=q.x>0.?6.5:-6.5,tx=(sx-p.x)/q.x,tz=((q.z>0.?9.:-9.)-p.z)/q.z,ty=((q.y>0.?5.2:0.)-p.y)/q.y,t=min(ty,min(tx,tz));vec3 h=p+q*t,c;
 if(t==ty)c=q.y>0.?vec3(.19,.13,.09):vec3(.22,.14,.1);
 else{ c=mix(vec3(.38,.34,.29),vec3(.6,.6,.58),smoothstep(1.,1.12,h.y));
  if(t==tx){float a=sx>0.?abs(mod(h.z+1.75,3.5)-1.75):min(abs(abs(h.z)-3.5),abs(abs(h.z)-6.5));c=mix(c,skyC*1.5,smoothstep(.95,.86,a)*smoothstep(.02,.05,a)*smoothstep(1.22,1.3,h.y)*smoothstep(3.1,3.,h.y)*step(abs(h.z),8.2));} }
 if(q.y>0.&&p.y<3.3){float l=(3.33-p.y)/q.y;vec2 k=p.xz+q.xz*l;k.x=abs(k.x)-2.6;k.y-=clamp(floor(k.y/5.6+.5),-1.,1.)*5.6;c+=vec3(1.,.86,.62)*2.2*(1.-smoothstep(.16,.36,length(k)));}
 return c*dimC; }`;
  const FR = {
    prop: "outgoingLight+=c*(.03+.45*f*f);",
    metal: "outgoingLight=c*mix(diffuseColor.rgb*1.55,vec3(1.),f*.5)+diffuseColor.rgb*dimC*.1;",
    liquid: "outgoingLight*=(1.12-.55*f)*dimC;outgoingLight+=c*(.03+.4*f*f);",
    glass: "float m=max(c.r,max(c.g,c.b)),g=smoothstep(.72,1.35,m);diffuseColor.a=clamp(.05+.6*f+.55*g,0.,.92);outgoingLight=mix(vec3(.74,.86,.86)*dimC*.8,c,.55+.45*g);"
  };
  W.labShine = (mat, kind) => { mat.onBeforeCompile = s => {
    s.uniforms.skyC = W.labSky; s.uniforms.dimC = W.labDim; s.uniforms.org = { value: new T.Vector3(W.LAB.x, W.LAB.y + .2, W.LAB.z) };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 wP,wN;uniform vec3 org;").replace("#include <project_vertex>", "vec4 wq=vec4(transformed,1.);vec3 nq=normal;\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;nq=mat3(instanceMatrix)*nq;\n#endif\nwP=(modelMatrix*wq).xyz-org;wN=mat3(modelMatrix)*nq;\n#include <project_vertex>");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + ENV).replace("#include <opaque_fragment>", "{ vec3 n=normalize(wN),v=normalize(wP-(cameraPosition-org));if(dot(n,v)>0.)n=-n;float f=pow(1.-min(1.,-dot(n,v)),2.2);vec3 c=labEnv(wP,reflect(v,n));\n" + FR[kind] + " }\n#include <opaque_fragment>"); }; mat.customProgramCacheKey = () => "shine-" + kind; return mat; };
  const basic = o => new T.MeshBasicMaterial(o);
  W.labMetal = c => coarse ? new T.MeshPhongMaterial({ color: c, shininess: 120, specular: "#ffffff", emissive: "#2e2f35" }) : W.labShine(basic({ color: c }), "metal");
  let gl; W.labGlass = () => gl = gl || (coarse ? new T.MeshPhongMaterial({ color: "#d9eef2", transparent: true, opacity: .3, shininess: 100, specular: "#ffffff", side: T.DoubleSide, depthWrite: false }) : W.labShine(basic({ transparent: true, side: T.DoubleSide, depthWrite: false }), "glass"));
  W.labLiquid = c => coarse ? new T.MeshPhongMaterial({ color: c, transparent: true, opacity: .75, shininess: 80, emissive: "#14222c" }) : W.labShine(basic({ color: c, transparent: true, opacity: .82 }), "liquid");

  const L = (p, n) => lathe(p, n || 22), tor = (r, t, a, s) => new T.TorusGeometry(r, t, 6, s || 20, a || TAU), c28 = new T.CylinderGeometry(1, 1, 1, 14), sp = new T.SphereGeometry(1, 18, 12);
  /** A leaf seen from both sides, for meshes that are drawn from the front only. */
  const both = W.bothSides = g => { const n = g.attributes.position.count, p = [...g.attributes.position.array], m = [...g.attributes.normal.array], x = [...g.index.array], q = new T.BufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute(p.concat(p), 3)); q.setAttribute("normal", new T.Float32BufferAttribute(m.concat(m.map(a => -a)), 3)); const y = []; for (let i = 0; i < x.length; i += 3) y.push(x[i] + n, x[i + 2] + n, x[i + 1] + n); q.setIndex(x.concat(y)); return q; };

  W.labKit = R => {
    const P = W.Batch(), M = W.Batch(), Q = W.Batch(), A = W.Batch(), sh = [], steel = "#b8bdc4", brass = "#c9a24a", METAL = new Set([steel, brass, "#c0763f", "#b87445", "#cfd4d6"]), dk = "#26252b", white = "#ece8df";
    const mat = (u, y, v, ry) => new T.Matrix4().makeRotationY(ry || 0).setPosition(u, y, v), put = (B, m) => (g, c, x, y, z, s, o) => B.add(g, c, x, y, z, Object.assign({ s, m }, o || {}));
    /** Puts parts at a place; steel and brass go to the mirroring mesh by themselves. */
    const at = (u, y, v, ry) => { const m = mat(u, y, v, ry); return (g, c, x, yy, z, s, o) => (METAL.has(c) ? M : P).add(g, c, x, yy, z, Object.assign({ s, m }, o || {})); };
    /** The soft shadow under a thing: half width and half depth. */
    const drop = (u, y, v, a, b, ry, k) => sh.push([u, y, v, a, b || a, ry || 0, k || .62]);

    const beaker = L([[.001, 0], [.052, .001], [.058, .008], [.058, .148], [.064, .156], [.0615, .159]], 36); { const p = beaker.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < .14) continue; const a = Math.atan2(p.getZ(i), p.getX(i)), k = Math.exp(-a * a * 16); p.setX(i, p.getX(i) + .013 * k); p.setY(i, y - .003 * k); } }
    const SH = [
      [L([[.001, 0], [.066, .001], [.076, .007], [.078, .02], [.031, .134], [.0275, .146], [.0275, .184], [.033, .189], [.0345, .195], [.029, .2]]), L([[.001, .005], [.067, .006], [.0725, .012], [.0735, .022], [.0545, .071], [.052, .0705], [.001, .069]])],
      [beaker, L([[.001, .005], [.05, .005], [.0555, .011], [.0555, .086], [.0535, .0845], [.049, .0835], [.001, .0835]])],
      [L([[.001, 0], [.03, .007], [.049, .025], [.058, .056], [.049, .087], [.03, .106], [.0175, .117], [.0155, .126], [.0155, .176], [.0205, .181], [.0205, .187]]), L([[.001, .004], [.028, .011], [.046, .028], [.0543, .05], [.0545, .058], [.052, .0575], [.001, .0565]])]];
    let nth = 0;
    const flask = (u, y, v, k, c, s) => { s = s || 1; const i = nth++, y1 = y + (k === 2 ? .013 * s : 0), b = at(u, y, v, i * 2.1); A.add(SH[k][0], "#ffffff", u, y1, v, { s, ry: i * 2.1 }); if (c) Q.add(SH[k][1], c, u, y1, v, { s }); drop(u, y, v, [.098, .078, .068][k] * s);
      if (k === 1) for (let j = 0; j < 6; j++) b(box, "#f7f9f8", 0, (.03 + j * .018) * s, .0585 * s, [(j % 2 ? .013 : .022) * s, .0011, .0008]);
      else if (k === 2) b(tor(.036, .0125), "#b98a5a", 0, .0115 * s, 0, s, { rx: HP }); else { b(box, "#f3f6f4", 0, .062 * s, .0605 * s, [.03 * s, .02 * s, .0008], { rx: -.39 }); if (i % 3 === 0) b(L([[.001, .178], [.0245, .178], [.0295, .212], [.001, .213]], 20), "#3a3536", 0, 0, 0, s); } };
    const BT = L([[.001, 0], [.21, 0], [.23, .025], [.23, .58], [.215, .65], [.12, .735], [.098, .77], [.098, .85], [.001, .85]], 12), CP = L([[.1, .815], [.122, .82], [.124, .955], [.11, .985], [.001, .99]], 10), LB = new T.CylinderGeometry(.234, .234, .32, 12, 1, true), ST = new T.CylinderGeometry(.2365, .2365, .05, 12, 1, true);
    const bottle = (u, y, v, h, c) => { const amber = R() < .45; P.add(BT, amber ? "#6b3a17" : c, u, y, v, { s: h }).add(CP, "#26242b", u, y, v, { s: h }).add(LB, "#f4efe2", u, y + h * .34, v, { s: h }).add(ST, amber ? c : "#3a3842", u, y + h * .45, v, { s: h }); drop(u, y, v, h * .3); };
    /** A box with its four upright edges cut off: soft enough at this size, and only 28 triangles. */
    const soft = () => { const c = .13, q = [[-.5 + c, -.5], [.5 - c, -.5], [.5, -.5 + c], [.5, .5 - c], [.5 - c, .5], [-.5 + c, .5], [-.5, .5 - c], [-.5, -.5 + c]], g = new T.ExtrudeGeometry(new T.Shape(q.map(a => new T.Vector2(...a))), { depth: 1, bevelEnabled: false }).translate(0, 0, -.5).rotateX(HP); return g; };
    const arm = tor(.1, .019, 2.6, 22).rotateZ(-1.05).rotateY(HP), RB = soft();
    const micro = (u, y, v, r) => { const b = at(u, y, v, r); drop(u, y, v, .115, .155, r); b(RB, dk, 0, .018, 0, [.16, .036, .23]); b(RB, white, 0, .062, -.062, [.056, .075, .06]); b(arm, white, 0, .16, 0, [1.35, 1, 1]); b(c28, steel, 0, .046, .03, [.032, .022, .032]); P.add(c28, "#fff3cf", 0, .058, .03, { s: [.022, .002, .022], m: mat(u, y, v, r) });
      b(c28, white, 0, .272, .018, [.036, .044, .036]); b(c28, steel, 0, .244, .028, [.03, .014, .03]); b(L([[0, 0], [.006, 0], [.0095, .012], [.0095, .045], [0, .045]], 16), steel, 0, .193, .034, 1); [-1, 1].forEach(k => { b(c28, brass, k * .021, .225, .016, [.0085, .032, .0085], { rz: k * .4, rx: .25 }); b(c28, dk, k * .047, .083, -.062, [.025, .022, .025], { rz: HP }); b(c28, steel, k * .063, .083, -.062, [.014, .014, .014], { rz: HP }); b(box, steel, k * .036, .16, .012, [.007, .002, .05], { ry: k * .25 }); });
      b(c28, white, 0, .312, .055, [.0195, .1, .0195], { rx: .75 }); b(c28, steel, 0, .345, .086, [.0205, .008, .0205], { rx: .75 }); b(L([[.001, 0], [.019, 0], [.0225, .006], [.0225, .028], [.015, .034], [.001, .031]], 20), dk, 0, .347, .088, 1, { rx: .75 }); b(RB, dk, 0, .149, .024, [.15, .013, .135]); b(box, "#d6e6e6", 0, .1568, .028, [.076, .0016, .026]); b(c28, "#d46a9a", 0, .158, .028, [.007, .0008, .007]); };
    /** Loose sheets with a heading and lines of writing. */
    const paper = (u, y, v, r) => { drop(u, y, v, .125, .165, r, .4); for (let i = 0; i < 3; i++) P.add(box, ["#e9e3d3", "#f3eee0", "#fbf8f0"][i], 0, .001 + i * .0016, 0, { s: [.2, .0013, .28], ry: (2 - i) * .05, m: mat(u, y, v, r) }); const b = at(u, y, v, r), Y = .0051; b(box, "#d98a86", -.072, Y, 0, [.0009, .0003, .28]); b(box, "#2f3a5c", -.015, Y, -.118, [.09, .0003, .004]); for (let j = 0; j < 12; j++) { const z = -.094 + j * .0195; b(box, "#b9cad9", 0, Y, z, [.196, .0002, .0008]); if (j < 9) for (let x = -.066; x < .085 - (j % 4 === 3 ? .07 : 0);) { const l = .007 + R() * .017; b(box, "#39456b", x + l / 2, Y + .0002, z - .005 + (R() - .5) * .0015, [l, .0002, .0022]); x += l + .005; } } };
    const hex = new T.CylinderGeometry(1, 1, 1, 6), pencil = (u, y, v, r) => { const b = at(u, y, v, r), o = { rx: HP }; drop(u, y, v, .013, .1, r, .45); b(hex, "#e8a92f", 0, .0046, 0, [.0046, .13, .0046], o); b(new T.CylinderGeometry(.0009, .0044, .016, 10), "#e3c595", 0, .0046, .073, 1, o); b(new T.CylinderGeometry(.0002, .0011, .005, 8), "#2b2b30", 0, .0046, .0825, 1, o); b(c28, steel, 0, .0046, -.07, [.0048, .011, .0048], o); b(c28, "#e58f8f", 0, .0046, -.08, [.0045, .012, .0045], o); };
    const arc = 1.9, vis = new T.CylinderGeometry(.085, .085, .05, 24, 1, true, -arc / 2, arc), brow = tor(.0855, .0045, arc, 26).rotateZ(HP - arc / 2).rotateX(HP);
    const goggles = (u, y, v, r) => { const b = at(u, y, v, r), a = arc / 2, x = Math.sin(a) * .085, z = Math.cos(a) * .085; drop(u, y, v, .085, .09, r, .32); A.add(vis, "#ffffff", 0, .032, 0, { m: mat(u, y, v, r) }); [.007, .058].forEach(q => b(brow, "#e8743a", 0, q, 0, 1)); [-1, 1].forEach(k => { b(RB, "#e8743a", k * x, .032, z, [.01, .058, .014]); b(RB, dk, k * (x + .002), .044, z - .052, [.005, .012, .104]); b(RB, dk, k * (x + .002), .036, z - .108, [.005, .024, .012], { rx: .5 }); }); b(RB, "#e8743a", 0, .012, .0855, [.03, .014, .007]); };
    /** A gas tap with two ridged nozzles and yellow levers. */
    const TB = L([[.001, 0], [.034, 0], [.035, .006], [.022, .013], [.0125, .022], [.0115, .082], [.018, .088], [.0185, .112], [.01, .12], [.001, .121]], 24), NZ = L([[.007, 0], [.007, .018], [.0055, .02], [.0068, .027], [.0052, .029], [.0065, .036], [.005, .038], [.0062, .045], [.004, .058], [.002, .058]], 16);
    const tap = (u, y, v, r) => { const b = at(u, y, v, r); drop(u, y, v, .055); b(TB, brass, 0, 0, 0, 1); [-1, 1].forEach(k => { b(NZ, brass, 0, .1, k * .014, 1, { rx: k * HP }); b(RB, "#f0b429", k * .012, .128, k * .012, [.012, .009, .05], { rx: -k * .12 }); b(c28, brass, 0, .123, k * .008, [.005, .012, .005]); }); };
    /** A rubber hose along these points. */
    const hose = (pts, c, r) => { const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))); P.add(new T.TubeGeometry(cv, 30, r || .0068, 7), c, 0, 0, 0); for (let i = 1; i < 12; i++) { const p = cv.getPoint(i / 12); if (p.y < .975) drop(p.x, .95, p.z, .04, .04, 0, .3); } };
    const TT = L([[.001, 0], [.008, .0022], [.0132, .008], [.0145, .016], [.0145, .15], [.0168, .153]], 18), tube = (u, y, v, c, h) => { A.add(TT, "#ffffff", u, y, v); if (c) Q.add(L([[.001, .002], [.0075, .004], [.012, .009], [.013, .017], [.013, h], [.001, h - .0015]], 16), c, u, y, v); };

    const finish = (room, bake, near) => {
      const add = (B, m, bk, o) => { const q = near(new T.Mesh(bk ? bake(B.geo()) : B.geo(), m)); q.renderOrder = o || -4; room.add(q); return m; };
      W.labMats.push(add(P, coarse ? basic({ vertexColors: true }) : W.labShine(basic({ vertexColors: true }), "prop"), 1)); const mm = add(M, coarse ? basic({ vertexColors: true }) : W.labShine(basic({ vertexColors: true }), "metal"), coarse); if (coarse) W.labMats.push(mm);
      add(Q, coarse ? basic({ vertexColors: true }) : W.labShine(basic({ vertexColors: true, transparent: true, opacity: .93 }), "liquid"), 1, 5); add(A, W.labGlass(), 0, 6);
      const p = [], uv = [], c = [], ix = []; sh.forEach(([u, y, v, a, b, r, k]) => { const n = p.length / 3, cs = Math.cos(r), sn = Math.sin(r); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => { const x = i * a * 1.25, z = j * b * 1.25; p.push(u + x * cs + z * sn, y + .0028, v - x * sn + z * cs); uv.push(i / 2 + .5, j / 2 + .5); c.push(0, 0, 0, k); }); ix.push(n, n + 2, n + 1, n, n + 3, n + 2); });
      const g = new T.BufferGeometry(); [["position", p, 3], ["uv", uv, 2], ["color", c, 4]].forEach(q => g.setAttribute(q[0], new T.Float32BufferAttribute(q[1], q[2]))); g.setIndex(ix); const tx = W.canvas(64, 64, q => { const a = q.createRadialGradient(32, 32, 4, 32, 32, 32); a.addColorStop(0, "rgba(255,255,255,1)"); a.addColorStop(.55, "rgba(255,255,255,.72)"); a.addColorStop(1, "rgba(255,255,255,0)"); q.fillStyle = a; q.fillRect(0, 0, 64, 64); }); const m = near(new T.Mesh(g, basic({ map: tx, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }))); m.renderOrder = 1; room.add(m);
    };
    return { P, M, Q, A, at, drop, flask, bottle, micro, paper, pencil, goggles, tap, hose, tube, finish };
  };
})();
