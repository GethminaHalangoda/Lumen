/* Lumen: interface logic + Firebase (Auth and Firestore). Classic script, no build step. */
(() => {
  "use strict";

  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

  // Hooks the Firebase layer fills in (the app works without them)
  const toastEl = document.createElement("div");
  toastEl.className = "toast"; toastEl.setAttribute("role", "status"); document.body.appendChild(toastEl);
  /* The small message at the bottom. It springs up out of the bar and its words follow; a new message while one is showing
     makes it hop; it leaves by lifting a little and dropping back. Only transform and opacity move, so it stays smooth. */
  const toastCalm = matchMedia("(prefers-reduced-motion:reduce)"), toastAt = (y, x, o, sy) => ({ transform: "translate(-50%," + y + "px) scale(" + x + "," + (sy || x) + ")", opacity: o });
  function toastMove(frames, o) {
    if (toast.a) toast.a.cancel(); if (!toastEl.animate) return;
    toast.a = toastEl.animate(toastCalm.matches ? [{ opacity: frames[0].opacity }, { opacity: frames[frames.length - 1].opacity }] : frames, o);
  }
  function toast(m, ms) {
    const on = toastEl.classList.contains("on"), t = document.createElement("span"); t.className = "toast-t"; t.textContent = m;
    toastEl.replaceChildren(t); toastEl.classList.add("on"); clearTimeout(toast.t);
    if (on) toastMove([toastAt(0, .95, 1), Object.assign(toastAt(-7, 1.03, 1), { offset: .4 }), Object.assign(toastAt(1, .995, 1), { offset: .75 }), toastAt(0, 1, 1)], { duration: 340, easing: "ease-out" });
    else toastMove([Object.assign(toastAt(72, .35, 0, .5), { easing: "cubic-bezier(.2,.75,.3,1)" }), Object.assign(toastAt(-9, 1.045, 1, .97), { offset: .5, easing: "ease-in-out" }), Object.assign(toastAt(3, .985, 1, 1.02), { offset: .75, easing: "ease-in-out" }), toastAt(0, 1, 1)], { duration: 560 });
    if (t.animate && !toastCalm.matches) t.animate([{ opacity: 0, transform: "translateY(" + (on ? 8 : 14) + "px)" }, { opacity: 1, transform: "none" }], { duration: 300, delay: on ? 0 : 130, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
    toast.t = setTimeout(() => {
      toastEl.classList.remove("on");
      toastMove([Object.assign(toastAt(0, 1, 1), { easing: "ease-out" }), Object.assign(toastAt(-6, 1.02, 1), { offset: .3, easing: "cubic-bezier(.5,0,.8,.4)" }), toastAt(64, .5, 0)], { duration: 360 });
    }, ms || 2800);
  }
  const H = window.Lumen = { toast, beforeStart: go => go(), studying() {}, session() {}, onSubjects() {}, onTasks() {}, onPrefs() {}, onPapers() {}, onTab() {}, canStart: () => true, onCountdowns() {}, running() {}, notify() {}, getDays: () => ({}), signedIn: () => false, onHomework() {}, setTarget() {}, onSchedule() {}, onReflections() {}, getGoal: () => 4 };

  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
      catch (e) { return fallback; }
    },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ } }
  };

  /* ============================================================
     MICRO-INTERACTIONS
     ============================================================ */

  // Ripple (delegated, so it also works on elements created later)
  document.addEventListener("pointerdown", e => {
    if (reduce) return;
    const el = e.target.closest('[data-fx~="ripple"]');
    if (!el) return;
    const r = el.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2;
    const dot = document.createElement("span");
    dot.className = "fx-ripple";
    dot.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
    el.appendChild(dot);
    dot.addEventListener("animationend", () => dot.remove());
  });

  // Magnetic (mouse only, so touch scrolling never moves the button)
  $$('[data-fx~="magnetic"]').forEach(el => {
    if (reduce) return;
    const strength = 0.3, max = 14;
    const clamp = v => Math.max(-max, Math.min(max, v));
    el.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--tx", clamp((e.clientX - (r.left + r.width / 2)) * strength) + "px");
      el.style.setProperty("--ty", clamp((e.clientY - (r.top + r.height / 2)) * strength) + "px");
    });
    el.addEventListener("pointerleave", () => {
      el.style.setProperty("--tx", "0px");
      el.style.setProperty("--ty", "0px");
    });
  });

  // Tilt (subtle)
  $$('[data-fx~="tilt"]').forEach(el => {
    if (reduce) return;
    el.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--ry", (((e.clientX - r.left) / r.width - 0.5) * 8).toFixed(2) + "deg");
      el.style.setProperty("--rx", ((0.5 - (e.clientY - r.top) / r.height) * 8).toFixed(2) + "deg");
    });
    el.addEventListener("pointerleave", () => {
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    });
  });

  // Cursor spotlight
  $$('[data-fx~="spot"]').forEach(el => {
    el.addEventListener("pointermove", e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", (e.clientX - r.left) + "px");
      el.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });

  // Particle burst
  function burst(x, y, count = 12, spread = 1) {
    if (reduce) return;
    const color = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#3b4cff";
    for (let i = 0; i < count; i++) {
      const p = document.createElement("span");
      p.className = "fx-particle";
      p.style.background = color;
      document.body.appendChild(p);
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const dist = (30 + Math.random() * 26) * spread;
      const anim = p.animate([
        { transform: `translate(${x - 4}px, ${y - 4}px) scale(1)`, opacity: 1 },
        { transform: `translate(${x - 4 + Math.cos(angle) * dist}px, ${y - 4 + Math.sin(angle) * dist}px) scale(0)`, opacity: 0 }
      ], { duration: 560 + Math.random() * 220, easing: "cubic-bezier(.2,.8,.3,1)" });
      anim.onfinish = () => p.remove();
    }
  }

  function shake(el) {
    if (reduce) return;
    el.animate(
      [{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(0)" }],
      { duration: 240, easing: "ease-in-out" }
    );
  }

  // Sliding indicator used by the sidebar and the mode switch
  function place(indicator, target, animate = true) {
    if (!indicator || !target || !target.offsetWidth) return;
    if (!animate) indicator.style.transition = "none";
    indicator.style.width = target.offsetWidth + "px";
    indicator.style.height = target.offsetHeight + "px";
    indicator.style.transform = `translate(${target.offsetLeft}px, ${target.offsetTop}px)`;
    if (!animate) { void indicator.offsetWidth; indicator.style.transition = ""; }
    indicator.classList.add("ready");
  }

  /* ============================================================
     COLOR HELPERS
     ============================================================ */
  const hexToRgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const luminance = c => {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const onColor = c => luminance(c) > 0.2 ? "#14171f" : "#ffffff";
  const hexOk = h => typeof h === "string" && /^#[0-9a-f]{6}$/i.test(h);

  /* ============================================================
     TASKS (ticked tasks clear themselves quietly)
     ============================================================ */
  const sample = []; const _unused = [
    { id: 1, text: "Read chapter 4", done: false },
    { id: 2, text: "Finish the problem set", done: false },
    { id: 3, text: "Review yesterday's notes", done: false }
  ];
  let tasks = store.get("focus-tasks", null);
  if (!Array.isArray(tasks)) tasks = sample;
  tasks = tasks
    .filter(t => t && typeof t.text === "string")
    .map(t => ({ id: Number(t.id) || 0, text: t.text, done: !!t.done }));
  let nextId = tasks.reduce((m, t) => Math.max(m, t.id), 0) + 1;

  const list = $("#taskList"), empty = $("#taskEmpty"), meta = $("#taskMeta"), now = $("#now");
  const saveTasks = () => { store.set("focus-tasks", tasks); H.onTasks(tasks); };

  function clearDone() {
    if (!tasks.some(t => t.done)) return;
    tasks = tasks.filter(t => !t.done);
    saveTasks();
    renderTasks();
  }

  /* "Working on": what the timer shows. Picked from the open tasks, typed in, or nothing; kept in its own
     key so the task list itself is never changed. With no pick it shows the first open task, as before. */
  let workPick = store.get("focus-working-on", null);                  // {id} | {text} | {none:true} | null
  function workingOn() {
    const open = tasks.filter(t => !t.done);
    if (workPick && workPick.none) return null;
    if (workPick && typeof workPick.text === "string" && workPick.text.trim()) return { text: workPick.text.trim(), own: true };
    if (workPick && workPick.id != null) { const t = open.find(x => x.id === workPick.id); if (t) return { text: t.text, id: t.id }; }
    return open[0] ? { text: open[0].text, id: open[0].id } : null;
  }
  function setWorkPick(p) { workPick = p; store.set("focus-working-on", p); renderNow(); mTaskLine(); }
  function renderNow() {
    const w = workingOn();
    now.textContent = "";
    const b = document.createElement("button");
    b.type = "button"; b.className = "now-pick"; b.setAttribute("aria-haspopup", "dialog");
    if (w) {
      b.append("Working on ");
      const s = document.createElement("strong"); s.textContent = w.text; b.appendChild(s);
    } else b.append(tasks.some(t => !t.done) || (workPick && workPick.none) ? "Not working on a task" : "No task selected. Add one in Tasks.");
    const c = document.createElement("span"); c.className = "chg"; c.textContent = w ? "Change" : "Choose"; b.appendChild(c);
    b.addEventListener("click", openWork);
    now.appendChild(b);
  }
  const wkSheet = $("#workSheet"), wkList = $("#wkList");
  function renderWork() {
    const w = workingOn(), open = tasks.filter(t => !t.done);
    wkList.textContent = "";
    const opt = (label, checked, onPick, cls, note) => {
      const o = document.createElement("button");
      o.type = "button"; o.className = "wk-opt" + (cls ? " " + cls : ""); o.setAttribute("role", "radio"); o.setAttribute("aria-checked", String(checked));
      const s = document.createElement("span"); s.textContent = label; o.appendChild(s);
      if (note) { const n = document.createElement("small"); n.textContent = note; o.appendChild(n); }
      o.addEventListener("click", () => { onPick(); closeWork(); });
      wkList.appendChild(o);
    };
    open.forEach(t => opt(t.text, !!(w && w.id === t.id), () => setWorkPick({ id: t.id })));
    if (w && w.own) opt(w.text, true, () => {}, "", "your own");
    opt("Nothing in particular", !w, () => setWorkPick({ none: true }), "quiet");
    $("#wkInput").value = "";
  }
  function openWork() { renderWork(); wkSheet.hidden = false; requestAnimationFrame(() => wkSheet.classList.add("open")); }
  function closeWork() {
    if (wkSheet.hidden) return;
    wkSheet.classList.remove("open");
    setTimeout(() => { if (!wkSheet.classList.contains("open")) wkSheet.hidden = true; }, 260);
  }
  $("#wkDone").addEventListener("click", closeWork);
  wkSheet.addEventListener("click", e => { if (e.target === wkSheet) closeWork(); });
  wkSheet.addEventListener("keydown", e => { if (e.key === "Escape") closeWork(); });
  $("#wkOwn").addEventListener("submit", e => {
    e.preventDefault();
    const v = $("#wkInput").value.trim();
    if (v) { setWorkPick({ text: v }); closeWork(); }
  });
  { const mb = $("#mTaskBtn"); if (mb) mb.addEventListener("click", openWork); }
  H.closeWork = closeWork;
  H.workOpen = () => !wkSheet.hidden;

  function renderTasks(popId) {
    mTaskLine();
    list.textContent = "";
    tasks.forEach(t => {
      const li = document.createElement("li");
      li.className = "task" + (t.done ? " done" : "");
      li.dataset.id = t.id;

      const check = document.createElement("button");
      check.type = "button";
      check.className = "check" + (t.id === popId && t.done ? " pop" : "");
      check.setAttribute("role", "checkbox");
      check.setAttribute("aria-checked", String(t.done));
      check.setAttribute("aria-label", (t.done ? "Mark not done: " : "Mark done: ") + t.text);
      check.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

      const text = document.createElement("span");
      text.className = "task-text";
      text.textContent = t.text;

      const del = document.createElement("button");
      del.type = "button";
      del.className = "del";
      del.setAttribute("aria-label", "Delete task: " + t.text);
      del.innerHTML = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

      li.append(check, text, del);
      list.appendChild(li);
    });
    const done = tasks.filter(t => t.done).length;
    empty.hidden = tasks.length > 0;
    meta.textContent = tasks.length ? `${done} of ${tasks.length} done` : "";
    renderNow();
  }

  list.addEventListener("click", e => {
    const li = e.target.closest(".task");
    if (!li) return;
    const id = Number(li.dataset.id);
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    if (e.target.closest(".check")) {
      task.done = !task.done;
      if (task.done) {
        const r = e.target.closest(".check").getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2);
      }
      saveTasks();
      renderTasks(id);
    } else if (e.target.closest(".del")) {
      li.classList.add("leaving");
      setTimeout(() => {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        renderTasks();
      }, reduce ? 0 : 180);
    }
  });

  $("#taskForm").addEventListener("submit", e => {
    e.preventDefault();
    const input = $("#taskInput");
    const value = input.value.trim();
    if (!value) { shake(input); input.focus(); return; }
    tasks.push({ id: nextId++, text: value, done: false });
    input.value = "";
    saveTasks();
    renderTasks();
    input.focus();
  });

  // Ticked tasks go when the person leaves the page, switches browser tab, or leaves the Tasks tab
  document.addEventListener("visibilitychange", () => { if (document.hidden) clearDone(); });
  window.addEventListener("pagehide", clearDone);

  /* ============================================================
     TABS
     ============================================================ */
  const tabs = $$(".tab");
  const titles = { timer: "Timer", tasks: "Tasks", quiz: "Quiz", practicals: "Practicals", sims: "Simulations", pastpapers: "Papers", subjects: "Subjects", admin: "Admin", progress: "Progress", papers: "Paper progress", homework: "Homework", schedule: "Schedule", insights: "Insights", countdown: "Countdown", pulse: "Pulse", ranking: "Ranking", friends: "Friends", preferences: "Preferences", more: "More" };
  const navIndicator = $("#navIndicator");
  const segIndicator = $("#segIndicator");
  let currentTab = "timer";

  function showTab(name) {
    if (name === "practicals" && examLevel === "ol") name = "timer";                          // the labs are A/L ones
    if (name === "more" && !matchMedia("(max-width: 760px)").matches) name = "timer";   // the More page is phone-only
    if (!document.getElementById("panel-" + name)) name = "timer";
    if (currentTab === "tasks" && name !== "tasks") clearDone();
    const changed = currentTab !== name;
    currentTab = name;
    if (changed) window.scrollTo(0, 0);                    // every page opens at its top
    document.documentElement.dataset.tab = name;
    tabs.forEach(t => {
      const on = t.dataset.tab === name;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    });
    $$(".panel").forEach(p => { p.hidden = p.id !== "panel-" + name; });
    $("#pageTitle").textContent = titles[name];
    place(navIndicator, $('.tab[aria-selected="true"]'));
    if (name === "timer") place(segIndicator, $('#seg [aria-pressed="true"]'), false);
    H.onTab(name);
    if (H.ready) {
      H.markSeen(name);
      H.mobileSync(name);
      if (name === "papers") H.drawPapers(true);
      if (name === "countdown") H.renderCountdown(true);
      if (name === "schedule") H.renderSchedule();
      if (name === "insights") H.renderInsights(true);
      const cur = $('.tab[aria-selected="true"]'); if (cur && cur.scrollIntoView) cur.scrollIntoView({ inline: "center", block: "nearest" });
    }
  }

  tabs.forEach(t => t.addEventListener("click", () => showTab(t.dataset.tab)));
  $(".nav").addEventListener("keydown", e => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    let n = null;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") n = (i + 1) % tabs.length;
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") n = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = tabs.length - 1;
    if (n === null) return;
    e.preventDefault();
    while (tabs[n].hidden) n = (n + (e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "End" ? tabs.length - 1 : 1)) % tabs.length;   // the Admin tab is hidden for everyone else
    tabs[n].focus();
    showTab(tabs[n].dataset.tab);
  });

  /* ============================================================
     PREFERENCES
     ============================================================ */
  const defaults = { timer: 30, focus: 25, short: 5, long: 15, sound: true, auto: false, dark: null, nav: "left", ghost: false, awake: true };
  const saved = store.get("focus-prefs", {});
  const prefs = Object.assign({}, defaults, saved && typeof saved === "object" ? saved : {});
  const limits = { timer: [1, 99], focus: [1, 90], short: [1, 30], long: [1, 60] };
  Object.keys(limits).forEach(k => {
    const n = Math.round(Number(prefs[k]));
    prefs[k] = Number.isFinite(n) ? Math.min(limits[k][1], Math.max(limits[k][0], n)) : defaults[k];
  });
  const savePrefs = () => { store.set("focus-prefs", prefs); H.onPrefs(prefs); };
  const isDark = () => prefs.dark === null ? darkQuery.matches : !!prefs.dark;

  function applyTheme() {
    document.documentElement.dataset.theme = isDark() ? "dark" : "light";
  }

  function syncPrefControls() {
    $$(".stepper").forEach(s => { $("output", s).textContent = prefs[s.dataset.key]; });
    $$(".switch").forEach(sw => {
      const key = sw.dataset.pref;
      sw.setAttribute("aria-checked", String(key === "dark" ? isDark() : !!prefs[key]));
    });
  }

  $$(".stepper").forEach(s => {
    s.addEventListener("click", e => {
      const b = e.target.closest("[data-step]");
      if (!b) return;
      const key = s.dataset.key;
      prefs[key] = Math.min(+s.dataset.max, Math.max(+s.dataset.min, prefs[key] + +b.dataset.step));
      $("output", s).textContent = prefs[key];
      savePrefs();
      timer.afterPrefChange(key);
    });
  });

  $$(".switch").forEach(sw => {
    sw.addEventListener("click", () => {
      const key = sw.dataset.pref;
      const next = sw.getAttribute("aria-checked") !== "true";
      if (key === "dark") { prefs.dark = next; applyTheme(); applyAccent(); }
      else prefs[key] = next;
      sw.setAttribute("aria-checked", String(next));
      savePrefs();
    });
  });

  /* ============================================================
     SUBJECTS (the active subject sets the color of the whole site)
     ============================================================ */
  const navs = ["top", "left", "right", "bottom"];
  function applyNav() {
    if (!navs.includes(prefs.nav)) prefs.nav = "left";
    document.documentElement.dataset.nav = prefs.nav;
    $$("#navOpts [data-nav]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.nav === prefs.nav)));
    requestAnimationFrame(() => place(navIndicator, $('.tab[aria-selected="true"]'), false));
  }

  const CM = "Combined Mathematics";
  let examLevel = store.get("focus-level", "al") === "ol" ? "ol" : "al";      // A/L or O/L (kept in the profile as "level"; none means A/L)
  const canonName = n => /^\s*mathematics\s*$/i.test(String(n || "")) ? (examLevel === "ol" ? "Maths" : CM) : String(n || "");
  const canonSubjects = list => {   // "Mathematics" and "Combined Mathematics" are one subject (at O/L it is its own subject, "Maths")
    if (examLevel === "ol") return list.map(s => /^\s*mathematics\s*$/i.test(String(s.name)) ? Object.assign({}, s, { name: "Maths" }) : s);
    const hasCM = list.some(s => String(s.name).trim().toLowerCase() === CM.toLowerCase()); let renamed = false; const out = [];
    list.forEach(s => {
      if (/^\s*mathematics\s*$/i.test(String(s.name))) { if (hasCM || renamed) return; renamed = true; out.push(Object.assign({}, s, { name: CM })); }
      else out.push(s);
    });
    return out;
  };
  const PALETTE = [
    ["Lavender", "#b9aee8"], ["Periwinkle", "#a9b8ee"], ["Sky", "#9fc9e6"], ["Mint", "#a4d8c0"],
    ["Sage", "#b7d3a0"], ["Butter", "#ecd89a"], ["Peach", "#f0bf9f"], ["Rose", "#eeb2c0"]
  ];
  const baseSubjects = [
    { id: "mathematics", name: "Combined Mathematics", color: "#b9aee8", locked: false },
    { id: "physics", name: "Physics", color: "#9fc9e6", locked: false },
    { id: "chemistry", name: "Chemistry", color: "#a4d8c0", locked: false }
  ];
  const OLD = { mathematics: ["Mathematics", "#8b5cf6"], physics: ["Physics", "#3b4cff"], chemistry: ["Chemistry", "#1fa971"] };
  const migrate = list => canonSubjects(list.map(s => {   // upgrade the earlier default subjects to the new pale ones
    const o = OLD[s.id];
    if (o && s.name === o[0] && String(s.color).toLowerCase() === o[1]) { const b = baseSubjects.find(x => x.id === s.id); return Object.assign({}, s, { name: b.name, color: b.color }); }
    return s;
  }));
  let subjects = store.get("focus-subjects", null);
  if (Array.isArray(subjects)) {
    subjects = subjects
      .filter(s => s && typeof s.id === "string" && typeof s.name === "string" && s.name.trim() && hexOk(s.color))
      .map(s => ({ id: s.id, name: s.name.trim().slice(0, 24), color: s.color.toLowerCase(), locked: false }));
  } else {
    subjects = baseSubjects.map(s => Object.assign({}, s));
  }
  subjects = migrate(subjects);
  if (!subjects.length) subjects = baseSubjects.map(s => Object.assign({}, s));
  let activeId = store.get("focus-subject", subjects[0].id);
  if (!subjects.some(s => s.id === activeId)) activeId = subjects[0].id;

  const subjectBox = $("#subjects");
  const activeSubject = () => subjects.find(s => s.id === activeId) || subjects[0];
  const subjectList = () => subjects.map(s => ({ id: s.id, name: s.name, color: s.color }));
  const saveSubjects = () => { store.set("focus-subjects", subjectList()); H.onSubjects(subjectList()); };

  function applyAccent() {
    let c = hexToRgb(activeSubject().color);
    c = isDark() ? mix(c, [255, 255, 255], 0.12) : mix(c, [0, 0, 0], 0.12);
    const c2 = mix(c, [255, 255, 255], 0.4);
    const root = document.documentElement.style;
    root.setProperty("--accent", `rgb(${c.join(",")})`);
    root.setProperty("--accent-2", `rgb(${c2.join(",")})`);
    root.setProperty("--on-accent", onColor(c));
    root.setProperty("--accent-soft", `rgba(${c.join(",")},${isDark() ? 0.18 : 0.11})`);
    root.setProperty("--accent-mid", `rgba(${c.join(",")},.3)`);
    const pale = k => `rgb(${mix(c, [255, 255, 255], k).map(Math.round).join(",")})`;   // light mode: the page and its cards are pale versions of the subject's colour
    root.setProperty("--page", pale(0.58)); root.setProperty("--page-card", pale(0.86));
  }
  /* big figures: the digits use the timer's number font, the units ("h", "m", "pts") stay small */
  H.num = t => String(t).replace(/[^0-9.%+:\-–]+/g, u => u.trim() ? "<small>" + u.trim() + "</small>" : "");
  if (typeof Chart !== "undefined") { Chart.defaults.font.family = '"Bricolage Grotesque", "Noto Sans Sinhala", system-ui, sans-serif'; }

  function updateSelected() {
    $$(".chip[data-id]", subjectBox).forEach(chip => {
      const on = chip.dataset.id === activeId;
      chip.classList.toggle("on", on);
      $(".chip-main", chip).setAttribute("aria-pressed", String(on));
    });
  }

  function renderSubjects() {
    subjectBox.textContent = "";
    subjects.forEach(s => {
      const chip = document.createElement("span");
      chip.className = "chip";
      chip.dataset.id = s.id;
      chip.style.setProperty("--c", s.color);
      chip.style.setProperty("--oc", onColor(hexToRgb(s.color)));

      const main = document.createElement("button");
      main.type = "button";
      main.className = "chip-main";
      main.dataset.fx = "ripple";
      const dot = document.createElement("i");
      dot.className = "chip-dot";
      main.append(dot, document.createTextNode(s.name));
      chip.appendChild(main);

      subjectBox.appendChild(chip);
    });

    updateSelected();
    if (H.ready) H.afterSubjects();
  }

  function selectSubject(id) {
    if (id === activeId) return;
    if (timer.running || (timer.isFocus() && timer.elapsed() > 0)) return toast("Save or reset the session before switching subject");
    activeId = id;
    store.set("focus-subject", activeId);
    applyAccent();
    updateSelected();
  }

  function deleteSubject(id) {
    const s = subjects.find(x => x.id === id);
    if (!s) return;
    if (subjects.length < 2) return toast("Keep at least one subject");
    if (timer.running && activeId === id) return toast("Pause the timer before deleting this subject");
    subjects = subjects.filter(x => x.id !== id);
    if (activeId === id) { activeId = subjects[0].id; store.set("focus-subject", activeId); applyAccent(); }
    saveSubjects();
    renderSubjects();
    const next = $('.chip[data-id] .chip-main', subjectBox);
    if (next) next.focus();
  }

  subjectBox.addEventListener("click", e => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    if (e.target.closest("#manageSubjects")) { showTab("subjects"); return; }
    const id = chip.dataset.id;
    if (!id) return;
    if (e.target.closest(".chip-x")) deleteSubject(id);
    else if (e.target.closest(".chip-main")) selectSubject(id);
  });

  // Subjects are added with the picker people saw when they joined; each one gets a colour that is still free
  H.addSubjects = list => {
    list.forEach(({ id, name }) => {
      if (subjects.some(s => s.name.toLowerCase() === name.toLowerCase())) return;
      const free = PALETTE.find(p => !subjects.some(s => s.color === p[1])) || PALETTE[subjects.length % PALETTE.length];
      subjects.push({ id: subjects.some(s => s.id === id) ? "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) : id, name, color: free[1], locked: false });
    });
    saveSubjects(); renderSubjects(); applyAccent();
  };

  /* ============================================================
     TIMER and POMODORO
     Uses real timestamps, so it never drifts, even in a background tab.
     ============================================================ */
  const ringWrap = $("#ringWrap");
  const statusEl = $("#status");
  const startBtn = $("#startBtn");
  const startLabel = $(".label", startBtn);
  const skipBtn = $("#skipBtn");
  const presetsEl = document.createElement("div"); // stopwatch has no length presets
  const cycleEl = $("#cycle");
  const pips = $$(".pip", cycleEl);
  const modeButtons = $$("#seg [data-mode]");
  const PHASE = { focus: "Focus", short: "Short break", long: "Long break" };

  const savedTimer = store.get("focus-timer", null);   // read before anything can overwrite it
  const timeEl = $("#time");
  /* Rolling digits: the old digit slides out while the new one slides in behind it, so the two never overlap.
     Only transform and opacity move. Counting up rolls upwards, a Pomodoro rolls downwards; when several
     digits change they follow each other from right to left (wait = place from the right). */
  const morphOK = () => !document.hidden && !matchMedia("(prefers-reduced-motion: reduce)").matches && !!Element.prototype.animate;
  const ROLL = "cubic-bezier(.3,.9,.25,1)";
  function rollDigit(box, ch, dir, wait) {
    [...box.querySelectorAll("i.old")].forEach(o => o.remove());          // a change still running: settle it first
    const cur = box.firstElementChild;
    if (!cur) { box.innerHTML = "<i>" + ch + "</i>"; return; }
    cur.getAnimations().forEach(a => a.cancel());
    if (!morphOK()) { cur.textContent = ch; return; }
    const old = cur.cloneNode(true); old.className = "old"; box.appendChild(old);
    cur.textContent = ch;
    const o = { duration: 520, delay: wait * 35, easing: ROLL };
    cur.animate([{ transform: `translateY(${dir * 100}%)`, opacity: 0 }, { opacity: 0, offset: .15 }, { opacity: 1, offset: .6 }, { transform: "translateY(0)", opacity: 1 }], { ...o, fill: "backwards" });
    old.animate([{ transform: "translateY(0)", opacity: 1 }, { opacity: 1, offset: .25 }, { opacity: 0, offset: .7 }, { transform: `translateY(${-dir * 100}%)`, opacity: 0 }], { ...o, fill: "both" }).onfinish = () => old.remove();
  }
  function setTime(str) {
    if (timeEl.children.length !== str.length) {
      const grew = timeEl.childElementCount > 0;
      timeEl.textContent = "";
      for (const ch of str) { const s = document.createElement("span"); s.className = ch === ":" ? "colon" : "d"; timeEl.appendChild(s); }
      // 59:59 to 1:00:00 changes the size of the numbers: ease it in instead of jumping
      if (grew && morphOK()) timeEl.animate([{ opacity: .35, transform: "scale(.94)" }, { opacity: 1, transform: "none" }], { duration: 450, easing: ROLL });
    }
    timeEl.classList.toggle("long", str.length > 5);
    let dir = 1;                                                            // stopwatch counts up, Pomodoro down
    try { if (timer.mode !== "stopwatch") dir = -1; } catch (e) { /* timer not set up yet */ }
    const places = str.replace(/:/g, "").length;
    let n = 0;
    Array.from(str).forEach((ch, i) => {
      const box = timeEl.children[i];
      if (box.className === "colon") { if (box.textContent !== ch) box.textContent = ch; return; }
      const cur = box.firstElementChild, wait = Math.min(4, places - ++n);
      if (cur && cur.textContent === ch) return;
      rollDigit(box, ch, dir, wait);
    });
  }

  const timer = {
    mode: "stopwatch", phase: "focus", cycle: 0,
    totalMs: 0, remainingMs: 0, endAt: 0, accMs: 0, t0: 0, plan: null,
    running: false, paused: false, finished: false,
    handle: 0, raf: 0, lastStr: "",

    elapsed() { if (this.mode === "stopwatch") return Math.floor((this.running ? Date.now() - this.t0 : this.accMs) / 1000); const ms = this.running ? Math.max(0, this.endAt - Date.now()) : this.remainingMs; return Math.round((this.totalMs - ms) / 1000); },
    isFocus() { return this.mode === "stopwatch" || this.phase === "focus"; },
    lengthKey() { return this.mode === "stopwatch" ? "" : this.phase; },
    resetLength() { this.accMs = 0; if (this.mode === "stopwatch") { this.totalMs = 0; this.remainingMs = 0; return; } this.totalMs = prefs[this.lengthKey()] * 60000; this.remainingMs = this.totalMs; },

    setMode(mode) {
      this.halt();
      this.mode = mode;
      this.plan = null;
      this.phase = "focus";
      this.cycle = 0;
      this.paused = false;
      this.finished = false;
      this.resetLength();
      modeButtons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
      place(segIndicator, $('#seg [aria-pressed="true"]'));
      presetsEl.hidden = mode !== "timer";
      cycleEl.hidden = mode !== "pomodoro";
      skipBtn.hidden = mode !== "pomodoro";
      this.refresh();
    },

    setPhase(phase) {
      this.halt();
      this.phase = phase;
      this.paused = false;
      this.finished = false;
      this.resetLength();
      this.refresh();
    },

    halt() {
      clearInterval(this.handle);
      clearTimeout(this.raf);
      this.handle = 0;
      this.raf = 0;
      if (this.running) { if (this.mode === "stopwatch") this.accMs = Date.now() - this.t0; else this.remainingMs = Math.max(0, this.endAt - Date.now()); }
      if (this.running && this.isFocus()) H.studying(false);
      if (this.running) H.running(false);
      this.running = false;
      ringWrap.classList.remove("running");
    },

    start() {
      if (this.running || !H.canStart()) return;
      if (this.mode === "stopwatch") this.t0 = Date.now() - this.accMs;
      else { if (this.remainingMs <= 0) this.resetLength(); this.endAt = Date.now() + this.remainingMs; }
      this.running = true;
      this.paused = false;
      this.finished = false;
      ringWrap.classList.add("running");
      if (this.isFocus()) H.studying(true);
      H.running(true);
      this.handle = setInterval(() => this.tick(), 250);
      this.loop();
      this.refresh();
    },

    pause() {
      this.halt();
      this.paused = true;
      this.refresh();
    },

    reset() {
      this.halt();
      this.plan = null;
      this.paused = false;
      this.finished = false;
      this.resetLength();
      this.refresh();
    },

    tick() {
      if (this.mode === "pomodoro" && this.endAt - Date.now() <= 0) this.finish();
    },

    loop() {
      // wake once per second, just after the shown second changes, so the phone can rest in between
      this.paint();
      if (!this.running) return;
      const ms = this.mode === "stopwatch" ? 1000 - (Date.now() - this.t0) % 1000 : Math.max(0, this.endAt - Date.now()) % 1000;
      this.raf = setTimeout(() => this.loop(), Math.min(1000, Math.max(0, ms)) + 4);
    },

    finish() {
      const counts = this.isFocus(), secs = Math.round(this.totalMs / 1000);
      this.halt();
      if (!H.restoring) H.notify(counts ? "Focus session complete" : "Break is over", this.mode === "pomodoro" ? (counts ? "Nice work. Time for a break." : "Ready for the next focus session?") : "Session finished");
      if (counts) H.session(secs, activeSubject().name);
      this.remainingMs = 0;
      this.paint();
      celebrate();
      if (prefs.sound && !H.restoring) beep();
      if (this.mode === "pomodoro") {
        this.advance(true);
        if (prefs.auto) this.start();
        else { this.finished = true; this.refresh(); }
      } else {
        this.finished = true;
        this.refresh();
      }
    },

    // Move to the next pomodoro phase. Skipping a focus session does not count it.
    advance(count) {
      let next = "focus";
      if (this.phase === "focus") {
        if (count) this.cycle += 1;
        next = count && this.cycle % 4 === 0 ? "long" : "short";
      }
      this.setPhase(next);
    },

    afterPrefChange(key) {
      if (key === this.lengthKey() && !this.running && !this.paused) {
        this.resetLength();
        this.refresh();
      }
      syncPresets();
    },

    statusText() {
      const pomodoro = this.mode === "pomodoro";
      if (this.running) return pomodoro ? PHASE[this.phase] : "In progress";
      if (this.paused) return "Paused";
      if (this.finished) return pomodoro ? "Up next: " + PHASE[this.phase] : "Finished";
      return pomodoro ? PHASE[this.phase] : "Ready";
    },

    refresh() {
      saveTimer();
      statusEl.textContent = this.statusText();
      startLabel.textContent = this.running ? "Pause" : this.paused ? "Resume" : "Start";
      if (this.mode === "pomodoro") {
        const done = this.phase === "long" ? 4 : this.cycle % 4;
        pips.forEach((p, i) => {
          p.classList.toggle("on", i < done);
          p.classList.toggle("cur", this.phase === "focus" && i === done);
        });
        $("#cycleLabel").textContent = this.phase === "focus" ? `Session ${done + 1} of 4` : PHASE[this.phase];
      }
      syncPresets();
      this.lastStr = "";
      this.paint();
      this.setTitle();
      if (H.ready) planTick();
    },

    setTitle() {
      const t = this.lastStr;
      document.title = this.running && t ? t + " · Lumen" : "Lumen";
    },

    paint() {
      let disp;
      if (this.mode === "stopwatch") {
        const ms = this.running ? Date.now() - this.t0 : this.accMs, s = Math.floor(ms / 1000), p = n => String(n).padStart(2, "0");
        const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
        disp = (h ? h + ":" : "") + p(m) + ":" + p(s % 60);
      } else {
        const ms = this.running ? Math.max(0, this.endAt - Date.now()) : this.remainingMs, sec = Math.ceil(ms / 1000);
        disp = String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
      }
      if (disp !== this.lastStr) { setTime(disp); this.lastStr = disp; this.setTitle(); }
    }
  };

  /* ---- the timer survives switching apps, reloads and killed tabs: it stores
         absolute start/end times, so the elapsed time is always recomputed from the clock ---- */
  function saveTimer() {
    store.set("focus-timer", { v: 1, mode: timer.mode, phase: timer.phase, cycle: timer.cycle, running: timer.running, paused: timer.paused, finished: timer.finished,
      totalMs: timer.totalMs, remainingMs: timer.remainingMs, endAt: timer.endAt, accMs: timer.accMs, t0: timer.t0, plan: timer.plan, saved: Date.now() });
  }
  function restoreTimer(s) {
    if (!s || s.v !== 1) return;
    const now = Date.now();
    if (s.running && s.mode === "stopwatch" && now - s.t0 > 12 * 3600e3) return;       // forgotten for half a day: start fresh
    if (s.running && s.mode === "pomodoro" && now - s.endAt > 6 * 3600e3) return;
    H.restoring = true;
    try {
      if (s.mode === "pomodoro") timer.setMode("pomodoro");
      timer.phase = ["focus", "short", "long"].includes(s.phase) ? s.phase : "focus"; timer.cycle = s.cycle | 0; timer.plan = s.plan || null;
      if (s.mode === "stopwatch") {
        if (s.running && s.t0) { timer.accMs = Math.max(0, now - s.t0); timer.start(); }
        else { timer.accMs = s.accMs || 0; timer.paused = !!s.paused && timer.accMs > 0; timer.refresh(); }
      } else {
        timer.totalMs = s.totalMs || prefs[timer.phase] * 60000;
        if (s.running && s.endAt) {
          const left = s.endAt - now;
          if (left > 0) { timer.remainingMs = left; timer.start(); }
          else {   // the block ended while the app was away: queue it so it is counted once the account is ready
            if (timer.isFocus()) { try { const l = JSON.parse(localStorage.getItem("focus-pending") || "[]"); l.push({ sec: Math.round(timer.totalMs / 1000), subject: activeSubject().name, t: s.endAt }); localStorage.setItem("focus-pending", JSON.stringify(l.slice(-50))); } catch (e) { /* ignore */ } }
            timer.remainingMs = 0; timer.finish();
          }
        } else { timer.remainingMs = s.remainingMs || timer.totalMs; timer.paused = !!s.paused; timer.finished = !!s.finished; timer.refresh(); }
      }
    } catch (e) { /* a corrupt saved state is ignored */ }
    H.restoring = false;
  }
  function syncPresets() {
    $$(".preset", presetsEl).forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.min === prefs.timer)));
  }

  function celebrate() {
    ringWrap.classList.remove("flash");
    void ringWrap.offsetWidth;
    ringWrap.classList.add("flash");
    if ($("#panel-timer").hidden) return;
    const r = ringWrap.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, 18, 3);
  }
  ringWrap.addEventListener("animationend", e => { if (e.animationName === "flash") ringWrap.classList.remove("flash"); });

  function beep() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 660;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.65);
      osc.onended = () => ctx.close();
    } catch (e) { /* audio unavailable */ }
  }

  startBtn.addEventListener("click", () => { if (timer.running) timer.pause(); else H.beforeStart(() => timer.start()); });
  $("#saveBtn").addEventListener("click", () => {
    if (!timer.isFocus()) return toast("Breaks are not saved");
    const sec = timer.elapsed();
    if (sec < 1) return toast("Start the timer first");
    H.beforeStart(() => { H.session(timer.elapsed(), activeSubject().name); timer.reset(); });
  });
  $("#resetBtn").addEventListener("click", () => timer.reset());
  skipBtn.addEventListener("click", () => timer.advance(false));
  modeButtons.forEach(b => b.addEventListener("click", () => { if (b.dataset.mode !== timer.mode) timer.setMode(b.dataset.mode); }));

  presetsEl.addEventListener("click", e => {
    const b = e.target.closest(".preset");
    if (!b) return;
    prefs.timer = +b.dataset.min;
    savePrefs();
    syncPrefControls();
    timer.reset();
  });

  /* ============================================================
     INIT
     ============================================================ */
  clearDone();            // anything ticked last time is already gone
  applyTheme();
  applyNav();
  applyAccent();
  syncPrefControls();
  renderSubjects();
  timer.setMode("stopwatch");
  restoreTimer(savedTimer);
  renderTasks();
  showTab("timer");
  // links can open a tab directly, e.g. app.html#practicals from the landing page
  { const h = (location.hash || "").slice(1); if (h && h !== "timer" && document.getElementById("panel-" + h)) setTimeout(() => showTab(h), 0); }

  const relayout = () => {
    place(navIndicator, $('.tab[aria-selected="true"]'), false);
    if (!$("#panel-timer").hidden) place(segIndicator, $('#seg [aria-pressed="true"]'), false);
  };
  window.addEventListener("resize", relayout);
  window.addEventListener("load", relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  darkQuery.addEventListener("change", () => { syncPrefControls(); applyTheme(); applyAccent(); });


  /* ============================================================
     QUICK SUBJECTS on the phone's Focus screen: one tap to switch.
     Each button presses the matching chip in the subject list.
     ============================================================ */
  const quick = $("#quickSubjects");
  function drawQuick() {
    quick.textContent = "";
    $$(".chip[data-id]", subjectBox).forEach(chip => {
      const main = $(".chip-main", chip), b = document.createElement("button");
      b.type = "button"; b.textContent = main.textContent.trim(); b.style.cssText = chip.style.cssText;
      b.setAttribute("aria-pressed", main.getAttribute("aria-pressed"));
      b.addEventListener("click", () => main.click());
      quick.appendChild(b);
    });
  }
  drawQuick();
  new MutationObserver(drawQuick).observe(subjectBox, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });

  /* ============================================================
     FULL SCREEN TIMER: only the numbers and the buttons.
     The buttons fade while the timer runs; any touch, mouse move or key brings them back.
     F opens and closes it, Esc (or Back on Android) closes it. Where the browser has no
     real full screen, the timer still fills the page.
     ============================================================ */
  const page = document.documentElement, fullBtn = $("#fullBtn");
  let idleT = 0;
  const isFull = () => page.classList.contains("tfull");
  function fullFace() {
    const on = isFull();
    fullBtn.setAttribute("aria-label", on ? "Exit full screen" : "Full screen"); fullBtn.title = on ? "Exit full screen (Esc)" : "Full screen (F)";
    $("path", fullBtn).setAttribute("d", on ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5");
    [".sidebar", ".topbar", "#mnav"].forEach(q => { const e = $(q); if (e) e.inert = on; });
  }
  function fullWake() {
    page.classList.remove("tidle"); clearTimeout(idleT);
    if (isFull()) idleT = setTimeout(() => { if (timer.running) page.classList.add("tidle"); else fullWake(); }, 3500);
  }
  function openFull() {
    if (isFull() || page.dataset.tab !== "timer") return;
    // On a big display the numbers keep the size they had on the page: the box they sat in is remembered for the styles
    const box = $("#ringWrap"); if (box && box.clientWidth) { page.style.setProperty("--rw", box.clientWidth + "px"); page.style.setProperty("--rh", box.clientHeight + "px"); }
    page.classList.add("tfull"); fullFace(); fullWake();
    if (H.onFull) H.onFull(true);                               // the Android app hides its bars itself
    else if (page.requestFullscreen) { try { const p = page.requestFullscreen({ navigationUI: "hide" }); if (p) p.catch(() => {}); } catch (e) { /* not allowed here */ } }
  }
  function closeFull() {
    if (!isFull()) return false;
    page.classList.remove("tfull", "tidle"); clearTimeout(idleT); fullFace(); page.style.removeProperty("--rw"); page.style.removeProperty("--rh");
    if (H.onFull) H.onFull(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    return true;
  }
  H.closeFull = closeFull;
  fullBtn.addEventListener("click", () => { if (!closeFull()) openFull(); });
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) closeFull(); });
  // While the buttons are faded, the first tap only brings them back: its click is dropped, so it can never pause by accident
  let wakeTap = false;
  window.addEventListener("pointerdown", () => { wakeTap = page.classList.contains("tidle"); }, { passive: true, capture: true });
  window.addEventListener("click", e => { if (wakeTap) { wakeTap = false; e.stopPropagation(); e.preventDefault(); } }, true);
  ["pointermove", "pointerdown", "keydown"].forEach(n => window.addEventListener(n, () => { if (isFull()) fullWake(); }, { passive: true, capture: true }));
  window.addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    if (e.key === "Escape") closeFull();
    else if ((e.key === "f" || e.key === "F") && !$(".sheet.open, .wk-sheet.open, .welcome:not([hidden])")) { if (!closeFull()) openFull(); }
  });
  new MutationObserver(() => { if (page.dataset.tab !== "timer") closeFull(); }).observe(page, { attributes: true, attributeFilter: ["data-tab"] });

  $$("#navOpts [data-nav]").forEach(b => b.addEventListener("click", () => { prefs.nav = b.dataset.nav; savePrefs(); applyNav(); }));

  /* ============================================================
     SUBJECTS TAB: add, recolor, remove (names are fixed)
     ============================================================ */
  const escH = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const subjList = $("#subjList");
  let listLock = false;

  function renderSubjectList() {
    subjList.textContent = "";
    subjects.forEach((s, i) => {
      const li = document.createElement("li");
      li.className = "card subj-row"; li.dataset.id = s.id; li.style.setProperty("--c", s.color); li.style.animationDelay = i * 40 + "ms";
      li.innerHTML = '<button type="button" class="sw" aria-label="Change color of ' + escH(s.name) + '"></button>' +
        '<span class="subj-n">' + escH(s.name) + '</span><button type="button" class="m-only subj-edit" aria-label="Change color of ' + escH(s.name) + '">Color</button><button type="button" class="btn ghost small subj-send verified-only" data-fx="ripple">Send homework</button><button type="button" class="btn ghost small subj-del" data-fx="ripple">Remove</button>';
      subjList.appendChild(li);
    });
  }
  const rowOf = e => { const li = e.target.closest(".subj-row"); return li ? subjects.find(s => s.id === li.dataset.id) : null; };
  function openColor(s, el) {
    const row = el.closest(".subj-row"), id = s.id;
    LumenPick.color(el, {
      title: s.name + " color", value: s.color, palette: PALETTE,
      change: hex => row.style.setProperty("--c", hex),            // only the dot follows while choosing
      done: hex => { const x = subjects.find(y => y.id === id); if (!x) return; x.color = hex; saveSubjects(); listLock = row.isConnected; renderSubjects(); listLock = false; applyAccent(); }
    });
  }
  subjList.addEventListener("click", e => {
    const s = rowOf(e); if (!s) return;
    const dot = e.target.closest(".sw, .subj-edit"); if (dot) { openColor(s, dot); return; }
    if (e.target.closest(".subj-send")) { H.openSend({ subject: s.name }); return; }
    if (e.target.closest(".subj-del")) deleteSubject(s.id);
  });
  $("#addSubjectBtn").addEventListener("click", () => H.pickSubjects());

  /* ============================================================
     PAPER PROGRESS: marks per paper, averages, improvement
     ============================================================ */
  const skey = n => String(n).trim().toLowerCase();
  const validPaper = p => p && typeof p.id === "string" && typeof p.subject === "string" && Number.isFinite(+p.score) && +p.max > 0 && /^\d{4}-\d{2}-\d{2}$/.test(p.date || "");
  const cleanPaper = p => ({ id: p.id, subject: canonName(p.subject).slice(0, 24), name: String(p.name || "").slice(0, 40), score: +p.score, max: +p.max, date: p.date, ts: +p.ts || 0 });
  let papers = (() => { const p = store.get("focus-papers", []); return Array.isArray(p) ? p.filter(validPaper).map(cleanPaper) : []; })();
  let ppFilter = "all", ppChart = null;
  const savePapers = () => { store.set("focus-papers", papers); H.onPapers(papers); };
  const pct = p => (p.score / p.max) * 100;
  const f1 = n => String(Math.round(n * 10) / 10);
  const dToday = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const byDate = list => list.slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.ts - b.ts);
  const mean = list => list.length ? list.reduce((a, p) => a + pct(p), 0) / list.length : 0;
  const subjColor = name => { const s = subjects.find(x => skey(x.name) === skey(name)); return s ? s.color : "#b4bac4"; };
  const lblDate = d => new Date(d + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const deltaPill = d => '<span class="dlt ' + (d >= 0 ? "up" : "down") + '">' + (d >= 0 ? "▲ +" : "▼ ") + f1(d) + "</span>";

  function renderPapers() {
    // subject select + date default
    const sel = $("#ppSubject"), cur = sel.value;
    sel.innerHTML = subjects.map(s => '<option value="' + escH(s.name) + '">' + escH(s.name) + "</option>").join("");
    if (subjects.some(s => s.name === cur)) sel.value = cur;

    const all = byDate(papers), n = all.length;
    const last = n ? pct(all[n - 1]) : 0, prevAvg = n > 1 ? mean(all.slice(0, -1)) : null;
    const card = (t, v, extra) => '<div class="stat card"><span>' + t + "</span><strong" + (v === "–" ? ' class="dim"' : "") + ">" + H.num(v) + (extra || "") + "</strong></div>";
    $("#ppStats").innerHTML =
      card("Average", n ? f1(mean(all)) + "%" : "–") +
      card("Best", n ? f1(Math.max(...all.map(pct))) + "%" : "–") +
      card("Latest", n ? f1(last) + "%" : "–") +
      card("Vs average",prevAvg === null ? "–" : (last - prevAvg >= 0 ? "+" : "") + f1(last - prevAvg) + " pts");

    // filter chips
    const names = subjects.map(s => s.name);
    all.forEach(p => { if (!names.some(x => skey(x) === skey(p.subject))) names.push(p.subject); });
    if (ppFilter !== "all" && !names.some(x => skey(x) === ppFilter)) ppFilter = "all";
    $("#ppChips").innerHTML = '<span class="chip' + (ppFilter === "all" ? " on" : "") + '" style="--c:var(--accent);--oc:var(--on-accent)"><button type="button" class="chip-main" data-k="all">All subjects</button></span>' +
      names.map(nm => { const c = subjColor(nm); return '<span class="chip' + (ppFilter === skey(nm) ? " on" : "") + '" style="--c:' + c + ";--oc:" + onColor(hexToRgb(c)) + '"><button type="button" class="chip-main" data-k="' + escH(skey(nm)) + '"><i class="chip-dot"></i>' + escH(nm) + "</button></span>"; }).join("");

    // per-subject summary
    const rows = names.map(nm => {
      const L = all.filter(p => skey(p.subject) === skey(nm)); if (!L.length) return "";
      const a = mean(L), lt = pct(L[L.length - 1]), c = subjColor(nm), pa = L.length > 1 ? mean(L.slice(0, -1)) : null;
      return '<li class="pp-row" style="--c:' + c + '"><span class="nm"><i class="pdot"></i>' + escH(nm) + ' <small>' + L.length + (L.length === 1 ? " paper" : " papers") + '</small></span>' +
        "<span><b>" + f1(a) + "%</b> avg · latest " + f1(lt) + "% · best " + f1(Math.max(...L.map(pct))) + "% " + (pa === null ? "" : deltaPill(lt - pa)) + "</span>" +
        '<span class="meter"><i style="width:' + Math.min(100, a) + "%;background:" + c + '"></i></span></li>';
    }).join("");
    $("#ppSubjects").innerHTML = rows || '<li class="empty">Your subject averages will show up here.</li>';

    // recent papers
    $("#ppList").innerHTML = all.length ? all.slice().reverse().slice(0, 12).map(p => '<li class="pp-row" style="--c:' + subjColor(p.subject) + '"><span class="nm"><i class="pdot"></i>' + escH(p.subject) + (p.name ? " · " + escH(p.name) : "") + " <small>" + lblDate(p.date) + "</small></span><span><b>" + f1(p.score) + "/" + f1(p.max) + "</b> · " + f1(pct(p)) + '% <button type="button" class="btn ghost small pp-del" data-id="' + escH(p.id) + '" data-fx="ripple">Delete</button></span></li>').join("") : '<li class="empty">No papers yet. Add your first marks above.</li>';
  }

  function drawPapers(animate) {
    const cv = $("#ppChart"), empty = $("#ppEmpty");
    if (ppChart) { ppChart.destroy(); ppChart = null; }
    const base = byDate(ppFilter === "all" ? papers : papers.filter(p => skey(p.subject) === ppFilter));
    empty.hidden = base.length > 0; cv.parentElement.hidden = base.length === 0;
    if (!base.length || typeof Chart === "undefined" || !cv.offsetParent) return;
    const css = getComputedStyle(document.documentElement), mu = css.getPropertyValue("--muted").trim(), ink = css.getPropertyValue("--ink").trim();
    const dates = [...new Set(base.map(p => p.date))], m = mean(base), flat = dates.map(() => +m.toFixed(1)), datasets = [];
    if (ppFilter === "all") {
      [...new Map(base.map(p => [skey(p.subject), p.subject])).values()].forEach(nm => {
        const L = base.filter(p => skey(p.subject) === skey(nm)), c = subjColor(nm);
        datasets.push({ label: nm, data: dates.map(d => { const x = L.filter(p => p.date === d); return x.length ? +mean(x).toFixed(1) : null; }), borderColor: c, backgroundColor: c, borderWidth: 2.5, tension: 0.3, pointRadius: 4, spanGaps: true });
      });
      datasets.push({ label: "Overall average", data: flat, borderColor: ink, borderDash: [6, 6], borderWidth: 1.5, pointRadius: 0 });
    } else {
      const c = subjColor(ppFilter), scores = dates.map(d => +mean(base.filter(p => p.date === d)).toFixed(1));
      let sum = 0, cnt = 0;
      const running = dates.map(d => { base.filter(p => p.date === d).forEach(p => { sum += pct(p); cnt++; }); return +(sum / cnt).toFixed(1); });
      datasets.push({ label: "Marks", data: scores, borderColor: c, backgroundColor: c, borderWidth: 3, tension: 0.3, pointRadius: 5, pointBackgroundColor: scores.map(s => s >= m ? "#6fbf97" : "#e29a9a"), pointBorderColor: c });
      datasets.push({ label: "Running average", data: running, borderColor: ink, borderWidth: 1.5, tension: 0.3, pointRadius: 0, borderColor: mu });
      datasets.push({ label: "Average", data: flat, borderColor: ink, borderDash: [6, 6], borderWidth: 1.5, pointRadius: 0 });
    }
    ppChart = new Chart(cv, { type: "line", data: { labels: dates.map(lblDate), datasets },
      options: { maintainAspectRatio: false, animation: animate ? { duration: 1400, easing: "easeOutQuart" } : false, interaction: { mode: "index", intersect: false },
        scales: { x: { ticks: { color: mu, maxTicksLimit: 8 }, grid: { display: false } }, y: { min: 0, max: 100, ticks: { color: mu, callback: v => v + "%" }, grid: { color: "rgba(128,128,128,.15)" } } },
        plugins: { legend: { position: "bottom", labels: { color: mu, usePointStyle: true, pointStyle: "circle", boxWidth: 6, boxHeight: 6, padding: 14, font: { size: 11 } } }, tooltip: { callbacks: { label: c => c.dataset.label + ": " + c.parsed.y + "%" } } } } });
  }

  $("#ppForm").addEventListener("submit", e => {
    e.preventDefault();
    const subject = $("#ppSubject").value, score = parseFloat($("#ppMarks").value), max = parseFloat($("#ppMax").value) || 100;
    if (!subject) return toast("Add a subject first");
    if (!Number.isFinite(score) || score < 0 || score > max) { shake($("#ppMarks")); return toast("Marks must be between 0 and " + f1(max)); }
    papers.push({ id: "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), subject, name: $("#ppName").value.trim().slice(0, 40), score, max, date: dToday(), ts: Date.now() });
    if (papers.length > 600) papers = byDate(papers).slice(-600);
    savePapers(); $("#ppMarks").value = ""; $("#ppName").value = ""; renderPapers(); drawPapers(true); toast("Paper added");
  });
  $("#ppList").addEventListener("click", e => {
    const b = e.target.closest(".pp-del"); if (!b) return;
    papers = papers.filter(p => p.id !== b.dataset.id); savePapers(); renderPapers(); drawPapers(true);
  });
  $("#ppChips").addEventListener("click", e => { const b = e.target.closest("[data-k]"); if (b) { ppFilter = b.dataset.k; renderPapers(); drawPapers(true); } });

  /* "New" badges disappear once the tab has been opened */
  const seen = store.get("focus-seen", {});
  $$(".tab .new").forEach(b => { if (seen[b.closest(".tab").dataset.tab]) b.remove(); });

  Object.assign(H, {
    getPapers: () => papers,
    applyPapers(list) {
      papers = (Array.isArray(list) ? list : []).filter(validPaper).map(cleanPaper);
      store.set("focus-papers", papers); renderPapers(); drawPapers(false);
    },
    afterSubjects() { if (!listLock) renderSubjectList(); renderPapers(); drawPapers(false); fillCdSubjects(); renderHomework(); renderSchedule(); },
    markSeen(name) { if (seen[name]) return; seen[name] = 1; store.set("focus-seen", seen); $$('.tab[data-tab="' + name + '"] .new, #mSeg [data-go="' + name + '"] .new').forEach(b => b.remove()); },
    drawPapers
  });
  H.ready = true;
  renderSubjectList(); renderPapers();

  /* ============================================================
     COUNTDOWN: exams and milestones (compact array in the profile)
     ============================================================ */
  const cdKey = n => String(n).trim().toLowerCase().replace(/[.~*\/\[\]]/g, "_").slice(0, 30);
  const ymd = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const dayStr = n => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d); };
  const validCd = c => c && typeof c.id === "string" && typeof c.name === "string" && /^\d{4}-\d{2}-\d{2}$/.test(c.date || "");
  const cleanCd = c => ({ id: c.id, name: c.name.slice(0, 50), date: c.date, time: /^\d{2}:\d{2}$/.test(c.time || "") ? c.time : "00:00", created: +c.created || Date.now(), subject: canonName(c.subject || "").slice(0, 24), pinned: !!c.pinned, main: !!c.main });
  const defaultCds = () => [{ id: "al2027", name: "2027 A/L Examination", date: "2027-08-03", time: "08:30", created: Date.now(), subject: "", pinned: true, main: true }];
  const normCds = list => {
    if (list.length && !list.some(c => c.main)) list[0].main = true;
    let seenMain = false; list.forEach(c => { if (c.main && seenMain) c.main = false; if (c.main) seenMain = true; });
    return list;
  };
  let cds = (() => { const raw = store.get("focus-countdowns", null); return normCds(Array.isArray(raw) ? raw.filter(validCd).map(cleanCd) : defaultCds()); })();
  // 2.3.2: the main countdown shows on the timer by default (once; unpinning it later is respected)
  if (!store.get("cd-pin-232", false)) { const m = cds.find(c => c.main); if (m) m.pinned = true; store.set("cd-pin-232", true); }
  store.set("focus-countdowns", cds);
  let cdEditing = null;
  const cdTarget = c => new Date(c.date + "T" + c.time + ":00").getTime();
  const cdSave = () => { store.set("focus-countdowns", cds); H.onCountdowns(cds); renderCountdown(); };
  const cdBadgeText = ms => { const d = Math.floor(ms / 864e5); const h = Math.max(0, Math.ceil(ms / 36e5)); return H.num(d >= 1 ? d + (d === 1 ? " day" : " days") : h + (h === 1 ? " hour" : " hours")); };
  const cdWhen = t => new Date(t).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
  const cdActions = (c, isMain) => '<div class="cd-actions">' +
    '<button type="button" class="btn' + (isMain ? "" : " ghost") + ' small cd-send" data-act="send" data-id="' + escH(c.id) + '" aria-label="Send ' + escH(c.name) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/></svg>Send' + (isMain ? " countdown" : "") + "</button>" +
    '<button type="button" class="btn ghost small" data-act="pin" data-id="' + escH(c.id) + '" aria-pressed="' + c.pinned + '">' + (c.pinned ? "Unpin from timer" : "Pin to timer") + "</button>" +
    (isMain ? "" : '<button type="button" class="btn ghost small" data-act="main" data-id="' + escH(c.id) + '">Make main</button>') +
    '<button type="button" class="btn ghost small" data-act="edit" data-id="' + escH(c.id) + '">Edit</button>' +
    '<button type="button" class="btn ghost small" data-act="del" data-id="' + escH(c.id) + '">Delete</button></div>';

  function cdPace(c, left) {
    if (left <= 0) return "";
    if (!H.signedIn()) return "Sign in and log some sessions to see your pace.";
    const D = H.getDays(), k = c.subject ? cdKey(c.subject) : null, val = x => !x ? 0 : k ? ((x.by || {})[k] || 0) : (x.total || 0);
    let week = 0; for (let i = 0; i < 7; i++) week += val(D[dayStr(i)]);
    const avg = week / 7 / 3600, since = ymd(new Date(c.created)); let done = 0;
    Object.keys(D).forEach(d => { if (d >= since) done += val(D[d]); });
    const tag = c.subject ? " on " + c.subject : "", logged = "You have logged " + f1(done / 3600) + " hrs" + tag + " since this goal was created.";
    if (avg <= 0) return "Log a few sessions and your pace will show up here. " + logged;
    return "At your current 7-day average (" + f1(avg) + " hrs/day" + tag + "), you will log " + Math.round(avg * left / 864e5) + " more focus hours before this date. " + logged;
  }

  function renderCountdown(animate) {
    const now = Date.now(), main = cds.find(c => c.main), hero = $("#cdHero");
    if (!main) hero.innerHTML = '<div class="empty">No countdown yet. Add your exam or a milestone below.</div>';
    else {
      const t = cdTarget(main), left = t - now, span = Math.max(1, t - main.created), pc = Math.min(100, Math.max(0, (now - main.created) / span * 100));
      const d = Math.floor(left / 864e5), h = Math.floor(left % 864e5 / 36e5), m = Math.floor(left % 36e5 / 6e4);
      hero.innerHTML = '<div class="cd-eyebrow">Main countdown' + (main.pinned ? " · pinned to timer" : "") + '</div><div class="cd-name">' + escH(main.name) + "</div>" +
        '<div class="cd-big' + (left > 0 ? "" : " over") + '">' + (left > 0 ? '<b class="cd-d"><span>' + d + "</span><small>" + (d === 1 ? "day" : "days") + '</small></b><b><span>' + h + "</span><small>" + (h === 1 ? "hour" : "hours") + "</small></b><b><span>" + m + "</span><small>min</small></b>" : "<b>Done</b>") + "</div>" +
        '<div class="cd-date">' + cdWhen(t) + (main.subject ? " · " + escH(main.subject) : "") + "</div>" +
        '<p class="cd-pace">' + escH(cdPace(main, left)) + "</p>" +
        '<div class="cd-bar"><i style="width:' + (animate ? 0 : pc) + '%"></i></div>' +
        '<div class="cd-meta"><span>' + f1(pc) + "% of the time has passed</span><span>Goal set " + lblDate(ymd(new Date(main.created))) + "</span></div>" + cdActions(main, true);
      if (animate) requestAnimationFrame(() => requestAnimationFrame(() => { const b = $(".cd-bar i", hero); if (b) b.style.width = pc + "%"; }));
    }
    const others = cds.filter(c => !c.main).sort((a, b) => cdTarget(a) - cdTarget(b));
    $("#cdList").innerHTML = others.length ? others.map(c => {
      const left = cdTarget(c) - now;
      return '<li class="cd-item"><div><b>' + escH(c.name) + '</b><div class="cd-sub">' + cdWhen(cdTarget(c)) + (c.subject ? ' <span class="pill">' + escH(c.subject) + "</span>" : "") + '</div></div><span class="dbadge">' + (left > 0 ? cdBadgeText(left) : "Done") + "</span>" + cdActions(c, false) + "</li>";
    }).join("") : '<li class="empty">Add smaller targets such as a term test or a past paper goal.</li>';
    // small badge above the timer clock
    // a quiet line on the timer: the soonest pinned countdown ("243 days · 2027 A/L Examination")
    const pin = cds.filter(c => c.pinned && cdTarget(c) > now).sort((a, b) => cdTarget(a) - cdTarget(b))[0], bd = $("#cdBadge");
    bd.hidden = !pin;
    if (pin) {
      const ms = cdTarget(pin) - now, d = Math.floor(ms / 864e5), h = Math.max(1, Math.ceil(ms / 36e5));
      const left = d >= 1 ? "<b>" + d + "</b> " + (d === 1 ? "day" : "days") : "<b>" + h + "</b> " + (h === 1 ? "hour" : "hours");
      bd.innerHTML = '<i class="cd-dot" aria-hidden="true"></i>' + left + '<span class="cd-sep">·</span><span class="cd-nm">' + escH(pin.name) + "</span>";
      bd.title = pin.name + ". Open Countdown";
      bd.setAttribute("aria-label", (d >= 1 ? d + " days" : h + " hours") + " until " + pin.name + ". Open Countdown");
    }
  }

  const cdForm = $("#cdForm");
  function fillCdSubjects() {
    const sel = $("#cdSubject"), cur = sel.value;
    sel.innerHTML = '<option value="">No linked subject</option>' + subjects.map(s => '<option value="' + escH(s.name) + '">' + escH(s.name) + "</option>").join("");
    sel.value = Array.from(sel.options).some(o => o.value === cur) ? cur : "";
  }
  function openCdForm(c) {
    cdEditing = c ? c.id : null; cdForm.hidden = false; fillCdSubjects();
    $("#cdFormTitle").textContent = c ? "Edit countdown" : "New countdown";
    $("#cdName").value = c ? c.name : ""; $("#cdDate").value = c ? c.date : ""; $("#cdTime").value = c ? c.time : "08:00"; $("#cdSubject").value = c ? c.subject : "";
    $("#cdName").focus(); cdForm.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  $("#cdNew").addEventListener("click", () => openCdForm(null));
  $("#cdCancel").addEventListener("click", () => { cdForm.hidden = true; cdEditing = null; });
  cdForm.addEventListener("submit", e => {
    e.preventDefault();
    const name = $("#cdName").value.trim().slice(0, 50), date = $("#cdDate").value, time = $("#cdTime").value || "00:00", subject = $("#cdSubject").value;
    if (!name) { shake($("#cdName")); return toast("Give the countdown a name"); }
    if (!date) { shake($("#cdDate")); return toast("Choose a date"); }
    if (cdEditing) { const c = cds.find(x => x.id === cdEditing); if (c) Object.assign(c, { name, date, time, subject }); }
    else cds.push({ id: "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, date, time, created: Date.now(), subject, pinned: false, main: cds.length === 0 });
    normCds(cds); cdForm.hidden = true; cdEditing = null; cdSave(); toast("Countdown saved");
  });
  $("#panel-countdown").addEventListener("click", async e => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    const c = cds.find(x => x.id === b.dataset.id); if (!c) return;
    if (b.dataset.act === "edit") return openCdForm(c);
    if (b.dataset.act === "send") return LumenSend.countdown({ name: c.name, at: cdTarget(c), created: c.created, when: cdWhen(cdTarget(c)) });
    if (b.dataset.act === "pin") c.pinned = !c.pinned;
    else if (b.dataset.act === "main") cds.forEach(x => { x.main = x === c; });
    else if (b.dataset.act === "del") { if (!await LumenPick.ask("Delete this countdown?")) return; cds = cds.filter(x => x.id !== c.id); normCds(cds); }
    cdSave();
  });
  $("#cdBadge").addEventListener("click", () => showTab("countdown"));
  setInterval(renderCountdown, 60000);   // once a minute is plenty

  /* ============================================================
     KEEP THE TIMER ALIVE with the screen off (best effort on the web):
     screen wake lock, a silent audio loop + media session (shows a
     timer notification with a live progress bar), and an alert when a
     Pomodoro block ends.
     ============================================================ */
  const bg = { wake: null, audio: null, poll: 0 };
  const silentWav = () => {
    const sr = 8000, n = sr * 2, buf = new ArrayBuffer(44 + n), v = new DataView(buf), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, "data"); v.setUint32(40, n, true);
    for (let i = 0; i < n; i++) v.setUint8(44 + i, 128 + Math.round(2 * Math.sin(i / 40)));   // far below anything audible
    return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
  };
  async function wakeLock() {
    try {
      if (prefs.awake && "wakeLock" in navigator && !bg.wake) { bg.wake = await navigator.wakeLock.request("screen"); bg.wake.addEventListener("release", () => { bg.wake = null; }); }
    } catch (e) { bg.wake = null; }
  }
  function sessionInfo() {
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession, pomo = timer.mode === "pomodoro";
    ms.metadata = new MediaMetadata({ title: (timer.isFocus() ? "Focusing" : "Break") + " · " + activeSubject().name, artist: "Lumen · " + (pomo ? "Pomodoro" : "Stopwatch"), album: "Study timer", artwork: [{ src: "lumen-app-icon-512.png", sizes: "512x512", type: "image/jpeg" }] });
    ms.playbackState = "playing";
    try {
      const el = timer.elapsed(), dur = pomo ? Math.max(1, timer.totalMs / 1000) : Math.max(4 * 3600, Math.ceil((el + 1800) / 3600) * 3600);
      ms.setPositionState({ duration: dur, playbackRate: 1, position: Math.min(el, dur) });
    } catch (e) { /* not supported here */ }
  }
  H.running = on => {
    if (on) {
      wakeLock();
      if (!bg.audio) { bg.audio = new Audio(silentWav()); bg.audio.loop = true; bg.audio.volume = 0.05; }
      bg.audio.play().catch(() => {});
      sessionInfo(); clearInterval(bg.poll); bg.poll = setInterval(sessionInfo, 20000);
      if ("Notification" in window && Notification.permission === "default") Notification.requestPermission().catch(() => {});
    } else {
      clearInterval(bg.poll); if (bg.audio) bg.audio.pause();
      if (bg.wake) { bg.wake.release().catch(() => {}); bg.wake = null; }
      if ("mediaSession" in navigator) { navigator.mediaSession.playbackState = "none"; navigator.mediaSession.metadata = null; }
    }
  };
  if ("mediaSession" in navigator) {
    try {
      const ms = navigator.mediaSession;
      ms.setActionHandler("pause", () => timer.pause());
      ms.setActionHandler("stop", () => timer.pause());
      ms.setActionHandler("play", () => H.beforeStart(() => timer.start()));
    } catch (e) { /* some browsers lack these actions */ }
  }
  document.addEventListener("visibilitychange", () => {   // back on screen: catch up straight away
    if (document.visibilityState !== "visible" || !timer.running) return;
    wakeLock(); if (bg.audio && bg.audio.paused) bg.audio.play().catch(() => {});
    timer.tick(); timer.paint(); sessionInfo();
  });
  ["pageshow", "focus"].forEach(ev => addEventListener(ev, () => { if (timer.running) { timer.tick(); timer.paint(); } }));
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) navigator.serviceWorker.register("sw.js").catch(() => {});
  H.notify = (title, body) => {
    try {
      if (!("Notification" in window) || Notification.permission !== "granted" || !("serviceWorker" in navigator)) return;
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      navigator.serviceWorker.ready.then(r => r.showNotification(title, { body, icon: "lumen-app-icon-512.png", badge: "lumen-app-icon-512.png", tag: "lumen-end", renotify: true })).catch(() => {});
    } catch (e) { /* ignore */ }
  };

  Object.assign(H, {
    getCountdowns: () => cds,
    /* A/L or O/L. The ready-made A/L exam countdown makes no sense for an O/L student, so it goes (only if untouched) and comes back at A/L. */
    setLevel(l) {
      examLevel = l === "ol" ? "ol" : "al"; store.set("focus-level", examLevel);
      if (document.documentElement.dataset.level !== examLevel) document.documentElement.dataset.level = examLevel;   // hides the Practicals at O/L
      if (examLevel === "ol" && document.documentElement.dataset.tab === "practicals") showTab("timer");
    },
    levelCountdown() {
      const d = defaultCds()[0], own = c => c.id === d.id && c.name === d.name;
      if (examLevel === "ol" && cds.some(own)) cds = normCds(cds.filter(c => !own(c)));
      else if (examLevel === "al" && !cds.length) cds = defaultCds();
      else return;
      cdSave();
    },
    applyCountdowns(list) {
      cds = normCds(list === null ? defaultCds() : (Array.isArray(list) ? list : []).filter(validCd).map(cleanCd));
      let pinned = false;
      if (!store.get("cd-pin-232-cloud", false)) { const m = cds.find(c => c.main); if (m && !m.pinned) { m.pinned = true; pinned = true; } store.set("cd-pin-232-cloud", true); }
      store.set("focus-countdowns", cds); renderCountdown();
      if (pinned) setTimeout(() => H.onCountdowns(cds), 0);
    },
    renderCountdown
  });
  fillCdSubjects(); renderCountdown();

  /* ============================================================
     HOMEWORK: per subject and lesson, as a checklist or plain text
     ============================================================ */
  const validHw = x => x && typeof x.id === "string" && typeof x.subject === "string" && typeof x.lesson === "string";
  const uid6 = () => Math.random().toString(36).slice(2, 8);
  const cleanHw = x => ({
    id: x.id, subject: canonName(x.subject).slice(0, 24), lesson: x.lesson.slice(0, 60), mode: x.mode === "text" ? "text" : "list",
    items: Array.isArray(x.items) ? x.items.filter(i => i && typeof i.text === "string").slice(0, 60).map(i => ({ id: String(i.id || uid6()), text: i.text.slice(0, 160), done: !!i.done })) : [],
    text: String(x.text || "").slice(0, 1500), done: !!x.done, due: /^\d{4}-\d{2}-\d{2}$/.test(x.due || "") ? x.due : "", created: +x.created || Date.now()
  });
  let hws = (() => { const r = store.get("focus-homework", []); return Array.isArray(r) ? r.filter(validHw).map(cleanHw) : []; })();
  let hwFilter = "all", hwMode = "list", hwJust = "";
  const hwSave = () => { store.set("focus-homework", hws); H.onHomework(hws); renderHomework(); };
  const hwDone = x => x.mode === "text" ? x.done : (x.items.length > 0 && x.items.every(i => i.done));
  const hwDue = due => {
    if (!due) return null;
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const n = Math.round((new Date(due + "T00:00:00") - t0) / 864e5);
    if (n < 0) return { t: "Overdue by " + (-n) + (n === -1 ? " day" : " days"), c: "over" };
    if (n === 0) return { t: "Due today", c: "soon" };
    if (n === 1) return { t: "Due tomorrow", c: "soon" };
    return { t: "Due in " + n + " days", c: n <= 3 ? "soon" : "" };
  };
  const hwOrder = (a, b) => (hwDone(a) - hwDone(b)) || ((a.due || "9999") < (b.due || "9999") ? -1 : (a.due || "9999") > (b.due || "9999") ? 1 : a.created - b.created);

  const HW_TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  function hwCard(x, c) {
    const done = hwDone(x), due = hwDue(x.due), id = escH(x.id);
    let body;
    if (x.mode === "text") {
      body = '<p class="hw-text">' + escH(x.text) + '</p><div class="task hw-it' + (x.done ? " d" : "") + (hwJust === x.id ? " just" : "") + '" data-act="tickText"><button type="button" class="ck" data-act="tickText" role="checkbox" aria-checked="' + x.done + '" aria-label="Mark as done">' + HW_TICK + '</button><span class="hw-tx">' + (x.done ? "Done" : "Mark as done") + "</span></div>";
    } else {
      const n = x.items.filter(i => i.done).length, pc = x.items.length ? Math.round(n / x.items.length * 100) : 0;
      body = '<div class="hw-bar"><i style="width:' + pc + '%"></i></div><small class="hw-prog">' + n + " of " + x.items.length + " done</small><ul class=\"hw-items\">" +
        x.items.map(i => '<li class="task hw-it' + (i.done ? " d" : "") + (hwJust === i.id ? " just" : "") + '" data-item="' + escH(i.id) + '" data-act="tick"><button type="button" class="ck" data-act="tick" role="checkbox" aria-checked="' + i.done + '" aria-label="' + (i.done ? "Mark not done: " : "Mark done: ") + escH(i.text) + '">' + HW_TICK + '</button><span class="hw-tx">' + escH(i.text) + '</span><button type="button" class="hw-rm" data-act="rm" aria-label="Remove item">✕</button></li>').join("") +
        '</ul><form class="hw-add"><input class="field" type="text" maxlength="160" placeholder="Add an item" aria-label="Add an item"><button type="submit" class="btn ghost small" data-fx="ripple">Add</button></form>';
    }
    return '<article class="card hw-card' + (done ? " done" : "") + '" style="--c:' + c + (hexOk(c) ? ";--oc:" + onColor(hexToRgb(c)) : "") + '" data-id="' + id + '"><div class="hw-top"><div class="hw-title"><b>' + escH(x.lesson) + "</b>" +
      (due && !done ? '<span class="hw-due ' + due.c + '">' + due.t + "</span>" : done ? '<span class="hw-due">Done</span>' : "") + '</div><div class="hw-btns"><button type="button" class="btn ghost small verified-only" data-act="send" data-fx="ripple">Send</button><button type="button" class="btn ghost small" data-act="del" data-fx="ripple">Delete</button></div></div>' + body + "</article>";
  }

  function renderHomework() {
    const sel = $("#hwSubject"), cur = sel.value;
    sel.innerHTML = subjects.map(s => '<option value="' + escH(s.name) + '">' + escH(s.name) + "</option>").join("");
    if (subjects.some(s => s.name === cur)) sel.value = cur;
    const names = subjects.map(s => s.name);
    hws.forEach(x => { if (!names.some(n => skey(n) === skey(x.subject))) names.push(x.subject); });
    if (hwFilter !== "all" && !names.some(n => skey(n) === hwFilter)) hwFilter = "all";
    $("#hwChips").innerHTML = '<span class="chip' + (hwFilter === "all" ? " on" : "") + '" style="--c:var(--accent);--oc:var(--on-accent)"><button type="button" class="chip-main" data-k="all">All subjects</button></span>' +
      names.map(nm => { const c = subjColor(nm); return '<span class="chip' + (hwFilter === skey(nm) ? " on" : "") + '" style="--c:' + c + ";--oc:" + onColor(hexToRgb(c)) + '"><button type="button" class="chip-main" data-k="' + escH(skey(nm)) + '"><i class="chip-dot"></i>' + escH(nm) + "</button></span>"; }).join("");
    let html = "", pending = 0, overdue = 0;
    names.forEach(nm => {
      if (hwFilter !== "all" && hwFilter !== skey(nm)) return;
      const L = hws.filter(x => skey(x.subject) === skey(nm)).sort(hwOrder);
      if (!L.length) return;
      const open = L.filter(x => !hwDone(x)), c = subjColor(nm);
      pending += open.length; overdue += open.filter(x => { const d = hwDue(x.due); return d && d.c === "over"; }).length;
      html += '<section class="hw-group" style="--c:' + c + '"><h3 class="hw-gh"><i></i>' + escH(nm) + " <small>" + (open.length ? open.length + " to do" : "all done") + "</small></h3>" + L.map(x => hwCard(x, c)).join("") + "</section>";
    });
    $("#hwList").innerHTML = html; hwJust = "";
    $("#hwEmpty").hidden = !!html;
    $("#hwSum").textContent = pending ? pending + (pending === 1 ? " lesson" : " lessons") + " to do" + (overdue ? " · " + overdue + " overdue" : "") : "Nothing to do. Add homework when your teacher sets some.";
  }

  const hwPlace = () => { $("#hwBody").placeholder = hwMode === "list" ? "One item per line, for example:\nExercise 4A, questions 1 to 10\nRead the notes on page 32" : "Write the homework in your own words"; };
  $$("#hwMode button").forEach(b => b.addEventListener("click", () => { hwMode = b.dataset.m; $$("#hwMode button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); hwPlace(); }));
  $("#hwNew").addEventListener("click", () => { const f = $("#hwForm"); f.hidden = !f.hidden; if (!f.hidden) { renderHomework(); hwPlace(); $("#hwLesson").focus(); } });
  $("#hwCancel").addEventListener("click", () => { $("#hwForm").hidden = true; });
  $("#hwForm").addEventListener("submit", e => {
    e.preventDefault();
    const subject = $("#hwSubject").value, lesson = $("#hwLesson").value.trim(), body = $("#hwBody").value.trim(), due = $("#hwDue").value;
    if (!subject) return toast("Add a subject first");
    if (!lesson) { shake($("#hwLesson")); return toast("Add the lesson or topic"); }
    if (!body) { shake($("#hwBody")); return toast("Write the homework first"); }
    const x = { id: "h" + Date.now().toString(36) + uid6(), subject, lesson, mode: hwMode, items: [], text: "", done: false, due, created: Date.now() };
    if (hwMode === "list") {
      x.items = body.split(/\n+/).map(s => s.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim()).filter(Boolean).slice(0, 60).map(t => ({ id: uid6(), text: t.slice(0, 160), done: false }));
      if (!x.items.length) return toast("Add at least one item");
    } else x.text = body.slice(0, 1500);
    hws.push(x); $("#hwLesson").value = ""; $("#hwBody").value = ""; $("#hwDue").value = ""; $("#hwForm").hidden = true;
    hwSave(); toast("Homework added");
  });
  $("#hwChips").addEventListener("click", e => { const b = e.target.closest("[data-k]"); if (b) { hwFilter = b.dataset.k; renderHomework(); } });
  $("#hwList").addEventListener("click", async e => {
    const act = e.target.closest("[data-act]"); if (!act) return;
    const card = act.closest(".hw-card"), x = card && hws.find(h => h.id === card.dataset.id); if (!x) return;
    const row = act.closest("[data-item]"), it = row && x.items.find(i => i.id === row.dataset.item);
    const wasDone = hwDone(x);
    if (act.dataset.act === "tick" && it) { it.done = !it.done; hwJust = it.id; }
    else if (act.dataset.act === "tickText") { x.done = !x.done; hwJust = x.id; }
    else if (act.dataset.act === "rm" && it) x.items = x.items.filter(i => i !== it);
    else if (act.dataset.act === "send") { H.openSend({ id: x.id }); return; }
    else if (act.dataset.act === "del") { if (!await LumenPick.ask("Delete this homework?")) return; hws = hws.filter(h => h.id !== x.id); }
    else return;
    hwSave();
    if (!wasDone && hwDone(x)) {                                      // the whole lesson is finished
      toast(x.lesson + " · all done");
      const r = act.getBoundingClientRect(); if (H.burst) H.burst(r.left + r.width / 2, r.top + r.height / 2, 14, 1);
      if (navigator.vibrate) navigator.vibrate(18);
    }
  });
  $("#hwList").addEventListener("submit", e => {
    if (!e.target.classList.contains("hw-add")) return;
    e.preventDefault();
    const card = e.target.closest(".hw-card"), x = card && hws.find(h => h.id === card.dataset.id), v = $("input", e.target).value.trim();
    if (!x || !v) return;
    const it = { id: uid6(), text: v.slice(0, 160), done: false }; x.items.push(it); hwSave();
  });

  Object.assign(H, {
    getHomework: () => hws,
    addHomework(hw, subjectName) {
      hws.push(cleanHw({ id: "h" + Date.now().toString(36) + uid6(), subject: subjectName, lesson: hw.lesson, mode: hw.mode, items: (hw.items || []).map(i => ({ id: uid6(), text: i.text, done: false })), text: hw.text, done: false, due: hw.due || "", created: Date.now() }));
      hwSave();
    },
    applyHomework(list) { hws = (Array.isArray(list) ? list : []).filter(validHw).map(cleanHw); store.set("focus-homework", hws); renderHomework(); },
    renderHomework
  });
  const hwSeenInit = () => $$("#mSeg .new").forEach(b => { const g = b.closest("[data-go]"); if (g && seen[g.dataset.go]) b.remove(); });
  renderHomework(); hwPlace();

  /* ============================================================
     SCHEDULE: day timeline, weekly routine, planned vs logged
     ============================================================ */
  const SC0 = 5, SC1 = 23, HH = 56;                      // timeline runs 5 AM to 11 PM, 56px per hour
  const TIME_RE = /^\d{2}:\d{2}$/, DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const toMin = t => { const p = String(t).split(":"); return (+p[0]) * 60 + (+p[1]); };
  const toTime = m => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  const hourLbl = h => (h % 12 || 12) + (h < 12 ? " AM" : " PM");
  const fmtM = m => m >= 60 ? Math.floor(m / 60) + "h" + (m % 60 ? " " + (m % 60) + "m" : "") : Math.round(m) + "m";
  const dowOf = ds => (new Date(ds + "T00:00:00").getDay() + 6) % 7;            // Monday = 0
  const DOWS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const validBlock = b => b && typeof b.id === "string" && DATE_RE.test(b.date || "") && TIME_RE.test(b.start || "") && TIME_RE.test(b.end || "") && toMin(b.end) > toMin(b.start);
  const cleanBlock = b => ({ id: b.id, date: b.date, start: b.start, end: b.end, subject: canonName(b.subject || "").slice(0, 24), title: String(b.title || "").slice(0, 60),
    link: { type: b.link && ["task", "homework"].includes(b.link.type) ? b.link.type : "", ref: String((b.link && b.link.ref) || "").slice(0, 40), text: String((b.link && b.link.text) || "").slice(0, 80) } });
  const validRt = r => r && typeof r.id === "string" && Number.isInteger(r.dow) && r.dow >= 0 && r.dow <= 6 && TIME_RE.test(r.start || "") && TIME_RE.test(r.end || "") && toMin(r.end) > toMin(r.start);
  const cleanRt = r => ({ id: r.id, dow: r.dow, start: r.start, end: r.end, label: String(r.label || "").slice(0, 40), subject: canonName(r.subject || "").slice(0, 24), kind: ["school", "class", "study", "other"].includes(r.kind) ? r.kind : "other" });
  const cleanSc = o => { o = o && typeof o === "object" ? o : {}; return { blocks: (Array.isArray(o.blocks) ? o.blocks : []).filter(validBlock).map(cleanBlock).slice(-400), routine: (Array.isArray(o.routine) ? o.routine : []).filter(validRt).map(cleanRt).slice(0, 80) }; };
  let sc = cleanSc(store.get("focus-schedule", null));
  let scDate = ymd(new Date()), scView = "day", scEditId = null, rtEditId = null, rtDays = new Set();
  const scHide = new Set(); let scMonth = null, scSynced = "";
  const scSave = () => {
    const cut = dayStr(60); sc.blocks = sc.blocks.filter(b => b.date >= cut);
    store.set("focus-schedule", sc); H.onSchedule(sc); renderSchedule();
  };
  const sKey = n => cdKey(n);
  const subjByName = n => subjects.find(s => sKey(s.name) === sKey(n));
  const linkLabel = b => b.link.type === "task" ? ((tasks.find(t => String(t.id) === b.link.ref) || {}).text || "") : b.link.type === "homework" ? ((hws.find(x => x.id === b.link.ref) || {}).lesson || "") : "";

  function fillScSelects() {
    const opt = s => '<option value="' + escH(s.name) + '">' + escH(s.name) + "</option>";
    [["#scSubject", ""], ["#rtSubject", '<option value="">No subject</option>']].forEach(([sel, first]) => {
      const el = $(sel), cur = el.value; el.innerHTML = first + subjects.map(opt).join("");
      if (Array.from(el.options).some(o => o.value === cur)) el.value = cur;
    });
    const l = $("#scLink"), cur = l.value;
    l.innerHTML = '<option value="">No task attached</option>' +
      '<optgroup label="Tasks">' + tasks.filter(t => !t.done).map(t => '<option value="task:' + escH(String(t.id)) + '">' + escH(t.text) + "</option>").join("") + "</optgroup>" +
      '<optgroup label="Homework">' + hws.filter(x => !hwDone(x)).map(x => '<option value="homework:' + escH(x.id) + '">' + escH(x.subject + " · " + x.lesson) + "</option>").join("") + "</optgroup>";
    if (Array.from(l.options).some(o => o.value === cur)) l.value = cur;
  }

  function lanesOf(list) {
    const out = []; let cluster = [], end = 0;
    const flush = () => { const n = Math.max(1, ...cluster.map(c => c.lane + 1)); cluster.forEach(c => { c.n = n; }); out.push(...cluster); cluster = []; };
    list.forEach(b => {
      const s = toMin(b.start), e = toMin(b.end);
      if (cluster.length && s >= end) flush();
      const used = cluster.filter(c => toMin(c.b.end) > s).map(c => c.lane); let lane = 0; while (used.includes(lane)) lane++;
      cluster.push({ b, lane, n: 1 }); end = Math.max(end, e);
    });
    if (cluster.length) flush();
    return out;
  }
  function cascade(id) {   // when a block grows or moves, push later blocks out of the way
    const me0 = sc.blocks.find(x => x.id === id); if (!me0) return;
    const day = sc.blocks.filter(b => b.date === me0.date).sort((a, b) => toMin(a.start) - toMin(b.start) || toMin(a.end) - toMin(b.end));
    const i = day.findIndex(b => b.id === id); let end = toMin(day[i].end);
    for (let j = i + 1; j < day.length; j++) {
      const b = day[j], s = toMin(b.start), e = toMin(b.end);
      if (s < end) { const d = end - s, ns = Math.min(s + d, SC1 * 60 - 15), ne = Math.max(Math.min(e + d, SC1 * 60), ns + 15); b.start = toTime(ns); b.end = toTime(ne); }
      end = Math.max(end, toMin(b.end));
    }
  }

  function blockHtml(c) {
    const b = c.b, s = toMin(b.start), e = toMin(b.end), sj = subjByName(b.subject), col = sj ? sj.color : "#b4bac4", att = linkLabel(b);
    const top = (s - SC0 * 60) / 60 * HH, hgt = Math.max(24, (e - s) / 60 * HH - 2), past = scDate === ymd(new Date()) && e <= nowMin();
    return '<div class="sc-b' + (past ? " past" : "") + '" data-id="' + escH(b.id) + '" style="--c:' + col + ";top:" + top + "px;height:" + hgt + "px;left:calc(58px + (100% - 66px) * " + c.lane + " / " + c.n + ");width:calc((100% - 66px) / " + c.n + ' - 4px)">' +
      '<div class="sc-grip" data-drag title="Drag to move"></div><div class="sc-main"><b>' + escH(b.title || b.subject) + '</b><small class="sc-t">' + b.start + " – " + b.end + "</small>" +
      (b.title ? "<small>" + escH(b.subject) + "</small>" : "") + (att || b.link.text ? '<small class="sc-att">' + escH(att || b.link.text) + "</small>" : "") + '</div><div class="sc-resize" data-resize title="Drag to resize"></div></div>';
  }
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

  function drawDay() {
    const cv = $("#scCanvas"), box = $("#scTimeline"), keep = box.scrollTop;
    const blocks = sc.blocks.filter(b => b.date === scDate && !scHide.has(sKey(b.subject))).sort((a, b) => toMin(a.start) - toMin(b.start) || toMin(a.end) - toMin(b.end));
    cv.style.height = (SC1 - SC0) * HH + 20 + "px";
    let html = "";
    for (let h = SC0; h <= SC1; h++) html += '<div class="sc-hr" style="top:' + (h - SC0) * HH + 'px"><span>' + hourLbl(h) + "</span></div>";
    sc.routine.filter(r => r.dow === dowOf(scDate)).forEach(r => {
      const s = Math.max(SC0 * 60, toMin(r.start)), e = Math.min(SC1 * 60, toMin(r.end)); if (e <= s) return;
      const sj = r.subject && subjByName(r.subject);
      html += '<div class="sc-band" style="top:' + (s - SC0 * 60) / 60 * HH + "px;height:" + (e - s) / 60 * HH + "px;--c:" + (sj ? sj.color : "var(--muted)") + '"><span>' + escH(r.label || r.kind) + " · " + r.start + "–" + r.end + "</span></div>";
    });
    html += lanesOf(blocks).map(blockHtml).join("");
    html += '<div class="sc-now" id="scNowLine" hidden><i></i></div>';
    cv.innerHTML = html; box.scrollTop = keep; updateNow();
    $("#scPva").innerHTML = pvaHtml();
  }
  function updateNow() {
    const n = nowMin(), inRange = n >= SC0 * 60 && n <= SC1 * 60;
    $$(".wk-now").forEach(w => { w.hidden = !inRange; if (inRange) w.style.top = (n - SC0 * 60) / 60 * HH + "px"; });
    const el = $("#scNowLine"); if (!el) return;
    const on = scDate === ymd(new Date()) && inRange;
    el.hidden = !on; if (on) el.style.top = (n - SC0 * 60) / 60 * HH + "px";
  }
  setInterval(() => { if ($("#panel-schedule") && !$("#panel-schedule").hidden && scView !== "routine") updateNow(); }, 30000);

  function pvaHtml() {
    const D = H.getDays(), by = (D[scDate] && D[scDate].by) || {}, plan = {};
    sc.blocks.filter(b => b.date === scDate).forEach(b => { const k = sKey(b.subject); (plan[k] = plan[k] || { name: b.subject, min: 0 }).min += toMin(b.end) - toMin(b.start); });
    const logged = k => Math.round(((by[k] || 0) + (k === "combined mathematics" ? by.mathematics || 0 : 0)) / 60);
    const keys = [...new Set(Object.keys(plan).concat(Object.keys(by).filter(k => k !== "mathematics" && logged(k) > 0)))];
    if (!keys.length) return '<p class="empty">Plan a block above and your logged time will be compared here.</p>';
    let tp = 0, tl = 0;
    const rows = keys.map(k => {
      const sj = subjects.find(s => sKey(s.name) === k), name = plan[k] ? plan[k].name : (sj ? sj.name : k), p = plan[k] ? plan[k].min : 0, l = logged(k), mx = Math.max(p, l, 1), col = sj ? sj.color : "#b4bac4";
      tp += p; tl += Math.min(l, p || l);
      return '<li class="pv-row" style="--c:' + col + '"><div class="pv-h"><b>' + escH(name) + "</b><span>" + (p ? "Planned " + fmtM(p) + " · " : "Unplanned · ") + "Logged " + fmtM(l) + (p && l > p ? " (+" + fmtM(l - p) + ")" : "") + '</span></div><div class="pv-bars"><i class="pv-plan" style="width:' + p / mx * 100 + '%"></i><i class="pv-act" style="width:' + l / mx * 100 + '%"></i></div></li>';
    }).join("");
    const planned = Object.values(plan).reduce((a, x) => a + x.min, 0);
    const msg = planned && scDate <= ymd(new Date()) ? '<p class="note pv-sum">You logged ' + Math.round(tl / planned * 100) + "% of what you planned for this day.</p>" : "";
    return msg + '<ul class="pv-list">' + rows + "</ul>";
  }

  /* --- week routine --- */
  function drawWeek() {
    $("#scWeekGrid").innerHTML = DOWS.map((d, i) => {
      const items = sc.routine.filter(r => r.dow === i).sort((a, b) => toMin(a.start) - toMin(b.start));
      return '<section class="card sc-dayc"><h3>' + d + "</h3>" + (items.length ? "<ul>" + items.map(r => { const sj = r.subject && subjByName(r.subject); return '<li class="sc-rt" data-id="' + escH(r.id) + '" style="--c:' + (sj ? sj.color : "var(--muted)") + '"><b>' + r.start + " – " + r.end + "</b><span>" + escH(r.label || r.kind) + (r.subject ? " · " + escH(r.subject) : "") + "</span></li>"; }).join("") + "</ul>" : '<p class="empty">Free</p>') + "</section>";
    }).join("");
  }

  const wkStart = ds => { const d = new Date(ds + "T00:00:00"); d.setDate(d.getDate() - dowOf(ds)); return d; };
  const wkDates = ds => { const w = wkStart(ds); return DOWS.map((_, i) => { const d = new Date(w); d.setDate(d.getDate() + i); return ymd(d); }); };
  const blkCol = b => { const sj = subjByName(b.subject); return sj ? sj.color : "#b4bac4"; };

  function drawMini() {
    if (!scMonth || scSynced !== scDate.slice(0, 7)) { scMonth = { y: +scDate.slice(0, 4), m: +scDate.slice(5, 7) - 1 }; scSynced = scDate.slice(0, 7); }
    $("#mcLbl").textContent = new Date(scMonth.y, scMonth.m, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
    const first = new Date(scMonth.y, scMonth.m, 1), lead = (first.getDay() + 6) % 7, today = ymd(new Date()), wk = wkDates(scDate);
    const has = new Set(sc.blocks.map(b => b.date)); let html = "";
    for (let i = 0; i < 42; i++) {
      const d = new Date(scMonth.y, scMonth.m, 1 - lead + i), ds = ymd(d), out = d.getMonth() !== scMonth.m;
      if (i >= 35 && out) break;
      html += '<button type="button" class="mc' + (out ? " out" : "") + (ds === today ? " today" : "") + (ds === scDate ? " sel" : "") + (wk.includes(ds) && ds !== scDate && ds !== today ? " inwk" : "") + (has.has(ds) ? " has" : "") + '" data-d="' + ds + '" aria-label="' + ds + '">' + d.getDate() + "</button>";
    }
    $("#mcGrid").innerHTML = html;
  }
  function drawFilter() {
    const wk = wkDates(scDate);
    $("#scFilter").innerHTML = subjects.length ? subjects.map(sj => {
      const k = sKey(sj.name), n = sc.blocks.filter(b => wk.includes(b.date) && sKey(b.subject) === k).length;
      return '<li><label class="sc-f" style="--c:' + sj.color + '"><input type="checkbox" data-k="' + escH(k) + '"' + (scHide.has(k) ? "" : " checked") + '><span class="sc-fbox" aria-hidden="true"></span><span class="sc-ft"><b>' + escH(sj.name) + "</b><small>" + n + (n === 1 ? " block" : " blocks") + " this week</small></span></label></li>";
    }).join("") : '<li class="empty">Add a subject first.</li>';
  }
  function drawStats() {
    const today = ymd(new Date()), n = nowMin(), day = sc.blocks.filter(b => b.date === scDate);
    const done = day.filter(b => scDate < today || (scDate === today && toMin(b.end) <= n)).length;
    const D = H.getDays(), lg = Math.round((((D[scDate] && D[scDate].total) || 0)) / 60);
    $("#scTodayH").textContent = (scDate === today ? "Today" : new Date(scDate + "T00:00:00").toLocaleDateString("en-GB", { weekday: "long" })) + " · " + new Date(scDate + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    $("#scStats").innerHTML = '<div><b>' + day.length + "</b><small>Planned</small></div><div><b class=\"ok\">" + done + "</b><small>Done</small></div><div><b>" + H.num(fmtM(lg)) + "</b><small>Logged</small></div>";
    const slots = sc.routine.filter(r => r.dow === dowOf(scDate) && r.kind === "study" && !day.some(b => b.start === r.start && b.end === r.end)).length;
    const dn = new Date(scDate + "T00:00:00").toLocaleDateString("en-GB", { weekday: "long" });
    $("#scAssistTxt").textContent = slots ? "Your routine has " + slots + " self-study " + (slots === 1 ? "slot" : "slots") + " on " + dn + " that " + (slots === 1 ? "isn't" : "aren't") + " on your plan yet." :
      sc.routine.some(r => r.dow === dowOf(scDate) && r.kind === "study") ? "Your plan for " + dn + " already matches your routine." : "Add self-study items to your routine and Lumen can fill " + dn + " for you.";
  }

  function wkBlock(c, ds) {
    const b = c.b, s0 = toMin(b.start), e0 = toMin(b.end), top = (s0 - SC0 * 60) / 60 * HH + 1, hgt = Math.max(22, (e0 - s0) / 60 * HH - 3);
    const past = ds < ymd(new Date()) || (ds === ymd(new Date()) && e0 <= nowMin()), att = linkLabel(b) || b.link.text;
    return '<div class="wk-b' + (past ? " past" : "") + '" data-id="' + escH(b.id) + '" data-date="' + ds + '" style="--c:' + blkCol(b) + ";top:" + top + "px;height:" + hgt + "px;left:calc(4px + (100% - 8px) * " + c.lane + " / " + c.n + ");width:calc((100% - 8px) / " + c.n + ' - 3px)"><small class="t">' + b.start + "–" + b.end + "</small><b>" + escH(b.title || b.subject) + "</b><small>" + escH(b.title ? b.subject : (att || "")) + (b.title && att ? " · " + escH(att) : "") + "</small></div>";
  }
  function drawWeekGrid() {
    const dates = wkDates(scDate), today = ymd(new Date()), keep = $("#scWkScroll").scrollTop;
    let head = '<div class="wk-corner"></div>';
    dates.forEach((ds, i) => { head += '<button type="button" class="wk-h' + (ds === today ? " today" : "") + (ds === scDate ? " sel" : "") + '" data-d="' + ds + '"><small>' + DOWS[i] + "</small><b>" + +ds.slice(8) + "</b></button>"; });
    let gut = ""; for (let h = SC0; h <= SC1; h++) gut += '<span style="top:' + (h - SC0) * HH + 'px">' + hourLbl(h) + "</span>";
    let cols = "";
    dates.forEach((ds, i) => {
      const blocks = sc.blocks.filter(b => b.date === ds && !scHide.has(sKey(b.subject))).sort((a, b) => toMin(a.start) - toMin(b.start) || toMin(a.end) - toMin(b.end));
      let inner = sc.routine.filter(r => r.dow === i).map(r => {
        const a0 = Math.max(SC0 * 60, toMin(r.start)), a1 = Math.min(SC1 * 60, toMin(r.end)); if (a1 <= a0) return "";
        const sj = r.subject && subjByName(r.subject);
        return '<div class="wk-band" style="top:' + (a0 - SC0 * 60) / 60 * HH + "px;height:" + (a1 - a0) / 60 * HH + "px;--c:" + (sj ? sj.color : "var(--muted)") + '"><span>' + escH(r.label || r.kind) + "</span></div>";
      }).join("");
      inner += lanesOf(blocks).map(c => wkBlock(c, ds)).join("");
      if (ds === today) inner += '<div class="sc-now wk-now" hidden><i></i></div>';
      cols += '<div class="wk-col' + (ds === today ? " today" : "") + (ds === scDate ? " sel" : "") + '" data-d="' + ds + '">' + inner + "</div>";
    });
    $("#scWkIn").innerHTML = '<div class="wk-head">' + head + '</div><div class="wk-body" style="height:' + ((SC1 - SC0) * HH + 20) + 'px"><div class="wk-gut">' + gut + "</div>" + cols + "</div>";
    $("#scWkScroll").scrollTop = keep; updateNow();
  }

  function renderSchedule() {
    const today = ymd(new Date()), d0 = new Date(scDate + "T00:00:00"), dates = wkDates(scDate), w0 = new Date(dates[0] + "T00:00:00"), w1 = new Date(dates[6] + "T00:00:00");
    const f = (d, o) => d.toLocaleDateString("en-GB", o);
    $("#scDateLbl").textContent = scView === "week"
      ? f(w0, { day: "numeric", month: "short" }) + " – " + f(w1, { day: "numeric", month: "short", year: "numeric" })
      : f(d0, { weekday: "short", day: "numeric", month: "short" }) + (scDate === today ? " · Today" : "");
    const nWeek = sc.blocks.filter(b => dates.includes(b.date)).length;
    $("#scSub").textContent = "Week of " + f(w0, { day: "numeric", month: "short" }) + " · " + nWeek + (nWeek === 1 ? " block" : " blocks") + " planned";
    $$("#scView button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === scView)));
    $("#scDay").hidden = scView !== "day"; $("#scWk").hidden = scView !== "week"; $("#scWeek").hidden = scView !== "routine";
    ["#scNav", "#scToday", "#scAdd"].forEach(q => { $(q).hidden = scView === "routine"; });
    fillScSelects(); drawMini(); drawFilter(); drawStats();
    if (scView === "day") drawDay(); else if (scView === "week") drawWeekGrid(); else drawWeek();
  }
  $$("#scView button").forEach(b => b.addEventListener("click", () => { scView = b.dataset.v; $("#scForm").hidden = true; $("#rtForm").hidden = true; renderSchedule(); }));
  const shiftDay = n => { const d = new Date(scDate + "T00:00:00"); d.setDate(d.getDate() + n * (scView === "week" ? 7 : 1)); scDate = ymd(d); $("#scForm").hidden = true; renderSchedule(); };
  $("#scPrev").addEventListener("click", () => shiftDay(-1)); $("#scNext").addEventListener("click", () => shiftDay(1));
  $("#scToday").addEventListener("click", () => {
    scDate = ymd(new Date()); renderSchedule(); const n = nowMin(), y = Math.max(0, (n - SC0 * 60) / 60 * HH - 120);
    if (scView === "day") $("#scTimeline").scrollTop = y; else $("#scWkScroll").scrollTop = y;
  });
  $("#mcPrev").addEventListener("click", () => { scMonth.m--; if (scMonth.m < 0) { scMonth.m = 11; scMonth.y--; } scSynced = scMonth.y + "-" + String(scMonth.m + 1).padStart(2, "0"); drawMini(); });
  $("#mcNext").addEventListener("click", () => { scMonth.m++; if (scMonth.m > 11) { scMonth.m = 0; scMonth.y++; } scSynced = scMonth.y + "-" + String(scMonth.m + 1).padStart(2, "0"); drawMini(); });
  $("#mcGrid").addEventListener("click", e => { const b = e.target.closest("[data-d]"); if (!b) return; scDate = b.dataset.d; $("#scForm").hidden = true; renderSchedule(); });
  $("#scFilter").addEventListener("change", e => { const k = e.target.dataset.k; if (!k) return; if (e.target.checked) scHide.delete(k); else scHide.add(k); renderSchedule(); });
  $("#scWkIn").addEventListener("click", e => {
    const hd = e.target.closest(".wk-h"); if (hd) { scDate = hd.dataset.d; scView = "day"; $("#scForm").hidden = true; renderSchedule(); return; }
    const bl = e.target.closest(".wk-b"); if (bl) { scDate = bl.dataset.date; renderSchedule(); return openBlock(bl.dataset.id); }
    const col = e.target.closest(".wk-col"); if (!col || e.target.closest(".wk-band")) return;
    const y = e.clientY - col.getBoundingClientRect().top; scDate = col.dataset.d; renderSchedule();
    openBlock(null, { start: Math.min(SC1 * 60 - 30, Math.max(SC0 * 60, SC0 * 60 + Math.floor(y / HH * 2) * 30)) });
  });

  /* --- block form --- */
  function openBlock(id, preset) {
    const b = id ? sc.blocks.find(x => x.id === id) : null; scEditId = b ? b.id : null;
    fillScSelects(); $("#scForm").hidden = false; $("#scFormTitle").textContent = b ? "Edit block" : "New block";
    const n = nowMin(), s0 = preset ? preset.start : scDate === ymd(new Date()) ? Math.min(SC1 * 60 - 60, Math.max(SC0 * 60, Math.ceil(n / 30) * 30)) : 9 * 60;
    if (b) $("#scSubject").value = b.subject; else if (!$("#scSubject").value && subjects[0]) $("#scSubject").value = subjects[0].name;
    $("#scTitle").value = b ? b.title : ""; $("#scStart").value = b ? b.start : toTime(s0); $("#scEnd").value = b ? b.end : toTime(Math.min(SC1 * 60, s0 + 60));
    $("#scLink").value = b && b.link.type ? b.link.type + ":" + b.link.ref : ""; $("#scGoal").value = b ? b.link.text : "";
    $("#scDel").hidden = !b; $("#scStartNow").hidden = !(b && scDate === ymd(new Date()) && toMin(b.end) > n);
    $("#scForm").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  $("#scAdd").addEventListener("click", () => openBlock(null));
  $("#scAssistAdd").addEventListener("click", () => openBlock(null));
  $("#scCancel").addEventListener("click", () => { $("#scForm").hidden = true; scEditId = null; });
  $("#scForm").addEventListener("submit", e => {
    e.preventDefault();
    const subject = $("#scSubject").value, s = toMin($("#scStart").value || "00:00"), en = toMin($("#scEnd").value || "00:00");
    if (!subject) return toast("Add a subject first");
    if (!$("#scStart").value || !$("#scEnd").value || en <= s) { shake($("#scEnd")); return toast("The end time must be after the start time"); }
    if (s < SC0 * 60 || en > SC1 * 60) return toast("Blocks must sit between 5:00 AM and 11:00 PM");
    const lv = $("#scLink").value.split(":"), link = { type: lv[0] === "task" || lv[0] === "homework" ? lv[0] : "", ref: lv.slice(1).join(":"), text: $("#scGoal").value.trim().slice(0, 80) };
    const data = { subject, title: $("#scTitle").value.trim().slice(0, 60), start: toTime(s), end: toTime(en), link };
    let id = scEditId;
    if (id) Object.assign(sc.blocks.find(x => x.id === id), data);
    else { id = "b" + Date.now().toString(36) + uid6(); sc.blocks.push(Object.assign({ id, date: scDate }, data)); }
    cascade(id); $("#scForm").hidden = true; scEditId = null; scSave(); toast("Block saved");
  });
  $("#scDel").addEventListener("click", async () => { if (!scEditId || !await LumenPick.ask("Delete this block?") || !scEditId) return; sc.blocks = sc.blocks.filter(b => b.id !== scEditId); $("#scForm").hidden = true; scEditId = null; scSave(); });
  $("#scStartNow").addEventListener("click", () => { const b = sc.blocks.find(x => x.id === scEditId); if (b) startBlock(b); });
  $("#scFill").addEventListener("click", () => {
    const items = sc.routine.filter(r => r.dow === dowOf(scDate) && r.kind === "study"); let n = 0;
    items.forEach(r => {
      if (sc.blocks.some(b => b.date === scDate && b.start === r.start && b.end === r.end)) return;
      sc.blocks.push({ id: "b" + Date.now().toString(36) + uid6(), date: scDate, start: r.start, end: r.end, subject: r.subject || (subjects[0] && subjects[0].name) || "", title: r.label, link: { type: "", ref: "", text: "" } }); n++;
    });
    if (!items.length) return toast("Add self-study items to your weekly routine first");
    if (n) scSave(); toast(n ? n + (n === 1 ? " block added from your routine" : " blocks added from your routine") : "Those blocks are already on this day");
  });

  /* --- timeline pointer handling: drag to move, drag the bottom edge to resize --- */
  const drag = { on: false };
  $("#scCanvas").addEventListener("pointerdown", e => {
    const g = e.target.closest("[data-drag],[data-resize]"); if (!g) return;
    const el = g.closest(".sc-b"), b = sc.blocks.find(x => x.id === el.dataset.id); if (!b) return;
    e.preventDefault(); try { g.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    Object.assign(drag, { on: true, mode: g.hasAttribute("data-resize") ? "resize" : "move", id: b.id, y0: e.clientY, s0: toMin(b.start), e0: toMin(b.end), el, s: toMin(b.start), e: toMin(b.end) });
    el.classList.add("drag");
  });
  $("#scCanvas").addEventListener("pointermove", e => {
    if (!drag.on) return;
    const dm = Math.round((e.clientY - drag.y0) / HH * 4) * 15, lo = SC0 * 60, hi = SC1 * 60;
    if (drag.mode === "move") { const len = drag.e0 - drag.s0; drag.s = Math.min(hi - len, Math.max(lo, drag.s0 + dm)); drag.e = drag.s + len; }
    else { drag.s = drag.s0; drag.e = Math.min(hi, Math.max(drag.s0 + 15, drag.e0 + dm)); }
    drag.el.style.top = (drag.s - lo) / 60 * HH + "px"; drag.el.style.height = Math.max(24, (drag.e - drag.s) / 60 * HH - 2) + "px";
    $(".sc-t", drag.el).textContent = toTime(drag.s) + " – " + toTime(drag.e);
  });
  const endDrag = () => {
    if (!drag.on) return; drag.on = false; drag.el.classList.remove("drag");
    const b = sc.blocks.find(x => x.id === drag.id);
    if (b && (drag.s !== drag.s0 || drag.e !== drag.e0)) { b.start = toTime(drag.s); b.end = toTime(drag.e); cascade(b.id); scSave(); } else renderSchedule();
  };
  $("#scCanvas").addEventListener("pointerup", endDrag); $("#scCanvas").addEventListener("pointercancel", endDrag);
  $("#scCanvas").addEventListener("click", e => {
    if (e.target.closest("[data-drag],[data-resize]")) return;
    const el = e.target.closest(".sc-b"); if (el) return openBlock(el.dataset.id);
    if (e.target.closest(".sc-band")) return;
    const y = e.clientY - $("#scCanvas").getBoundingClientRect().top;
    openBlock(null, { start: Math.min(SC1 * 60 - 30, Math.max(SC0 * 60, SC0 * 60 + Math.floor(y / HH * 2) * 30)) });
  });

  /* --- start a block in the timer, pre-set with its subject and planned time --- */
  function startBlock(b) {
    if (timer.running) return toast("Pause or reset the timer first");
    const s = subjByName(b.subject);
    if (s && s.id !== activeId) { activeId = s.id; store.set("focus-subject", activeId); renderSubjects(); applyAccent(); }
    if (timer.mode !== "stopwatch") timer.setMode("stopwatch"); else timer.reset();
    timer.plan = { min: Math.max(1, toMin(b.end) - toMin(b.start)), subject: b.subject, alerted: false };
    showTab("timer"); H.beforeStart(() => timer.start()); planTick();
  }
  function planTick() {
    const el = $("#planHint"); if (!el) return;
    if (!timer.plan) { el.hidden = true; return; }
    const done = timer.elapsed() / 60, p = timer.plan;
    el.hidden = false; el.textContent = "Planned " + fmtM(p.min) + " · " + p.subject + (timer.running || done > 0 ? " · " + fmtM(Math.floor(done)) + " so far" : "");
    if (timer.running && !p.alerted && done >= p.min) { p.alerted = true; toast("Planned time reached. Save your session when you are ready."); H.notify("Planned time reached", p.subject + " · " + fmtM(p.min)); saveTimer(); }
  }
  setInterval(planTick, 5000);

  /* --- weekly routine form --- */
  function openRt(id) {
    const r = id ? sc.routine.find(x => x.id === id) : null; rtEditId = r ? r.id : null; fillScSelects();
    $("#rtForm").hidden = false; $("#rtFormTitle").textContent = r ? "Edit routine item" : "New routine item";
    rtDays = new Set(r ? [r.dow] : []); $$("#rtDays button").forEach(b => b.setAttribute("aria-pressed", String(rtDays.has(+b.dataset.d))));
    $("#rtStart").value = r ? r.start : "16:00"; $("#rtEnd").value = r ? r.end : "17:30"; $("#rtLabel").value = r ? r.label : ""; $("#rtKind").value = r ? r.kind : "study"; $("#rtSubject").value = r ? r.subject : "";
    $("#rtDel").hidden = !r; $("#rtForm").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  $("#rtAdd").addEventListener("click", () => openRt(null));
  $("#rtCancel").addEventListener("click", () => { $("#rtForm").hidden = true; });
  $("#rtDays").addEventListener("click", e => { const b = e.target.closest("[data-d]"); if (!b) return; const d = +b.dataset.d; if (rtEditId) rtDays = new Set([d]); else if (rtDays.has(d)) rtDays.delete(d); else rtDays.add(d); $$("#rtDays button").forEach(x => x.setAttribute("aria-pressed", String(rtDays.has(+x.dataset.d)))); });
  $("#scWeekGrid").addEventListener("click", e => { const li = e.target.closest(".sc-rt"); if (li) openRt(li.dataset.id); });
  $("#rtForm").addEventListener("submit", e => {
    e.preventDefault();
    const s = $("#rtStart").value, en = $("#rtEnd").value;
    if (!rtDays.size) return toast("Pick at least one day");
    if (!s || !en || toMin(en) <= toMin(s)) { shake($("#rtEnd")); return toast("The end time must be after the start time"); }
    const data = { start: s, end: en, label: $("#rtLabel").value.trim().slice(0, 40), kind: $("#rtKind").value, subject: $("#rtSubject").value };
    if (rtEditId) Object.assign(sc.routine.find(x => x.id === rtEditId), data, { dow: [...rtDays][0] });
    else rtDays.forEach(d => sc.routine.push(Object.assign({ id: "r" + Date.now().toString(36) + uid6() + d, dow: d }, data)));
    $("#rtForm").hidden = true; rtEditId = null; scSave(); toast("Routine saved");
  });
  $("#rtDel").addEventListener("click", async () => { if (!rtEditId || !await LumenPick.ask("Delete this routine item?") || !rtEditId) return; sc.routine = sc.routine.filter(r => r.id !== rtEditId); $("#rtForm").hidden = true; rtEditId = null; scSave(); });

  /* ============================================================
     INSIGHTS: heatmap, focus windows, balance, reflections
     ============================================================ */
  const validRef = r => r && typeof r.id === "string" && Number.isFinite(+r.score) && +r.score >= 1 && +r.score <= 5 && DATE_RE.test(r.date || "");
  const cleanRef = r => ({ id: r.id, date: r.date, t: +r.t || 0, score: Math.round(+r.score), note: String(r.note || "").slice(0, 140), subject: canonName(r.subject || "").slice(0, 24), kind: r.kind === "day" ? "day" : "session" });
  let reflections = (() => { const r = store.get("focus-reflections", []); return Array.isArray(r) ? r.filter(validRef).map(cleanRef) : []; })();
  let inScore = 0, inCharts = {};
  const saveRef = () => { reflections = reflections.slice(-400); store.set("focus-reflections", reflections); H.onReflections(reflections); renderInsights(false); };
  const BUCKETS = [["Morning", 5, 12], ["Afternoon", 12, 17], ["Evening", 17, 22], ["Late night", 22, 29]];
  const bucketOf = h => { const x = h < 5 ? h + 24 : h; return BUCKETS.findIndex(b => x >= b[1] && x < b[2]); };
  function sessionsSince(days) {
    const D = H.getDays(), from = dayStr(days), out = [];
    Object.keys(D).forEach(ds => { if (ds >= from) ((D[ds] && D[ds].s) || []).forEach(s => { if (s && s.d > 0 && s.t) out.push({ ds, start: s.t - s.d * 1000, d: s.d, k: s.k }); }); });
    return out;
  }
  const minutesBy = (D, ds, k) => { const by = (D[ds] && D[ds].by) || {}; return Math.round(((by[k] || 0) + (k === "combined mathematics" ? by.mathematics || 0 : 0)) / 60); };

  function drawHeat(D) {
    const weeks = 20, goalMin = H.getGoal() * 60, today = new Date(); today.setHours(0, 0, 0, 0);
    const start = new Date(today); start.setDate(today.getDate() - ((today.getDay() + 6) % 7) - 7 * (weeks - 1));
    let cells = "", months = "", active = 0, best = 0, bestDay = "", prevM = -1;
    for (let w = 0; w < weeks; w++) {
      const first = new Date(start); first.setDate(start.getDate() + w * 7);
      months += "<span>" + (first.getMonth() !== prevM ? first.toLocaleDateString("en-GB", { month: "short" }) : "") + "</span>"; prevM = first.getMonth();
      for (let r = 0; r < 7; r++) {
        const d = new Date(start); d.setDate(start.getDate() + w * 7 + r); const ds = ymd(d);
        if (d > today) { cells += '<i class="hm-c f"></i>'; continue; }
        const m = Math.round(((D[ds] && D[ds].total) || 0) / 60), lv = m <= 0 ? 0 : m < goalMin * 0.25 ? 1 : m < goalMin * 0.5 ? 2 : m < goalMin ? 3 : 4;
        if (ds >= dayStr(89) && m >= 1) active++; if (m > best) { best = m; bestDay = d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); }
        cells += '<i class="hm-c l' + lv + '" title="' + d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) + ": " + (m ? fmtM(m) : "no study") + '"></i>';
      }
    }
    $("#inHeat").innerHTML = cells; $("#inMonths").innerHTML = months;
    $("#inHeatNote").textContent = "Active on " + active + " of the last 90 days" + (best ? " · best day " + fmtM(best) + " (" + bestDay + ")" : "");
    return active;
  }

  function drawInsights(animate) {
    const D = H.getDays(), ss = sessionsSince(90), css = getComputedStyle(document.documentElement), mu = css.getPropertyValue("--muted").trim(), acc = css.getPropertyValue("--accent").trim();
    const lines = [];
    const active = drawHeat(D), a30 = Array.from({ length: 30 }, (_, i) => (D[dayStr(i)] && D[dayStr(i)].total) >= 60).filter(Boolean).length;
    lines.push("You studied on " + a30 + " of the last 30 days.");
    // focus windows
    const bk = BUCKETS.map(() => ({ min: 0, n: 0 }));
    ss.forEach(s => { const i = bucketOf(new Date(s.start).getHours()); if (i >= 0) { bk[i].min += s.d / 60; bk[i].n++; } });
    const bestI = bk.reduce((m, x, i) => x.n >= 2 && (m < 0 || x.min / x.n > bk[m].min / bk[m].n) ? i : m, -1);
    $("#inFocusNote").textContent = ss.length ? (bestI >= 0 ? "Your longest sessions start in the " + BUCKETS[bestI][0].toLowerCase() + " (about " + fmtM(Math.round(bk[bestI].min / bk[bestI].n)) + " each)." : "Save a few more sessions to find your best time of day.") : "Sessions you save from now on will show up here.";
    if (bestI >= 0) lines.push("Best focus window: " + BUCKETS[bestI][0].toLowerCase() + ", about " + fmtM(Math.round(bk[bestI].min / bk[bestI].n)) + " per session.");
    const bins = [["<15m", 0, 15], ["15-30m", 15, 30], ["30-60m", 30, 60], ["60-90m", 60, 90], ["90m+", 90, 1e9]].map(b => ({ l: b[0], n: ss.filter(s => s.d / 60 >= b[1] && s.d / 60 < b[2]).length }));
    const top = bins.reduce((m, b) => b.n > m.n ? b : m, { n: 0 });
    $("#inLenNote").textContent = top.n ? "Most of your sessions last " + top.l.replace("m", " min").replace("<", "under ") + "." : "No sessions recorded yet.";
    Object.values(inCharts).forEach(c => c && c.destroy()); inCharts = {};
    if (typeof Chart !== "undefined") {
      const opt = { maintainAspectRatio: false, animation: animate ? { duration: 1200, easing: "easeOutQuart" } : false, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: mu }, grid: { display: false } }, y: { beginAtZero: true, ticks: { color: mu, precision: 0 }, grid: { color: "rgba(128,128,128,.15)" } } } };
      if ($("#inFocus").offsetParent) inCharts.f = new Chart($("#inFocus"), { type: "bar", data: { labels: BUCKETS.map(b => b[0]), datasets: [{ data: bk.map(x => Math.round(x.min)), backgroundColor: acc, borderRadius: 8 }] }, options: opt });
      if ($("#inLen").offsetParent) inCharts.l = new Chart($("#inLen"), { type: "bar", data: { labels: bins.map(b => b.l), datasets: [{ data: bins.map(b => b.n), backgroundColor: acc, borderRadius: 8 }] }, options: opt });
    }
    // subject balance
    const wk = new Date(); wk.setDate(wk.getDate() - ((wk.getDay() + 6) % 7)); const mon = ymd(wk);
    const sunD = new Date(wk); sunD.setDate(wk.getDate() + 6); const SUN = ymd(sunD);
    const rows = subjects.map(s => {
      const k = sKey(s.name); let tot = 0, last = null;
      for (let i = 0; i < 90; i++) { const m = minutesBy(D, dayStr(i), k); if (i < 14) tot += m; if (m > 0 && last === null) last = i; }
      const week = Object.keys(D).filter(d => d >= mon).reduce((a, d) => a + minutesBy(D, d, k), 0);
      const planned = sc.blocks.filter(b => b.date >= mon && b.date <= SUN && sKey(b.subject) === k).reduce((a, b) => a + toMin(b.end) - toMin(b.start), 0);
      return { s, tot, last, week, planned };
    });
    const mx = Math.max(1, ...rows.map(r => r.tot)), anyData = rows.some(r => r.last !== null);
    $("#inBal").innerHTML = rows.map(r => {
      const neglected = anyData && (r.last === null || r.last >= 5);
      return '<li class="bal-row" style="--c:' + r.s.color + '"><div class="pv-h"><b>' + escH(r.s.name) + (neglected ? ' <span class="pill neg">Neglected</span>' : "") + "</b><span>" + fmtM(r.tot) + " in 14 days · " + (r.last === null ? "not logged yet" : r.last === 0 ? "studied today" : r.last + (r.last === 1 ? " day" : " days") + " ago") + (r.planned ? " · planned " + fmtM(r.planned) + " this week, logged " + fmtM(r.week) : "") + '</span></div><div class="pv-bars"><i class="pv-act" style="width:' + r.tot / mx * 100 + '%"></i></div></li>';
    }).join("") || '<li class="empty">Add subjects to see your balance.</li>';
    const neg = rows.filter(r => anyData && r.last !== null && r.last >= 5).sort((a, b) => b.last - a.last)[0];
    if (neg) lines.push(neg.s.name + " has not been studied for " + neg.last + " days.");
    // reflections
    const rec = reflections.slice(-14), avg = rec.length ? rec.reduce((a, r) => a + r.score, 0) / rec.length : 0;
    if (avg) lines.push("Your average focus score lately is " + (Math.round(avg * 10) / 10) + " out of 5.");
    const bs = BUCKETS.map(() => ({ s: 0, n: 0 })); reflections.filter(r => r.kind === "session" && r.t).forEach(r => { const i = bucketOf(new Date(r.t).getHours()); if (i >= 0) { bs[i].s += r.score; bs[i].n++; } });
    const bsI = bs.reduce((m, x, i) => x.n >= 2 && (m < 0 || x.s / x.n > bs[m].s / bs[m].n) ? i : m, -1);
    if (bsI >= 0) lines.push("You rate your focus highest in the " + BUCKETS[bsI][0].toLowerCase() + " (" + Math.round(bs[bsI].s / bs[bsI].n * 10) / 10 + " out of 5).");
    $("#inRefs").innerHTML = reflections.length ? reflections.slice(-8).reverse().map(r => '<li class="in-ref"><span class="in-dots" title="Focus ' + r.score + ' of 5">' + "●".repeat(r.score) + '<s>' + "●".repeat(5 - r.score) + "</s></span><div><b>" + (r.kind === "day" ? "Day reflection" : "Session" + (r.subject ? " · " + escH(r.subject) : "")) + " <small>" + escH(lblDate(r.date)) + '</small></b>' + (r.note ? "<p>" + escH(r.note) + "</p>" : "") + '</div><button type="button" class="hw-rm" data-id="' + escH(r.id) + '" aria-label="Delete reflection">✕</button></li>').join("") : '<li class="empty">No reflections yet. A one-line note after a session is enough.</li>';
    $("#inSummary").innerHTML = "<h2>What your data says</h2><ul class=\"in-sum\">" + (lines.length > 1 || active ? lines.map(l => "<li>" + escH(l) + "</li>").join("") : "<li>Save a few focus sessions and patterns will appear here.</li>") + "</ul>";
  }
  function renderInsights(animate) { drawInsights(!!animate); }
  $("#inScores").addEventListener("click", e => { const b = e.target.closest("[data-s]"); if (!b) return; inScore = +b.dataset.s; $$("#inScores button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
  $("#inSave").addEventListener("click", () => {
    if (!inScore) return toast("Pick a focus score from 1 to 5");
    reflections.push({ id: "r" + Date.now().toString(36) + uid6(), date: ymd(new Date()), t: Date.now(), score: inScore, note: $("#inNote").value.trim().slice(0, 140), subject: "", kind: "day" });
    inScore = 0; $("#inNote").value = ""; $$("#inScores button").forEach(x => x.setAttribute("aria-pressed", "false")); saveRef(); toast("Reflection saved");
  });
  $("#inRefs").addEventListener("click", e => { const b = e.target.closest("[data-id]"); if (!b) return; reflections = reflections.filter(r => r.id !== b.dataset.id); saveRef(); });

  /* --- quick reflection after a session (optional, one line) --- */
  let reflectCtx = null, reflectTimer = 0;
  function showReflect(info) {
    reflectCtx = info; $("#rfTx").textContent = "Saved " + fmtM(Math.max(1, Math.round(info.sec / 60))) + " of " + info.subject + ". How was your focus?";
    $("#rfNote").value = ""; $("#reflectCard").hidden = false; clearTimeout(reflectTimer); reflectTimer = setTimeout(() => { $("#reflectCard").hidden = true; }, 30000);
  }
  $("#rfScores").addEventListener("click", e => {
    const b = e.target.closest("[data-s]"); if (!b || !reflectCtx) return;
    reflections.push({ id: "r" + Date.now().toString(36) + uid6(), date: ymd(new Date(reflectCtx.t)), t: reflectCtx.t - reflectCtx.sec * 1000, score: +b.dataset.s, note: $("#rfNote").value.trim().slice(0, 140), subject: reflectCtx.subject, kind: "session" });
    $("#reflectCard").hidden = true; reflectCtx = null; saveRef(); toast("Thanks, noted");
  });
  $("#rfSkip").addEventListener("click", () => { $("#reflectCard").hidden = true; reflectCtx = null; });

  Object.assign(H, {
    getSchedule: () => sc, applySchedule(o) { sc = cleanSc(o); store.set("focus-schedule", sc); if (!$("#panel-schedule").hidden) renderSchedule(); },
    getReflections: () => reflections, applyReflections(l) { reflections = (Array.isArray(l) ? l : []).filter(validRef).map(cleanRef); store.set("focus-reflections", reflections); if (!$("#panel-insights").hidden) renderInsights(false); },
    renderSchedule, renderInsights, showReflect
  });
  renderSchedule(); planTick();

  /* ============================================================
     PHONE LAYOUT (screens up to 760px wide). Desktop is untouched.
     A bottom bar (Focus, Tasks, Quiz, Progress, More) replaces the
     sidebar; "More" is a grouped list, and its pages get a back button.
     The subject chips live in a bottom sheet opened from the Focus screen.
     ============================================================ */
  const mq = matchMedia("(max-width: 760px)");
  const MORE = ["practicals", "sims", "pastpapers", "subjects", "papers", "homework", "countdown", "pulse", "schedule", "insights", "preferences", "ranking", "friends", "messaging", "admin"];
  const NEWT = [];
  const mTitles = {
    timer: ["", "Lumen"], tasks: ["", "Tasks"], quiz: ["", "Quiz"], progress: ["", "Progress"], more: ["", "More"], ranking: ["", "Rankings"],
    subjects: ["", "Subjects"], papers: ["", "Paper progress"], homework: ["", "Homework"], countdown: ["", "Countdown"], pulse: ["", "Pulse"], friends: ["", "Friends"],
    preferences: ["", "Settings"], practicals: ["", "Practicals"], sims: ["", "Simulations"], pastpapers: ["", "Papers"], schedule: ["", "Schedule"], insights: ["", "Insights"], messaging: ["", "Messaging"], admin: ["", "Admin"]
  };
  const placed = [];
  function putIn(node, slot) {
    if (!node || !slot || node.dataset.placed) return;
    const ph = document.createComment("slot"); node.before(ph); node.dataset.placed = "1"; placed.push({ node, ph }); slot.appendChild(node);
  }
  function toMobile() {
    const t = $("#mTimerCard");
    putIn($("#seg"), $(".slot-seg", t)); putIn($("#cdBadge"), $(".slot-ring", t)); putIn($("#ringWrap"), $(".slot-ring", t));
    putIn($(".controls"), $(".slot-ctl", t)); putIn($("#cycle"), $(".slot-ctl", t)); putIn($("#subjects"), $("#subjSheet .slot-subj"));
  }
  function toDesktop() { placed.splice(0).forEach(p => { p.ph.replaceWith(p.node); delete p.node.dataset.placed; }); closeSheet(); if (currentTab === "more") showTab("timer"); }
  function mHeader(name) {
    const m = mTitles[name] || ["", titles[name] || ""];
    $("#mEyebrow").textContent = m[0];
    $("#pageTitle").textContent = mq.matches ? m[1] : (titles[name] || m[1]);
    $("#mBack").hidden = !(mq.matches && MORE.includes(name));
  }
  const lens = $(".mnav-lens");
  function syncMnav(name, instant) {
    $$("#mnav [data-go]").forEach(b => b.removeAttribute("aria-current"));
    const b = $('#mnav [data-go="' + (MORE.includes(name) ? "more" : name) + '"]');
    if (b) b.setAttribute("aria-current", "page");
    if (lens && b && b.offsetParent) {                     // the highlight glides to the current tab
      lens.style.transition = instant ? "none" : "";
      const rail = getComputedStyle(b.parentElement).flexDirection === "column";   // sideways phone: the bar is a rail on the left
      lens.style.width = b.offsetWidth + "px";
      lens.style.height = rail ? b.offsetHeight + "px" : "";
      lens.style.transform = rail ? "translate(" + b.offsetLeft + "px," + b.offsetTop + "px)" : "translateX(" + b.offsetLeft + "px)";
      lens.classList.add("on");
    }
  }
  addEventListener("resize", () => syncMnav(currentTab, true), { passive: true });   // turning the phone moves the bar
  function mobileSync(name) { mHeader(name); syncMnav(name); }
  function applyLayout() {
    if (mq.matches) toMobile(); else toDesktop();
    mHeader(currentTab); syncMnav(currentTab, true);
    requestAnimationFrame(() => { place(segIndicator, $('#seg [aria-pressed="true"]'), false); place(navIndicator, $('.tab[aria-selected="true"]'), false); syncMnav(currentTab, true); });
  }
  $("#mnav").addEventListener("click", e => { const b = e.target.closest("[data-go]"); if (b) showTab(b.dataset.go); });
  $("#panel-more").addEventListener("click", e => { const b = e.target.closest("[data-go]"); if (b) showTab(b.dataset.go); });
  $("#mBack").addEventListener("click", () => showTab("more"));
  addEventListener("resize", () => syncMnav(currentTab, true));
  mq.addEventListener("change", applyLayout);

  /* ---- subject sheet ---- */
  const sheet = $("#subjSheet"), pill = $("#subjPill");
  function syncPill() {
    const s = activeSubject();
    if (!s || !pill) return;
    $("span", pill).textContent = s.name; $("i", pill).style.background = s.color;
  }
  function openSheet() { sheet.hidden = false; requestAnimationFrame(() => sheet.classList.add("open")); }
  function closeSheet() {
    if (sheet.hidden) return;
    sheet.classList.remove("open");
    setTimeout(() => { if (!sheet.classList.contains("open")) sheet.hidden = true; }, 260);
  }
  pill.addEventListener("click", openSheet);
  $("#ssDone").addEventListener("click", closeSheet);
  sheet.addEventListener("click", e => {
    if (e.target === sheet) return closeSheet();
    if (e.target.closest("#manageSubjects")) { closeSheet(); return; }
    if (e.target.closest(".chip-main") && !e.target.closest(".chip.add")) setTimeout(() => { syncPill(); closeSheet(); }, 160);
  });
  new MutationObserver(syncPill).observe($("#subjects"), { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
  H.closeSheet = closeSheet;
  H.sheetOpen = () => !sheet.hidden;

  // small live pieces of the Focus screen
  function mDate() {
    const d = new Date(), el = $("#mDate");
    if (!el) return;
    el.textContent = d.toLocaleDateString("en-GB", { weekday: "long" }).toUpperCase() + " " + d.getDate() + " " + d.toLocaleDateString("en-GB", { month: "short" }).toUpperCase();
  }
  function mTaskLine() {
    const open = tasks.filter(t => !t.done), el = $("#mTaskTx"), w = workingOn();
    if (!el) return;
    el.textContent = "";
    if (w) { el.append("Working on "); const b = document.createElement("b"); b.textContent = w.text; el.appendChild(b); }
    else el.textContent = open.length || (workPick && workPick.none) ? "Not working on a task · tap to choose" : "No tasks in your queue yet.";
  }
  const hm = s => (s >= 3600 ? Math.floor(s / 3600) + "h " : "") + Math.floor(s % 3600 / 60) + "m";
  H.setTarget = (sec, goalSec, signed) => {
    const pc = Math.min(100, Math.round(sec / Math.max(1, goalSec) * 100));
    $("#mTgPct").textContent = pc + "%"; $("#mTgBar").style.width = pc + "%";
    $("#mTgTx").textContent = hm(sec) + " of " + hm(goalSec) + " · " + (signed ? "Synced to your account" : "Saved on this device");
  };
  mDate(); setInterval(mDate, 60000); mTaskLine(); H.setTarget(0, 4 * 3600, false); hwSeenInit();
  Object.assign(H, { mobileSync, mTaskLine, applyLayout });
  applyLayout(); syncPill();

  /* Bridge for the Firebase layer in this same file */
  Object.assign(H, {
    $, $$, place, burst, timer, showTab, activeSubject, canonName, palette: PALETTE,
    getSubjects: subjectList, getTasks: () => tasks, getPrefs: () => prefs,
    applySubjects(list) {
      const clean = Array.isArray(list) ? list.filter(s => s && typeof s.id === "string" && typeof s.name === "string" && s.name.trim() && hexOk(s.color)) : [];
      subjects = migrate(clean.length ? clean : baseSubjects).map(s => ({ id: s.id, name: s.name.trim().slice(0, 24), color: s.color.toLowerCase(), locked: false }));
      if (!subjects.some(s => s.id === activeId)) activeId = subjects[0].id;
      store.set("focus-subjects", subjectList()); store.set("focus-subject", activeId);
      renderSubjects(); applyAccent();
      if (clean.length && JSON.stringify(subjectList()) !== JSON.stringify(clean.map(s => ({ id: s.id, name: s.name.trim().slice(0, 24), color: s.color.toLowerCase() })))) H.onSubjects(subjectList());
    },
    applyTasks(list) {
      tasks = (Array.isArray(list) ? list : []).filter(t => t && typeof t.text === "string").map(t => ({ id: Number(t.id) || 0, text: t.text, done: !!t.done }));
      nextId = tasks.reduce((m, t) => Math.max(m, t.id), 0) + 1;
      store.set("focus-tasks", tasks); renderTasks();
    },
    applyPrefs(p) {
      if (!p || typeof p !== "object") return;
      Object.keys(limits).forEach(k => { const n = Math.round(Number(p[k])); if (Number.isFinite(n)) prefs[k] = Math.min(limits[k][1], Math.max(limits[k][0], n)); });
      if (typeof p.sound === "boolean") prefs.sound = p.sound;
      if (typeof p.auto === "boolean") prefs.auto = p.auto;
      if (typeof p.ghost === "boolean") prefs.ghost = p.ghost;
      if (typeof p.awake === "boolean") prefs.awake = p.awake;
      prefs.dark = typeof p.dark === "boolean" ? p.dark : null;
      if (navs.includes(p.nav)) prefs.nav = p.nav;
      store.set("focus-prefs", prefs); syncPrefControls(); applyTheme(); applyNav(); applyAccent();
      if (!timer.running && !timer.paused) { timer.resetLength(); timer.refresh(); }
    }
  });

  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove("boot")));
})();


/* ================================================================
   FIREBASE LAYER: Auth + Firestore (collection "users").
   Everything for one person lives in ONE document: users/{uid}
   (profile, subjects, tasks, papers and a "days" map with the
   focus time per day), so saving is a single write and the whole
   site reads from the same live snapshot.
   ================================================================ */
(() => {
  "use strict";
  const H = window.Lumen, $ = H.$, $$ = H.$$;
  const ADMIN = "gethminahalangoda@gmail.com";
  const BADGE = '<svg class="vb" viewBox="0 0 24 24" role="img" aria-label="Verified"><path fill="#3b9bf5" d="M12 1l3 2.2 3.7-.2 1.2 3.5 3 2.2-1.1 3.5 1.1 3.5-3 2.2-1.2 3.5-3.7-.2L12 23l-3-2.2-3.7.2-1.2-3.5-3-2.2L2.2 12 1.1 8.5l3-2.2 1.2-3.5L9 3z"/><path d="M7.5 12.3l3 3 6-6.3" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // The owner of Lumen wears a crown instead of the blue tick. Matched by account id, which nobody can fake
  // (the database only lets each account write under its own id; an email inside a profile proves nothing).
  const OWNER = "MHp81LHP3MfLFx3jzLEhtrIiOq83";
  const CROWN = '<svg class="vb crown" viewBox="0 0 24 24" role="img" aria-label="Owner"><title>Owner of Lumen</title><path d="M2.500 4.500L6 16h12l3.500-11.500-5 5.500L12 4l-4.500 6zM5.500 20.500h13"/></svg>';
  const isOwner = u => !!u && (u.id || u.uid) === OWNER;
  const MODB = '<span class="vb modb" role="img" aria-label="Moderator" title="Moderator"></span>';
  const isMod = u => !!u && u.mod === true;                      // made by the owner on the Admin page; the database rules guard the flag
  const badge = u => isOwner(u) ? CROWN : isMod(u) ? MODB : (u && (u.ver === true || isVer(u))) ? BADGE : "";
  const CHK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const oldM = x => Array.isArray(x) && x.some(i => i && /^\s*mathematics\s*$/i.test(i.subject || ""));
  const byKey = (by, k) => (by[k] || 0) + (k === "combined mathematics" ? by.mathematics || 0 : 0);
  // the owner, plus anyone the owner verified. For "me" the signed-in email counts; an email inside someone's profile does not
  const isVer = u => !!u && (u.verified === true || isOwner(u) || (u === me && !!user && user.email === ADMIN));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dstr = d => { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return dstr(d); };
  const key = n => String(n).trim().toLowerCase().replace(/[.~*\/\[\]]/g, "_").slice(0, 30);
  const fmt = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? h + "h " + m + "m" : m + "m"; };
  // 0.1 pts/min in the 1st hour of the day, 0.2 in the 2nd ... capped at 0.6
  const pts = (prev, add) => { let p = 0, s = prev; const e = prev + add; while (s < e) { const h = Math.floor(s / 3600), end = Math.min(e, (h + 1) * 3600); p += (end - s) / 60 * Math.min(0.1 * (h + 1), 0.6); s = end; } return +p.toFixed(2); };
  const av = u => u && u.photoURL ? '<img src="' + esc(u.photoURL) + '" alt="">' : esc(((u && u.name) || "?").trim().charAt(0).toUpperCase() || "?");
  const daysOf = u => (u && u.days && typeof u.days === "object") ? u.days : {};
  // Everyone has a bio: people who have not written one (or cleared it) show this line. It is never saved, so it can be changed here for all of them.
  const BIO = "One focused session at a time.";
  const bioOf = u => (u && typeof u.bio === "string" && u.bio.replace(/\s+/g, " ").trim()) || BIO;

  let auth, db, user = null, me = null, ref = null, unsub = null, setupErr = "";
  let chart = null, range = 7, dirty = false, photo = "", goal = 4, hadUser = false, memo = {};
  const rk = { list: null, cat: "all", unsub: null };

  if (typeof firebase === "undefined") setupErr = "Firebase did not load. Check your internet connection.";
  else if (typeof firebaseConfig === "undefined" || !firebaseConfig.apiKey || /YOUR_/.test(firebaseConfig.apiKey)) setupErr = "Add your Firebase keys to firebase-config.js.";
  else {
    try {
      firebase.initializeApp(firebaseConfig);
      auth = firebase.auth(); db = firebase.firestore();
      try { db.enablePersistence({ synchronizeTabs: true }).catch(() => {}); } catch (e) { /* not supported here */ }
      auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(() => {});
    } catch (e) { setupErr = e.message; }
  }
  const NOCON = "Lumen can't connect right now. Check your internet, then open Lumen again.";
  if (setupErr) { console.error("Setup:", setupErr); const d = document.createElement("div"); d.className = "card setup"; d.textContent = NOCON; $("main").prepend(d); }

  const errMsg = (what, e) => {
    console.error(what, e);
    if (!isAdmin()) return what + ". " + (e && e.code === "permission-denied" ? "Please try again later." : "Check your internet and try again.");   // the technical reason is for the owner only
    return what + (e && e.code === "permission-denied" ? ": Firestore rules are blocking this. Update your rules." : ": " + ((e && (e.code || e.message)) || "unknown error"));
  };

  /* ---------- Auth ---------- */
  let authKnown = !auth;                                     // false until Firebase has restored (or ruled out) the account
  // Name and picture from the Lumen profile (never the Google account's), kept so the header is right before the profile arrives
  let lastUser = (() => { try { const x = JSON.parse(localStorage.getItem("lumen-user") || "null"); if (x && !x.uid) x.photoURL = ""; return x; } catch (e) { return null; } })();
  const keepUser = x => { if (JSON.stringify(x) === JSON.stringify(lastUser)) return; lastUser = x; try { if (x) localStorage.setItem("lumen-user", JSON.stringify(x)); else localStorage.removeItem("lumen-user"); } catch (e) { /* ignore */ } };
  if (!authKnown && lastUser) document.documentElement.classList.add("auth-wait");
  const authHelp = e => {
    const c = (e && e.code) || "";
    if (c === "auth/web-storage-unsupported") return "This browser blocks sign-in. Open Lumen in Chrome or Safari.";
    if (c === "no-account") return "Add a Google account in your phone's settings, then try again.";
    return navigator.onLine === false || /network|internet|timeout|timed out|connection|unavailable|interrupted/i.test(c + " " + ((e && e.message) || "")) ? "Couldn't sign in. Check your internet and try again." : "Couldn't sign in. Please try again in a moment.";
  };
  H.signInFail = e => { console.error("Sign-in error", e); H.toast(authHelp(e), 5000); };   // students never see the technical reason; it goes to the log
  const inApp = /FBAN|FBAV|Instagram|Line\/|WhatsApp|; wv\)|Snapchat|TikTok/i.test(navigator.userAgent);
  let loginBusy = null;
  const login = () => {
    if (loginBusy) return loginBusy;                       // a second tap waits for the first sign-in instead of opening another window
    loginBusy = login1().finally(() => { loginBusy = null; document.documentElement.classList.remove("signing-in"); });
    document.documentElement.classList.add("signing-in");
    return loginBusy;
  };
  const login1 = () => {
    if (!auth) { H.toast(NOCON, 5000); return Promise.resolve(false); }
    if (location.protocol === "file:") { H.toast("Open the site from http://localhost or your https address. Google sign-in cannot work from a file.", 8000); return Promise.resolve(false); }
    if (inApp) { H.toast("Google blocks sign-in inside this app's browser. Open the site in Chrome or Safari.", 8000); return Promise.resolve(false); }
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    return auth.signInWithPopup(provider).then(() => { H.toast("Signed in"); return true; }).catch(e => {
      if (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request" || e.code === "auth/user-cancelled") return false;
      // A full-page redirect is not used: on a github.io site the Google sign-in page lives on another domain, and
      // Chrome and Safari now block the storage it needs, so the redirect comes back signed out.
      if (e.code === "auth/popup-blocked") { H.toast("Your browser blocked the Google window. Allow pop-ups for this site, then tap Sign in again.", 9000); return false; }
      if (e.code === "auth/operation-not-supported-in-this-environment") { H.toast("This browser can't open Google sign-in. Open the site in Chrome or Safari.", 9000); return false; }
      H.signInFail(e);
      return false;
    });
  };
  if (auth) auth.getRedirectResult().catch(e => { if (e && e.code) H.signInFail(e); });
  H.canStart = () => !!user || !!H.restoring;   // studying needs an account (a restored timer keeps running)
  H.getDays = () => daysOf(me); H.signedIn = () => !!user; H.getGoal = () => (me && me.dailyGoal) || 4;
  const authSettled = new Promise(r => { if (!auth) return r(); const off = auth.onAuthStateChanged(() => { off(); setTimeout(r, 0); }); setTimeout(r, 8000); });   // after the main handler has set "user"
  H.beforeStart = go => {
    if (user && me && me.banned === true && !isOwner(user)) return;
    if (user) return go();
    if (!authKnown && lastUser) { authSettled.then(() => { if (user) go(); else { H.toast("Sign in to start studying"); login().then(ok => { if (ok) go(); }); } }); return; }
    H.toast("Sign in to start studying"); login().then(ok => { if (ok) go(); });
  };

  // First visit: welcome dialog asking people to sign in
  const wel = $("#welcome");
  const hideWelcome = () => { wel.hidden = true; };
  /* ---------- First sign-in: choose the subjects you study ---------- */
  const SP = $("#subjDlg"), spGrid = $("#spGrid"), spCustom = $("#spCustom"), spGo = $("#spGo");
  const SP_AL = ["Combined Mathematics", "Physics", "Chemistry", "Biology", "ICT", "English", "Sinhala", "Tamil", "Economics", "Accounting", "Business Studies", "History", "Geography", "Science", "Literature", "Art"];
  const SP_OL = ["Maths", "Science", "English", "Sinhala", "Tamil", "Religion", "History", "ICT", "Commerce", "Geography", "Civics", "Health", "Literature", "Art", "Music", "Dancing"];
  const levelOf = u => u && u.level === "ol" ? "ol" : "al", LEVELS = { al: "A/L", ol: "O/L" };
  let spLevel = "al", SP_PRESETS = SP_AL;
  const paintLevel = (box, l) => $$("[data-lv]", box).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lv === l)));
  $("#spLevel").addEventListener("click", e => {
    const b = e.target.closest("[data-lv]"); if (!b || b.dataset.lv === spLevel) return;
    spLevel = b.dataset.lv; SP_PRESETS = spLevel === "ol" ? SP_OL : SP_AL; spSel.length = 0; paintLevel($("#spLevel"), spLevel); spDraw();
  });
  const spSel = [];   // chosen names, in order
  let spDone = false;
  const spId = n => ({ "combined mathematics": "mathematics", physics: "physics", chemistry: "chemistry" })[n.toLowerCase()] || "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  function spDraw() {
    spGrid.innerHTML = "";
    const names = SP_PRESETS.concat(spSel.filter(n => !SP_PRESETS.includes(n))).filter(n => !spAdding || !spHas(n));
    names.forEach(n => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "sp-chip"; b.textContent = n;
      b.setAttribute("aria-pressed", String(spSel.includes(n)));
      b.addEventListener("click", () => { const i = spSel.indexOf(n); if (i < 0) spSel.push(n); else spSel.splice(i, 1); spDraw(); });
      spGrid.appendChild(b);
    });
    spGo.disabled = !spSel.length;
    spGo.textContent = !spSel.length ? "Pick at least one" : spAdding ? "Add " + spSel.length + (spSel.length === 1 ? " subject" : " subjects") : "Continue (" + spSel.length + ")";
  }
  /* The same picker adds subjects later on: it leaves out the ones you have, and the exam is changed in Settings instead */
  let spAdding = false;
  const spHas = n => H.getSubjects().some(s => s.name.toLowerCase() === n.toLowerCase()), spText = SP.querySelector(".sp-text").textContent;
  function spMode(adding) {
    spAdding = adding; $("#spLevel").hidden = adding;
    $("#spTitle").textContent = adding ? "Add subjects" : "What do you study?";
    SP.querySelector(".sp-text").textContent = adding ? "Pick the subjects you want to add." : spText;
    $("#spSkip").textContent = adding ? "Cancel" : "Skip for now";
  }
  function openSubjPicker() {
    if (spDone || (!SP.hidden && !spAdding)) return;
    if (spAdding) spSel.length = 0;
    spMode(false); SP.hidden = false; spDraw();
  }
  H.pickSubjects = () => {
    if (!SP.hidden) return;
    spMode(true); spSel.length = 0; spCustom.value = ""; SP_PRESETS = document.documentElement.dataset.level === "ol" ? SP_OL : SP_AL;
    SP.hidden = false; spDraw();
  };
  const spCancel = () => { SP.hidden = true; spSel.length = 0; spMode(false); SP_PRESETS = spLevel === "ol" ? SP_OL : SP_AL; };
  document.addEventListener("keydown", e => { if (e.key === "Escape" && spAdding && !SP.hidden) spCancel(); });
  function spAddCustom() {
    let n = spCustom.value.trim().slice(0, 24);
    if (!n) return;
    if (spAdding) n = H.canonName(n);
    else if (spLevel === "ol" && /^mathematics$/i.test(n)) n = "Maths";
    if (spAdding && spHas(n)) { spCustom.value = ""; return H.toast("You already have " + n); }
    const hit = SP_PRESETS.concat(spSel).find(x => x.toLowerCase() === n.toLowerCase());
    const name = hit || n;
    if (!spSel.includes(name)) spSel.push(name);
    spCustom.value = ""; spDraw();
  }
  $("#spAdd").addEventListener("click", spAddCustom);
  spCustom.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); spAddCustom(); } });
  async function spFinish(list) {
    spDone = true; SP.hidden = true; H.setLevel(spLevel);
    if (list) H.applySubjects(list);
    try { if (ref) await ref.update(Object.assign({ needsSubjects: false, level: spLevel }, list ? { subjects: list } : {})); }
    catch (e) { H.toast(errMsg("Could not save your subjects", e)); }
  }
  spGo.addEventListener("click", () => {
    if (!spSel.length) return;
    if (spAdding) { const n = spSel.length; H.addSubjects(spSel.map(x => ({ id: spId(x), name: x }))); spCancel(); return H.toast(n === 1 ? "Subject added" : n + " subjects added"); }
    const pal = H.palette;
    spFinish(spSel.map((n, i) => ({ id: spId(n), name: n, color: pal[i % pal.length][1], locked: false })));
  });
  $("#spSkip").addEventListener("click", () => spAdding ? spCancel() : spFinish(null));

  const flag = { get: () => { try { return localStorage.getItem("focus-welcomed"); } catch (e) { return "1"; } }, set: () => { try { localStorage.setItem("focus-welcomed", "1"); } catch (e) { /* ignore */ } } };
  $("#wSignIn").addEventListener("click", () => login().then(ok => { if (ok) hideWelcome(); }));
  $("#wLater").addEventListener("click", hideWelcome);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !wel.hidden) hideWelcome(); });
  $("#authBtn").addEventListener("click", () => user || (!authKnown && lastUser) ? H.showTab("preferences") : login());
  H.authKnown = () => authKnown;

  // A brand-new profile. It never contains days, points, time or session counts: those only ever grow
  // through increments, so even if this were written over an existing profile by mistake, no progress is lost.
  const newDoc = u => ({
    name: u.displayName || "Student", email: u.email, photoURL: u.photoURL || "", bio: "", dailyGoal: 4, needsSubjects: true,
    subjects: H.getSubjects(), tasks: H.getTasks(), prefs: JSON.parse(JSON.stringify(H.getPrefs())), papers: H.getPapers(), countdowns: H.getCountdowns(), homework: H.getHomework(), schedule: H.getSchedule(), reflections: H.getReflections(),
    studying: false, studyingAt: 0, ptsFrom: Date.now(),       // points resets before today don't concern a new account
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });

  if (auth) auth.onAuthStateChanged(async u => {
    authKnown = true; document.documentElement.classList.remove("auth-wait");
    if (!u) keepUser(null); else if (!lastUser || lastUser.uid !== u.uid) keepUser({ uid: u.uid, name: u.displayName || "", photoURL: "" });
    if (u) hideWelcome();
    else if (!flag.get()) { flag.set(); wel.hidden = false; $("#wSignIn").focus(); }   // new visitor, signed out
    spDone = false; spSel.length = 0; SP.hidden = true; user = u; if (unsub) unsub(); unsub = null; me = null; memo = {}; dirty = false; noteDone = 0; stopSparks(); stopPulse(); adminClose(); seenAt = 0; kicked = false; sd.users = null; stopInbox(); stopFriends();
    ref = u ? db.collection("users").doc(u.uid) : null;
    if (u) {
      hadUser = true;
      render();                                              // signed-in header straight away
      // Listen first: with offline persistence the saved profile arrives from the phone's cache at once,
      // instead of waiting for a server round trip. The server check below runs alongside.
      const myRef = ref;
      setTimeout(() => { if (ref === myRef && !me) H.toast("Still loading your account. Your picture and subjects will appear once it is connected.", 6000); }, 9000);
      unsub = ref.onSnapshot(s => {
        if (ref !== myRef) return;
        // A device that has not reached the server yet can answer "no profile", or hand back only the few fields it has just
        // written itself. Neither is the real profile: using it would show default subjects, and could even save them.
        const d = s.data() || null, cache = !!(s.metadata && s.metadata.fromCache);
        if (cache && !(d && typeof d.name === "string")) return;
        if (d && !me) upd.restore(d);
        me = d; if (me && isOwner(user)) { prSet(me.pointsReset); cardSet(me.cardTheme); } render(); if (me && isOwner(user)) resetSweep(); else prFetch(); markHere(); listenSparks(); kickPresence(); startInbox(); startFriends(); }, e => H.toast(errMsg("Lost connection to your profile", e)));
      try {
        // Ask the SERVER, never the phone's cache: offline (or with a stale cache) the cache can answer
        // "no profile" for an account that has one, and creating a new profile then would wipe it.
        // If the server cannot be reached, do nothing now; the next sign-in or app start tries again.
        const s = await myRef.get({ source: "server" });
        if (ref !== myRef) return;
        if (!s.exists) await myRef.set(newDoc(u), { merge: true });
        else if (s.data().email !== u.email) await myRef.update({ email: u.email });
      } catch (e) { if (ref === myRef && !/offline|unavailable/i.test(String(e && (e.code || e.message)))) H.toast(errMsg("Could not load your profile", e)); }
    } else {
      if (hadUser) { H.applyTasks([]); H.applySubjects(null); H.applyPapers([]); H.applyHomework([]); H.applyCountdowns(null); H.applySchedule(null); H.applyReflections([]); hadUser = false; }
      if (rk.unsub) { rk.unsub(); rk.unsub = null; } rk.list = null; pr.list = [];
      render();
    }
  });

  /* ---------- Saving settings (debounced) ---------- */
  const upd = (() => {
    let t, patch = {}, uid = "", at = 0;
    const K = "lumen-unsaved", read = () => { try { return JSON.parse(localStorage.getItem(K) || "null"); } catch (e) { return null; } }, drop = () => { try { localStorage.removeItem(K); } catch (e) { /* ignore */ } };
    const send = () => {
      clearTimeout(t); const x = patch, n = at; patch = {};
      if (!Object.keys(x).length || !ref || !user || user.uid !== uid) return Promise.resolve();
      return ref.update(x).then(() => { if (at === n) drop(); }).catch(e => { drop(); H.toast(errMsg("Could not save changes", e)); });
    };
    const f = p => {
      if (!me) { H.toast("Your account is still loading. Try that again in a moment."); return; }   // what is on screen may not be this person's own list yet
      if (uid !== user.uid) { patch = {}; uid = user.uid; }
      Object.assign(patch, p); at = Date.now(); clearTimeout(t);
      try { localStorage.setItem(K, JSON.stringify({ uid, at, patch })); } catch (e) { /* ignore */ }
      t = setTimeout(send, 500);
    };
    f.now = send;
    f.restore = d => {   // a change made just before the page was closed or reloaded: put it back and save it
      const x = read(); if (!x) return;
      if (x.uid !== user.uid || !x.patch || Date.now() - x.at > 3600000) return drop();
      Object.assign(d, x.patch); uid = x.uid; at = x.at; patch = Object.assign({}, x.patch, patch); clearTimeout(t); t = setTimeout(send, 500);
    };
    addEventListener("pagehide", send); document.addEventListener("visibilitychange", () => { if (document.hidden) send(); });
    return f;
  })();
  H.onSubjects = s => { if (user) upd({ subjects: s }); };
  H.onTasks = t => { if (user) upd({ tasks: t }); };
  H.onPapers = p => { if (user) upd({ papers: p }); };
  H.onCountdowns = c => { if (user) upd({ countdowns: c }); };
  H.onHomework = x => { if (user) upd({ homework: x }); };
  H.onSchedule = x => { if (user) upd({ schedule: x }); };
  H.onReflections = x => { if (user) upd({ reflections: x }); };
  H.onPrefs = p => {
    if (user) upd({ prefs: JSON.parse(JSON.stringify(p)) });
    if (!!p.ghost !== lastGhost) { lastGhost = !!p.ghost; presenceSync(); if (!$("#panel-pulse").hidden) renderPulse(); }
  };

  /* ---------- Studying presence ---------- */
  H.studying = on => { if (ref) ref.update({ studying: on, studyingAt: Date.now() }).catch(() => {}); presenceSync(on); };
  setInterval(() => { const t = H.timer; if (t.running && t.isFocus()) H.studying(true); }, 60000);
  addEventListener("pagehide", () => { if (H.timer.running) H.studying(false); });

  /* ---------- Points reset: the owner picks a moment on the Admin page and everybody's points start again from 0 ----------
     Only points. Study time, days, streaks and sessions are never touched.
     The moment is kept on the owner's profile: pointsReset { at: next reset (ms) or 0, last: the reset before it }.
     Nothing runs on a server at midnight, so it works in two parts:
       1. from that moment every device counts only what was earned after it (pointsOf), without waiting for anyone;
       2. the owner's account then saves the new number in each profile (resetSweep). ptsFrom marks the profiles that are
          done, ptsOld keeps the old number. */
  let PR = (() => { try { return JSON.parse(localStorage.getItem("lumen-reset") || "{}") || {}; } catch (e) { return {}; } })(), prAt = 0, prTimer = 0, sweep = null, swNext = 0, swErr = "";
  const prSet = r => {
    r = r && typeof r === "object" ? { at: +r.at || 0, last: +r.last || 0 } : { at: 0, last: 0 };
    const changed = r.at !== (PR.at || 0) || r.last !== (PR.last || 0); PR = r;
    if (changed) { try { localStorage.setItem("lumen-reset", JSON.stringify(r)); } catch (e) { /* ignore */ } prArm(); prPaint(); }
  };
  // The look of the top three on Ranking (rank-cards.js). The owner chooses it on the Admin page; it is kept on the owner's profile as cardTheme.
  let cardT = (() => { try { return localStorage.getItem("lumen-cards") || "space"; } catch (e) { return "space"; } })();
  const cardSet = t => { t = typeof t === "string" && t ? t : "space"; if (t === cardT) return; cardT = t; try { localStorage.setItem("lumen-cards", t); } catch (e) { /* ignore */ } if (!$("#panel-ranking").hidden && rk.list) renderRank(); };
  H.cards = { get: () => cardT, set: async t => { if (!user || !isOwner(user) || !ref) throw new Error("only the owner can do this"); await ref.update({ cardTheme: t }); cardSet(t); } };
  const prNow = () => PR.at && Date.now() >= PR.at ? PR.at : PR.last || 0;         // the reset that counts at this moment
  const prMid = at => { const d = new Date(at); return !d.getHours() && !d.getMinutes(); };
  /** Points earned after a moment, from the day records. A reset at midnight falls between two days; at any other time that day is split by its sessions. */
  function pointsSince(u, at) {
    const D = daysOf(u), d0 = dstr(new Date(at)), mid = prMid(at); let p = 0;
    Object.keys(D).forEach(d => {
      const x = D[d] || {};
      if (d > d0 || (d === d0 && mid)) { p += x.pts || 0; return; }
      if (d !== d0) return;
      const after = (x.s || []).reduce((a, s) => a + (s && s.t >= at ? s.d || 0 : 0), 0);
      const part = pts(Math.max(0, (x.total || 0) - after), after) + (x.x || []).reduce((a, e) => a + (e && e.t >= at ? e.p || 0 : 0), 0);
      p += Math.min(x.pts || 0, part);
    });
    return Math.max(0, Math.round(p * 100) / 100);
  }
  const pointsOf = u => { const r = prNow(); return !u ? 0 : !r || (u.ptsFrom || 0) >= r ? u.totalPoints || 0 : pointsSince(u, r); };
  // Quiz and spark points carry no time of their own, so they are noted on the day of a reset that is not at midnight
  const ptsTimed = p => { const r = PR.at || PR.last || 0; return p && r && !prMid(r) && dstr(new Date(r)) === dstr() ? { x: firebase.firestore.FieldValue.arrayUnion({ t: Date.now(), p }) } : {}; };
  const prPaint = () => { if (!$("#panel-progress").hidden) drawProg(false); if (!$("#panel-ranking").hidden && rk.list) renderRank(); };
  function prArm() {   // the numbers change by themselves at the chosen moment
    clearTimeout(prTimer); if (!PR.at) return;
    const wait = PR.at - Date.now(); if (wait > 0) prTimer = setTimeout(prArm, Math.min(wait + 50, 3600000)); else { prPaint(); resetSweep(); }
  }
  async function prFetch() {
    if (!user || isOwner(user) || Date.now() - prAt < 600000) return; prAt = Date.now();
    try { const s = await db.collection("users").doc(OWNER).get(); if (s.exists) { prSet(s.data().pointsReset); cardSet(s.data().cardTheme); } } catch (e) { prAt = 0; }
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { prFetch(); prArm(); } });
  setInterval(() => { if (!document.hidden) prFetch(); }, 660000);
  const prDay = at => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  /** Owner only: saves the new points in every profile that still has the old ones. Safe to stop and run again: finished profiles are skipped. */
  async function resetSweep() {
    if (sweep || !user || !isOwner(user) || !ref || !me || !navigator.onLine) return;
    const at = PR.at && Date.now() >= PR.at ? PR.at : 0; if (!at || Date.now() < swNext) return;
    swNext = Date.now() + 30000;                                                    // never more than one try in 30 seconds
    const my = ref, S = sweep = { n: 0, of: 0 }, F = firebase.firestore.FieldValue, tell = () => { if (H.onSweep) H.onSweep(); };
    tell();
    try {
      await my.update({ srvNow: F.serverTimestamp() });                           // the server's clock decides, so a wrong clock here can't start it early
      const o = (await my.get({ source: "server" })).data(), now = o.srvNow && o.srvNow.toMillis ? o.srvNow.toMillis() : 0;
      if (!o.pointsReset || o.pointsReset.at !== at || now < at) { sweep = null; prSet(o.pointsReset); if (PR.at === at) { clearTimeout(prTimer); prTimer = setTimeout(prArm, Math.max(31000, Math.min(at - now + 500, 600000))); } tell(); return; }
      const docs = (await db.collection("users").get({ source: "server" })).docs.filter(d => (d.data().ptsFrom || 0) < at);
      S.of = docs.length; tell();
      for (const d of docs) {
        await db.runTransaction(async tx => {
          const s = await tx.get(d.ref); if (!s.exists) return; const u = s.data(); if ((u.ptsFrom || 0) >= at) return;
          const old = u.totalPoints || 0, p = pointsSince(u, at), n = u.adminNote, P = { ptsFrom: at, totalPoints: p, editedAt: Math.max(Date.now(), (u.editedAt || 0) + 1) };
          if (old !== p) {
            P.ptsOld = { v: old, at };
            const was = n && Array.isArray(n.items) && (n.at || 0) > (u.adminSeen || 0) ? n.items : [];
            if (d.id !== my.id) P.adminNote = { at: Date.now(), items: was.concat("Points were reset for everyone on " + prDay(at) + ". Your study time, streak and sessions have not changed.").slice(-12) };
          }
          tx.update(d.ref, P);
        });
        S.n++; tell();
      }
      await db.runTransaction(async tx => { const s = await tx.get(my), r = (s.data() || {}).pointsReset || {}; if (r.at === at) tx.update(my, { pointsReset: { at: 0, last: at, done: Date.now(), n: docs.length } }); });
      sweep = null; swErr = ""; prSet({ at: 0, last: at }); H.toast("Points are reset for everyone"); tell();
    } catch (e) {
      swErr = errMsg("Could not save every profile yet", e); sweep = null; clearTimeout(prTimer); prTimer = setTimeout(prArm, 60000); tell();     // tries again by itself
    }
  }
  addEventListener("online", () => prArm());
  H.reset = {
    get: () => Object.assign({}, (me && me.pointsReset) || {}, { sweep, err: swErr, at: PR.at || 0, last: PR.last || 0 }),
    /** at: the moment in ms, or 0 to cancel. A reset that is still being saved must finish first. */
    async set(at) {
      if (!user || !isOwner(user) || !ref) throw new Error("only the owner can do this");
      if (sweep || (PR.at && Date.now() >= PR.at)) throw new Error("the last reset is still being saved");
      await db.runTransaction(async tx => { const s = await tx.get(ref), r = (s.data() || {}).pointsReset || {}; if (r.at && Date.now() >= r.at) throw new Error("the last reset is still being saved"); tx.update(ref, { pointsReset: Object.assign({}, r, { at, last: r.last || 0 }) }); });
      swErr = ""; swNext = 0; prSet({ at, last: PR.last || 0 }); prArm();
    }
  };

  /* ---------- Saving a session: ONE merge-write, no transaction ---------- */
  const pendGet = () => { try { return JSON.parse(localStorage.getItem("focus-pending") || "[]"); } catch (e) { return []; } };
  const pendSet = l => { try { localStorage.setItem("focus-pending", JSON.stringify(l)); } catch (e) { /* ignore */ } };
  function flushPending() {   // sessions finished while signed out (or offline at the wrong moment) are saved now
    if (!ref || !me) return;
    const l = pendGet(); if (!l.length) return;
    pendSet([]); l.forEach(x => H.session(x.sec, x.subject, x.t, true));
    H.toast("Saved " + l.length + (l.length === 1 ? " session" : " sessions") + " from earlier");
  }
  H.session = (sec, subject, endMs, quiet) => {
    if (sec < 1) return;
    if (!ref || !me) { const l = pendGet(); l.push({ sec, subject, t: endMs || Date.now() }); pendSet(l.slice(-50)); H.toast(ref ? "Saved on this device. It will sync when your account has loaded." : "Saved on this device. It will sync when you sign in."); return; }
    const F = firebase.firestore.FieldValue, t = endMs || Date.now(), day = dstr(new Date(t)), k = key(subject), all = daysOf(me);
    const prev = (all[day] && all[day].total) || 0, got = pts(prev, sec);
    const days = { [day]: { total: F.increment(sec), pts: F.increment(got), by: { [k]: F.increment(sec) }, s: F.arrayUnion({ t, d: sec, k }) } };
    Object.keys(all).filter(d => d < ago(400)).forEach(d => { days[d] = F.delete(); });   // keep the document small
    const late = (me && me.ptsFrom || 0) > t;                // studied before the last points reset but saved after it: the time counts, the points don't
    ref.set({ days, totalPoints: F.increment(late ? 0 : got), totalSec: F.increment(sec), sessionCount: F.increment(1), lastSessionAt: Date.now() }, { merge: true })
      .catch(e => H.toast(errMsg("Could not save the session", e)));
    if (!quiet) { H.toast("Saved " + fmt(sec) + " · +" + got + " pts"); H.showReflect({ t, sec, subject }); }
  };
  let kicked = false;
  function kickPresence() { if (kicked) return; kicked = true; if (H.timer.running && H.timer.isFocus()) H.studying(true); }   // a timer restored after a reload tells the room
  let mergeBusy = false;
  function mergeMathDays() {   // move any "Mathematics" study time into "Combined Mathematics", keeping every minute
    if (!ref || !me || mergeBusy) return;
    const D = daysOf(me), F = firebase.firestore.FieldValue, days = {}; let n = 0;
    Object.keys(D).forEach(d => { const by = D[d] && D[d].by; if (by && by.mathematics !== undefined) { days[d] = { by: { "combined mathematics": F.increment(by.mathematics || 0), mathematics: F.delete() } }; n++; } });
    if (!n) return;
    mergeBusy = true;
    ref.set({ days }, { merge: true }).then(() => { mergeBusy = false; }).catch(e => { mergeBusy = false; console.error("Maths merge failed", e); });
  }

  /* ---------- Render ---------- */
  function render() {
    const b = $("#authBtn");
    if (user && me && me.needsSubjects === true) openSubjPicker();
    const cached = !user && !authKnown && lastUser;        // returning visitor while Firebase is still restoring the account
    if (cached) { b.innerHTML = '<span class="avatar">' + av(lastUser) + '</span><span class="nm">' + esc(lastUser.name || "Account") + "</span>"; b.classList.add("signed"); }
    else if (user) { b.innerHTML = '<span class="avatar">' + av(me || lastUser || { name: user.displayName }) + '</span><span class="nm">' + esc((me && me.name) || (lastUser && lastUser.name) || "Account") + (isOwner(user) ? CROWN : isMod(me) ? MODB : "") + "</span>"; b.classList.add("signed"); b.setAttribute("aria-label", "Open preferences"); }
    else { b.innerHTML = '<span class="d-only">Sign in with Google</span><span class="m-only">Sign in</span>'; b.classList.remove("signed"); b.removeAttribute("aria-label"); }
    if (me) {
      if (user) keepUser({ uid: user.uid, name: me.name || "", photoURL: me.photoURL || "" });
      H.setLevel(levelOf(me));
      const s = JSON.stringify(me.subjects), t = JSON.stringify(me.tasks), p = JSON.stringify(me.prefs), pp = JSON.stringify(me.papers);
      if (memo.s !== s) { memo.s = s; H.applySubjects(me.subjects); }
      if (memo.t !== t) { memo.t = t; H.applyTasks(me.tasks); }
      if (memo.p !== p) { memo.p = p; H.applyPrefs(me.prefs); }
      if (memo.pp !== pp) { memo.pp = pp; if (me.papers !== undefined) { H.applyPapers(me.papers); if (oldM(me.papers)) H.onPapers(H.getPapers()); } }
      const cc = JSON.stringify(me.countdowns);
      if (memo.cc !== cc) { memo.cc = cc; if (me.countdowns !== undefined) { H.applyCountdowns(me.countdowns); if (oldM(me.countdowns)) H.onCountdowns(H.getCountdowns()); } else H.onCountdowns(H.getCountdowns()); }
      if (me.level && memo.lv !== me.level) { const moved = memo.lv !== undefined; memo.lv = me.level; if (me.level === "ol" || moved) H.levelCountdown(); }
      const hh = JSON.stringify(me.homework);
      if (memo.hh !== hh) { memo.hh = hh; if (me.homework !== undefined) { H.applyHomework(me.homework); if (oldM(me.homework)) H.onHomework(H.getHomework()); } else H.onHomework(H.getHomework());
      }
      const ss = JSON.stringify(me.schedule);
      if (memo.sc !== ss) {
        memo.sc = ss;
        if (me.schedule !== undefined) { H.applySchedule(me.schedule); if (oldM(me.schedule.blocks) || oldM(me.schedule.routine)) H.onSchedule(H.getSchedule()); } else H.onSchedule(H.getSchedule());
      }
      const rr = JSON.stringify(me.reflections);
      if (memo.rf !== rr) { memo.rf = rr; if (me.reflections !== undefined) H.applyReflections(me.reflections); else H.onReflections(H.getReflections()); }
    }
    renderStreak();
    paintToday(); banSync(); noteSync();
    $("#rkJoin").hidden = $("#rkJoinBtn").hidden = !!user; adminSync();
    document.documentElement.dataset.ver = isVer(me) ? "1" : "0";
    if (!$("#panel-schedule").hidden) H.renderSchedule();
    if (!$("#panel-insights").hidden) H.renderInsights(false);
    mergeMathDays(); flushPending();
    if (!dirty) fillProfile();
    if (!$("#panel-progress").hidden) drawProg(false);
    if (!$("#panel-ranking").hidden) startRank();
    if (user) startQuizFeed(); else if (QZ.unsub || QZ.list) stopQuizFeed();
    renderQuiz();
  }

  /* ---------- Focused today: the saved sessions plus the session on the clock ----------
     Shown on the timer page (website card and phone card). The session that is running or paused is not saved
     yet, so it is added on top; the total moves every minute instead of only after "Save session". */
  let todayKey = "";
  function todaySec() {
    const D = daysOf(me), t = H.timer, saved = (D[dstr()] && D[dstr()].total) || 0;
    return saved + ((t.running || t.paused) && t.isFocus() ? Math.max(0, t.elapsed()) : 0);
  }
  function paintToday() {
    const sec = todaySec(), goalSec = ((me && me.dailyGoal) || 4) * 3600, k = [Math.floor(sec / 60), goalSec, !!user].join();
    if (k === todayKey) return;                              // the shown numbers have not changed
    todayKey = k; H.setTarget(sec, goalSec, !!user);
    const pc = Math.min(100, Math.floor(sec / goalSec * 100)), f = s => { const m = Math.floor(s / 60), h = Math.floor(m / 60); return h ? h + "h " + m % 60 + "m" : m + "m"; };
    $("#tsToday").textContent = f(sec); $("#tsGoal").textContent = f(sec) + " of " + fmt(goalSec); $("#tsPct").textContent = pc + "%"; $("#tsBar").style.width = pc + "%";
  }
  setInterval(() => { if (!document.hidden) paintToday(); }, 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) paintToday(); });

  /* ---------- Suspended accounts: the owner can ban an account from the Admin tab ---------- */
  function banSync() {
    const on = !!(user && me && me.banned === true && !isOwner(user));
    let box = $("#banBox");
    if (!on) { if (box) box.remove(); return; }
    if (H.timer.running) H.timer.pause();
    if (!box) {
      box = document.createElement("div"); box.id = "banBox"; box.className = "ban-box red"; box.setAttribute("role", "alertdialog"); box.setAttribute("aria-label", "You have been banned");
      box.innerHTML = '<div class="card"><span class="ban-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M5.700 5.700l12.600 12.600"/></svg></span><h2 id="banT"></h2><p id="banWhy"></p><p class="note">Think this is a mistake? Email support@lumenhq.online.</p><button type="button" class="btn" id="banOut">Log out</button></div>';
      document.body.appendChild(box);
      $("#banOut").addEventListener("click", () => { if (auth) auth.signOut(); });
    }
    $("#banT").textContent = "You have been banned by " + (me.bannedBy && !isOwner({ id: me.bannedBy }) ? "a Moderator of Lumen" : "the Owner of Lumen");
    $("#banWhy").textContent = me.banReason ? "Reason: " + me.banReason : "You can't use Lumen with this account right now.";
  }

  /* ---------- "Your account was updated": what the owner changed from the Admin tab, shown once ---------- */
  let noteDone = 0;                                          // closed here already (the save may still be on its way)
  function noteSync() {
    const n = me && me.adminNote, items = n && Array.isArray(n.items) ? n.items.filter(x => typeof x === "string" && x) : [];
    let box = $("#noteBox");
    const on = !!(user && items.length && n.at > (me.adminSeen || 0) && n.at > noteDone && me.banned !== true && me.needsSubjects !== true);
    if (!on) { if (box) box.remove(); return; }
    if (!box && H.timer.running) return;                     // never interrupts a session; it comes up afterwards
    if (box && box.dataset.at === String(n.at)) return;
    if (!box) {
      box = document.createElement("div"); box.id = "noteBox"; box.className = "ban-box note-box"; box.setAttribute("role", "alertdialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-labelledby", "noteT");
      box.innerHTML = '<div class="card"><span class="ban-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.500v.1"/></svg></span><h2 id="noteT">Your account was updated</h2><p>The Lumen team changed this on your account:</p><ul id="noteL"></ul><p class="note">If you think this is a mistake, contact us at <a href="mailto:support@lumenhq.online">support@lumenhq.online</a>.</p><button type="button" class="btn" id="noteOk">Got it</button></div>';
      document.body.appendChild(box);
      $("#noteOk").addEventListener("click", () => { const at = +box.dataset.at; noteDone = at; box.remove(); if (ref) ref.update({ adminSeen: at }).catch(() => {}); });
      setTimeout(() => { const b = $("#noteOk"); if (b) b.focus({ preventScroll: true }); }, 0);
    }
    const rep = n.about === "report", good = n.about === "ver" || n.about === "mod";                 // good news is green and shows the new badge
    $("#noteT").textContent = n.about === "mod" ? "You are now a moderator, chosen by the Owner of Lumen" : n.about === "ver" ? "You have been verified by the Owner of Lumen" : rep ? "Your report was answered" : "Your account was updated";
    $("#noteT").nextElementSibling.textContent = good ? "Congratulations! This is what's new:" : rep ? "The Lumen team looked at what you sent:" : "The Lumen team changed this on your account:";
    box.classList.toggle("good", good); if (good) $(".ban-ic", box).innerHTML = n.about === "mod" ? MODB : BADGE; $(".note", box).hidden = good;
    box.dataset.at = n.at; $("#noteL").innerHTML = items.map(x => "<li>" + esc(x) + "</li>").join("");
  }

  /* ---------- Last seen: lets the Admin tab count who is around today (written at most every 10 minutes) ---------- */
  let seenAt = 0;
  function markHere() {
    if (!ref || !me || me.banned || document.hidden || Date.now() - seenAt < 600000) return;
    seenAt = Date.now();
    if (Date.now() - (me.lastSeen || 0) < 600000) return;
    ref.update({ lastSeen: seenAt, lastOn: window.MorrowNative ? "app" : "web" }).catch(() => {});
  }
  setInterval(markHere, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) markHere(); });

  /* ---------- Streak: computed from the saved days (1 minute counts) ----------
     Like chess.com, missing a day does not reset the streak straight away: it is
     PAUSED for up to GRACE full days. Studying again within that time carries the
     streak on (paused days do not add to it); missing more than GRACE days resets it. */
  const GRACE = 2;
  // The owner can set a streak from the Admin tab. It is kept as streakSet: { n, d }, meaning "on day d the streak was n",
  // and every study day after d adds to it as usual (n = 0 starts the count again after d).
  const streakMark = u => { const a = u && u.streakSet; return a && Number.isInteger(a.n) && a.n >= 0 && /^\d{4}-\d\d-\d\d$/.test(a.d || "") && a.d <= dstr() ? a : null; };
  function streakInfo(u) {
    u = u || me;
    const d = daysOf(u), legacy = (u && u.studyDays) || [], A = streakMark(u);
    const ok = x => (d[x] && d[x].total >= 60) || legacy.includes(x);
    const hit = x => ok(x) || !!(A && A.n && x === A.d), over = x => !!A && (A.n ? x < A.d : x <= A.d);   // over: days the set streak already covers
    let last = -1;                                          // days since the last study day (0 = today)
    for (let i = 0; i <= GRACE + 1; i++) { const x = ago(i); if (over(x)) break; if (hit(x)) { last = i; break; } }
    let cur = 0;
    const bridged = new Set();                              // missed days that the streak paused over
    if (last >= 0) {
      let gap = [];
      for (let i = last; i < 800; i++) {
        const x = ago(i);
        if (over(x)) break;
        if (hit(x)) { cur += A && x === A.d ? A.n : 1; gap.forEach(g => bridged.add(g)); gap = []; }
        else { gap.push(x); if (gap.length > GRACE) break; }
      }
    }
    for (let i = 1; i < last; i++) bridged.add(ago(i));     // the pause that is running now
    let best = 0, run = 0, prev = null;
    Object.keys(d).concat(legacy, A && A.n ? [A.d] : []).filter(hit).sort().filter((k, i, a) => a.indexOf(k) === i).forEach(k => {
      const gap = prev ? Math.round((new Date(k + "T00:00:00") - new Date(prev + "T00:00:00")) / 864e5) - 1 : 0;
      run = prev && gap <= GRACE && !(A && !A.n && prev <= A.d && k > A.d) ? run + 1 : 1;
      if (A && A.n && k === A.d) run = A.n;
      best = Math.max(best, run); prev = k;
    });
    if (u && !A && (u.lastStudyDate === dstr() || u.lastStudyDate === ago(1))) cur = Math.max(cur, u.streak || 0);   // older saves
    const paused = cur > 0 && last >= 2;                    // at least one full day missed, still inside the grace
    const daysLeft = paused ? GRACE + 2 - last : 0;         // 1 = study today, 2 = today or tomorrow
    return { cur, best: Math.max(best, cur, (u && u.bestStreak) || 0), ok, paused, daysLeft, today: last === 0, bridged };
  }
  function renderStreak() {
    const s = streakInfo(), txt = s.cur + " day streak", short = s.paused ? s.cur + " · paused" : txt;
    $("#chipTxt").textContent = short; $("#wkStreak").textContent = txt; $("#wkBest").textContent = "Best: " + s.best + " days";
    $("#mStreak").textContent = short; $("#mStrTitle").textContent = txt; $("#mBest").textContent = "Best: " + s.best + " days";
    $$(".streak-chip").forEach(c => { c.classList.toggle("paused", s.paused); c.classList.toggle("lit", s.today); });
    // the leaf on the streak pulses until the tree has been watered today
    const wet = (() => { try { const d = new Date(); return localStorage.getItem("lumen-tree-watered") === d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); } catch (e) { return false; } })();
    $$(".streak-chip, .m-chip").forEach(c => { if (c.querySelector(".leaf-cue")) { c.classList.toggle("needs-water", !wet); c.title = wet ? "Your streak tree (watered today)" : "Tap to water your streak tree"; } });
    const note = $("#mStrNote");
    if (note) {
      note.className = "m-str-note" + (s.paused ? " paused" : "");
      note.textContent = s.paused
        ? "Streak paused. Study today" + (s.daysLeft > 1 ? " or tomorrow" : "") + " to keep your " + s.cur + " days. Paused days don't count, but you won't lose it."
        : s.today ? "Done for today. Come back tomorrow to make it " + (s.cur + 1) + "."
        : s.cur ? "Study at least a minute today to make it " + (s.cur + 1) + "."
        : "Study for a minute today to start a streak. Miss a day and it pauses instead of resetting.";
    }
    const now = new Date(), mon = new Date(now); mon.setDate(now.getDate() - (now.getDay() + 6) % 7);
    const PAUSE = '<svg viewBox="0 0 24 24"><path d="M9.5 7v10M14.5 7v10"/></svg>';
    const dh = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((l, i) => {
      const d = new Date(mon); d.setDate(mon.getDate() + i); const x = dstr(d), done = s.ok(x), pz = !done && s.bridged.has(x);
      return '<div class="day' + (done ? " done" : "") + (pz ? " paused" : "") + (x === dstr() ? " today" : "") + '" style="--i:' + i + '" title="' + (pz ? "Streak paused" : "") + '"><span class="dot">' + (pz ? PAUSE : CHK) + "</span>" + l + "</div>";
    }).join("");
    $("#days").innerHTML = dh; $("#mDays").innerHTML = dh;
  }

  /* ---------- Streak tree: tap the streak to see a 3D tree that grows with it ---------- */
  let treeLoading = null;
  function treeSeed() {
    if (user && user.uid) return user.uid;
    try { let k = localStorage.getItem("lumen-tree-seed"); if (!k) { k = Math.random().toString(36).slice(2); localStorage.setItem("lumen-tree-seed", k); } return k; } catch (e) { return "lumen"; }
  }
  function openTree() {
    if (window.LumenTree && LumenTree.isOpen()) return;
    const go = () => { const s = streakInfo(); LumenTree.open({ days: s.cur, best: s.best, paused: s.paused, today: s.today, seed: treeSeed() }); };
    if (window.LumenTree) return go();
    if (!treeLoading) treeLoading = new Promise((res, rej) => {
      const v = (() => { try { return new URL(document.querySelector('script[src*="app.js"]').src).searchParams.get("v") || ""; } catch (e) { return ""; } })();
      const sc = document.createElement("script"); sc.src = "streak-tree.js" + (v ? "?v=" + v : ""); sc.async = true;
      sc.onload = res; sc.onerror = () => { treeLoading = null; rej(); }; document.head.appendChild(sc);
    });
    treeLoading.then(go, () => H.toast("Could not open the streak tree. Check your connection."));
  }
  H.openTree = openTree;

  window.addEventListener("lumen-tree-watered", () => renderStreak());
  $$(".streak-chip, .ts-streak, .m-streak, .week-head").forEach(el => {
    el.classList.add("tree-open"); el.setAttribute("role", "button"); el.tabIndex = 0;
    el.setAttribute("aria-label", "Open your streak tree");
    el.addEventListener("click", openTree);
    el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openTree(); } });
  });
  { const mc = $("#mStreak"); const chip = mc && mc.closest(".m-chip"); if (chip) { chip.classList.add("tree-open"); chip.setAttribute("role", "button"); chip.tabIndex = 0; chip.setAttribute("aria-label", "Open your streak tree"); chip.addEventListener("click", openTree); } }

  /* ---------- Progress (reads the live "days" map) ---------- */
  $$("#rngSeg button").forEach(b => b.addEventListener("click", () => {
    $$("#rngSeg button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    H.place($("#rngInd"), b); range = +b.dataset.r; drawProg(true);
  }));
  function count(el, to) { const t0 = performance.now(); (function f(t) { const p = Math.min(1, (t - t0) / 900); el.textContent = (to * (1 - Math.pow(1 - p, 3))).toFixed(1); if (p < 1) requestAnimationFrame(f); })(t0); }
  function drawProg(animate) {
    const D = daysOf(me), t = dstr(), n = new Date(), mon = new Date(n); mon.setDate(n.getDate() - (n.getDay() + 6) % 7);
    const ms = dstr(mon), today = (D[t] && D[t].total) || 0, target = ((me && me.dailyGoal) || 4) * 3600;
    const week = Object.keys(D).filter(d => d >= ms && d <= t).reduce((a, d) => a + (D[d].total || 0), 0);
    $("#stToday").innerHTML = H.num(fmt(today)); $("#stWeek").innerHTML = H.num(fmt(week));
    const tp = pointsOf(me);
    if (animate) count($("#stPts"), tp); else $("#stPts").textContent = tp.toFixed(1);
    const pc = Math.min(100, Math.round(today / target * 100)), bar = $("#goalBar");
    $("#goalTx").textContent = fmt(today) + " of " + fmt(target); $("#goalPct").textContent = pc + "%";
    if (animate) { bar.style.width = "0%"; requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = pc + "%"; })); } else bar.style.width = pc + "%";
    const tot = [...Array(range)].map((_, i) => Math.round((((D[ago(range - 1 - i)] || {}).total) || 0) / 60));
    $("#mPeak").textContent = Math.max(0, ...tot); $("#mEmpty").hidden = tot.some(v => v > 0);
    if (typeof Chart === "undefined") return;
    const css = getComputedStyle(document.documentElement), ink = css.getPropertyValue("--ink").trim(), mu = css.getPropertyValue("--muted").trim();
    const dl = [...Array(range)].map((_, i) => ago(range - 1 - i));
    const val = (d, k) => Math.round((D[d] ? (k ? (D[d].by || {})[k] : D[d].total) : 0) / 60) || 0;
    const subs = H.getSubjects().map(s => ({ k: key(s.name), name: s.name, color: s.color })), known = new Set(subs.map(s => s.k)), extra = new Set();
    dl.forEach(d => Object.keys((D[d] && D[d].by) || {}).forEach(k => { if (!known.has(k)) extra.add(k); }));
    const lines = subs.concat([...extra].map(k => ({ k, name: k, color: "#b4bac4" }))).filter(s => dl.some(d => val(d, s.k) > 0));
    if (chart) chart.destroy();
    // stacked bars: one per day, split by subject colour; only the top of each bar is rounded
    const bg = css.getPropertyValue("--bg").trim(), surf = css.getPropertyValue("--surface").trim(), line = css.getPropertyValue("--line").trim(), acc = css.getPropertyValue("--accent").trim() || ink;
    const total = dl.map(d => val(d)), wk = range <= 7, peak = Math.max(0, ...total);
    const dur = m => { m = Math.round(m); return m >= 60 ? Math.floor(m / 60) + "h" + (m % 60 ? " " + (m % 60) + "m" : "") : m + "m"; };
    const step = [15, 30, 60, 120, 180, 240, 360].find(s => peak / s <= 4) || 480;
    const isTop = ctx => { const i = ctx.dataIndex, ds = ctx.chart.data.datasets; let top = -1; ds.forEach((s, k) => { if ((s.data[i] || 0) > 0 && ctx.chart.isDatasetVisible(k)) top = k; }); return top === ctx.datasetIndex; };
    const barOpt = { stack: "s", borderSkipped: false, borderWidth: { top: 2, bottom: 0, left: 0, right: 0 }, borderColor: surf, maxBarThickness: wk ? 28 : 11, categoryPercentage: .7, barPercentage: 1,
      borderRadius: ctx => { const r = wk ? 7 : 4; return isTop(ctx) ? { topLeft: r, topRight: r, bottomLeft: 0, bottomRight: 0 } : 0; } };
    let sets = lines.map(s => Object.assign({ label: s.name, data: dl.map(d => val(d, s.k)), backgroundColor: s.color }, barOpt));
    const rest = total.map((t, i) => Math.max(0, t - sets.reduce((a, s) => a + (s.data[i] || 0), 0)));
    if (!sets.length) sets = [Object.assign({ label: "Focus", data: total, backgroundColor: acc }, barOpt)];
    else if (rest.some(v => v > 0)) sets.push(Object.assign({ label: "Other", data: rest, backgroundColor: mu }, barOpt));
    const dates = dl.map(d => new Date(d + "T00:00:00"));
    chart = new Chart($("#chart"), {
      type: "bar",
      data: { labels: dates.map((d, i) => i === dl.length - 1 ? "Today" : wk ? d.toLocaleDateString("en-GB", { weekday: "short" }) : String(d.getDate())), datasets: sets },
      options: { maintainAspectRatio: false, animation: animate ? { duration: 650, easing: "easeOutQuart" } : false, interaction: { mode: "index", intersect: false }, layout: { padding: { top: 6 } },
        scales: {
          x: { stacked: true, grid: { display: false }, border: { display: false }, ticks: { color: mu, font: { size: 11 }, maxRotation: 0, autoSkip: true, maxTicksLimit: wk ? 7 : 8 } },
          y: { stacked: true, beginAtZero: true, suggestedMax: peak ? undefined : 60, border: { display: false }, grid: { color: line, drawTicks: false },
            ticks: { color: mu, font: { size: 11 }, padding: 8, stepSize: step, callback: v => v ? dur(v) : "" } }
        },
        plugins: {
          legend: { display: sets.length > 1, position: "bottom", labels: { color: mu, usePointStyle: true, pointStyle: "circle", boxWidth: 6, boxHeight: 6, padding: 14, font: { size: 11 } } },
          tooltip: { backgroundColor: ink, titleColor: bg, bodyColor: bg, footerColor: bg, padding: 10, cornerRadius: 12, boxPadding: 4, usePointStyle: true,
            filter: it => it.parsed.y > 0,
            callbacks: {
              title: it => it.length ? dates[it[0].dataIndex].toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" }) : "",
              label: it => " " + it.dataset.label + "  " + dur(it.parsed.y),
              footer: it => it.length > 1 ? "Total  " + dur(total[it[0].dataIndex] || 0) : ""
            } }
        } }
    });
  }
  H.redrawProgress = () => { if (!$("#panel-progress").hidden) drawProg(false); };
  // what lumen-send.js needs to draw a picture of the progress and to send a report
  H.sendData = () => ({ user, me, db, range, D: daysOf(me), streak: streakInfo(), subjects: H.getSubjects(), fmt, dstr, ago, key, errMsg });
  try { matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => setTimeout(H.redrawProgress, 60)); } catch (e) { /* old browsers */ }   // chart colours follow the theme

  /* ---------- Quiz: one quiz per person per day; every right answer is +1 point ----------
     quizzes/{uid}_{day}: { uid, name, photoURL, ver, subject, type: "mc"|"tf", q, opts, key, day, ts, n, c }
     "key" is a hash of the quiz id and the right option, so the answer is not stored in plain text.
     n / c count answers and right answers. What each person answered lives in their own users doc (quizAns). */
  const QZ = { list: null, unsub: null, err: "", filter: "mine", type: "mc", pick: -1, busy: false, local: {}, right: {}, img: {}, bz: new Set(), fix: null, was: false };
  // Multiple choice has five answers for A/L and four for O/L, like the real papers. A quiz that is being corrected keeps the number it had.
  const LET = "ABCDE", qzCount = () => QZ.type === "tf" ? 2 : QZ.fix && QZ.fix.quiz.type === "mc" ? QZ.fix.quiz.opts.length : levelOf(me) === "ol" ? 4 : 5;
  const qzCol = () => db.collection("quizzes");
  const qzToday = () => user ? user.uid + "_" + dstr() : "";
  // The id of a new quiz. The day stays last: clearing out old answers reads it from there. Moderators and the owner get a new id for each further quiz.
  const qzNewId = () => { const id = qzToday(); return H.quizMods() && ((QZ.list || []).some(q => q.id === id) || (window.LumenQuiz ? LumenQuiz.mine() : []).some(d => d.id === id)) ? user.uid + "_" + Date.now().toString(36) + "_" + dstr() : id; };
  async function qzHash(id, i) {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id + "|" + i + "|lumen-quiz"));
    return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, "0")).join("");
  }
  async function qzRightOf(q) {
    if (QZ.right[q.key] !== undefined) return QZ.right[q.key];
    let r = -1;
    for (let i = 0; i < (q.opts || []).length; i++) if (await qzHash(q.id, i) === q.key) { r = i; break; }
    return (QZ.right[q.key] = r);
  }
  // My answer to a quiz: { p: option, ok, v: points earned, r: which version }. A corrected quiz (rev) can be answered again.
  const qzRaw = id => QZ.local[id] || (me && me.quizAns && me.quizAns[id]) || null, qzWon = a => !a ? 0 : typeof a.v === "number" ? a.v : a.ok ? 1 : 0;
  const qzAns = id => { const a = qzRaw(id), q = a && (QZ.list || []).find(x => x.id === id); return a && (Number(a.r) || 0) === ((q && Number(q.rev)) || 0) ? a : null; };
  const qzAgo = q => { const n = Math.round((new Date(dstr() + "T00:00:00") - new Date(q.day + "T00:00:00")) / 864e5); return n <= 0 ? "Today" : n === 1 ? "Yesterday" : n + " days ago"; };
  function startQuizFeed() {
    if (!user || QZ.unsub) return;
    QZ.err = "";
    QZ.unsub = qzCol().where("day", ">=", ago(6)).orderBy("day", "desc").limit(200).onSnapshot(s => {
      QZ.list = s.docs.map(d => Object.assign({}, d.data(), { id: d.id })).filter(q => q && typeof q.q === "string" && Array.isArray(q.opts));
      renderQuiz();
    }, e => { QZ.unsub = null; QZ.list = []; QZ.err = errMsg("Quizzes could not load", e); renderQuiz(); });
  }
  function stopQuizFeed() { if (QZ.unsub) QZ.unsub(); QZ.unsub = null; QZ.list = null; QZ.local = {}; renderQuiz(); }

  function qzMineCard() {
    const box = $("#qzMine");
    if (!user) {
      box.innerHTML = '<div class="qz-hero"><span class="qz-ic">?</span><div><h2>Daily quiz</h2><p>Post one quiz a day for a subject you study, and answer everyone else\'s. Every right answer is +1 point.</p></div></div><button type="button" class="btn qz-signin" data-fx="ripple">Sign in with Google</button>';
      return;
    }
    const many = H.quizMods(), desk = window.LumenQuiz ? LumenQuiz.mine() : [], now = desk.find(d => d.id === qzToday()), posted = (QZ.list || []).filter(q => many ? q.uid === user.uid && q.day === dstr() : q.id === qzToday()).sort((a, b) => b.ts - a.ts), mine = posted[0];
    const tday = daysOf(me)[dstr()] || {}, won = (tday.qzOk || 0) + (tday.qzX || 0), tried = tday.qz || 0;     // qzX: points above 1 for each right answer
    const back = desk.filter(d => d.state === "removed" && d.fix && d.day >= ago(6)).map(d => '<div class="qz-back"><div><b>Removed by a moderator</b><p>' + sci(d.quiz.q, bzOn(d.quiz, "q")) + "</p><small>" + esc(d.reason) + '</small></div><button type="button" class="btn small" data-fix="' + esc(d.id) + '">Correct it</button></div>').join("");
    const stat = '<div class="qz-stat"><b>' + won + '</b><span>point' + (won === 1 ? "" : "s") + ' from quizzes today' + (tried ? " · " + tried + " answered" : "") + '</span></div>';
    if (many) {                                                 // moderators and the owner: as many quizzes a day as they like
      const wait = desk.filter(d => d.state === "waiting" && d.day === dstr());
      box.innerHTML = back + (posted.length || wait.length ? "" : '<div class="qz-hero"><span class="qz-ic">+</span><div><h2>Today\'s quiz</h2><p>Ask something you learned today, for one of your subjects.</p></div></div>') +
        wait.map(d => '<div class="qz-mine-h"><span class="qz-done wait">With the moderators</span><small>' + esc(d.quiz.subject) + '</small></div><p class="qz-mine-q">' + sci(d.quiz.q, bzOn(d.quiz, "q")) + '</p><button type="button" class="btn ghost small qz-undo" data-undo="' + esc(d.id) + '">Take it back</button>').join("") +
        posted.map(q => '<div class="qz-mine-h"><span class="qz-done">Posted</span><small>' + esc(q.subject) + '</small></div>' + qzLevel(q) + '<p class="qz-mine-q">' + sci(q.q, bzOn(q, "q")) + '</p>' + qzPic(q, "q", "small") +
          '<div class="qz-mine-s"><span><b>' + (q.n || 0) + '</b> answered</span><span><b>' + (q.n ? Math.round((q.c || 0) / q.n * 100) : 0) + '%</b> got it right</span></div>').join("") +
        stat + '<button type="button" class="btn qz-new" data-fx="ripple">Create ' + (posted.length || wait.length ? "another " : "") + 'quiz</button>';
    } else if (mine) {
      const pct = mine.n ? Math.round((mine.c || 0) / mine.n * 100) : 0;
      box.innerHTML = back + '<div class="qz-mine-h"><span class="qz-done">Posted</span><small>' + esc(mine.subject) + '</small></div>' + qzLevel(mine) + '<p class="qz-mine-q">' + sci(mine.q, bzOn(mine, "q")) + '</p>' + qzPic(mine, "q", "small") +
        '<div class="qz-mine-s"><span><b>' + (mine.n || 0) + '</b> answered</span><span><b>' + pct + '%</b> got it right</span></div>' + stat +
        '<p class="note qz-next">You can post a new quiz tomorrow.</p>';
    } else if (now && now.state === "waiting") {
      box.innerHTML = back + '<div class="qz-mine-h"><span class="qz-done wait">With the moderators</span><small>' + esc(now.quiz.subject) + '</small></div><p class="qz-mine-q">' + sci(now.quiz.q, bzOn(now.quiz, "q")) + '</p><p class="note">A moderator is making the picture clear. Lumen tells you when your quiz is live.</p>' + stat + '<button type="button" class="btn ghost small qz-undo" data-undo="' + esc(now.id) + '">Take it back</button>';
    } else if (now && now.state === "removed") {
      box.innerHTML = back + (now.fix ? "" : '<div class="qz-back"><div><b>Your quiz was removed by a moderator</b><p>' + sci(now.quiz.q, bzOn(now.quiz, "q")) + "</p><small>" + esc(now.reason) + "</small></div></div>") + stat + '<p class="note qz-next">You can post a new quiz tomorrow.</p>';
    } else {
      box.innerHTML = back + '<div class="qz-hero"><span class="qz-ic">+</span><div><h2>Today\'s quiz</h2><p>Ask something you learned today. One quiz a day, for one of your subjects.</p></div></div>' + stat +
        '<button type="button" class="btn qz-new" data-fx="ripple">Create quiz</button>';
    }
  }
  /* ---------- science formatting for quizzes ----------
     The quiz is saved exactly as typed; it is only drawn nicely: H2O → H₂O, Fe3+ → Fe³⁺, SO4^2- → SO₄²⁻,
     22.2 dm3 / dm^3 → dm³, mol dm-3 → mol dm⁻³, 2.0 x 10^-3 → 2.0 × 10⁻³, m1 → m₁, -> → →, <=> → ⇌.
     The text is escaped first and only digits and signs are wrapped, so it can never inject markup. */
  const ELEM = new Set("H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am".split(" "));
  const UNIT = "(?:dm|cm|mm|km|nm|m|s|ms|mol|kg|g|mg|J|kJ|N|Pa|kPa|K|W|kW|Hz|L|A|V|C)";
  const sup = t => "<sup>" + t.replace(/-/g, "−") + "</sup>", sub = t => "<sub>" + t + "</sub>";
  function sciFormula(core) {
    // one formula like 2H2O, Ca(OH)2, NH4+, Fe3+, OH-, Cl2; returns HTML or null when it is not a formula
    const m = /^(\d*)((?:[A-Z][a-z]?\d*|\(|\)\d*|\[|\]\d*)+)([+\-−]?)$/.exec(core);
    if (!m) return null;
    const [, coef, body, sign] = m, syms = body.match(/[A-Z][a-z]?/g) || [];
    if (!syms.length || !syms.every(s => ELEM.has(s))) return null;
    if (!/\d/.test(body) && !sign) return null;                     // HCl, NaCl, CO: already fine as they are
    if (sign && syms.length === 1 && /^[A-Z][a-z]?\d+$/.test(body)) return coef + body.replace(/\d+$/, "") + sup(body.match(/\d+$/)[0] + sign);   // Fe3+, Cu2+
    if (sign && /\]\d+$/.test(body)) { const d = body.match(/\d+$/)[0]; return coef + body.slice(0, -d.length).replace(/([A-Za-z)\]])(\d+)/g, (_, a, n) => a + sub(n)) + sup(d + sign); }   // [FeSCN]2+, [Cu(NH3)4]2+
    return coef + body.replace(/([A-Za-z)\]])(\d+)/g, (_, a, d) => a + sub(d)) + (sign ? sup(sign) : "");
  }
  // Benzene as a ring, only where the writer asked for it: C6H6, C6H5OH, C6H5NO2, CH3C6H5... The marks become drawings at the very end.
  const RINGS = {
    "\uE001": '<svg class="bz" viewBox="0 0 28 28" role="img" aria-label="benzene"><path d="M14 2.500l9.960 5.750v11.500L14 25.500 4.040 19.750V8.250zM14 5.900l7 4.050M21 18.050l-7 4.050M7 9.950v8.100"/></svg>',
    "\uE002": '<svg class="bz" viewBox="1 0 37 28" role="img" aria-label="benzene ring with"><path d="M25.500 14l-5.750 9.960H8.250L2.500 14l5.750-9.960h11.500zM25.500 14H37M18.050 7l4.050 7M18.050 21h-8.100M5.900 14l4.050-7"/></svg>',
    "\uE003": '<svg class="bz" viewBox="-10 0 37 28" role="img" aria-label="on a benzene ring"><path d="M25.500 14l-5.750 9.960H8.250L2.500 14l5.750-9.960h11.500zM2.500 14H-9M18.050 7l4.050 7M18.050 21h-8.100M5.900 14l4.050-7"/></svg>'
  };
  function bzWord(core) {
    const part = t => /^(?:[A-Z][a-z]?\d*|\(|\)\d*|=|-)+[+\-−]?$/.test(t) && (t.match(/[A-Z][a-z]?/g) || []).every(s => ELEM.has(s)) && !/C6H[56]/.test(t) ? sciFormula(t) || t.replace(/([A-Za-z)])(\d+)/g, (_, a, d) => a + sub(d)) : null;
    let m = /^(\d*)C6H6$/.exec(core); if (m) return m[1] + "\uE001";
    m = /^(\d*)C6H5-?(.+)$/.exec(core); if (m) { const p = /[A-Z]/.test(m[2]) ? part(m[2]) : null; return p == null ? null : m[1] + "\uE002" + p; }
    m = /^(\d*)([A-Z(].*?)-?C6H5$/.exec(core); if (m) { const p = part(m[2]); return p == null ? null : m[1] + p + "\uE003"; }
    return null;
  }
  function sciWord(word, bz) {
    const m = /^(.*?)((?:\((?:s|l|g|aq)\))?[.,;:!?]*)$/.exec(word), core = m[1], tail = m[2];   // keeps state symbols: Ca(OH)2(s)
    if (bz) { const r = bzWord(core); if (r != null) return r + tail; }
    let f = sciFormula(core);
    if (f == null && /[.·]/.test(core) && /[A-Z]/.test(core)) {      // hydrates: CuSO4.5H2O
      const parts = core.split(/[.·]/), out = parts.map(p => sciFormula(p) || (/^[A-Z]/.test(p) && p.split(/[A-Z]/).length > 1 && [...p.matchAll(/[A-Z][a-z]?/g)].every(s => ELEM.has(s[0])) && /^\d*[A-Za-z()]+$/.test(p) ? p : null));
      if (out.every(x => x != null)) f = out.join("·");
    }
    return f == null ? word : f + tail;
  }
  function sci(raw, bz) {
    let s = String(raw == null ? "" : raw).replace(/[\uE001-\uE003]/g, "");
    s = s.replace(/<=>|<->/g, "⇌").replace(/->/g, "→").replace(/>=/g, "≥").replace(/<=/g, "≤").replace(/\+\/-|\+-(?=\s*\d)/g, "±").replace(/!=/g, "≠")
      .replace(/(\d)\s*[xX*]\s*(?=10\s*\^)/g, "$1 × ").replace(/(\d)\s+[xX*]\s+(?=\d)/g, "$1 × ")
      .replace(/(\d)\s*(?:deg\s*C|°\s*C|oC)\b/g, "$1 °C").replace(/(\d)\s*deg\b/g, "$1°");
    s = esc(s);
    s = s.replace(/\^\{([^}]*)\}/g, (_, t) => sup(t)).replace(/\^\s*([+\-−]?[0-9.]+[+\-]?|[+\-]|[A-Za-z]+)/g, (_, t) => sup(t));
    // units: dm3 after a number or a unit, any unit with a negative power (mol dm-3, m s-2)
    s = s.replace(new RegExp("(?<=\\d\\s?|" + UNIT + "\\s)(" + UNIT + ")(\\d)(?![\\w])", "g"), (_, u, d) => u + sup(d))
      .replace(new RegExp("(?<![\\w])(" + UNIT + ")-(\\d)(?![\\w])", "g"), (_, u, d) => u + sup("-" + d));
    // words outside tags: formulas, then single-letter variables (m1 → m₁, θ1 → θ₁)
    return s.split(/(<[^>]+>)/).map((part, i, all) => {
      if (part.startsWith("<")) return part;
      const insideSup = i > 0 && /^<su[bp]>$/.test(all[i - 1]);
      if (insideSup) return part;
      return part.split(/(\s+)/).map(w => /\s/.test(w) || !w ? w : sciWord(w, bz)).join("")
        .replace(/(^|[\s(=,])([a-zθλρωμαβ])(\d{1,2})(?=$|[\s),=;:.?!])/g, (_, a, l, d) => a + l + sub(d));
    }).join("").replace(/[\uE001-\uE003]/g, c => RINGS[c]);
  }
  H.sci = sci;
  const hasBz = t => /class="bz"/.test(sci(t, true)), bzOn = (q, k) => Array.isArray(q.bz) && q.bz.includes(String(k));   // q.bz lists where the ring is drawn: "q" and "0" to "3"

  /* ---------- levels: set by a moderator or the owner; the points can be changed from 1 to 10 ---------- */
  const QLV = [null, ["Bronze", "Remember the basics", "#C08A5E", 1], ["Silver", "Use what you know", "#A9B1BC", 3], ["Gold", "Choose the right method", "#DDB64E", 6], ["Platinum", "Bring ideas together", "#7FC4BD", 8], ["Diamond", "Solve something new", "#7FB2F0", 10]];
  const qzPts = q => { const n = Math.round(Number(q && q.pts)); return n >= 1 && n <= 10 ? n : 1; }, qzPoints = n => n + (n === 1 ? " point" : " points");
  const qzLevel = q => { const l = QLV[q && q.lv]; return l ? '<div class="qz-lv"><span class="qz-tag" style="--lv:' + l[2] + '">' + l[0] + "</span><span>" + l[1] + "</span><b>" + qzPoints(qzPts(q)) + "</b></div>" : qzPts(q) > 1 ? '<div class="qz-lv"><b>' + qzPoints(qzPts(q)) + "</b></div>" : ""; };
  const qzPic = (q, k, cls) => Array.isArray(q.img) && q.img.includes(String(k)) ? '<span class="qz-pic ' + (cls || "") + '" data-pic="' + esc(q.id) + '" data-k="' + k + '" data-rev="' + (Number(q.rev) || 0) + '"></span>' : "";

  function qzCard(q) {
    const a = qzAns(q.id), right = QZ.right[q.key], answered = !!a, name = i => sci(q.opts[i], bzOn(q, i)) || LET[i], pics = Array.isArray(q.img) && q.img.some(k => k !== "q");
    const head = '<div class="qz-c-h"><span class="avatar">' + av(q) + '</span><div class="qz-c-who"><b>' + esc(q.name || "Someone") + (isOwner({ uid: q.uid }) ? CROWN : isMod(q) ? MODB : q.ver ? BADGE : "") + '</b><small>' + qzAgo(q) + '</small></div><span class="qz-subj">' + esc(q.subject) + '</span></div>';
    const opts = (q.opts || []).map((o, i) => {
      let cls = "qz-opt";
      if (answered && right !== undefined) { if (i === right) cls += " right"; else if (i === a.p) cls += " wrong"; }
      if (answered && i === a.p) cls += " picked";
      return '<button type="button" class="' + cls + '" data-q="' + esc(q.id) + '" data-i="' + i + '"' + (answered ? " disabled" : "") + '><span class="qz-l">' + (q.type === "tf" ? "" : LET[i] || "") + '</span><span class="qz-t">' + qzPic(q, i) + sci(o, bzOn(q, i)) + '</span></button>';
    }).join("");
    const mod = H.quizMods() ? '<button type="button" class="btn ghost small qz-mod" data-mod="' + esc(q.id) + '">Moderate</button>' : "";
    const foot = (answered ? '<p class="qz-res ' + (a.ok ? "ok" : "no") + '">' + (a.ok ? "Right answer · +" + qzPoints(qzWon(a)) : "Not this time" + (right >= 0 && right !== undefined ? ". The answer was " + name(right) + "." : ".")) + "</p>" : "") + mod;
    return '<article class="card qz-card' + (answered ? " done" : "") + (q.type === "tf" ? " tf" : "") + (pics ? " pics" : "") + '" data-id="' + esc(q.id) + '">' + head + qzLevel(q) + '<p class="qz-q">' + sci(q.q, bzOn(q, "q")) + "</p>" + qzPic(q, "q", "big") + '<div class="qz-opts-a">' + opts + "</div>" + foot + "</article>";
  }
  function renderQuiz() {
    if (!$("#panel-quiz")) return;
    qzMineCard(); qzTopUp();
    if (window.LumenQuiz) requestAnimationFrame(LumenQuiz.pics);
    const mine = new Set(H.getSubjects().map(s => key(s.name)));
    const others = (QZ.list || []).filter(q => (!user || q.uid !== user.uid) && levelOf(q) === levelOf(me));
    // the quiz tab badge: unanswered quizzes for your subjects
    const fresh = others.filter(q => !qzAns(q.id) && mine.has(key(q.subject))).length;
    const nd = $('#mnav [data-go="quiz"] .nd'); if (nd) nd.hidden = !fresh;
    if ($("#panel-quiz").hidden) return;
    const subs = [...new Set(others.map(q => q.subject))].sort();
    const chips = [["mine", "Your subjects"], ["all", "All"]].concat(subs.map(n => ["s:" + key(n), n]));
    if (!chips.some(c => c[0] === QZ.filter)) QZ.filter = "mine";
    $("#qzChips").innerHTML = user ? chips.map(c => '<span class="chip' + (QZ.filter === c[0] ? " on" : "") + '" style="--c:var(--ink);--oc:var(--bg)"><button type="button" class="chip-main" data-k="' + esc(c[0]) + '">' + esc(c[1]) + "</button></span>").join("") : "";
    let list = others.filter(q => QZ.filter === "all" ? true : QZ.filter === "mine" ? mine.has(key(q.subject)) : "s:" + key(q.subject) === QZ.filter);
    list.sort((x, y) => (!!qzAns(x.id) - !!qzAns(y.id)) || (y.ts || 0) - (x.ts || 0));
    const empty = $("#qzEmpty");
    if (!user) { $("#qzList").innerHTML = ""; empty.hidden = true; return; }
    if (QZ.list === null) { $("#qzList").innerHTML = '<div class="card qz-skel"></div><div class="card qz-skel"></div>'; empty.hidden = true; return; }
    $("#qzList").innerHTML = list.map(qzCard).join("");
    empty.hidden = !!list.length;
    empty.textContent = QZ.err || (QZ.filter === "mine" && others.length ? "No new quizzes for your subjects yet. Try All." : "No quizzes yet this week. Be the first: post today's quiz.");
    list.filter(q => qzAns(q.id) && QZ.right[q.key] === undefined).forEach(q => qzRightOf(q).then(() => { if (!$("#panel-quiz").hidden) renderQuiz(); }));
  }
  /* A quiz I already got right is worth more now: the difference is added once. Read and written in one step on the server, so two devices can't both add it. */
  let topAt = 0;
  async function qzTopUp() {
    if (!me || !ref || !QZ.list || QZ.busy || me.banned === true || Date.now() < topAt) return;
    const more = (all, q) => { const a = all && all[q.id]; return a && a.ok && (Number(a.r) || 0) === (Number(q.rev) || 0) ? Math.max(0, qzPts(q) - qzWon(a)) : 0; };
    const due = QZ.list.filter(q => more(me.quizAns, q) > 0); if (!due.length) return;
    topAt = Date.now() + 60000; const myRef = ref; let sum = 0;
    try {
      await db.runTransaction(async tx => {
        const d = (await tx.get(myRef)).data() || {}, F = firebase.firestore.FieldValue, quizAns = {}; sum = 0;
        due.forEach(q => { const n = more(d.quizAns, q); if (n > 0) { quizAns[q.id] = { v: qzPts(q) }; sum += n; } });
        if (sum) tx.set(myRef, { quizAns, totalPoints: F.increment(sum), days: { [dstr()]: Object.assign({ pts: F.increment(sum), qzX: F.increment(sum) }, ptsTimed(sum)) } }, { merge: true });
      });
      if (sum && ref === myRef) H.toast("+" + qzPoints(sum) + ": a quiz you got right is worth more now");
    } catch (e) { console.warn("Quiz points", e); }          // offline: tried again later
  }
  async function qzAnswer(btn) {
    if (QZ.busy || !user || !ref) return;
    const q = (QZ.list || []).find(x => x.id === btn.dataset.q), p = +btn.dataset.i;
    if (!q || qzAns(q.id) || q.uid === user.uid) return;
    QZ.busy = true;
    try {
      const right = await qzRightOf(q), ok = p === right, had = qzWon(qzRaw(q.id)), hit = ok ? 1 : 0, inc = ok ? Math.max(0, qzPts(q) - had) : 0;   // had: earned from it before it was corrected
      const mineA = { p, ok: hit, v: had + inc, r: Number(q.rev) || 0 };
      QZ.local[q.id] = mineA;
      const F = firebase.firestore.FieldValue, day = dstr();
      const quizAns = { [q.id]: mineA };
      Object.keys((me && me.quizAns) || {}).forEach(id => { const d = id.slice(-10); if (d < ago(14)) quizAns[id] = F.delete(); });   // keep the profile small
      const batch = db.batch();
      batch.set(ref, { quizAns, totalPoints: F.increment(inc), days: { [day]: Object.assign({ pts: F.increment(inc), qz: F.increment(1), qzOk: F.increment(hit), qzX: F.increment(inc - hit) }, ptsTimed(inc)) } }, { merge: true });
      batch.update(qzCol().doc(q.id), { n: F.increment(1), c: F.increment(hit) });
      renderQuiz();
      const r = btn.getBoundingClientRect();
      if (ok) { H.burst(r.left + r.width / 2, r.top + r.height / 2, 18, 1.2); H.toast(inc ? "Right answer · +" + qzPoints(inc) : "Right answer"); } else H.toast("Not this time");
      if (navigator.vibrate) navigator.vibrate(ok ? 18 : [12, 60, 12]);
      await batch.commit();
    } catch (e) { delete QZ.local[q.id]; renderQuiz(); H.toast(errMsg("Could not save your answer", e)); }
    finally { QZ.busy = false; }
  }

  /* quiz form */
  function qzDrawOpts() {
    const box = $("#qzOpts"), tf = QZ.type === "tf", n = qzCount();
    const old = $$(".qz-in", box).map(i => i.value);
    if (QZ.pick >= n) QZ.pick = -1;
    box.innerHTML = Array.from({ length: n }, (_, i) =>
      '<div class="qz-row' + (QZ.pick === i ? " on" : "") + '"><button type="button" class="qz-mark" role="radio" aria-checked="' + (QZ.pick === i) + '" aria-label="Mark as the right answer" data-i="' + i + '"></button>' +
      (tf ? '<span class="qz-tf">' + (i ? "False" : "True") + "</span>" : '<input class="field qz-in" type="text" maxlength="80" placeholder="Answer ' + LET[i] + '" value="' + esc(old[i] || "") + '">' + qzAdd(i)) + "</div>").join("");
  }
  /* Pictures in the form: QZ.img[k] = { src: small copy that is shown to everyone, big: larger copy for the moderators, ok: light background, send: goes to the moderators, cv: the picture the editor works on }, k = "q" or 0 to 4 */
  const PENI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.200-4.500L16.500 4.200a2 2 0 0 1 2.800 0l.5.5a2 2 0 0 1 0 2.800L8.500 18.800z"/></svg>';
  /** The picture editor, for every verified student: crop, clean the background, erase, draw, add labels. */
  async function qzEditPic(k) {
    if (!qzPicsOk() || !QZ.img[k] || !window.LumenQuiz) return;
    const all = QZ.img, src = {}; Object.keys(all).forEach(x => { if (all[x].cv && (x === "q" || QZ.type !== "tf")) src[x] = all[x].cv; }); if (!src[k]) return;
    try {
      const out = await LumenQuiz.edit(src, k, { q: $("#qzQ").value.trim() || "Your quiz", name: "Your pictures", subject: $("#qzSubject").value });
      if (!out || QZ.img !== all || $("#qzForm").hidden) return;
      Object.keys(out).forEach(x => { if (all[x]) all[x] = out[x]; }); qzDrawPics(); qzPreview();
    } catch (e) { H.toast(errMsg("The picture editor could not open", e)); }
  }
  const PICI = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.500" y="4.500" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.700"/><path d="M4.500 17.500l4.500-4 3 2.500 3.500-4 4.500 4.500"/></svg>', XI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const qzPicsOk = () => !!user && (isVer(me) || isMod(me)), qzWho = k => k === "q" ? "the question" : "answer " + LET[k];
  function qzAdd(k) {
    if (!qzPicsOk()) return "";
    const m = QZ.img[k];
    return m ? '<span class="qz-th' + (m.ok ? "" : " bad") + '"><button type="button" class="qz-ed" data-edpic="' + k + '" aria-label="Edit the picture for ' + qzWho(k) + '"><img src="' + esc(m.src) + '" alt=""><i>' + PENI + (k === "q" ? "Edit" : "") + '</i></button><button type="button" class="qz-un" data-unpic="' + k + '" aria-label="Remove the picture for ' + qzWho(k) + '">' + XI + "</button></span>"
      : '<button type="button" class="qz-addp" data-addpic="' + k + '" aria-label="Add a picture for ' + qzWho(k) + '">' + PICI + (k === "q" ? "<span>Add a picture</span>" : "") + "</button>";
  }
  function qzDrawPics() {
    $("#qzQPic").innerHTML = qzAdd("q"); qzDrawOpts();
    const bad = Object.keys(QZ.img).filter(k => !QZ.img[k].ok && (k === "q" || QZ.type !== "tf")), wait = bad.filter(k => !QZ.img[k].send), box = $("#qzBad");
    box.hidden = !bad.length;
    if (wait.length) box.innerHTML = "<b>The picture for " + qzWho(wait[0]) + " needs a white or light background</b><p>Make it white in the editor, choose another one, or send your quiz to the moderators. They clean up the picture and post the quiz for you.</p><div class=\"qz-bad-r\"><button type=\"button\" class=\"btn small\" data-edpic=\"" + wait[0] + "\">Edit picture</button><button type=\"button\" class=\"btn ghost small\" data-addpic=\"" + wait[0] + "\">Choose another</button><button type=\"button\" class=\"btn ghost small\" data-sendpic=\"1\">Send to moderators</button></div>";
    else if (bad.length) box.innerHTML = "<b>This quiz goes to the moderators first</b><p>They clean up the picture and post it. Lumen tells you when it is live.</p>";
    $("#qzPost").textContent = bad.length && !wait.length ? "Send to moderators" : QZ.fix ? "Post the corrected quiz" : "Post quiz";
  }
  const qzFile = document.createElement("input"); qzFile.type = "file"; qzFile.accept = "image/*"; qzFile.hidden = true; document.body.appendChild(qzFile);
  qzFile.addEventListener("change", async () => {
    const f = qzFile.files[0], k = qzFile.dataset.k; qzFile.value = ""; if (!f || !window.LumenQuiz) return;
    try { QZ.img[k] = await LumenQuiz.read(f, k === "q"); qzDrawPics(); qzPreview(); if (!QZ.img[k].ok) $("#qzBad").scrollIntoView({ block: "center", behavior: "smooth" }); }
    catch (e) { H.toast("That picture could not be read. Try a JPG or PNG."); }
  });
  /** An empty form, or the student's removed quiz to correct (d: its entry on the moderators' desk). */
  async function qzOpenForm(d) {
    if (!user) return login();
    const sel = $("#qzSubject"), act = H.activeSubject(), z = d && d.quiz, names = H.getSubjects().map(s => s.name); if (z && !names.includes(z.subject)) names.unshift(z.subject);
    const on = z ? z.subject : act && act.name;
    sel.innerHTML = names.map(n => "<option" + (on === n ? " selected" : "") + ">" + esc(n) + "</option>").join("");
    QZ.fix = d || null; QZ.img = {}; QZ.bz = new Set(z && z.bz || []); QZ.pick = -1; QZ.type = z ? z.type : QZ.type;
    $$("#qzType [data-t]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.t === QZ.type)));
    $(".qz-form-h h2", $("#qzForm")).textContent = z ? "Correct your quiz" : "Today's quiz";
    $("#qzWhy").hidden = !z; if (z) $("#qzWhy").innerHTML = "<b>Why it was removed</b><p>" + esc(d.reason) + "</p>";
    if (z) $("#qzQ").value = z.q; else if (QZ.was) $("#qzQ").value = "";
    QZ.was = !!z; $("#qzOpts").innerHTML = ""; qzDrawPics();
    if (z && z.type === "mc") $$("#qzOpts .qz-in").forEach((x, i) => { x.value = z.opts[i] || ""; });
    qzPreview(); $("#qzForm").hidden = false; $("#qzMine").hidden = true; $("#qzQ").focus();
    if (!z) return;
    QZ.pick = await qzRightOf(Object.assign({}, z, { id: d.id })); if (QZ.fix !== d) return; qzDrawOpts();
    if ((z.img || []).length && window.LumenQuiz && qzPicsOk()) {
      const p = await LumenQuiz.load(d.id, z.rev).catch(() => null); if (QZ.fix !== d) return;
      if (!p) return H.toast("Your pictures could not load. Check your connection, then open the quiz again.");
      for (const k of z.img) if (p[k]) QZ.img[k] = await LumenQuiz.reuse(p[k], k === "q"); if (QZ.fix === d) { qzDrawPics(); qzPreview(); }
    }
  }
  function qzCloseForm() { $("#qzForm").hidden = true; $("#qzMine").hidden = false; QZ.img = {}; QZ.fix = null; }
  $("#qzType").addEventListener("click", e => {
    const b = e.target.closest("[data-t]"); if (!b) return;
    QZ.type = b.dataset.t; $$("#qzType [data-t]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); qzDrawPics();
  });
  $("#qzForm").addEventListener("click", e => {
    const b = e.target.closest("[data-addpic],[data-edpic],[data-unpic],[data-sendpic],[data-bz]"); if (!b) return;
    if (b.dataset.edpic) { qzEditPic(b.dataset.edpic); return; }
    if (b.dataset.addpic) { qzFile.dataset.k = b.dataset.addpic; qzFile.click(); }
    else if (b.dataset.unpic) { delete QZ.img[b.dataset.unpic]; qzDrawPics(); qzPreview(); }
    else if (b.dataset.sendpic) { Object.keys(QZ.img).forEach(k => { if (!QZ.img[k].ok) QZ.img[k].send = true; }); qzDrawPics(); }
    else { const k = b.dataset.bz; if (b.dataset.on === "1") QZ.bz.add(k); else QZ.bz.delete(k); qzPreview(); }
  });
  $("#qzOpts").addEventListener("click", e => { const m = e.target.closest(".qz-mark"); if (!m) return; QZ.pick = +m.dataset.i; qzDrawOpts(); });
  $("#qzCancel").addEventListener("click", qzCloseForm);
  // live preview of the formatting, shown only when it changes something
  function qzPreview() {
    const q = $("#qzQ").value, opts = QZ.type === "tf" ? [] : $$("#qzOpts .qz-in").map(i => i.value);
    // C6H6 and its relatives: the writer says for each text whether it is the ring or the formula
    const rings = [["q", q]].concat(opts.map((o, i) => [String(i), o])).filter(x => hasBz(x[1])), sw = rings.map(x => x[0] + (QZ.bz.has(x[0]) ? 1 : 0)).join();
    if ($("#qzBz").dataset.k !== sw) {
      $("#qzBz").dataset.k = sw; $("#qzBz").hidden = !rings.length;
      $("#qzBz").innerHTML = rings.map(([k]) => { const on = QZ.bz.has(k), w = qzWho(k); return '<div class="qz-bz-r"><span>Benzene in ' + w + '</span><div class="opts" role="group" aria-label="Benzene in ' + w + '"><button type="button" data-bz="' + k + '" data-on="0" aria-pressed="' + !on + '"><span>C<sub>6</sub>H<sub>6</sub></span></button><button type="button" data-bz="' + k + '" data-on="1" aria-pressed="' + on + '" aria-label="Hexagon">' + RINGS["\uE001"] + "</button></div></div>"; }).join("");
    }
    const changed = [q].concat(opts).some(t => t.trim() && sci(t) !== esc(t));
    $("#qzPrev").hidden = !changed;
    if (!changed) return;
    $("#qzPrevQ").innerHTML = sci(q, QZ.bz.has("q"));
    $("#qzPrevO").innerHTML = opts.map((o, i) => o.trim() ? "<span>" + LET[i] + ". " + sci(o, QZ.bz.has(String(i))) + "</span>" : "").join("");
  }
  $("#qzForm").addEventListener("input", qzPreview);
  $("#qzType").addEventListener("click", () => setTimeout(qzPreview, 0));
  $("#qzForm").addEventListener("submit", async e => {
    e.preventDefault();
    if (!user || QZ.busy) return;
    const q = $("#qzQ").value.trim(), tf = QZ.type === "tf";
    const opts = tf ? ["True", "False"] : $$("#qzOpts .qz-in").map(i => i.value.trim());
    if (q.length < 8) return H.toast("Write a question of at least a few words.");
    const pics = ["q", "0", "1", "2", "3", "4"].filter(k => QZ.img[k] && (k === "q" || !tf && +k < opts.length)), said = opts.filter((o, i) => !(pics.includes(String(i)) && !o));
    if (!tf && opts.some((o, i) => !o && !pics.includes(String(i)))) return H.toast(qzPicsOk() ? "Give all " + (opts.length === 5 ? "five" : "four") + " answers some text or a picture." : "Fill in all " + (opts.length === 5 ? "five" : "four") + " answers.");
    if (new Set(said.map(o => o.toLowerCase())).size !== said.length) return H.toast("Each answer must be different.");
    if (QZ.pick < 0) return H.toast("Tap the circle next to the right answer.");
    if (!me) return H.toast("Your account is still loading. Try that again in a moment.");
    if (pics.some(k => !QZ.img[k].ok && !QZ.img[k].send)) { $("#qzBad").scrollIntoView({ block: "center", behavior: "smooth" }); return H.toast("One picture needs a light background."); }
    const review = pics.some(k => !QZ.img[k].ok), fix = QZ.fix;
    QZ.busy = true; const btn = $("#qzPost"); btn.disabled = true; btn.textContent = review ? "Sending..." : "Posting...";
    try {
      const id = fix ? fix.id : qzNewId(), day = fix ? fix.quiz.day : dstr(), bz = [...QZ.bz].filter(k => hasBz(k === "q" ? q : opts[k])).sort(), name = me.name || user.displayName || "Student";
      const quiz = { ...(levelOf(me) === "ol" ? { level: "ol" } : {}), ...(isMod(me) ? { mod: true } : {}), ...(bz.length ? { bz } : {}), ...(pics.length ? { img: pics } : {}), ...(fix ? { rev: (Number(fix.quiz.rev) || 0) + 1 } : {}), uid: user.uid, name, photoURL: me.photoURL || "", ver: isVer(me),
        subject: $("#qzSubject").value.slice(0, 24), type: QZ.type, q: q.slice(0, 240), opts: opts.map(o => o.slice(0, 80)), key: await qzHash(id, QZ.pick), day, ts: Date.now(), n: 0, c: 0 };
      const batch = db.batch(), desk = db.collection("quizDesk").doc(id), art = db.collection("quizImages").doc(id);
      if (pics.length) { const p = { uid: user.uid, ts: Date.now() }; pics.forEach(k => { p[k === "q" ? "q" : "a" + k] = review ? QZ.img[k].big : QZ.img[k].src; }); batch.set(art, p); } else if (fix && (fix.quiz.img || []).length) batch.delete(art);
      if (review) batch.set(desk, { uid: user.uid, name, state: "waiting", quiz, ts: Date.now() });
      else { batch.set(qzCol().doc(id), quiz); if (fix) batch.delete(desk); }
      await batch.commit();
      $("#qzQ").value = ""; QZ.pick = -1; QZ.bz = new Set(); qzCloseForm(); renderQuiz();
      const r = btn.getBoundingClientRect(); if (!review) H.burst(r.left + r.width / 2, r.top, 16, 1);
      H.toast(review ? "Sent to the moderators. Lumen tells you when your quiz is live." : fix ? "Your corrected quiz is live." : "Quiz posted. Come back to see how people do.");
    } catch (err) {
      H.toast(err && err.code === "permission-denied" ? (pics.length || fix || H.quizMods() ? (isAdmin() ? "The database refused it. The new quiz rules may not be published yet." : "Your quiz could not be posted. Please try again later.") : "You've already posted today's quiz.") : errMsg("Could not post the quiz", err), 8000);
    } finally { QZ.busy = false; btn.disabled = false; btn.textContent = "Post quiz"; if (!$("#qzForm").hidden) qzDrawPics(); }
  });
  // what lumen-quiz.js needs: pictures, the moderators' tools and the popups
  H.quizMods = () => isAdmin() || modHere();
  H.quiz = { get user() { return user; }, get me() { return me; }, get db() { return db; }, get own() { return isAdmin(); }, top: q => isOwner({ uid: q.uid }) || isMod(q), esc, av, badge, sci, bzOn, errMsg, ago, levels: QLV, points: qzPts, level: qzLevel, right: qzRightOf, render: renderQuiz, form: qzOpenForm, wait: n => { revN = n; if (user) adminSync(); }, FV: () => firebase.firestore.FieldValue };
  let revN = 0;                                              // quizzes waiting for a moderator
  $("#panel-quiz").addEventListener("click", e => {
    if (e.target.closest(".qz-new")) return qzOpenForm();
    if (e.target.closest(".qz-signin")) return login();
    const z = e.target.closest("[data-zoom]"), md = e.target.closest("[data-mod]"), fx = e.target.closest("[data-fix]"), un = e.target.closest("[data-undo]");
    if (window.LumenQuiz) {
      if (z) { e.preventDefault(); return LumenQuiz.zoom(z); }
      if (md) { const q = (QZ.list || []).find(x => x.id === md.dataset.mod); if (q) LumenQuiz.moderate(q); return; }
      if (fx) { const d = LumenQuiz.mine().find(x => x.id === fx.dataset.fix); if (d) qzOpenForm(d); return; }
      if (un) return LumenQuiz.takeBack(un.dataset.undo);
    }
    const o = e.target.closest(".qz-opt"); if (o && !o.disabled) return qzAnswer(o);
    const c = e.target.closest("#qzChips [data-k]"); if (c) { QZ.filter = c.dataset.k; renderQuiz(); }
  });

  /* ---------- Ranking ---------- */
  function startRank() {
    if (!user) { renderRank(); return; }
    if (rk.unsub) { renderRank(); return; }
    rk.unsub = db.collection("users").limit(200).onSnapshot(s => { rk.list = s.docs.map(d => Object.assign({}, d.data(), { id: d.id })); const o = rk.list.find(u => u.id === OWNER); if (o) { prSet(o.pointsReset); cardSet(o.cardTheme); } renderRank(); },
      e => { rk.unsub = null; const x = $("#rankEmpty"); x.hidden = false; x.textContent = errMsg("Rankings could not load", e); });
  }
  setInterval(() => { if (!$("#panel-ranking").hidden && rk.list) renderRank(); }, 30000);
  $("#rkChips").addEventListener("click", e => { const b = e.target.closest("[data-k]"); if (b) { rk.cat = b.dataset.k; renderRank(); } });
  $("#rkLevel").addEventListener("click", e => { const b = e.target.closest("[data-rl]"); if (b) { rk.level = b.dataset.rl; renderRank(); } });
  $("#rankList").addEventListener("pointermove", e => { const r = e.target.closest(".spot"); if (!r) return; const b = r.getBoundingClientRect(); r.style.setProperty("--mx", e.clientX - b.left + "px"); r.style.setProperty("--my", e.clientY - b.top + "px"); });
  function renderRank() {
    const list = $("#rankList"), empty = $("#rankEmpty"), chips = $("#rkChips");
    // A/L and O/L students never meet: everyone sees only their own group. The owner can look at either one.
    const lv = isOwner(user) && rk.level ? rk.level : levelOf(me);
    $("#rkLevel").innerHTML = isOwner(user) ? ["al", "ol"].map(x => '<button type="button" data-rl="' + x + '" aria-pressed="' + (x === lv) + '">' + LEVELS[x] + "</button>").join("") : "";
    if (!user) { list.innerHTML = ""; chips.innerHTML = ""; $("#rkNote").textContent = ""; empty.hidden = false; empty.classList.add("signin"); empty.textContent = "Sign in with Google to see the rankings."; return; }
    empty.classList.remove("signin");
    if (!rk.list) return;
    const t = dstr(), live = u => u.studying && Date.now() - (u.studyingAt || 0) < 150000;
    const group = rk.list.filter(u => levelOf(u) === lv);
    const subs = [...new Map(group.flatMap(u => u.subjects || []).map(s => { const n = H.canonName(s.name); return [key(n), n]; })).values()].slice(0, 10);
    const cats = [["all", "All subjects"]].concat(subs.map(s => ["s:" + key(s), s]), [["alltime", "All time"]]);
    if (!cats.some(c => c[0] === rk.cat)) rk.cat = "all";
    chips.innerHTML = cats.map(c => '<span class="chip' + (rk.cat === c[0] ? " on" : "") + '" style="--c:var(--accent);--oc:var(--on-accent)"><button type="button" class="chip-main" data-k="' + esc(c[0]) + '">' + esc(c[1]) + "</button></span>").join("");
    $("#rkNote").textContent = LEVELS[lv] + (rk.cat === "alltime" ? (prNow() ? " students, by points since " + prDay(prNow()) + "." : " students, all time, by points.") + (PR.at > Date.now() ? " Points start again on " + prDay(PR.at) + " at " + new Date(PR.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) + "." : "") :" students today. It starts fresh every day.");
    const today = u => daysOf(u)[t] || null;
    const val = u => { if (rk.cat === "alltime") return pointsOf(u); const x = today(u); return !x ? 0 : rk.cat === "all" ? x.total || 0 : byKey(x.by || {}, rk.cat.slice(2)); };
    const bio = u => bioOf(u).slice(0, 120);
    const rows = group.filter(u => u.banned !== true).map(u => Object.assign({}, u, { v: val(u) })).filter(u => u.v > 0 || (rk.cat !== "alltime" && live(u))).sort((a, b) => b.v - a.v).slice(0, 50);
    const max = rows.length ? Math.max(rows[0].v, 1) : 1;
    empty.hidden = rows.length > 0; empty.textContent = "Nobody here yet. Save a session to take the first spot.";
    const nc = i => i < 3 && window.LumenCards ? LumenCards.card(cardT, i) : null;
    const html = rows.map((u, i) => { const c = nc(i); return '<li class="row spot' + (u.id === user.uid ? " me" : "") + (c ? " " + c.cls + '" style="' + c.style : "") + '" data-fx="spot">' + (c ? c.html : "") + '<span class="pos">' + (i + 1) + '</span><span class="avatar">' + av(u) + '</span><span class="name two"><span class="nl"><span>' + esc(u.name) + "</span>" + badge(u) + (live(u) ? '<span class="live">Studying</span>' : "") + "</span>" + (bio(u) ? '<span class="bio" title="' + esc(bio(u)) + '">' + esc(bio(u)) + "</span>" : "") + '</span><span class="meter"><i style="--w:' + Math.round(u.v / max * 100) + '%"></i></span><span class="mins">' + (rk.cat === "alltime" ? u.v.toFixed(1) + " pts" : fmt(u.v)) + "</span></li>"; }).join("");
    if (rk.html !== html || !list.firstChild) { rk.html = html; list.innerHTML = html; }      // nothing new: the cards keep moving without a jump
  }

  /* ---------- Profile (Preferences tab) ---------- */
  function fillProfile() {
    if (!$("#pName")) return;
    $("#pName").value = me ? me.name || "" : ""; $("#pBio").value = me ? bioOf(me) : "";
    photo = me ? me.photoURL || "" : ""; goal = me && me.dailyGoal ? me.dailyGoal : 4; $("#goalOut").textContent = goal;
    $("#pAv").innerHTML = av({ name: me && me.name, photoURL: photo }); paintLevel($("#pLevel"), levelOf(me));
    const own = isOwner(user), md = !own && !!user && isMod(me), line = $("#pOwner"); line.hidden = !own && !md;          // "name + badge / Owner or Moderator", only on their own profile
    if (own || md) line.innerHTML = "<b>" + esc((me && me.name) || "") + (own ? CROWN : MODB) + "</b><small>" + (own ? "Owner" : "Moderator") + "</small>";
  }
  $("#pLevel").addEventListener("click", async e => {           // saved straight away
    const b = e.target.closest("[data-lv]"); if (!b) return;
    if (!user || !me) { login(); return; }
    const l = b.dataset.lv; if (l === levelOf(me)) return;
    paintLevel($("#pLevel"), l);
    try { await ref.update({ level: l }); H.toast("You are now in the " + LEVELS[l] + " group"); }
    catch (err) { paintLevel($("#pLevel"), levelOf(me)); H.toast(errMsg("Could not change your exam", err)); }
  });
  ["#pName", "#pBio"].forEach(s => $(s).addEventListener("input", () => { dirty = true; }));
  $$("[data-g]").forEach(b => b.addEventListener("click", () => { goal = Math.min(20, Math.max(4, goal + +b.dataset.g)); $("#goalOut").textContent = goal; dirty = true; }));
  $("#pFile").addEventListener("change", e => {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas"), s = Math.min(img.width, img.height); c.width = c.height = 160;
      c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 160, 160);
      photo = c.toDataURL("image/jpeg", 0.8); dirty = true; $("#pAv").innerHTML = '<img src="' + photo + '" alt="">';
    };
    img.onerror = () => H.toast("That image could not be read.");
    img.src = URL.createObjectURL(f);
  });
  $("#pSave").addEventListener("click", async () => {
    if (!user) { login(); return; }
    if (!me) return H.toast("Your account is still loading. Try that again in a moment.");   // saving now would remove the picture
    const name = $("#pName").value.trim(); if (!name) return H.toast("Enter a name.");
    const bio = $("#pBio").value.trim();
    try { await ref.update({ name, bio: bio === BIO ? "" : bio, photoURL: photo, dailyGoal: goal }); dirty = false; if (!bio) fillProfile(); H.toast("Changes saved"); }
    catch (e) { H.toast(errMsg("Could not save", e)); }
  });
  $("#pOut").addEventListener("click", async () => {
    if (!auth || !user) return H.toast("You are not signed in.");
    if (H.timer.running) H.timer.reset();
    await Promise.race([upd.now(), new Promise(r => setTimeout(r, 2500))]);      // a change made a moment ago is saved first
    await H.studying(false); await auth.signOut(); H.toast("Logged out"); H.showTab("timer");
  });
  $("#pDel").addEventListener("click", async () => {
    if (!user || !await LumenPick.ask("Delete your account?", { note: "This permanently deletes your account and data. Type DELETE to confirm.", type: "DELETE", yes: "Delete account" }) || !user) return;
    const run = async () => {
      try {   // older versions stored sessions in a sub-collection; clean it up if it exists
        const ss = await ref.collection("sessions").get();
        for (let i = 0; i < ss.docs.length; i += 400) { const b = db.batch(); ss.docs.slice(i, i + 400).forEach(d => b.delete(d.ref)); await b.commit(); }
      } catch (e) { /* nothing to clean up */ }
      try { const rs = await db.collection("reports").where("uid", "==", user.uid).get(); await Promise.all(rs.docs.map(d => d.ref.delete())); } catch (e) { /* no reports */ }
      try { if (window.LumenGarden) await LumenGarden.leaveAll(); } catch (e) { /* no tree */ }     // before the friends and the profile go: what they studied stays in the tree
      try { const fs = await db.collection("friends").where("users", "array-contains", user.uid).get(); await Promise.all(fs.docs.map(d => d.ref.delete())); } catch (e) { /* no friends */ }
      await ref.delete(); await user.delete();
    };
    try {
      if (unsub) { unsub(); unsub = null; }
      try { await run(); }
      catch (e) { if (e.code === "auth/requires-recent-login") { await user.reauthenticateWithPopup(new firebase.auth.GoogleAuthProvider()); await run(); } else throw e; }
      H.toast("Account deleted"); H.showTab("timer");
    } catch (e) { H.toast(errMsg("Could not delete the account", e)); }
  });

  /* ---------- Pulse: a quiet co-working room (presence/{uid}) ---------- */
  const pr = { unsub: null, list: [] };
  let hbTimer = null, lastGhost = !!H.getPrefs().ghost, sparkUnsub = null, sparkDay = "";

  function presenceNow() {   // what to publish right now, or null when idle / hidden
    const t = H.timer;
    if (!user || !t.running || !t.isFocus() || H.getPrefs().ghost) return null;
    const now = Date.now(), sub = H.activeSubject();
    return { status: "focusing", subject: sub.name, color: sub.color, mode: t.mode, startTime: now - t.elapsed() * 1000, endTime: t.mode === "pomodoro" ? t.endAt : now + 30 * 60000 };
  }
  function presenceSync(force) {   // written on Start/Resume and Pause/Finish (plus a 15 min touch for the stopwatch)
    if (!user || !db) return;
    const p = force === false ? null : presenceNow();
    const photo = me && me.photoURL && me.photoURL.length < 20000 ? me.photoURL : "";
    const base = { uid: user.uid, name: (me && me.name) || user.displayName || "Student", photoURL: photo, email: user.email, verified: !!(me && me.verified), level: levelOf(me), ...(isMod(me) ? { mod: true } : {}) };
    db.collection("presence").doc(user.uid).set(p ? Object.assign(base, p) : Object.assign(base, { status: "idle", endTime: 0, updatedAt: Date.now() })).catch(() => {});
    clearInterval(hbTimer); hbTimer = p && p.mode === "stopwatch" ? setInterval(() => presenceSync(), 15 * 60000) : null;
  }

  const sparkedKey = () => "focus-sparked-" + dstr();
  const sparkedSet = () => { try { return new Set(JSON.parse(localStorage.getItem(sparkedKey()) || "[]")); } catch (e) { return new Set(); } };
  const markSparked = uid => { try { const s = sparkedSet(); s.add(uid); localStorage.setItem(sparkedKey(), JSON.stringify([...s])); } catch (e) { /* ignore */ } };
  const BOLT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L4 14h6l-1 8 9-12h-6z"/></svg>';

  function startPulse() {
    if (!user) { renderPulse(); return; }
    if (pr.unsub) { renderPulse(); return; }
    pr.unsub = db.collection("presence").where("status", "==", "focusing").limit(60).onSnapshot(s => { pr.list = s.docs.map(d => Object.assign({}, d.data(), { id: d.id })); renderPulse(); },
      e => { pr.unsub = null; const x = $("#pulseEmpty"); x.hidden = false; x.textContent = errMsg("The room could not load", e); });
  }
  function stopPulse() { if (pr.unsub) { pr.unsub(); pr.unsub = null; } }
  function stopSparks() { if (sparkUnsub) { sparkUnsub(); sparkUnsub = null; } }

  function renderPulse() {
    const grid = $("#pulseGrid"), empty = $("#pulseEmpty"), count = $("#pulseCount"), pill = count.parentElement, now = Date.now();
    $("#pulseNote").textContent = H.getPrefs().ghost ? "Ghost mode is on: others cannot see you, but you can see them." : "Ghost mode hides you from this room while you still see everyone else.";
    if (!user) { grid.innerHTML = ""; count.textContent = "Sign in to see who is focusing"; pill.classList.add("off"); empty.hidden = false; empty.textContent = "Sign in with Google to join the room."; return; }
    const act = pr.list.filter(p => p.status === "focusing" && (p.uid === user.uid || levelOf(p) === levelOf(me)) && p.endTime + 60000 > now).sort((a, b) => a.startTime - b.startTime), n = act.length, sent = sparkedSet();
    count.textContent = n === 0 ? "Nobody is focusing right now" : n + (n === 1 ? " person" : " people") + " focusing right now";
    pill.classList.toggle("off", n === 0);
    empty.hidden = n > 0; empty.textContent = "The room is quiet. Start a session and light it up.";
    grid.innerHTML = act.map((p, i) => {
      const mine = p.uid === user.uid;
      return '<article class="card pcard" style="--c:' + esc(p.color || "#b9aee8") + ";animation-delay:" + i * 50 + 'ms" data-start="' + p.startTime + '" data-end="' + p.endTime + '" data-mode="' + esc(p.mode) + '">' +
        '<div class="pc-top"><span class="avatar">' + av(p) + '</span><div class="pc-who"><div class="pc-name"><span>' + esc(p.name) + "</span>" + badge(p) + '</div><span class="pill"><i></i>' + esc(p.subject) + "</span></div>" +
        (mine ? '<span class="pc-you">You</span>' : '<button type="button" class="spark' + (sent.has(p.uid) ? " sent" : "") + '" data-uid="' + esc(p.uid) + '" data-name="' + esc(p.name) + '" aria-label="Send ' + esc(p.name) + ' a focus spark">' + BOLT + "</button>") + "</div>" +
        '<div class="pc-meta"><span class="pc-time"></span><span>' + (p.mode === "pomodoro" ? "Pomodoro" : "Stopwatch") + '</span></div><div class="pc-bar"><i></i></div></article>';
    }).join("");
    pulseTick();
  }
  function pulseTick() {   // the thin progress bars are computed locally: no extra reads or writes
    const now = Date.now();
    $$("#pulseGrid .pcard").forEach(c => {
      const s = +c.dataset.start, e = +c.dataset.end, el = Math.max(0, now - s), pomo = c.dataset.mode === "pomodoro";
      c.querySelector(".pc-bar i").style.width = ((pomo ? Math.min(1, el / Math.max(1, e - s)) : (el % 3600e3) / 3600e3) * 100) + "%";
      c.querySelector(".pc-time").textContent = pomo ? Math.min(Math.floor(el / 60000), Math.round((e - s) / 60000)) + "m of " + Math.round((e - s) / 60000) + "m" : fmt(el / 1000);
    });
  }
  setInterval(() => { if (!$("#panel-pulse").hidden) { pulseTick(); if (pr.list.length) renderPulse(); } }, 5000);

  $("#pulseGrid").addEventListener("click", e => { const b = e.target.closest(".spark"); if (b) sendSpark(b, b.dataset.uid, b.dataset.name); });
  async function sendSpark(btn, toUid, toName) {
    if (!user) return login();
    if (sparkedSet().has(toUid)) return H.toast("You already sent " + toName + " a spark today");
    const today = dstr(), F = firebase.firestore.FieldValue, id = today + "_" + user.uid + "_" + toUid, d = daysOf(me)[today] || {};
    try { await db.collection("sparks").doc(id).set({ day: today, from: user.uid, to: toUid, fromName: (me && me.name) || "Someone", ts: Date.now() }); }
    catch (err) { markSparked(toUid); btn.classList.add("sent"); return H.toast(err.code === "permission-denied" ? "You already sent " + toName + " a spark today" : errMsg("Could not send the spark", err)); }
    markSparked(toUid); btn.classList.add("sent", "zap");
    const boost = (d.sparkSent || 0) < 5;   // the first 5 sparks you send each day earn a tiny boost
    if (boost) ref.set({ totalPoints: F.increment(0.1), days: { [today]: Object.assign({ pts: F.increment(0.1), sparkSent: F.increment(1) }, ptsTimed(0.1)) } }, { merge: true }).catch(() => {});
    H.toast("Spark sent to " + toName + (boost ? " · +0.1 pts" : ""));
  }
  function listenSparks() {   // incoming sparks (today only), shown as a quiet toast
    if (!user || !db) return;
    const today = dstr();
    if (sparkUnsub && sparkDay === today) return;
    stopSparks(); sparkDay = today;
    sparkUnsub = db.collection("sparks").where("to", "==", user.uid).where("day", "==", today).onSnapshot(s => {
      s.docChanges().forEach(ch => {
        if (ch.type !== "added" || !me) return;
        const id = ch.doc.id, from = ch.doc.data().fromName || "Someone", got = (daysOf(me)[today] && daysOf(me)[today].sparkGot) || [];
        if (got.includes(id)) return;   // already shown and rewarded on this account
        H.toast(from + " sent you a focus spark");
        const F = firebase.firestore.FieldValue, day = { sparkGot: F.arrayUnion(id) }, patch = { days: { [today]: day } };
        if (got.length < 5) { day.pts = F.increment(0.1); Object.assign(day, ptsTimed(0.1)); patch.totalPoints = F.increment(0.1); }
        ref.set(patch, { merge: true }).catch(() => {});
      });
    }, () => {});
  }
  setInterval(() => { if (user && sparkDay !== dstr()) listenSparks(); }, 60000);

  /* ---------- Send homework (verified users, to their friends only) and the inbox ---------- */
  const sd = { users: null, items: [], ids: new Set(), pick: null, q: "" };
  H.openSend = async opt => {
    if (!user) { login(); return; }
    if (!isVer(me)) { H.toast("Only verified users can send homework"); return; }
    const all = H.getHomework(), list = opt.id ? all.filter(x => x.id === opt.id) : all.filter(x => key(x.subject) === key(opt.subject));
    if (!list.length) { H.toast(opt.id ? "That homework is gone" : "No " + opt.subject + " homework to send yet"); return; }
    Object.assign(sd, { items: list, ids: new Set(list.map(x => x.id)), pick: null, q: "" });
    $("#sdTitle").textContent = opt.id ? "Send homework" : "Send " + opt.subject + " homework";
    $("#sdSearch").value = ""; $("#sdNote").value = ""; renderSendItems();
    $("#sdUsers").innerHTML = '<p class="empty">Loading friends...</p>'; $("#sendDlg").hidden = false;
    await loadPeople(); renderSendUsers();
  };
  /** Everyone a student can find, once per visit. Friends beyond the first 300 accounts are fetched one by one. */
  let peopleLoading = null;
  function loadPeople() {
    if (peopleLoading) return peopleLoading;
    const uid = user && user.uid; if (!uid) return Promise.resolve();
    return peopleLoading = (async () => {
      try {
        if (!sd.users) { const l = (await db.collection("users").limit(300).get()).docs.map(d => Object.assign({}, d.data(), { id: d.id })).filter(u => u.id !== uid); if (user && user.uid === uid) sd.users = l; }
        const miss = fr.list.map(other).filter(id => sd.users && !sd.users.some(u => u.id === id));
        for (const s of await Promise.all(miss.map(id => db.collection("users").doc(id).get()))) if (s.exists && sd.users) sd.users.push(Object.assign({}, s.data(), { id: s.id }));
        fr.fail = false;
      } catch (e) { fr.fail = true; H.toast(errMsg("Could not load people", e)); }
      peopleLoading = null;
    })();
  }

  /* ---------- Friends: a request, an answer, a list ----------
     One document per pair, friends/{smaller uid}_{larger uid}: { users, from, to, fromName, toName, state: "pending" | "yes", ts }.
     Only the person who was asked can accept; either one can delete it (decline, cancel or remove). Homework goes only to friends. */
  const fr = { list: [], unsub: null, q: "", err: "" };
  const other = f => f.from === (user && user.uid) ? f.to : f.from, pairId = (a, b) => a < b ? a + "_" + b : b + "_" + a;
  const areFriends = id => fr.list.some(f => f.state === "yes" && other(f) === id);
  const frSeen = () => { try { return new Set(JSON.parse(localStorage.getItem("lumen-friends-seen") || "[]")); } catch (e) { return new Set(); } };
  function startFriends() {
    if (window.LumenGarden) LumenGarden.start();
    if (!user || fr.unsub) return; const uid = user.uid;
    fr.unsub = db.collection("friends").where("users", "array-contains", uid).limit(300).onSnapshot(s => {
      if (!user || user.uid !== uid) return;
      fr.list = s.docs.map(d => Object.assign({}, d.data(), { id: d.id })); fr.err = "";
      const seen = frSeen(), news = fr.list.filter(f => (f.state === "yes" ? f.from === uid : f.to === uid) && !seen.has(f.id + f.state));    // told once: a new request, or a request that was accepted
      if (news.length) {
        const f = news[0]; H.toast(news.length > 1 ? "You have news in Friends" : f.state === "yes" ? (f.toName || "Someone") + " is now your friend" : (f.fromName || "Someone") + " wants to be your friend");
        news.forEach(x => seen.add(x.id + x.state)); try { localStorage.setItem("lumen-friends-seen", JSON.stringify([...seen].slice(-300))); } catch (e) { /* ignore */ }
      }
      frBadge(); if (!$("#panel-friends").hidden) { renderFriends(); loadPeople().then(renderFriends); } if (!$("#sendDlg").hidden) renderSendUsers();
    }, e => { fr.unsub = null; fr.err = errMsg("Friends could not load", e); if (!$("#panel-friends").hidden) renderFriends(); });
  }
  function stopFriends() { if (window.LumenGarden) LumenGarden.stop(); if (fr.unsub) { fr.unsub(); fr.unsub = null; } fr.list = []; fr.q = ""; fr.err = ""; peopleLoading = null; const q = $("#frQ"); if (q) q.value = ""; frBadge(); if (!$("#panel-friends").hidden) renderFriends(); }
  const asked = () => fr.list.filter(f => f.state === "pending" && user && f.to === user.uid);
  /* The friends tree (lumen-garden.js) works with the same people. */
  H.gardenData = () => ({ user, me, ref, db, people: id => user && id === user.uid ? Object.assign({ id }, me) : (sd.users || []).find(u => u.id === id), friends: () => fr.list.filter(f => f.state === "yes").map(other), nameOf: id => { const f = fr.list.find(x => other(x) === id); return f ? (f.from === id ? f.fromName : f.toName) : ""; }, loadPeople, renderBadge: frBadge, errMsg, esc, av, badge, fmt, dstr, daysOf, level: levelOf(me), FV: firebase.firestore.FieldValue });
  function frBadge() {
    const n = asked().length + (window.LumenGarden ? LumenGarden.asks() : 0);
    ["#tab-friends", "#moreFriends .mr-t"].forEach(s => { const p = $(s); if (!p) return; let b = $(".rep-n", p); if (!n) { if (b) b.remove(); return; } if (!b) { b = document.createElement("span"); b.className = "rep-n"; const sm = $("small", p); if (sm) p.insertBefore(b, sm); else p.appendChild(b); } b.textContent = n > 99 ? "99+" : n; b.setAttribute("aria-label", n + (n > 1 ? " requests" : " request")); });
  }
  function openFriends() { startFriends(); renderFriends(); if (user) loadPeople().then(renderFriends); }
  function renderFriends() {
    const box = $("#frBody"); if (!box) return; $("#frFind").hidden = !user; if (window.LumenGarden) LumenGarden.render();
    if (!user) { box.innerHTML = '<div class="card fr-card"><p class="empty">Sign in with Google to add friends.</p></div>'; return; }
    const all = new Map((sd.users || []).map(u => [u.id, u])), who = f => all.get(other(f)) || { id: other(f), name: f.from === user.uid ? f.toName : f.fromName };
    const li = (u, sub, acts) => '<li class="fr-row" data-uid="' + esc(u.id) + '"><span class="avatar">' + av(u) + '</span><div class="fr-w"><b><span>' + esc(u.name || "Student") + "</span>" + badge(u) + "</b><small>" + esc(sub) + '</small></div><div class="fr-a">' + acts + "</div></li>";
    const btn = (a, t, ghost) => '<button type="button" class="btn small' + (ghost ? " ghost" : "") + '" data-fr="' + a + '">' + t + "</button>";
    const card = (h, rows, empty) => rows.length || empty ? '<div class="card fr-card"><h2>' + h + "</h2>" + (rows.length ? '<ul class="fr-list">' + rows.join("") + "</ul>" : '<p class="empty">' + empty + "</p>") + "</div>" : "";
    const inc = asked(), out = fr.list.filter(f => f.state === "pending" && f.from === user.uid), yes = fr.list.filter(f => f.state === "yes").map(who).sort((a, b) => (a.name || "").localeCompare(b.name || "")), t = dstr();
    const q = fr.q.trim().toLowerCase(), found = q.length < 2 ? null : (sd.users || []).filter(u => u.banned !== true && (isOwner(user) || isOwner(u) || levelOf(u) === levelOf(me)) && (u.name || "").toLowerCase().includes(q)).slice(0, 20);
    const act = u => { const f = fr.list.find(x => other(x) === u.id); return !f ? btn("add", "Add friend") : f.state === "yes" ? '<span class="fr-t">Friends</span>' : f.to === user.uid ? btn("yes", "Accept") : '<span class="fr-t">Requested</span>'; };
    box.innerHTML = (fr.err ? '<div class="card fr-card"><p class="empty">' + esc(fr.err) + "</p></div>" : "") +
      (found ? card("People", found.map(u => li(u, bioOf(u), act(u))), sd.users ? "No one found with that name." : fr.fail ? "People could not load. Check your connection and open this page again." : "Loading people...") : "") +
      card("Friend requests", inc.map(f => li(who(f), "Wants to be your friend", btn("yes", "Accept") + btn("no", "Decline", 1)))) +
      card("Your friends" + (yes.length ? " · " + yes.length : ""), yes.map(u => li(u, "Studied " + fmt((daysOf(u)[t] && daysOf(u)[t].total) || 0) + " today", btn("del", "Remove", 1))), "No friends yet. Search for a name above and send a request.") +
      card("Waiting for an answer", out.map(f => li(who(f), "Request sent", btn("cancel", "Cancel", 1))));
  }
  $("#frQ").addEventListener("input", e => { fr.q = e.target.value; renderFriends(); });
  $("#frBody").addEventListener("click", async e => {
    const b = e.target.closest("[data-fr]"); if (!b || !user) return;
    const id = b.closest(".fr-row").dataset.uid, a = b.dataset.fr, u = (sd.users || []).find(x => x.id === id) || {}, f = fr.list.find(x => other(x) === id), name = u.name || (f && (f.from === user.uid ? f.toName : f.fromName)) || "Student", doc = db.collection("friends").doc(pairId(user.uid, id));
    if (a === "del" && !await LumenPick.ask("Remove " + name + " from your friends?", { note: "You can't send each other homework any more. You can add them again later.", yes: "Remove" })) return;
    b.disabled = true;
    try {
      if (a === "add") { await doc.set({ users: [user.uid, id], from: user.uid, to: id, fromName: String((me && me.name) || "Student").slice(0, 60), toName: String(name).slice(0, 60), state: "pending", ts: Date.now() }); H.toast("Friend request sent to " + name); }
      if (a === "yes") { await doc.update({ state: "yes", ts: Date.now() }); H.toast(name + " is now your friend"); }
      if (a === "no" || a === "cancel" || a === "del") { await doc.delete(); H.toast(a === "no" ? "Request declined" : a === "cancel" ? "Request cancelled" : name + " was removed"); }
    } catch (err) { H.toast(errMsg("Could not change your friends", err)); if (b.isConnected) b.disabled = false; }
  });
  function renderSendItems() {
    $("#sdItems").innerHTML = sd.items.length === 1
      ? '<div class="sd-item"><span><b>' + esc(sd.items[0].lesson) + "</b> <small>" + esc(sd.items[0].subject) + "</small></span></div>"
      : sd.items.map(x => '<label class="sd-item"><input type="checkbox" value="' + esc(x.id) + '"' + (sd.ids.has(x.id) ? " checked" : "") + "><span><b>" + esc(x.lesson) + "</b> <small>" + esc(x.subject) + "</small></span></label>").join("");
  }
  function renderSendUsers() {
    const q = sd.q.trim().toLowerCase(), mine = (sd.users || []).filter(u => areFriends(u.id)), rows = mine.filter(u => !q || (u.name || "").toLowerCase().includes(q)).slice(0, 40);
    if (sd.pick && !areFriends(sd.pick.id)) sd.pick = null;
    if (!mine.length) { $("#sdUsers").innerHTML = '<p class="empty">You can send homework to your friends only. You have no friends yet.</p><button type="button" class="btn ghost" id="sdAdd">Add friends</button>'; $("#sdAdd").addEventListener("click", () => { $("#sendDlg").hidden = true; H.showTab("friends"); }); return; }
    $("#sdUsers").innerHTML = rows.length ? rows.map(u => '<label class="sd-user"><input type="radio" name="sdu" value="' + esc(u.id) + '"' + (sd.pick && sd.pick.id === u.id ? " checked" : "") + '><span class="avatar">' + av(u) + "</span><span><b>" + esc(u.name || "Unnamed") + badge(u) + "</b><small>" + esc(bioOf(u)) + "</small></span></label>").join("") : '<p class="empty">No friend found with that name.</p>';
  }
  $("#sdSearch").addEventListener("input", e => { sd.q = e.target.value; renderSendUsers(); });
  $("#sdItems").addEventListener("change", e => { const i = e.target; if (i.type === "checkbox") { if (i.checked) sd.ids.add(i.value); else sd.ids.delete(i.value); } });
  $("#sdUsers").addEventListener("change", e => { const i = e.target; if (i.type === "radio") sd.pick = (sd.users || []).find(u => u.id === i.value) || null; });
  $("#sdCancel").addEventListener("click", () => { $("#sendDlg").hidden = true; });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#sendDlg").hidden) $("#sendDlg").hidden = true; });
  $("#sdSend").addEventListener("click", async () => {
    if (!sd.pick || !areFriends(sd.pick.id)) { H.toast("Choose a friend to send it to"); return; }
    const chosen = sd.items.filter(x => sd.ids.has(x.id));
    if (!chosen.length) { H.toast("Pick at least one homework"); return; }
    const note = $("#sdNote").value.trim().slice(0, 140), ts = Date.now(); $("#sdSend").disabled = true;
    try {
      const batch = db.batch();
      chosen.forEach(x => batch.set(db.collection("homeworkInbox").doc(), { from: user.uid, fromName: (me && me.name) || "Someone", to: sd.pick.id, ts, note,
        hw: { subject: x.subject, lesson: x.lesson, mode: x.mode, items: x.items.map(i => ({ text: i.text })), text: x.text, due: x.due } }));
      await batch.commit(); $("#sendDlg").hidden = true; H.toast("Sent to " + (sd.pick.name || "them"));
    } catch (e) { H.toast(errMsg("Could not send", e)); }
    $("#sdSend").disabled = false;
  });

  let inboxUnsub = null, inbox = [];
  const seenGet = () => { try { return new Set(JSON.parse(localStorage.getItem("focus-inbox-seen") || "[]")); } catch (e) { return new Set(); } };
  function startInbox() {
    if (!user || inboxUnsub) return;
    inboxUnsub = db.collection("homeworkInbox").where("to", "==", user.uid).limit(40).onSnapshot(s => {
      inbox = s.docs.map(d => Object.assign({}, d.data(), { id: d.id })).sort((x, y) => (x.ts || 0) - (y.ts || 0));
      const seen = seenGet(), fresh = inbox.filter(x => !seen.has(x.id));
      if (fresh.length) {
        H.toast(fresh.length === 1 ? (fresh[0].fromName || "Someone") + " sent you homework" : fresh.length + " homework items were sent to you");
        fresh.forEach(x => seen.add(x.id)); try { localStorage.setItem("focus-inbox-seen", JSON.stringify([...seen].slice(-200))); } catch (e) { /* ignore */ }
      }
      renderInbox();
    }, () => {});
  }
  function stopInbox() { if (inboxUnsub) { inboxUnsub(); inboxUnsub = null; } inbox = []; renderInbox(); }
  function renderInbox() {
    const box = $("#hwInbox"); box.hidden = !inbox.length; if (!inbox.length) return;
    const subs = H.getSubjects();
    box.innerHTML = "<h2>Sent to you</h2>" + inbox.map(x => {
      const hw = x.hw || {}, mine = subs.find(s => key(s.name) === key(H.canonName(hw.subject || ""))) || subs[0];
      return '<div class="inb" data-id="' + esc(x.id) + '"><div class="inb-t"><b>' + esc(hw.lesson || "Homework") + '</b> <span class="pill">' + esc(hw.subject || "") + "</span><small>From " + esc(x.fromName || "someone") + (x.from === OWNER ? " " + CROWN : "") + " · " + (hw.mode === "text" ? "plain text" : (hw.items || []).length + " items") + (hw.due ? " · due " + esc(hw.due) : "") + "</small>" + (x.note ? "<p>" + esc(x.note) + "</p>" : "") +
        '</div><div class="inb-act"><select class="field inb-sel" aria-label="Add to subject">' + subs.map(s => '<option value="' + esc(s.name) + '"' + (mine && s.id === mine.id ? " selected" : "") + ">" + esc(s.name) + "</option>").join("") + '</select><button type="button" class="btn small" data-a="ok">Add</button><button type="button" class="btn ghost small" data-a="no">Dismiss</button></div></div>';
    }).join("");
  }
  $("#hwInbox").addEventListener("click", async e => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    const row = b.closest(".inb"), it = inbox.find(x => x.id === row.dataset.id); if (!it) return;
    if (b.dataset.a === "ok") H.addHomework(it.hw || {}, $(".inb-sel", row).value);
    try { await db.collection("homeworkInbox").doc(it.id).delete(); if (b.dataset.a === "ok") H.toast("Homework added"); }
    catch (err) { H.toast(errMsg("Could not remove it", err)); }
  });

  /* ---------- Admin: give or remove the verified badge ---------- */
  const isAdmin = () => !!user && user.email === ADMIN;
  const modHere = () => !!user && isMod(me) && me.banned !== true;     // a moderator gets a smaller Admin page: users to ban and quizzes to remove
  let admLoading = null, admTries = 0, repSub = null, repN = 0;
  function adminSync() {   // the Admin tab, its row under More and its card in Settings exist only for the owner
    const own = isAdmin(), on = own || modHere();
    $("#adminCard p").textContent = own ? "Only you can see this. Visits, who is studying now, badges, moderators, ranking cards and bans." : "You are a moderator. Remove quizzes and ban students who misuse Lumen.";
    { const s = $("#moreAdmin small"); if (s) s.textContent = own ? "What is happening on Lumen" : "Quizzes and bans"; }
    ["#adminCard", "#tab-admin", "#moreAdmin"].forEach(s => { const c = $(s); if (c && c.hidden === on) c.hidden = !on; });
    if (!on && !$("#panel-admin").hidden) H.showTab("timer");
    // how many reports wait for an answer, shown on the Admin tab and its row under More
    if (window.LumenQuiz) LumenQuiz.sync(on);
    const mark = r => { repN = r; const n = on ? repN + revN : 0; ["#tab-admin", "#moreAdmin .mr-t"].forEach(s => { const p = $(s); if (!p) return; let b = $(".rep-n", p); if (!n) { if (b) b.remove(); return; } if (!b) { b = document.createElement("span"); b.className = "rep-n"; const sm = $("small", p); if (sm) p.insertBefore(b, sm); else p.appendChild(b); } b.textContent = n > 99 ? "99+" : n; b.setAttribute("aria-label", n + " waiting for you"); }); };
    mark(own ? repN : 0);
    if (own && db && !repSub) repSub = db.collection("reports").where("state", "==", "open").limit(100).onSnapshot(s => mark(s.docs.length), () => mark(0));
    if (!own && repSub) { repSub(); repSub = null; mark(0); }
  }
  // The page itself lives in admin.js, which is only downloaded for the owner. The database rules decide what works, not this check.
  function adminOpen() {
    if (!isAdmin() && !modHere()) { H.showTab("timer"); return; }
    const box = $("#panel-admin"), here = () => (isAdmin() || modHere()) && !box.hidden;
    const note = (h, retry) => {   // the page is never left empty: it says what it is waiting for, or offers to try again
      if (!here()) return;
      box.innerHTML = '<div class="card" role="status" style="padding:20px"><b>' + h + "</b>" + (retry ? '<p style="margin:6px 0 14px;color:var(--muted)">Check your connection, then try again.</p><button type="button" class="btn">Try again</button>' : "") + "</div>";
      if (retry) $("button", box).addEventListener("click", adminOpen);
    };
    if (!window.LumenAdmin) note("Loading the Admin page…");
    adminLoad().then(() => {
      if (here()) LumenAdmin.show({ mod: !isAdmin(), H, $, $$, db, user, box, esc, av, badge, fmt, dstr, ago, daysOf, isOwner, isVer, errMsg, bioOf, level: levelOf, key, pts, points: pointsOf, resetAt: prNow, streak: streakInfo, FV: firebase.firestore.FieldValue });
    }).catch(e => { console.error("Admin page:", e); note("The Admin page could not load", true); });
  }
  // One download at a time; a slow or failed one is given up after 20 seconds so the next try starts afresh.
  function adminLoad() {
    if (window.LumenAdmin) return Promise.resolve();
    if (!admLoading) admLoading = new Promise((res, rej) => {
      const v = (() => { try { return new URL(document.querySelector('script[src*="app.js"]').src).searchParams.get("v") || ""; } catch (e) { return ""; } })();
      const sc = document.createElement("script"), fail = m => { clearTimeout(late); sc.remove(); admLoading = null; rej(new Error(m)); }, late = setTimeout(() => fail("admin.js took too long"), 20000);
      sc.src = "admin.js?" + (v ? "v=" + v : "") + (admTries++ ? "&try=" + Date.now() : ""); sc.async = true;
      sc.onload = () => { if (window.LumenAdmin) { clearTimeout(late); res(); } else fail("admin.js did not start"); };
      sc.onerror = () => fail("admin.js could not be downloaded"); document.head.appendChild(sc);
    });
    return admLoading;
  }
  function adminClose() { if (window.LumenAdmin) LumenAdmin.hide(); }
  $("#admOpen").addEventListener("click", () => H.showTab("admin"));
  $("#rkJoinBtn").addEventListener("click", () => login());

  H.onTab = name => {
    if (name === "pulse") startPulse(); else stopPulse();
    if (name === "progress") { H.place($("#rngInd"), $('#rngSeg [aria-pressed="true"]'), false); drawProg(true); }
    else if (name === "ranking") startRank();
    else if (name === "friends") openFriends();
    else if (name === "preferences") { if (!dirty) fillProfile(); adminSync(); }
    if (name === "admin") adminOpen(); else adminClose();
    if (window.LumenGarden) LumenGarden.tab(name);
    if (window.LumenSimTab) LumenSimTab.tab(name);
    if (name === "quiz") { if (user) startQuizFeed(); setTimeout(renderQuiz, 0); } else if (!$("#qzForm").hidden && !$("#qzQ").value.trim()) qzCloseForm();
  };
  render();
})();
