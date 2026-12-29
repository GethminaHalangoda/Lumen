/* Lumen: "What's new", shown once after every update, on the website and in the app.
   HOW TO ADD ONE: put the new version at the top of NEWS, with two to four short lines. The build stops if the version being built is not at the top.
     [icon, title, text]    icons: ring, lab, wall, tree, quiz, bell, spark, fix
   - It waits until the person is signed in, no timer runs and nothing else is open.
   - Somebody who skipped a few updates sees up to three of them in one popup. A brand-new account sees nothing. */
(function () {
  "use strict";
  const NEWS = [
    { v: "5.5.2", items: [
      ["tree", "A greenhouse worth a closer look", "Tomatoes on the vine, orchids, cacti, herbs and a full lemon tree. Real garden tools, and a campfire that burns like one."],
      ["lab", "More to see in the lab", "The teacher's desk has a globe, a laptop and a Lumen chair. The skeleton, fish tank, fume hood, sinks and flames are rebuilt in fine detail."],
      ["spark", "A new Lumen film", "Nearly four minutes, with the new Biology labs. Find it under More, in Film."]
    ] },
    { v: "5.5.1", items: [
      ["tree", "Look through the telescope", "Walk up to the lookout in the friends tree world. See the Moon, Jupiter, Saturn and your own tree up close."],
      ["lab", "A greenhouse and a richer lab", "Step inside the greenhouse beside the lab. The lab has a skeleton, a periodic table, molecule models and much more."],
      ["fix", "Steadier and clearer", "The view stays level when you run, the garden no longer flickers, and doors and windows look clean."]
    ] },
    { v: "5.5.0", items: [
      ["spark", "Lumen for Windows", "Install Lumen on your computer from lumenhq.online/install. It has its own window, works without internet and keeps your timer by the clock."],
      ["tree", "A smoother friends tree world", "Less work for your computer, and the lab building no longer stutters."],
      ["lab", "Smoother practicals", "On a computer the 3D labs turn smoothly and go sharp again the moment you stop."]
    ] },
    { v: "5.4.2", items: [
      ["tree", "Look around with the mouse", "On a computer, click once in the friends tree world and just move the mouse. Press E or right-click to open what is in front of you."],
      ["lab", "Every practical in the lab building", "The 15 new Biology practicals are now on the benches too."]
    ] },
    { v: "5.4.1", items: [
      ["fix", "Tidier practical cards", "Long titles no longer stretch the page, and every start button sits in the same place."],
      ["ring", "Adding vectors", "The arrows now always stay on the grid, and each label sits beside its own arrow."]
    ] },
    { v: "5.4.0", items: [
      ["lab", "All 38 Biology practicals", "Fifteen new 3D labs, from Euglena and the skull to culture plates and staining. Biology is now complete."],
      ["ring", "50 simulations", "Fourteen new ones, and more to control: drag things, measure, slow down time and compare."],
      ["spark", "Take a simulation with you", "On the website, download any single simulation and open it without internet."]
    ] },
    { v: "5.3.3", items: [
      ["tree", "Grow a tree with friends", "Plant a seed in the Friends tab and invite up to seven friends. It grows from the time you all study."],
      ["ring", "Simulations", "A new tab with 36 live simulations in physics, chemistry, biology and maths. Move a slider and watch what changes."],
      ["quiz", "Better quizzes", "A/L questions now have five answers, and every verified student can clean up and draw on quiz pictures."],
      ["lab", "Smoother 3D labs", "Turn a lab all the way round without shaking labels or blinking furniture."]
    ] }
  ];
  const KEY = "lumen-news-seen", num = v => String(v).split(".").reduce((a, b) => a * 1000 + (+b || 0), 0), now = NEWS[0].v;
  const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return now; } }, set = () => { try { localStorage.setItem(KEY, now); } catch (e) { /* private window */ } };
  const ICON = {
    ring: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/>',
    lab: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M7.5 15h9"/>',
    wall: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    tree: '<path d="M12 21v-8M12 16l4-3M7 13a4.5 4.5 0 0 1 .5-8 5 5 0 0 1 9 0 4.500 4.500 0 0 1 .5 8z"/>',
    quiz: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.600 2.300c-.8.400-1.100.900-1.100 1.700M12 16.500v.1"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4"/>',
    spark: '<path d="M12 3l2 6.500L20.500 12 14 14l-2 7-2-7-6.500-2L10 9.500z"/>',
    fix: '<path d="M5 12.500l4.500 4.500L19 7.500"/>'
  };
  let box = null, back = null, timer = 0;

  function due() {
    const s = get(); if (s && num(s) >= num(now)) return null;
    if (!s) {
      let u = null; try { u = firebase.auth().currentUser; } catch (e) { /* offline copy */ }
      const t = u && u.metadata && Date.parse(u.metadata.creationTime);
      if (t && Date.now() - t < 864e5) { set(); return null; }
      return NEWS.slice(0, 1);
    }
    return NEWS.filter(n => num(n.v) > num(s)).slice(0, 3);
  }
  const running = () => { try { return !!JSON.parse(localStorage.getItem("focus-timer") || "{}").running; } catch (e) { return false; } };
  const shown = e => { const c = getComputedStyle(e); return c.display !== "none" && c.visibility !== "hidden" && +c.opacity > .05 && e.getBoundingClientRect().width > 0; };
  const clear = () => !document.hidden && window.Lumen && Lumen.signedIn && Lumen.signedIn() && !running() && !document.fullscreenElement && !document.documentElement.classList.contains("px-open") && !(window.LumenFilm && LumenFilm.isOpen()) && !(document.querySelector("#qzForm") && !document.querySelector("#qzForm").hidden) && ![...document.querySelectorAll('[aria-modal="true"],[role="dialog"],#splash,#loader')].some(shown);

  const CSS = `
.nw{position:fixed;inset:0;z-index:2100;display:grid;place-items:center;padding:calc(var(--sat,env(safe-area-inset-top,0px)) + 18px) 18px calc(var(--sab,env(safe-area-inset-bottom,0px)) + 18px);background:rgba(6,6,9,.68)}
.nw-c{width:min(420px,100%);max-height:100%;min-height:0;display:flex;flex-direction:column;border-radius:26px;overflow:hidden;background:#17161b;color:#f5f2ef;box-shadow:0 24px 70px rgba(0,0,0,.5);font-family:inherit;text-align:left}
.nw-t{flex:none;position:relative;height:124px;background:#ff5a2b;overflow:hidden}.nw-t svg{position:absolute;inset:0;width:100%;height:100%}
.nw-b{min-height:0;overflow:auto;overscroll-behavior:contain;padding:20px 22px 4px;outline:none}
.nw-b h2{margin:0;font-size:1.5rem;font-weight:800;line-height:1.15;letter-spacing:-.02em;color:inherit}.nw-b .nv{margin:3px 0 12px;color:#aaa49d;font-size:.92rem}.nw-b h3{margin:16px 0 4px;font-size:.92rem;font-weight:600;color:#aaa49d}
.nw-b ul{list-style:none;margin:0;padding:0}.nw-b li{display:flex;gap:14px;padding:10px 0;margin:0;border:0;background:none}
.nw-b li svg{flex:none;width:40px;height:40px;padding:9px;border-radius:13px;background:rgba(255,106,53,.16);fill:none;stroke:#ff8a5a;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;box-sizing:border-box}
.nw-b li b{display:block;font-weight:700;font-size:1rem;color:inherit}.nw-b li span{display:block;color:#bdb6af;font-size:.93rem;line-height:1.42}
.nw-f{flex:none;padding:12px 22px 22px}.nw-f button{width:100%;min-height:52px;border:0;border-radius:99px;background:#f5f2ef;color:#17131c;font-size:1.02rem;font-weight:700;font-family:inherit;cursor:pointer;transition:transform .15s}.nw-f button:active{transform:scale(.98)}.nw-f button:focus-visible{outline:3px solid #ff8a5a;outline-offset:3px}
html:not([data-theme="dark"]) .nw-c{background:#fff;color:#17131c}html:not([data-theme="dark"]) :is(.nw-b .nv,.nw-b h3,.nw-b li span){color:#4b4552}html:not([data-theme="dark"]) .nw-f button{background:#17131c;color:#fff}html:not([data-theme="dark"]) .nw-b li svg{stroke:#c9390f;background:rgba(255,90,43,.12)}
@media(max-height:560px){.nw-t{height:56px}}`;
  const TOP = '<svg viewBox="0 0 420 124" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="210" cy="190" r="150" fill="none" stroke="#ff7d55" stroke-width="34"/><circle cx="210" cy="190" r="104" fill="#ffb48f"/><path d="M0 104q60-24 128-8t138 0 154 4v24H0z" fill="#8f2408"/><path d="M0 114q90-14 190-4t230-2v16H0z" fill="#5e1605"/></svg>';
  const calm = matchMedia("(prefers-reduced-motion:reduce)");

  function show(list) {
    if (box) return;
    if (!document.getElementById("nwCss")) { const s = document.createElement("style"); s.id = "nwCss"; s.textContent = CSS; document.head.appendChild(s); }
    back = document.activeElement; box = document.createElement("div"); box.className = "nw"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-labelledby", "nwH");
    box.innerHTML = '<div class="nw-c"><div class="nw-t">' + TOP + '</div><div class="nw-b" tabindex="-1"><h2 id="nwH">What\'s new</h2><p class="nv"></p></div><div class="nw-f"><button type="button">Got it</button></div></div>';
    box.querySelector(".nv").textContent = "Lumen " + list[0].v; const b = box.querySelector(".nw-b");
    list.forEach((n, i) => {
      if (i) { const h = document.createElement("h3"); h.textContent = "From " + n.v; b.appendChild(h); }
      const ul = document.createElement("ul");
      n.items.forEach(x => { const li = document.createElement("li"); li.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICON[x[0]] || ICON.spark) + "</svg><div><b></b><span></span></div>"; li.querySelector("b").textContent = x[1]; li.querySelector("span").textContent = x[2]; ul.appendChild(li); });
      b.appendChild(ul);
    });
    document.body.appendChild(box); set();
    box.querySelector("button").addEventListener("click", close); box.addEventListener("click", e => { if (e.target === box) close(); });
    box.addEventListener("keydown", e => { if (e.key === "Escape") close(); if (e.key === "Tab") { e.preventDefault(); box && box.querySelector("button").focus(); } e.stopPropagation(); });
    b.focus({ preventScroll: true });
    box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
    if (!calm.matches) {
      box.firstChild.animate([{ transform: "translateY(38px) scale(.96)" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.9,.25,1.1)" });
      box.querySelectorAll("li").forEach((l, i) => l.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 320, delay: 130 + i * 60, easing: "ease-out", fill: "backwards" }));
    }
  }
  /** Returns true when it was open (the phone's back button uses this). */
  function close() {
    if (!box) return false;
    const b = box, end = () => { b.remove(); if (back && back.isConnected) back.focus({ preventScroll: true }); }; box = null; b.style.pointerEvents = "none";
    if (!calm.matches) b.firstChild.animate([{ transform: "none" }, { transform: "translateY(22px) scale(.97)" }], { duration: 180, easing: "ease-in", fill: "forwards" });
    b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: "ease-in", fill: "forwards" }).finished.then(end, end); return true;
  }
  window.LumenNews = { close, isOpen: () => !!box, show: () => show(NEWS.slice(0, 1)), version: now, all: NEWS };

  // two quiet looks in a row, so it never lands on top of something that is just opening
  let quiet = 0; const s0 = get();
  if (!s0 || num(s0) < num(now)) timer = setInterval(() => {
    if (!clear()) { quiet = 0; return; }
    if (++quiet < 2) return;
    clearInterval(timer); const l = due(); if (l && l.length) show(l);
  }, 900);
})();
