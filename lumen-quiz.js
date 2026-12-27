/* Lumen: pictures in quizzes, levels and points, and what happens when a moderator removes a quiz.
     LumenQuiz.read(file, big)  a picture file -> { src: small copy for everyone, big: copy for the moderators, ok: light background }
     LumenQuiz.pics()           fills in the pictures of the quizzes on the screen
     LumenQuiz.moderate(quiz)   level, points and removal (moderators and the owner)
     LumenQuiz.sync(on)         listens to my own entries on the moderators' desk; on = I can moderate, so listen to the waiting ones too
     LumenQuiz.review(box)      the "Quizzes to review" list on the Admin page
     LumenQuiz.edit(pics, k, quiz)  the picture editor for a student's own quiz -> { q, 0.. } new pictures, or null when closed
     LumenQuiz.close()          -> true when something was open (the Android back button)
   quizImages/{quiz id}: { uid, ts, q, a0..a4 } pictures as text (data:image/webp or jpeg). Small ones for a live quiz.
   quizDesk/{quiz id}:   { uid, name, state, quiz, ts, reason, fix, by, seen }
       waiting  the student sent it because a picture has no light background; a moderator edits it and posts it
       live     a moderator posted it; the student is told once
       removed  a moderator removed it; the student sees the reason and, when fix is true, can correct it
   The database rules decide who may do what, not this file. */
(function () {
  "use strict";
  const H = window.Lumen, Z = H.quiz, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)], esc = Z.esc;
  const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', KEY = k => k === "q" ? "q" : "a" + k;

  const st = document.createElement("style");
  st.textContent = `
.bz{height:2.15em;width:auto;vertical-align:-.76em;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round;overflow:visible;margin:0 .06em}
.qz-lv{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;margin:12px 0 0;font-size:.82rem;color:var(--muted)}.qz-lv b{color:var(--ink);margin-left:auto}.qz-tag{padding:4px 12px;border-radius:99px;background:var(--lv);color:#1E2228;font-weight:700;font-size:.78rem}
.qz-pic{display:block;position:relative;border-radius:14px;overflow:hidden;background:color-mix(in srgb,var(--ink) 7%,transparent)}.qz-pic img{display:block;width:100%;height:100%;object-fit:contain;background:#fff}
.qz-pic.big,.qz-pic.small{margin:0 0 14px;min-height:120px;cursor:zoom-in}.qz-pic.big img{max-height:340px;height:auto}.qz-pic.small{min-height:80px}.qz-pic.small img{max-height:180px;height:auto}
.qz-pic.fail{display:grid;place-items:center;min-height:64px;color:var(--muted);font-size:.82rem;cursor:default}
.qz-card.pics .qz-opts-a{grid-template-columns:1fr 1fr}.qz-card.pics .qz-opt:last-child:nth-child(odd){grid-column:1/-1}.qz-card.pics .qz-opt{align-items:flex-start;flex-direction:column;gap:8px;padding:10px!important}.qz-card.pics .qz-t{width:100%;flex:none}.qz-opt .qz-pic{width:100%;height:124px;margin-bottom:4px}.qz-opt .qz-z{position:absolute;right:6px;top:6px;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;background:#1b1b20cc;color:#fff}.qz-z svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}
.qz-mod{margin-top:12px}
.qz-back{display:flex;align-items:center;gap:12px;margin:0 0 14px;padding:14px 16px;border-radius:18px;background:color-mix(in srgb,#e5484d 14%,var(--surface))}.qz-back>div{flex:1;min-width:0}.qz-back p{margin:4px 0;overflow-wrap:anywhere}.qz-back small{color:var(--muted);overflow-wrap:anywhere}.qz-back .btn{flex:none}
.qz-done.wait{background:color-mix(in srgb,#ecb23c 24%,transparent);color:#8a5d00}html[data-theme="dark"] .qz-done.wait{color:#ffd77a}.qz-undo{margin-top:14px}
.qz-why,.qz-bad{margin:0 0 14px;padding:12px 16px;border-radius:16px;font-size:.9rem;line-height:1.45;background:color-mix(in srgb,#e5484d 14%,transparent)}.qz-bad{margin-top:14px;background:color-mix(in srgb,#ecb23c 18%,transparent)}:is(.qz-why,.qz-bad) p{margin:4px 0 0;overflow-wrap:anywhere}.qz-bad-r{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.qz-qpic:not(:empty){margin:0 0 14px}.qz-addp{display:inline-flex;align-items:center;justify-content:center;gap:9px;flex:none;min-width:46px;height:46px;padding:0 12px;border:0;border-radius:14px;background:color-mix(in srgb,var(--ink) 8%,transparent);color:var(--ink);font:inherit;font-weight:600;font-size:.9rem;cursor:pointer}.qz-addp svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.qz-th{position:relative;flex:none;width:46px;height:46px}.qz-th img{width:100%;height:100%;object-fit:cover;border-radius:12px;background:#fff;display:block}.qz-th.bad img{outline:2px solid #ecb23c}.qz-th .qz-ed{display:block;position:relative;width:100%;height:100%;padding:0;border:0;border-radius:12px;background:none;cursor:pointer}.qz-ed i{position:absolute;left:4px;bottom:4px;display:flex;align-items:center;gap:6px;padding:4px;border-radius:99px;background:#1b1b20e0;color:#fff;font:600 .84rem/1 inherit;font-style:normal;pointer-events:none}.qz-ed svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.qz-qpic .qz-ed i{left:10px;bottom:10px;padding:10px 14px}.qz-qpic .qz-ed svg{width:17px;height:17px}.qz-th .qz-un{position:absolute;right:-9px;top:-9px;width:26px;height:26px;border:0;border-radius:50%;display:grid;place-items:center;background:var(--ink);color:var(--bg);cursor:pointer}.qz-th .qz-un svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round}.qz-th .qz-un::after{content:"";position:absolute;inset:-9px}
.qz-qpic .qz-th{display:inline-block;width:auto;height:auto}.qz-qpic .qz-th img{width:auto;height:auto;max-width:100%;max-height:200px;object-fit:contain}
.qz-bz{display:grid;gap:8px;margin-top:14px}.qz-bz-r{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:.9rem}.qz-bz .opts button{min-width:64px;min-height:44px;display:inline-flex;align-items:center;justify-content:center}.qz-bz .bz{height:26px;vertical-align:middle}.qz-bz sub{font-size:.7em}
.lq-box{position:fixed;inset:0;z-index:3200;display:grid;place-items:center;padding:16px;background:rgba(0,0,0,.62);overflow:auto;overscroll-behavior:contain}
.lq-c{width:min(480px,100%);background:var(--surface,#17171b);color:var(--ink);border:1px solid var(--line);border-radius:26px;padding:20px;display:grid;gap:14px;font-size:.95rem;line-height:1.45}.lq-h{display:flex;align-items:center;gap:12px}.lq-h h2{margin:0;flex:1;font-size:1.2rem;letter-spacing:-.02em}
.lq-x{width:44px;height:44px;flex:none;border:0;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,var(--ink) 9%,transparent);color:inherit;cursor:pointer}.lq-x svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}
.lq-q{margin:0;padding:12px 14px;border-radius:16px;background:color-mix(in srgb,var(--ink) 6%,transparent);overflow-wrap:anywhere}.lq-q small{display:flex;align-items:center;gap:5px;color:var(--muted)}.lq-c h3{margin:4px 0 -4px;font-size:1rem}
.lq-lv{display:grid;gap:6px}.lq-lv button{display:flex;align-items:center;gap:12px;min-height:48px;padding:8px 14px;border:0;border-radius:16px;background:color-mix(in srgb,var(--ink) 6%,transparent);color:var(--ink);font:inherit;text-align:left;cursor:pointer}.lq-lv button span{flex:1;min-width:0;color:var(--muted);font-size:.86rem}.lq-lv button b{min-width:74px}.lq-lv i{flex:none;width:16px;height:16px;border-radius:50%;background:var(--lv)}.lq-lv button[aria-checked="true"]{background:var(--lv);color:#1E2228}.lq-lv button[aria-checked="true"] span{color:#1E2228}.lq-lv button[aria-checked="true"] i{background:#1E2228}
.lq-n{display:flex;align-items:center;gap:10px}.lq-n span{flex:1}.lq-n output{min-width:2ch;text-align:center;font-weight:750;font-size:1.3rem;font-variant-numeric:tabular-nums}.lq-n button{width:46px;height:46px;border:0;border-radius:50%;background:color-mix(in srgb,var(--ink) 9%,transparent);color:inherit;font:600 1.3rem/1 inherit;font-size:1.3rem;cursor:pointer}
.lq-r{display:flex;flex-wrap:wrap;gap:8px}.lq-r .btn{flex:1 1 140px;min-height:48px}.lq-why{display:flex;flex-wrap:wrap;gap:6px}.lq-why button{min-height:40px;padding:0 14px;border:0;border-radius:99px;background:color-mix(in srgb,var(--ink) 8%,transparent);color:inherit;font:inherit;font-size:.86rem;cursor:pointer}
.lq-c textarea{width:100%;min-height:84px;resize:vertical;line-height:1.45}.lq-sw{display:flex;align-items:center;gap:14px;width:100%;padding:12px 14px;border:0;border-radius:16px;background:color-mix(in srgb,var(--ink) 6%,transparent);color:inherit;font:inherit;text-align:left;cursor:pointer}.lq-sw span{flex:1}.lq-sw small{display:block;color:var(--muted)}.lq-sw i{flex:none;width:48px;height:28px;border-radius:99px;background:color-mix(in srgb,var(--ink) 24%,transparent);position:relative;transition:background .2s}.lq-sw i::after{content:"";position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .2s}.lq-sw[aria-checked="true"] i{background:#2fae68}.lq-sw[aria-checked="true"] i::after{transform:translateX(20px)}
:is(#_#_#_,html) .btn.lq-red{background:#c9353b!important;color:#fff!important}
.lq-zoom{padding:0;background:#000d;overflow:hidden;touch-action:none}.lq-zoom img{max-width:96vw;max-height:90vh;background:#fff;border-radius:8px;transform-origin:0 0;user-select:none;-webkit-user-drag:none}.lq-zoom .lq-x{position:fixed;right:16px;top:calc(12px + var(--sat,env(safe-area-inset-top)));background:#1b1b20;color:#fff;z-index:1}
:is(#_,html) .lq-note.good .card{border:1.5px solid #2fae68;background:color-mix(in srgb,#2fae68 20%,var(--surface))}:is(#_,html) .lq-note.red .card{border:1.5px solid #e5484d;background:color-mix(in srgb,#e5484d 20%,var(--surface))}
.lq-note.good h2{color:#157a43}:root[data-theme="dark"] .lq-note.good h2{color:#6fe3a1}.lq-note.red h2{color:#b4232a}:root[data-theme="dark"] .lq-note.red h2{color:#ff8f94}
.note-box.lq-note.good .ban-ic{background:color-mix(in srgb,#2fae68 24%,transparent);color:#1d8a50}.note-box.lq-note.red .ban-ic{background:color-mix(in srgb,#e5484d 26%,transparent);color:#d93d42}:root[data-theme="dark"] .note-box.lq-note.good .ban-ic{color:#6fe3a1}:root[data-theme="dark"] .note-box.lq-note.red .ban-ic{color:#ff8f94}
.lq-note .lq-q{text-align:left;margin:0 0 12px}.lq-note .lq-q+.lq-q{margin-top:-4px}.lq-note .lq-r{justify-content:center}`;
  document.head.appendChild(st);

  /* ---------- pictures: smaller, and the background check ---------- */
  const GOOD = /^data:image\/(?:webp|jpeg);base64,[A-Za-z0-9+/=]+$/;
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  /** A sharp smaller copy: halved step by step, so thin lines and small letters stay readable. */
  function shrink(src, side) {
    let w = src.width, h = src.height; const k = Math.min(1, side / Math.max(w, h)), W = Math.max(1, Math.round(w * k)), Hh = Math.max(1, Math.round(h * k)); let c = src;
    while (w / 2 > W && h / 2 > Hh) { w = Math.round(w / 2); h = Math.round(h / 2); const n = canvas(w, h), g = n.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, w, h); c = n; }
    const o = canvas(W, Hh), g = o.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, Hh); g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, W, Hh); return o;
  }
  let webp = null;
  /** Compressed until it fits: first a little less quality, then a little smaller. */
  function pack(src, side, max) {
    if (webp === null) webp = /^data:image\/webp/.test(canvas(2, 2).toDataURL("image/webp"));
    const type = webp ? "image/webp" : "image/jpeg"; let u = "";
    for (let s = side; s > 160; s *= .84) { const c = shrink(src, s); for (const q of [.92, .84, .74, .62]) { u = c.toDataURL(type, q); if (u.length <= max) return u; } }
    return u;
  }
  const LIVE = q => q ? [1100, 120000] : [640, 45000], DESK = q => q ? [1400, 330000] : [1000, 125000];
  /** White or light behind the drawing? The edge all around must be light, and so must most of the picture. */
  function light(src) {
    const c = shrink(src, 160), w = c.width, h = c.height, d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data, m = Math.max(1, Math.round(Math.min(w, h) * .06));
    let edge = 0, edgeOk = 0, ok = 0;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2], good = r * .3 + g * .59 + b * .11 >= 205 && Math.max(r, g, b) - Math.min(r, g, b) <= 48;
      if (good) ok++; if (x < m || y < m || x >= w - m || y >= h - m) { edge++; if (good) edgeOk++; }
    }
    return edgeOk / edge >= .8 && ok / (w * h) >= .5;
  }
  const image = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => i.naturalWidth ? res(i) : rej(new Error("empty")); i.onerror = () => rej(new Error("not a picture")); i.src = src; });
  async function toCanvas(src, side) { const i = await image(src), k = Math.min(1, side / Math.max(i.naturalWidth, i.naturalHeight)), c = canvas(i.naturalWidth * k, i.naturalHeight * k), g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0, c.width, c.height); return c; }
  const both = (c, q) => { const ok = light(c); return { ok, src: pack(c, ...LIVE(q)), big: pack(c, ...DESK(q)), cv: c.width > 1600 || c.height > 1600 ? shrink(c, 1600) : c }; };
  async function read(file, q) { const u = URL.createObjectURL(file); try { return both(await toCanvas(u, 2600), q); } finally { URL.revokeObjectURL(u); } }
  const reuse = async (src, q) => both(await toCanvas(src, 1400), q);

  const got = new Map();                                      // quiz id and version -> promise of { q, 0, 1, 2, 3 }
  function load(id, rev) {
    const k = id + "|" + (rev || 0);
    if (!got.has(k)) {
      const p = Z.db.collection("quizImages").doc(id).get().then(s => { const d = s.data(); if (!d) throw new Error("no pictures"); const o = {}; ["q", "0", "1", "2", "3", "4"].forEach(x => { const v = d[KEY(x)]; if (typeof v === "string" && GOOD.test(v)) o[x] = v; }); return o; });
      got.set(k, p); p.catch(() => got.delete(k)); if (got.size > 60) got.delete(got.keys().next().value);
    }
    return got.get(k);
  }
  const fill = async e => {
    if (e.dataset.on) return; e.dataset.on = "1";
    try {
      const p = await load(e.dataset.pic, e.dataset.rev), src = p[e.dataset.k]; if (!src) throw new Error("missing"); if (!e.isConnected) return;
      const opt = e.closest(".qz-opt"), i = new Image(); i.src = src; i.alt = opt ? "Picture of the answer" : "Picture of the question"; e.textContent = ""; e.appendChild(i);
      if (opt) { const z = document.createElement("span"); z.className = "qz-z"; z.dataset.zoom = "1"; z.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5 5"/></svg>'; e.appendChild(z); } else e.dataset.zoom = "1";
    } catch (x) { if (e.isConnected) { e.classList.add("fail"); e.textContent = "The picture could not load"; } }
  };
  const eye = "IntersectionObserver" in window ? new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { eye.unobserve(x.target); fill(x.target); } }), { rootMargin: "500px" }) : null;
  const pics = () => $$("[data-pic]:not([data-on])").forEach(e => { if (eye && !got.has(e.dataset.pic + "|" + e.dataset.rev)) eye.observe(e); else fill(e); });

  /* ---------- windows ---------- */
  let box = null, from = null;
  function open(title, body, cls) {
    close(); from = document.activeElement; const me = box = document.createElement("div"); me.className = "lq-box " + (cls || ""); me.setAttribute("role", "dialog"); me.setAttribute("aria-modal", "true"); me.setAttribute("aria-label", title);
    const x = '<button type="button" class="lq-x" aria-label="Close">' + X + "</button>"; me.innerHTML = cls ? x + body : '<div class="lq-c"><div class="lq-h"><h2>' + esc(title) + "</h2>" + x + "</div>" + body + "</div>";
    document.body.appendChild(me); me.addEventListener("click", e => { if (e.target === me || e.target.closest(".lq-x")) close(); }); $(".lq-x", me).focus({ preventScroll: true }); return me;
  }
  function close() {
    if (box) { box.remove(); box = null; if (from && from.isConnected) from.focus({ preventScroll: true }); from = null; return true; }
    return !!(window.LumenQuizEditor && LumenQuizEditor.back());
  }
  addEventListener("keydown", e => {
    if (!box || window.LumenPick && LumenPick.isOpen()) return;
    if (e.key === "Escape") { e.stopPropagation(); close(); }
    if (e.key === "Tab") { const f = $$("button,textarea", box).filter(x => !x.disabled && x.offsetParent); if (!f.length) return; const a = document.activeElement, i = f.indexOf(a); if (e.shiftKey ? i <= 0 : i === f.length - 1 || i < 0) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } }
  }, true);

  /** One picture on the whole screen: pinch, wheel or double tap to look closer, drag to move. */
  function zoom(e) {
    const src = $("img", e.classList.contains("qz-pic") ? e : e.closest(".qz-pic")); if (!src) return;
    const b = open("Picture", '<img alt="' + esc(src.alt) + '" draggable="false">', "lq-zoom"), i = $("img", b); i.src = src.src;
    let s = 1, x = 0, y = 0, last = 0, far = 0, moved = false; const P = new Map();
    const put = () => { i.style.transform = "translate(" + x + "px," + y + "px) scale(" + s + ")"; };
    const at = (cx, cy, k) => { const r = i.getBoundingClientRect(), n = Math.min(8, Math.max(1, s * k)), f = n / s; x += (cx - r.left) * (1 - f); y += (cy - r.top) * (1 - f); s = n; if (s === 1) x = y = 0; put(); };
    b.addEventListener("wheel", ev => { ev.preventDefault(); at(ev.clientX, ev.clientY, Math.exp(-ev.deltaY / 400)); }, { passive: false });
    b.addEventListener("pointerdown", ev => { if (ev.target.closest(".lq-x")) return; P.set(ev.pointerId, [ev.clientX, ev.clientY]); moved = false; far = 0; });
    b.addEventListener("pointermove", ev => {
      const o = P.get(ev.pointerId); if (!o) return; const n = [ev.clientX, ev.clientY]; P.set(ev.pointerId, n);
      if (P.size === 1) { if (Math.hypot(n[0] - o[0], n[1] - o[1]) > 2) moved = true; if (s > 1) { x += n[0] - o[0]; y += n[1] - o[1]; put(); } }
      else { const [p, q] = [...P.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (far) at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, d / far); far = d; moved = true; }
    });
    const up = ev => { P.delete(ev.pointerId); far = 0; }; b.addEventListener("pointercancel", up);
    b.addEventListener("pointerup", ev => { up(ev); if (moved || ev.target !== i) return; const t = Date.now(); if (t - last < 320) { at(ev.clientX, ev.clientY, s > 1 ? .01 : 3); last = 0; } else last = t; });
  }

  /* ---------- moderators: level, points, removal ---------- */
  const about = q => '<div class="lq-q"><small>' + esc(q.name || "Someone") + Z.badge({ id: q.uid, mod: q.mod, ver: q.ver }) + " · " + esc(q.subject) + "</small>" + Z.sci(q.q, Z.bzOn(q, "q")) + "</div>";
  const levelForm = () => '<div class="lq-lv" role="radiogroup" aria-label="Level">' + Z.levels.map((l, i) => l ? '<button type="button" role="radio" data-lv="' + i + '" style="--lv:' + l[2] + '"><i></i><b>' + l[0] + "</b><span>" + l[1] + "</span></button>" : "").join("") + '</div><div class="lq-n"><span>Points for a right answer</span><button type="button" data-n="-1" aria-label="One point less">−</button><output></output><button type="button" data-n="1" aria-label="One point more">+</button></div>';
  /** Makes the level list and the points work; v = { lv, pts } is kept up to date. */
  function levels(root, v) {
    const paint = () => { $$("[data-lv]", root).forEach(b => b.setAttribute("aria-checked", String(+b.dataset.lv === v.lv))); $(".lq-n output", root).textContent = v.pts; $('[data-n="-1"]', root).disabled = v.pts <= 1; $('[data-n="1"]', root).disabled = v.pts >= 10; };
    root.addEventListener("click", e => {
      const l = e.target.closest("[data-lv]"), n = e.target.closest("[data-n]"); if (!l && !n) return;
      if (l) { const i = +l.dataset.lv; if (v.lv === i) { v.lv = 0; v.pts = 1; } else { v.lv = i; v.pts = Z.levels[i][3]; } } else v.pts = Math.min(10, Math.max(1, v.pts + +n.dataset.n));
      paint();
    }); paint();
  }
  const clean = q => { const o = Object.assign({}, q); ["id", "lv", "pts", "lvBy"].forEach(k => delete o[k]); return o; };
  const WHY = ["The marked answer is wrong", "The question is not clear", "It doesn't match the subject", "Not suitable for Lumen"];
  /** Asks for the reason, then takes the quiz away. waiting: it was never live, only on the desk. */
  function remove(q, waiting, done) {
    const b = open(waiting ? "Send this quiz back" : "Remove this quiz", about(q) + '<h3>Reason</h3><div class="lq-why">' + WHY.map(w => '<button type="button" data-w="' + esc(w) + '">' + esc(w) + "</button>").join("") + '</div><textarea class="field" maxlength="200" placeholder="The student will read this" aria-label="Reason"></textarea><button type="button" class="lq-sw" role="switch" aria-checked="true"><span>Let them correct it<small>The corrected quiz goes live straight away</small></span><i></i></button><div class="lq-r"><button type="button" class="btn lq-red" data-go>' + (waiting ? "Send back" : "Remove quiz") + "</button></div>");
    const t = $("textarea", b), sw = $(".lq-sw", b);
    b.addEventListener("click", async e => {
      const w = e.target.closest("[data-w]"); if (w) { t.value = w.dataset.w + "."; t.focus(); return; }
      if (e.target.closest(".lq-sw")) { sw.setAttribute("aria-checked", String(sw.getAttribute("aria-checked") !== "true")); return; }
      const go = e.target.closest("[data-go]"); if (!go) return;
      const reason = t.value.replace(/\s+/g, " ").trim(), fix = sw.getAttribute("aria-checked") === "true"; if (reason.length < 5) { t.focus(); return H.toast("Write a short reason first."); }
      go.disabled = true;
      try {
        const a = Z.db.batch(); a.set(Z.db.collection("quizDesk").doc(q.id), { uid: q.uid, name: q.name || "Student", state: "removed", quiz: clean(q), reason, fix, by: Z.user.uid, ts: Date.now() });
        if (!waiting) a.delete(Z.db.collection("quizzes").doc(q.id)); if (!fix && (q.img || []).length) a.delete(Z.db.collection("quizImages").doc(q.id));
        await a.commit(); if (box === b) close(); if (done) done(); H.toast(fix ? "Removed. They can correct it." : "Removed. They will see the reason.");
      } catch (err) { go.disabled = false; H.toast(Z.errMsg("Could not remove the quiz", err), 7000); }
    });
  }
  function moderate(q) {
    if (!H.quizMods()) return;
    const mine = q.uid === Z.user.uid, far = !mine && !Z.own && Z.top(q), v = { lv: Z.levels[q.lv] ? q.lv : 0, pts: Z.points(q) }, was = v.lv + "|" + v.pts;
    const b = open("Moderate quiz", about(q) + "<h3>Level</h3>" + levelForm() + '<div class="lq-r"><button type="button" class="btn" data-save>Save level</button>' + (far ? "" : '<button type="button" class="btn ghost" data-rm>' + (mine ? "Delete my quiz" : "Remove quiz") + "</button>") + "</div>");
    levels(b, v);
    b.addEventListener("click", async e => {
      const s = e.target.closest("[data-save]");
      if (s) {
        if (was === v.lv + "|" + v.pts) return close(); s.disabled = true;
        try { await Z.db.collection("quizzes").doc(q.id).update({ lv: v.lv, pts: v.pts, lvBy: Z.user.uid }); if (box === b) close(); H.toast((v.lv ? Z.levels[v.lv][0] : "No level") + ", " + v.pts + (v.pts === 1 ? " point" : " points")); }
        catch (err) { s.disabled = false; H.toast(Z.errMsg("Could not save the level", err), 7000); }
      } else if (e.target.closest("[data-rm]")) {
        if (!mine) return remove(q, false);
        if (!await LumenPick.ask("Delete your quiz?", { note: "Points people earned from it are kept.", yes: "Delete" })) return;
        try { await Z.db.collection("quizzes").doc(q.id).delete(); if (box === b) close(); H.toast("Quiz deleted"); } catch (err) { H.toast(Z.errMsg("Could not delete the quiz", err)); }
      }
    });
  }

  /* ---------- the desk ---------- */
  let uid = "", deskList = [], waiting = [], offMine = null, offWait = null, revBox = null, told = new Set();
  const rows = s => s.docs.map(d => Object.assign({}, d.data(), { id: d.id })).filter(d => d.quiz && typeof d.quiz.q === "string" && Array.isArray(d.quiz.opts)).map(d => Object.assign(d, { day: d.quiz.day }));
  function sync(on) {
    const now = Z.user ? Z.user.uid : "";
    if (now !== uid) { if (offMine) offMine(); if (offWait) offWait(); offMine = offWait = null; uid = now; deskList = []; waiting = []; told = new Set(); const n = $("#lqNote"); if (n) n.remove(); }
    if (now && !offMine) offMine = Z.db.collection("quizDesk").where("uid", "==", now).onSnapshot(s => {
      deskList = rows(s); Z.render(); tell();
      deskList.filter(d => d.day < Z.ago(8)).forEach(d => Z.db.collection("quizDesk").doc(d.id).delete().catch(() => {}));      // older than the quizzes that are shown
    }, () => {});
    if (now && on && !offWait) offWait = Z.db.collection("quizDesk").where("state", "==", "waiting").limit(50).onSnapshot(s => { waiting = rows(s).sort((a, b) => a.ts - b.ts); Z.wait(waiting.length); drawReview(); }, () => {});
    if (!on && offWait) { offWait(); offWait = null; waiting = []; }
  }
  /** The student's popup. It never interrupts a running session: it comes up afterwards. */
  function tell() {
    const d = deskList.find(x => (x.state === "live" || x.state === "removed" && x.seen !== true) && !told.has(x.id + x.ts)), old = $("#lqNote");
    if (old) { if (!d || old.dataset.k !== d.id + d.ts) old.remove(); else return; }
    if (!d || H.timer.running || $("#noteBox,#banBox,.welcome:not([hidden])") || $("#lqEd")) return;
    const live = d.state === "live", n = document.createElement("div"), can = !live && d.fix && d.day >= Z.ago(6), doc = Z.db.collection("quizDesk").doc(d.id);
    n.id = "lqNote"; n.dataset.k = d.id + d.ts; n.className = "ban-box note-box lq-note " + (live ? "good" : "red"); n.setAttribute("role", "alertdialog"); n.setAttribute("aria-modal", "true"); n.setAttribute("aria-label", live ? "Your quiz is live" : "Your quiz was removed");
    n.innerHTML = '<div class="card"><span class="ban-ic"><svg viewBox="0 0 24 24" aria-hidden="true">' + (live ? '<path d="M5 12.500l4.500 4.500L19 7.500"/>' : '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.500v.1"/>') + "</svg></span><h2>" + (live ? "Your quiz is live" : "Your quiz was removed by a moderator") + '</h2><div class="lq-q"><small>' + esc(d.quiz.subject) + "</small>" + Z.sci(d.quiz.q, Z.bzOn(d.quiz, "q")) + "</div>" +
      (live ? "<p>A moderator made the picture clear and posted your quiz. Everyone can answer it now.</p>" : '<div class="lq-q"><small>Reason</small>' + esc(d.reason) + "</div><p>" + (can ? "You can correct it. It goes live again as soon as you post it." : "This one can't be corrected. You can post a new quiz tomorrow.") + "</p>") +
      '<div class="lq-r">' + (can ? '<button type="button" class="btn" data-a="fix">Correct it</button><button type="button" class="btn ghost" data-a="ok">Later</button>' : '<button type="button" class="btn" data-a="' + (live ? "see" : "ok") + '">' + (live ? "See my quiz" : "OK") + "</button>") + "</div></div>";
    document.body.appendChild(n); $("button", n).focus({ preventScroll: true });
    n.addEventListener("click", e => {
      const b = e.target.closest("[data-a]"); if (!b) return; told.add(n.dataset.k); n.remove();
      (live ? doc.delete() : doc.update({ seen: true })).catch(() => {});
      if (b.dataset.a !== "ok") H.showTab("quiz"); if (b.dataset.a === "fix") Z.form(d); setTimeout(tell, 400);
    });
  }
  setInterval(() => { if (deskList.length && !document.hidden) tell(); }, 4000);
  async function takeBack(id) {
    if (!await LumenPick.ask("Take your quiz back?", { note: "The moderators won't see it any more. You can post another quiz today.", yes: "Take it back" })) return;
    try { const a = Z.db.batch(); a.delete(Z.db.collection("quizDesk").doc(id)); a.delete(Z.db.collection("quizImages").doc(id)); await a.commit(); H.toast("Taken back"); } catch (e) { H.toast(Z.errMsg("Could not take it back", e)); }
  }

  /* ---------- Admin page: quizzes waiting for a better picture ---------- */
  function review(b) { revBox = b; if (b) { b.addEventListener("click", e => { const x = e.target.closest("[data-rev]"); if (x) edit(x.dataset.rev, x); }); drawReview(); } }
  function drawReview() {
    if (!revBox || !revBox.isConnected) return;
    revBox.innerHTML = '<div class="own-h"><h2>Quizzes to review</h2><span>' + (waiting.length || "") + '</span></div><ul class="own-list">' + (waiting.length ? waiting.map(d => '<li><div class="own-w"><b><span>' + esc(d.quiz.q) + "</span></b><small>" + esc(d.name) + " · " + esc(d.quiz.subject) + " · " + d.quiz.img.length + (d.quiz.img.length === 1 ? " picture" : " pictures") + '</small></div><button type="button" class="btn small" data-rev="' + esc(d.id) + '">Open</button></li>').join("") : '<li class="empty">Nothing is waiting. Quizzes come here when a picture has no light background.</li>') + "</ul>";
  }
  let edLoad = null;
  function editor() {
    if (window.LumenQuizEditor) return Promise.resolve();
    if (!edLoad) edLoad = new Promise((res, rej) => {
      const v = (() => { try { return new URL($('script[src*="lumen-quiz.js"]').src).searchParams.get("v") || ""; } catch (e) { return ""; } })(), s = document.createElement("script");
      s.src = "quiz-editor.js" + (v ? "?v=" + v : ""); s.onload = () => window.LumenQuizEditor ? res() : rej(new Error("did not start")); s.onerror = () => rej(new Error("no connection")); document.head.appendChild(s);
    }).catch(e => { edLoad = null; throw e; });
    return edLoad;
  }
  /** Every verified student can work on the pictures of their own quiz before posting it. */
  async function editOwn(src, k, quiz) {
    await editor();
    return new Promise(res => LumenQuizEditor.open({ own: true, quiz, pics: src, first: k, light, closed: () => res(null), post: out => { const r = {}; Object.keys(out).forEach(x => { r[x] = both(out[x], x === "q"); }); res(r); } }));
  }
  async function edit(id, btn) {
    const d = waiting.find(x => x.id === id); if (!d) return; btn.disabled = true;
    try {
      const [p] = await Promise.all([load(d.id, "desk" + d.ts), editor()]), src = {};
      for (const k of d.quiz.img) if (p[k]) src[k] = await toCanvas(p[k], 1600);
      if (!Object.keys(src).length) throw new Error("no pictures");
      LumenQuizEditor.open({ quiz: Object.assign({}, d.quiz, { id: d.id }), pics: src, about, light, levelForm, levels,
        back: done => remove(Object.assign({}, d.quiz, { id: d.id }), true, done),
        async post(out, v) {
          const a = Z.db.batch(), pics = { uid: d.uid, ts: Date.now() }; Object.keys(out).forEach(k => { pics[KEY(k)] = pack(out[k], ...LIVE(k === "q")); });
          a.set(Z.db.collection("quizImages").doc(d.id), pics);
          a.set(Z.db.collection("quizzes").doc(d.id), Object.assign({}, d.quiz, { ts: Date.now(), n: 0, c: 0 }, v.lv || v.pts > 1 ? { lv: v.lv, pts: v.pts, lvBy: Z.user.uid } : {}));
          a.update(Z.db.collection("quizDesk").doc(d.id), { state: "live", by: Z.user.uid, ts: Date.now() });
          await a.commit(); [...got.keys()].filter(k => k.startsWith(d.id + "|")).forEach(k => got.delete(k)); H.toast("Posted. " + (d.name || "The student") + " will be told.");
        } });
    } catch (e) { H.toast(/no pictures/.test(e.message) ? "The pictures of this quiz are missing. Send it back to the student." : Z.errMsg("Could not open the quiz", e), 7000); if (/no pictures/.test(e.message)) remove(Object.assign({}, d.quiz, { id: d.id }), true); }
    finally { if (btn.isConnected) btn.disabled = false; }
  }

  window.LumenQuiz = { edit: editOwn, read, reuse, load, light, pack, pics, zoom, moderate, sync, review, takeBack, close, mine: () => deskList };
  if (Z.user) sync(H.quizMods()); Z.render();
})();
