/* Lumen: the Simulations tab. The simulations themselves are in lumen-sims.js, which loads only when this tab is opened.
   Only the open simulation moves, and only while it can be seen. */
(function () {
  "use strict";
  const H = window.Lumen, ver = (() => { try { return new URL(document.currentScript.src).searchParams.get("v") || ""; } catch (e) { return ""; } })(), $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion:reduce)"), esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])), ic = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>", slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const I = { back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 5l12 7-12 7z"/>' };
  let LS, LIST = [], loading = null, filter = "All", box = null, cur = null, val = 0, more = [], t = 0, last = 0, playing = true, auto = false, autoT = 0, raf = 0, wrote = 0, W0 = 0, H0 = 0, tall = true, from = null, texts = "", going = null, went = null;

  const css = document.createElement("style"); css.textContent = `
.sm-home{display:grid;gap:16px}.sm-home p.sm-i{margin:0;color:var(--muted);max-width:60ch}.sm-chips{display:flex;flex-wrap:wrap;gap:8px}.sm-chips button{min-height:42px;padding:0 17px;border:0;border-radius:99px;background:var(--surface);color:var(--ink);font:inherit;font-weight:600;cursor:pointer}.sm-chips button[aria-pressed="true"]{background:var(--ink);color:var(--bg)}
.sm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px}.sm-card{display:flex;flex-direction:column;padding:0;border:0;border-radius:22px;overflow:hidden;background:var(--surface);color:var(--ink);font:inherit;text-align:left;cursor:pointer;transition:transform .18s}.sm-card:active{transform:scale(.98)}.sm-card canvas{display:block;width:100%;aspect-ratio:16/10;background:#111a29}.sm-card span{display:block;padding:12px 16px 15px}.sm-card small{display:block;color:var(--muted);font-size:.84rem;font-weight:600}.sm-card b{display:block;margin:1px 0 0;font-size:1.05rem;line-height:1.25}
@media(max-width:560px){.sm-grid{grid-template-columns:1fr 1fr;gap:10px}.sm-card{border-radius:18px}.sm-card span{padding:10px 12px 13px}.sm-card b{font-size:.96rem}}
.sm-lab{position:fixed;inset:0;z-index:79;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);background:#0b111b;color:#eef2f7;opacity:0;transition:opacity .2s;padding:var(--sat,env(safe-area-inset-top,0px)) env(safe-area-inset-right,0px) 0 env(safe-area-inset-left,0px);font-family:inherit}.sm-lab.on{opacity:1}html.sm-open,html.sm-open body{overflow:hidden}
.sm-lab button{font:inherit;color:inherit;border:0;cursor:pointer}.sm-lab svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.sm-ib{flex:none;width:46px;height:46px;padding:0;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.09)}
.sm-top{display:flex;align-items:center;gap:10px;padding:10px 12px}.sm-top div{flex:1;min-width:0}.sm-top h2{margin:0;font-size:1.15rem;line-height:1.2;color:inherit;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sm-top small{font-size:.84rem;font-weight:600}
.sm-body{min-height:0;overflow:auto;overscroll-behavior:contain;display:flex;flex-direction:column;padding-bottom:calc(16px + var(--sab,env(safe-area-inset-bottom,0px)))}.sm-stage{flex:none;position:relative}.sm-stage canvas{display:block;width:100%;height:100%}
.sm-side{padding:4px 16px 0;display:grid;grid-template-columns:minmax(0,1fr);gap:14px;align-content:start}.sm-side>p{margin:0;color:#b8c4d6;line-height:1.45}.sm-r{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px;margin:0}.sm-r div{min-width:0;padding:10px 13px;border-radius:16px;background:rgba(255,255,255,.065)}.sm-r dt{color:#9dabbf;font-size:.8rem;font-weight:500}.sm-r dd{margin:2px 0 0;font-size:1.12rem;font-weight:700;line-height:1.2;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.sm-s{display:grid;gap:12px}.sm-s label{display:grid;grid-template-columns:1fr auto;gap:0 12px;font-weight:600}.sm-s output{font-variant-numeric:tabular-nums;font-weight:700}.sm-s input{grid-column:1/-1;width:100%;height:38px;margin:0;accent-color:#ff7a45;touch-action:pan-y;cursor:pointer}
.sm-b{display:flex;flex-wrap:wrap;gap:8px}.sm-b button{display:flex;align-items:center;gap:8px;min-height:46px;padding:0 18px;border-radius:99px;background:rgba(255,255,255,.09);font-weight:600}.sm-b [aria-pressed="true"]{background:#eef2f7;color:#0b111b}.sm-lab :focus-visible{outline:3px solid #ff9a6b;outline-offset:2px}
.sm-lab.wide .sm-body{display:grid;grid-template-columns:minmax(0,1fr) clamp(250px,30%,360px);overflow:hidden;padding-bottom:0}.sm-lab.wide .sm-side{overflow:auto;padding:4px 18px calc(16px + var(--sab,env(safe-area-inset-bottom,0px))) 10px}.sm-lab.wide .sm-stage{height:100%!important;min-height:0}
.sm-lab.wide .sm-s{order:-2}.sm-lab.wide .sm-b{order:-1}
@media(max-height:480px){.sm-lab.wide .sm-r{grid-template-columns:1fr 1fr}.sm-r div{padding:7px 11px}.sm-r dd{font-size:1rem}.sm-s{gap:4px}.sm-s input{height:34px}.sm-b{flex-wrap:nowrap;gap:6px}.sm-b button{min-height:42px;padding:0 12px;font-size:.86rem;white-space:nowrap}.sm-b svg{display:none}.sm-top{padding:6px 12px}.sm-ib{width:42px;height:42px}.sm-side{gap:10px}}`; document.head.appendChild(css);

  function load() {
    if (loading) return loading;
    return loading = new Promise((ok, no) => { const s = document.createElement("script"); s.src = "lumen-sims.js" + (ver ? "?v=" + ver : ""); s.onload = ok; s.onerror = no; document.head.appendChild(s); }).then(() => { LS = window.LumenSims; LIST = LS.SL.map(s => ({ id: slug(s[0]), s })); return document.fonts && document.fonts.load ? document.fonts.load(LS.F(20, 700)).catch(() => {}) : 0; }).catch(e => { loading = null; throw e; });
  }

  /* ---------- the list ---------- */
  const home = $("#smHome"), ol = () => document.documentElement.dataset.level === "ol";
  /** O/L students see the ones that suit O/L first. */
  const shown = () => { const l = LIST.filter(q => filter === "All" || q.s[1] === filter); return ol() ? l.filter(q => q.s[7]).concat(l.filter(q => !q.s[7])) : l; };
  const seen = new IntersectionObserver(l => { l.forEach(e => { if (e.isIntersecting) { seen.unobserve(e.target); queue.push(e.target); } }); if (queue.length) requestAnimationFrame(work); }, { rootMargin: "200px" }), queue = [];
  function work() { const c = queue.shift(); if (!c) return; if (c.isConnected && c.clientWidth) { const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight, q = LIST.find(x => x.id === c.dataset.id); c.width = w * d; c.height = h * d; const g = c.getContext("2d"); g.scale(d, d); LS.thumb(g, q.s, w, h); } if (queue.length) requestAnimationFrame(work); }
  let key = "";
  function render() {
    if (!home || $("#panel-sims").hidden) return;
    if (!LS) { home.innerHTML = '<p class="sm-i">Loading the simulations...</p>'; load().then(render, () => { home.innerHTML = '<p class="sm-i">The simulations could not load. Check your internet and open this tab again.</p>'; }); return; }
    const k = filter + ol(); if (k === key && $(".sm-grid", home)) return; key = k;
    home.innerHTML = '<div class="sm-chips" role="group" aria-label="Subject">' + ["All"].concat(Object.keys(LS.SUB)).map(n => '<button type="button" data-f="' + n + '" aria-pressed="' + (n === filter) + '">' + n + "</button>").join("") + '</div><div class="sm-grid">' + shown().map(q => '<button type="button" class="sm-card" data-id="' + q.id + '"><canvas data-id="' + q.id + '" aria-hidden="true"></canvas><span><small>' + q.s[1] + "</small><b>" + esc(q.s[0]) + "</b></span></button>").join("") + "</div>";
    $$("canvas", home).forEach(c => seen.observe(c));
  }
  if (home) home.addEventListener("click", e => { const f = e.target.closest("[data-f]"), c = e.target.closest(".sm-card"); if (f) { filter = f.dataset.f; render(); const b = $('[data-f="' + filter + '"]', home); if (b) b.focus({ preventScroll: true }); } else if (c) open(c.dataset.id); });

  /* ---------- one simulation, over the whole screen ---------- */
  function build() {
    box = document.createElement("div"); box.className = "sm-lab"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-labelledby", "smT");
    box.innerHTML = '<div class="sm-top"><button type="button" class="sm-ib" data-a="close" aria-label="Back to the list">' + ic(I.back) + '</button><div><h2 id="smT"></h2><small></small></div><button type="button" class="sm-ib" data-a="prev" aria-label="Previous simulation">' + ic(I.back) + '</button><button type="button" class="sm-ib" data-a="next" aria-label="Next simulation">' + ic(I.next) + '</button></div><div class="sm-body"><div class="sm-stage"><canvas role="img"></canvas></div><div class="sm-side"><dl class="sm-r"></dl><div class="sm-s"></div><div class="sm-b"><button type="button" data-a="play"></button><button type="button" data-a="auto" aria-pressed="false">Auto</button><button type="button" data-a="reset">Reset</button></div><p></p></div></div>';
    document.body.appendChild(box);
    box.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a; if (a === "close") close(); else if (a === "prev" || a === "next") { const l = shown(), i = l.indexOf(cur); show(l[(i + (a === "next" ? 1 : l.length - 1)) % l.length]); } else if (a === "play") { playing = !playing; buttons(); } else if (a === "auto") { auto = !auto; autoT = 0; if (auto) playing = true; buttons(); } else { show(cur); } });
    box.addEventListener("input", e => { if (!cur) return; const i = +e.target.dataset.i, v = +e.target.value; if (i < 0) { val = v; auto = false; buttons(); } else more[i] = v; label(e.target); draw(); });
    box.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Escape") { e.preventDefault(); close(); } else if (e.key === "Tab") { const l = $$("button,input", box), a = document.activeElement; if (e.shiftKey && a === l[0]) { e.preventDefault(); l[l.length - 1].focus(); } else if (!e.shiftKey && a === l[l.length - 1]) { e.preventDefault(); l[0].focus(); } } });   // Lumen's own shortcuts stay out
    new ResizeObserver(size).observe(box);
  }
  const label = r => { const i = +r.dataset.i, q = i < 0 ? cur.s[3] : cur.s[5][i]; const s = q[5](+r.value); r.parentElement.querySelector("output").textContent = s; r.setAttribute("aria-valuetext", s); };
  function buttons() { const b = $('[data-a="play"]', box); b.innerHTML = ic(playing ? I.pause : I.play) + (playing ? "Pause" : "Play"); $('[data-a="auto"]', box).setAttribute("aria-pressed", auto); }
  function show(q) {
    cur = q; const s = q.s; val = s[3][4]; more = LS.more(s); t = 0; last = 0; texts = ""; auto = false; playing = true; $("#smT", box).textContent = s[0]; const sm = $(".sm-top small", box); sm.textContent = s[1]; sm.style.color = LS.SUB[s[1]]; $(".sm-side>p", box).textContent = s[2]; $("canvas", box).setAttribute("aria-label", s[0] + ". " + s[2]);
    $(".sm-s", box).innerHTML = [s[3]].concat(s[5]).map((k, i) => "<label><span>" + esc(k[0]) + '</span><output></output><input type="range" data-i="' + (i - 1) + '" min="' + k[1] + '" max="' + k[2] + '" step="' + k[3] + '" value="' + k[4] + '"></label>').join(""); $$("input", box).forEach(label); buttons(); $(".sm-body", box).scrollTop = 0; W0 = 0; size();
  }
  function size() {
    if (!cur || !box) return; const w = box.clientWidth, h = box.clientHeight, wide = w > h * 1.1 && w > 600; box.classList.toggle("wide", wide); const st = $(".sm-stage", box), c = $("canvas", st); if (!wide) st.style.height = Math.round(Math.min(LS.height(cur.s, w), h * .6)) + "px"; const a = st.clientWidth, b = st.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!a || !b) return; tall = !wide || a / b < 1.05;
    if (a !== W0 || b !== H0 || c.width !== Math.round(a * d)) { W0 = a; H0 = b; c.width = Math.round(a * d); c.height = Math.round(b * d); } draw();
  }
  function draw() {
    if (!cur || !W0) return; const c = $("canvas", box), g = c.getContext("2d"), d = c.width / W0; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W0, H0); const k = LS.paint(g, cur.s, val, t, calm.matches ? 1 : Math.min(1, t / 1.3), more, W0, H0, tall), now = performance.now();
    if (now - wrote > 90 || !texts || !playing) { const n = JSON.stringify(k); if (n !== texts) { const dl = $(".sm-r", box), l = dl.children; if (l.length !== k.length) dl.innerHTML = k.map(() => "<div><dt></dt><dd></dd></div>").join(""); k.forEach((q, i) => { const a = l[i].firstChild, b = l[i].lastChild; if (a.textContent !== q[0]) a.textContent = q[0]; if (b.textContent !== q[1]) b.textContent = q[1]; b.style.color = q[2] || ""; }); texts = n; } wrote = now; }
  }
  function frame(now) {
    raf = requestAnimationFrame(frame); if (!last) { last = now; return; } const dt = Math.min(.05, (now - last) / 1000); last = now; if (!playing || document.hidden) return; t += dt;
    if (auto) { autoT += dt; const k = cur.s[3]; val = (k[1] + k[2]) / 2 + (k[2] - k[1]) * .46 * Math.sin(autoT * .5 + Math.asin(Math.max(-1, Math.min(1, (k[4] - (k[1] + k[2]) / 2) / ((k[2] - k[1]) * .46))))); if (k[3] >= .5) val = Math.round(val / k[3]) * k[3]; const r = $('input[data-i="-1"]', box); r.value = val; label(r); }
    draw();
  }
  function open(id) {
    return load().then(() => going).then(() => { const q = LIST.find(x => x.id === id); if (!q) return; if (!box) build(); from = document.activeElement; box.hidden = false; box.style.display = ""; document.documentElement.classList.add("sm-open"); show(q); requestAnimationFrame(() => box.classList.add("on")); $('[data-a="close"]', box).focus({ preventScroll: true }); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); if (!window.MorrowNative) { try { history.pushState({ sim: id }, ""); } catch (e) { /* the button still closes it */ } } }, () => H.toast("The simulation could not load. Check your internet and try again."));
  }
  function close(fromHistory) {
    if (!cur) return false; cur = null; cancelAnimationFrame(raf); document.documentElement.classList.remove("sm-open"); box.classList.remove("on"); const b = box; setTimeout(() => { if (!cur) b.style.display = "none"; }, 210); if (from && from.isConnected) from.focus({ preventScroll: true });
    if (fromHistory !== true && !window.MorrowNative && history.state && history.state.sim) { try { going = new Promise(r => { went = () => { went = going = null; r(); }; setTimeout(() => { if (went) went(); }, 500); }); history.back(); } catch (e) { /* ignore */ } } return true;
  }
  addEventListener("popstate", () => { if (went) went(); else if (cur) close(true); });       // our own step back, or the browser's Back button
  document.addEventListener("visibilitychange", () => { last = 0; });
  window.LumenSimTab = { open, close: () => close(), isOpen: () => !!cur, tab: n => { if (n === "sims") render(); else if (cur) close(); } };
  if (H.tabName ? H.tabName() === "sims" : document.documentElement.dataset.tab === "sims") render();
})();
