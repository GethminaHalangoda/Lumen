/* ============================================================
   Lumen · Admin page (owner only)
   Loaded by app.js when the owner opens the Admin tab. Everything is live: users, presence and visit
   counts are listened to while the page is open and released when it closes.
   Names start with "own" on purpose: ad blockers hide anything called ad-something, which left this page blank.
   What an account may read or change is decided by the database rules, never by this file.
   ============================================================ */
(function () {
  "use strict";
  let K = null, subs = [], tick = 0, users = null, pres = [], visits = null, visitErr = "", usersErr = "", quizzes = [], open = "", arm = "", q = "", filter = "all", max = 40;
  const CH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const num = n => Number(n || 0).toLocaleString("en-US");
  const ms = v => !v ? 0 : typeof v === "number" ? v : v.toMillis ? v.toMillis() : v.seconds ? v.seconds * 1000 : 0;
  const since = t => { const s = Math.max(0, (Date.now() - t) / 1000); return !t ? "never" : s < 90 ? "just now" : s < 3600 ? Math.round(s / 60) + " min ago" : s < 86400 ? Math.round(s / 3600) + " h ago" : Math.round(s / 86400) + " d ago"; };
  const isToday = t => !!t && K.dstr(new Date(t)) === K.dstr();
  const today = u => K.daysOf(u)[K.dstr()] || {};
  const lastSeen = u => Math.max(u.lastSeen || 0, u.studyingAt || 0, u.lastSessionAt || 0);
  const clock = s => { s = Math.max(0, Math.floor(s)); const p = n => String(n).padStart(2, "0"), h = Math.floor(s / 3600); return (h ? h + ":" : "") + p(Math.floor(s % 3600 / 60)) + ":" + p(s % 60); };
  const plural = (n, one, many) => num(n) + " " + (n === 1 ? one : many || one + "s");

  function css() {
    if (document.getElementById("admCss")) return;
    const st = document.createElement("style"); st.id = "admCss";
    st.textContent = `
#panel-admin{--ok:#2f9e63}
:root[data-theme="dark"] #panel-admin{--ok:#4cc987}
.own-tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:12px}
.own-tile{padding:16px 18px!important;min-width:0}
.own-tile>span{display:block;font-size:.86rem;color:var(--muted)}
.own-tile>b{display:block;margin-top:8px;font:400 2.3rem/1.05 "Lumen Digits","Bricolage Grotesque",sans-serif;white-space:nowrap}
.own-tile>b small{font:600 .9rem "Bricolage Grotesque",sans-serif;color:var(--muted);margin:0 .35em 0 .1em}
.own-tile>small{display:block;margin-top:6px;font-size:.78rem;color:var(--muted);line-height:1.35}
.own-two{display:grid;grid-template-columns:1.25fr 1fr;gap:12px;margin-bottom:12px;align-items:start}
.own-card{padding:20px!important;min-width:0}
.own-h{display:flex;align-items:center;gap:10px;margin-bottom:14px}.own-h h2{margin:0;font-size:1.12rem;flex:1}.own-h span{font-size:.84rem;color:var(--muted)}
.own-live{display:inline-flex;align-items:center;gap:7px}.own-live::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--ok)}
.own-bars{position:relative;display:flex;align-items:flex-end;gap:2px;height:150px;border-bottom:1px solid var(--line-strong)}
.own-bar{flex:1;min-width:0;height:100%;display:flex;align-items:flex-end;justify-content:center;border:0;background:none;padding:0;cursor:pointer;border-radius:4px 4px 0 0}
.own-bar i{display:block;width:min(100%,24px);border-radius:4px 4px 0 0;background:var(--accent);opacity:.62;min-height:2px}
.own-bar:hover i,.own-bar:focus-visible i,.own-bar.on i{opacity:1}
.own-x{display:flex;justify-content:space-between;margin-top:7px;font-size:.76rem;color:var(--muted)}
.own-read{min-height:1.4em;margin:0 0 10px;font-size:.88rem}.own-read b{font-weight:700}
.own-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:minmax(0,1fr)}
.own-list li{display:flex;align-items:center;gap:12px;padding:9px 0;border-bottom:1px solid var(--line);min-width:0}.own-list li:last-child{border-bottom:0}
.own-list li.empty{display:block}
.own-scroll{max-height:330px;overflow:auto}
.own-w{flex:1;min-width:0}.own-w b{display:flex;align-items:center;gap:6px;font-weight:650;min-width:0}.own-w b>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.own-w small{display:block;color:var(--muted);font-size:.8rem;line-height:1.4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.own-t{font-variant-numeric:tabular-nums;font-weight:650;white-space:nowrap;text-align:right}.own-t small{display:block;font-weight:450;font-size:.76rem;color:var(--muted)}
.own-tools{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:8px}.own-tools .field{flex:1 1 220px;min-width:0}
.own-fl{display:flex;gap:4px;flex-wrap:wrap}.own-fl button{border:0;border-radius:99px;padding:0 13px;min-height:40px;font:inherit;font-size:.86rem;font-weight:600;color:var(--muted);background:none;cursor:pointer}
.own-fl button[aria-pressed="true"]{background:var(--ink);color:var(--bg)}
.own-list li.own-u{display:block;padding:0}
.own-uh{display:flex;align-items:center;gap:12px;width:100%;padding:10px 0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.own-uh>svg{width:18px;height:18px;flex:none;fill:none;stroke:var(--muted);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:transform .2s}.own-u.open .own-uh>svg{transform:rotate(180deg)}
.own-tag{flex:none;font-size:.72rem;font-weight:700;padding:3px 9px;border-radius:99px;background:color-mix(in srgb,var(--ink) 9%,transparent);color:var(--ink)}
.own-tag.ban{background:color-mix(in srgb,var(--danger) 18%,transparent);color:var(--danger)}:root[data-theme="dark"] .own-tag.ban{color:#ff9aac}
.own-d{padding:2px 0 16px 50px}
.own-d dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px 18px;margin:0 0 14px}.own-d dt{font-size:.76rem;color:var(--muted)}.own-d dd{margin:2px 0 0;font-weight:600;overflow-wrap:anywhere}
.own-d .bio{margin:0 0 12px;color:var(--muted);font-size:.9rem;overflow-wrap:anywhere}
.own-act{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.own-act .field{flex:1 1 200px;min-width:0}
.own-act p{flex-basis:100%;margin:0;font-size:.84rem;color:var(--muted)}
.own-warn{padding:14px 18px!important;margin-bottom:12px;font-size:.9rem;line-height:1.5}
.own-warn b{display:block;margin-bottom:2px}
@media (max-width:1100px){.own-tiles{grid-template-columns:repeat(2,1fr)}.own-two{grid-template-columns:minmax(0,1fr)}}
@media (max-width:760px){.own-tile{padding:14px 15px!important}.own-tile>b{font-size:1.8rem}.own-card{padding:16px!important}.own-d{padding-left:0}.own-fl{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-inline:-4px}.own-fl button{flex:none}}`;
    document.head.appendChild(st);
  }

  /* ---------- page ---------- */
  function build() {
    K.box.innerHTML =
      '<div id="ownWarn"></div><div class="own-tiles" id="ownTiles"></div>' +
      '<div class="own-two"><div class="card own-card"><div class="own-h"><h2>Visits</h2><span>Last 14 days</span></div><p class="own-read" id="ownRead"></p><div class="own-bars" id="ownBars"></div><div class="own-x" id="ownX"></div></div>' +
      '<div class="card own-card"><div class="own-h"><h2>Studying now</h2><span class="own-live" id="ownNowN"></span></div><ul class="own-list own-scroll" id="ownNow"></ul></div></div>' +
      '<div class="card own-card" style="margin-bottom:12px"><div class="own-h"><h2>Users</h2><span id="ownUN"></span></div><div class="own-tools"><input class="field" id="ownQ" type="search" placeholder="Search by name or email" aria-label="Search users" autocomplete="off"></div>' +
      '<div class="own-fl" id="ownF" role="group" aria-label="Filter users">' + [["all", "All"], ["today", "Here today"], ["new", "New this week"], ["ver", "Verified"], ["ban", "Banned"]].map(f => '<button type="button" data-f="' + f[0] + '" aria-pressed="' + (f[0] === filter) + '">' + f[1] + "</button>").join("") + "</div>" +
      '<ul class="own-list" id="ownU"></ul><button type="button" class="btn ghost" id="ownMore" hidden style="margin-top:12px">Show more</button></div>' +
      '<div class="own-two" style="margin-bottom:0"><div class="card own-card"><div class="own-h"><h2>Latest activity</h2></div><ul class="own-list own-scroll" id="ownA"></ul></div>' +
      '<div class="card own-card"><div class="own-h"><h2>Quizzes this week</h2><span id="ownQN"></span></div><ul class="own-list own-scroll" id="ownZ"></ul></div></div>';
    const $ = K.$;
    $("#ownQ").value = q;
    $("#ownQ").addEventListener("input", e => { q = e.target.value; max = 40; drawUsers(); });
    $("#ownF").addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (!b) return; filter = b.dataset.f; max = 40; K.$$("#ownF button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); drawUsers(); });
    $("#ownMore").addEventListener("click", () => { max += 40; drawUsers(); });
    $("#ownU").addEventListener("click", onUser);
    const bar = e => { const b = e.target.closest(".own-bar"); if (b) readDay(+b.dataset.i); };
    ["pointerover", "focusin", "click"].forEach(n => $("#ownBars").addEventListener(n, bar));
    $("#ownBars").addEventListener("pointerleave", () => readDay(13));
    $("#ownZ").addEventListener("click", async e => {
      const b = e.target.closest("[data-del]"); if (!b) return;
      if (b.dataset.armed !== "1") { b.dataset.armed = "1"; b.textContent = "Confirm"; setTimeout(() => { if (b.isConnected) { b.dataset.armed = ""; b.textContent = "Delete"; } }, 3500); return; }
      b.disabled = true;
      try { await K.db.collection("quizzes").doc(b.dataset.del).delete(); K.H.toast("Quiz deleted"); } catch (err) { K.H.toast(K.errMsg("Could not delete the quiz", err)); b.disabled = false; }
    });
  }

  /* ---------- who is studying: the Pulse room plus the "studying" mark on profiles ---------- */
  function studying() {
    const now = Date.now(), m = new Map(), by = new Map((users || []).map(u => [u.id, u]));
    pres.forEach(p => { const u = by.get(p.uid); if (p.status === "focusing" && p.endTime + 60000 > now && !(u && u.banned)) m.set(p.uid, { u: u || p, name: p.name, sub: p.subject, mode: p.mode, start: p.startTime }); });
    (users || []).forEach(u => { if (!m.has(u.id) && !u.banned && u.studying && now - (u.studyingAt || 0) < 150000) m.set(u.id, { u, name: u.name, sub: "", mode: "", start: 0 }); });
    return [...m.values()].sort((a, b) => (a.start || 9e15) - (b.start || 9e15));
  }
  function drawNow() {
    const L = studying();
    K.$("#ownNowN").textContent = plural(L.length, "person", "people");
    K.$("#ownNow").innerHTML = L.length ? L.map(p => '<li><span class="avatar">' + K.av(p.u) + '</span><div class="own-w"><b><span>' + K.esc(p.name || "Student") + "</span>" + K.badge(p.u) + "</b><small>" + (p.sub ? K.esc(p.sub) + " · " + (p.mode === "pomodoro" ? "Pomodoro" : "Stopwatch") : "Hidden from the Pulse room") + '</small></div><span class="own-t"' + (p.start ? ' data-start="' + Number(p.start) + '">' + clock((Date.now() - p.start) / 1000) : ">") + "</span></li>").join("")
      : '<li class="empty">Nobody is studying right now.</li>';
  }

  function drawTiles() {
    if (!users) { K.$("#ownTiles").innerHTML = '<div class="card own-tile"><span>' + (usersErr ? K.esc(usersErr) : "Loading…") + "</span></div>"; return; }
    const v = (visits && visits[K.dstr()]) || {}, wk = Date.now() - 7 * 864e5, sum = f => users.reduce((a, u) => a + f(u), 0), n = f => users.filter(f).length;
    const src = [["app", "app"], ["web", "web app"], ["home", "website"]].filter(x => v[x[0]]).map(x => num(v[x[0]]) + " " + x[1]).join(" · ");
    const tile = (l, b, s) => '<div class="card own-tile"><span>' + l + "</span><b>" + b + "</b><small>" + s + "</small></div>";
    K.$("#ownTiles").innerHTML =
      tile("Visits today", visits ? num(v.n) : "–", visits ? (v.n ? plural(v.u || 0, "device") + (src ? " · " + src : "") : "None yet today") : "Not counting yet") +
      tile("Studying now", num(studying().length), n(u => Date.now() - lastSeen(u) < 12 * 60000) + " online in the last 12 min") +
      tile("Users here today", num(n(u => isToday(lastSeen(u)))), num(n(u => (today(u).total || 0) >= 60)) + " studied at least a minute") +
      tile("Focus time today", K.H.num(K.fmt(sum(u => today(u).total || 0))), plural(sum(u => (today(u).s || []).length), "session") + " saved") +
      tile("All users", num(users.length), num(n(u => ms(u.createdAt) > wk)) + " joined this week") +
      tile("New today", num(n(u => isToday(ms(u.createdAt)))), "Accounts created today") +
      tile("Verified", num(n(u => K.isVer(u))), "Blue badge or crown") +
      tile("Banned", num(n(u => u.banned)), "Can't study, post or appear");
  }

  const days14 = () => [...Array(14)].map((_, i) => K.ago(13 - i));
  function drawVisits() {
    const D = days14(), n = D.map(d => (visits && visits[d] && visits[d].n) || 0), top = Math.max(1, ...n), nice = d => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    K.$("#ownBars").innerHTML = D.map((d, i) => '<button type="button" class="own-bar" data-i="' + i + '" aria-label="' + nice(d) + ": " + n[i] + ' visits"><i style="height:' + (n[i] / top * 100).toFixed(1) + '%"></i></button>').join("");
    K.$("#ownX").innerHTML = "<span>" + nice(D[0]) + "</span><span>" + nice(D[7]) + "</span><span>Today</span>";
    readDay(13);
    K.$("#ownWarn").innerHTML = visitErr ? '<div class="card own-warn"><b>Visit counts need the new database rules</b>In the Firebase console open Firestore Database, then Rules, paste the new firestore.rules and publish. Until then a ban also only works inside the app.</div>' : "";
  }
  function readDay(i) {
    const d = days14()[i], v = (visits && visits[d]) || {};
    K.$$("#ownBars .own-bar").forEach((b, k) => b.classList.toggle("on", k === i));
    K.$("#ownRead").innerHTML = !visits ? "No numbers yet." : "<b>" + plural(v.n || 0, "visit") + "</b> from " + plural(v.u || 0, "device") + " · " + (i === 13 ? "Today" : new Date(d + "T00:00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" }));
  }

  /* ---------- users: search, verify, ban ---------- */
  function drawUsers() {
    if (!users) { K.$("#ownU").innerHTML = '<li class="empty">' + (usersErr ? K.esc(usersErr) : "Loading users…") + "</li>"; return; }
    const s = q.trim().toLowerCase(), wk = Date.now() - 7 * 864e5;
    const F = { all: () => true, today: u => isToday(lastSeen(u)), new: u => ms(u.createdAt) > wk, ver: u => K.isVer(u), ban: u => !!u.banned }[filter];
    const L = users.filter(u => F(u) && (!s || (u.name || "").toLowerCase().includes(s) || (u.email || "").toLowerCase().includes(s))).sort((a, b) => (filter === "new" ? ms(b.createdAt) - ms(a.createdAt) : lastSeen(b) - lastSeen(a)) || (a.name || "").localeCompare(b.name || ""));
    K.$("#ownUN").textContent = L.length + " of " + users.length;
    K.$("#ownMore").hidden = L.length <= max;
    const old = K.$("#ownWhy"), typed = old ? old.value : "", had = !!old && document.activeElement === old;     // a live update must not eat what is being typed
    K.$("#ownU").innerHTML = L.length ? L.slice(0, max).map(row).join("") : '<li class="empty">No users match.</li>';
    const w = K.$("#ownWhy"); if (w) { w.value = typed; if (had) w.focus(); }
  }
  function row(u) {
    const on = open === u.id, dd = (a, b) => "<div><dt>" + a + "</dt><dd>" + b + "</dd></div>";
    let h = '<li class="own-u' + (on ? " open" : "") + '" data-uid="' + K.esc(u.id) + '"><button type="button" class="own-uh" aria-expanded="' + on + '"><span class="avatar">' + K.av(u) + '</span><span class="own-w"><b><span>' + K.esc(u.name || "Unnamed") + "</span>" + K.badge(u) + (u.banned ? '<span class="own-tag ban">Banned</span>' : "") + "</b><small>" + K.esc(u.email || "No email") + '</small></span><span class="own-t">' + K.fmt(today(u).total || 0) + "<small>" + (lastSeen(u) ? since(lastSeen(u)) : "not seen") + "</small></span>" + CH + "</button>";
    if (!on) return h + "</li>";
    const joined = ms(u.createdAt);
    h += '<div class="own-d">' + (u.bio ? '<p class="bio">' + K.esc(u.bio) + "</p>" : "") + "<dl>" + dd("Joined", joined ? new Date(joined).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Unknown") + dd("Last seen", since(lastSeen(u)) + (u.lastOn ? ", " + (u.lastOn === "app" ? "app" : "web") : "")) +
      dd("Total focus", K.fmt(u.totalSec || 0)) + dd("Points", Number(u.totalPoints || 0).toFixed(1)) + dd("Sessions", num(u.sessionCount)) + dd("Subjects", K.esc((u.subjects || []).map(s => s.name).join(", ") || "None")) + (u.banned ? dd("Ban reason", K.esc(u.banReason || "None given")) : "") + "</dl>";
    h += '<div class="own-act">' + (K.isOwner(u) ? '<span class="own-tag">Owner</span>' : '<button type="button" class="btn ghost" data-a="ver">' + (u.verified ? "Remove badge" : "Verify") + "</button>" +
      (u.banned ? '<button type="button" class="btn" data-a="unban">Unban</button>'
        : arm === u.id ? '<p>They can\'t study, post quizzes, or show in Pulse and the rankings until you unban them. Their progress is kept.</p><input class="field" id="ownWhy" maxlength="140" placeholder="Reason (they will see this)" aria-label="Reason for the ban"><button type="button" class="btn dng" data-a="ban">Ban ' + K.esc((u.name || "user").split(" ")[0]) + '</button><button type="button" class="btn ghost" data-a="no">Cancel</button>'
          : '<button type="button" class="btn dng" data-a="arm">Ban</button>')) + "</div></div>";
    return h + "</li>";
  }
  async function onUser(e) {
    const li = e.target.closest(".own-u"); if (!li) return;
    const id = li.dataset.uid, u = users.find(x => x.id === id), b = e.target.closest("[data-a]"); if (!u) return;
    if (e.target.closest(".own-uh")) { open = open === id ? "" : id; arm = ""; return drawUsers(); }
    if (!b || K.isOwner(u)) return;
    const a = b.dataset.a, name = u.name || "User", ref = K.db.collection("users").doc(id), k = K;
    if (a === "arm") { arm = id; drawUsers(); K.$("#ownWhy").focus(); return; }
    if (a === "no") { arm = ""; return drawUsers(); }
    b.disabled = true;
    try {
      if (a === "ver") { const v = !u.verified; await ref.update({ verified: v }); u.verified = v; k.H.toast(name + (v ? " is now verified" : " is no longer verified")); }
      if (a === "ban") {
        const p = { banned: true, banReason: K.$("#ownWhy").value.trim().slice(0, 140), bannedAt: Date.now(), studying: false };
        await ref.update(p); Object.assign(u, p); arm = "";
        k.db.collection("presence").doc(id).delete().catch(() => {});          // leaves the Pulse room straight away
        k.H.toast(name + " is banned");
      }
      if (a === "unban") { const p = { banned: false, banReason: "" }; await ref.update(p); Object.assign(u, p); k.H.toast(name + " can use Lumen again"); }
    } catch (err) { k.H.toast(k.errMsg("Could not change " + name, err)); }
    drawAll();
  }

  function drawActivity() {
    if (!users) return;
    const A = [], from = Date.now() - 3 * 864e5, names = s => s.replace(/\b\w/g, c => c.toUpperCase());
    users.forEach(u => {
      const j = ms(u.createdAt); if (j > from) A.push([j, u, "Joined Lumen", ""]);
      [0, 1, 2].forEach(n => ((K.daysOf(u)[K.ago(n)] || {}).s || []).forEach(s => { if (s && s.t > from) A.push([s.t, u, "Studied " + K.esc(names(String(s.k || ""))), K.fmt(s.d || 0)]); }));
    });
    quizzes.forEach(z => { if (z.ts > from) A.push([z.ts, users.find(x => x.id === z.uid) || { name: z.name }, "Posted a quiz in " + K.esc(z.subject), ""]); });
    A.sort((a, b) => b[0] - a[0]);
    K.$("#ownA").innerHTML = A.length ? A.slice(0, 40).map(([t, u, x, r]) => '<li><span class="avatar">' + K.av(u) + '</span><div class="own-w"><b><span>' + K.esc(u.name || "Student") + "</span></b><small>" + x + '</small></div><span class="own-t">' + r + "<small>" + since(t) + "</small></span></li>").join("") : '<li class="empty">Nothing in the last three days.</li>';
  }
  function drawQuizzes() {
    K.$("#ownQN").textContent = quizzes.length ? plural(quizzes.length, "quiz", "quizzes") : "";
    K.$("#ownZ").innerHTML = quizzes.length ? quizzes.map(z => '<li><div class="own-w"><b><span title="' + K.esc(z.q) + '">' + K.esc(z.q) + "</span></b><small>" + K.esc(z.name || "Someone") + " · " + K.esc(z.subject) + " · " + (z.n ? Math.round((z.c || 0) / z.n * 100) + "% right of " + num(z.n) : "no answers yet") + '</small></div><button type="button" class="btn ghost small" data-del="' + K.esc(z.id) + '">Delete</button></li>').join("") : '<li class="empty">No quizzes in the last 7 days.</li>';
  }
  function drawAll() { if (!K || K.box.hidden) return; drawTiles(); drawNow(); drawUsers(); drawActivity(); }

  /* ---------- live data ---------- */
  function show(k) {
    hide(); K = k; css(); build(); drawTiles(); drawNow(); drawVisits(); drawUsers(); drawQuizzes();
    const list = s => s.docs.map(d => Object.assign({}, d.data(), { id: d.id })), db = K.db, D = days14(), got = {};
    subs.push(db.collection("users").limit(500).onSnapshot(s => { users = list(s); usersErr = ""; drawAll(); }, e => { usersErr = K.errMsg("Users could not load", e); drawTiles(); drawUsers(); }));
    subs.push(db.collection("presence").where("status", "==", "focusing").limit(200).onSnapshot(s => { pres = list(s); drawTiles(); drawNow(); }, () => {}));
    D.forEach(d => subs.push(db.collection("visits").doc(d).onSnapshot(s => {
      got[d] = s.data() || {}; if (Object.keys(got).length < D.length) return;         // wait for all 14 days, then keep up live
      visits = got; visitErr = ""; drawVisits(); drawTiles();
    }, () => { if (!visitErr) { visitErr = "rules"; drawVisits(); } })));
    subs.push(db.collection("quizzes").where("day", ">=", K.ago(6)).orderBy("day", "desc").limit(120).onSnapshot(s => { quizzes = list(s).filter(z => typeof z.q === "string").sort((a, b) => (b.ts || 0) - (a.ts || 0)); drawQuizzes(); drawActivity(); }, () => {}));
    let n = 0;
    tick = setInterval(() => {
      if (document.hidden || !K || K.box.hidden) return;
      K.$$("#ownNow [data-start]").forEach(e => { e.textContent = clock((Date.now() - +e.dataset.start) / 1000); });
      if (++n % 30 === 0) { drawTiles(); drawNow(); }
    }, 1000);
  }
  function hide() {
    subs.forEach(f => { try { f(); } catch (e) { /* already closed */ } }); subs = []; clearInterval(tick);
    if (K) { K.box.innerHTML = ""; K = null; }
    users = null; pres = []; visits = null; visitErr = usersErr = ""; quizzes = []; arm = "";
  }
  window.LumenAdmin = { show, hide };
})();
