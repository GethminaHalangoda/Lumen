/* ============================================================
   Lumen Past papers: A/L past paper questions, one image per question.
   The images live in the website's repository (papers/…) and load only when a question is opened.
   The viewer zooms (pinch, double tap, wheel, buttons), inverts to white-on-black, and downloads.
   Only the downloaded copy carries the Lumen logo (bottom right); the app and site show the clean image.
   ============================================================ */
(function () {
  "use strict";
  const $ = (s, el) => (el || document).querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const NATIVE = () => window.MorrowNative;
  // the app runs from bundled files, so it reads the papers from the live site; the site reads its own folder
  const BASE = (NATIVE() || location.protocol === "file:") ? "https://lumenhq.online/papers/" : new URL("papers/", location.href).href;

  const SUBJECTS = [
    { id: "cmaths", name: "Combined Mathematics", si: "සංයුක්ත ගණිතය" },
    { id: "physics", name: "Physics", si: "භෞතික විද්‍යාව", soon: true },
    { id: "chemistry", name: "Chemistry", si: "රසායන විද්‍යාව" },
    { id: "biology", name: "Biology", si: "ජීව විද්‍යාව", soon: true }
  ];
  // how each subject's papers are named and split; the index can override this with its own "papers" list
  const LAYOUT = {
    cmaths: [
      { id: "pure", short: "Pure", long: "Pure Mathematics · Paper I", parts: { A: "Answer all questions", B: "Answer five questions" } },
      { id: "applied", short: "Applied", long: "Applied Mathematics · Paper II", parts: { A: "Answer all questions", B: "Answer five questions" } }
    ],
    chemistry: [
      { id: "mcq", short: "Paper I", long: "Multiple choice · 50 questions", parts: { A: "" } },
      { id: "essay", short: "Paper II", long: "Structured and essay", parts: { A: "Answer all four questions", B: "Answer two questions", C: "Answer two questions" } }
    ]
  };
  const layoutOf = sd => sd.papers || LAYOUT[sd.id] || [];
  const paperOf = (sd, id) => layoutOf(sd).find(p => p.id === id) || { id, short: id, long: "", parts: {} };
  const partKeys = (sd, p, y) => Object.keys(y.papers[p] || {}).sort();
  // which exam a year's papers come from ("2026 A/L"); the index can set "exam" per year for other kinds of papers
  const examName = y => (y.label || y.year) + " " + (y.exam || "A/L");

  let index = null, loading = null, failed = false;
  let st = store.get("pp-view", { subject: "cmaths", year: null });
  let invert = store.get("pp-invert", false);

  function loadIndex(force) {
    if (index && !force) return Promise.resolve(index);
    if (loading) return loading;
    failed = false;
    loading = fetch(BASE + "index.json", { cache: "no-cache" })
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(j => { index = j; return j; })
      .catch(e => { failed = true; throw e; })
      .finally(() => { loading = null; });
    return loading;
  }
  const subjectData = id => index && (index.subjects || []).find(s => s.id === id);

  /* ---------- the page ---------- */
  function renderHome() {
    const root = $("#ppHome"); if (!root) return;
    const subj = SUBJECTS.find(s => s.id === st.subject) || SUBJECTS[0];
    let body;
    if (!index) {
      body = failed
        ? '<div class="pp-msg"><p>Could not load the papers. Check your connection.</p><button type="button" class="btn ghost small" data-pp="retry">Try again</button></div>'
        : '<div class="pp-msg"><span class="pp-spin" aria-hidden="true"></span><p>Loading papers…</p></div>';
      if (!failed) loadIndex().then(renderHome, renderHome);
    } else {
      const sd = subjectData(subj.id);
      if (!sd || !sd.years || !sd.years.length) body = '<div class="pp-msg"><p>' + esc(subj.name) + ' papers are coming soon.</p></div>';
      else {
        if (!sd.years.some(y => y.year === st.year)) st.year = sd.years[0].year;
        const y = sd.years.find(v => v.year === st.year);
        body =
          '<div class="pp-years" role="group" aria-label="Year">' + sd.years.map(v =>
            '<button type="button" data-year="' + v.year + '" aria-pressed="' + (v.year === st.year) + '">' + esc(v.label || v.year) + "</button>").join("") + "</div>" +
          (y.note ? '<p class="pp-note">' + esc(y.note) + "</p>" : "") +
          layoutOf(sd).map(p => p.id).filter(p => y.papers[p]).map(p => paperHtml(sd, y, p)).join("");
      }
    }
    root.innerHTML =
      '<div class="px-hero pp-hero"><small>G.C.E. A/L · Sinhala medium</small><h2>Papers</h2>' +
      "<p>Every question from past A/L papers, one at a time. Zoom in, switch to white on black for late nights, and save any question to your phone.</p></div>" +
      '<div class="px-filter pp-subj" role="group" aria-label="Subject">' + SUBJECTS.map(s =>
        '<button type="button" data-subj="' + s.id + '" aria-pressed="' + (s.id === subj.id) + '"' + (s.soon ? ' class="soon"' : "") + ">" + esc(s.name) + (s.soon ? " <i>Soon</i>" : "") + "</button>").join("") + "</div>" +
      body;
    store.set("pp-view", st);
  }
  function paperHtml(sd, y, p) {
    const parts = y.papers[p], P = paperOf(sd, p), keys = partKeys(sd, p, y), single = keys.length === 1 && !P.parts[keys[0]];
    return '<section class="card pp-paper"><header><b>' + esc(examName(y)) + " · " + esc(P.short) + "</b><span>" + esc(P.long) + "</span></header>" +
      keys.filter(k => parts[k] && parts[k].length).map(k =>
        '<div class="pp-part">' + (single ? "" : "<h4>Part " + k + (P.parts[k] ? "<small>" + esc(P.parts[k]) + "</small>" : "") + "</h4>") +
        '<div class="pp-qs">' + parts[k].map(q => {
          const key = sd.id + "/" + y.year + "/" + p + "/" + q.q;
          return '<button type="button" class="pp-q" data-open="' + esc(key) + '" aria-label="' + esc(examName(y) + " " + P.short + (single ? "" : " Part " + k) + " Question " + q.q) + '">' + q.q + "</button>";
        }).join("") + "</div></div>").join("") + "</section>";
  }

  /* every question of the open paper in order, so the viewer can step through them */
  function questionList(subjectId, year, paper) {
    const sd = subjectData(subjectId); if (!sd) return [];
    const y = sd.years.find(v => String(v.year) === String(year)); if (!y || !y.papers[paper]) return [];
    const out = [], P = paperOf(sd, paper), keys = partKeys(sd, paper, y), single = keys.length === 1 && !P.parts[keys[0]];
    const subj = (SUBJECTS.find(s => s.id === subjectId) || { name: "" }).name;
    keys.forEach(k => (y.papers[paper][k] || []).forEach(q => out.push({
      key: subjectId + "/" + y.year + "/" + paper + "/" + q.q, part: k, q: q.q, f: q.f, w: q.w, h: q.h,
      label: examName(y) + " " + P.short + (single ? "" : " · Part " + k) + " · Q" + q.q,
      file: "Lumen " + subj + " " + y.year + " " + P.short + (single ? "" : " Part " + k) + " Q" + q.q
    })));
    return out;
  }

  document.addEventListener("click", e => {
    const t = e.target.closest && e.target.closest("#ppHome [data-subj],#ppHome [data-year],#ppHome [data-open],#ppHome [data-pp]");
    if (!t) return;
    if (t.dataset.subj) { st.subject = t.dataset.subj; renderHome(); }
    else if (t.dataset.year) { st.year = +t.dataset.year; renderHome(); }
    else if (t.dataset.pp === "retry") { failed = false; renderHome(); }
    else if (t.dataset.open) { const [s, y, p, q] = t.dataset.open.split("/"); open(s, y, p, +q); }
  });

  /* ============================================================
     The viewer
     ============================================================ */
  let vw = null, list = [], pos = 0, img = null;
  const z = { s: 1, x: 0, y: 0, min: 1, max: 6 };     // scale and pan of the image (fit = 1)

  function build() {
    vw = document.createElement("div");
    vw.className = "pp-view"; vw.hidden = true;
    vw.setAttribute("role", "dialog"); vw.setAttribute("aria-modal", "true"); vw.setAttribute("aria-labelledby", "ppvTitle");
    const ic = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>";
    vw.innerHTML =
      '<header class="ppv-top"><button type="button" class="ppv-b" data-a="close" aria-label="Close">' + ic('<path d="M15 5l-7 7 7 7"/>') + "</button>" +
      '<div class="ppv-tt"><b id="ppvTitle"></b><small id="ppvSub"></small></div>' +
      '<button type="button" class="ppv-b" data-a="invert" aria-label="White text on black" aria-pressed="false">' + ic('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17A8.5 8.5 0 0 0 12 3.5z" fill="currentColor"/>') + "</button>" +
      '<button type="button" class="ppv-b" data-a="save" aria-label="Download">' + ic('<path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/>') + "</button></header>" +
      '<div class="ppv-stage" id="ppvStage"><div class="ppv-msg" id="ppvMsg"></div><img id="ppvImg" alt="" draggable="false"></div>' +
      '<footer class="ppv-bar">' +
      '<button type="button" class="ppv-b" data-a="prev" aria-label="Previous question">' + ic('<path d="M15 5l-7 7 7 7"/>') + "</button>" +
      '<div class="ppv-zoom"><button type="button" class="ppv-b" data-a="out" aria-label="Zoom out">' + ic('<path d="M6 12h12"/>') + '</button><button type="button" class="ppv-pct" data-a="fit" id="ppvPct">100%</button><button type="button" class="ppv-b" data-a="in" aria-label="Zoom in">' + ic('<path d="M6 12h12M12 6v12"/>') + "</button></div>" +
      '<button type="button" class="ppv-b" data-a="next" aria-label="Next question">' + ic('<path d="M9 5l7 7-7 7"/>') + "</button></footer>" +
      '<div class="ppv-toast" id="ppvToast" role="status" aria-live="polite"></div>';
    document.body.appendChild(vw);
    img = $("#ppvImg", vw);
    vw.addEventListener("click", e => {
      const b = e.target.closest("[data-a]"); if (!b) return;
      const a = b.dataset.a;
      if (a === "close") close();
      else if (a === "invert") setInvert(!invert);
      else if (a === "save") save();
      else if (a === "prev") go(pos - 1);
      else if (a === "next") go(pos + 1);
      else if (a === "in") zoomAt(z.s * 1.5);
      else if (a === "out") zoomAt(z.s / 1.5);
      else if (a === "fit") { z.s = 1; z.x = 0; z.y = bounds().my; apply(true); }
    });
    gestures($("#ppvStage", vw));
    document.addEventListener("keydown", e => {
      if (!vw || vw.hidden) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") go(pos + 1);
      else if (e.key === "ArrowLeft") go(pos - 1);
      else if (e.key === "+" || e.key === "=") zoomAt(z.s * 1.5);
      else if (e.key === "-") zoomAt(z.s / 1.5);
      else if (e.key === "i" || e.key === "I") setInvert(!invert);
    });
  }

  function open(subjectId, year, paper, q) {
    if (!vw) build();
    list = questionList(subjectId, year, paper);
    pos = Math.max(0, list.findIndex(x => x.q === q));
    if (!list.length) return;
    vw.hidden = false; document.documentElement.classList.add("pp-open");
    setInvert(invert);
    show();
    if (!NATIVE()) { try { history.pushState({ pp: 1 }, ""); } catch (e) {} }
    window.__ppBack = () => { if (vw && !vw.hidden) { close(); return true; } return false; };
  }
  function close(fromHistory) {
    if (!vw || vw.hidden) return;
    vw.hidden = true; document.documentElement.classList.remove("pp-open");
    img.removeAttribute("src");
    if (!fromHistory && !NATIVE() && history.state && history.state.pp) { try { history.back(); } catch (e) {} }
    renderHome();
  }
  addEventListener("popstate", () => { if (vw && !vw.hidden) close(true); });

  let showToken = 0;
  function show() {
    const it = list[pos], tok = ++showToken;
    $("#ppvTitle", vw).textContent = it.label;
    $("#ppvSub", vw).textContent = "Question " + (pos + 1) + " of " + list.length;
    $('[data-a="prev"]', vw).disabled = pos === 0;
    $('[data-a="next"]', vw).disabled = pos === list.length - 1;
    z.s = 1; z.x = z.y = 0;
    const msg = $("#ppvMsg", vw);
    msg.innerHTML = '<span class="pp-spin" aria-hidden="true"></span>'; msg.hidden = false;
    img.classList.remove("on");
    img.alt = it.label;
    img.onload = () => { if (tok !== showToken) return; msg.hidden = true; img.classList.add("on"); toTop(); };
    img.onerror = () => { if (tok !== showToken) return; msg.innerHTML = "<p>Could not load this question.</p>"; };
    img.src = BASE + it.f;
    // warm the next question so stepping forward feels instant
    if (list[pos + 1]) { const n = new Image(); n.src = BASE + list[pos + 1].f; }
  }
  function go(i) { if (i < 0 || i >= list.length || i === pos) return; pos = i; show(); }

  function setInvert(on) {
    invert = !!on; store.set("pp-invert", invert);
    if (!vw) return;
    vw.classList.toggle("inv", invert);
    $('[data-a="invert"]', vw).setAttribute("aria-pressed", String(invert));
  }

  /* ---------- zoom and pan ---------- */
  function bounds() {
    const s = $("#ppvStage", vw), r = s.getBoundingClientRect();
    const iw = img.offsetWidth * z.s, ih = img.offsetHeight * z.s;
    return { mx: Math.max(0, (iw - r.width + 28) / 2), my: Math.max(0, (ih - r.height + 28) / 2), r };
  }
  // fit to width; a question taller than the screen starts at its top and is dragged/scrolled up
  function toTop() { z.s = 1; z.x = 0; z.y = bounds().my; apply(); }
  function clampPan() { const b = bounds(); z.x = Math.min(b.mx, Math.max(-b.mx, z.x)); z.y = Math.min(b.my, Math.max(-b.my, z.y)); }
  function apply(anim) {
    clampPan();
    img.style.transition = anim ? "transform .22s cubic-bezier(.2,.8,.2,1)" : "none";
    img.style.transform = "translate(" + z.x + "px," + z.y + "px) scale(" + z.s + ")";
    $("#ppvPct", vw).textContent = Math.round(z.s * 100) + "%";
  }
  // zoom keeping the point (cx, cy) (relative to the stage centre) still
  function zoomAt(ns, cx, cy, anim = true) {
    ns = Math.min(z.max, Math.max(z.min, ns));
    cx = cx || 0; cy = cy || 0;
    const k = ns / z.s;
    z.x = cx - (cx - z.x) * k; z.y = cy - (cy - z.y) * k; z.s = ns;
    apply(anim);
  }
  function gestures(stage) {
    const pts = new Map(); let start = null, lastTap = 0, swipe = null;
    const rel = (x, y) => { const r = stage.getBoundingClientRect(); return [x - r.left - r.width / 2, y - r.top - r.height / 2]; };
    stage.addEventListener("pointerdown", e => {
      try { stage.setPointerCapture(e.pointerId); } catch (_) { /* not every pointer can be captured */ }
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 1) {
        const now = Date.now();
        if (now - lastTap < 300) {                       // double tap: zoom in there, or back to fit
          const [cx, cy] = rel(e.clientX, e.clientY);
          if (z.s > 1.05) { z.s = 1; z.x = 0; z.y = bounds().my; apply(true); } else zoomAt(2.5, cx, cy);
          lastTap = 0; start = null; return;
        }
        lastTap = now;
        start = { x: e.clientX, y: e.clientY, px: z.x, py: z.y };
        swipe = z.s <= 1.02 ? { x: e.clientX, y: e.clientY, py: z.y } : null;
      } else if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        start = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: z.s, c: rel((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), px: z.x, py: z.y };
        swipe = null;
      }
    });
    stage.addEventListener("pointermove", e => {
      if (!pts.has(e.pointerId) || !start) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2 && start.d) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const c = rel((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        const ns = Math.min(z.max, Math.max(z.min * .85, start.s * d / start.d)), k = ns / start.s;
        z.s = ns;
        z.x = c[0] - (start.c[0] - start.px) * k; z.y = c[1] - (start.c[1] - start.py) * k;
        apply();
      } else if (pts.size === 1 && start.x != null) {
        z.x = start.px + e.clientX - start.x; z.y = start.py + e.clientY - start.y; apply();
      }
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (swipe && pts.size === 0) {                     // at fit size, a sideways swipe changes question
        const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
        if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) go(pos + (dx < 0 ? 1 : -1));
      }
      if (pts.size === 0) { start = null; swipe = null; if (z.s < 1) { z.s = 1; z.x = 0; z.y = bounds().my; } apply(true); }
      else if (pts.size === 1) { const [p] = [...pts.values()]; start = { x: p[0], y: p[1], px: z.x, py: z.y }; }
    };
    stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
    stage.addEventListener("wheel", e => {
      e.preventDefault();
      if (!e.ctrlKey && !e.metaKey) { z.y -= e.deltaY; z.x -= e.deltaX; apply(); return; }
      const [cx, cy] = rel(e.clientX, e.clientY);
      zoomAt(z.s * Math.exp(-e.deltaY * 0.0018), cx, cy, false);
    }, { passive: false });
    addEventListener("resize", () => { if (vw && !vw.hidden) apply(); });
  }

  /* ============================================================
     Download: the question with the Lumen logo in the bottom-right corner
     ============================================================ */
  function toast(t) {
    const el = $("#ppvToast", vw); el.textContent = t; el.classList.add("on");
    clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2600);
  }
  const L_PATH = "M60 60A20 20 0 0 1 100 60V160H170A20 20 0 0 1 170 200H60Z", SUN_PATH = "M114 148A38 38 0 0 1 190 148Z";
  function stamp(g, W, H, dark) {
    // the mark and the word, about 7% of the width, tucked into the corner
    const ink = dark ? "#eceaf7" : "#141416", sun = dark ? "#f0bf9f" : "#e9905f";
    const mh = Math.max(26, Math.round(W * .032));                  // height of the mark
    const k = mh / 170, pad = Math.round(mh * .7);
    const fs = Math.round(mh * .78);
    g.save();
    g.font = "800 " + fs + "px 'Bricolage Grotesque', system-ui, sans-serif";
    const tw = g.measureText("Lumen").width, gap = mh * .32;
    const x = W - pad - tw - gap - 150 * k, y = H - pad - mh;
    g.globalAlpha = .92;
    g.translate(x, y); g.scale(k, k); g.translate(-40, -30);
    g.fillStyle = ink; g.fill(new Path2D(L_PATH));
    g.fillStyle = sun; g.fill(new Path2D(SUN_PATH));
    g.restore();
    g.save(); g.globalAlpha = .92;
    g.fillStyle = ink; g.font = "800 " + fs + "px 'Bricolage Grotesque', system-ui, sans-serif"; g.textBaseline = "alphabetic";
    g.fillText("Lumen", W - pad - tw, H - pad - mh * .08);
    g.restore();
  }
  async function save() {
    const it = list[pos]; if (!it) return;
    const btn = $('[data-a="save"]', vw); btn.disabled = true;
    try {
      const src = await new Promise((res, rej) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => res(i); i.onerror = rej; i.src = BASE + it.f; });
      const W = src.naturalWidth, pad = Math.round(W * .055), H = src.naturalHeight + pad;  // a strip of margin under the question for the logo
      const c = document.createElement("canvas"); c.width = W; c.height = H;
      const g = c.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
      g.drawImage(src, 0, 0);
      if (invert) {                                                    // save it the way it is being read
        const d = g.getImageData(0, 0, W, H), a = d.data;
        for (let i = 0; i < a.length; i += 4) { a[i] = 255 - a[i]; a[i + 1] = 255 - a[i + 1]; a[i + 2] = 255 - a[i + 2]; }
        g.putImageData(d, 0, 0);
      }
      stamp(g, W, H, invert);
      const name = it.file.replace(/\s+/g, "-") + ".png";
      const n = NATIVE();
      if (n && n.saveImage) {
        const b64 = c.toDataURL("image/png").split(",")[1];
        const r = String(n.saveImage(b64, name));
        toast(r === "ok" ? "Saved to Pictures › Lumen" : r === "permission" ? "Allow storage access, then tap download again" : "Could not save the image");
      } else {
        const blob = await new Promise(r => c.toBlob(r, "image/png"));
        const url = URL.createObjectURL(blob), a = document.createElement("a");
        a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        toast("Downloaded " + name);
      }
    } catch (e) { toast("Could not download. Check your connection."); }
    btn.disabled = false;
  }

  /* ============================================================
     Hooks into the page
     ============================================================ */
  function boot() {
    renderHome();
    new MutationObserver(() => { if (document.documentElement.dataset.tab === "pastpapers") renderHome(); else close(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ["data-tab"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
