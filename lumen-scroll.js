/* Lumen scroll handle.
   Hides the browser's scrollbars and shows a small Lumen logo at the right edge while
   something scrolls. Drag the logo to seek quickly up or down; it fades out shortly after
   scrolling stops. Works for the page and for any panel that scrolls vertically.
   Horizontal scrolling still works (swipe, trackpad, shift + wheel), it just has no bar. */
(function () {
  if (window.LumenScroll) return;
  const H = 46, W = 30, PAD = 6, HIDE_MS = 1100;

  const css = document.createElement("style");
  css.textContent =
    "html,body,*{scrollbar-width:none!important}" +
    "::-webkit-scrollbar{width:0!important;height:0!important;background:transparent}" +
    ".lx-thumb{position:fixed;left:0;top:0;will-change:translate;z-index:2147483000;width:" + W + "px;height:" + H + "px;border-radius:15px;" +
      "display:grid;place-items:center;background:rgba(16,18,22,.92);" +
      "box-shadow:0 6px 18px -6px rgba(0,0,0,.45),inset 0 0 0 1px rgba(255,255,255,.1);" +
      "opacity:0;transform:translateX(8px) scale(.92);transition:opacity .25s,transform .25s;" +
      "pointer-events:none;touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none}" +
    ".lx-thumb.on{opacity:1;transform:none;pointer-events:auto}" +
    ".lx-thumb.drag{cursor:grabbing;transform:scale(1.08);transition:opacity .25s,transform .12s}" +
    ".lx-thumb svg{width:18px;height:18px;display:block}" +
    "@media (prefers-reduced-motion:reduce){.lx-thumb{transition:opacity .2s}}";
  document.head.appendChild(css);

  const t = document.createElement("div");
  t.className = "lx-thumb";
  t.setAttribute("aria-hidden", "true");
  t.innerHTML = '<svg viewBox="50 40 150 170"><path fill="#eceaf7" d="M60 60A20 20 0 0 1 100 60V160H170A20 20 0 0 1 170 200H60Z"/><path fill="#f0bf9f" d="M114 148A38 38 0 0 1 190 148Z"/></svg>';

  let el = null, timer = 0, drag = null, raf = 0;
  const root = () => document.scrollingElement || document.documentElement;
  const isRoot = e => e === root() || e === document.body || e === document.documentElement;

  function box(e) {
    if (isRoot(e)) return { top: 0, bottom: innerHeight, right: innerWidth };
    const r = e.getBoundingClientRect();
    return { top: Math.max(r.top, 0), bottom: Math.min(r.bottom, innerHeight), right: r.right };
  }
  function worth(e) {   // only long things get a handle: seeking is pointless on a short list
    return e && e.scrollHeight > e.clientHeight * 1.6 && e.clientHeight > 160;
  }
  function place() {
    raf = 0;
    if (!el) return;
    const b = box(el), span = b.bottom - b.top - H - PAD * 2;
    if (span < 40) { hide(true); return; }
    const max = el.scrollHeight - el.clientHeight, k = max > 0 ? el.scrollTop / max : 0;
    t.style.translate = (b.right - W - 4) + "px " + (b.top + PAD + span * Math.min(1, Math.max(0, k))).toFixed(1) + "px";      // not top and left: those lay the page out again on every step
  }
  function show(e) {
    if (!t.isConnected) document.body.appendChild(t);
    el = e; t.classList.add("on");
    if (!raf) raf = requestAnimationFrame(place);
    clearTimeout(timer);
    if (!drag) timer = setTimeout(() => hide(), HIDE_MS);
  }
  function hide(now) {
    clearTimeout(timer);
    if (drag || (!now && t.matches(":hover"))) { timer = setTimeout(() => hide(), HIDE_MS); return; }
    t.classList.remove("on");
  }

  addEventListener("scroll", e => {
    if (drag) { if (!raf) raf = requestAnimationFrame(place); return; }
    const s = e.target === document ? root() : e.target;
    if (!(s instanceof Element) || !worth(s)) return;
    if (s.scrollHeight - s.clientHeight < 2 || s.closest(".lp-w")) return;      // not on the wheels of the time picker
    show(s);
  }, { capture: true, passive: true });
  addEventListener("resize", () => { if (el) place(); }, { passive: true });

  t.addEventListener("pointerdown", e => {
    if (!el) return;
    e.preventDefault();
    const b = box(el);
    drag = { y0: e.clientY, s0: el.scrollTop, span: b.bottom - b.top - H - PAD * 2, max: el.scrollHeight - el.clientHeight };
    t.classList.add("drag");
    t.setPointerCapture(e.pointerId);
    clearTimeout(timer);
  });
  t.addEventListener("pointermove", e => {
    if (!drag) return;
    const s = drag.s0 + (e.clientY - drag.y0) / Math.max(1, drag.span) * drag.max;
    (isRoot(el) ? root() : el).scrollTo({ top: Math.min(drag.max, Math.max(0, s)), behavior: "instant" });   // no smooth-scroll lag while dragging
    place();
  });
  const end = () => { if (!drag) return; drag = null; t.classList.remove("drag"); timer = setTimeout(() => hide(), HIDE_MS); };
  t.addEventListener("pointerup", end);
  t.addEventListener("pointercancel", end);
  t.addEventListener("mouseleave", () => { if (!drag) { clearTimeout(timer); timer = setTimeout(() => hide(), 500); } });

  window.LumenScroll = { show, hide };
})();
