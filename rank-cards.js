/* Lumen: name cards for places 1, 2 and 3 on the Ranking page.
   Six themes; the owner picks one on the Admin page (saved as "cardTheme" on the owner's profile, so everyone sees it).
     LumenCards.themes        [{ id, name }]
     LumenCards.card(id, r)   { cls, style, html } for place r (0, 1 or 2); html is the artwork, put first inside the row
   Every picture is drawn once as a small image. Only whole layers move (transform and opacity), so nothing is redrawn while it plays.
   Art units: the row is 118 high, the canvas 520 wide, and the main object of each picture is centred at x = 288. */
(function () {
  "use strict";
  const f = n => (+n).toFixed(1), rnd = s => () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0; return ((s ^ s >>> 13) >>> 0) / 4294967296; };
  let id = 0;
  const grad = (t, a, st) => { const i = "g" + ++id; return ["<" + t + 'Gradient id="' + i + '" ' + a + ">" + st.map(x => '<stop offset="' + x[0] + '" stop-color="' + x[1] + '"' + (x[2] != null ? ' stop-opacity="' + x[2] + '"' : "") + "/>").join("") + "</" + t + "Gradient>", "url(#" + i + ")"]; };
  /** One layer: the box x, y, w, h in art units, what is drawn in it (same units) and the name of its movement. */
  const L = (x, y, w, h, body, move, more) => '<i class="' + (move || "") + '" style="left:' + f(x / 5.2) + "%;top:" + f(y / 1.18) + "%;width:" + f(w / 5.2) + "%;height:" + f(h / 1.18) + "%;" + (more || "") + "background-image:url(&quot;data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + [x, y, w, h].map(f).join(" ") + '" preserveAspectRatio="none">' + body + "</svg>").replace(/'/g, "%27") + '&quot;)"></i>';
  const full = (body, move, more) => L(0, 0, 520, 118, body, move, more), glow = (x, y, r, c, a) => { const g = grad("radial", "", [[0, c, a], [.4, c, a * .4], [1, c, 0]]); return L(x - r, y - r, r * 2, r * 2, g[0] + '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + g[1] + '"/>', "nm-glow"); };
  const stars = (seed, n, c) => { const R = rnd(seed); let o = ""; for (let i = 0; i < n; i++) o += '<circle cx="' + f(90 + R() * 430) + '" cy="' + f(R() * 118) + '" r="' + f(.7 + R() * 1.1) + '" fill="' + (c || "#fff") + '" opacity="' + f(.4 + R() * .6) + '"/>'; return o; };
  const twinkle = (a, b) => full(stars(a, 26), "nm-tw") + full(stars(b, 26), "nm-tw nm-late");

  /* engraved metal */
  function metal(r) {
    const c = ["#6b4100", "#3d444e", "#5a2508"][r]; let o = "";
    for (let j = 0; j < 13; j++) { let d = ""; for (let t = 0; t <= 144; t++) { const th = t / 144 * 6.2832, q = 100 * (1 - j / 13 * .62) + 10 * Math.sin([12, 10, 8][r] * th + j * .42); d += (t ? "L" : "M") + f(288 + Math.cos(th) * q) + " " + f(59 + Math.sin(th) * q); } o += '<path d="' + d + 'Z" fill="none" stroke="' + c + '" stroke-width="1.100" opacity=".5"/>'; }
    return L(170, -59, 236, 236, o, "nm-turn") + '<i class="nm-shine" style="animation-delay:' + [0, .5, 1][r] + 's"></i>';
  }
  /* the light of the day */
  function sky(r) {
    const hill = (y, a, k, p, c) => { let d = "M60 118"; for (let x = 60; x <= 520; x += 8) d += "L" + x + " " + f(y + (118 - y) * Math.max(0, 1 - (x - 60) / 110) + Math.sin(x * k + p) * a + Math.sin(x * k * 2.3 + p * 2) * a * .4); return '<path d="' + d + 'L520 118Z" fill="' + c + '"/>'; };
    const S = [["#ffe9a8", "#ffd35c", 52, 27], ["#fdfcff", "#b9c8ff", 46, 24], ["#ffd9b0", "#ff7a45", 76, 29]][r], C = [["#7cb98a", "#4c9668", "#2b6e4c"], ["#34437d", "#232f61", "#151d42"], ["#8c3355", "#5f2148", "#371236"]][r];
    let o = '<circle cx="288" cy="' + S[2] + '" r="' + S[3] + '" fill="' + S[0] + '"/>'; if (r === 1) o += '<g fill="#c9cfe6" opacity=".6"><circle cx="280" cy="40" r="5.500"/><circle cx="295" cy="52" r="7"/><circle cx="298" cy="35" r="3.500"/><circle cx="281" cy="57" r="2.800"/></g>';
    const cloud = (x, y, s, a) => '<path transform="translate(' + x + " " + y + ") scale(" + s + ')" d="M0 0h70a9 9 0 0 0-8-13 15 15 0 0 0-27-6 12 12 0 0 0-20 6A9 9 0 0 0 0 0z" fill="#fff" opacity="' + a + '"/>';
    let bars = ""; for (let i = 0; i < 6; i++) bars += '<rect x="' + (180 + i * 48) + '" y="' + (16 + i * 17 % 36) + '" width="' + (60 + i * 23 % 46) + '" height="' + (2.5 + i % 3) + '" rx="2" fill="#ffc09a" opacity=".5"/>';
    return (r === 1 ? twinkle(3, 8) : "") + glow(288, S[2], S[3] * 3.8, S[1], .95) + full(o) + (r === 0 ? full(cloud(318, 44, .95, .85) + cloud(196, 32, .6, .7), "nm-drift") : r === 2 ? full(bars, "nm-drift") : "") + full(hill(92, 6, .021, 1 + r, C[0]) + hill(101, 5, .03, 3 + r, C[1]) + hill(110, 3, .041, 5 + r, C[2]));
  }
  /* sandakada pahana, turning very slowly */
  function moon(r) {
    const a = ["#ffd87a", "#e3ebf5", "#f0a36b"][r], b = ["#b9771c", "#8796ad", "#9c4a22"][r]; let o = '<circle cx="288" cy="118" r="112" fill="' + b + '" opacity=".28"/>';
    [112, 96, 93, 74, 71, 52, 49, 30].forEach(R => { o += '<circle cx="288" cy="118" r="' + R + '" fill="none" stroke="' + a + '" stroke-width="1.400"/>'; });
    const each = (n, s) => { for (let k = 0; k < n; k++) o += '<g transform="translate(288 118) rotate(' + f(k / n * 360) + ')">' + s + "</g>"; };
    each(54, '<path d="M-5-97.500C-5-103-1-104 .8-110 2-105 5.500-103 5-97.500Z" fill="' + a + '" opacity=".9"/>');
    each(30, '<path d="M-7-76C-9-83-5-90 1-90 6-90 8-85 5-82 3-80 0-82 1.500-85M-7-76C-3-78 3-77 7-76" fill="none" stroke="' + a + '" stroke-width="1.700" stroke-linecap="round"/>');
    each(26, '<path d="M0-70C5-66 6-59 0-54-6-59-5-66 0-70Z" fill="' + a + '" opacity=".85"/>'); each(18, '<path d="M-7-32C-9-41-3-45 0-48 3-45 9-41 7-32Z" fill="' + b + '" stroke="' + a + '" stroke-width="1.400"/>'); each(12, '<path d="M0-3C-7-12-6-22 0-28 6-22 7-12 0-3Z" fill="' + a + '" stroke="' + b + '"/>');
    return L(172, 2, 232, 232, o, "nm-turn");
  }
  /* flame test colours: sodium, copper, lithium */
  function flame(r) {
    const c = [["#ffb300", "#ffd75e", "#fff6cf"], ["#00a884", "#3fe0b0", "#d9fff0"], ["#d3123c", "#ff4d63", "#ffd9dc"]][r], up = 'x1="0" y1="1" x2="0" y2="0"';
    const v = grad("linear", up, [[0, "#4a7dff", .75], [.22, c[0], .9], [.7, c[1], .95], [1, c[1], .1]]), i = grad("linear", up, [[0, "#9cc0ff", .8], [.35, c[2], .95], [1, c[1], .2]]);
    const fl = (x, s, o, m) => L(x - 30 * s, 104 - 100 * s, 60 * s, 100 * s, v[0] + i[0] + '<g transform="translate(' + x + " 104) scale(" + s + ')"><path d="M-13 0C-27-24-20-44-8-62-3-71-3-84 3-98 6-82 17-70 20-52 24-32 20-14 13 0Z" fill="' + v[1] + '"/><path d="M-7 0C-14-15-10-28-3-40 0-46 0-52 2-59 5-49 11-42 11-30 12-17 9-7 7 0Z" fill="' + i[1] + '"/></g>', "nm-fl " + m, "opacity:" + o + ";");
    return glow(288, 62, 150, c[0], .7) + fl(240, .55, .5, "nm-late") + fl(338, .62, .5, "") + fl(288, 1, 1, "nm-mid") + full('<path d="M275 118v-13h26v13z" fill="#4a4d55"/><rect x="271" y="102" width="34" height="5" rx="2" fill="#7b7f8a"/>');
  }
  /* eclipse, Saturn, Mars */
  function space(r) {
    const R = rnd(31 + r), sky2 = twinkle(11 + r, 25 + r);
    if (r === 0) {
      let rays = ""; for (let k = 0; k < 44; k++) { const t = k / 44 * 6.2832 + R() * .1, l = 50 + R() * 40, p = (q, w) => f(288 + Math.cos(t + w) * q) + " " + f(59 + Math.sin(t + w) * q); rays += '<path d="M' + p(36, -.035) + "L" + p(l, 0) + "L" + p(36, .035) + 'Z" fill="#ffe2a0" opacity=".34"/>'; }
      return sky2 + glow(288, 59, 125, "#ff9a2e", 1) + L(196, -33, 184, 184, rays, "nm-turn") + full('<circle cx="288" cy="59" r="38" fill="#120a04"/><circle cx="288" cy="59" r="38.500" fill="none" stroke="#fff6da" stroke-width="2"/>') + glow(315, 33, 20, "#ffffff", 1);
    }
    if (r === 1) {
      const g = grad("linear", 'x1="0" y1="0" x2="0" y2="1"', [[0, "#f1ead9"], [.22, "#d5c7a8"], [.36, "#efe6d0"], [.52, "#c3b290"], [.68, "#e2d6bb"], [1, "#8d8068"]]), s = grad("radial", 'cx=".32" cy=".3" r=".85"', [[.4, "#000", 0], [1, "#05070f", .75]]);
      const e = (x, w, c, a) => '<ellipse rx="' + x + '" ry="' + f(x * .27) + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" opacity="' + a + '"/>', all = e(56, 5, "#b9ab8c", .75) + e(65, 9, "#e7dcc2", .9) + e(75.5, 5, "#a99b7d", .7) + e(82, 2, "#d8ccb0", .5);
      return sky2 + L(196, 4, 184, 110, g[0] + s[0] + '<clipPath id="kk"><rect x="-90" y="0" width="180" height="60"/></clipPath><g transform="translate(288 59) rotate(-18)">' + all + '<circle r="37" fill="' + g[1] + '"/><circle r="37" fill="' + s[1] + '"/><g clip-path="url(#kk)">' + all + "</g></g>", "nm-float");
    }
    const g = grad("radial", 'cx=".32" cy=".3" r=".9"', [[0, "#ffb487"], [.45, "#d8653a"], [.8, "#7e2c18"], [1, "#2c0e0a"]]); let o = g[0] + '<clipPath id="kk"><circle cx="288" cy="74" r="60"/></clipPath><circle cx="288" cy="74" r="60" fill="' + g[1] + '"/><g clip-path="url(#kk)"><path d="M228 58c24-10 44 6 70 0s40-2 60 6v14c-26-8-44 4-66 4s-44-10-64-4z" fill="#8a351d" opacity=".5"/><path d="M268 17c14-4 30-2 40 3-8 6-30 7-40-3z" fill="#fff1e6" opacity=".85"/>';
    for (let i = 0; i < 12; i++) { const x = 244 + R() * 86, y = 34 + R() * 66, q = 2 + R() * 6; o += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(q) + '" fill="#6a2413" opacity=".5"/><path d="M' + f(x - q) + " " + f(y) + "a" + f(q) + " " + f(q) + " 0 0 0 " + f(2 * q) + ' 0" fill="none" stroke="#ffc09c" opacity=".6"/>'; }
    return sky2 + glow(288, 74, 105, "#ff6a35", .4) + full(o + "</g>") + full('<circle cx="212" cy="30" r="5" fill="#b9a08d"/>', "nm-drift");
  }
  /* oak branches from the streak tree */
  function oak(r) {
    const R = rnd(91 + r), C = [["#ffd977", "#e7a92e", "#b77410"], ["#eef5fb", "#bccddd", "#8299b0"], ["#f0935a", "#cf5b2c", "#93371a"]][r], w = ["#6b4420", "#5b6675", "#4a2415"][r], all = [];
    const leaf = (x, y, a, s, c) => '<g transform="translate(' + f(x) + " " + f(y) + ") rotate(" + f(a) + ") scale(" + s.toFixed(2) + ')"><path d="M0 0C3-3 2-6 6-8 10-9 9-13 6-14 5-17 10-17 12-20 13-24 9-25 6-26 5-28 9-30 8-34 6-39 2-39 0-42-2-39-6-39-8-34-9-30-5-28-6-26-9-25-13-24-12-20-10-17-5-17-6-14-9-13-10-9-6-8-2-6-3-3 0 0Z" fill="' + c + '"/><path d="M0 4V-38M0-9L6-13M0-9L-6-13M0-19L8-23M0-19L-8-23M0-28L5-33M0-28L-5-33" stroke="' + C[2] + '" fill="none" opacity=".75"/></g>';
    let o = ""; [[520, 6, 440, 22, 330, 20, 214, 50], [420, 18, 370, 60, 330, 88, 290, 108], [350, 22, 310, 44, 270, 66, 236, 92], [500, 12, 470, 60, 440, 90, 400, 114]].forEach((b, n) => {
      o += '<path d="M' + b[0] + " " + b[1] + "C" + b.slice(2).join(" ") + '" fill="none" stroke="' + w + '" stroke-width="' + (n ? 3 : 5.5) + '" stroke-linecap="round"/>'; const N = n ? 5 : 10;
      for (let k = 1; k <= N; k++) { const t = k / N, u = 1 - t, at = i => u * u * u * b[i] + 3 * u * u * t * b[2 + i] + 3 * u * t * t * b[4 + i] + t * t * t * b[6 + i]; for (const sd of [-1, 1]) all.push([at(0), at(1), k === N && sd > 0 ? -100 : (sd < 0 ? -42 : -150) + R() * 36 - 18, .66 + R() * .42, C[Math.floor(R() * 3)]]); }
    });
    all.sort(() => R() - .5).forEach(l => { o += leaf(...l); });
    const nut = (x, y, a) => '<g transform="translate(' + x + " " + y + ") rotate(" + a + ') scale(1.150)"><path d="M0-10V-17" stroke="' + w + '" stroke-width="2.500"/><path d="M-8-2C-9 9-3 15 0 18 3 15 9 9 8-2Z" fill="' + ["#b8691c", "#8a97a8", "#8a3d1a"][r] + '"/><path d="M-10-1C-11-9-5-12 0-12 5-12 11-9 10-1 5 1-5 1-10-1Z" fill="' + ["#7a4a1c", "#d9e4ee", "#5a2a14"][r] + '"/></g>'; o += nut(292, 66, 8) + nut(310, 70, -14);
    const fall = r === 1 ? n => stars(60 + n, 14) : n => leaf(250 + n * 60, 40, 30 + n * 80, .6, C[n]);
    return full(o, "nm-sway") + full(fall(0), "nm-fall") + full(fall(1), "nm-fall nm-late");
  }

  const W = "#fff", T = [
    ["space", "Night sky", space, [["#0d0906", "#1f1208", "#ffcb61"], ["#0a0d18", "#141a31", "#e9dfc6"], ["#100a0c", "#231016", "#f79a70"]]],
    ["metal", "Engraved metal", metal, [["#d3b05a", "#b07d24", "#4a2c00", "#352000"], ["#b9c0c9", "#808b99", "#262d37", "#181d24"], ["#bf8860", "#8a4726", "#451a06", "#2f1204"]]],
    ["sky", "Light of the day", sky, [["#1a5794", "#4d9cd6", "#ffd86b"], ["#0b1030", "#2a3a86", "#dfe5ff"], ["#3a1245", "#c25a4e", "#ffc09a"]]],
    ["moon", "Moonstone", moon, [["#2b0a10", "#5c1420", "#ffd87a"], ["#0a1626", "#17324f", "#e3ebf5"], ["#0b1c17", "#173a2e", "#f0a36b"]]],
    ["flame", "Flame test", flame, [["#17130b", "#2a1f0a", "#ffcf4a"], ["#0a1614", "#0a2a24", "#4fe3b8"], ["#180b0f", "#2e0c16", "#ff8291"]]],
    ["oak", "Oak branch", oak, [["#1d2f1c", "#35502a", "#ffd35f"], ["#1b2938", "#3b5168", "#e6f0f8"], ["#27130f", "#4d221a", "#f9a878"]]]
  ], made = {};
  function card(theme, r) {
    const t = T.find(x => x[0] === theme); if (!t || r > 2) return null;
    const k = theme + r, c = t[3][r]; if (!made[k]) made[k] = '<span class="nc-art" aria-hidden="true">' + t[2](r) + '</span><span class="nc-fade" aria-hidden="true"></span>';
    return { cls: "nc nc-" + theme + " nc-r" + (r + 1), style: "--c1:" + c[0] + ";--c2:" + c[1] + ";--cn:" + c[2] + ";--ct:" + (c[3] || W), html: made[k] };
  }

  const st = document.createElement("style");
  st.textContent = `
.nc.nc.nc{--h:84px;--fx:118px;position:relative;isolation:isolate;overflow:hidden;color:var(--ct);background:linear-gradient(90deg,var(--c1),var(--c2))!important;border-radius:20px;contain:paint}
.nc.nc-r2.nc{--h:76px}.nc.nc-r3.nc{--h:70px}
#rankList#rankList .nc{height:var(--h);padding-block:0;margin-bottom:6px;grid-template-columns:32px 42px minmax(0,1fr) auto;padding-right:248px}
.nc.nc::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--cn) 34%,transparent);pointer-events:none}.nc-metal.nc::after{box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.3)}
#rankList#rankList .nc.me::after{box-shadow:inset 0 0 0 2.5px var(--cn)}
.nc.nc>.nc-art{position:absolute;z-index:-2;top:0;height:var(--h);width:calc(var(--h)*4.4068);right:calc(var(--fx) - var(--h)*1.9661);pointer-events:none}.nc-art i{position:absolute;display:block;background:center/100% 100% no-repeat}
.nc.nc>.nc-fade{position:absolute;z-index:-1;inset:0 auto 0 0;width:calc(100% - var(--fx) + 10px);background:linear-gradient(90deg,var(--c1) calc(100% - var(--h)*2.6),transparent);pointer-events:none}
#rankList#rankList .nc .pos{color:var(--cn);font-size:2.2rem}#rankList#rankList .nc .avatar{background:rgba(0,0,0,.4);color:#fff;box-shadow:none;border:0;outline:0}#rankList#rankList .nc-metal .avatar{background:var(--cn)}
#rankList#rankList .nc .name{color:var(--ct);text-shadow:0 0 3px var(--c1),0 0 5px var(--c1),0 0 9px var(--c1)}#rankList#rankList .nc .bio{color:var(--ct);opacity:.84}#rankList#rankList .nc .meter{display:none}
#rankList#rankList .nc .mins{color:var(--ct);font-weight:700;text-align:center;padding:5px 10px;border-radius:99px;background:rgba(0,0,0,.42)}#rankList#rankList .nc-metal .mins{background:rgba(255,255,255,.42)}
#rankList#rankList .nc .live{color:#6ff0a0}#rankList#rankList .nc-metal .live{color:#0b4a22}.nc .vb.crown.vb{stroke:#ffb765}.nc-metal .vb.crown.vb{stroke:#4a1c00}
@media (max-width:760px){.nc.nc.nc.nc{--h:66px;--fx:98px}.nc.nc>.nc-fade{width:calc(100% - var(--fx) + 34px);background:linear-gradient(90deg,var(--c1) calc(100% - 150px),color-mix(in srgb,var(--c1) 62%,transparent) calc(100% - 76px),transparent)}#rankList#rankList .nc{margin-bottom:5px;padding-right:12px;grid-template-columns:24px 36px minmax(0,1fr) auto}#rankList#rankList .nc .pos{font-size:1.9rem}#rankList#rankList .nc .mins{font-size:.84rem;padding:4px 8px}#rankList#rankList .nc .bio{max-width:calc(100% - 44px)}}
.nm-glow{animation:nmGlow 4.5s ease-in-out infinite alternate}@keyframes nmGlow{from{opacity:.72;transform:scale(.95)}to{opacity:1;transform:scale(1.05)}}
.nm-tw{animation:nmTw 3.6s ease-in-out infinite alternate}@keyframes nmTw{from{opacity:.25}to{opacity:.95}}
.nm-turn{animation:nmTurn 140s linear infinite}@keyframes nmTurn{to{transform:rotate(360deg)}}
.nm-drift{animation:nmDrift 14s ease-in-out infinite alternate}@keyframes nmDrift{from{transform:translateX(-1.2%)}to{transform:translateX(2.2%)}}
.nm-float{animation:nmFloat 7s ease-in-out infinite alternate}@keyframes nmFloat{from{transform:translateY(-2%) rotate(-1.2deg)}to{transform:translateY(2.5%) rotate(1.2deg)}}
.nm-fl{transform-origin:50% 100%;animation:nmFl 1.5s ease-in-out infinite alternate}.nm-fl.nm-mid{animation-duration:1.9s}@keyframes nmFl{0%{transform:scale(1,.96) skewX(-1.2deg)}45%{transform:scale(.96,1.03) skewX(1deg)}100%{transform:scale(1.03,.99) skewX(-.4deg)}}
.nm-sway{transform-origin:100% 0;animation:nmSway 6s ease-in-out infinite alternate}@keyframes nmSway{from{transform:rotate(-.6deg)}to{transform:rotate(.9deg)}}
.nm-fall{animation:nmFall 11s linear infinite}@keyframes nmFall{0%{transform:translate(1.5%,-60%);opacity:0}15%{opacity:.9}75%{opacity:.9}100%{transform:translate(-4%,85%);opacity:0}}
.nm-late{animation-delay:-2.3s}.nm-fall.nm-late{animation-delay:-5.5s}
.nc-art .nm-shine{top:-20%;height:140%;width:16%;left:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);animation:nmShine 7s ease-in-out infinite}@keyframes nmShine{0%,50%{transform:translateX(-200%) skewX(-18deg);opacity:0}58%{opacity:1}92%{opacity:1}100%{transform:translateX(720%) skewX(-18deg);opacity:0}}
@media (prefers-reduced-motion:reduce){.nc-art i{animation:none!important}.nc-art .nm-shine,.nc-art .nm-fall{display:none}}`;
  document.head.appendChild(st);
  window.LumenCards = { themes: T.map(t => ({ id: t[0], name: t[1] })), card };
})();
