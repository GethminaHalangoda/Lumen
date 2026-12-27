/* Lumen: sending a picture, and reporting lost time or a lost streak.
     LumenSend.tree()      picture of the 3D streak tree as it looks on the screen now
     LumenSend.progress()  picture of the study time shown on the Progress page
     LumenSend.countdown(c) picture of one countdown: { name, at, created, when }
     LumenSend.report()    the form that asks the owner to add lost time or fix a streak
     LumenSend.close()     -> true when something was open (the Android back button)
   A report is saved as reports/{uid}_{day number}_{0..2}: { uid, name, kind, day, k, subject, sec, streak, note, ts, state }.
   The owner answers it on the Admin page (admin.js). The database rules allow three reports a day. */
(function () {
  "use strict";
  const SITE = "lumenhq.online", PHRASE = ["Everything You Need,", "Nothing You Don't"], W = 2160, H = 2700;
  const $ = (s, r) => (r || document).querySelector(s), app = () => window.Lumen, two = n => String(n).padStart(2, "0");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const plural = (n, one) => n + " " + one + (n === 1 ? "" : "s");
  let box = null, url = "", from = null;

  const st = document.createElement("style");
  st.textContent = `
.ls{position:fixed;inset:0;z-index:3200;display:grid;place-items:center;padding:16px;background:rgba(0,0,0,.62);overflow:auto;overscroll-behavior:contain;opacity:0;transition:opacity .2s}.ls.on{opacity:1}
.ls-c{width:min(460px,100%);background:var(--surface,#17171b);color:var(--ink);border:1px solid var(--line);border-radius:26px;padding:20px;display:grid;gap:14px;font-size:.95rem;line-height:1.45}
.ls-h{display:flex;align-items:center;gap:12px}.ls-h h2{margin:0;flex:1;font-size:1.2rem;letter-spacing:-.02em}
.ls-x{width:44px;height:44px;border:0;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,var(--ink) 9%,transparent);color:inherit;cursor:pointer}.ls-x svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}
.ls-p{position:relative;aspect-ratio:4/5;max-height:41vh;margin:0 auto;border-radius:16px;overflow:hidden;background:color-mix(in srgb,var(--ink) 8%,transparent);display:grid;place-items:center;color:var(--muted)}.ls-p img{width:100%;height:100%;object-fit:contain;display:block}
.ls label{display:grid;gap:6px;font-weight:600;min-width:0}.ls label .field,.ls textarea.field{width:100%;min-width:0;font-weight:450}.ls textarea.field{resize:vertical;min-height:92px;line-height:1.45;padding:12px 14px;border-radius:16px}
.ls-r{display:flex;gap:10px;flex-wrap:wrap}.ls-r>*{flex:1 1 130px}.ls-r .btn{min-height:48px}
.ls-k{display:flex;gap:6px;padding:4px;border-radius:99px;background:color-mix(in srgb,var(--ink) 8%,transparent)}.ls-k button{flex:1;min-height:42px;border:0;border-radius:99px;background:none;color:var(--muted);font:inherit;font-weight:650;cursor:pointer}.ls-k button[aria-pressed="true"]{background:var(--ink);color:var(--bg)}
.ls .hint{margin:0;color:var(--muted);font-size:.86rem}.ls .bad{color:var(--danger)}:root[data-theme="dark"] .ls .bad{color:#ff9aac}
.ls-old{list-style:none;margin:0;padding:0}.ls-old li{padding:10px 0;border-top:1px solid var(--line)}.ls-old b{display:flex;justify-content:space-between;gap:10px;font-weight:650}.ls-old small{color:var(--muted);display:block;overflow-wrap:anywhere}.ls-old i{font-style:normal;color:var(--muted);white-space:nowrap}
.pg-acts{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 14px}.pg-acts .btn{flex:1 1 150px;min-height:48px;padding:0 14px;font-size:.92rem;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;gap:9px}.pg-acts svg,.lt-btn svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.lt-btns .lt-btn{padding:11px 8px;font-size:.84rem;white-space:nowrap}.lt-btns #ltWater{flex:1.6;min-width:0;white-space:normal}.lt-btn#ltSend{display:inline-flex;align-items:center;justify-content:center;gap:7px}
.cd-send{display:inline-flex;align-items:center;justify-content:center;gap:8px}.cd-send svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.rep-n{display:inline-grid;place-items:center;min-width:20px;height:20px;margin-left:8px;padding:0 6px;border-radius:99px;background:#d93d42;color:#fff;font:700 .72rem/1 "Bricolage Grotesque",sans-serif}
@media (prefers-reduced-motion:reduce){.ls{transition:none}}`;
  document.head.appendChild(st);

  /* ---------- the window ---------- */
  function open(title, body) {
    close(); from = document.activeElement; box = document.createElement("div"); box.className = "ls"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", title);
    box.innerHTML = '<div class="ls-c"><div class="ls-h"><h2>' + esc(title) + '</h2><button type="button" class="ls-x" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' + body + "</div>";
    document.body.appendChild(box); const me = box; requestAnimationFrame(() => me.classList.add("on"));
    box.addEventListener("click", e => { if (e.target === me || e.target.closest(".ls-x")) close(); });
    $(".ls-x", box).focus({ preventScroll: true }); return box;
  }
  function close() { if (!box) return false; box.remove(); box = null; if (url) { URL.revokeObjectURL(url); url = ""; } if (from && from.isConnected) from.focus({ preventScroll: true }); from = null; return true; }
  addEventListener("keydown", e => { if (!box) return; if (e.key === "Escape" && !(window.LumenPick && LumenPick.isOpen())) { e.stopPropagation(); close(); } if (e.key === "Tab" && !(window.LumenPick && LumenPick.isOpen())) { const f = [...box.querySelectorAll("button,input,select,textarea")].filter(x => !x.disabled && x.offsetParent), i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } }, true);

  /* ---------- drawing ---------- */
  const FONT = '"Bricolage Grotesque","Noto Sans Sinhala",system-ui,sans-serif', DIG = '"Lumen Digits",Impact,sans-serif';
  const text = (g, s, x, y, size, o) => { o = o || {}; g.font = (o.w || 600) + " " + size + "px " + (o.f || FONT); g.fillStyle = o.c || "#f5f2ef"; g.textAlign = o.a || "left"; g.textBaseline = "alphabetic"; if (o.max) { while (size > 20 && g.measureText(s).width > o.max) { size -= 2; g.font = (o.w || 600) + " " + size + "px " + (o.f || FONT); } } g.fillText(s, x, y); return g.measureText(s).width; };
  /** The logo, from the same shapes as lumen-logo-horizontal.svg; h is the height of the mark. */
  function logo(g, x, y, h) {
    const k = h / 140; g.save(); g.translate(x, y); g.scale(k, k); g.translate(-60, -60); g.fillStyle = "#eceaf7"; g.fill(new Path2D("M60 60A20 20 0 0 1 100 60V160H170A20 20 0 0 1 170 200H60Z")); g.fillStyle = "#f0bf9f"; g.fill(new Path2D("M114 148A38 38 0 0 1 190 148Z")); g.restore();
    g.save(); g.translate(x + 172 * k, y + 14 * k); g.scale(k * 1.12, k * 1.12); g.strokeStyle = "#eceaf7"; g.lineWidth = 14; g.lineCap = g.lineJoin = "round";
    [[0, "M0 0V100"], [24, "M0 40V74A26 26 0 0 0 52 74M52 40V100"], [100, "M0 40V100M0 66A22 26 0 0 1 44 66V100M44 66A22 26 0 0 1 88 66V100"], [212, "M0 70H56A28 30 0 1 0 50.9 87.2"], [292, "M0 40V100M0 66A26 26 0 0 1 52 66V100"]].forEach(p => { g.save(); g.translate(p[0], 0); g.stroke(new Path2D(p[1])); g.restore(); }); g.restore();
  }
  /** Logo and address at the bottom left, the invitation and the phrase at the bottom right. */
  function foot(g) {
    logo(g, 120, 2348, 116); text(g, SITE, 120, 2572, 62, { c: "#f0bf9f", w: 700 });
    text(g, "Join me on Lumen", W - 120, 2404, 76, { a: "right", w: 800 }); text(g, PHRASE[0], W - 120, 2500, 50, { a: "right", c: "#c9c3cf", w: 500 }); text(g, PHRASE[1], W - 120, 2568, 50, { a: "right", c: "#c9c3cf", w: 500 });
  }
  const canvas = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
  const fonts = () => Promise.race([Promise.all([document.fonts.load('400 100px "Lumen Digits"', "0123456789"), document.fonts.load('700 50px "Bricolage Grotesque"', "Lumen")]), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
  // Not canvas.toBlob: it waits for the page to be idle, which took 4 to 13 seconds on a phone. This takes about a quarter of a second.
  const jpeg = c => { const u = c.toDataURL("image/jpeg", .94); if (!/^data:image\/jpeg/.test(u)) throw new Error("no picture"); const s = atob(u.slice(u.indexOf(",") + 1)), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: "image/jpeg" }); };

  async function treePicture() {
    await fonts(); const t = LumenTree.photo(W, H), c = canvas(), g = c.getContext("2d"); g.drawImage(t.canvas, 0, 0, W, H);
    let q = g.createLinearGradient(0, 0, 0, 620); q.addColorStop(0, "rgba(5,8,16,.62)"); q.addColorStop(1, "rgba(5,8,16,0)"); g.fillStyle = q; g.fillRect(0, 0, W, 620);
    q = g.createLinearGradient(0, 1980, 0, H); q.addColorStop(0, "rgba(5,8,16,0)"); q.addColorStop(.42, "rgba(5,8,16,.74)"); q.addColorStop(1, "rgba(5,8,16,.95)"); g.fillStyle = q; g.fillRect(0, 1980, W, H - 1980);
    if (t.days) { const n = text(g, String(t.days), 120, 322, 250, { f: DIG, w: 400 }); text(g, "day streak", 120 + n + 44, 322, 92, { w: 700 }); } else text(g, "My streak tree starts here", 120, 322, 104, { w: 800 }); text(g, t.stage, W - 120, 322, 72, { a: "right", c: "#e6e1ea" }); foot(g); return c;
  }
  /** What the Progress page shows now: the last 7 or 30 days (30 when the week is empty). */
  function numbers(days) {
    const d = app().sendData(), list = [...Array(days)].map((_, i) => d.ago(days - 1 - i)), by = {}, subs = new Map(d.subjects.map(s => [d.key(s.name), s]));
    const bars = list.map(x => { const v = d.D[x] || {}, parts = []; let left = v.total || 0; for (const k in v.by || {}) { const s = Math.min(left, v.by[k] || 0); if (!(s > 0)) continue; left -= s; by[k] = (by[k] || 0) + s; parts.push([k, s]); } if (left > 30) { by[""] = (by[""] || 0) + left; parts.push(["", left]); } return { day: x, total: v.total || 0, parts }; });
    const total = bars.reduce((a, b) => a + b.total, 0), names = Object.keys(by).map(k => ({ k, sec: by[k], name: k ? (subs.get(k) || {}).name || k : "Other", color: (subs.get(k) || {}).color || "#8d8798" })).sort((a, b) => b.sec - a.sec); return { days, bars, total, names, streak: d.streak.cur, all: (d.me && d.me.totalSec) || 0, fmt: d.fmt, active: bars.filter(b => b.total >= 60).length };
  }
  const nice = s => { const m = Math.floor(s / 60), h = Math.floor(m / 60); return h ? h + "h" + (m % 60 ? " " + m % 60 + "m" : "") : m + "m"; };
  function progressPicture(n) {
    const c = canvas(), g = c.getContext("2d"), acc = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#c6b7ee", M = 120, m = Math.floor(n.total / 60), h = Math.floor(m / 60);
    g.fillStyle = "#0e0c12"; g.fillRect(0, 0, W, H); let q = g.createRadialGradient(W * .84, 180, 60, W * .84, 180, 1500); q.addColorStop(0, acc); q.addColorStop(1, "transparent"); g.globalAlpha = .34; g.fillStyle = q; g.fillRect(0, 0, W, 1900); g.globalAlpha = 1;
    text(g, "I stayed focused for", M, 250, 92, { w: 700 }); let x = M; const big = 430, y = 720, put = (v, u) => { x += text(g, String(v), x, y, big, { f: DIG, w: 400, c: "#fff" }) + 14; x += text(g, u, x, y, 130, { w: 800, c: "#f0bf9f" }) + 62; }; if (h) put(h, "h"); if (m % 60 || !h) put(m % 60, "m"); text(g, "in the last " + n.days + " days", M, 862, 92, { w: 700 });
    // the bars, one for each day, in the colours of the subjects
    const top = 1080, base = 1660, max = Math.max(...n.bars.map(b => b.total), 60), gap = n.days > 7 ? 14 : 44, bw = (W - 2 * M - gap * (n.days - 1)) / n.days, col = k => (n.names.find(s => s.k === k) || {}).color || "#8d8798", best = n.bars.reduce((a, b) => b.total > a.total ? b : a);
    n.bars.forEach((b, i) => { const X = M + i * (bw + gap), bh = b.total / max * (base - top), r = Math.min(bw / 2, 34, Math.max(6, bh)); g.save(); g.beginPath(); g.roundRect(X, base - Math.max(bh, 10), bw, Math.max(bh, 10), [r, r, 8, 8]); g.clip(); g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(X, top, bw, base - top + 10); let Y = base; b.parts.sort((p, s) => n.names.findIndex(z => z.k === p[0]) - n.names.findIndex(z => z.k === s[0])).forEach(p => { const ph = p[1] / max * (base - top); g.fillStyle = col(p[0]); g.fillRect(X, Y - ph, bw, ph + 1); Y -= ph; }); g.restore();
      const d = new Date(b.day + "T00:00:00"); if (n.days <= 7) text(g, d.toLocaleDateString("en-GB", { weekday: "short" }), X + bw / 2, base + 76, 50, { a: "center", c: "#aaa4b2" }); else if (i % 7 === 1 || i === n.days - 1) text(g, String(d.getDate()), X + bw / 2, base + 70, 44, { a: "center", c: "#aaa4b2" }); if (b === best) { const s = nice(b.total); g.font = "700 50px " + FONT; const w = g.measureText(s).width / 2; text(g, s, Math.max(M + w, Math.min(W - M - w, X + bw / 2)), base - bh - 26, 50, { a: "center", w: 700 }); } });
    // the subjects with the most time
    const L = n.names.slice(0, 4), cw = (W - 2 * M - 60) / 2; L.forEach((s, i) => { const X = M + (i & 1) * (cw + 60), Y = 1886 + (i >> 1) * 104; g.fillStyle = s.color; g.beginPath(); g.arc(X + 20, Y - 18, 20, 0, 7); g.fill(); const w = (g.font = "700 56px " + FONT, g.measureText(nice(s.sec)).width); text(g, s.name, X + 66, Y, 56, { max: cw - w - 100 }); text(g, nice(s.sec), X + cw, Y, 56, { a: "right", w: 700, c: "#c9c3cf" }); });
    const facts = [n.streak > 0 && n.streak + " day streak", "Studied on " + n.active + " of " + n.days + " days", n.all > n.total && nice(n.all) + " in total"].filter(Boolean).join("  ·  "); text(g, facts, M, 1886 + Math.ceil(L.length / 2) * 104 + 24, 56, { c: "#f0bf9f", w: 700, max: W - 2 * M });
    g.fillStyle = "rgba(255,255,255,.14)"; g.fillRect(M, 2262, W - 2 * M, 3); foot(g); return c;
  }

  /** Days left (hours on the last day), the same way the Countdown page counts them. */
  function cdLeft(c) { const ms = c.at - Date.now(), d = Math.floor(ms / 864e5), h = Math.max(1, Math.ceil(ms / 36e5)); return ms <= 0 ? null : d >= 1 ? { n: d, unit: d === 1 ? "day" : "days" } : { n: h, unit: h === 1 ? "hour" : "hours" }; }
  /** Breaks a name into at most two lines, smaller when it is long. */
  function lines(g, s, max) {
    for (let size = 150; ; size -= 6) { g.font = "800 " + size + "px " + FONT; const out = [""]; s.split(/\s+/).forEach(w => { const t = (out[out.length - 1] + " " + w).trim(); if (g.measureText(t).width <= max || !out[out.length - 1]) out[out.length - 1] = t; else out.push(w); }); if (size <= 60 || (out.length <= 2 && out.every(t => g.measureText(t).width <= max))) return { size, out: out.slice(0, 2) }; }
  }
  function countdownPicture(c) {
    const cv = canvas(), g = cv.getContext("2d"), acc = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#c6b7ee", M = 120, left = cdLeft(c);
    g.fillStyle = "#0e0c12"; g.fillRect(0, 0, W, H); const q = g.createRadialGradient(W * .84, 180, 60, W * .84, 180, 1500); q.addColorStop(0, acc); q.addColorStop(1, "transparent"); g.globalAlpha = .34; g.fillStyle = q; g.fillRect(0, 0, W, 1900); g.globalAlpha = 1;
    text(g, left ? "Counting down to" : "I reached the day of", M, 230, 76, { c: "#c9c3cf" }); const L = lines(g, c.name, W - 2 * M); let y = 230; L.out.forEach(t => { y += L.size * 1.14; text(g, t, M, y, L.size, { w: 800, max: W - 2 * M }); });
    // the number as large as the space allows, with the words and the date under it
    const big = left ? String(left.n) : "Done", face = left ? "400 100px " + DIG : "800 100px " + FONT; g.font = face; const m = g.measureText(big), size = Math.min(left ? 1250 : 720, (W - 2 * M) / m.width * 100), tall = m.actualBoundingBoxAscent / 100 * size, under = left ? 400 : 190; y += 60 + Math.max(0, (2262 - 60 - y - 60 - tall - under) / 2) + tall;
    text(g, big, M, y, size, left ? { f: DIG, w: 400, c: "#fff" } : { w: 800, c: "#f0bf9f" }); if (left) { y += 210; text(g, left.unit + " to go", M, y, 170, { w: 800, c: "#f0bf9f" }); } text(g, c.when, M, y + 130, 76, { c: "#c9c3cf", max: W - 2 * M });
    g.fillStyle = "rgba(255,255,255,.14)"; g.fillRect(M, 2262, W - 2 * M, 3); foot(g); return cv;
  }

  /* ---------- look at it, change the words, send it ---------- */
  const native = () => window.MorrowNative && typeof MorrowNative.shareImage === "function" ? MorrowNative : null;
  const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
  async function send(title, name, words, make) {
    const me = open(title, '<div class="ls-p" id="lsPic" role="status">Making your picture…</div><label>Message<textarea class="field" id="lsTx" maxlength="600" style="min-height:180px">' + esc(words + "\nhttps://" + SITE + "\n\n" + PHRASE.join(" ")) + '</textarea></label><div class="ls-r"><button type="button" class="btn ghost" id="lsSave" disabled>Save picture</button><button type="button" class="btn" id="lsGo" disabled>Send</button></div>');
    await new Promise(r => setTimeout(r, 60)); let blob;
    try { blob = await jpeg(await make()); } catch (e) { console.error("picture:", e); if (box === me) $("#lsPic").textContent = "The picture could not be made. Close this and try again."; return; }
    if (box !== me) return; url = URL.createObjectURL(blob); const im = new Image(); im.alt = title; im.src = url; $("#lsPic").replaceChildren(im); const go = $("#lsGo"), save = $("#lsSave"), file = new File([blob], name, { type: "image/jpeg" }); go.disabled = save.disabled = false;
    const keep = async () => { if (native()) { const r = MorrowNative.saveImage(await b64(blob), name); app().toast(r === "ok" ? "Saved in your gallery, in the Lumen album" : r === "permission" ? "Allow Lumen to save pictures, then tap Save picture again" : "The picture could not be saved"); return r === "ok"; } const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); app().toast("Picture saved"); return true; };
    save.onclick = keep;
    go.onclick = async () => {
      const msg = $("#lsTx").value.trim();
      if (native()) { go.disabled = true; const r = native().shareImage(await b64(blob), name, msg); go.disabled = false; if (r !== "ok") app().toast("Your phone could not open its share menu. You can save the picture instead."); return; }
      const data = { files: [file], text: msg }; if (navigator.canShare && navigator.canShare(data)) { try { await navigator.share(data); return; } catch (e) { if (e.name === "AbortError") return; } }
      let copied = true; try { await navigator.clipboard.writeText(msg); } catch (e) { copied = false; } await keep(); app().toast(copied ? "Picture saved and message copied. Paste both where you want to send them." : "Picture saved. This browser has no share menu, so send it from your files.", 6000);
    };
  }
  const tree = () => { const d = LumenTree.isOpen() ? LumenTree.days() : 0; return send("Send your streak tree", "lumen-streak-tree-" + d + "-days.jpg", d ? "This is my streak tree on Lumen. It has grown for " + plural(d, "day") + " of studying. Join me on Lumen and grow your own!" : "I'm starting my streak tree on Lumen. It grows every day I study. Join me on Lumen and grow your own!", treePicture); };
  async function progress() {
    const d = app().sendData(); let n = numbers(d.range); if (n.total < 60 && n.days < 30) n = numbers(30);
    if (n.total < 60) return app().toast("Save a focus session first, then you can send your progress.");
    await fonts(); return send("Send your progress", "lumen-progress-" + d.dstr() + ".jpg", "I stayed focused for " + nice(n.total) + " in the last " + n.days + " days with Lumen. Join me on Lumen and see how far you can go!", () => progressPicture(n));
  }

  async function countdown(c) {
    const l = cdLeft(c); await fonts();
    return send("Send your countdown", "lumen-countdown" + (l ? "-" + l.n + "-" + l.unit : "") + ".jpg", (l ? l.n + " " + l.unit + " to go: " + c.name + ". I'm getting ready with Lumen." : "The day is here: " + c.name + ". I got ready with Lumen.") + " Join me on Lumen and start your own countdown!", () => countdownPicture(c));
  }

  /* ---------- report lost time or a streak ---------- */
  const STATE = { open: "Waiting for an answer", approved: "Approved", changed: "Approved with a change", declined: "Declined" };
  const dayName = d => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  const what = r => r.kind === "streak" ? "Streak should be " + plural(r.streak || 0, "day") : nice(r.sec || 0) + " of " + (r.subject || "study") + " on " + dayName(r.day);
  async function report() {
    const A = app(), d = A.sendData(); if (!d.user || !d.db) { A.toast("Log in first, so we know whose time to fix."); return; }
    let kind = "time", mine = null; const opts = d.subjects.map(s => '<option value="' + esc(d.key(s.name)) + '">' + esc(s.name) + "</option>").join("");
    const me = open("Report lost time or a streak", '<div class="ls-k" role="group" aria-label="What is missing"><button type="button" data-k="time" aria-pressed="true">Study time</button><button type="button" data-k="streak" aria-pressed="false">Streak</button></div>' +
      '<div id="rpT" style="display:grid;gap:14px"><div class="ls-r"><label>Day<input class="field" type="date" id="rpD" value="' + d.dstr() + '" max="' + d.dstr() + '" min="' + d.ago(60) + '"></label><label>Subject<select class="field" id="rpS">' + opts + '</select></label></div><div class="ls-r"><label>Hours missing<input class="field" type="number" id="rpH" min="0" max="23" inputmode="numeric" value="0"></label><label>Minutes missing<input class="field" type="number" id="rpM" min="0" max="59" inputmode="numeric" value="0"></label></div></div>' +
      '<div id="rpK" hidden><label>What should your streak be, in days?<input class="field" type="number" id="rpN" min="1" max="3650" inputmode="numeric" value="' + Math.max(1, d.streak.cur + 1) + '"></label><p class="hint" style="margin-top:8px">Lumen shows ' + plural(d.streak.cur, "day") + ' now.</p></div>' +
      '<label>What happened?<textarea class="field" id="rpW" maxlength="300" placeholder="For example: I forgot to start the timer during my maths paper."></textarea></label><p class="hint" id="rpE" role="status">The Lumen admin reads your report and answers it. You are told in Lumen.</p><button type="button" class="btn" id="rpGo" style="min-height:50px">Send report</button><ul class="ls-old" id="rpOld"></ul>');
    const say = (t, bad) => { const e = $("#rpE", me); e.textContent = t; e.classList.toggle("bad", !!bad); };
    if (!opts) { kind = "streak"; $("[data-k=time]", me).disabled = true; }
    const pick = k => { kind = k; me.querySelectorAll("[data-k]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.k === k))); $("#rpT", me).hidden = k !== "time"; $("#rpT", me).style.display = k === "time" ? "grid" : "none"; $("#rpK", me).hidden = k === "time"; }; pick(kind); me.querySelectorAll("[data-k]").forEach(b => b.onclick = () => pick(b.dataset.k));
    const old = () => d.db.collection("reports").where("uid", "==", d.user.uid).get().then(s => { mine = s.docs.map(x => Object.assign({}, x.data(), { id: x.id })).sort((a, b) => b.ts - a.ts); const old = mine.filter(r => r.state !== "open" && (r.doneAt || 0) < Date.now() - 7 * 864e5); mine = mine.filter(r => !old.includes(r)); old.forEach(r => d.db.collection("reports").doc(r.id).delete().catch(() => {}));      // answered reports go after a week
      if (box === me) $("#rpOld").innerHTML = mine.slice(0, 4).map(r => "<li><b><span>" + esc(what(r)) + "</span><i>" + (STATE[r.state] || "") + "</i></b><small>" + esc(r.answer ? "Answer: " + r.answer : r.note) + "</small></li>").join(""); });
    const first = old().catch(() => {});
    $("#rpGo", me).onclick = async () => {
      const go = $("#rpGo", me), v = id => $(id, me).value, sec = (Math.floor(+v("#rpH")) || 0) * 3600 + (Math.floor(+v("#rpM")) || 0) * 60, n = Math.floor(+v("#rpN")) || 0, note = v("#rpW").trim(), k = v("#rpS");
      if (kind === "time" && !(v("#rpD") && v("#rpD") <= d.dstr())) return say("Choose the day the time is missing from.", true);
      if (kind === "time" && !(sec >= 60 && sec <= 86400)) return say("Enter how much time is missing.", true);
      if (kind === "streak" && (n < 1 || n > 3650)) return say("Enter the number of days your streak should be.", true);
      if (kind === "streak" && n === d.streak.cur) return say("Your streak is already " + plural(n, "day") + ".", true);
      if (note.length < 5) return say("Tell us what happened in a few words.", true);
      go.disabled = true; say("Sending your report…"); await first; const ts = Date.now(), no = Math.floor(ts / 864e5), id = i => d.user.uid + "_" + no + "_" + i, slot = [0, 1, 2].find(i => !(mine || []).some(r => r.id === id(i)));
      if (slot === undefined) { go.disabled = false; return say("You have sent three reports today. Send the next one tomorrow.", true); }
      const r = { uid: d.user.uid, name: String((d.me && d.me.name) || d.user.displayName || "Student").slice(0, 60), kind, ts, note, state: "open" }; if (kind === "time") Object.assign(r, { day: v("#rpD"), k, subject: String((d.subjects.find(s => d.key(s.name) === k) || {}).name || k).slice(0, 60), sec }); else r.streak = n;
      try { await d.db.collection("reports").doc(id(slot)).set(r); } catch (e) { go.disabled = false; return say(e && e.code === "permission-denied" ? "Reports can't be sent right now. Email support@lumenhq.online instead." : d.errMsg("Your report could not be sent", e), true); }
      A.toast("Report sent. You will be told the answer in Lumen."); close();
    };
  }

  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/></svg>';
  document.addEventListener("click", e => { const b = e.target.closest("[data-send]"); if (!b) return; if (b.dataset.send === "progress") progress(); if (b.dataset.send === "report") report(); });
  window.LumenSend = { tree, progress, countdown, report, close, isOpen: () => !!box, ICON };
})();
