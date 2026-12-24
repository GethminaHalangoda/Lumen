/* Lumen Practicals: the "look" layer. Runs over every lab after it is built and makes the simple shapes sharper:
   rounded edges, rounder metal and glass, wood grain, soft shadows and real flames. It finds parts by their shape,
   so labs need no changes, and it lowers its own quality step by step on phones that cannot keep up. */
(() => {
  "use strict";
  const PX = window.PX; if (!PX) return;
  const NOISE = `float lkh(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
  float lkn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lkh(i),lkh(i+vec2(1,0)),f.x),mix(lkh(i+vec2(0,1)),lkh(i+vec2(1,1)),f.x),f.y);}
  float lkf(vec2 p){float s=0.,a=.5;for(int i=0;i<LKO;i++){s+=a*lkn(p);p=mat2(1.62,1.18,-1.18,1.62)*p+3.1;a*=.5;}return s;}`;

  /* ---------- shapes ---------- */
  /** A box with rounded edges. lkp carries the position with the longest side first, for the wood grain. */
  function roundBox(T, w, h, d, r) {
    const g = new T.BoxGeometry(w, h, d, 4, 4, 4), p = g.attributes.position, n = g.attributes.normal, half = [w / 2, h / 2, d / 2], v = [0, 0, 0], q = new Float32Array(p.count * 3);
    const order = [0, 1, 2].sort((a, b) => half[b] - half[a]), lvl = [-1, -1, 0, 1, 1];
    const at = (x, H) => { const k = Math.round((x / H + 1) * 2); return [lvl[k] * (k === 1 || k === 3 ? H - r : H), k]; };
    for (let i = 0; i < p.count; i++) {
      const s = [p.getX(i), p.getY(i), p.getZ(i)], c = [0, 0, 0];
      for (let a = 0; a < 3; a++) { v[a] = at(s[a], half[a])[0]; c[a] = Math.max(-(half[a] - r), Math.min(half[a] - r, v[a])); }
      let dx = v[0] - c[0], dy = v[1] - c[1], dz = v[2] - c[2]; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
      const o = [c[0] + dx * r, c[1] + dy * r, c[2] + dz * r];
      p.setXYZ(i, o[0], o[1], o[2]); n.setXYZ(i, dx, dy, dz); q[i * 3] = o[order[0]]; q[i * 3 + 1] = o[order[1]]; q[i * 3 + 2] = o[order[2]];
    }
    g.setAttribute("lkp", new T.BufferAttribute(q, 3)); return g;
  }
  /** A cylinder or cone with softened rims. */
  function roundCyl(T, rt, rb, h, seg, bev) {
    const rows = [], b = Math.min(bev, h * .24), bt = Math.min(b, rt * .4), bb = Math.min(b, rb * .4), k = Math.SQRT1_2, sl = Math.atan2(rb - rt, h), sn = Math.sin(sl), sc = Math.cos(sl), y = h / 2;
    rows.push([0, y, 0, 1], [Math.max(0, rt - bt), y, 0, 1]);
    if (bt > .002) rows.push([rt - bt * .29, y - bt * .29, k, k]); else rows.push([rt, y, 0, 1]);
    rows.push([rt, y - bt, sc, sn], [rb, -y + bb, sc, sn]);
    if (bb > .002) rows.push([rb - bb * .29, -y + bb * .29, k, -k]); else rows.push([rb, -y, 0, -1]);
    rows.push([Math.max(0, rb - bb), -y, 0, -1], [0, -y, 0, -1]);
    const P = [], N = [], U = [], I = [], W = seg + 1;
    rows.forEach((o, j) => { for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); P.push(o[0] * s, o[1], o[0] * c); N.push(o[2] * s, o[3], o[2] * c); U.push(i / seg, 1 - j / (rows.length - 1)); } });
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * W + i, c = a + W; I.push(a, c, a + 1, c, c + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
  }

  /* ---------- materials ---------- */
  function glass(m, dark) {
    m.clearcoat = 0; m.roughness = Math.min(m.roughness, .05); m.userData.lk = 1;
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      if (prev) prev(sh, r);
      sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", `
        float lkv = abs(dot(normalize(vViewPosition), normal)), lke = pow(1. - lkv, 1.6);
        vec3 lks = reflectedLight.directSpecular + reflectedLight.indirectSpecular; float lkl = smoothstep(.25, 1.1, max(lks.r, max(lks.g, lks.b)));
        outgoingLight = mix(outgoingLight, ${dark ? "vec3(.62,.72,.88)" : "vec3(.10,.17,.23)"}, lke * .88) + lks * .5;
        diffuseColor.a = clamp(diffuseColor.a * .6 + lke * .95 + lkl * .65, 0., 1.);
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => "lk-glass" + (dark ? 1 : 0); m.needsUpdate = true;
  }
  /** Scales printed in dark ink on glass turn to white ink, so they can be read in the dark room. */
  function inkLight(m) {
    m.userData.ink = 1; m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb = mix(vec3(.86, .9, .96), diffuseColor.rgb, smoothstep(.12, .4, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b))));"); };
    m.customProgramCacheKey = () => "lk-ink"; m.needsUpdate = true;
  }
  /** The bench, table or wall of a lab, and not a long rule or a wooden base. */
  const roomy = p => p.width > 90 && Math.max(p.height || 0, p.depth || 0) >= 50;
  function wood(m) {
    m.userData.lk = 1;
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 lkp; varying vec3 vLk;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLk = lkp;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n#define LKO 3\nvarying vec3 vLk;\n" + NOISE).replace("#include <color_fragment>", `#include <color_fragment>
        { vec2 q = vec2(vLk.x * .16, vLk.y + vLk.z * .7); float wob = lkf(q * vec2(1., .5)) * 2.4; float ring = .5 + .5 * sin((q.y * 1.5 + wob) * 5.); float fib = lkn(vec2(vLk.x * 1.3, q.y * 26.));
          diffuseColor.rgb *= mix(.74, 1.1, ring * .55 + fib * .45); }`);
    };
    m.customProgramCacheKey = () => "lk-wood"; m.needsUpdate = true;
  }

  /** Wall and bench: light falls off away from the work, and the bench gets a fine speckle. */
  function backdrop(m, wall, mid, lite) {
    m.onBeforeCompile = sh => {
      sh.uniforms.lkMid = { value: mid }; sh.uniforms.lkT = mid.tile || (mid.tile = { value: 4 });
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLw;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLw = (modelMatrix * vec4(position, 1.)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n#define LKO 2\nvarying vec3 vLw; uniform vec3 lkMid; uniform float lkT;\n" + NOISE).replace("#include <color_fragment>", `#include <color_fragment>
        { vec3 o = vLw - lkMid; ${wall ? "float k = smoothstep(4., 46., length(vec2(o.x * .8, o.y - 3.))); diffuseColor.rgb *= mix(vec3(1.13, 1.12, 1.1), vec3(.62, .65, .72), k); float ty = vLw.y / lkT, tx = vLw.x / lkT; if (ty < 4.) { vec2 q = vec2(tx + .5 * mod(floor(ty), 2.), ty), f = abs(fract(q) - .5), w = fwidth(q) * 1.2 + .018; float gr = max(smoothstep(.5 - w.x, .5, f.x), smoothstep(.5 - w.y, .5, f.y)); diffuseColor.rgb *= (1.06 + .05 * lkh(floor(q))) * mix(1., .8, gr); } else if (ty < 4.35) diffuseColor.rgb *= .7;" : `float k = smoothstep(6., 52., length(o.xz)); diffuseColor.rgb *= mix(vec3(1.04), vec3(.66, .69, .75), k) * ${lite ? "1." : "(.965 + .07 * lkn(vLw.xz * 5.))"};`} }`);
    };
    m.customProgramCacheKey = () => "lk-back" + (wall ? 1 : 0) + (lite ? "l" : ""); m.needsUpdate = true;
  }

  /* ---------- flame: one upright card that faces the viewer ---------- */
  function flameMat(T) {
    return new T.ShaderMaterial({
      uniforms: { t: { value: 0 }, amt: { value: 0 }, dk: { value: 0 }, op: { value: 1 }, col: { value: new T.Color(1, 0, 0) } },
      vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `precision highp float;
#define LKO 4
varying vec2 u;uniform float t,amt,dk,op;uniform vec3 col;
${NOISE}
void main(){float x=(u.x-.5)*4.,y=u.y*1.4348;if(abs(x)>1.25){discard;}
 vec2 q=vec2(x*2.6,y*3.4-t*2.6);float w1=lkf(q),w2=lkf(q*1.9+vec2(w1*2.2,-t*1.5));
 float sway=(lkn(vec2(1.7,y*1.5-t*1.1))-.48)*.42*y*y+(w1-.48)*.34*pow(y,1.15);float X=x+sway;
 float tip=.80+.16*(lkn(vec2(t*1.7,4.))-.5);float yy=y/tip;
 float w=.155+.17*smoothstep(0.,.32,yy)-.035*yy;w*=pow(max(0.,1.-pow(yy,2.3)),.72);w=max(w,1e-4);
 float d=abs(X)/w;float body=smoothstep(1.,.15,d)*step(yy,1.);float shell=exp(-pow((d-.84)*3.1,2.))*step(yy,1.);
 vec3 blue=vec3(.10,.24,.95)*(body*.34+shell*.72)*(1.-.55*yy)*(.75+.5*w1);
 float hi=.30+.012*sin(t*31.)+.012*(w1-.5),yi=y/hi,wi=.125*pow(max(0.,1.-yi),.62),di=abs(x+sway*.2)/max(wi,1e-4);
 float edge=exp(-pow((di-1.)*(2.2+3.*(1.-yi)),2.))*step(yi,1.)*smoothstep(0.,.06,y),ins=smoothstep(1.,0.,di)*step(yi,1.);
 vec3 cone=vec3(.22,.72,1.)*edge*1.9+vec3(.05,.22,.6)*ins*.5;
 vec3 salt=vec3(0.);float plume=0.;
 if(amt>.01){float ys=(y-.345)/.855,up=step(0.,ys),sw=mix(.05,.30,smoothstep(0.,.42,ys))*pow(max(0.,1.-pow(max(ys,0.),2.1)),.7);
  float Xs=x+sway*1.15+(w2-.5)*.13*smoothstep(0.,.3,ys),ds=abs(Xs)/max(sw,1e-4);plume=smoothstep(1.05,.0,ds)*up*smoothstep(0.,.05,ys);
  float wisps=.42+1.25*smoothstep(.3,.72,w2),tongues=smoothstep(.12,.62,w2+.62*(1.-ys)-.12*ds),hot=smoothstep(.55,.0,ds)*smoothstep(.55,.02,ys)*up;
  salt=col*plume*wisps*tongues*2.5+mix(col,vec3(1.,.93,.86),.55)*hot*1.9*(.8+.4*w2);}
 float halo=exp(-pow(abs(x)*1.75,2.)-pow((y-.6)*1.9,2.));
 vec3 c=blue*(1.-.72*amt*plume)+cone+salt*amt+dk*(col*halo*.13*amt+vec3(.04,.09,.3)*halo*.3);
 c*=smoothstep(0.,.035,y)*smoothstep(1.25,.9,abs(x))*smoothstep(1.43,1.15,y)*op;
 float a=mix(clamp(max(c.r,max(c.g,c.b))*1.25,0.,.92),0.,dk);gl_FragColor=vec4(c,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
      transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor
    });
  }

  /* ---------- the light version for weaker phones ---------- */
  const isGlass = m => m.customProgramCacheKey && m.customProgramCacheKey().startsWith("lk-glass");
  /** Same material object (labs keep changing its colour and opacity), but a far cheaper shader. */
  function liteMat(m, dark) {
    if (m.userData.lite || !(m.isMeshStandardMaterial)) return; m.userData.lite = 1;
    const prev = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : "";
    if (m.transparent && !m.map) {
      const gl = isGlass(m);
      m.onBeforeCompile = sh => {
        sh.fragmentShader = `uniform vec3 diffuse; uniform float opacity; varying vec3 vViewPosition;
#ifndef FLAT_SHADED
varying vec3 vNormal;
#endif
#include <common>
#include <clipping_planes_pars_fragment>
void main() {
  #include <clipping_planes_fragment>
  #ifdef FLAT_SHADED
  vec3 n = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
  #else
  vec3 n = normalize(vNormal);
  #endif
  vec3 v = normalize(vViewPosition); if (dot(n, v) < 0.) n = -n; float nv = dot(n, v), e = 1. - nv;
  ${gl ? `float ed = e * sqrt(e), s = smoothstep(.90, .985, dot(n, normalize(vec3(-.55, .32, .77)))) * .5 + smoothstep(.95, .99, dot(n, normalize(vec3(.72, .2, .66)))) * .28;
  gl_FragColor = vec4(mix(diffuse * .9, ${dark ? "vec3(.55,.65,.80)" : "vec3(.12,.19,.25)"}, ed) + s, clamp(opacity * .6 + ed * .72 + s, 0., 1.));` : `float s = smoothstep(.93, .99, dot(n, normalize(vec3(-.5, .4, .77)))) * .22, l = .80 + .2 * n.y; vec3 c = diffuse * mix(l, l * .52, e * e);
  gl_FragColor = vec4(c + s, clamp(opacity * (1.4 + 1.1 * e * e), 0., 1.));`}
  #include <colorspace_fragment>
}`;
      };
      m.customProgramCacheKey = () => "lite-t" + (gl ? 1 : 0) + (dark ? 1 : 0);
    } else {
      m.onBeforeCompile = (sh, rr) => {
        if (prev) prev(sh, rr);
        // a painted sky in place of the reflection map
        sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", `{ vec3 vd = normalize(vViewPosition), rd = reflect(-vd, normal); float up = dot(rd, viewMatrix[1].xyz * vec3(1.)), sk = mix(.22, 1., smoothstep(-.35, .75, up)) + .7 * smoothstep(.82, .95, up); float fr = pow(1. - max(dot(vd, normal), 0.), 4.);
          outgoingLight += (material.specularColor + fr * .25) * sk * (1. - material.roughness * .75) * ${dark ? ".62" : ".8"}; }
          #include <opaque_fragment>`);
      };
      m.customProgramCacheKey = () => key + "-lite" + (dark ? 1 : 0);
    }
    m.needsUpdate = true;
  }
  /** Join still parts that share a material into one, so the phone draws them in one go. */
  function join(T, G) {
    const by = new Map(); G.children.forEach(o => { if (o.isMesh && !o.isInstancedMesh && !o.material.map) { if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o); } });
    by.forEach((list, mat) => {
      if (list.length < 2) return; const P = [], N = [], I = []; let base = 0; const v = new T.Vector3(), nm = new T.Matrix3();
      list.forEach(o => { o.updateMatrix(); nm.getNormalMatrix(o.matrix); const g = o.geometry, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrix); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); } if (g.index) for (let i = 0; i < g.index.count; i++) I.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(base + i); base += p.count; G.remove(o); g.dispose(); });
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setIndex(I); const m = new T.Mesh(g, mat); m.userData.lkMade = 1; G.add(m);
    });
  }

  /* ---------- the laboratory behind the bench ---------- */
  const CHALK = '"Segoe Print","Chalkboard SE","Dancing Script","Comic Sans MS",cursive';
  function room(T, st, def, dark, dim, mid, lite) {
    const S = st.scene, cam = st.camera, G = new T.Group(); G.name = "lkRoom"; S.add(G);
    const mk = (g, m, x, y, z, to) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.userData.lkMade = 1; (to || G).add(o); return o; };
    const std = (c, o) => { const m = lite ? new T.MeshLambertMaterial({ color: c, map: o && o.map || null }) : new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .6, envMapIntensity: dark ? .35 : .6 }, o)); m.userData.lk = 1; if (dark) m.color.multiplyScalar(dim ? .5 : .62); return m; };
    // find the wall, or build one behind labs that only have a table
    let wall = null, bench = null; S.traverse(m => { const p = m.isMesh && m.geometry.parameters; if (!p || !roomy(p)) return; if (m.geometry.type === "PlaneGeometry" && Math.abs(m.rotation.x) < .1) wall = m; else bench = m; });
    let z = wall ? wall.position.z : -40, y0 = 0;
    if (bench) { const p = bench.geometry.parameters; y0 = p.depth ? bench.position.y + p.height / 2 : bench.position.y; if (!wall) z = bench.position.z - Math.min(p.depth || p.height, 90) / 2 + 2; }
    const wm = std(0xffffff, { roughness: .92 }); if (!wall) { wall = mk(new T.PlaneGeometry(400, 160), wm, 0, y0 + 60, z); wm.color.set(dim ? 0x3a4152 : dark ? 0x566079 : 0xd3d6dd); backdrop(wm, true, mid, lite); wall.receiveShadow = true; }
    else { wall.scale.x = 3; }
    S.background = new T.Color(dim ? 0x181b24 : dark ? 0x242936 : 0xb3b7c0);
    // how much of the wall the first view shows: the board is hung there, whatever the size of the lab
    cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
    const ray = (x, y) => { const v = new T.Vector3(x, y, .5).unproject(cam).sub(cam.position); if (v.z > -.02) return null; return v.multiplyScalar((z - cam.position.z) / v.z).add(cam.position); };
    const c = ray(0, .86), L = ray(-.9, .4), R = ray(.9, .4), far = c ? c.distanceTo(cam.position) : 100, hv = Math.tan(19 * Math.PI / 180) * far;
    const W = Math.max(16, Math.min(hv * 1.7, L && R ? Math.max(Math.abs(R.x - L.x), hv) : 1e9, 110)), H = W * .47, u = W / 60, bx = c ? c.x : 0, top = Math.max(y0 + H + 5 * u, c ? c.y : 40), by = top - H / 2;
    G.position.set(bx, 0, z); mid.tile = mid.tile || { value: 4 }; mid.tile.value = Math.max(1.2, (by - H / 2 - y0) / 4.6 > 1 ? Math.min(3.4 * u, (by - H / 2 - y0) / 4.6) : 2.4 * u);
    // the chalkboard
    const meta = (PX.list || []).find(p => p.id === def.id) || {}, cv = document.createElement("canvas"); cv.width = 1536; cv.height = 722; const g = cv.getContext("2d"), px = lite ? 2 / 3 : 1; if (lite) { cv.width = 1024; cv.height = 482; }
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    const draw = () => {
      const w = 1536, h = 722; g.setTransform(px, 0, 0, px, 0, 0); const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, "#24483d"); bg.addColorStop(.5, "#1d3d34"); bg.addColorStop(1, "#234539"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
      let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      g.save(); if (!lite) g.filter = "blur(26px)"; for (let i = 0; i < 16; i++) { g.strokeStyle = "rgba(225,238,230," + (lite ? .012 + rn() * .014 : .02 + rn() * .045) + ")"; g.lineWidth = 50 + rn() * 80; g.beginPath(); const y = rn() * h, x = rn() * w; g.moveTo(x - 300, y); g.quadraticCurveTo(x, y + rn() * 120 - 60, x + 320, y + rn() * 60); g.stroke(); } g.restore();
      const k = document.createElement("canvas"); k.width = cv.width; k.height = cv.height; const q = k.getContext("2d"); q.scale(px, px); q.textAlign = "center"; q.lineCap = "round";
      q.fillStyle = "#f4f6ee"; let fs = 150; do { q.font = "700 " + fs + "px " + CHALK; fs -= 4; } while (q.measureText("Lumen Practical Lab").width > w * .84); q.fillText("Lumen Practical Lab", w / 2, 205);
      q.strokeStyle = "#f2d98a"; q.lineWidth = 7; q.beginPath(); q.moveTo(w * .2, 262); q.bezierCurveTo(w * .4, 246, w * .6, 276, w * .8, 254); q.stroke();
      const si = getComputedStyle(document.documentElement).getPropertyValue("--px-si") || "'Noto Sans Sinhala',sans-serif";
      q.fillStyle = "#cfe3ff"; q.font = "600 46px " + si; q.fillText(((meta.subj || "") + (meta.no ? "  ·  " + meta.no : "")).trim(), w / 2, 345);
      q.fillStyle = "#f4f6ee"; let ts = 58, lines; do { q.font = "600 " + ts + "px " + si; lines = [""]; (meta.title || "").split(" ").forEach(x => { const l = lines[lines.length - 1]; if (l && q.measureText(l + " " + x).width > w * .82) lines.push(x); else lines[lines.length - 1] = l ? l + " " + x : x; }); ts -= 4; } while (lines.length > 3 && ts > 34); lines.slice(0, 3).forEach((l, i) => q.fillText(l, w / 2, 435 + i * (ts + 26)));
      // little sketches in the corners
      q.strokeStyle = "rgba(244,246,238,.75)"; q.lineWidth = 5; q.beginPath(); q.moveTo(95, 545); q.lineTo(95, 590); q.lineTo(55, 670); q.lineTo(175, 670); q.lineTo(135, 590); q.lineTo(135, 545); q.moveTo(85, 545); q.lineTo(145, 545); q.moveTo(75, 632); q.lineTo(155, 632); q.stroke();
      q.beginPath(); for (let x = 0; x <= 190; x += 4) q[x ? "lineTo" : "moveTo"](w - 235 + x, 625 - Math.sin(x / 190 * Math.PI * 4) * 32); q.stroke(); q.beginPath(); q.moveTo(w - 240, 560); q.lineTo(w - 240, 690); q.moveTo(w - 250, 625); q.lineTo(w - 30, 625); q.stroke();
      q.globalCompositeOperation = "destination-out"; for (let i = 0; i < (lite ? 4500 : 15000); i++) { q.fillStyle = "rgba(0,0,0," + (.15 + rn() * .6) + ")"; q.fillRect(rn() * w, rn() * h, 1 + rn() * 2.4, 1 + rn() * 1.6); }
      g.globalAlpha = .93; g.drawImage(k, 0, 0, w, h); g.globalAlpha = 1; tex.needsUpdate = true; st.invalidate();
    };
    // written once, a moment after the lab has opened, so the board never holds the opening up
    g.fillStyle = "#1d3d34"; g.fillRect(0, 0, cv.width, cv.height); setTimeout(() => { if (st.onFrame) draw(); }, lite ? 420 : 60);
    const bm = std(0xffffff, { map: tex, roughness: .85, envMapIntensity: .15 }); if (dark) bm.color.setScalar(dim ? .55 : .86); mk(new T.PlaneGeometry(W, H), bm, 0, by, .3 * u).receiveShadow = true;
    const fr = std(0x8a5c34, { roughness: .5 }), box = (w, h, d) => roundBox(T, w, h, d, Math.min(w, h, d) * .2), e = 1.5 * u;
    [[W + 2 * e, e, 0, by + H / 2 + e / 2], [W + 2 * e, e, 0, by - H / 2 - e / 2], [e, H, -W / 2 - e / 2, by], [e, H, W / 2 + e / 2, by]].forEach(b => mk(box(b[0], b[1], 1.1 * u), fr, b[2], b[3], .5 * u));
    mk(box(W * .8, .5 * u, 2.4 * u), fr, 0, by - H / 2 - e, 1.4 * u);
    [["#f7f5ee", -12, .2], ["#f3d66a", -9, -.3], ["#f0a6b4", -6.4, .1], ["#a9cff2", 9, .25]].forEach(k => { const s = mk(new T.CylinderGeometry(.3 * u, .3 * u, 2 * u, 12), std(new T.Color(k[0])), k[1] * u, by - H / 2 - e + .55 * u, 1.8 * u); s.rotation.set(0, k[2], Math.PI / 2); });
    mk(box(4.4 * u, .9 * u, 1.5 * u), std(0xc9a06a), 15 * u, by - H / 2 - e + 1.05 * u, 1.6 * u); mk(box(4.4 * u, .6 * u, 1.55 * u), std(0x33373f), 15 * u, by - H / 2 - e + .5 * u, 1.6 * u);
    // shelves of reagent bottles on both sides of the board
    const bottle = new T.LatheGeometry([[0, 0], [1.25, 0], [1.4, .15], [1.4, 3], [1.2, 3.5], [.55, 3.95], [.5, 4.7], [.62, 4.75]].map(p => new T.Vector2(p[0] * u, p[1] * u)), 22), cap = new T.CylinderGeometry(.66 * u, .66 * u, .8 * u, 16), lab = new T.CylinderGeometry(1.43 * u, 1.43 * u, 1.6 * u, 14, 1, true, -1, 2);
    const ST = 2, NB = 6, n = ST * NB * 2, bI = new T.InstancedMesh(bottle, std(0xffffff, { roughness: .16, envMapIntensity: dark ? .7 : 1 }), n), cI = new T.InstancedMesh(cap, std(0x23262d), n), lI = new T.InstancedMesh(lab, std(0xf2efe6, { roughness: .8 }), n), M4 = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), Sc = new T.Vector3(), col = new T.Color(), tone = [0x7a3b12, 0x8a4a18, 0xbfd3d8, 0x1f4a9a, 0x7a3b12, 0x2f6b4a, 0xd9dfe2];
    let i = 0; const sw = 22 * u; [-1, 1].forEach(s => { const x0 = s * (W / 2 + 17 * u); for (let r = 0; r < ST; r++) { const y = by - H / 2 + 1.5 * u + r * 10.5 * u; mk(box(sw, .7 * u, 4.6 * u), fr, x0, y, 2.4 * u); [-1, 1].forEach(k => mk(box(.5 * u, 2 * u, 3.4 * u), fr, x0 + k * sw * .4, y - 1.2 * u, 1.8 * u)); for (let b = 0; b < NB; b++, i++) { const sc = .82 + ((i * 37) % 10) / 28; P.set(x0 + (b - (NB - 1) / 2) * 3.5 * u, y + .35 * u, 2.6 * u); Sc.setScalar(sc); Q.setFromAxisAngle(new T.Vector3(0, 1, 0), ((i * 53) % 7 - 3) * .12); bI.setMatrixAt(i, M4.compose(P, Q, Sc)); bI.setColorAt(i, col.set(tone[(i * 5 + 2) % tone.length])); P.y += 1.75 * u * sc; lI.setMatrixAt(i, M4.compose(P, Q, Sc)); P.y += 3.3 * u * sc; cI.setMatrixAt(i, M4.compose(P, Q, Sc)); } } });
    [bI, cI, lI].forEach(o => { o.userData.lkMade = 1; o.frustumCulled = false; G.add(o); });
    // a wall clock that tells the time
    const cc = document.createElement("canvas"); cc.width = cc.height = 256; { const q = cc.getContext("2d"); q.fillStyle = "#f6f4ec"; q.fillRect(0, 0, 256, 256); q.translate(128, 128); q.fillStyle = q.strokeStyle = "#1c1f26"; for (let k = 0; k < 60; k++) { q.save(); q.rotate(k * Math.PI / 30); q.fillRect(-1.5, -118, k % 5 ? 2 : 5, k % 5 ? 8 : 16); q.restore(); } q.font = "700 30px system-ui,sans-serif"; q.textAlign = "center"; q.textBaseline = "middle"; for (let k = 1; k <= 12; k++) q.fillText(String(k), Math.sin(k * Math.PI / 6) * 86, -Math.cos(k * Math.PI / 6) * 86); }
    const ct = new T.CanvasTexture(cc); ct.colorSpace = T.SRGBColorSpace; const ck = new T.Group(); ck.position.set(W / 2 + 17 * u, by + H / 2 + 1 * u, .4 * u); G.add(ck);
    mk(new T.CircleGeometry(3.6 * u, 40), std(0xffffff, { map: ct }), 0, 0, .1 * u, ck); mk(new T.TorusGeometry(3.7 * u, .35 * u, 10, 48), std(0x2b2f38, { roughness: .35 }), 0, 0, .1 * u, ck);
    const hand = (l, w) => { const h = new T.PlaneGeometry(w * u, l * u); h.translate(0, l * u * .42, 0); return mk(h, std(0x14161b), 0, 0, .2 * u, ck); }, hh = hand(2, .32), mh = hand(3, .2); mh.position.z = .24 * u;
    // brass gas taps along the back of the bench
    const brass = std(0xc79a45, { metalness: .85, roughness: .3, envMapIntensity: .9 }); [-26, 26].forEach(x => { mk(new T.CylinderGeometry(.45 * u, .8 * u, 3.4 * u, 18), brass, x * u, y0 + 1.7 * u, 2 * u); const n = mk(new T.CylinderGeometry(.22 * u, .32 * u, 2.6 * u, 14), brass, x * u, y0 + 3 * u, 3.1 * u); n.rotation.x = Math.PI / 2 - .35; mk(box(2 * u, .3 * u, .4 * u), std(0xe0b72c), x * u, y0 + 3.7 * u, 2 * u); });
    join(T, G); G.children.forEach(o => { if (o.isMesh) o.receiveShadow = !lite; }); G.updateMatrixWorld(true); G.traverse(o => { if (o !== hh && o !== mh) o.matrixAutoUpdate = false; });
    return () => { const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60; mh.rotation.z = -m * Math.PI / 30; hh.rotation.z = -(d.getHours() % 12 + m / 60) * Math.PI / 6; };
  }
  const DARK = { flame10: 1, cathode1: 1 };                    // these are watched in a dimmed room, as in a real laboratory
  const TIER = "px-look-tier";
  PX.look = function (st, def) {
    const T = st.THREE, S = st.scene, R = st.renderer, dim = !!DARK[def.id], attr = document.documentElement.dataset.theme, dark = dim || (attr ? attr === "dark" : matchMedia("(prefers-color-scheme: dark)").matches), phone = matchMedia("(pointer:coarse)").matches;
    let tier = 0;                                                 // see the quality steps below
    const cache = new Map(), flames = [], small = new T.Vector3(), hsl = {};
    const cached = (k, make) => { let g = cache.get(k); if (!g) { g = make(); cache.set(k, g); } return g; };
    const mid = new T.Vector3(1e9, 0, 0);                       // what the camera looks at
    const f3 = x => x.toFixed(3), scaled = m => Math.abs(m.scale.x - 1) + Math.abs(m.scale.y - 1) + Math.abs(m.scale.z - 1) > .001 && !(m.scale.x === m.scale.y && m.scale.y === m.scale.z);
    const segs = r => tier >= 2 ? (r < .08 ? 8 : r < .25 ? 12 : r < .7 ? 18 : r < 2 ? 28 : 40) : r < .08 ? 10 : r < .25 ? 16 : r < .7 ? 26 : r < 2 ? 40 : 56;

    function shape(m) {
      const g = m.geometry, p = g.parameters; if (!p || Array.isArray(m.material) || m.isInstancedMesh) return null;
      const mt = m.material, map = mt.map, soft = !mt.transparent && !map && !scaled(m) && !mt.isMeshBasicMaterial;
      switch (g.type) {
        case "BoxGeometry": {
          const a = Math.min(p.width, p.height, p.depth); if (!soft || a < .05 || roomy(p) || p.widthSegments > 1 || p.heightSegments > 1 || p.depthSegments > 1) return null;
          const r = Math.min(a * .16, .16); return cached("b" + [p.width, p.height, p.depth].map(f3), () => roundBox(T, p.width, p.height, p.depth, r));
        }
        case "ConeGeometry": case "CylinderGeometry": {
          const rt = g.type === "ConeGeometry" ? 0 : p.radiusTop, rb = g.type === "ConeGeometry" ? p.radius : p.radiusBottom, r = Math.max(rt, rb);
          if (p.radialSegments < 8 && r > .3 || p.heightSegments > 1) return null;
          const n = Math.max(p.radialSegments, segs(r)), full = Math.abs(p.thetaLength - Math.PI * 2) < 1e-6;
          if (soft && full && !p.openEnded && r > .05) return cached("c" + [rt, rb, p.height, n].map(f3), () => roundCyl(T, rt, rb, p.height, n, Math.min(r * .12, .14)));
          return n === p.radialSegments ? null : cached("C" + [rt, rb, p.height, n, +p.openEnded, p.thetaStart, p.thetaLength].map(f3), () => new T.CylinderGeometry(rt, rb, p.height, n, 1, p.openEnded, p.thetaStart, p.thetaLength));
        }
        case "SphereGeometry": {
          const n = Math.max(p.widthSegments, segs(p.radius)), k = Math.max(p.heightSegments, Math.round(n * .55 * Math.max(.3, p.thetaLength / Math.PI)));
          return n === p.widthSegments && k === p.heightSegments ? null : cached("s" + [p.radius, n, k, p.phiStart, p.phiLength, p.thetaStart, p.thetaLength].map(f3), () => new T.SphereGeometry(p.radius, n, k, p.phiStart, p.phiLength, p.thetaStart, p.thetaLength));
        }
        case "TorusGeometry": {
          const n = Math.max(p.tubularSegments, Math.round(segs(p.radius) * 1.3)), k = Math.max(p.radialSegments, p.tube < .1 ? 8 : 14);
          return cached("t" + [p.radius, p.tube, k, n, p.arc].map(f3), () => new T.TorusGeometry(p.radius, p.tube, k, n, p.arc));
        }
        case "LatheGeometry": { const l = lathe(m, p); if (l) return l; } return p.segments >= 56 || p.segments < 8 ? null : new T.LatheGeometry(p.points, 56, p.phiStart, p.phiLength);
        case "DodecahedronGeometry": return soft ? pebble(p.radius) : null;
        case "CircleGeometry": return p.segments >= 48 || p.segments < 12 ? null : new T.CircleGeometry(p.radius, 56, p.thetaStart, p.thetaLength);
        case "TubeGeometry": return p.radialSegments >= 10 || p.radius < .06 ? null : new T.TubeGeometry(p.path, p.tubularSegments, p.radius, 10, p.closed);
      }
      return null;
    }
    /** A river pebble in place of a faceted stone. */
    const pebble = r => cached("p" + f3(r), () => { const g = new T.IcosahedronGeometry(r, 3), p = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const u = v.clone().divideScalar(r), n = Math.sin(u.x * 3.4 + 1) * Math.cos(u.y * 3.9) + .5 * Math.sin(u.z * 6 + 2) * Math.cos(u.x * 5); v.multiplyScalar(1 + n * .1); p.setXYZ(i, v.x * 1.12, v.y * .86, v.z); const l = u.clone(); g.attributes.normal.setXYZ(i, l.x, l.y, l.z); } return g; });

    function flameFor(m) {
      const p = m.geometry.parameters, salt = Math.abs(p.radius - 1.6) < .01 && dim;
      m.layers.set(7); if (p.radius < .85 || (dim && !salt && Math.abs(p.radius - .9) < .01 && p.height > 4)) return;
      if (dim && !salt) return;                                // flame10 has one flame: the salt's cone drives it
      const k = salt ? 1 : p.height * 1.62 / 9.2, q = new T.Mesh(new T.PlaneGeometry(18, 16.5), flameMat(T)), H = 16.5 * k;
      q.scale.setScalar(k); q.renderOrder = 20; const warm = !salt && m.material.color.r > m.material.color.b;      // a burning strip has a yellow flame, not a gas one
      q.userData.warm = warm; q.userData.lkMade = 1; q.visible = false; q.material.uniforms.dk.value = dark ? 1 : 0;
      (salt ? S : m.parent).add(q); q.position.copy(salt ? new T.Vector3(0, 6.78, 0) : m.position); q.position.y += salt ? H / 2 : H / 2 - p.height / 2;
      const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, wq = new T.Quaternion(), e = new T.Euler();
      flames.push(time => {
        const on = seen(m); q.visible = on; if (!on) return false;
        const u = q.material.uniforms; u.t.value = time; if (warm) { u.amt.value = 1; u.col.value.setRGB(1, .42, .06); } if (!salt) u.op.value = Math.min(1, m.material.opacity / .7);
        if (salt) { u.amt.value = Math.min(1, m.material.opacity / .75); const c = u.col.value.copy(m.material.color), x = Math.max(c.r, c.g, c.b) || 1; c.multiplyScalar(1 / x); }
        q.getWorldPosition(small); const a = Math.atan2(st.camera.position.x - small.x, st.camera.position.z - small.z);
        q.parent.getWorldQuaternion(wq).invert(); q.quaternion.setFromEuler(e.set(0, a, 0)).premultiply(wq); return true;
      });
    }

    /* ---------- extra parts for the common apparatus, found by its shape ---------- */
    const M = {}, matOf = (k, o) => M[k] || (M[k] = Object.assign(new T.MeshStandardMaterial(o), { userData: { lk: 1 } }));
    const steel = () => matOf("steel", { color: 0xaab2bb, metalness: .9, roughness: .24, envMapIntensity: 1.2 }), brass = () => matOf("brass", { color: 0xc9983f, metalness: .92, roughness: .26, envMapIntensity: 1.2 });
    const black = () => matOf("black", { color: 0x15171b, roughness: .55 }), rubber = () => matOf("rubber", { color: 0x7a2f22, roughness: .72 }), iron = () => matOf("iron", { color: 0x2b3038, metalness: .45, roughness: .42 });
    const put = (to, g, m, x, y, z) => { const o = new T.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.userData.lkMade = 1; o.castShadow = o.receiveShadow = !m.transparent; to.add(o); return o; };
    const V = (x, y) => new T.Vector2(x, y), near = (a, b, e) => Math.abs(a - b) < e, A = new T.Vector3(), B = new T.Vector3();
    const knurl = (r, h, n) => cached("k" + [r, h, n].map(f3), () => { const s = new T.Shape(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, q = i % 2 ? r * .93 : r; s[i ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q); } const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, -h / 2, 0); return g; });
    let gauzeTex = null; const rods = [], bars = [], racks = [], held = [];
    function gauze() {
      if (gauzeTex) return gauzeTex; const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d");
      x.fillStyle = "#6f757c"; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 512; i += 8) { x.fillStyle = "#c3c8cd"; x.fillRect(i, 0, 3, 512); x.fillStyle = "#a9afb6"; x.fillRect(0, i, 512, 3); x.fillStyle = "#3e444b"; x.fillRect(i + 5, 0, 2, 512); x.fillRect(0, i + 5, 512, 2); }
      const g = x.createRadialGradient(256, 256, 40, 256, 256, 170); g.addColorStop(0, "#f3efe6"); g.addColorStop(.94, "#e4dfd3"); g.addColorStop(1, "rgba(228,223,211,0)"); x.fillStyle = g; x.beginPath(); x.arc(256, 256, 172, 0, 7); x.fill();
      gauzeTex = new T.CanvasTexture(c); gauzeTex.colorSpace = T.SRGBColorSpace; gauzeTex.anisotropy = 4; return gauzeTex;
    }
    function burnerParts(m, r, h) {
      const p = m.parent, x = m.position.x, z = m.position.z, y0 = m.position.y - h / 2, R0 = r * 1.18;
      put(p, cached("bc" + f3(r), () => new T.LatheGeometry([V(r * 2.5, 0), V(r * 2.35, r * .22), V(r * 1.7, r * .42), V(r * 1.45, r * .8), V(r * 1.3, r * 1)], 40)), iron(), x, y0 - .02, z);
      put(p, knurl(R0 * 1.12, r * 1.5, 26), brass(), x, y0 + r * 2.1, z);                                             // the air collar
      const hole = put(p, cached("bh" + f3(r), () => new T.CylinderGeometry(r * .34, r * .34, .06, 20)), black(), x, y0 + r * 2.1, z + R0 * 1.13); hole.rotation.x = Math.PI / 2;
      put(p, cached("bl" + f3(r), () => new T.TorusGeometry(r * 1.02, r * .13, 10, 36)), steel(), x, m.position.y + h / 2, z).rotation.x = Math.PI / 2;
      const inlet = put(p, cached("bi" + f3(r), () => new T.CylinderGeometry(r * .3, r * .36, r * 2.6, 16)), brass(), x + r * 2.2, y0 + r * .5, z - r * .3); inlet.rotation.z = Math.PI / 2;
      const a = r * 3.3, w = r * .46, c = new T.CatmullRomCurve3([new T.Vector3(a, r * .5, -r * .3), new T.Vector3(a + 1.4, .02 + w - (y0 > .9 ? .4 : 0), -r * .5), new T.Vector3(a + 2.2, w - y0, -3.4), new T.Vector3(a + .4, w - y0, -7), new T.Vector3(a + 2.4, w - y0, -12)]);
      put(p, new T.TubeGeometry(c, 44, w, 10), rubber(), x, y0, z);
    }
    function lathe(m, p) {                                       // a bead round the rim; a pouring lip and marks on beakers
      const q = p.points, n = q.length; if (n < 4 || p.phiLength < 6.28) return null;
      const e = q[n - 1], b = q[n - 2], fl = e.x - b.x, up = e.y - b.y; if (!(fl > .05 && fl < .4 && up > .02 && up < .45) || !m.material.transparent) return null;
      const r = b.x, pts = q.slice(0, n - 1).map(v => v.clone()), w = Math.min(.16, r * .1); pts[n - 2].y -= w;
      for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI * 1.35; pts.push(V(r + w * .9 + Math.cos(a) * w, e.y - w + Math.sin(a) * w)); }
      const g = new T.LatheGeometry(pts, 60), beak = n === 5 && r > 2 && e.y / r < 3.6 && q[0].x === 0;
      if (beak) {
        const P = g.attributes.position, H = e.y, lo = H - Math.min(1.5, H * .2);
        for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), rr = Math.hypot(x, z); if (y < H - w * 2.4 || rr < r * .8) continue; const a = Math.atan2(z, x), k = Math.exp(-Math.pow(a / .2, 2)); if (k > .01) { P.setXYZ(i, x + k * r * .17, y + k * w * .5, z * (1 - k * .15)); } }
        g.computeVertexNormals();
      }
      g.parameters = { segments: 60, points: pts }; return g;
    }
    function enrich(m, g, p) {
      const mt = m.material, solid = mt.isMeshStandardMaterial && !mt.transparent;
      if (g.type === "CylinderGeometry") {
        const rt = p.radiusTop, rb = p.radiusBottom, h = p.height, upright = Math.abs(m.rotation.x) + Math.abs(m.rotation.z) < .01;
        if (solid && upright && ((near(rt, .7, .01) && near(rb, .8, .01) && near(h, 6, .1)) || (near(rt, .9, .01) && near(rb, 1, .01) && near(h, 9, .1)))) burnerParts(m, rt, h);
        else if (solid && upright && mt.metalness > .4 && near(rt, rb, .01) && rt > .3 && rt < .75 && h > 20 && !scaled(m)) {
          rods.push({ m, r: rt, h }); const y = m.position.y;
          put(m.parent, cached("rs" + f3(rt), () => new T.LatheGeometry([V(rt * 2.7, 0), V(rt * 2.6, .16), V(rt * 1.9, .34), V(rt * 1.75, 1.1), V(rt * 1.5, 1.24), V(rt, 1.26)], 32)), iron(), m.position.x, y - h / 2 + .78, m.position.z);
          put(m.parent, cached("rc" + f3(rt), () => new T.SphereGeometry(rt * 1.02, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2)), steel(), m.position.x, y + h / 2, m.position.z);
        } else if (solid && !mt.map && near(rt, rb, .01) && rt >= .85 && rt <= 1.05 && h >= 9 && h <= 10 && mt.color.r < .1) {      // the barrel of a travelling microscope
          const s = near(m.rotation.z, Math.PI / 2, .01) ? 1 : -1, e = h / 2, L = (k, pts, mat) => put(m, cached(k + s + f3(h), () => new T.LatheGeometry((s > 0 ? pts : pts.slice().reverse()).map(q => V(q[1], q[0] * s)), 48)), mat);
          m.layers.set(7); L("so", [[e - 2, .8], [e - 1.6, .68], [e - .9, .62], [e - .6, .42], [e, .34], [e, 0]].reverse(), brass()); L("sb", [[-e + 1.6, 0], [-e + 1.6, 1], [e - 2.1, 1], [e - 2, .8]].reverse(), black());
          L("se", [[-e, 0], [-e + .1, .75], [-e, .95], [-e + .1, 1.12], [-e + .7, 1.12], [-e + .8, .86], [-e + 1.7, .86]].reverse(), brass()); L("sr", [[.5, 1], [.5, 1.13], [1.3, 1.13], [1.3, 1]].reverse(), brass());
          if (s > 0) { put(m, cached("sc", () => roundBox(T, 2.6, 2.5, 2.6, .2)), black(), 0, -e, 0); const k = put(m, cached("sk", () => new T.CylinderGeometry(.75, .75, .7, 16)), brass(), 0, -e, 1.6); k.rotation.x = Math.PI / 2; }
        } else if (mt.transparent && upright && rt < 2.4 && h > 4) held.push({ m, r: rt });
      } else if (g.type === "BoxGeometry") {
        const w = p.width, h = p.height, d = p.depth;
        if (solid && near(h, .2, .01) && near(w, d, .01) && w >= 9 && w <= 15 && !mt.map) { const c = mt.clone(); c.map = gauze(); c.color.set(0xffffff); c.metalness = .25; c.roughness = .7; c.userData = { lk: 1 }; m.material = c; }
        else if (solid && mt.metalness > .4 && h <= .85 && Math.min(w, d) <= .85 && Math.max(w, d) >= 3.5 && Math.max(w, d) <= 16) bars.push({ m, w, d, h });
        else if (solid && near(w, d, .01) && w >= 1.3 && w <= 1.7 && h >= 20) {                                               // its upright: an engraved scale, a cap and a foot
          const c = document.createElement("canvas"); c.width = 64; c.height = 1024; const x = c.getContext("2d"), n = Math.round(h * 10); x.fillStyle = "#d9dde2"; x.fillRect(0, 0, 64, 1024); x.fillStyle = "#111";
          for (let k = 0; k <= n; k++) { const y = 1018 - k * 1012 / n; x.fillRect(0, y, k % 10 === 0 ? 34 : k % 5 === 0 ? 25 : 16, 2); if (k % 10 === 0) { x.font = "bold 20px sans-serif"; x.fillText(String(k / 10), 37, y + 7); } }
          const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; put(m, new T.PlaneGeometry(w * .8, h - 1), matOf("scale" + f3(h), { map: tx, roughness: .45, metalness: .3 }), 0, 0, d / 2 + .02);
          put(m, cached("uc" + f3(w), () => roundBox(T, w + .5, .5, d + .5, .12)), black(), 0, h / 2, 0);
        } else if (near(h, .5, .01) && near(d, 4.6, .01)) racks.push({ m, w });
        else if (solid && near(w, 12, .1) && h > 2 && h < 2.6 && d >= 10 && d <= 11) {                                   // a top-pan balance
          [-4.4, 4.4].forEach(x => { const b = put(m, cached("bb", () => new T.CylinderGeometry(.5, .5, .16, 28)), x < 0 ? matOf("green", { color: 0x2f9e6e, roughness: .45 }) : iron(), x, h / 2 - .3, d / 2 + .02); b.rotation.x = Math.PI / 2; });
          put(m, cached("bs", () => new T.CylinderGeometry(1.5, 1.8, .5, 32)), iron(), 0, h / 2 - .14, 0); put(m, cached("br", () => new T.TorusGeometry(4.25, .09, 8, 64)), steel(), 0, h / 2 + .34, 0).rotation.x = Math.PI / 2;
          [[-5, -4], [5, -4], [-5, 4], [5, 4]].forEach(q => put(m, cached("bf", () => new T.CylinderGeometry(.5, .6, .14, 20)), black(), q[0], -h / 2 + .06, q[1]));
        }
      } else if (g.type === "LatheGeometry" && mt.transparent && p.points.length) held.push({ m, r: p.points[p.points.length >> 1].x, tube: 1 });
    }
    function joinUp() {                                          // clamps on their rods, and holes in the test-tube racks
      S.updateMatrixWorld(true);
      bars.splice(0).forEach(b => {
        const alongX = b.w > b.d, L = Math.max(b.w, b.d); b.m.getWorldPosition(A);
        const rod = rods.find(o => { o.m.getWorldPosition(B); const l = b.m.worldToLocal(B.clone().setY(A.y)), t = alongX ? l.x : l.z, n = alongX ? l.z : l.x; return Math.abs(n) < 1.3 && Math.abs(t) < L / 2 + 1 && Math.abs(t) > L / 2 - 2.6 && Math.abs(A.y - B.y) < o.h / 2; });
        if (!rod) return; rod.m.getWorldPosition(B); const l = b.m.worldToLocal(B.clone().setY(A.y)), s = Math.sign(alongX ? l.x : l.z), R0 = rod.r;
        put(b.m, cached("ch" + f3(R0), () => roundBox(T, R0 * 4.2, 1.7, R0 * 4.2, .18)), iron(), l.x, 0, l.z);
        const sc = put(b.m, cached("cs", () => new T.CylinderGeometry(.16, .16, 1.5, 14)), steel(), l.x + (alongX ? 0 : R0 * 2.8), 0, l.z + (alongX ? R0 * 2.8 : 0)), kn = put(b.m, knurl(.5, .4, 14), brass(), l.x + (alongX ? 0 : R0 * 2.8 + .8), 0, l.z + (alongX ? R0 * 2.8 + .8 : 0));
        [sc, kn].forEach(o => { o.rotation[alongX ? "x" : "z"] = Math.PI / 2; });
        const end = new T.Vector3(alongX ? -s * L / 2 : 0, 0, alongX ? 0 : -s * L / 2), wEnd = b.m.localToWorld(end.clone());
        const tb = held.find(o => { o.m.getWorldPosition(B); return o.r < 2.4 && Math.hypot(B.x - wEnd.x, B.z - wEnd.z) < o.r + 1.6; }); if (!tb) return;
        tb.m.getWorldPosition(B); const c = b.m.worldToLocal(B.setY(wEnd.y)), r = tb.r + .16;
        const ring = put(b.m, cached("cr" + f3(r), () => { const q = new T.Shape(); q.absarc(0, 0, r + .2, .35, Math.PI * 2 - .35); q.absarc(0, 0, r, Math.PI * 2 - .35, .35, true); const e = new T.ExtrudeGeometry(q, { depth: .7, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2, curveSegments: 40 }); e.rotateX(-Math.PI / 2); e.translate(0, -.35, 0); return e; }), iron(), c.x, 0, c.z);
        ring.rotation.y = alongX ? 0 : Math.PI / 2;
      });
      racks.splice(0).forEach(k => {
        k.m.getWorldPosition(A); held.forEach(o => { if (!o.tube || o.r > 1.4) return; o.m.getWorldPosition(B); if (Math.abs(B.x - A.x) > k.w / 2 || Math.abs(B.z - A.z) > 1.6) return;
          const h = put(k.m, cached("rh" + f3(o.r), () => new T.RingGeometry(o.r + .02, o.r + .34, 40)), matOf("hole", { color: 0x4a2f18, roughness: .9 }), B.x - A.x, .262, B.z - A.z); h.rotation.x = -Math.PI / 2; h.castShadow = false; });
      });
    }

    function polish() {
      const list = []; S.traverse(m => { if (m.isMesh) list.push(m); });
      for (const m of list) {
        const u = m.userData; if (u.lkMade || u.lkOff) continue;
        if (u.lkG === m.geometry) { if (u.lkO && scaled(m)) { m.geometry = u.lkO; u.lkOff = 1; } continue; }
        let mt = m.material; const g = m.geometry; if (!mt || !g) continue;
        if ((u.lkN = (u.lkN || 0) + 1) > 4) { u.lkOff = 1; continue; }     // a part that keeps changing its shape looks after itself
        if (g.type === "ConeGeometry" && mt.isMeshBasicMaterial && mt.transparent && (mt.blending === T.AdditiveBlending || dim)) { flameFor(m); u.lkOff = 1; continue; }
        const first = u.lkN === 1; if (first && g.parameters && !Array.isArray(mt)) enrich(m, g, g.parameters);
        if (mt.transparent && mt.side === T.DoubleSide) mt.forceSinglePass = true;                              // otherwise three.js draws it twice and rebuilds it every frame
        const n = shape(m); u.lkO = n ? g : null; if (n) m.geometry = n; u.lkG = m.geometry; mt = m.material;
        if (Array.isArray(mt)) { m.castShadow = m.receiveShadow = true; continue; }
        if (dark && mt.isMeshBasicMaterial && mt.transparent && mt.map && !mt.userData.ink && Math.abs(m.rotation.x) < .1) inkLight(mt);
        if (mt.isMeshBasicMaterial || mt.isShaderMaterial) continue;
        const p = g.parameters || {}, big = roomy(p), c = mt.color;
        if (mt.isMeshStandardMaterial) { m.castShadow = !mt.transparent && !big; m.receiveShadow = !mt.transparent; }
        if (big && !mt.userData.lk) {
          mt.userData.lk = 1; mt.envMapIntensity = dark ? .22 : .42; const wall = g.type === "PlaneGeometry" && Math.abs(m.rotation.x) < .1;
          if (wall) mt.color.set(dim ? 0x3a4152 : dark ? 0x566079 : 0xd3d6dd); else if (dim) mt.color.set(mt.map ? 0x4a4f5b : 0x3a3f4a); else mt.color.multiplyScalar(dark ? .36 : mt.map ? .8 : .74);
          if (tier >= 2 && !mt.isMeshLambertMaterial) { const o = mt; mt = m.material = new T.MeshLambertMaterial({ color: o.color, map: o.map }); mt.userData.lk = 1; }
          backdrop(mt, wall, mid, tier >= 2);
        }
        if (dark && !big && !mt.transparent && !mt.map && !mt.userData.lk && Math.max(c.r, c.g, c.b) < .06 && Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) < .03) { c.lerp(new T.Color(0x6a7282), .32); }       // black parts must stay visible in the dark room
        if (mt.userData.lk) continue;
        if (mt.isMeshStandardMaterial && mt.transparent) {
          const key = mt.customProgramCacheKey && mt.customProgramCacheKey(); mt.clearcoat = 0;
          if (key !== "lumen-liquid" && !mt.map && mt.roughness < .3 && mt.opacity < .75 && Math.min(c.r, c.g, c.b) > .5 && !mt.transmission && /Cylinder|Lathe|Sphere|Tube|Torus/.test(g.type)) glass(mt, dark);
          continue;
        }
        if (mt.isMeshStandardMaterial && !mt.transparent) {
          mt.userData.lk = 1;
          if (mt.metalness > .55) { mt.roughness = Math.max(.17, mt.roughness * .78); mt.envMapIntensity = 1.2; continue; }
          c.getHSL(hsl, T.SRGBColorSpace);
          if (!mt.map && g.type === "BoxGeometry" && mt.roughness >= .5 && hsl.h > .04 && hsl.h < .125 && hsl.s > .2 && hsl.l > .14 && hsl.l < .72) { if (m.geometry.attributes.lkp) wood(mt); else mt.userData.lk = 0; }
        }
      }
      if (bars.length || racks.length) joinUp();
      if (tier >= 2) { S.environment = null; S.traverse(m => { if (m.isMesh && !Array.isArray(m.material)) liteMat(m.material, dark); else if (m.isMesh) m.material.forEach(x => liteMat(x, dark)); }); if (key) { key.intensity = dim ? 1.9 : dark ? 2.3 : 2; if (hemi) hemi.intensity = dim ? 1.15 : dark ? 1.1 : 1.25; } }
    }

    // one shadow-casting key light, fitted to what the camera looks at
    const key = S.children.find(o => o.isDirectionalLight), hemi = S.children.find(o => o.isHemisphereLight);
    if (key) {
      R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; key.castShadow = true; S.add(key.target);
      key.shadow.mapSize.setScalar(phone ? 1024 : 2048); key.shadow.bias = -.0005; key.shadow.normalBias = .05; key.shadow.radius = 3;
      key.intensity = dim ? 1.15 : dark ? 2 : 1.75; if (hemi) hemi.intensity = dim ? .34 : dark ? .4 : .32;
    }
    let half = 0;
    function fitLight() {
      if (!key) return; const o = st.orbit, h = Math.min(44, Math.max(9, o.dist * .62));
      if (Math.abs(h - half) < half * .18 && mid.distanceTo(o.target) < half * .2) return;
      half = h; mid.copy(o.target); key.target.position.copy(mid); key.position.set(mid.x - 16, mid.y + 34, mid.z + 20); key.target.updateMatrixWorld();
      const c = key.shadow.camera; c.left = c.bottom = -h; c.right = c.top = h; c.near = 1; c.far = 110; c.updateProjectionMatrix();
    }

    // quality steps: 0 full, 1 shadows every third frame, 2 the light version, 3 also less sharp, with shadows only when the scene settles
    let ema = 16, slow = 0, n = 0, since = 1e9, time = 0;
    try { tier = Math.min(3, +localStorage.getItem(TIER) || (phone && (navigator.deviceMemory || 4) < 4 ? 2 : 0)); } catch (e) {}
    const useTier = () => { R.shadowMap.autoUpdate = tier < 1; R.shadowMap.needsUpdate = true; st.setDpr(tier < 2 ? 2 : tier < 3 ? 1.75 : 1.4); };
    mid.copy(st.orbit.target); mid.x += .001; let clock = null; try { clock = room(T, st, def, dark, dim, mid, tier >= 2); } catch (e) { console.error(e); } polish(); useTier();
    let idle = 0, settled = false;
    st.onFrame = (dt, moving) => {
      time += dt / 1000; since += dt; n++;
      if (since > 450) { since = 0; polish(); if (clock) clock(); }
      fitLight();
      let burning = false; flames.forEach(f => { burning = f(time) || burning; });
      if (tier >= 1 && (tier < 3 ? n % 3 === 0 : !moving || n % 12 === 0)) R.shadowMap.needsUpdate = true;
      if (moving) { ema += (dt - ema) * .06; slow = ema > 25 ? slow + 1 : 0; if (slow > 45 && tier < 3) { tier++; slow = 0; ema = 20; useTier(); if (tier === 2) polish(); try { localStorage.setItem(TIER, tier); } catch (e) {} } }
      // a burning flame keeps moving at 30 frames a second even when nothing else does
      if (burning && !moving && !idle) idle = setTimeout(() => { idle = 0; st.invalidate(); }, 32);
      // once everything is still: one last pass for parts that were added late, with a fresh shadow
      else if (!moving && !burning) { if (settled) settled = false; else if (!idle) idle = setTimeout(() => { idle = 0; settled = true; since = 1e9; R.shadowMap.needsUpdate = true; st.invalidate(); }, 300); }
    };
    st.offLook = () => { clearTimeout(idle); st.onFrame = null; cache.forEach(g => g.dispose()); Object.values(M).forEach(m => m.dispose()); if (gauzeTex) gauzeTex.dispose(); };
    st.lookTier = () => tier;
    st.invalidate();
  };
})();
