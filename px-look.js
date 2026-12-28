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
      uniforms: { gas: { value: 1 }, t: { value: 0 }, amt: { value: 0 }, dk: { value: 0 }, op: { value: 1 }, col: { value: new T.Color(1, 0, 0) } },
      vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `precision highp float;
#define LKO 4
varying vec2 u;uniform float t,amt,dk,op,gas;uniform vec3 col;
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
 if(amt>.01){float o0=mix(.03,.345,gas),ys=(y-o0)/(1.2-o0),up=step(0.,ys),sw=mix(.05,.30,smoothstep(0.,.42,ys))*pow(max(0.,1.-pow(max(ys,0.),2.1)),.7);
  float Xs=x+sway*1.15+(w2-.5)*.13*smoothstep(0.,.3,ys),ds=abs(Xs)/max(sw,1e-4);plume=smoothstep(1.05,.0,ds)*up*smoothstep(0.,.05,ys);
  float wisps=.42+1.25*smoothstep(.3,.72,w2),tongues=smoothstep(.12,.62,w2+.62*(1.-ys)-.12*ds),hot=smoothstep(.55,.0,ds)*smoothstep(.55,.02,ys)*up;
  salt=col*plume*wisps*tongues*2.5+mix(col,vec3(1.,.93,.86),.55)*hot*1.9*(.8+.4*w2);}
 float halo=exp(-pow(abs(x)*1.75,2.)-pow((y-.6)*1.9,2.));
 vec3 c=(blue*(1.-.72*amt*plume)+cone)*mix(.05,1.,gas)+salt*amt+dk*(col*halo*.13*amt+vec3(.04,.09,.3)*halo*.3*gas);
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
  /* ---------- the laboratory all around the table ---------- */
  const CHALK = '"Segoe Print","Chalkboard SE","Dancing Script","Comic Sans MS",cursive';
  // reagent labels: formula, Sinhala name, hazard (c corrosive, f flammable, o oxidising, t toxic), bottle colour
  const REAGENTS = [["HCl", "හයිඩ්‍රොක්ලෝරික් අම්ලය", "c", 0xdfe6ea], ["H₂SO₄", "සල්ෆියුරික් අම්ලය", "c", 0x7a3b12], ["HNO₃", "නයිට්‍රික් අම්ලය", "o", 0x7a3b12], ["NaOH", "සෝඩියම් හයිඩ්‍රොක්සයිඩ්", "c", 0xe8ebec], ["CuSO₄", "කොපර් සල්ෆේට්", "t", 0x2f7fd0], ["NaCl", "සෝඩියම් ක්ලෝරයිඩ්", "", 0xe8ebec], ["KMnO₄", "පොටෑසියම් පර්මැංගනේට්", "o", 0x5a1f63], ["NH₃", "ඇමෝනියා", "c", 0x8a4a18],
    ["CH₃COOH", "ඇසිටික් අම්ලය", "c", 0xdfe6ea], ["C₂H₅OH", "එතනෝල්", "f", 0xcfe0e6], ["AgNO₃", "සිල්වර් නයිට්‍රේට්", "o", 0x6b3310], ["BaCl₂", "බේරියම් ක්ලෝරයිඩ්", "t", 0xe8ebec], ["K₂Cr₂O₇", "පොටෑසියම් ඩයික්‍රෝමේට්", "t", 0xe07a1a], ["Na₂S₂O₃", "සෝඩියම් තයෝසල්ෆේට්", "", 0xdfe6ea], ["I₂", "අයඩීන්", "t", 0x6b3310], ["C₂₀H₁₄O₄", "ෆීනොප්තලීන්", "f", 0xcfe0e6],
    ["H₂O₂", "හයිඩ්‍රජන් පෙරොක්සයිඩ්", "o", 0x7a3b12], ["Na₂CO₃", "සෝඩියම් කාබනේට්", "", 0xe8ebec], ["KI", "පොටෑසියම් අයඩයිඩ්", "", 0x8a4a18], ["FeSO₄", "ෆෙරස් සල්ෆේට්", "", 0x7fae8a], ["CaCO₃", "කැල්සියම් කාබනේට්", "", 0xf0f0ea], ["MgSO₄", "මැග්නීසියම් සල්ෆේට්", "", 0xe8ebec], ["CH₃OH", "මෙතනෝල්", "f", 0xcfe0e6], ["H₂O", "ආසුත ජලය", "", 0xbfe0f2]];
  // places in the one picture that holds every label, poster and sign (x, y, width, height out of 2048)
  const AT = { periodic: [0, 512, 1228, 768], safety: [1228, 512, 410, 768], formula: [1638, 512, 410, 768], sky: [0, 1280, 768, 768], clock: [768, 1280, 256, 256], exit: [768, 1536, 256, 128], warn: [768, 1664, 256, 128], ext: [768, 1792, 128, 256], lcd: [896, 1792, 128, 64], plate: [896, 1856, 128, 64], spectrum: [1024, 1280, 1024, 448], books: [1024, 1728, 1024, 160], ph: [1024, 1888, 1024, 160] };
  const labelAt = i => { i = ((i % 24) + 24) % 24; return [(i % 8) * 256 + 2, (i / 8 | 0) * 168 + 2, 252, 164]; };
  const ELEMENTS = "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og".split(" ");
  function paintAtlas(g, dark, si) {
    const box = (a, c) => { g.fillStyle = c; g.fillRect(a[0], a[1], a[2], a[3]); }, F = (px, w, f) => { g.font = (w || 700) + " " + px + "px " + (f || "system-ui,'Segoe UI',sans-serif"); };
    const fit = (s, w, px, wt, f) => { do F(px--, wt, f); while (px > 8 && g.measureText(s).width > w); };
    g.textBaseline = "middle"; g.textAlign = "center";
    REAGENTS.forEach((r, i) => {
      const [x, y, w, h] = labelAt(i); g.fillStyle = "#fbfaf4"; g.fillRect(x, y, w, h); g.fillStyle = r[2] ? { c: "#d9542b", f: "#cf2f2f", o: "#d9942b", t: "#7a3fa0" }[r[2]] : "#2f7a55"; g.fillRect(x, y, w, 22); g.fillRect(x, y + h - 10, w, 10);
      g.fillStyle = "#14171f"; const tx = x + (r[2] ? w / 2 - 24 : w / 2); fit(r[0], r[2] ? 176 : 232, 62, 800); g.fillText(r[0], tx, y + 68); fit(r[1], 236, 27, 600, si); g.fillText(r[1], x + w / 2, y + 126);
      if (r[2]) { const a = x + w - 36, b = y + 62; g.save(); g.translate(a, b); g.rotate(Math.PI / 4); g.fillStyle = "#fff"; g.strokeStyle = "#d3202a"; g.lineWidth = 5; g.fillRect(-20, -20, 40, 40); g.strokeRect(-20, -20, 40, 40); g.restore(); g.fillStyle = "#14171f"; F(30, 900); g.fillText({ c: "!", f: "▲", o: "O", t: "☠" }[r[2]], a, b + 2); }
    });
    { // periodic table
      const [x, y, w, h] = AT.periodic; box(AT.periodic, "#f7f8fb"); g.fillStyle = "#1b2a4a"; g.fillRect(x, y, w, 84); g.fillStyle = "#fff"; fit("ආවර්තිතා වගුව  ·  Periodic Table", w - 80, 46, 700, si); g.fillText("ආවර්තිතා වගුව  ·  Periodic Table", x + w / 2, y + 44);
      const cw = (w - 50) / 18, ch = 62, put = (z, c, r) => {
        const k = z <= 2 ? (z === 1 ? "#ffd9a8" : "#d7c6f2") : c === 0 ? "#ffb3a7" : c === 1 ? "#ffd8a0" : r > 7 ? (r === 8 ? "#b9e3d0" : "#c9d8a8") : c < 12 ? "#ffe9a3" : c === 17 ? "#d7c6f2" : c === 16 ? "#a9dcf2" : "#bfe6b5", X = x + 25 + c * cw, Y = y + 100 + r * ch + (r > 7 ? 10 : 0) - ch;
        g.fillStyle = k; g.fillRect(X + 1.5, Y + 1.5, cw - 3, ch - 3); g.fillStyle = "#14171f"; F(27, 800); g.fillText(ELEMENTS[z - 1], X + cw / 2, Y + 36); F(13, 600); g.fillText(String(z), X + 14, Y + 13); };
      for (let z = 1; z <= 118; z++) { let c, r; if (z === 1) [c, r] = [0, 1]; else if (z === 2) [c, r] = [17, 1]; else if (z <= 10) { r = 2; c = z - 3; if (c > 1) c += 10; } else if (z <= 18) { r = 3; c = z - 11; if (c > 1) c += 10; } else if (z <= 36) { r = 4; c = z - 19; } else if (z <= 54) { r = 5; c = z - 37; } else if (z >= 57 && z <= 71) { r = 8; c = z - 57 + 2; } else if (z >= 89 && z <= 103) { r = 9; c = z - 89 + 2; } else if (z <= 86) { r = 6; c = z < 57 ? z - 55 : z - 69; } else { r = 7; c = z < 89 ? z - 87 : z - 101; } put(z, c, r); }
    }
    { // safety rules
      const [x, y, w] = AT.safety; box(AT.safety, "#fffdf5"); g.fillStyle = "#c8281e"; g.fillRect(x, y, w, 96); g.fillStyle = "#fff"; fit("විද්‍යාගාර ආරක්ෂාව", w - 40, 44, 700, si); g.fillText("විද්‍යාගාර ආරක්ෂාව", x + w / 2, y + 50);
      [["#2f6fd0", "ඇස් කණ්ණාඩි පළඳින්න"], ["#2f8a55", "අත්වැසුම් පළඳින්න"], ["#d9942b", "රසායන ද්‍රව්‍ය රස නොබලන්න"], ["#c8281e", "දැල්ල අසල පරෙස්සම් වන්න"], ["#7a3fa0", "වැඩ අවසානයේ අත් සෝදන්න"]].forEach((r, i) => {
        const Y = y + 164 + i * 126, X = x + 62; g.fillStyle = r[0]; g.beginPath(); g.arc(X, Y, 42, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = "#fff"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath();
        if (i === 0) { g.arc(X - 15, Y, 12, 0, 7); g.moveTo(X + 27, Y); g.arc(X + 15, Y, 12, 0, 7); g.moveTo(X - 3, Y); g.lineTo(X + 3, Y); g.stroke(); } else if (i === 1) { g.fillRect(X - 14, Y - 4, 28, 26); for (let k = 0; k < 4; k++) g.fillRect(X - 14 + k * 7.4, Y - 24, 5.6, 22); g.fillRect(X + 15, Y - 2, 7, 14); } else if (i === 2) { g.moveTo(X - 18, Y - 18); g.lineTo(X + 18, Y + 18); g.moveTo(X + 18, Y - 18); g.lineTo(X - 18, Y + 18); g.stroke(); } else if (i === 3) { g.moveTo(X, Y - 28); g.quadraticCurveTo(X + 26, Y, X + 14, Y + 20); g.quadraticCurveTo(X, Y + 30, X - 14, Y + 20); g.quadraticCurveTo(X - 24, Y, X, Y - 28); g.fill(); } else { g.moveTo(X, Y - 26); g.quadraticCurveTo(X + 24, Y + 6, X, Y + 22); g.quadraticCurveTo(X - 24, Y + 6, X, Y - 26); g.fill(); }
        g.fillStyle = "#1b2130"; g.textAlign = "left"; fit(r[1], w - 140, 30, 700, si); g.fillText(r[1], x + 118, Y); g.textAlign = "center"; });
    }
    { // physics formulae
      const [x, y, w] = AT.formula; box(AT.formula, "#eef4fb"); g.fillStyle = "#1d5fa8"; g.fillRect(x, y, w, 96); g.fillStyle = "#fff"; fit("භෞතික විද්‍යාව", w - 40, 46, 700, si); g.fillText("භෞතික විද්‍යාව", x + w / 2, y + 50); g.fillStyle = "#14223a";
      ["F = ma", "v² = u² + 2as", "V = IR", "T = 2π√(l/g)", "1/v − 1/u = 1/f", "pV = nRT", "Q = mcΔθ", "E = hf"].forEach((s, i) => { F(44, 600, "'Cambria Math','Times New Roman',serif"); g.fillText(s, x + w / 2, y + 146 + i * 78); });
    }
    { // the view from the windows
      const [x, y, w, h] = AT.sky, q = g.createLinearGradient(0, y, 0, y + h); if (dark) { q.addColorStop(0, "#0d1730"); q.addColorStop(.7, "#24365e"); q.addColorStop(1, "#38507c"); } else { q.addColorStop(0, "#5fa8e8"); q.addColorStop(.65, "#c5e4f8"); q.addColorStop(1, "#eef6f4"); } g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = q; g.fillRect(x, y, w, h);
      let sd = 11; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647, mixc = (a, b, k) => "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * k)).join() + ")", haze = dark ? [44, 62, 98] : [196, 222, 236];
      if (dark) { g.fillStyle = "#fff"; for (let i = 0; i < 90; i++) { g.globalAlpha = .2 + rn() * .6; const r = .6 + rn(); g.fillRect(x + rn() * w, y + rn() * h * .55, r, r); } g.globalAlpha = 1; const mx = x + w * .72, my = y + h * .2, a = g.createRadialGradient(mx, my, 20, mx, my, 190); a.addColorStop(0, "rgba(240,238,215,.4)"); a.addColorStop(1, "rgba(240,238,215,0)"); g.fillStyle = a; g.fillRect(x, y, w, h * .6); g.fillStyle = "#f1eedb"; g.beginPath(); g.arc(mx, my, 24, 0, 7); g.fill(); }
      else { g.save(); g.filter = "blur(9px)"; for (let i = 0; i < 9; i++) { const X = x + rn() * w, Y = y + 60 + rn() * h * .38, z = .6 + rn() * .9; for (let k = 0; k < 16; k++) { const u = rn(); g.fillStyle = u > .7 ? "rgba(196,210,224,.35)" : "rgba(255,255,255,.4)"; g.beginPath(); g.ellipse(X + (rn() - .5) * 190 * z, Y + (u > .7 ? 12 : -rn() * 26) * z, (22 + rn() * 34) * z, (9 + rn() * 15) * z, 0, 0, 7); g.fill(); } } g.restore(); }
      // three ridges, the far ones pale with haze; then the garden's trees, made of thousands of leaves
      [[.62, .82, 40], [.69, .6, 30], [.76, .34, 20]].forEach((l, j) => { g.fillStyle = mixc(dark ? [16, 30, 40] : [74, 122, 84], haze, l[1]); g.beginPath(); g.moveTo(x, y + h); for (let i = 0; i <= 96; i++) g.lineTo(x + w * i / 96, y + h * l[0] - Math.sin(i * .07 + j * 2.1) * l[2] - Math.sin(i * .19 + j) * l[2] * .4 - Math.sin(i * .9 + j * 5) * 2.5 - rn() * 2.5); g.lineTo(x + w, y + h); g.fill(); });
      const lawn = g.createLinearGradient(0, y + h * .84, 0, y + h); lawn.addColorStop(0, dark ? "#14241d" : "#7fa565"); lawn.addColorStop(1, dark ? "#0c1713" : "#4f7f3c"); g.fillStyle = lawn; g.fillRect(x, y + h * .84, w, h * .16);
      const crown = (X, Y, rx, ry, n) => { for (let i = 0; i < n; i++) { const a = rn() * 6.283, d = Math.sqrt(rn()), px = Math.cos(a) * d, py = Math.sin(a) * d, lit = Math.max(0, Math.min(1, .45 - py * .45 - px * .22 + (rn() - .5) * .5)); g.fillStyle = dark ? mixc([9, 18, 20], [38, 60, 62], lit) : mixc([34, 66, 34], [150, 184, 88], lit); g.beginPath(); g.ellipse(X + px * rx, Y + py * ry, 2.2 + rn() * 3.6, 1.4 + rn() * 2, rn() * 3, 0, 7); g.fill(); } };
      for (let i = 0; i < 15; i++) { const X = x + (i + rn() * .8) / 14.5 * w, s = 34 + rn() * 34; crown(X, y + h * .845 - s * .55, s * 1.05, s * .75, 260); }
      g.lineCap = "round"; [[.14, .93, 250], [.3, .95, 180], [.9, .94, 285]].forEach(p => { const X = x + p[0] * w, Y = y + p[1] * h, H = p[2], tx = X + H * .12, ty = Y - H, at = k => [X + (tx - X) * k * k, Y - H * k]; for (let k = 0; k < 60; k++) { const [a, b] = at(k / 60), W = 6.5 - 2.8 * k / 60; g.fillStyle = dark ? "#141b22" : k % 3 ? "#8a7a62" : "#6d5e49"; g.fillRect(a - W, b - H / 58, W * 2, H / 56); g.fillStyle = "rgba(0,0,0,.22)"; g.fillRect(a + W * .2, b - H / 58, W * .8, H / 56); }
        for (let k = 0; k < 17; k++) { const a = Math.PI * (.93 + 1.14 * k / 16) + (rn() - .5) * .16, L = 92 + rn() * 26, ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * .55 + 34, mx = tx + Math.cos(a) * L * .55, my = ty + Math.sin(a) * L * .75 - 14, li = .3 + .6 * rn(); g.strokeStyle = dark ? mixc([12, 24, 26], [32, 52, 54], li) : mixc([38, 76, 36], [140, 172, 74], li); for (let j = 1; j < 34; j++) { const q = j / 34, i = 1 - q, a0 = i * i * tx + 2 * i * q * mx + q * q * ex, b0 = i * i * ty + 2 * i * q * my + q * q * ey, l = 24 * Math.sin(Math.PI * Math.min(1, q * .9 + .12)); g.lineWidth = 1.7; g.beginPath(); g.moveTo(a0, b0); g.lineTo(a0 + Math.cos(a) * l * .5 - 3, b0 + l * .85); g.moveTo(a0, b0); g.lineTo(a0 + Math.cos(a) * l * .7 + 3, b0 + l * .55); g.stroke(); } } crown(tx, ty + 6, 9, 7, 24); });
      g.restore();
    }
    { const [x, y] = AT.clock; box(AT.clock, "#f6f4ec"); g.save(); g.translate(x + 128, y + 128); g.fillStyle = "#1c1f26"; for (let k = 0; k < 60; k++) { g.save(); g.rotate(k * Math.PI / 30); g.fillRect(-1.5, -118, k % 5 ? 2 : 5, k % 5 ? 8 : 16); g.restore(); } F(30, 700); for (let k = 1; k <= 12; k++) g.fillText(String(k), Math.sin(k * Math.PI / 6) * 86, -Math.cos(k * Math.PI / 6) * 86); g.restore(); }
    { const [x, y] = AT.exit; box(AT.exit, "#128a4a"); g.fillStyle = "#fff"; fit("පිටවීම", 220, 48, 700, si); g.fillText("පිටවීම", x + 128, y + 42); F(40, 800); g.fillText("EXIT →", x + 128, y + 96); }
    { const [x, y] = AT.warn; box(AT.warn, "#f6c21c"); g.fillStyle = "#14171f"; g.beginPath(); g.moveTo(x + 52, y + 22); g.lineTo(x + 94, y + 102); g.lineTo(x + 10, y + 102); g.fill(); g.fillStyle = "#f6c21c"; F(52, 900); g.fillText("!", x + 52, y + 76); g.fillStyle = "#14171f"; fit("දුම් කුටීරය", 146, 32, 700, si); g.fillText("දුම් කුටීරය", x + 176, y + 44); F(23, 800); g.fillText("FUME HOOD", x + 176, y + 90); }
    { const [x, y] = AT.ext; box(AT.ext, "#f7f4ea"); g.fillStyle = "#c8281e"; g.fillRect(x, y, 128, 60); g.fillStyle = "#fff"; F(38, 900); g.fillText("CO₂", x + 64, y + 32); g.fillStyle = "#333"; for (let i = 0; i < 6; i++) g.fillRect(x + 16, y + 84 + i * 24, 96 - (i % 3) * 18, 8); }
    { const [x, y] = AT.lcd; box(AT.lcd, "#b9cfa8"); g.fillStyle = "#1d2a1a"; F(40, 700, "Consolas,monospace"); g.fillText("0.00 g", x + 64, y + 34); }
    { const [x, y] = AT.plate; box(AT.plate, "#1b2a4a"); g.fillStyle = "#fff"; F(26, 800); g.fillText("LUMEN", x + 64, y + 22); F(17, 600); g.fillText("Practical Lab", x + 64, y + 47); }
    { const [x, y, w, h] = AT.spectrum; box(AT.spectrum, "#12141c"); g.fillStyle = "#fff"; fit("විද්‍යුත් චුම්බක වර්ණාවලිය", w - 100, 46, 700, si); g.fillText("විද්‍යුත් චුම්බක වර්ණාවලිය", x + w / 2, y + 52); const q = g.createLinearGradient(x + 60, 0, x + w - 60, 0); ["#7a1fd0", "#2f3fe0", "#1fa0e8", "#22b455", "#f2e02a", "#f28a1a", "#d9241a"].forEach((c, i) => q.addColorStop(i / 6, c)); g.fillStyle = q; g.fillRect(x + 60, y + 104, w - 120, 130); g.fillStyle = "#fff"; F(30, 600); ["400", "450", "500", "550", "600", "650", "700"].forEach((s, i) => g.fillText(s, x + 80 + i * (w - 160) / 6, y + 266)); F(26, 600); g.fillText("λ / nm", x + w / 2, y + 306); g.strokeStyle = "#8fd0ff"; g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= 300; i++) { const X = x + 60 + i / 300 * (w - 120), Y = y + 378 + Math.sin(Math.pow(1 - i / 300, 1.6) * 90) * 36; g[i ? "lineTo" : "moveTo"](X, Y); } g.stroke(); }
    { const [x, y, w, h] = AT.books, cs = ["#8a2f2f", "#2f4f8a", "#2f7a55", "#c79a45", "#5a3f7a", "#d9d4c4", "#34404f", "#b5541a"], nm = ["Physics", "Chemistry", "A/L", "NIE", "Practical", "Optics", "Organic", "Lumen"]; box(AT.books, "#1a1c22"); let X = x, i = 0; while (X < x + w - 24) { const bw = 30 + (i * 37) % 26, bh = h - 6 - (i * 53) % 34; g.fillStyle = cs[(i * 5) % 8]; g.fillRect(X, y + h - bh, bw - 2, bh); g.fillStyle = "rgba(255,255,255,.75)"; g.fillRect(X, y + h - bh + 12, bw - 2, 4); g.fillRect(X, y + h - 18, bw - 2, 4); g.save(); g.translate(X + bw / 2 - 1, y + h - bh / 2); g.rotate(-Math.PI / 2); F(18, 700); g.fillStyle = (i * 5) % 8 === 5 ? "#222" : "#fff"; g.fillText(nm[i % 8], 0, 0); g.restore(); X += bw; i++; } }
    { const [x, y, w, h] = AT.ph; box(AT.ph, "#fff"); const c = ["#d3202a", "#e2452a", "#ee6e2a", "#f59a2a", "#f7c62f", "#efe23c", "#a8cf45", "#4fae4a", "#2f9a72", "#2b8a9a", "#2f6fc0", "#34509e", "#443f92", "#53317f", "#5a2468"]; c.forEach((k, i) => { g.fillStyle = k; g.fillRect(x + 112 + i * 60, y + 14, 58, h - 28); g.fillStyle = "#fff"; F(32, 800); g.fillText(String(i), x + 141 + i * 60, y + h / 2); }); g.fillStyle = "#14171f"; F(48, 800); g.fillText("pH", x + 56, y + h / 2); }
  }
  /** Collects many still shapes into one mesh, each with its own colour, so a whole wall is a single draw. */
  function batch(T) {
    const P = [], N = [], C = [], U = [], I = [], v = new T.Vector3(), nm = new T.Matrix3(), c = new T.Color(), M = new T.Matrix4(), E = new T.Euler(), Q = new T.Quaternion(), S1 = new T.Vector3(1, 1, 1), at = new T.Vector3(); let base = 0;
    return {
      frame: new T.Matrix4(),
      add(g, col, x, y, z, rx, ry, rz, cell, s) {
        M.compose(at.set(x, y, z), Q.setFromEuler(E.set(rx || 0, ry || 0, rz || 0)), s ? S1.setScalar(s) : S1.setScalar(1)).premultiply(this.frame); nm.getNormalMatrix(M); c.set(col == null ? 0xffffff : col); const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, B = g.parameters, L = !cell && B && B.depth ? [[B.width, 0], [B.height, 1], [B.depth, 2]].sort((a, b) => b[0] - a[0]).map(k => k[1]) : null;   // wood grain runs along the longest side
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); if (cell) U.push((cell[0] + u.getX(i) * cell[2]) / 2048, 1 - (cell[1] + (1 - u.getY(i)) * cell[3]) / 2048); else if (L) { const a = [p.getX(i), p.getY(i), p.getZ(i)]; const q = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], o = 2 - L[0]; if (L[0] === 1) U.push(a[1] + x, a[0] + a[2] + z); else U.push((q[L[0]] > .6 ? a[o] : a[L[0]]) + x + z * .37, (q[1] > .6 ? a[o] : a[1]) + y); } else U.push(0, 0); }
        if (g.index) for (let i = 0; i < g.index.count; i++) I.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(base + i); base += p.count; return this;
      },
      mesh(mat, to) { if (!base) return null; const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setIndex(I); const m = new T.Mesh(g, mat); m.userData.lkMade = 1; to.add(m); return m; }
    };
  }
  /** A photograph of the student's streak tree: the same tree the streak page shows, taken once and kept. */
  let treeShot = null;
  async function treePicture(T, st) {
    if (!window.Lumen || !Lumen.openTree) return null;
    if (!window.LumenTree) await new Promise((res, rej) => { const s = document.createElement("script"), me = document.querySelector('script[src*="practicals.js"]'), v = me && (me.src.split("v=")[1] || ""); s.src = "streak-tree.js" + (v ? "?v=" + v : ""); s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    if (!LumenTree.grow || LumenTree.isOpen()) return null;
    const open = LumenTree.open; let o = null; LumenTree.open = x => { o = x; }; try { Lumen.openTree(); } finally { LumenTree.open = open; } if (!o) return null;       // ask the app for the streak and the seed, without opening the page
    const days = Math.max(0, o.days | 0), key = [days, o.seed, o.paused, new Date().getMonth()].join(); if (treeShot && treeShot.key === key) return treeShot;
    if (!st.onFrame) return null; const t = LumenTree.grow(o); if (!t) return null;
    const R = st.renderer, S = new T.Scene(), size = Math.max(t.H, t.R * 2) * 1.12, cam = new T.PerspectiveCamera(16, 1, .01, 200), sun = new T.DirectionalLight(0xfff1dc, 2.6), n = new T.Vector2(); S.add(t.group, sun, new T.HemisphereLight(0xe4f0ff, 0x9a9c80, 1.7)); sun.position.set(-3, 6, 4);
    const d = size / 2 / Math.tan(8 * Math.PI / 180) / .9; cam.position.set(0, size * .5 + d * .06, d); cam.lookAt(0, size * .45, 0);
    R.getDrawingBufferSize(n); const px = Math.min(n.x, n.y, 768), pr = R.getPixelRatio(), k = [R.shadowMap.enabled, R.shadowMap.autoUpdate]; R.shadowMap.autoUpdate = false; R.setClearColor(0, 0); R.setViewport(0, 0, px / pr, px / pr); R.setScissor(0, 0, px / pr, px / pr); R.setScissorTest(true); R.autoClear = true; R.render(S, cam);
    const cv = document.createElement("canvas"); cv.width = cv.height = px; cv.getContext("2d").drawImage(R.domElement, 0, n.y - px, px, px, 0, 0, px, px);
    R.setScissorTest(false); R.setViewport(0, 0, n.x / pr, n.y / pr); R.shadowMap.autoUpdate = k[1]; t.dispose(); st.invalidate();
    return treeShot = { key, cv, days, size: Math.min(.84, .2 + .64 * Math.sqrt(Math.min(1, days / 60))) };
  }
  function room(T, st, def, dark, dim, mid, lite) {
    const S = st.scene, cam = st.camera, G = new T.Group(); G.name = "lkRoom"; S.add(G); cam.far = 1100; cam.updateProjectionMatrix();
    const shade = dim ? .34 : dark ? .5 : 1, glow = dim ? .1 : dark ? .24 : .34, meta = (PX.list || []).find(p => p.id === def.id) || {}, physics = /භෞතික/.test(meta.subj || "");
    // every part of the room keeps some light of its own, so walls turned away from the lamp are not black
    const lift = (m, extra, kind) => { m.userData.lk = 1; m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * " + glow.toFixed(3) + ";"); if (extra) extra(sh); }; const k = "lk-room" + glow + (kind || "") + (lite ? "l" : ""); m.customProgramCacheKey = () => k; return m; };
    const std = (c, o, extra, kind) => { o = o || {}; const m = lite ? new T.MeshLambertMaterial({ color: c, map: o.map || null, vertexColors: !!o.vertexColors, side: o.side || T.FrontSide }) : new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .6, envMapIntensity: dark ? .3 : .5 }, o)); m.color.multiplyScalar(shade); return lift(m, extra, kind); };
    const mk = (g, m, x, y, z, to) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.userData.lkMade = 1; (to || G).add(o); return o; };

    // the lab's own table top and its flat backdrop
    let wall = null, bench = null; S.traverse(m => { const p = m.isMesh && !m.userData.lkMade && m.geometry.parameters; if (!p || !roomy(p)) return; if (m.geometry.type === "PlaneGeometry" && Math.abs(m.rotation.x) < .1) wall = m; else bench = m; });
    if (wall) wall.visible = false;
    let bw = 160, bd = 70, bx0 = 0, bz0 = 0, y0 = 0;
    if (bench) { const p = bench.geometry.parameters; bx0 = bench.position.x; bz0 = bench.position.z; if (p.depth) { bw = p.width; bd = p.depth; y0 = bench.position.y + p.height / 2; } else { y0 = bench.position.y; bd = 90; bench.visible = false; } }
    const FL = y0 - 88, RW = bw / 2 + 270, zf = bz0 - bd / 2 - 78, zb = bz0 + bd / 2 + 365, D = zb - zf, HT = 300, cz = (zf + zb) / 2;
    S.background = new T.Color(dim ? 0x12141b : dark ? 0x1c202b : 0xb3b7c0);

    /* The lamps and windows mirrored in polished surfaces: worked out from where they are, so it costs almost nothing. */
    const WW = Math.min(D * .215, 118) / 2, MIRROR = `uniform vec4 lkR; uniform float lkY;
      float lkq(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float lkm(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lkq(i),lkq(i+vec2(1,0)),f.x),mix(lkq(i+vec2(0,1)),lkq(i+vec2(1,1)),f.x),f.y);}
      float lkMirror(vec3 p, vec3 d, float soft){ float r = 0.;
        if (d.y > .03) { float t = (lkY + 299. - p.y) / d.y; vec2 h = p.xz + d.xz * t - lkR.xy, g = vec2(lkR.z * .58, lkR.w * .48), n = vec2(clamp(floor(h.x / g.x + .5), -1., 1.), h.y < 0. ? -1. : 1.), o = abs(h - n * g) - vec2(60., 14.); float s = 3. + t * soft; r += (1. - smoothstep(-s, s, o.x)) * (1. - smoothstep(-s, s, o.y)); }
        if (d.x < -.03) { float t = (lkR.x - lkR.z - p.x) / d.x, z = p.z + d.z * t - lkR.y, g = lkR.w * .54; vec2 o = abs(vec2(z - g * clamp(floor(z / g + .5), -1., 1.), p.y + d.y * t - lkY - 186.)) - vec2(${WW.toFixed(1)}, 56.); float s = 3. + t * soft; r += ${dark ? ".06" : ".75"} * (1. - smoothstep(-s, s, o.x)) * (1. - smoothstep(-s, s, o.y)); }
        return r; }`;
    const mirrorU = sh => { sh.uniforms.lkR = { value: new T.Vector4(bx0, cz, RW, D / 2) }; sh.uniforms.lkY = { value: FL }; };
    const shine = sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += lkS * " + (dim ? .12 : dark ? .62 : .9) + ";"); };
    // floor, four walls and ceiling; each is seen only from inside
    const shell = std(0xffffff, { roughness: .8 }, sh => {
      mirrorU(sh); shine(sh); sh.uniforms.lkT2 = { value: new T.Vector4(bw / 2 + 118, bz0 + 40, 65, 33) }; sh.uniforms.lkB = { value: new T.Vector4(bx0, bz0, bw / 2, bd / 2) };
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLw, vLn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLw = (modelMatrix * vec4(position, 1.)).xyz; vLn = mat3(modelMatrix) * normal;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vLw, vLn; uniform vec4 lkB, lkT2;\n" + MIRROR).replace("#include <color_fragment>", `#include <color_fragment>
        vec3 lkS = vec3(0.);
        { float h = vLw.y - lkY; vec2 e = lkR.zw - abs(vLw.xz - lkR.xy); vec3 k, vd = normalize(vLw - cameraPosition); float sh, fr = pow(1. - min(1., abs(dot(vd, vLn))), 4.);
          if (vLn.y > .5) {          // polished terrazzo: stone chips in cement, thin joints, and the lamps mirrored in it
            vec2 q = vLw.xz / 60., f = abs(fract(q) - .5), w = fwidth(q) + .003; float gr = max(smoothstep(.5 - w.x, .5, f.x), smoothstep(.5 - w.y, .5, f.y)) * (1. - smoothstep(.1, .5, w.x)), near = 1. - smoothstep(.25, .9, w.x * 60.);
            k = vec3(.50, .49, .46) * (.95 + .07 * lkq(floor(q))) * (.93 + .14 * lkm(vLw.xz * .045)); float ch = lkm(vLw.xz * 1.1) , c2 = lkm(vLw.xz * .8 + 31.); k = mix(k, vec3(.74, .71, .65), smoothstep(.68, .76, ch) * .6 * near); k = mix(k, vec3(.25, .24, .24), smoothstep(.72, .8, c2) * .6 * near); k *= mix(1., .7, gr);
            vec2 d = max(abs(vLw.xz - lkB.xy) - lkB.zw, 0.), d2 = max(abs(vec2(abs(vLw.x - lkB.x) - lkT2.x, vLw.z - lkT2.y)) - lkT2.zw, 0.); sh = mix(.34, 1., smoothstep(-6., 62., length(d))) * mix(.42, 1., smoothstep(-6., 46., length(d2))) * mix(.45, 1., smoothstep(20., 105., min(e.x, e.y)));
            vec3 rd = reflect(vd, normalize(vec3((lkm(vLw.xz * .09) - .5) * .02, 1., (lkm(vLw.xz * .09 + 9.) - .5) * .02))); lkS = vec3(1., .98, .94) * lkMirror(vLw, rd, .05) * (.05 + .55 * fr) * mix(.35, 1., sh) * mix(1., .5, gr); }
          else if (vLn.y < -.5) {    // ceiling panels, brighter around the lamps
            vec2 q = vLw.xz / 60., f = abs(fract(q) - .5), g = vec2(lkR.z * .58, lkR.w * .48), p = vLw.xz - lkR.xy; p -= vec2(clamp(floor(p.x / g.x + .5), -1., 1.), p.y < 0. ? -1. : 1.) * g; k = vec3(.82, .82, .80) * (.97 + .05 * lkq(floor(q))) * (.96 + .08 * lkm(vLw.xz * 1.4)) * mix(1., .72, smoothstep(.482, .492, max(f.x, f.y))); sh = .78 + .42 * exp(-length(max(abs(p) - vec2(60., 14.), 0.)) / 34.); sh *= mix(.72, 1., smoothstep(0., 50., min(e.x, e.y))); }
          else { float a = abs(vLn.z) > .5 ? vLw.x : vLw.z, c = abs(vLn.z) > .5 ? e.x : e.y;
            if (h < 9.) k = vec3(.20, .21, .23); else if (h < 144.) { // glazed tiles, each a little different, some set a hair out of true
              vec2 q = vec2(a / 15., h / 7.5); q.x += .5 * mod(floor(q.y), 2.); vec2 id = floor(q), f = abs(fract(q) - .5), w = fwidth(q) * 1.1 + .012; float far = 1. - smoothstep(.3, .9, w.y), gr = max(smoothstep(.5 - w.x, .5, f.x), smoothstep(.5 - w.y, .5, f.y)) * far, r0 = lkq(id);
              k = mix(vec3(.74, .755, .74), vec3(.70, .73, .735), r0) * (.95 + .08 * lkq(id + 7.)) * (.98 + .05 * lkm(vec2(a, h) * .35)); k = mix(k, vec3(.47, .47, .45), gr * .55); vec3 n = normalize(vLn + (vec3(r0, lkq(id + 3.), lkq(id + 5.)) - .5) * .035); lkS = vec3(1., .99, .96) * lkMirror(vLw, reflect(vd, n), .07) * (.05 + .5 * fr) * (1. - gr); }
            else if (h < 147.) k = vec3(.33, .36, .37); else k = vec3(.80, .785, .74) * (.95 + .07 * lkm(vec2(a, h) * .03)) * (.985 + .03 * lkm(vec2(a, h) * 1.7));   // painted plaster
            float g = abs(vLn.z) > .5 ? lkR.z * .58 : lkR.w * .48, x = a - (abs(vLn.z) > .5 ? lkR.x : lkR.y); x = abs(vLn.z) > .5 ? x - clamp(floor(x / g + .5), -1., 1.) * g : abs(x) - g;
            sh = mix(.6, 1., smoothstep(0., 60., c)) * mix(.55, 1., smoothstep(0., 66., h)) * mix(1., .8, smoothstep(230., 300., h)) * (.86 + .24 * exp(-x * x / 9000.) * smoothstep(40., 240., h)); }
          diffuseColor.rgb *= k * sh; }`);
    }, "shell");
    shell.color.multiply(new T.Color(dark ? 0xc3c7d2 : 0xe2e3e4));
    const face = (w, h, x, y, z, rx, ry) => { const m = mk(new T.PlaneGeometry(w, h), shell, x, y, z); m.rotation.set(rx, ry, 0); m.renderOrder = -3; return m; };
    const flr = face(RW * 2, D, bx0, FL, cz, -Math.PI / 2, 0); face(RW * 2, D, bx0, FL + HT, cz, Math.PI / 2, 0);
    face(RW * 2, HT, bx0, FL + HT / 2, zf, 0, 0); face(RW * 2, HT, bx0, FL + HT / 2, zb, 0, Math.PI); face(D, HT, bx0 - RW, FL + HT / 2, cz, 0, Math.PI / 2); face(D, HT, bx0 + RW, FL + HT / 2, cz, 0, -Math.PI / 2);

    // one picture for all labels, posters and signs
    const ac = document.createElement("canvas"), AS = lite ? 1024 : 2048; ac.width = ac.height = AS; const ag = ac.getContext("2d"), atlas = new T.CanvasTexture(ac); atlas.colorSpace = T.SRGBColorSpace; atlas.anisotropy = lite ? 4 : 8; ag.fillStyle = "#e4e6e4"; ag.fillRect(0, 0, AS, AS);
    const si = getComputedStyle(document.documentElement).getPropertyValue("--px-si") || "'Noto Sans Sinhala',sans-serif";
    const furnish = sh => {
      mirrorU(sh); shine(sh); sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLw, vLn; varying vec2 vLg;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLw = (modelMatrix * vec4(position, 1.)).xyz; vLn = mat3(modelMatrix) * normal; vLg = uv;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vLw, vLn; varying vec2 vLg;\n" + MIRROR).replace("#include <color_fragment>", `#include <color_fragment>
        vec3 lkS = vec3(0.);
        { vec3 c = diffuseColor.rgb, n = normalize(vLn), vd = normalize(vLw - cameraPosition); float h = vLw.y - lkY, wood = smoothstep(1.7, 2.3, c.r / max(c.b, .002)) * step(c.g, c.r * .86) * step(c.r * .28, c.g), fr = pow(1. - min(1., abs(dot(vd, n))), 4.);
          if (wood > 0.) { float wv = lkm(vec2(vLg.x * .02, vLg.y * .06)) * 1.6, ring = .5 + .5 * sin(vLg.y * 1.5 + wv * 2.6), fib = lkm(vec2(vLg.x * .12, vLg.y * 7.)); diffuseColor.rgb *= mix(1., mix(.70, 1.14, ring * .5 + fib * .5), wood); }
          diffuseColor.rgb *= mix(.55, 1., smoothstep(-1., .1, n.y)) * mix(.55, 1., smoothstep(0., 58., h));
          float topm = step(.9, n.y); if (topm > .5 && h > 80. && h < 92. && max(c.r, c.b) < .09 * ${(shade * shade).toFixed(3)} + .06) diffuseColor.rgb *= .8 + .5 * lkm(vLw.xz * 2.3) * lkm(vLw.xz * .9);   // speckled stone work tops
          lkS = vec3(1., .985, .95) * lkMirror(vLw, reflect(vd, n), .16) * (.018 + .4 * fr) * mix(.35, 1., topm); }`);
    };
    const solidM = std(0xffffff, { vertexColors: true, roughness: .5 }, furnish, "solid"), paperM = std(0xffffff, { map: atlas, vertexColors: true, roughness: .7 }), litM = new T.MeshBasicMaterial({ map: atlas, vertexColors: true }); litM.color.setScalar(dim ? .3 : 1); litM.userData.lk = 1;
    const glassM = new T.MeshStandardMaterial({ color: 0xeaf6ff, transparent: true, opacity: .26, roughness: .05, depthWrite: false }); glassM.color.multiplyScalar(dark ? .7 : 1); if (!lite) glass(glassM, dark); glassM.userData.lk = 1;

    // shapes used again and again
    const sg = lite ? 12 : 22, V2 = (x, y) => new T.Vector2(x, y), memo = new Map(), once = (k, f) => { let g = memo.get(k); if (!g) memo.set(k, g = f()); return g; };
    const Bx = (w, h, d) => once("b" + [w, h, d], () => { const a = Math.min(w, h, d); return lite || a < 1.1 ? new T.BoxGeometry(w, h, d) : roundBox(T, w, h, d, Math.min(a * .2, .7)); }), Cy = (a, b, h, s, open) => once("c" + [a, b, h, s, open], () => new T.CylinderGeometry(a, b, h, s || sg, 1, !!open)), Pl = (w, h) => once("p" + [w, h], () => new T.PlaneGeometry(w, h)), La = (k, pts) => once("l" + k, () => new T.LatheGeometry(pts.map(p => V2(p[0], p[1])), sg));
    const bottleG = () => La("bt", [[0, 0], [3.6, 0], [4, .5], [4, 9], [3.4, 10.6], [1.6, 11.8], [1.45, 13.6], [1.8, 13.8]]), capG = () => Cy(1.95, 1.95, 2.4), tagG = () => once("tag", () => new T.CylinderGeometry(4.06, 4.06, 5.6, lite ? 8 : 14, 1, true, -1.05, 2.1));
    /** one "side" of the lab: solid parts, printed parts, bright parts and glass, in a frame that stands on the floor against a wall */
    const sc = document.createElement("canvas"); sc.width = 256; sc.height = 128; { const q = sc.getContext("2d"), a = q.createRadialGradient(64, 64, 6, 64, 64, 63); a.addColorStop(0, "rgba(0,0,0,1)"); a.addColorStop(.45, "rgba(0,0,0,.62)"); a.addColorStop(1, "rgba(0,0,0,0)"); q.fillStyle = a; q.fillRect(0, 0, 128, 128); const im = q.createImageData(128, 128), e = v => Math.min(1, Math.min(v, 127 - v) / 26); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const k = e(x) * e(y); im.data[(y * 128 + x) * 4 + 3] = 255 * k * k * (3 - 2 * k); } q.putImageData(im, 128, 0); }
    const shTex = new T.CanvasTexture(sc), shadeM = new T.MeshBasicMaterial({ map: shTex, color: 0, transparent: true, opacity: dark ? .46 : .32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); shadeM.userData.lk = 1; shadeM.userData.ink = 1;
    // The shadows on a wall are painted right after the wall and before anything that hangs on it, so whatever hangs there always covers them.
    // (Drawn last, like the other shadows, they came out on top of the posters in squares on phones.) Not "transparent", because those parts are always drawn last.
    const wallShade = new T.MeshBasicMaterial({ map: shTex, color: 0, opacity: shadeM.opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }); wallShade.userData.lk = 1; wallShade.userData.ink = 1;
    function side(x, z, ry) {
      const g = new T.Group(); G.add(g); const b = batch(T), t = batch(T), w = batch(T), q = batch(T), sd = batch(T), sw = batch(T), fr = new T.Matrix4().makeRotationY(ry).setPosition(x, FL, z); [b, t, w, q, sd, sw].forEach(o => o.frame.copy(fr));
      const s = { g, b, t, w, q,
        spot(x, y, z, r) { sd.add(Pl(r * 2, r * 2), null, x, y + .14, z, -Math.PI / 2, 0, 0, [0, 0, 1024, 2048]); },                       // under something standing
        round2(x, y, r) { sw.add(Pl(r * 2, r * 2), null, x + 1, y - 2, .35, 0, 0, 0, [0, 0, 1024, 2048]); },
        cast(W, H, x, y, z) { sw.add(Pl(W + 12, H + 12), null, x + 2.5, y - 4.5, z || .35, 0, 0, 0, [1024, 0, 1024, 2048]); },               // behind something on the wall
        pic: (cell, W, H, x, y, z, to) => (to || t).add(Pl(W, H), null, x, y, z, 0, 0, 0, cell),
        frame(W, H, x, y, z, c, e) { e = e || 3; [[W + 2 * e, e, 0, H / 2 + e / 2], [W + 2 * e, e, 0, -H / 2 - e / 2], [e, H, -W / 2 - e / 2, 0], [e, H, W / 2 + e / 2, 0]].forEach(k => b.add(Bx(k[0], k[1], e * .8), c, x + k[2], y + k[3], z)); },
        bottle(i, x, y, z, k, turn) { k = k || 1; s.spot(x, y, z, 6.6 * k); const r = REAGENTS[((i % 24) + 24) % 24]; b.add(bottleG(), r[3], x, y, z, 0, 0, 0, null, k); b.add(capG(), i % 3 ? 0x23262d : 0x1f4a9a, x, y + 14.6 * k, z, 0, 0, 0, null, k); t.add(tagG(), null, x, y + 4.9 * k, z, 0, turn || 0, 0, labelAt(i), k); },
        /** cupboards with a dark work top; length along the wall from a to c */
        counter(a, c, d) {
          d = d || 55; const L = c - a, m = (a + c) / 2, n = Math.max(1, Math.round(L / 48)), dw = L / n; b.add(Bx(L, 74, d - 6), 0xcfd5da, m, 8 + 37, (d - 6) / 2); b.add(Bx(L, 8, d - 14), 0x3a4049, m, 4, (d - 14) / 2); b.add(Bx(L + 2, 3.4, d), 0x343b46, m, 83.7, d / 2); b.add(Bx(L + 2, 8, 1.6), 0x343b46, m, 89, .9);
          for (let i = 0; i < n; i++) { const X = a + dw * (i + .5); b.add(Bx(dw - 2.4, 15, 1.4), 0xe6eaec, X, 73, d - 5.4); b.add(Bx(dw - 2.4, 52, 1.4), i % 2 ? 0x8fb0ba : 0xe6eaec, X, 37, d - 5.4); b.add(Bx(12, 1.2, 1.4), 0x7c858f, X, 73, d - 3.8); b.add(Bx(1.2, 12, 1.4), 0x7c858f, X + (i % 2 ? -1 : 1) * (dw / 2 - 7), 54, d - 3.8); }
        },
        beaker(x, y, z, r, h, c, lv) { s.spot(x, y, z, r * 1.5); q.add(La("bk" + [r, h], [[0, .2], [r, .2], [r, h], [r + .5, h + .4]]), null, x, y, z); if (c != null) b.add(Cy(r * .93, r * .93, h * lv), c, x, y + .3 + h * lv / 2, z); },
        flask(x, y, z, k, c) { s.spot(x, y, z, 9.4 * k); q.add(La("fk", [[0, .2], [6, .2], [6.2, .8], [2, 11.5], [2, 15.5], [2.5, 15.8]]), null, x, y, z, 0, 0, 0, null, k); if (c != null) b.add(Cy(4.3, 5.8, 4.2), c, x, y + 2.5 * k, z, 0, 0, 0, null, k); },
        round(x, y, z, c) { s.spot(x, y, z, 9); b.add(once("ringst", () => new T.TorusGeometry(4, .9, 8, sg)), 0x8a5c34, x, y + .9, z, Math.PI / 2); q.add(once("rf", () => new T.SphereGeometry(6.4, sg, 14)), null, x, y + 7, z); q.add(Cy(1.7, 1.7, 9, sg, true), null, x, y + 16, z); if (c != null) b.add(once("rfl", () => new T.SphereGeometry(5.9, sg, 10, 0, 7, Math.PI * .52, Math.PI * .48)), c, x, y + 7, z); },
        rack(x, y, z, cs) { const L = cs.length * 5 + 3; sd.add(Pl(L + 8, 16), null, x, y + .14, z, -Math.PI / 2, 0, 0, [1024, 0, 1024, 2048]); b.add(Bx(L, 1.2, 8), 0x9a6a3c, x, y + .6, z); b.add(Bx(L, 1.2, 8), 0x9a6a3c, x, y + 11, z); [-1, 1].forEach(s => b.add(Bx(1.2, 11, 8), 0x8a5c34, x + s * (L / 2 - .6), y + 5.8, z)); cs.forEach((c, i) => { const X = x + (i - (cs.length - 1) / 2) * 5; q.add(Cy(1.3, 1.3, 15, 12, true), null, X, y + 9, z); if (c != null) b.add(Cy(1.15, 1.15, 5, 12), c, X, y + 4.2, z); }); },
        microscope(x, y, z, r) { s.spot(x, y, z, 16); const f = b.frame.clone(); b.frame.multiply(new T.Matrix4().makeRotationY(r || 0).setPosition(x, y, z)); b.add(Bx(15, 2.6, 19), 0x2b3038, 0, 1.3, 0); b.add(Bx(5, 25, 5), 0xe6e8ea, 0, 14, -6.5); b.add(Bx(5, 5, 14), 0xe6e8ea, 0, 26, -2); b.add(Bx(13, 1, 12), 0x23262d, 0, 12, 1.5); b.add(Cy(1.9, 1.9, 13), 0x2b3038, 0, 31, 2, -.35); b.add(Cy(2.3, 2.3, 3), 0x15171c, 0, 37.4, -.4, -.35); b.add(Cy(2.6, 2.2, 3), 0x9aa3ad, 0, 21.8, 3); [-1.3, 1.3].forEach(k => b.add(Cy(.8, .6, 5), 0xc9ced4, k, 18.2, 3 + k * .4, 0, 0, k * .16)); [-1, 1].forEach(k => b.add(Cy(2.2, 2.2, 1.6), 0x23262d, k * 3.6, 9, -6.5, 0, 0, Math.PI / 2)); b.frame.copy(f); },
        balance(x, y, z) { sd.add(Pl(32, 36), null, x, y + .14, z, -Math.PI / 2, 0, 0, [1024, 0, 1024, 2048]); b.add(Bx(22, 5, 26), 0xeceff1, x, y + 2.5, z); b.add(Cy(7.5, 7.5, .8), 0xb9c0c6, x, y + 6.2, z - 4); t.add(Pl(12, 6), null, x, y + 5.1, z + 8, -Math.PI / 2, 0, 0, AT.lcd); },
        sink(x) { b.add(Bx(46, .7, 34), 0xaab2ba, x, 85.6, 28); b.add(Bx(39, .5, 27), 0x59626c, x, 86, 28); b.add(Cy(2, 2, .6), 0x23262d, x, 86.3, 28); b.add(Cy(1.3, 1.6, 24), 0xc9ced4, x, 97, 7); b.add(once("spout", () => new T.TorusGeometry(7, 1.1, 8, 18, Math.PI)), 0xc9ced4, x, 109, 14, 0, Math.PI / 2); b.add(Cy(1.1, 1.1, 4, 12), 0xc9ced4, x, 107, 21); [-1, 1].forEach(k => b.add(Bx(5, 1.2, 1.6), k < 0 ? 0xc8281e : 0x2f6fd0, x + k * 5, 92, 8)); },
        stool(x, z) { s.spot(x, 0, z, 26); b.add(Cy(16, 16, 3.4), 0x9a6a3c, x, 58, z); b.add(Cy(11, 11, 1.4), 0x3a4049, x, 55.6, z); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; b.add(Cy(1.2, 1.2, 56, 8), 0x59626c, x + Math.cos(a) * 12, 28, z + Math.sin(a) * 12, Math.sin(a) * .1, 0, -Math.cos(a) * .1); } b.add(once("rung", () => new T.TorusGeometry(13, .8, 6, 20)), 0x59626c, x, 20, z, Math.PI / 2); },
        /** legs, rails and drawers under a table top whose upper face is at 88 */
        under(x, z, W, dd, top) { if (top) b.add(Bx(W, 3, dd), 0x3b434f, x, 86.5, z); const y = top ? 85 : 86; b.add(Bx(W - 6, 13, dd - 6), 0xb98a57, x, y - 6.5, z); [-1, 1].forEach(i => { [-1, 1].forEach(j => b.add(Bx(6.5, y, 6.5), 0x8a5c34, x + i * (W / 2 - 6), y / 2, z + j * (dd / 2 - 6))); b.add(Bx(4, 5, dd - 18), 0x8a5c34, x + i * (W / 2 - 6), 16, z); }); b.add(Bx(W - 18, 5, 4), 0x8a5c34, x, 16, z); const n = Math.max(2, Math.round(W / 44)), dw = (W - 22) / n; for (let i = 0; i < n; i++) { const X = x - (W - 22) / 2 + dw * (i + .5); [-1, 1].forEach(j => { b.add(Bx(dw - 3, 9.6, 1), 0xd0a470, X, y - 6.6, z + j * (dd / 2 - 2.6)); b.add(Bx(9, 1.3, 1.6), 0x59626c, X, y - 6.4, z + j * (dd / 2 - 1.6)); }); } },
        done() { b.mesh(solidM, g); t.mesh(paperM, g); w.mesh(litM, g); const k = q.mesh(glassM, g); if (k) k.renderOrder = 1; const e = sd.mesh(shadeM, g); if (e) e.renderOrder = -1; const f = sw.mesh(wallShade, g); if (f) f.renderOrder = -2; return s; } };
      return s;
    }

    /* the table the experiment stands on */
    const own = side(bx0, bz0, 0); own.under(0, 0, bw, bd, false);
    const edge = .9; [[bw + 2 * edge, 2.2, edge, 0, bd / 2 + edge / 2], [bw + 2 * edge, 2.2, edge, 0, -bd / 2 - edge / 2]].forEach(k => own.b.add(Bx(k[0], k[1], k[2]), 0x8a5c34, k[3], 86.88, k[4])); [-1, 1].forEach(i => own.b.add(Bx(edge, 2.2, bd), 0x8a5c34, i * (bw / 2 + edge / 2), 86.88, 0));
    if (!bench || !bench.visible) own.b.add(Bx(bw, 2, bd), 0x5a4030, 0, 86.9, 0);
    [-1, 1].forEach(i => { own.stool(i * bw * .28, bd / 2 + 24); const X = i * (bw / 2 - 9), Z = -bd / 2 + 5; own.b.add(Cy(1, 1.7, 7), 0xc79a45, X, 91.5, Z); own.b.add(Cy(.5, .75, 5.4, 12), 0xc79a45, X, 94, Z + 2.6, Math.PI / 2 - .35); own.b.add(Bx(4.4, .7, .9), 0xe0b72c, X, 95.4, Z); }); own.done();

    /* the front wall: what the first view shows of it decides how large the board is */
    cam.updateMatrixWorld(true); const ray = (x, y) => { const v = new T.Vector3(x, y, .5).unproject(cam).sub(cam.position); if (v.z > -.02) return null; return v.multiplyScalar((zf - cam.position.z) / v.z).add(cam.position); };
    const c = ray(0, .86), L = ray(-.9, .4), R = ray(.9, .4), far = c ? c.distanceTo(cam.position) : 180, hv = Math.tan(19 * Math.PI / 180) * far;
    const cy0 = c ? Math.max(y0 + 38, Math.min(FL + HT - 16, c.y)) : 90, W = Math.max(64, Math.min(hv * 1.7, L && R ? Math.max(Math.abs(R.x - L.x), hv) : 1e9, 230, (cy0 - y0 - 3) / .545)), H = W * .47, u = W / 60, bx = Math.max(bx0 - 60, Math.min(bx0 + 60, c ? c.x : bx0)), top = cy0, by = top - H / 2, FG = side(bx0, zf, 0), fg = new T.Group(); fg.position.set(bx, 0, zf); FG.g.add(fg);
    const cv = document.createElement("canvas"), g = cv.getContext("2d"), px = lite ? 2 / 3 : 1; cv.width = lite ? 1024 : 1536; cv.height = lite ? 482 : 722;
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
    g.fillStyle = "#1d3d34"; g.fillRect(0, 0, cv.width, cv.height);
    // painted a moment after the lab has opened, so the pictures never hold the opening up
    setTimeout(() => { if (st.onFrame) draw(); }, lite ? 420 : 60); setTimeout(() => { if (!st.onFrame) return; ag.save(); ag.scale(AS / 2048, AS / 2048); paintAtlas(ag, dark, si); ag.restore(); atlas.needsUpdate = true; st.invalidate(); }, lite ? 760 : 120);
    const bm = std(0xffffff, { map: tex, roughness: .85, envMapIntensity: .15 }); if (dark) bm.color.setScalar(dim ? .5 : .74); mk(new T.PlaneGeometry(W, H), bm, 0, by, .3 * u, fg);
    const hx = bx - bx0, hy = by - FL, e = 1.5 * u, wd = 0x8a5c34; FG.cast(W + 2 * e, H + 2 * e, hx, hy); FG.frame(W, H, hx, hy, .5 * u, wd, e); FG.b.add(Bx(W * .8, .5 * u, 2.4 * u), wd, hx, hy - H / 2 - e, 1.4 * u);
    [[0xf7f5ee, -12, .2], [0xf3d66a, -9, -.3], [0xf0a6b4, -6.4, .1], [0xa9cff2, 9, .25]].forEach(k => FG.b.add(Cy(.3 * u, .3 * u, 2 * u, 12), k[0], hx + k[1] * u, hy - H / 2 - e + .55 * u, 1.8 * u, 0, k[2], Math.PI / 2)); FG.b.add(Bx(4.4 * u, .9 * u, 1.5 * u), 0xc9a06a, hx + 15 * u, hy - H / 2 - e + 1.05 * u, 1.6 * u); FG.b.add(Bx(4.4 * u, .6 * u, 1.55 * u), 0x33373f, hx + 15 * u, hy - H / 2 - e + .5 * u, 1.6 * u);
    // shelves of labelled bottles on both sides of the board
    const k0 = u * .37, sw = 23 * u; let n = 0; [-1, 1].forEach(s => { const x0 = hx + s * (W / 2 + 15.5 * u); for (let r = 0; r < 2; r++) { const y = hy - H / 2 + 1.5 * u + r * 10.5 * u; FG.cast(sw, 5 * u, x0, y - 1.5 * u); FG.b.add(Bx(sw, .7 * u, 4.8 * u), wd, x0, y, 2.4 * u); [-1, 1].forEach(k => FG.b.add(Bx(.5 * u, 2 * u, 3.4 * u), wd, x0 + k * sw * .42, y - 1.2 * u, 1.8 * u));
      if (physics && r === 1) { const Y = y + .35 * u; for (let i = 0; i < 3; i++) { const X = x0 + (i - 1) * 7 * u; if ((i + (s > 0)) % 2) { FG.b.add(Bx(4.6 * u, 4.6 * u, 2.6 * u), 0x23262d, X, Y + 2.3 * u, 2.6 * u); FG.b.add(Bx(4 * u, 2.4 * u, .1 * u), 0xf4f2ea, X, Y + 3.1 * u, 3.95 * u); FG.b.add(Bx(.12 * u, 1.9 * u, .1 * u), 0xc8281e, X, Y + 3 * u, 4.05 * u, 0, 0, .5 - i * .4); [-1, 1].forEach(k => FG.b.add(Cy(.35 * u, .35 * u, .5 * u, 10), k < 0 ? 0xc8281e : 0x111317, X + k * 1.2 * u, Y + 1 * u, 4 * u, Math.PI / 2)); } else [1.5, 1.15, .85].forEach((q, j) => { FG.b.add(Cy(q * u, q * u, q * 1.7 * u), 0xc79a45, X + (j - 1) * 2.4 * u, Y + q * .85 * u, 2.6 * u); FG.b.add(Cy(q * .4 * u, q * .3 * u, q * .8 * u), 0xc79a45, X + (j - 1) * 2.4 * u, Y + q * 2 * u, 2.6 * u); }); } n += 3; }
      else for (let j = 0; j < 6; j++, n++) FG.bottle(n * 5 + (s > 0 ? 3 : 0), x0 + (j - 2.5) * 3.7 * u, y + .35 * u, 2.7 * u, k0 * (.88 + ((n * 37) % 10) / 60), ((n * 53) % 7 - 3) * .05); } });
    const gap = Math.max(bw / 2 + 62, W * .5 + 30 * u + 14); if (RW - gap > 90) { FG.counter(-RW + 2, -gap); FG.counter(gap, RW - 2); }
    if (RW - gap > 90) { const cy = 85.4; [[-1, -gap - 24], [1, gap + 24]].forEach(k => { FG.rack(k[1], cy, 26, [0x2f9fe0, 0xe07a1a, null, 0x57b947, 0x8a1f9a]); FG.flask(k[1] + k[0] * 32, cy, 28, 1, k[0] > 0 ? 0xf07fae : 0x2f9fe0); FG.beaker(k[1] + k[0] * 52, cy, 24, 6, 15, 0xa9d6f2, .5); if (RW - gap > 190) FG.balance(k[1] + k[0] * 80, cy, 28); }); FG.sink(RW - 60); FG.sink(-RW + 60); }
    // gas pipe and sockets on the wall behind the table, below the board and its shelves
    { const py = Math.max(82, Math.min(hy - H / 2 - 6.5 * u, 100)); FG.b.add(Cy(.9, .9, gap * 2 - 4, 10), 0xb99a3c, 0, py, 2.6, 0, 0, Math.PI / 2); for (let i = -2; i <= 2; i++) FG.b.add(Bx(1.8, 3.4, 3.4), 0x59626c, i * gap * .42, py, 1.8);
      [-1, 1].forEach(k => { const X = k * bw * .3; FG.b.add(Cy(1.6, 1.6, 3.2, 12), 0xb8892c, X, py, 3, 0, 0, Math.PI / 2); FG.b.add(Bx(4.4, .8, 1.2), 0xc8281e, X, py + 2.3, 3); [0, 13].forEach(q => { const x = k * (bw / 2 + 4 + q); FG.b.add(Bx(11, 8, 1.2), 0xf0f2f1, x, py - 11, .7); [-2.6, 2.6].forEach(z => [-1, 1.3].forEach(v => FG.b.add(Cy(.5, .5, .4, 8), 0x23262d, x + z, py - 11 + v, 1.3, Math.PI / 2))); }); }); }
    // a wall clock that tells the time
    const ck = new T.Group(); ck.position.set(W / 2 + 15.5 * u, Math.min(FL + HT - 5 * u, by + H / 2 + 2.6 * u), .4 * u); fg.add(ck); { const X = hx + ck.position.x, Y = ck.position.y - FL; FG.round2(X, Y, 5.6 * u); FG.t.add(once("cl", () => new T.CircleGeometry(3.6 * u, 40)), null, X, Y, .5 * u, 0, 0, 0, AT.clock); FG.b.add(once("clr", () => new T.TorusGeometry(3.7 * u, .35 * u, 10, 48)), 0x2b2f38, X, Y, .5 * u); }
    const hm = std(0x14161b), hand = (l, w) => { const h = new T.PlaneGeometry(w * u, l * u); h.translate(0, l * u * .42, 0); return mk(h, hm, 0, 0, .2 * u, ck); }, hh = hand(2, .32), mh = hand(3, .2); mh.position.z = .24 * u; FG.done();

    /* the last window looks out on the student's own streak tree, at the size it has grown to */
    let treeAt = null;
    function treeWindow(to, x, y, z, w, h) {
      const tc = document.createElement("canvas"); tc.width = lite ? 384 : 768; tc.height = Math.round(tc.width * h / w); const q = tc.getContext("2d"), tt = new T.CanvasTexture(tc); tt.colorSpace = T.SRGBColorSpace; tt.anisotropy = 4;
      const m = new T.MeshBasicMaterial({ map: tt }); m.color.setScalar(dim ? .3 : 1); m.userData.lk = 1; const o = mk(new T.PlaneGeometry(w, h), m, x, y, z, to); o.rotation.y = Math.PI / 2; treeAt = new T.Vector3(x, y, z);
      const paint = p => { const W = tc.width, Hh = tc.height, a = AT.sky, s = AS / 2048; q.drawImage(ac, a[0] * s, (a[1] + 90) * s, 500 * s, 500 * s * Hh / W, 0, 0, W, Hh); const gy = Hh * .86, g2 = q.createLinearGradient(0, gy - Hh * .03, 0, Hh); g2.addColorStop(0, dark ? "#16281c" : "#5fa352"); g2.addColorStop(1, dark ? "#0c1710" : "#3c7a38"); q.fillStyle = g2; q.beginPath(); q.moveTo(0, gy + Hh * .015); q.quadraticCurveTo(W / 2, gy - Hh * .05, W, gy + Hh * .015); q.lineTo(W, Hh); q.lineTo(0, Hh); q.fill();
        if (p) { const k = Hh * p.size, by = gy + Hh * .012; q.fillStyle = "rgba(10,25,12,.3)"; q.beginPath(); q.ellipse(W * .5, by, k * .3, k * .035, 0, 0, 7); q.fill(); if (dark) q.filter = "brightness(.62) saturate(.85)"; q.drawImage(p.cv, W * .5 - k * .625, by - k * 1.125, k * 1.25, k * 1.25); q.filter = "none"; }
        tt.needsUpdate = true; st.invalidate(); };
      setTimeout(() => { if (st.onFrame) paint(null); }, lite ? 900 : 180);
      setTimeout(async () => { try { const p = await treePicture(T, st); if (st.onFrame && p) paint(p); } catch (e) { console.warn("streak tree window", e); } }, lite ? 2600 : 900);
    }

    /* left: windows, sink and glassware */
    const LG = side(bx0 - RW, cz, Math.PI / 2); LG.counter(-D / 2 + 58, D / 2 - 60);
    [-1, 0, 1].forEach((k, i) => { const X = k * D * .27, Ww = Math.min(D * .215, 118); if (k < 1) LG.w.add(Pl(Ww, 112), null, X, 186, .6, 0, 0, 0, [AT.sky[0] + i * 40, AT.sky[1] + 60, 600, 700]); else treeWindow(LG.g, bx0 - RW + .6, FL + 186, cz - X, Ww, 112); LG.frame(Ww, 112, X, 186, 2, 0xeef0ef, 5); if (k < 1) { LG.b.add(Bx(3, 112, 3), 0xeef0ef, X, 186, 2); LG.b.add(Bx(Ww, 3, 3), 0xeef0ef, X, 200, 2); } LG.b.add(Bx(Ww + 18, 3, 13), 0xdfe3e4, X, 126, 6); });
    LG.sink(0); { const y = 85.4; LG.rack(-70, y, 26, [0xd3202a, 0xf07a1a, 0xf6d32d, 0x57b947, 0x1d5fa8, 0x5a3a9a]); LG.beaker(-105, y, 24, 8, 19, 0x57b98a, .4); LG.beaker(-122, y, 34, 5, 12, null, 0); LG.flask(-40, y, 24, 1.1, 0xf6d32d); LG.round(46, y, 26, 0x2f7fd0); LG.flask(66, y, 32, .8, null); LG.microscope(100, y, 28, .5); LG.microscope(135, y, 28, -.3); for (let i = 0; i < 4; i++) LG.bottle(i * 7 + 2, -150 - i * 10, y, 20, 1, 0); } LG.done();

    /* right: door, fume cupboard and a glass-fronted cabinet */
    const RG = side(bx0 + RW, cz, -Math.PI / 2), hf = D / 2; { const X = -hf + 118; // door
      RG.b.add(Bx(98, 212, 3), 0x7fa3ad, X, 106, 1.5); RG.frame(98, 212, X, 106, 2, 0xe6eaec, 6); RG.w.add(Pl(38, 62), null, X, 156, 3.2, 0, 0, 0, [300, 1400, 180, 300]); RG.frame(38, 62, X, 156, 3.4, 0x5f8089, 2.4); RG.b.add(Bx(2.4, 14, 5), 0xc9ced4, X + 40, 104, 4); RG.b.add(Bx(98, 22, .6), 0xaab2ba, X, 14, 3.3); RG.w.add(Pl(44, 22), null, X, 236, 2.4, 0, 0, 0, AT.exit); RG.pic(AT.plate, 26, 13, X, 200, 3.4);
      const E = X + 66; RG.b.add(Cy(8, 8, 42), 0xc8281e, E, 72, 10); RG.b.add(once("dome", () => new T.SphereGeometry(8, sg, 8, 0, 7, 0, Math.PI / 2)), 0xc8281e, E, 93, 10); RG.b.add(Cy(2.4, 2.4, 6, 10), 0x23262d, E, 103, 10); RG.b.add(Bx(12, 2, 3), 0x23262d, E + 3, 107, 10); RG.b.add(Cy(1.2, 1.2, 28, 8), 0x23262d, E + 9.4, 88, 10, 0, 0, .1); RG.t.add(once("exl", () => new T.CylinderGeometry(8.1, 8.1, 20, 12, 1, true, -.8, 1.6)), null, E, 74, 10, 0, 0, 0, AT.ext); }
    { const X = 24, d = 78; RG.b.add(Bx(150, 84, d), 0xcfd5da, X, 42, d / 2); RG.b.add(Bx(156, 4, d + 4), 0x343b46, X, 86, d / 2); [-1, 1].forEach(k => { RG.b.add(Bx(8, 130, d), 0xe6eaec, X + k * 71, 153, d / 2); RG.b.add(Bx(68, 68, 1.4), 0xe6eaec, X + k * 36, 42, d + .6); RG.b.add(Bx(1.4, 14, 1.6), 0x7c858f, X + k * 6, 60, d + 2); }); RG.b.add(Bx(134, 130, 2), 0xaeb8c0, X, 153, 2); RG.b.add(Bx(150, 34, d), 0xe6eaec, X, 235, d / 2); RG.b.add(Bx(50, 48, 40), 0xb9c0c6, X, 276, 30); RG.q.add(Pl(134, 66), null, X, 186, d - 5); RG.b.add(Bx(134, 3, 4), 0x59626c, X, 152, d - 5); RG.pic(AT.warn, 44, 22, X - 40, 236, d + .5); RG.b.add(Bx(30, 14, .8), 0x23262d, X + 40, 236, d + .4); [0x57d08a, 0xf6c21c, 0xc8281e].forEach((c, i) => RG.b.add(Cy(1.8, 1.8, 1, 12), c, X + 32 + i * 8, 236, d + 1, Math.PI / 2)); RG.round(X - 30, 88, 36, 0x8a5a2a); for (let i = 0; i < 4; i++) RG.bottle(i + 1, X + 4 + i * 11, 88, 28, 1.05, 0); }
    { const X = hf - 90, W1 = 110, d = 38; RG.b.add(Bx(W1, 200, 2), 0x8a939c, X, 104, 1); [-1, 1].forEach(k => RG.b.add(Bx(3, 200, d), 0xb98a57, X + k * W1 / 2, 104, d / 2)); [4, 50, 84, 118, 152, 204].forEach(y => RG.b.add(Bx(W1, 3, d), 0xb98a57, X, y, d / 2)); RG.b.add(Bx(W1 - 2, 44, 2), 0xd0a470, X, 27, d); [52, 86, 120].forEach((y, r) => { for (let i = 0; i < 9; i++) RG.bottle(r * 9 + i * 2, X - 45 + i * 11.2, y - .4, 20, 1.02, 0); }); RG.t.add(Pl(100, 15.6), null, X, 161.6, 26, 0, 0, 0, AT.books); RG.b.add(Bx(100, 15, 20), 0xe9e4d6, X, 161, 15.6); [-1, 1].forEach(k => { RG.q.add(Pl(W1 / 2 - 4, 150), null, X + k * W1 / 4, 127, d); RG.frame(W1 / 2 - 7, 146, X + k * W1 / 4, 127, d, 0xb98a57, 3); }); } RG.done();

    /* behind the viewer: charts, a work bench and lab coats */
    const BG = side(bx0, zb, Math.PI); BG.counter(-RW + 90, RW - 90); [[188, 119, 0, 196], [62, 112, -138, 192], [62, 112, 138, 192], [98, 43, 228, 206], [98, 15, 228, 172]].forEach(k => BG.cast(k[0], k[1], k[2], k[3])); BG.pic(AT.periodic, 184, 115, 0, 196, 1.6); BG.frame(184, 115, 0, 196, 1.6, 0x34404f, 2.4); BG.pic(AT.safety, 58, 108, -138, 192, 1.6); BG.frame(58, 108, -138, 192, 1.6, 0xeef0ef, 2); BG.pic(AT.formula, 58, 108, 138, 192, 1.6); BG.frame(58, 108, 138, 192, 1.6, 0xeef0ef, 2); BG.pic(AT.spectrum, 98, 43, 228, 206, 1.6); BG.pic(AT.ph, 98, 15.4, 228, 172, 1.6);
    { const y = 85.4, X = -RW + 46; [-1, 0, 1].forEach(k => BG.microscope(-60 + k * 34, y, 28, k * .2)); BG.balance(30, y, 28); BG.rack(70, y, 26, [0x2f9fe0, null, 0xd3202a, 0xf6d32d]); BG.flask(104, y, 26, 1, 0x57b947); BG.beaker(126, y, 26, 7, 17, 0xf0c040, .45); for (let i = 0; i < 5; i++) BG.bottle(i * 3 + 9, -120 - i * 11, y, 22, 1.05, 0); BG.b.add(Bx(76, 8, 2.4), wd, X, 178, 1.4); [-24, 0, 24].forEach((k, i) => { BG.b.add(Cy(.9, .9, 8, 8), 0xc79a45, X + k, 177, 5, Math.PI / 2); BG.b.add(La("coat", [[2.4, 0], [8.4, -8], [8.8, -40], [11.6, -84], [10.8, -84.5]]), i === 1 ? 0xdfe8ee : 0xf6f7f5, X + k, 176, 11); [-1, 1].forEach(s => BG.b.add(Cy(3, 3.4, 50, 10), i === 1 ? 0xd3dde4 : 0xe9ebe9, X + k + s * 9.4, 142, 12, 0, 0, s * .06)); }); } BG.done();

    /* other tables, to the left and right of ours */
    const TG = [-1, 1].map(s => { const X = bx0 + s * (bw / 2 + 118), g = side(X, bz0 + 40, 0); g.under(0, 0, 130, 66, true); g.stool(-32, 56); g.stool(32, 56); g.stool(0, -56); const y = 88; if (s < 0) { g.microscope(-34, y, -4, .4); g.beaker(4, y, 6, 6, 15, 0x7ac0f0, .5); g.rack(36, y, -6, [0xe07a1a, 0x57b947, null]); g.b.add(Bx(22, 2, 28), 0x2f4f8a, 6, y + 1, -18, 0, .3); } else { g.balance(-34, y, 0); g.flask(-4, y, 8, 1, 0x57b98a); g.round(20, y, -8, 0xe0a030); g.bottle(4, 42, y, 6, 1, 0); g.bottle(6, 53, y, 2, 1, 0); g.b.add(Bx(24, 2.4, 30), 0x8a2f2f, 0, y + 1.2, -18, 0, -.2); } g.done(); return { g: g.g, x: X, z: bz0 + 40 }; });
    // lamps in the ceiling
    const lamp = new T.MeshBasicMaterial({ color: dim ? 0x3a4256 : 0xffffff }); lamp.userData.lk = 1; const lg = batch(T); [-1, 0, 1].forEach(i => [-1, 1].forEach(j => lg.add(Pl(120, 28), 0xffffff, bx0 + i * RW * .58, FL + HT - 1, cz + j * D * .24, Math.PI / 2))); lg.mesh(lamp, G); const LH = side(bx0, cz, 0); [-1, 0, 1].forEach(i => [-1, 1].forEach(j => { const X = i * RW * .58, Z = j * D * .24; [[126, 3, 0, 15.5], [126, 3, 0, -15.5], [3, 28, 61.5, 0], [3, 28, -61.5, 0], [120, 1.2, 0, 0]].forEach(k => LH.b.add(Bx(k[0], 3.4, k[1]), 0xd9dcde, X + k[2], HT - 1.8, Z + k[3])); })); LH.done();

    memo.forEach(x => x.dispose()); flr.receiveShadow = !lite; G.updateMatrixWorld(true); G.traverse(o => { if (o !== hh && o !== mh) o.matrixAutoUpdate = false; });
    const clock = () => { const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60; mh.rotation.z = -m * Math.PI / 30; hh.rotation.z = -(d.getHours() % 12 + m / 60) * Math.PI / 6; };
    // furniture that would stand between the viewer and the work steps aside
    // It dissolves over a quarter of a second instead of blinking away; the dissolving copies of the materials are used only during that time.
    const melt = [FG, BG, LG, RG].map(s => s.g).concat(TG.map(t => t.g)).map(g => ({ g, k: 1, to: 1, u: { value: 1 }, parts: [] }));
    melt.forEach(f => f.g.traverse(m => { if (!m.isMesh || Array.isArray(m.material)) return; const a = m.material, b = a.clone(), hook = a.onBeforeCompile, key = a.customProgramCacheKey; b.userData.lk = 1;
      b.onBeforeCompile = (sh, r) => { if (hook) hook.call(a, sh, r); sh.uniforms.lkMelt = f.u; sh.fragmentShader = "uniform float lkMelt;\n" + sh.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n if (fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) >= lkMelt) discard;"); };
      b.customProgramCacheKey = () => key.call(a) + "melt"; f.parts.push([m, a, b]); }));
    const wear = (f, i) => f.parts.forEach(p => { p[0].material = p[i]; });
    clock.warm = () => { melt.forEach(f => wear(f, 2)); try { st.renderer.compile(S, cam); } catch (e) {} melt.forEach(f => wear(f, 1)); };   // made ready beforehand, so the first turn does not stutter
    clock.drop = () => melt.forEach(f => f.parts.forEach(p => p[2].dispose()));
    let seen = false;
    clock.see = dt => {
      const p = cam.position, want = [p.z > zf + 62, p.z < zb - 62, p.x > bx0 - RW + 62, p.x < bx0 + RW - 84].concat(TG.map(t => !(Math.abs(p.x - t.x) < 95 && Math.abs(p.z - t.z) < 95) && (p.x - bx0) / (t.x - bx0) < 1)); let on = false;
      melt.forEach((f, i) => { const to = want[i] ? 1 : 0; if (f.k === to && f.to === to) return; const was = f.k > 0 && f.k < 1; f.to = to; f.k = seen ? Math.max(0, Math.min(1, f.k + (to ? 1 : -1) * dt / 240)) : to; f.u.value = f.k; f.g.visible = f.k > 0; const mid = f.k > 0 && f.k < 1; if (mid !== was) wear(f, mid ? 2 : 1); if (mid) on = true; });
      seen = true; return on;
    };
    return clock;
  }
  const DARK = { flame10: 1, cathode1: 1 };                    // these are watched in a dimmed room, as in a real laboratory
  const TIER = "px-look-tier";
  // graphics built into the processor: start with the light version, instead of stuttering first and stopping for a second to change over
  let chip = null; const builtIn = () => { if (chip === null) try { const g = document.createElement("canvas").getContext("webgl"), x = g.getExtension("WEBGL_debug_renderer_info"), n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension("WEBGL_lose_context").loseContext(); chip = /intel(?!.*arc)|radeon\(tm\) graphics|swiftshader|basic render/i.test(n); } catch (e) { chip = false; } return chip; };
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
    /** False for a part that was turned or shifted while it was built (a lens, a pin point): a fresh copy would lose that. */
    const sameBox = (a, b) => { if (!a.boundingBox) a.computeBoundingBox(); if (!b.boundingBox) b.computeBoundingBox(); const p = a.boundingBox, q = b.boundingBox, t = Math.max(.12 * Math.max(p.max.x - p.min.x, p.max.y - p.min.y, p.max.z - p.min.z), .03); return p.min.distanceTo(q.min) < t * 1.8 && p.max.distanceTo(q.max) < t * 1.8; };
    /** A river pebble in place of a faceted stone. */
    const pebble = r => cached("p" + f3(r), () => { const g = new T.IcosahedronGeometry(r, 3), p = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const u = v.clone().divideScalar(r), n = Math.sin(u.x * 3.4 + 1) * Math.cos(u.y * 3.9) + .5 * Math.sin(u.z * 6 + 2) * Math.cos(u.x * 5); v.multiplyScalar(1 + n * .1); p.setXYZ(i, v.x * 1.12, v.y * .86, v.z); const l = u.clone(); g.attributes.normal.setXYZ(i, l.x, l.y, l.z); } return g; });

    function flameFor(m) {
      const p = m.geometry.parameters, salt = Math.abs(p.radius - 1.6) < .01 && dim;
      m.layers.set(7); if (p.radius < .85 || (dim && !salt && Math.abs(p.radius - .9) < .01 && p.height > 4)) return;
      if (dim && !salt) return;                                // flame10 has one flame: the salt's cone drives it
      const k = salt ? 1 : p.height * 1.62 / 9.2, q = new T.Mesh(new T.PlaneGeometry(18, 16.5), flameMat(T)), H = 16.5 * k;
      q.scale.setScalar(k); q.renderOrder = 20; const warm = !salt && m.material.color.r > m.material.color.b;      // a burning strip has a yellow flame, not a gas one
      q.userData.warm = warm; if (warm) q.material.uniforms.gas.value = 0; q.userData.lkMade = 1; q.visible = false; q.material.uniforms.dk.value = dark ? 1 : 0;
      (salt ? S : m.parent).add(q); q.position.copy(salt ? new T.Vector3(0, 6.78, 0) : m.position); q.position.y += salt ? H / 2 : H / 2 - p.height / 2;
      const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, wq = new T.Quaternion(), e = new T.Euler();
      flames.push(time => {
        const on = seen(m); q.visible = on; if (!on) return false;
        const u = q.material.uniforms; u.t.value = time; if (warm) { u.amt.value = 1; u.col.value.setRGB(1, .42, .06); const s = m.scale.y; q.scale.setScalar(k * s); q.position.copy(m.position); q.position.y += (H - p.height) / 2 * s; }      // it stays on the burning edge if (!salt) u.op.value = Math.min(1, m.material.opacity / .7);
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
        let n = shape(m); if (n && !sameBox(g, n)) n = null; u.lkO = n ? g : null; if (n) m.geometry = n; u.lkG = m.geometry; mt = m.material;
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
      if (Math.abs(h - half) < half * .18 && mid.distanceTo(o.target) < half * .2) return; R.shadowMap.needsUpdate = true;
      half = h; mid.copy(o.target); key.target.position.copy(mid); key.position.set(mid.x - 16, mid.y + 34, mid.z + 20); key.target.updateMatrixWorld();
      const c = key.shadow.camera; c.left = c.bottom = -h; c.right = c.top = h; c.near = 1; c.far = 110; c.updateProjectionMatrix();
    }

    // quality steps: 0 full, 1 shadows every third frame, 2 the light version, 3 also less sharp, with shadows only when the scene settles
    let ema = 16, slow = 0, n = 0, since = 1e9, time = 0;
    try { tier = Math.min(3, +localStorage.getItem(TIER) || (phone ? (navigator.deviceMemory || 8) <= 4 ? 2 : 0 : builtIn() ? 2 : 0)); } catch (e) {}
    // On a computer screen the last step only lowers the sharpness while the view is turning; the moment it stops, the picture is sharp again.
    let soft = false, rest = 0, was = NaN; const soften = v => { if (phone || v === soft) return false; soft = v; st.setDpr(v ? Math.min(1.4, (window.devicePixelRatio || 1) * .78) : 1.75); return true; };
    const useTier = () => { R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true; st.setDpr(tier < 2 ? 2 : tier < 3 || !phone ? 1.75 : 1.4); };
    mid.copy(st.orbit.target); mid.x += .001; let clock = null; try { clock = room(T, st, def, dark, dim, mid, tier >= 2); } catch (e) { console.error(e); } polish(); useTier(); if (clock && clock.warm) clock.warm();
    let idle = 0, settled = false;
    // changed is false while only the camera turns: the light stands still, so the shadows are still right, and no part needs a new look
    st.onFrame = (dt, moving, changed) => {
      time += dt / 1000; since += dt; n++;
      if (tier > 2 && !phone) { const o = st.orbit, w = o.theta * 7 + o.phi * 11 + o.dist + o.target.x + o.target.y * 3 + o.target.z * 5; if (!(Math.abs(w - was) < 1e-4)) { was = w; soften(true); clearTimeout(rest); rest = setTimeout(() => soften(false), 160); } }
      if (changed && since > 450) { since = 0; polish(); if (clock) clock(); }
      fitLight(); if (clock && clock.see && clock.see(dt)) st.turn();
      let burning = false; flames.forEach(f => { burning = f(time) || burning; });
      if (changed && (tier < 1 || (tier < 3 ? n % 3 === 0 || !moving : !moving || n % 12 === 0))) R.shadowMap.needsUpdate = true;
      if (moving && !st.lookHold) { ema += (dt - ema) * .06; slow = ema > (phone || tier < 2 ? 25 : 19) ? slow + 1 : 0; if (slow > 45 && tier < 3) { tier++; slow = 0; ema = 20; useTier(); if (tier === 2) polish(); try { localStorage.setItem(TIER, tier); } catch (e) {} } }
      // a burning flame keeps moving at 30 frames a second even when nothing else does
      if (burning && !moving && !idle) idle = setTimeout(() => { idle = 0; st.invalidate(); }, 32);
      // once everything is still: one last pass for parts that were added late, with a fresh shadow
      else if (!moving && !burning) { if (settled) settled = false; else if (!idle) idle = setTimeout(() => { idle = 0; settled = true; since = 1e9; R.shadowMap.needsUpdate = true; st.invalidate(); }, 300); }
    };
    st.offLook = () => { clearTimeout(idle); clearTimeout(rest); if (clock && clock.drop) clock.drop(); st.onFrame = null; cache.forEach(g => g.dispose()); Object.values(M).forEach(m => m.dispose()); if (gauzeTex) gauzeTex.dispose(); };
    st.lookTier = () => tier;
    st.invalidate();
  };
})();
