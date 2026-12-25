/* The Lumen film: the moving card on the More page, and the player it opens.
   The card's loop is a small file that comes with the app. The film itself is streamed from the website. */
(function () {
  "use strict";
  // Some mobile networks cut Chrome's connection to lumenhq.online, so the same file on GitHub's own address is the second try
  // Phones get a lighter copy (720p, about a third of the data); tablets and computers the full one
  var HERE = window.MorrowNative ? "https://lumenhq.online/" : "", GITHUB = "https://raw.githubusercontent.com/GethminaHalangoda/Lumen/main/", FULL = "film/lumen-film.mp4", LIGHT = "film/lumen-film-light.mp4";
  var FILMS = Math.min(screen.width, screen.height) < 600 ? [HERE + LIGHT + "?v=5.2.8", GITHUB + LIGHT, HERE + FULL + "?v=5.2.2"] : [HERE + FULL + "?v=5.2.2", GITHUB + FULL], src = 0, card = document.getElementById("filmCard"), box = null, vid = null, back = null, page = "";
  window.LumenFilm = { open: open, close: close, isOpen: function () { return !!box; } };
  var app = window.MorrowNative && window.MorrowNative.film ? window.MorrowNative : null;     // in the app, the phone turns the film sideways and hides its bars

  /* ---------- the card: fetched when it is first seen, and only moving while it is on screen ---------- */
  var loop = null, seen = false, still = matchMedia("(prefers-reduced-motion: reduce)");
  function run() {
    if (!loop) return;
    if (seen && !document.hidden && !box && !still.matches) { var p = loop.play(); if (p) p.catch(function () {}); } else loop.pause();
  }
  function load() {
    if (loop || still.matches) return;
    loop = document.createElement("video"); loop.muted = true; loop.loop = true; loop.playsInline = true; loop.setAttribute("aria-hidden", "true"); loop.tabIndex = -1; loop.style.opacity = 0;
    loop.addEventListener("playing", function () { loop.style.opacity = 1; }, { once: true });
    card.insertBefore(loop, card.querySelector(".fc-t"));
    // read in full first: a video from inside the app cannot be rewound otherwise, so it would stop after one round
    fetch("film/card.mp4").then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { loop.src = URL.createObjectURL(new Blob([b], { type: "video/mp4" })); run(); }).catch(function () { loop.remove(); loop = null; });
  }
  if (card) {
    card.addEventListener("click", open);
    new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; if (seen) load(); run(); }, { threshold: .15 }).observe(card);
    document.addEventListener("visibilitychange", run);
    still.addEventListener("change", run);
  }

  /* ---------- the player ---------- */
  function open() {
    if (box) return;
    back = document.activeElement; page = document.documentElement.dataset.tab || "";
    box = document.createElement("div"); box.className = "film-box"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "The Lumen film");
    box.innerHTML = '<video autoplay playsinline preload="auto" poster="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAAAAAAALAAAAAABAAEAAAIBRAA7" disablepictureinpicture disableremoteplayback></video>' + CONTROLS + '<button type="button" class="film-x" aria-label="Close the film"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="film-m" hidden><p>The film could not load. Check your internet connection and try again.</p><button type="button" class="btn">Try again</button></div>';
    document.body.appendChild(box); vid = box.querySelector("video");
    controls(box, vid);
    var msg = box.querySelector(".film-m"), at = 0;
    vid.addEventListener("timeupdate", function () { if (vid && vid.currentTime) at = vid.currentTime; });
    vid.addEventListener("error", function () { if (!vid) return; if (++src < FILMS.length) return start(); msg.hidden = false; box.classList.remove("off"); });
    vid.addEventListener("ended", close);
    msg.querySelector("button").addEventListener("click", function () { msg.hidden = true; src = 0; start(); });
    function start() { vid.src = FILMS[src]; if (at) vid.currentTime = at; play(); }
    box.querySelector(".film-x").addEventListener("click", close);
    if (src >= FILMS.length) src = 0;                         // (an address that worked is used first next time)
    start(); run();
    if (app) app.film(true);
    else if (box.requestFullscreen) box.requestFullscreen().then(function () { var o = screen.orientation; if (o && o.lock) o.lock("landscape").catch(function () {}); }).catch(function () {});
    box.querySelector(".film-x").focus({ preventScroll: true });
  }
  /* ---------- controls: they fade away while the film plays, and a tap brings them back ---------- */
  function step(back) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (back ? "M7.2 5.1a8.7 8.7 0 1 1-3.6 5M7.6 1.9l-.6 3.5 3.5.6" : "M16.8 5.1a8.7 8.7 0 1 0 3.6 5M16.4 1.9l.6 3.5-3.5.6") + '"/><text x="12" y="15">10</text></svg>'; }
  var SPEAKER = '<path d="M4 9.5v5h3.5L12 18.4V5.6L7.5 9.5z"/>', CONTROLS = '<div class="film-c"><div class="film-mid"><button type="button" data-f="back" aria-label="Back 10 seconds">' + step(true) + '</button>' +
    '<button type="button" class="film-p" data-f="play" aria-label="Pause"><svg class="a" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.6v12.8a1 1 0 0 0 1.5.86l10.2-6.4a1 1 0 0 0 0-1.72L9.5 4.74A1 1 0 0 0 8 5.6z"/></svg><svg class="b" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h2.6a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM14.4 5H17a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-2.6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/></svg></button>' +
    '<button type="button" data-f="on" aria-label="Forward 10 seconds">' + step(false) + '</button></div>' +
    '<div class="film-b"><span class="film-t">0:00</span><div class="film-s" role="slider" tabindex="0" aria-label="Place in the film" aria-valuemin="0"><div><i class="f1"></i><i class="f2"></i></div><b></b></div><span class="film-d">3:20</span>' +
    '<button type="button" class="film-v" data-f="mute" aria-label="Sound off"><svg class="a" viewBox="0 0 24 24" aria-hidden="true">' + SPEAKER + '<path d="M16 9.2a4 4 0 0 1 0 5.6M18.6 6.8a7.4 7.4 0 0 1 0 10.4"/></svg><svg class="b" viewBox="0 0 24 24" aria-hidden="true">' + SPEAKER + '<path d="M16.5 9.5l5 5m0-5l-5 5"/></svg></button></div></div>';
  function controls(b, v) {
    var $ = function (s) { return b.querySelector(s); }, bar = $(".film-s"), idle = 0, drag = false, was = false, want = null, jump = 0, slow = 0;
    var len = function () { return isFinite(v.duration) && v.duration > 0 ? v.duration : 200; };
    var time = function (s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); };
    function paint() {
      var d = len(), t = want === null ? v.currentTime : want, p = Math.min(1, t / d), end = 0;
      for (var i = 0; i < v.buffered.length; i++) if (v.buffered.start(i) <= t + .5) end = Math.max(end, v.buffered.end(i));
      $(".f1").style.transform = "scaleX(" + Math.min(1, end / d) + ")"; $(".f2").style.transform = "scaleX(" + p + ")"; bar.querySelector("b").style.transform = "translateX(" + p * 100 + "%)";
      $(".film-t").textContent = time(t); $(".film-d").textContent = time(d);
      bar.setAttribute("aria-valuemax", Math.round(d)); bar.setAttribute("aria-valuenow", Math.round(t)); bar.setAttribute("aria-valuetext", time(t) + " of " + time(d));
    }
    function wake() { b.classList.remove("off"); clearTimeout(idle); idle = setTimeout(function () { if (b === box && !v.paused && !drag && !b.classList.contains("wait")) b.classList.add("off"); }, 3000); }
    // one jump at a time: the next place is asked for when the last one has arrived, so dragging stays smooth
    function seek(t) {
      t = Math.max(0, Math.min(len() - .3, t)); b.classList.add("jump"); clearTimeout(jump); jump = setTimeout(function () { b.classList.remove("jump"); }, 300);
      if (v.seeking) want = t; else { want = null; v.currentTime = t; }
      paint();
    }
    function hop(n) { seek((want === null ? v.currentTime : want) + n); wake(); }
    function toggle() { if (v.paused) play(); else v.pause(); wake(); }
    v.addEventListener("seeked", function () { if (want !== null) { var t = want; want = null; v.currentTime = t; } });
    ["timeupdate", "progress", "loadedmetadata"].forEach(function (n) { v.addEventListener(n, function () { if (!drag) paint(); }); });
    ["waiting", "loadstart", "seeking"].forEach(function (n) { v.addEventListener(n, function () { b.classList.add("wait"); clearTimeout(slow); slow = setTimeout(function () { if (b === box && b.classList.contains("wait")) wake(); }, 500); }); });   // a longer wait shows the ring
    ["playing", "canplay", "seeked", "error"].forEach(function (n) { v.addEventListener(n, function () { if (b.classList.contains("wait")) { b.classList.remove("wait"); if (!b.classList.contains("off")) wake(); } }); });
    ["play", "pause"].forEach(function (n) { v.addEventListener(n, function () { b.classList.toggle("on", !v.paused); $(".film-p").setAttribute("aria-label", v.paused ? "Play" : "Pause"); if (!drag) wake(); }); });
    v.addEventListener("volumechange", function () { b.classList.toggle("mute", v.muted); $(".film-v").setAttribute("aria-label", v.muted ? "Sound on" : "Sound off"); });
    b.addEventListener("click", function (e) {
      var k = e.target.closest("[data-f]"); if (k) { k = k.dataset.f; if (k === "play") toggle(); else if (k === "mute") { v.muted = !v.muted; wake(); } else hop(k === "back" ? -10 : 10); return; }
      if (e.target.closest(".film-x,.film-s,.film-m,.film-b")) return;
      if (e.pointerType === "mouse") return toggle();
      if (b.classList.contains("off")) wake(); else if (!v.paused && !b.classList.contains("wait")) { clearTimeout(idle); b.classList.add("off"); }
    });
    b.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") wake(); });
    var place = function (e) { var r = bar.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * len(); };
    bar.addEventListener("pointerdown", function (e) { bar.setPointerCapture(e.pointerId); was = !v.paused; drag = true; b.classList.add("drag"); v.pause(); wake(); seek(place(e)); });
    bar.addEventListener("pointermove", function (e) { if (drag) seek(place(e)); });
    var drop = function () { if (!drag) return; drag = false; b.classList.remove("drag"); if (was && v === vid) play(); wake(); };
    bar.addEventListener("pointerup", drop); bar.addEventListener("pointercancel", drop);
    b.addEventListener("keydown", function (e) {
      var k = e.key, all = b.querySelectorAll("button,[tabindex]"), on = Array.prototype.filter.call(all, function (x) { return x.offsetParent; });
      wake();
      if (k === "ArrowRight") hop(10); else if (k === "ArrowLeft") hop(-10); else if (k === " " && !e.target.closest("button")) toggle(); else if (k === "m") v.muted = !v.muted;
      else if (k === "Tab") { var i = on.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1); on[(i + on.length) % on.length].focus(); }
      else { if (k !== "Escape") e.stopPropagation(); return; }                // Lumen's own shortcuts stay out of the film
      e.preventDefault(); e.stopPropagation();
    });
    b.classList.add("wait"); wake();
  }
  function play() { if (!vid) return; var p = vid.play(); if (p) p.catch(function () {}); }
  function close() {
    if (!box) return false;
    var b = box; box = null; vid.pause(); vid.removeAttribute("src"); vid.load(); vid = null;   // stops the download too
    if (app) { b.textContent = ""; app.film(false); turnedBack(b); return true; }
    b.remove();
    if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
    if (back && back.focus) back.focus({ preventScroll: true });
    run(); return true;
  }
  /* Sideways, Lumen has no More page and shows the timer instead: stay black until the phone has turned back, then return to the page it was on */
  function turnedBack(b) {
    var from = page, n = 0;
    (function wait() {
      if (innerWidth > innerHeight && n++ < 12) return setTimeout(wait, 100);
      setTimeout(function () {
        var H = window.Lumen;
        if (!box && H && H.showTab && from && document.documentElement.dataset.tab !== from) H.showTab(from);
        b.remove(); if (card && from === "more") card.scrollIntoView({ block: "center" }); run();
      }, 150);
    })();
  }
  document.addEventListener("fullscreenchange", function () { if (box && !app && !document.fullscreenElement) close(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && box) close(); });
  document.addEventListener("visibilitychange", function () { if (document.hidden && vid) vid.pause(); });
})();
