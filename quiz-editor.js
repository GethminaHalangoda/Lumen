/* Lumen: the picture editor (downloaded only when it is opened): for moderators who review a quiz, and for verified students with own: true.
     LumenQuizEditor.open({ quiz, pics: { q: canvas, 0: canvas... }, about, light, levelForm, levels, back(done), post(out, { lv, pts }) })
     LumenQuizEditor.back()  -> true when it was open (Escape and the Android back button)
   Everything is done on the picture at its full size. The view only zooms, so a stroke at 800% is exact to a part of a pixel. */
(function () {
  "use strict";
  const H = window.Lumen, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const ic = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>", MAX = 8;
  const I = {
    move: '<path d="M12 3v18M3 12h18M12 3l-2.500 2.500M12 3l2.500 2.500M12 21l-2.500-2.500M12 21l2.500-2.500M3 12l2.500-2.500M3 12l2.500 2.500M21 12l-2.500-2.500M21 12l-2.500 2.500"/>', clean: '<path d="M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800zM18.500 15.500l.8 2.200 2.200.8-2.200.8-.8 2.200-.8-2.200-2.200-.8 2.200-.8z"/>',
    crop: '<path d="M7 2.500V17h14.500M2.500 7H17v14.500"/>', wand: '<path d="M4 20L15 9M14 3v3M20 9h-3M18.500 4.500l-2 2M11 5l1 1M19 13l-1-1"/>', erase: '<path d="M8.500 19.500H20M4.500 15.500l9-10a2 2 0 0 1 2.800-.1l3.300 3a2 2 0 0 1 .1 2.800l-7.400 8.300H8.500z"/>',
    pen: '<path d="M4 20l1.200-4.500L16.500 4.200a2 2 0 0 1 2.800 0l.5.5a2 2 0 0 1 0 2.800L8.500 18.800z"/>', line: '<path d="M4.500 19.500l15-15"/>', arrow: '<path d="M4.500 19.500l14-14M10.500 5h8.500v8.500"/>', rect: '<rect x="4" y="6" width="16" height="12" rx="1"/>', text: '<path d="M5 6.500V5h14v1.500M12 5v14M9.500 19h5"/>',
    undo: '<path d="M8.500 5L4 9.500 8.500 14M4.500 9.500H14a5.500 5.500 0 0 1 0 11h-3"/>', redo: '<path d="M15.500 5L20 9.500 15.500 14M19.500 9.500H10a5.500 5.500 0 0 0 0 11h3"/>', eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    turnL: '<path d="M4 4.500V10h5.500M4.500 9.500a8 8 0 1 1-.4 5"/>', turnR: '<path d="M20 4.500V10h-5.500M19.500 9.500a8 8 0 1 0 .4 5"/>'
  };
  const st = document.createElement("style");
  st.textContent = `
.qe{position:fixed;inset:0;z-index:3150;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;background:#101013;color:#f5f2ef;font-size:.92rem;-webkit-user-select:none;user-select:none;padding:var(--sat,env(safe-area-inset-top)) 0 var(--sab,env(safe-area-inset-bottom))}
.qe button{font:inherit;color:inherit;cursor:pointer}.qe svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.qe-t,.qe-v{display:flex;align-items:center;gap:8px;padding:10px 12px}.qe-t>div{flex:1;min-width:0}.qe-t b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qe-t small{display:block;color:#aaa49d;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.qe-i{flex:none;width:44px;height:44px;border:0;border-radius:50%;display:grid;place-items:center;background:#ffffff17}.qe-i:disabled{opacity:.32;cursor:default}.qe-i.on{background:#f5f2ef;color:#101013}
.qe-b{min-height:44px;padding:0 18px;border:0;border-radius:99px;background:#ffffff17;font-weight:650!important}.qe .qe-go{background:#2fae68;color:#06170d}.qe-b:disabled{opacity:.5}
.qe-s{position:relative;overflow:hidden;background:#1d1d22;touch-action:none;outline:none}.qe-s canvas{position:absolute;inset:0;width:100%;height:100%}
.qe-p{position:absolute;left:50%;top:10px;transform:translateX(-50%);display:flex;gap:6px;width:max-content;max-width:calc(100% - 20px);overflow:auto;scrollbar-width:none}.qe-p button{flex:none;min-height:40px;padding:0 14px;border:0;border-radius:99px;background:#101013cc;display:flex;align-items:center;gap:8px;font-weight:600}.qe-p button[aria-pressed="true"]{background:#f5f2ef;color:#101013}.qe-p i{width:9px;height:9px;border-radius:50%;background:#e5a33c}.qe-p i.ok{background:#2fae68}
.qe-l{position:absolute;left:10px;bottom:10px;padding:7px 13px;border-radius:99px;font-size:.82rem;font-weight:600;background:#4a3206;color:#ffd77a;pointer-events:none}.qe-l.ok{background:#0d3a22;color:#8df0b4}
.qe-z{position:absolute;right:10px;bottom:10px;display:flex;align-items:center;gap:4px;padding:3px;border-radius:99px;background:#101013cc}.qe-z output{min-width:52px;text-align:center;font-size:.82rem;font-variant-numeric:tabular-nums}.qe-z .qe-i{width:40px;height:40px;background:none;font-size:1.3rem}
.qe-m{position:absolute;width:132px;height:132px;border-radius:50%;border:3px solid #f5f2ef;overflow:hidden;pointer-events:none;box-shadow:0 4px 18px #0008;top:60px;left:14px}.qe-m[hidden]{display:none}.qe-m canvas{position:static;width:126px;height:126px;display:block}
.qe-f{background:#17171b;max-height:46vh;overflow:auto}.qe-o{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;padding:12px 14px 4px;min-height:62px}.qe-o label,.qe-o .sl{display:flex;align-items:center;gap:10px;flex:1 1 230px;min-width:0}.qe-o .sl span{flex:none;width:92px}.qe-o output{flex:none;min-width:44px;text-align:right;font-variant-numeric:tabular-nums}
.qe-o input[type=range]{flex:1;min-width:0;height:34px;margin:0;accent-color:#f5f2ef;touch-action:none}.qe-o p{margin:0;color:#aaa49d;flex:1 1 200px;line-height:1.4}.qe-o input[type=text]{flex:1;min-width:120px;height:46px;padding:0 14px;border:0;border-radius:14px;background:#ffffff14;color:inherit;font:inherit;-webkit-user-select:text;user-select:text}
.qe-c{display:flex;gap:8px}.qe-c button{width:38px;height:38px;border-radius:50%;border:3px solid #17171b;outline:2px solid #ffffff2b;background:var(--c);padding:0}.qe-c button[aria-pressed="true"]{outline:2.5px solid #f5f2ef}
.qe-pad{display:grid;grid-template-columns:repeat(4,44px);gap:6px}.qe-k{display:flex;gap:4px;padding:8px 10px 10px;overflow-x:auto;scrollbar-width:none}.qe-k button{flex:1 0 62px;min-height:58px;border:0;border-radius:16px;background:none;display:grid;place-items:center;align-content:center;gap:3px;font-size:.74rem;color:#c9c3cf}.qe-k button[aria-pressed="true"]{background:#ffffff1c;color:#fff}
.qe-end{position:absolute;inset:0;z-index:3;display:grid;place-items:center;padding:14px;background:#000a;overflow:auto;-webkit-user-select:auto}.qe-end[hidden]{display:none}
@media(min-width:761px){.qe-f{max-height:none}.qe-k{justify-content:center}.qe-k button{flex:0 0 84px}.qe-o{justify-content:center}.qe-o label,.qe-o .sl{flex:0 1 330px}.qe-o .sl span{width:auto;min-width:72px}.qe-o p{flex:0 1 auto}}`;
  document.head.appendChild(st);

  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const ctx = c => c.getContext("2d", { willReadFrequently: true });
  const copy = c => { const n = canvas(c.width, c.height); ctx(n).drawImage(c, 0, 0); return n; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- picture work ---------- */
  /** What the paper looks like without the drawing: the brightest part of each small square, spread and smoothed. Shadows and yellow light come out of a photo when it is divided by this. */
  function paper(c) {
    const n = Math.max(12, Math.round(Math.max(c.width, c.height) / 44)), gw = Math.ceil(c.width / n), gh = Math.ceil(c.height / n), d = ctx(c).getImageData(0, 0, c.width, c.height).data; let m = new Float32Array(gw * gh * 3);
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      const L = []; for (let y = gy * n; y < Math.min(c.height, gy * n + n); y += 2) for (let x = gx * n; x < Math.min(c.width, gx * n + n); x += 2) { const i = (y * c.width + x) * 4; L.push([d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11, i]); }
      L.sort((a, b) => b[0] - a[0]); const k = Math.max(1, L.length >> 2); let r = 0, g = 0, b = 0; for (let j = 0; j < k; j++) { const i = L[j][1]; r += d[i]; g += d[i + 1]; b += d[i + 2]; }
      const o = (gy * gw + gx) * 3; m[o] = r / k; m[o + 1] = g / k; m[o + 2] = b / k;
    }
    const pass = f => { const t = new Float32Array(m.length); for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) for (let k = 0; k < 3; k++) { let s = 0, c2 = 0, mx = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= gw || Y >= gh) continue; const v = m[(Y * gw + X) * 3 + k]; s += v; c2++; if (v > mx) mx = v; } t[(y * gw + x) * 3 + k] = f ? mx : s / c2; } m = t; };
    pass(true); pass(true); pass(false); pass(false); return { m, gw, gh, n };
  }
  /** v: { white, light, contrast, sharp, gray, invert }. Reads src, returns a new canvas. */
  function adjust(src, v, memo) {
    const w = src.width, h = src.height, out = copy(src), g = ctx(out), im = g.getImageData(0, 0, w, h), d = im.data;
    if (v.invert) for (let i = 0; i < d.length; i += 4) { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; }
    if (v.white > 0) {
      const key = v.invert ? "pi" : "p"; if (!memo[key]) { let s = src; if (v.invert) { s = canvas(w, h); ctx(s).putImageData(im, 0, 0); } memo[key] = paper(s); }
      const { m, gw, gh, n } = memo[key], s = v.white / 100, lo = 70 * s, hi = 255 - 62 * s;
      for (let y = 0, i = 0; y < h; y++) {
        const fy = clamp(y / n - .5, 0, gh - 1), y0 = fy | 0, y1 = Math.min(gh - 1, y0 + 1), ty = fy - y0;
        for (let x = 0; x < w; x++, i += 4) {
          const fx = clamp(x / n - .5, 0, gw - 1), x0 = fx | 0, x1 = Math.min(gw - 1, x0 + 1), tx = fx - x0, a = (y0 * gw + x0) * 3, b = (y0 * gw + x1) * 3, c = (y1 * gw + x0) * 3, e = (y1 * gw + x1) * 3;
          for (let k = 0; k < 3; k++) { const p = (m[a + k] * (1 - tx) + m[b + k] * tx) * (1 - ty) + (m[c + k] * (1 - tx) + m[e + k] * tx) * ty, z = d[i + k] / Math.max(24, p) * 255; d[i + k] = d[i + k] * (1 - Math.min(1, s * 4)) + clamp((z - lo) / (hi - lo) * 255, 0, 255) * Math.min(1, s * 4); }
        }
      }
    }
    const br = v.light * 1.1, ct = v.contrast >= 0 ? 1 + v.contrast / 45 : 1 + v.contrast / 130;
    if (br || ct !== 1 || v.gray) for (let i = 0; i < d.length; i += 4) {
      if (v.gray) d[i] = d[i + 1] = d[i + 2] = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
      for (let k = 0; k < 3; k++) d[i + k] = (d[i + k] - 128) * ct + 128 + br;
    }
    if (v.sharp > 0) {
      const o = new Uint8ClampedArray(d), s = v.sharp / 100 * 1.6, W = w * 4;
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = (y * w + x) * 4; for (let k = 0; k < 3; k++) { const j = i + k, a = (o[j - W - 4] + o[j - W + 4] + o[j + W - 4] + o[j + W + 4] + 2 * (o[j - W] + o[j + W] + o[j - 4] + o[j + 4]) + 4 * o[j]) / 16; d[j] = o[j] + (o[j] - a) * s; } }
    }
    g.putImageData(im, 0, 0); return out;
  }
  /** Makes one joined area of a similar colour white, starting at the pixel that was tapped. */
  function flood(c, x, y, tol) {
    x = Math.floor(x); y = Math.floor(y); const w = c.width, h = c.height; if (x < 0 || y < 0 || x >= w || y >= h) return 0;
    const g = ctx(c), im = g.getImageData(0, 0, w, h), d = im.data, o = (y * w + x) * 4, R = d[o], G = d[o + 1], B = d[o + 2], T = tol * 4.4, hit = new Uint8Array(w * h), q = [y * w + x]; let n = 0;
    const near = p => { const i = p * 4; return Math.max(Math.abs(d[i] - R), Math.abs(d[i + 1] - G), Math.abs(d[i + 2] - B)) <= T; }; hit[q[0]] = 1;
    while (q.length) { const p = q.pop(), X = p % w; n++; if (X > 0 && !hit[p - 1] && near(p - 1)) { hit[p - 1] = 1; q.push(p - 1); } if (X < w - 1 && !hit[p + 1] && near(p + 1)) { hit[p + 1] = 1; q.push(p + 1); } if (p >= w && !hit[p - w] && near(p - w)) { hit[p - w] = 1; q.push(p - w); } if (p < w * (h - 1) && !hit[p + w] && near(p + w)) { hit[p + w] = 1; q.push(p + w); } }
    for (let p = 0, i = 0; p < hit.length; p++, i += 4) if (hit[p]) d[i] = d[i + 1] = d[i + 2] = 255;
    g.putImageData(im, 0, 0); return n;
  }
  function turned(src, deg) {
    if (!deg) return copy(src); const a = deg * Math.PI / 180, q = Math.abs(deg) % 90 === 0, w = src.width, h = src.height, W = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a)), Hh = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a)), c = canvas(Math.round(W), Math.round(Hh)), g = ctx(c);
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = !q; g.imageSmoothingQuality = "high"; g.translate(c.width / 2, c.height / 2); g.rotate(a); g.drawImage(src, -w / 2, -h / 2); return c;
  }

  /* ---------- the window ---------- */
  let ed = null, o = null, S = {}, cur = "", tool = "clean", view = { x: 0, y: 0, k: 1 }, raf = 0, base = null, memo = {}, adj = null, crop = null, deg = 0, last = "r", live = null, peek = false, busy = false, from = null, ro = null;
  const opt = { size: 6, color: "#1a1a1a", tol: 12, text: "", ts: 40 }, ZERO = () => ({ white: 0, light: 0, contrast: 0, sharp: 0, gray: false, invert: false });
  const COLORS = [["Black", "#1a1a1a"], ["Red", "#d62839"], ["Blue", "#1f5fd6"], ["Green", "#1a8a4a"], ["White", "#ffffff"]], NAME = k => k === "q" ? "Question" : "Answer " + "ABCDE"[k];
  const TOOLS = [["clean", "Clean up"], ["crop", "Crop"], ["wand", "Clear area"], ["erase", "Eraser"], ["pen", "Pen"], ["line", "Line"], ["arrow", "Arrow"], ["rect", "Cover"], ["text", "Text"], ["move", "Move"]];
  const keys = () => Object.keys(S).sort((a, b) => (b === "q") - (a === "q") || a - b);      // the question first
  const s = () => S[cur], stage = () => $(".qe-s", ed), cv = () => $(".qe-s>canvas", ed), dpr = () => Math.min(3, window.devicePixelRatio || 1);

  function open(x) {
    shut(); o = x; from = document.activeElement; S = {}; Object.keys(x.pics).forEach(k => { S[k] = { now: copy(x.pics[k]), first: copy(x.pics[k]), undo: [], redo: [], ok: false }; }); cur = x.first && S[x.first] ? x.first : keys()[0]; tool = "clean"; busy = false;
    ed = document.createElement("div"); ed.className = "qe"; ed.id = "lqEd"; ed.setAttribute("role", "dialog"); ed.setAttribute("aria-modal", "true"); ed.setAttribute("aria-label", "Picture editor");
    const b = (a, i, l, c) => '<button type="button" class="qe-i ' + (c || "") + '" data-a="' + a + '" aria-label="' + l + '" title="' + l + '">' + ic(I[i]) + "</button>";
    ed.innerHTML = '<div class="qe-t">' + b("close", "x", "Close") + '<div><b></b><small></small></div>' + b("undo", "undo", "Undo") + b("redo", "redo", "Redo") + b("peek", "eye", "Hold to see the original") + '<button type="button" class="qe-b qe-go" data-a="next">Done</button></div>' +
      '<div class="qe-s" tabindex="0" aria-label="Picture"><canvas></canvas><div class="qe-p" role="group" aria-label="Pictures"></div><div class="qe-m" hidden><canvas width="252" height="252"></canvas></div><div class="qe-l" role="status"></div><div class="qe-z"><button type="button" class="qe-i" data-a="out" aria-label="Zoom out">−</button><output></output><button type="button" class="qe-i" data-a="in" aria-label="Zoom in">+</button>' + b("fit", "fit", "Show the whole picture") + "</div></div>" +
      '<div class="qe-f"><div class="qe-o"></div><div class="qe-k" role="group" aria-label="Tools">' + TOOLS.map(t => '<button type="button" data-t="' + t[0] + '">' + ic(I[t[0]]) + t[1] + "</button>").join("") + '</div></div><div class="qe-end" hidden></div>';
    document.body.appendChild(ed); $(".qe-t b", ed).textContent = x.quiz.q; $(".qe-t small", ed).textContent = (x.quiz.name || "Student") + " · " + x.quiz.subject;
    ed.addEventListener("click", click); ed.addEventListener("input", input); wire(); ro = new ResizeObserver(() => { fit(); }); ro.observe(stage());
    keys().forEach(k => { S[k].ok = o.light(S[k].now); }); pick(cur); stage().focus({ preventScroll: true });
  }
  function shut() { if (!ed) return; const gone = o && o.closed; clearTimeout(fullT); fullT = 0; ro.disconnect(); cancelAnimationFrame(raf); raf = 0; ed.remove(); ed = null; S = {}; base = adj = crop = live = null; memo = {}; if (from && from.isConnected) from.focus({ preventScroll: true }); if (gone) gone(); }
  const touched = () => keys().some(k => S[k].undo.length) || dirty();
  async function leave() { if (busy) return; if (touched() && !await LumenPick.ask(o.own ? "Close without saving?" : "Close without posting?", { note: o.own ? "Your changes to the pictures are lost. The quiz itself stays as it is." : "Your changes to the pictures are lost. The quiz stays in the list.", yes: "Close" })) return; shut(); }
  function back() { if (!ed) return false; const e = $(".qe-end", ed); if (!e.hidden) { if (!busy) e.hidden = true; } else leave(); return true; }

  /* ---------- one step at a time ---------- */
  const dirty = () => tool === "clean" && adj && JSON.stringify(adj) !== JSON.stringify(ZERO()) || tool === "crop" && crop && base && (deg !== 0 || crop.x > .01 || crop.y > .01 || crop.x + crop.w < s().now.width - .01 || crop.y + crop.h < s().now.height - .01);
  function push(prev) { const p = s(); p.undo.push(prev); if (p.undo.length > MAX) p.undo.shift(); p.redo = []; }
  /** Keeps what the open tool shows (sliders, crop) and starts it afresh. */
  function commit() {
    if (fullT) whole();
    if (dirty()) {
      if (tool === "crop") { const c = canvas(crop.w, crop.h); ctx(c).drawImage(s().now, Math.round(crop.x), Math.round(crop.y), c.width, c.height, 0, 0, c.width, c.height); s().now = c; }
      push(base); s().ok = o.light(s().now);
    } else if (base && (tool === "clean" || tool === "crop")) s().now = base;
    base = null; adj = null; crop = null; deg = 0; memo = {}; low = lowC = null;
  }
  function begin() {
    clearTimeout(fullT); fullT = 0; base = null; memo = {}; adj = null; crop = null; deg = 0; low = lowC = null;
    if (tool === "clean") { base = s().now; adj = ZERO(); } if (tool === "crop") { base = s().now; full(); }
    options(); paint(); marks();
  }
  const full = () => { crop = { x: 0, y: 0, w: s().now.width, h: s().now.height }; };
  function pick(k) { if (base) commit(); cur = k; fit(); begin(); }
  function step(a) {
    if (dirty()) { if (a === "undo") { s().now = base; if (tool === "crop") fit(); begin(); s().ok = o.light(s().now); marks(); } return; }
    const p = s(), A = a === "undo" ? p.undo : p.redo, B = a === "undo" ? p.redo : p.undo; if (!A.length) return; const w = p.now.width, h = p.now.height; B.push(p.now); p.now = A.pop(); p.ok = o.light(p.now); if (p.now.width !== w || p.now.height !== h) fit(); begin();
  }
  function marks() {
    if (!ed) return; const p = s();
    $(".qe-p", ed).innerHTML = keys().length > 1 ? keys().map(k => '<button type="button" data-p="' + k + '" aria-pressed="' + (k === cur) + '"><i class="' + (S[k].ok ? "ok" : "") + '"></i>' + NAME(k) + "</button>").join("") : "";
    const l = $(".qe-l", ed); l.className = "qe-l" + (p.ok ? " ok" : ""); l.textContent = p.ok ? "Light background" : "Background too dark";
    $('[data-a="undo"]', ed).disabled = !p.undo.length && !dirty(); $('[data-a="redo"]', ed).disabled = !p.redo.length || !!dirty();
    $$(".qe-k [data-t]", ed).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.t === tool)));
  }
  const slide = (id, name, a, b, v, st2, unit) => '<div class="sl"><span>' + name + '</span><input type="range" data-s="' + id + '" min="' + a + '" max="' + b + '" step="' + (st2 || 1) + '" value="' + v + '" aria-label="' + name + '"><output>' + v + (unit || "") + "</output></div>";
  const tog = (id, name, on) => '<button type="button" class="qe-b" data-g="' + id + '" aria-pressed="' + on + '" style="' + (on ? "background:#f5f2ef;color:#101013" : "") + '">' + name + "</button>";
  function options() {
    const x = $(".qe-o", ed); let h = "";
    if (tool === "clean") h = '<button type="button" class="qe-b" data-a="auto">Make it white</button>' + slide("white", "Whiten", 0, 100, adj.white) + slide("contrast", "Contrast", -50, 50, adj.contrast) + slide("light", "Brightness", -100, 100, adj.light) + slide("sharp", "Sharpen", 0, 100, adj.sharp) + tog("invert", "Swap dark and light", adj.invert) + tog("gray", "No colour", adj.gray);
    if (tool === "crop") h = slide("deg", "Straighten", -15, 15, deg, .1, "°") + '<button type="button" class="qe-i" data-a="turnL" aria-label="Turn left">' + ic(I.turnL) + '</button><button type="button" class="qe-i" data-a="turnR" aria-label="Turn right">' + ic(I.turnR) + '</button><div class="qe-pad" role="group" aria-label="Move the last edge by one pixel">' + [["←", -1, 0, "left"], ["↑", 0, -1, "up"], ["↓", 0, 1, "down"], ["→", 1, 0, "right"]].map(a => '<button type="button" class="qe-i" data-nx="' + a[1] + '" data-ny="' + a[2] + '" aria-label="One pixel ' + a[3] + '">' + a[0] + "</button>").join("") + '</div><output data-size></output><button type="button" class="qe-b" data-a="apply">Crop</button>';
    if (tool === "wand") h = "<p>Tap a part of the background to make it white.</p>" + slide("tol", "How similar", 1, 40, opt.tol);
    if (tool === "erase") h = slide("size", "Size", 1, 120, opt.size);
    if (["pen", "line", "arrow"].includes(tool)) h = slide("size", "Size", 1, 60, Math.min(60, opt.size)) + colors();
    if (tool === "rect") h = "<p>Drag over a part to hide it.</p>" + colors();
    if (tool === "text") h = '<input type="text" maxlength="60" placeholder="Type a label, then tap the picture" value="' + opt.text.replace(/[&"<]/g, c => "&#" + c.charCodeAt(0) + ";") + '">' + slide("ts", "Size", 10, 200, opt.ts) + colors();
    if (tool === "move") h = "<p>Drag to move. Pinch or scroll to zoom. Two fingers move the picture in every tool.</p>";
    x.innerHTML = h; size();
  }
  const colors = () => '<div class="qe-c" role="group" aria-label="Colour">' + COLORS.map(c => '<button type="button" data-c="' + c[1] + '" style="--c:' + c[1] + '" aria-label="' + c[0] + '" aria-pressed="' + (tool === "rect" ? cover : opt.color).startsWith(c[1]) + '"></button>').join("") + "</div>"; let cover = "#ffffff";
  const size = () => { const e = ed && $("[data-size]", ed); if (e && crop) e.textContent = Math.round(crop.w) + " × " + Math.round(crop.h) + " px"; };

  /* While a slider moves, only a small copy is worked on, so it follows the finger; the full picture is done a moment later. */
  let adjT = 0, fullT = 0, low = null, lowC = null;
const same0 = () => JSON.stringify(adj) === JSON.stringify(ZERO());
  function preview(now) {
    clearTimeout(fullT); if (now) return whole(); fullT = setTimeout(whole, 170); if (adjT) return;
    adjT = requestAnimationFrame(() => {
      adjT = 0; if (!ed || tool !== "clean" || !base) return; if (!low) { const k = Math.min(1, 380 / Math.max(base.width, base.height)), c = canvas(base.width * k, base.height * k), g = ctx(c); g.imageSmoothingQuality = "high"; g.drawImage(base, 0, 0, c.width, c.height); low = { c, m: {} }; }
      lowC = adjust(low.c, adj, low.m); paint();
    });
  }
  function whole() { clearTimeout(fullT); fullT = 0; if (!ed || tool !== "clean" || !base) return; lowC = null; s().now = same0() ? base : adjust(base, adj, memo); s().ok = o.light(s().now); paint(); marks(); }
  function straighten() { const c = s().now, f = crop && { x: crop.x / c.width, y: crop.y / c.height, w: crop.w / c.width, h: crop.h / c.height }; s().now = deg ? turned(base, deg) : base; const n = s().now; crop = f ? { x: f.x * n.width, y: f.y * n.height, w: f.w * n.width, h: f.h * n.height } : crop; fit(); size(); marks(); }
  function quarter(d) { commit(); push(s().now); s().now = turned(s().now, d); fit(); begin(); }
  function input(e) {
    const t = e.target; if (t.type === "text") { opt.text = t.value; return; } const id = t.dataset.s; if (!id) return; const v = +t.value; t.nextElementSibling.textContent = v + (id === "deg" ? "°" : "");
    if (id === "deg") { deg = v; straighten(); } else if (id in opt) opt[id] = v; else { adj[id] = v; preview(); }
  }
  function click(e) {
    const b = e.target.closest("button"); if (!b || busy) return; const d = b.dataset;
    if (d.p) pick(d.p); else if (d.t) { if (d.t === tool) return; commit(); tool = d.t; fitIf(); begin(); }
    else if (d.c) { if (tool === "rect") cover = d.c; else opt.color = d.c; options(); } else if (d.g) { adj[d.g] = !adj[d.g]; options(); preview(true); }
    else if (d.nx) nudge(+d.nx, +d.ny);
    else ({ close: leave, undo: () => step("undo"), redo: () => step("redo"), next: finish, out: () => zoomBy(1 / 1.5), in: () => zoomBy(1.5), fit, apply() { commit(); fit(); begin(); }, turnL: () => quarter(-90), turnR: () => quarter(90),
      auto() { const dark = !o.light(base) && mean(base) < 110; adj = Object.assign(ZERO(), { white: 70, sharp: 25, invert: dark }); options(); preview(true); } }[d.a] || (() => {}))();
  }
  const mean = c => { const n = canvas(24, 24), g = ctx(n); g.drawImage(c, 0, 0, 24, 24); const d = g.getImageData(0, 0, 24, 24).data; let t = 0; for (let i = 0; i < d.length; i += 4) t += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; return t / 576; };
  function nudge(x, y) { if (!crop) return; drag(last, crop, x, y); size(); paint(); marks(); }

  /* ---------- view ---------- */
  let shape = "";
  const fitIf = () => { if (shape !== cur + s().now.width + "x" + s().now.height) fit(); };
  function fit() { if (!ed) return; const r = stage().getBoundingClientRect(), n = s().now, top = keys().length > 1 ? 58 : 22, k = Math.min((r.width - 44) / n.width, (r.height - top - 58) / n.height); view.k = Math.max(.02, k); view.x = (r.width - n.width * view.k) / 2; view.y = top + (r.height - top - 58 - n.height * view.k) / 2; shape = cur + n.width + "x" + n.height; paint(); }
  function zoomAt(x, y, f) { const k = clamp(view.k * f, .05, 32); view.x = x - (x - view.x) * k / view.k; view.y = y - (y - view.y) * k / view.k; view.k = k; paint(); }
  const zoomBy = f => { const r = stage().getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, f); };
  const paint = () => { if (!raf) raf = requestAnimationFrame(draw); };
  function draw() {
    raf = 0; if (!ed) return; const c = cv(), r = stage().getBoundingClientRect(), q = dpr(), W = Math.round(r.width * q), Hh = Math.round(r.height * q); if (c.width !== W || c.height !== Hh) { c.width = W; c.height = Hh; }
    const g = c.getContext("2d"), n = peek ? s().first : lowC || s().now; g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, r.width, r.height); g.save(); g.translate(view.x, view.y); g.scale(view.k, view.k); g.imageSmoothingEnabled = view.k * q < 2.5; g.imageSmoothingQuality = "high"; g.drawImage(n, 0, 0, peek ? n.width : s().now.width, peek ? n.height : s().now.height);
    if (live && !peek) stroke(g, live); g.restore();
    if (crop && !peek) {
      const x = view.x + crop.x * view.k, y = view.y + crop.y * view.k, w = crop.w * view.k, h = crop.h * view.k; g.fillStyle = "#000a"; g.beginPath(); g.rect(0, 0, r.width, r.height); g.rect(x, y, w, h); g.fill("evenodd"); g.strokeStyle = "#fff"; g.lineWidth = 1.5; g.strokeRect(x, y, w, h);
      g.strokeStyle = "#fff6"; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < 3; i++) { g.moveTo(x + w * i / 3, y); g.lineTo(x + w * i / 3, y + h); g.moveTo(x, y + h * i / 3); g.lineTo(x + w, y + h * i / 3); } g.stroke();
      spots().forEach(p => { g.beginPath(); g.arc(p[1], p[2], p[0].length === 2 ? 8 : 6, 0, 7); g.fillStyle = p[0] === last ? "#2fae68" : "#fff"; g.fill(); g.strokeStyle = "#0008"; g.stroke(); });
    }
    $(".qe-z output", ed).textContent = Math.round(view.k * 100) + "%";
  }
  const spots = () => { const x = view.x + crop.x * view.k, y = view.y + crop.y * view.k, w = crop.w * view.k, h = crop.h * view.k; return [["tl", x, y], ["tr", x + w, y], ["bl", x, y + h], ["br", x + w, y + h], ["t", x + w / 2, y], ["b", x + w / 2, y + h], ["l", x, y + h / 2], ["r", x + w, y + h / 2]]; };
  function drag(k, from0, dx, dy) {
    const n = s().now, f = from0; let l = f.x, t = f.y, r = f.x + f.w, b = f.y + f.h; const M = 8;
    if (k === "in") { const x = clamp(l + dx, 0, n.width - f.w), y = clamp(t + dy, 0, n.height - f.h); crop = { x, y, w: f.w, h: f.h }; return; }
    if (k.includes("l")) l = clamp(l + dx, 0, r - M); if (k.includes("r")) r = clamp(r + dx, l + M, n.width); if (k.includes("t")) t = clamp(t + dy, 0, b - M); if (k === "b" || k === "bl" || k === "br") b = clamp(b + dy, t + M, n.height);
    crop = { x: l, y: t, w: r - l, h: b - t };
  }
  /** One mark on the picture; the same code draws the preview and the final result. */
  function stroke(g, m) {
    g.save(); g.lineCap = g.lineJoin = "round"; g.strokeStyle = g.fillStyle = m.c; g.lineWidth = m.w; const P = m.p, a = P[0], z = P[P.length - 1];
    if (m.t === "text") { g.font = "600 " + m.w + 'px "Bricolage Grotesque","Noto Sans Sinhala",system-ui,sans-serif'; g.textBaseline = "middle"; g.textAlign = "center"; g.fillText(m.s, z[0], z[1]); }
    else if (m.t === "rect") g.fillRect(Math.min(a[0], z[0]), Math.min(a[1], z[1]), Math.abs(z[0] - a[0]), Math.abs(z[1] - a[1]));
    else if (m.t === "line" || m.t === "arrow") {
      const L = Math.hypot(z[0] - a[0], z[1] - a[1]), h = Math.min(L, Math.max(10, m.w * 4)), n = Math.atan2(z[1] - a[1], z[0] - a[0]), cut = m.t === "arrow" ? h * .7 : 0; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(z[0] - Math.cos(n) * cut, z[1] - Math.sin(n) * cut); g.stroke();
      if (cut) { g.beginPath(); g.moveTo(z[0], z[1]); [.42, -.42].forEach(j => g.lineTo(z[0] - Math.cos(n + j) * h, z[1] - Math.sin(n + j) * h)); g.closePath(); g.fill(); }
    } else if (P.length < 2) { g.beginPath(); g.arc(a[0], a[1], m.w / 2, 0, 7); g.fill(); }
    else { g.beginPath(); g.moveTo(a[0], a[1]); for (let i = 1; i < P.length - 1; i++) g.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); g.lineTo(z[0], z[1]); g.stroke(); }
    g.restore();
  }
  function stamp(m) { const prev = copy(s().now); stroke(ctx(s().now), m); push(prev); s().ok = o.light(s().now); marks(); paint(); }

  /* ---------- fingers, mouse and keys ---------- */
  function wire() {
    const el = stage(), P = new Map(); let far = 0, mid = null, grab = null, pan = false, many = false;
    const at = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, pic = p => [(p[0] - view.x) / view.k, (p[1] - view.y) / view.k];
    // a magnifying glass while drawing by touch, because the finger covers the spot
    const lens = (p, on) => {
      const m = $(".qe-m", ed); m.hidden = !on; if (!on) return; const r = el.getBoundingClientRect(), g = $("canvas", m).getContext("2d"), z = Math.max(view.k * 2.5, 2) * 2, q = pic(p); m.style.left = p[0] < 190 && p[1] < 250 ? r.width - 150 + "px" : "14px";
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#1d1d22"; g.fillRect(0, 0, 252, 252); g.setTransform(z, 0, 0, z, 126 - q[0] * z, 126 - q[1] * z); g.imageSmoothingEnabled = z < 5; g.drawImage(s().now, 0, 0); if (live) stroke(g, live); g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = "#e5484d"; g.lineWidth = 2; g.beginPath(); g.moveTo(126, 112); g.lineTo(126, 140); g.moveTo(112, 126); g.lineTo(140, 126); g.stroke();
    };
    el.addEventListener("pointerdown", e => {
      if (e.target !== cv() || busy) return; e.preventDefault(); el.focus({ preventScroll: true }); try { el.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ } const p = at(e); P.set(e.pointerId, p);
      if (P.size > 1) { many = true; live = null; grab = null; far = 0; mid = null; lens(p, false); paint(); return; }
      many = false; pan = tool === "move" || e.button === 1 || e.button === 2; if (pan) return; const q = pic(p);
      if (tool === "crop") { const near = spots().map(h => [Math.hypot(h[1] - p[0], h[2] - p[1]) - (h[0].length === 2 ? 6 : 0), h[0]]).sort((a, b) => a[0] - b[0])[0], k = near[0] < 30 ? near[1] : q[0] > crop.x && q[1] > crop.y && q[0] < crop.x + crop.w && q[1] < crop.y + crop.h ? "in" : ""; if (k) { last = k; grab = { k, p: q, c: crop }; paint(); } }
      else if (["pen", "erase", "line", "arrow", "rect"].includes(tool)) { live = { t: tool === "erase" ? "pen" : tool, c: tool === "erase" ? "#fff" : tool === "rect" ? cover : opt.color, w: opt.size, p: [q] }; paint(); }
      else if (tool === "text" && opt.text.trim()) { live = { t: "text", c: opt.color, w: opt.ts, s: opt.text.trim(), p: [q] }; paint(); }
      if (e.pointerType !== "mouse" && (live || grab)) lens(p, true);
    });
    el.addEventListener("pointermove", e => {
      const was = P.get(e.pointerId); if (!was) return; const p = at(e); P.set(e.pointerId, p);
      if (P.size > 1) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (far && mid) { view.x += m[0] - mid[0]; view.y += m[1] - mid[1]; zoomAt(m[0], m[1], d / far); } far = d; mid = m; return; }
      if (many) return; if (pan) { view.x += p[0] - was[0]; view.y += p[1] - was[1]; paint(); return; }
      const q = pic(p); if (grab) { drag(grab.k, grab.c, q[0] - grab.p[0], q[1] - grab.p[1]); size(); }
      if (live) { if (live.t === "pen") (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(x => live.p.push(pic(at(x)))); else if (live.t === "text") live.p = [q]; else { let z = q; if (e.shiftKey && live.t !== "rect") { const a = live.p[0], L = Math.hypot(q[0] - a[0], q[1] - a[1]), n = Math.round(Math.atan2(q[1] - a[1], q[0] - a[0]) / (Math.PI / 12)) * Math.PI / 12; z = [a[0] + Math.cos(n) * L, a[1] + Math.sin(n) * L]; } live.p = [live.p[0], z]; } }
      if (live || grab) { paint(); if (e.pointerType !== "mouse") lens(p, true); }
    });
    const up = e => {
      const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); far = 0; mid = null; lens(p, false); if (P.size) return; if (many) { many = false; return; }
      if (e.type === "pointercancel") { live = null; grab = null; paint(); return; }
      if (live) { const m = live; live = null; if (m.p.length > 1 || m.t === "pen" || m.t === "text") stamp(m); else paint(); }
      else if (tool === "wand" && !pan) { const q = pic(p), prev = copy(s().now); if (flood(s().now, q[0], q[1], opt.tol)) { push(prev); s().ok = o.light(s().now); marks(); paint(); } }
      else if (tool === "text" && !pan) { H.toast("Type the label first."); const t = $('.qe-o input[type="text"]', ed); if (t) t.focus(); }
      grab = null; marks();
    };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); el.addEventListener("contextmenu", e => e.preventDefault());
    el.addEventListener("wheel", e => { e.preventDefault(); const p = at(e); zoomAt(p[0], p[1], Math.exp(-e.deltaY / 500)); }, { passive: false });
    const pk = $('[data-a="peek"]', ed), hold = v => { peek = v; pk.classList.toggle("on", v); paint(); }; pk.addEventListener("pointerdown", () => hold(true)); ["pointerup", "pointerleave", "pointercancel", "blur"].forEach(n => pk.addEventListener(n, () => { if (peek) hold(false); }));
  }
  addEventListener("keydown", e => {
    if (!ed || window.LumenPick && LumenPick.isOpen() || $(".lq-box")) return; const typing = e.target.matches && e.target.matches("input[type=text]"), end = !$(".qe-end", ed).hidden, k = e.key.toLowerCase();
    e.stopPropagation();                                      // Lumen's own shortcuts (space starts the timer) stay out of the editor
    if (e.key === "Escape") { e.preventDefault(); back(); return; } if (typing || end) return;
    if ((e.ctrlKey || e.metaKey) && (k === "z" || k === "y")) { e.preventDefault(); step(k === "y" || e.shiftKey ? "redo" : "undo"); return; }
    const m = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k]; if (m && tool === "crop" && !e.target.matches("input")) { e.preventDefault(); nudge(m[0] * (e.shiftKey ? 10 : 1), m[1] * (e.shiftKey ? 10 : 1)); }
  }, true);

  /* ---------- posting ---------- */
  function finish() {
    commit(); begin(); if (o.own) { const out = {}; keys().forEach(k => { if (S[k].undo.length) out[k] = S[k].now; }); const f = o.post; o.closed = null; shut(); f(out); return; }
    const bad = keys().find(k => !S[k].ok); if (bad) { if (bad !== cur) pick(bad); return H.toast(NAME(bad) + ": the background is still too dark. Try Clean up, then Make it white."); }
    const e = $(".qe-end", ed), v = { lv: 0, pts: 1 };
    e.innerHTML = '<div class="lq-c"><div class="lq-h"><h2>Post this quiz</h2><button type="button" class="lq-x" data-a2="no" aria-label="Back to the picture">' + ic(I.x) + "</button></div>" + o.about(o.quiz) + "<h3>Level (optional)</h3>" + o.levelForm() + '<div class="lq-r"><button type="button" class="btn" data-a2="post">Post it now</button><button type="button" class="btn ghost" data-a2="back">Send it back</button></div></div>';
    e.hidden = false; const c = e.firstChild; o.levels(c, v);
    c.addEventListener("click", async x => {
      const b = x.target.closest("[data-a2]"); if (!b || busy) return; if (b.dataset.a2 === "no") { e.hidden = true; return; } if (b.dataset.a2 === "back") { o.back(shut); return; }
      busy = true; b.disabled = true; b.textContent = "Posting…"; const out = {}; keys().forEach(k => { out[k] = S[k].now; });
      try { await o.post(out, v); busy = false; shut(); } catch (err) { busy = false; if (!ed) return; b.disabled = false; b.textContent = "Post it now"; H.toast(H.quiz.errMsg("Could not post the quiz", err), 7000); }
    });
  }
  window.LumenQuizEditor = { open, back, test: { adjust, flood, turned } };
})();
