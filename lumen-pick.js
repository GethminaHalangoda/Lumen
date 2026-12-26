/* Lumen's own menus. The phone and the browser draw plain white ones for <select>, dates, times and confirm();
   this file takes over all of them, also any that are added later. On phones they come up from the bottom,
   on bigger screens they open beside the field. The page keeps using the normal fields and their "change" events.
     LumenPick.ask("Delete this?")            -> Promise<boolean>
     LumenPick.color(el, { value, palette, change(hex), done(hex) })
     LumenPick.close()                        -> true when something was open (the Android back button) */
(function () {
  "use strict";
  var now = null, keyed = false;                                                       // what is open: { el, box, panel, done }
  var wide = matchMedia("(min-width: 700px) and (min-height: 480px)");
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var two = function (n) { return ("0" + n).slice(-2); };
  var ICON = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; };
  var svg = function (d) { return "url(\"data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#98939c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + "</svg>") + "\")"; };
  var ANY = ":is(#_#_#_,html) ";                                        // stronger than the field styles of every look

  var css = document.createElement("style");
  css.textContent =
    ANY + "select{-webkit-appearance:none!important;appearance:none!important;background-image:" + svg('<path d="M7 10l5 5 5-5"/>') + "!important;background-repeat:no-repeat!important;background-position:right 14px center!important;background-size:20px!important;padding-right:44px!important;text-overflow:ellipsis;cursor:pointer}" +
    ANY + ":is(input[type=date],input[type=time]){-webkit-appearance:none;appearance:none;background-repeat:no-repeat!important;background-position:right 14px center!important;background-size:19px!important;padding-right:42px!important;text-align:left;cursor:pointer}" +
    ANY + "input[type=date]{background-image:" + svg('<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10.2h16M8.5 3.5v4M15.5 3.5v4"/>') + "!important}" +
    ANY + "input[type=time]{background-image:" + svg('<circle cx="12" cy="12" r="8.2"/><path d="M12 7.6V12l3 2"/>') + "!important}" +
    "input::-webkit-calendar-picker-indicator{display:none!important}input::-webkit-date-and-time-value{text-align:left}" +
    ":root{--lp-bg:#fff}@media(prefers-color-scheme:dark){:root:not([data-theme=light]){--lp-bg:#1a1a1e}}:root[data-theme=dark]{--lp-bg:#1a1a1e}" +
    ".lp{position:fixed;inset:0;z-index:4000;color:var(--gi,var(--ink));font-size:1rem;line-height:1.35;text-align:left}.lp *{box-sizing:border-box}" +
    ".lp-dim{position:absolute;inset:0;background:#000a;opacity:0;transition:opacity .2s;touch-action:none}.lp.on .lp-dim{opacity:1}" +
    ".lp-p{position:absolute;display:flex;flex-direction:column;background:var(--lp-bg);border:1px solid var(--gl,var(--line));overflow:hidden;outline:none;opacity:0;will-change:transform,opacity}" +
    ".lp button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
    ".lp.lp :focus{outline:none}.lp.lp-key :focus-visible{outline:2px solid var(--gd,var(--accent));outline-offset:-2px}" +
    /* phone: from the bottom */
    ".lp-sheet .lp-p{left:0;right:0;bottom:0;margin:0 auto;max-width:560px;max-height:82vh;max-height:82dvh;border-radius:28px 28px 0 0;border-width:1px 0 0;padding:0 0 calc(14px + env(safe-area-inset-bottom,0px));opacity:1;transform:translateY(100%);transition:transform .28s cubic-bezier(.2,.8,.2,1)}.lp-sheet.on .lp-p{transform:none}.lp-sheet.drag .lp-p{transition:none}" +
    ".lp-h{flex:none;position:relative;padding:28px 24px 12px;font-weight:700;font-size:1.18rem;letter-spacing:-.02em;touch-action:none}.lp-h::before{content:'';position:absolute;left:50%;top:10px;width:40px;height:4px;margin-left:-20px;border-radius:9px;background:var(--gl,var(--line))}" +
    /* computer: beside the field */
    ".lp-pop{pointer-events:none}.lp-pop .lp-dim,.lp-pop .lp-h{display:none}.lp-pop .lp-p{pointer-events:auto;border-radius:20px;box-shadow:0 24px 60px -16px #0009;transform:translateY(-6px) scale(.985);transform-origin:50% 0;transition:transform .16s cubic-bezier(.2,.8,.2,1),opacity .12s;font-size:.95rem}.lp-pop.on .lp-p{transform:none;opacity:1}" +
    /* list */
    ".lp-l{overflow-y:auto;overscroll-behavior:contain;padding:0 12px 4px;scrollbar-width:thin}.lp-pop .lp-l{padding:8px}" +
    ".lp .lp-o{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;padding:10px 14px;border-radius:17px;text-align:left}.lp-pop .lp-o{min-height:42px;padding:8px 12px;border-radius:13px}" +
    ".lp-o span{flex:1;min-width:0;overflow-wrap:anywhere}.lp-o i{flex:none;width:11px;height:11px;border-radius:50%;background:var(--c)}.lp-o svg{flex:none;width:22px;height:22px;fill:none;stroke:var(--gd,var(--accent));stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;opacity:0}" +
    ".lp .lp-o[aria-selected=true]{background:var(--gs,#8882);font-weight:700}.lp-o[aria-selected=true] svg{opacity:1}.lp .lp-o:active{background:var(--gl,#8883)}@media(hover:hover){.lp .lp-o:hover,.lp-key .lp-o:focus{background:var(--gs,#8882)}}.lp-o:disabled{opacity:.4}" +
    ".lp-g{padding:14px 14px 6px;font-size:.82rem;font-weight:600;color:var(--gm,var(--muted))}" +
    /* calendar */
    ".lp-c{padding:0 18px;overflow-y:auto}.lp-pop .lp-c{padding:14px 14px 0;width:316px}.lp-ct{display:flex;align-items:center;gap:6px;margin-bottom:6px}.lp .lp-ct .t{flex:1;text-align:left;font-weight:700;padding:10px 12px;border-radius:14px;display:flex;align-items:center;gap:4px}.lp-ct svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.lp .lp-ct .a{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:var(--gs,#8882)}" +
    ".lp-gr{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center;min-height:304px;align-content:start}.lp-pop .lp-gr{min-height:266px}.lp-gr small{padding:6px 0;font-size:.76rem;font-weight:600;color:var(--gm,var(--muted))}.lp .lp-gr button{height:44px;border-radius:50%;font-variant-numeric:tabular-nums;width:44px;justify-self:center}.lp.lp-pop .lp-gr button{height:38px;width:38px}" +
    ".lp-gr.m{grid-template-columns:repeat(3,1fr);gap:8px;padding-top:6px}.lp.lp .lp-gr.m button{width:100%;height:58px;border-radius:17px;background:var(--gs,#8882)}.lp-gr .lp-now{box-shadow:inset 0 0 0 1.5px var(--gd,var(--accent))}.lp.lp.lp .lp-gr .lp-sel{background:var(--go,var(--accent));color:var(--got,var(--on-accent));font-weight:700}.lp-gr button:disabled{opacity:.28}@media(hover:hover){.lp .lp-gr button:not(.lp-sel):not(:disabled):hover{background:var(--gs,#8882)}}" +
    /* time wheels */
    ".lp-w{position:relative;display:flex;justify-content:center;gap:10px;padding:0 24px;height:220px;-webkit-mask:linear-gradient(#0000,#000 34%,#000 66%,#0000);mask:linear-gradient(#0000,#000 34%,#000 66%,#0000)}.lp-pop .lp-w{width:270px;margin-top:10px}.lp-w::before{content:'';position:absolute;left:24px;right:24px;top:88px;height:44px;border-radius:15px;background:var(--gs,#8882)}" +
    ".lp-w>div{position:relative;flex:0 1 84px;height:220px;overflow-y:scroll;scroll-snap-type:y mandatory;overscroll-behavior:contain;scrollbar-width:none;padding:88px 0;border-radius:15px}.lp-w>div::-webkit-scrollbar{display:none}.lp-w p{margin:0;height:44px;line-height:44px;text-align:center;scroll-snap-align:center;font-size:1.35rem;font-weight:700;font-variant-numeric:tabular-nums;color:var(--gm,var(--muted));cursor:pointer}.lp-w p.s{color:var(--gi,var(--ink))}" +
    /* colours */
    ".lp-k{padding:10px 24px 0;overflow-y:auto}.lp-pop .lp-k{padding:18px 18px 0;width:300px}.lp-ks{display:grid;grid-template-columns:repeat(4,1fr);gap:14px 10px;justify-items:center}.lp .lp-ks button{width:52px;height:52px;border-radius:50%;background:var(--c);transition:transform .15s}.lp.lp-pop .lp-ks button{width:44px;height:44px}.lp-ks button:active{transform:scale(.92)}.lp-ks [aria-pressed=true]{box-shadow:0 0 0 3px var(--lp-bg),0 0 0 5.5px var(--c)}" +
    ".lp-kt{display:flex;align-items:center;justify-content:space-between;margin:22px 0 4px;font-size:.86rem;font-weight:600;color:var(--gm,var(--muted))}.lp-kt i{width:26px;height:26px;border-radius:50%;background:var(--c)}" +
    ".lp input[type=range]{-webkit-appearance:none;appearance:none;display:block;width:100%;height:40px;margin:0;padding:0;border:0;background:none;box-shadow:none;cursor:pointer;touch-action:none}.lp input[type=range]::-webkit-slider-runnable-track{height:14px;border-radius:9px;background:var(--t)}.lp input[type=range]::-moz-range-track{height:14px;border-radius:9px;background:var(--t)}.lp input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:26px;height:26px;margin-top:-6px;border-radius:50%;border:4px solid #fff;background:var(--c);box-shadow:0 1px 6px #0007}.lp input[type=range]::-moz-range-thumb{width:18px;height:18px;border-radius:50%;border:4px solid #fff;background:var(--c);box-shadow:0 1px 6px #0007}" +
    /* buttons, questions */
    ".lp-f{flex:none;display:flex;gap:10px;padding:14px 20px 4px}.lp-pop .lp-f{padding:10px 14px 14px}.lp .lp-b{flex:1;min-height:52px;padding:0 18px;border-radius:99px;font-weight:700;white-space:nowrap;background:var(--gs,#8882)}.lp-ask .lp-b{flex:1 1 auto}.lp.lp-pop .lp-b{min-height:42px}.lp .lp-b.go{background:var(--go,var(--accent));color:var(--got,var(--on-accent))}.lp .lp-b.no{background:#d93d42;color:#fff}.lp-b:active{transform:scale(.97)}.lp-b:disabled{opacity:.4}" +
    ".lp-ask{display:grid;place-items:center;padding:24px}.lp-ask .lp-p{position:relative;width:100%;max-width:380px;border-radius:28px;padding:26px 22px 20px;transform:scale(.95);transition:transform .2s cubic-bezier(.2,.8,.2,1),opacity .15s}.lp-ask.on .lp-p{transform:none;opacity:1}.lp-ask h3{margin:0;font-size:1.22rem;line-height:1.35;letter-spacing:-.02em;text-wrap:balance}.lp-ask p{margin:8px 0 0;color:var(--gm,var(--muted))}.lp-ask input{width:100%;margin-top:16px;padding:14px 16px;border-radius:16px;border:1px solid var(--gl,var(--line));background:var(--gs,#8882);color:inherit;font:inherit}.lp-ask .lp-f{padding:22px 0 0}" +
    "@media(prefers-reduced-motion:reduce){.lp *{transition-duration:.01s!important}}";
  document.head.appendChild(css);

  /* ---------- opening and closing ---------- */
  function show(kind, el, title, html, role) {
    close();
    var box = document.createElement("div"), back = document.activeElement;
    box.className = "lp " + (kind || (wide.matches ? "lp-pop" : "lp-sheet"));
    box.innerHTML = '<div class="lp-dim"></div><div class="lp-p" tabindex="-1" role="' + (role || "dialog") + '" aria-modal="true" aria-label="' + esc(title) + '">' + (kind ? "" : '<div class="lp-h">' + esc(title) + "</div>") + html + "</div>";
    (document.fullscreenElement || document.body).appendChild(box);
    var me = now = { el: el, box: box, panel: box.querySelector(".lp-p"), back: back, done: null, sync: null };
    box.querySelector(".lp-dim").addEventListener("click", function () { close(); });
    box.addEventListener("keydown", keys);
    if (box.classList.contains("lp-sheet")) drag(box, me.panel);
    if (box.classList.contains("lp-pop")) place(me);
    if (keyed) box.classList.add("lp-key");
    box.offsetWidth; box.classList.add("on");
    return me;
  }
  function close(answer) {
    if (!now) return false;
    var me = now, had = me.box.contains(document.activeElement) || document.activeElement === document.body; now = null;
    me.box.classList.remove("on"); me.box.style.pointerEvents = "none"; me.panel.style.pointerEvents = "none";
    setTimeout(function () { me.box.remove(); }, 280);
    var to = me.el || me.back; if (had && to && to.isConnected && to.focus) to.focus({ preventScroll: true });
    if (me.done) me.done(answer === undefined ? false : answer);
    return true;
  }
  function place(me) {
    var r = me.el.getBoundingClientRect(), p = me.panel, list = p.querySelector(".lp-l"), gap = 8;
    if (list) { p.style.width = Math.max(r.width, 220) + "px"; p.style.maxWidth = "420px"; }
    p.style.maxHeight = list ? "380px" : "none";
    var below = innerHeight - r.bottom - gap * 2, above = r.top - gap * 2, up = below < p.offsetHeight && above > below;
    if (list) p.style.maxHeight = Math.max(160, Math.min(380, up ? above : below)) + "px";
    var h = p.offsetHeight, y = up ? r.top - gap - h : r.bottom + gap;
    p.style.left = Math.max(12, Math.min(r.left, innerWidth - p.offsetWidth - 12)) + "px"; p.style.top = Math.max(12, Math.min(y, innerHeight - h - 12)) + "px";
    p.style.transformOrigin = up ? "50% 100%" : "";
  }
  function drag(box, panel) {                                           // pull the sheet down by its title to close it
    var h = box.querySelector(".lp-h"), y0 = null, dy = 0, t0 = 0;
    h.addEventListener("pointerdown", function (e) { y0 = e.clientY; dy = 0; t0 = e.timeStamp; h.setPointerCapture(e.pointerId); box.classList.add("drag"); });
    h.addEventListener("pointermove", function (e) { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); panel.style.transform = "translateY(" + dy + "px)"; });
    var end = function (e) { if (y0 === null) return; y0 = null; box.classList.remove("drag"); panel.style.transform = ""; if (dy > 90 || dy > 24 && dy / (e.timeStamp - t0) > .5) close(); };
    h.addEventListener("pointerup", end); h.addEventListener("pointercancel", end);
  }
  function keys(e) {
    this.classList.add("lp-key");                                       // outlines are for people using a keyboard
    e.stopPropagation();                                                // Lumen's own shortcuts stay out of the menus
    if (now && e.key === "Tab") {
      var all = [].slice.call(now.panel.querySelectorAll("button:not(:disabled),input,[tabindex='0']")), i = all.indexOf(document.activeElement);
      e.preventDefault(); if (all.length) all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
    }
  }
  function told(el) { el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); }
  function set(el, value) { if (el.value !== value) { el.value = value; told(el); } }
  function title(el, plain) {
    var l = el.getAttribute("aria-label"), p = el.closest("label") || (el.labels && el.labels[0]);
    if (l) return l;
    if (p) for (var i = 0; i < p.childNodes.length; i++) { var n = p.childNodes[i], t = n !== el && !n.contains(el) && n.textContent.trim(); if (t) return t.replace(/\s*\(optional\)$/i, ""); }
    return plain;
  }
  var popped = function (me) { return me.box.classList.contains("lp-pop"); };

  /* ---------- a list instead of <select> ---------- */
  function pickList(el) {
    var colours = {}, L = window.Lumen;
    try { (L && L.getSubjects ? L.getSubjects() : []).forEach(function (s) { colours[s.name] = s.color; }); } catch (e) { /* no colours then */ }
    var one = function (o) {
      if (o.hidden) return "";
      var c = colours[o.textContent];
      return '<button type="button" class="lp-o" role="option" data-i="' + o.index + '" aria-selected="' + o.selected + '"' + (o.disabled ? " disabled" : "") + ">" + (c ? '<i style="--c:' + esc(c) + '"></i>' : "") + "<span>" + esc(o.textContent) + "</span>" + ICON("M5 12.5l4.5 4.5L19 7.5") + "</button>";
    };
    var html = [].map.call(el.children, function (c) {
      if (c.tagName !== "OPTGROUP") return one(c);
      return c.children.length ? '<div class="lp-g">' + esc(c.label) + "</div>" + [].map.call(c.children, one).join("") : "";
    }).join("");
    var me = show("", el, title(el, "Choose one"), '<div class="lp-l" role="listbox">' + html + "</div>"), list = me.panel.querySelector(".lp-l"), typed = "", typedAt = 0;
    var cur = list.querySelector("[aria-selected=true]") || list.querySelector(".lp-o");
    if (cur) { list.scrollTop = cur.offsetTop - list.offsetTop - (list.clientHeight - cur.offsetHeight) / 2; cur.focus({ preventScroll: true }); }
    list.addEventListener("click", function (e) {
      var b = e.target.closest(".lp-o"); if (!b) return;
      var o = el.options[+b.dataset.i], change = o && !o.selected; if (change) el.selectedIndex = o.index;
      close(); if (change) told(el);
    });
    list.addEventListener("keydown", function (e) {
      var all = [].slice.call(list.querySelectorAll(".lp-o:not(:disabled)")), i = all.indexOf(document.activeElement), to = -1;
      if (e.key === "ArrowDown") to = Math.min(all.length - 1, i + 1); else if (e.key === "ArrowUp") to = Math.max(0, i - 1); else if (e.key === "Home") to = 0; else if (e.key === "End") to = all.length - 1;
      else if (e.key.length === 1 && e.key !== " ") {
        typed = (e.timeStamp - typedAt < 700 ? typed : "") + e.key.toLowerCase(); typedAt = e.timeStamp;
        to = all.findIndex(function (b) { return b.textContent.trim().toLowerCase().indexOf(typed) === 0; });
      } else return;
      e.preventDefault(); if (to >= 0) all[to].focus();
    });
  }

  /* ---------- a calendar instead of the date picker ---------- */
  var iso = function (d) { return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()); };
  var MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function pickDate(el) {
    var today = iso(new Date()), min = el.min || "0000", max = el.max || "9999", start = el.value || (today > max ? max : today < min ? min : today), y = +start.slice(0, 4), m = +start.slice(5, 7) - 1, months = false;
    var me = show("", el, title(el, "Choose a date"), '<div class="lp-c"></div><div class="lp-f">' + (el.required || !el.value ? "" : '<button type="button" class="lp-b" data-k="clear">Clear</button>') + '<button type="button" class="lp-b" data-k="today"' + (today < min || today > max ? " disabled" : "") + ">Today</button></div>"), body = me.panel.querySelector(".lp-c");
    function draw(focus) {
      var h = '<div class="lp-ct"><button type="button" class="t" data-k="months" aria-expanded="' + months + '">' + (months ? "" : MON[m] + " ") + y + ICON(months ? "M7 14l5-5 5 5" : "M7 10l5 5 5-5") + '</button><button type="button" class="a" data-k="-1" aria-label="' + (months ? "Earlier year" : "Earlier month") + '">' + ICON("M14.5 6l-6 6 6 6") + '</button><button type="button" class="a" data-k="1" aria-label="' + (months ? "Later year" : "Later month") + '">' + ICON("M9.5 6l6 6-6 6") + "</button></div>", i, d;
      if (months) {
        h += '<div class="lp-gr m">';
        for (i = 0; i < 12; i++) { d = y + "-" + two(i + 1); h += '<button type="button" data-m="' + i + '" class="' + (d === el.value.slice(0, 7) ? "lp-sel" : d === today.slice(0, 7) ? "lp-now" : "") + '"' + (d < min.slice(0, 7) || d > max.slice(0, 7) ? " disabled" : "") + ">" + MON[i].slice(0, 3) + "</button>"; }
      } else {
        var lead = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
        h += '<div class="lp-gr">' + ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(function (x) { return "<small>" + x + "</small>"; }).join("");
        for (i = 0; i < lead; i++) h += "<span></span>";
        for (i = 1; i <= n; i++) { d = y + "-" + two(m + 1) + "-" + two(i); h += '<button type="button" data-d="' + d + '" aria-label="' + i + " " + MON[m] + " " + y + '" class="' + (d === el.value ? "lp-sel" : d === today ? "lp-now" : "") + '"' + (d < min || d > max ? " disabled" : "") + ">" + i + "</button>"; }
      }
      body.innerHTML = h + "</div>";
      if (focus) { var f = body.querySelector(focus); if (f) f.focus(); }
    }
    draw(); me.sync = function () { if (el.value) { y = +el.value.slice(0, 4); m = +el.value.slice(5, 7) - 1; } if (y > 999) draw(); };
    if (popped(me)) place(me);
    if (!popped(me) || document.activeElement !== el) (body.querySelector(".lp-sel,.lp-now") || me.panel).focus({ preventScroll: true });
    me.panel.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return; var k = b.dataset.k;
      if (b.dataset.d || k === "today" || k === "clear") { close(); return set(el, b.dataset.d || (k === "today" ? today : "")); }
      if (b.dataset.m) { m = +b.dataset.m; months = false; return draw('[data-k="months"]'); }
      if (k === "months") { months = !months; return draw('[data-k="months"]'); }
      if (months) y += +k; else { m += +k; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } }
      draw('[data-k="' + k + '"]');
    });
    body.addEventListener("keydown", function (e) {
      var by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], a = document.activeElement.dataset.d; if (!by || !a) return;
      e.preventDefault(); var d = new Date(a + "T12:00:00"); d.setDate(d.getDate() + by); y = d.getFullYear(); m = d.getMonth(); draw('[data-d="' + iso(d) + '"]');
    });
  }

  /* ---------- wheels instead of the clock ---------- */
  function pickTime(el) {
    var h12 = true; try { h12 = new Intl.DateTimeFormat([], { hour: "numeric" }).resolvedOptions().hour12 !== false; } catch (e) { /* 12 hours */ }
    var step = Math.max(1, Math.round((+el.step || 60) / 60)); if (step > 30) step = 1;
    var v = el.value, d = new Date(), h = v ? +v.slice(0, 2) : (d.getHours() + 1) % 24, mi = v ? +v.slice(3, 5) : 0, mins = [], i;
    for (i = 0; i < 60; i += step) mins.push(i);
    if (mins.indexOf(mi) < 0) { mins.push(mi); mins.sort(function (a, b) { return a - b; }); }
    var hours = []; for (i = 0; i < (h12 ? 12 : 24); i++) hours.push(i);
    var wheel = function (name, items) { return '<div tabindex="0" role="listbox" aria-label="' + name + '">' + items.map(function (t) { return "<p>" + t + "</p>"; }).join("") + "</div>"; };
    var me = show("", el, title(el, "Choose a time"), '<div class="lp-w">' + wheel("Hour", hours.map(function (x) { return h12 ? x || 12 : two(x); })) + wheel("Minutes", mins.map(two)) + (h12 ? wheel("AM or PM", ["AM", "PM"]) : "") + '</div><div class="lp-f"><button type="button" class="lp-b" data-k="no">Cancel</button><button type="button" class="lp-b go" data-k="ok">Done</button></div>');
    var W = [].slice.call(me.panel.querySelectorAll(".lp-w>div")), at = function (w) { return Math.max(0, Math.min(w.children.length - 1, Math.round(w.scrollTop / 44))); };
    function mark(w) { var n = at(w), s = w.querySelector(".s"); if (s !== w.children[n]) { if (s) s.classList.remove("s"); w.children[n].classList.add("s"); } }
    function put(hh, mm) { [h12 ? hh % 12 : hh, mins.indexOf(mm), hh > 11 ? 1 : 0].forEach(function (n, k) { if (W[k] && n >= 0) { W[k].scrollTop = n * 44; mark(W[k]); } }); }
    put(h, mi); me.sync = function () { if (el.value) put(+el.value.slice(0, 2), +el.value.slice(3, 5)); };
    W.forEach(function (w) {
      var f = 0;
      w.addEventListener("scroll", function () { if (!f) f = requestAnimationFrame(function () { f = 0; mark(w); }); }, { passive: true });
      w.addEventListener("click", function (e) { if (e.target.tagName === "P") w.scrollTo({ top: [].indexOf.call(w.children, e.target) * 44, behavior: "smooth" }); });
      w.addEventListener("keydown", function (e) { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); w.scrollTop = (at(w) + (e.key === "ArrowDown" ? 1 : -1)) * 44; } else if (e.key === "Enter") { e.preventDefault(); ok(); } });
    });
    function ok() { var a = at(W[0]) + (h12 && at(W[2]) ? 12 : 0), b = mins[at(W[1])]; close(); set(el, two(a) + ":" + two(b)); }
    me.panel.addEventListener("click", function (e) { var k = e.target.closest("[data-k]"); if (k) k.dataset.k === "ok" ? ok() : close(); });
    if (!popped(me) || document.activeElement !== el) me.panel.focus({ preventScroll: true });
  }

  /* ---------- colours ---------- */
  function toHsl(hex) {
    var r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, l = (hi + lo) / 2;
    var h = !d ? 0 : hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [Math.round(h * 60), d ? Math.round(d / (1 - Math.abs(2 * l - 1)) * 100) : 0, Math.round(l * 100)];
  }
  function toHex(h, s, l) {
    s /= 100; l /= 100; var a = s * Math.min(l, 1 - l);
    return "#" + [0, 8, 4].map(function (n) { var k = (n + h / 30) % 12; return ("0" + Math.round((l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255).toString(16)).slice(-2); }).join("");
  }
  function color(el, o) {
    var was = o.value.toLowerCase(), v = was, c = toHsl(v), saved = false;
    var slide = function (n, name, min, max) { return '<input type="range" data-n="' + n + '" min="' + min + '" max="' + max + '" aria-label="' + name + '">'; };
    var me = show("", el, o.title || "Choose a colour", '<div class="lp-k"><div class="lp-ks" role="group" aria-label="Lumen colours">' + o.palette.map(function (p) { return '<button type="button" data-h="' + p[1] + '" style="--c:' + p[1] + '" aria-label="' + esc(p[0]) + '"></button>'; }).join("") + '</div><div class="lp-kt"><span>Or make your own</span><i></i></div>' + slide(0, "Colour", 0, 359) + slide(1, "Strength", 15, 95) + slide(2, "Lightness", 35, 85) + '</div><div class="lp-f"><button type="button" class="lp-b" data-k="no">Cancel</button><button type="button" class="lp-b go" data-k="ok">Done</button></div>');
    var R = me.panel.querySelectorAll("input"), k = me.panel.querySelector(".lp-k"), hues = [0, 60, 120, 180, 240, 300, 360];
    function draw(moved) {
      k.style.setProperty("--c", v);
      R[0].style.setProperty("--t", "linear-gradient(90deg," + hues.map(function (h) { return "hsl(" + h + " " + Math.max(c[1], 45) + "% " + Math.max(50, Math.min(75, c[2])) + "%)"; }).join() + ")");
      R[1].style.setProperty("--t", "linear-gradient(90deg," + toHex(c[0], 15, c[2]) + "," + toHex(c[0], 95, c[2]) + ")");
      R[2].style.setProperty("--t", "linear-gradient(90deg," + toHex(c[0], c[1], 35) + "," + toHex(c[0], c[1], 60) + "," + toHex(c[0], c[1], 85) + ")");
      if (!moved) [0, 1, 2].forEach(function (i) { R[i].value = c[i]; });
      [].forEach.call(me.panel.querySelectorAll("[data-h]"), function (b) { b.setAttribute("aria-pressed", String(b.dataset.h === v)); });
    }
    draw();
    me.panel.addEventListener("input", function () { c = [+R[0].value, +R[1].value, +R[2].value]; v = toHex(c[0], c[1], c[2]); draw(true); o.change(v); });
    me.panel.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.dataset.h) { v = b.dataset.h; c = toHsl(v); draw(); return o.change(v); }
      saved = b.dataset.k === "ok"; close();
    });
    me.done = function () { if (saved && v !== was) o.done(v); else o.change(was); };      // closed any other way: the old colour stays
    if (popped(me)) place(me);
    (me.panel.querySelector("[aria-pressed=true]") || me.panel).focus({ preventScroll: true });
  }

  /* ---------- a question instead of confirm() ---------- */
  function ask(text, o) {
    o = o || {};
    var si = /[\u0d80-\u0dff]/.test(text), yes = o.yes || (si ? "මකන්න" : "Delete"), no = o.no || (si ? "අවලංගු කරන්න" : "Cancel");
    return new Promise(function (done) {
      var me = show("lp-ask", null, text, "<h3>" + esc(text) + "</h3>" + (o.note ? "<p>" + esc(o.note) + "</p>" : "") + (o.type ? '<input type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="' + esc(o.note || text) + '">' : "") + '<div class="lp-f"><button type="button" class="lp-b">' + esc(no) + '</button><button type="button" class="lp-b no"' + (o.type ? " disabled" : "") + ">" + esc(yes) + "</button></div>", "alertdialog");
      var b = me.panel.querySelectorAll(".lp-b"), t = me.panel.querySelector("input");
      me.done = done;
      b[0].addEventListener("click", function () { close(); }); b[1].addEventListener("click", function () { close(true); });
      if (t) { t.addEventListener("input", function () { b[1].disabled = t.value.trim().toUpperCase() !== o.type; }); t.addEventListener("keydown", function (e) { if (e.key === "Enter" && !b[1].disabled) close(true); }); }
      (t || b[0]).focus({ preventScroll: true });
    });
  }

  /* ---------- taking over from the phone and the browser ---------- */
  var kind = function (t) { return !t || !t.matches || t.disabled || t.readOnly ? "" : t.matches("select:not([multiple])") ? "list" : t.matches("input[type=date]") ? "date" : t.matches("input[type=time]") ? "time" : ""; };
  var open = function (el, k) { k === "list" ? pickList(el) : k === "date" ? pickDate(el) : pickTime(el); };
  document.addEventListener("mousedown", function (e) { if (kind(e.target) === "list") e.preventDefault(); }, true);
  document.addEventListener("click", function (e) {
    var k = kind(e.target); if (!k) return;
    e.preventDefault();
    if (now && now.el === e.target) { if (k === "list") close(); return; }
    open(e.target, k);
  }, true);
  document.addEventListener("keydown", function (e) {
    if (now && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); return void close(); }
    var k = kind(e.target); if (!k || e.ctrlKey || e.metaKey) return;
    if (e.key === "Tab") { if (now && now.el === e.target) close(); return; }
    if (k === "list" ? e.key === " " || e.key === "Enter" || e.key === "ArrowDown" || e.key === "ArrowUp" : e.key === " " || e.key === "F4" || e.altKey && e.key === "ArrowDown") {
      e.preventDefault(); e.stopPropagation(); if (k !== "list") e.target.blur(); keyed = true; open(e.target, k); keyed = false;
    }
  }, true);
  document.addEventListener("input", function (e) { if (now && now.sync && now.el === e.target) now.sync(); }, true);     // typed into the field on a computer
  document.addEventListener("pointerdown", function (e) { if (now && popped(now) && !now.panel.contains(e.target) && e.target !== now.el) close(); }, true);
  addEventListener("scroll", function (e) { if (now && popped(now) && !(e.target.nodeType === 1 && now.panel.contains(e.target))) close(); }, true);
  addEventListener("resize", function () { if (now && popped(now)) close(); });

  window.LumenPick = { ask: ask, color: color, close: function () { return close(); }, isOpen: function () { return !!now; } };
})();
