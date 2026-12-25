/* The Lumen film: the moving card on the More page, and the player it opens.
   The card's loop is a small file that comes with the app. The film itself is streamed from the website. */
(function () {
  "use strict";
  // Some mobile networks cut Chrome's connection to lumenhq.online, so the same file on GitHub's own address is the second try
  var FILMS = [(window.MorrowNative ? "https://lumenhq.online/" : "") + "film/lumen-film.mp4?v=5.2.2", "https://raw.githubusercontent.com/GethminaHalangoda/Lumen/main/film/lumen-film.mp4"], src = 0, card = document.getElementById("filmCard"), box = null, vid = null, back = null, page = "";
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
    box.innerHTML = '<video controls autoplay playsinline preload="auto" controlslist="nodownload nofullscreen noremoteplayback" disablepictureinpicture></video><button type="button" class="film-x" aria-label="Close the film"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="film-m" hidden><p>The film could not load. Check your internet connection and try again.</p><button type="button" class="btn">Try again</button></div>';
    document.body.appendChild(box); vid = box.querySelector("video");
    var msg = box.querySelector(".film-m"), at = 0;
    vid.addEventListener("timeupdate", function () { if (vid && vid.currentTime) at = vid.currentTime; });
    vid.addEventListener("error", function () { if (!vid) return; if (++src < FILMS.length) return start(); msg.hidden = false; });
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
  function play() { var p = vid.play(); if (p) p.catch(function () {}); }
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
