/* ============================================================
   Lumen · Admin page (owner only)
   Loaded by app.js when the owner opens the Admin tab. Everything is live: users, presence and visit
   counts are listened to while the page is open and released when it closes.
   Names start with "own" on purpose: ad blockers hide anything called ad-something, which left this page blank.
   What an account may read or change is decided by the database rules, never by this file.
   ============================================================ */
(function () {
  "use strict";
  let K = null, subs = [], tick = 0, users = null, pres = [], visits = null, visitErr = "", usersErr = "", quizzes = [], open = "", arm = "", q = "", filter = "all", max = 40, ed = null, reps = null, repErr = "", rp = null, mod = false, ans = null, ansOn = false, ansBusy = false, repMax = 5;
  let tidyT = 0;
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
.own-ed{border:1px solid var(--line);border-radius:18px;padding:16px;display:grid;gap:14px}
.own-ed h3{margin:0;font-size:.98rem}.own-ed .hint{margin:0;font-size:.82rem;color:var(--muted);line-height:1.45}
.own-er{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.own-er>span:first-child{flex:1 1 130px;min-width:0;font-weight:600;overflow-wrap:anywhere}
.own-hm{display:inline-flex;align-items:center;gap:6px;color:var(--muted);font-size:.86rem}.own-ed .field{width:78px;min-width:0;text-align:right}.own-ed .field[type=date]{width:176px!important;flex:none;text-align:left}
.own-rs{border:0;padding:0}.own-ed.own-rs .own-er .field{width:176px!important;flex:none;text-align:left}.own-rs .btn[disabled]{opacity:.45}
.own-sum{margin:0;padding:12px 14px;border-radius:14px;background:color-mix(in srgb,var(--ink) 6%,transparent);font-size:.88rem;line-height:1.55;overflow-wrap:anywhere}.own-sum.bad{color:var(--danger)}
:root[data-theme="dark"] .own-sum.bad{color:#ff9aac}
.own-fold{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;margin-top:6px;padding:0;border:0;border-top:1px solid var(--line);background:none;color:var(--muted);font:inherit;font-weight:600;font-size:.9rem;text-align:left;cursor:pointer}.own-fold span{flex:1}.own-fold svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:transform .2s}.own-fold[aria-expanded="true"] svg{transform:rotate(180deg)}.own-foldp{margin:6px 0 0;font-size:.84rem;color:var(--muted)}.own-foldr{display:flex;align-items:center;gap:12px}.own-foldr span{flex:1}.own-foldr .btn{white-space:nowrap}
.own-warn{padding:14px 18px!important;margin-bottom:12px;font-size:.9rem;line-height:1.5}
.own-warn b{display:block;margin-bottom:2px}
#ownC .own-cs{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}#ownC .own-cs button{display:grid;gap:4px;padding:8px;border:2px solid var(--line);border-radius:20px;background:none;color:inherit;font:inherit;cursor:pointer;min-width:0}#ownC .own-cs button[aria-pressed="true"]{border-color:var(--accent)}#ownC .own-cs em{font-style:normal;font-weight:600;font-size:.86rem;padding:5px 4px 2px}
#ownC .own-mini.nc.nc.nc{--h:34px;--fx:36px;display:block;height:34px;border-radius:11px;text-align:left}#ownC .own-mini b{position:absolute;left:11px;top:7px;font:400 1.25rem/1 "Lumen Digits",sans-serif;color:var(--cn)}.own-none{display:grid;place-items:center;height:110px;border-radius:11px;background:color-mix(in srgb,var(--ink) 7%,transparent);color:var(--muted);font-size:.86rem}
@media (max-width:1100px){.own-tiles{grid-template-columns:repeat(2,1fr)}.own-two{grid-template-columns:minmax(0,1fr)}}
@media (max-width:760px){.own-ed .field{width:62px!important;padding-inline:10px!important}.own-ed .own-er{gap:8px}.own-er>span:first-child{flex-basis:90px}.own-tile{padding:14px 15px!important}.own-tile>b{font-size:1.8rem}.own-card{padding:16px!important}.own-d{padding-left:0}.own-fl{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-inline:-4px}.own-fl button{flex:none}}`;
    document.head.appendChild(st);
  }

  /* ---------- page ---------- */
  function build() {
    mod = !!K.mod;                                             // a moderator sees only users (to ban) and quizzes (to remove)
    const users = '<div class="card own-card" style="margin-bottom:12px"><div class="own-h"><h2>Users</h2><span id="ownUN"></span></div><div class="own-tools"><input class="field" id="ownQ" type="search" placeholder="Search by name' + (mod ? "" : " or email") + '" aria-label="Search users" autocomplete="off"></div>' +
      '<div class="own-fl" id="ownF" role="group" aria-label="Filter users">' + [["all", "All"], ["today", "Here today"], ["new", "New this week"], ["al", "A/L"], ["ol", "O/L"], ["ver", "Verified"], ["mod", "Moderators"], ["ban", "Banned"]].map(f => '<button type="button" data-f="' + f[0] + '" aria-pressed="' + (f[0] === filter) + '">' + f[1] + "</button>").join("") + "</div>" +
      '<ul class="own-list" id="ownU"></ul><button type="button" class="btn ghost" id="ownMore" hidden style="margin-top:12px">Show more</button></div>';
    const zq = '<div class="card own-card"><div class="own-h"><h2>Quizzes this week</h2><span id="ownQN"></span></div><ul class="own-list own-scroll" id="ownZ"></ul></div>';
    const rev = '<div class="card own-card" id="ownV" style="margin-bottom:12px"></div>';      // filled in by lumen-quiz.js
    K.box.innerHTML = mod ? '<div class="card own-card" style="margin-bottom:12px"><div class="own-h" style="margin:0 0 6px"><h2>You are a moderator</h2>' + K.badge({ mod: true }) + '</div><p style="margin:0;color:var(--muted);line-height:1.5">Set the level of each quiz, clean up pictures, remove quizzes that break the rules, and ban students who misuse Lumen. The owner sees who banned whom.</p></div>' + rev + zq.replace('own-card"', 'own-card" style="margin-bottom:12px"') + users :
      '<div id="ownWarn"></div><div class="own-tiles" id="ownTiles"></div>' +
      '<div class="own-two"><div class="card own-card"><div class="own-h"><h2>Visits</h2><span>Last 14 days</span></div><p class="own-read" id="ownRead"></p><div class="own-bars" id="ownBars"></div><div class="own-x" id="ownX"></div></div>' +
      '<div class="card own-card"><div class="own-h"><h2>Studying now</h2><span class="own-live" id="ownNowN"></span></div><ul class="own-list own-scroll" id="ownNow"></ul></div></div>' +
      '<div class="card own-card" style="margin-bottom:12px"><div class="own-h"><h2>Reports</h2><span id="ownPN"></span></div><ul class="own-list" id="ownP"></ul><div id="ownPA"></div></div>' + rev +
      users +
      '<div class="card own-card" id="ownC" style="margin-bottom:12px"></div><div class="card own-card" id="ownR" style="margin-bottom:12px"></div>' +
      '<div class="own-two" style="margin-bottom:0"><div class="card own-card"><div class="own-h"><h2>Latest activity</h2></div><ul class="own-list own-scroll" id="ownA"></ul></div>' + zq + "</div>";
    const $ = K.$;
    $("#ownQ").value = q;
    $("#ownQ").addEventListener("input", e => { q = e.target.value; max = 40; ed = null; drawUsers(); });
    $("#ownF").addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (!b) return; filter = b.dataset.f; max = 40; ed = null; K.$$("#ownF button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); drawUsers(); });
    $("#ownMore").addEventListener("click", () => { max += 40; ed = null; drawUsers(); });
    $("#ownU").addEventListener("click", onUser); ["input", "change"].forEach(n => $("#ownU").addEventListener(n, onEdit));
    if (!mod) {
    const bar = e => { const b = e.target.closest(".own-bar"); if (b) readDay(+b.dataset.i); };
    ["pointerover", "focusin", "click"].forEach(n => $("#ownBars").addEventListener(n, bar));
    $("#ownBars").addEventListener("pointerleave", () => readDay(13));
    $("#ownP").addEventListener("click", onReport); $("#ownP").addEventListener("input", paintReport); $("#ownPA").addEventListener("click", onAnswered); drawAnswered();
    $("#ownR").addEventListener("click", onReset); ["input", "change"].forEach(n => $("#ownR").addEventListener(n, () => paintReset()));
    $("#ownC").addEventListener("click", onCards);
    }
    $("#ownZ").addEventListener("click", e => { const b = e.target.closest("[data-mz]"), z = b && quizzes.find(x => x.id === b.dataset.mz); if (z && window.LumenQuiz) LumenQuiz.moderate(z); });
    if (window.LumenQuiz) LumenQuiz.review($("#ownV"));
  }

  /* ---------- who is studying: the Pulse room plus the "studying" mark on profiles ---------- */
  function studying() {
    const now = Date.now(), m = new Map(), by = new Map((users || []).map(u => [u.id, u]));
    pres.forEach(p => { const u = by.get(p.uid); if (p.status === "focusing" && p.endTime + 60000 > now && !(u && u.banned)) m.set(p.uid, { u: u || p, name: p.name, sub: p.subject, mode: p.mode, start: p.startTime }); });
    (users || []).forEach(u => { if (!m.has(u.id) && !u.banned && u.studying && now - (u.studyingAt || 0) < 150000) m.set(u.id, { u, name: u.name, sub: "", mode: "", start: 0 }); });
    return [...m.values()].sort((a, b) => (a.start || 9e15) - (b.start || 9e15));
  }
  function drawNow() {
    if (mod) return;
    const L = studying();
    K.$("#ownNowN").textContent = plural(L.length, "person", "people");
    K.$("#ownNow").innerHTML = L.length ? L.map(p => '<li><span class="avatar">' + K.av(p.u) + '</span><div class="own-w"><b><span>' + K.esc(p.name || "Student") + "</span>" + K.badge(p.u) + "</b><small>" + (p.sub ? K.esc(p.sub) + " · " + (p.mode === "pomodoro" ? "Pomodoro" : "Stopwatch") : "Hidden from the Pulse room") + '</small></div><span class="own-t"' + (p.start ? ' data-start="' + Number(p.start) + '">' + clock((Date.now() - p.start) / 1000) : ">") + "</span></li>").join("")
      : '<li class="empty">Nobody is studying right now.</li>';
  }

  function drawTiles() {
    if (mod) return;
    if (!users) { K.$("#ownTiles").innerHTML = '<div class="card own-tile"><span>' + (usersErr ? K.esc(usersErr) : "Loading…") + "</span></div>"; return; }
    const v = (visits && visits[K.dstr()]) || {}, wk = Date.now() - 7 * 864e5, sum = f => users.reduce((a, u) => a + f(u), 0), n = f => users.filter(f).length;
    const src = [["app", "app"], ["web", "web app"], ["home", "website"]].filter(x => v[x[0]]).map(x => num(v[x[0]]) + " " + x[1]).join(" · ");
    const tile = (l, b, s) => '<div class="card own-tile"><span>' + l + "</span><b>" + b + "</b><small>" + s + "</small></div>";
    K.$("#ownTiles").innerHTML =
      tile("Visits today", visits ? num(v.n) : "–", visits ? (v.n ? plural(v.u || 0, "device") + (src ? " · " + src : "") : "None yet today") : "Not counting yet") +
      tile("Studying now", num(studying().length), n(u => Date.now() - lastSeen(u) < 12 * 60000) + " online in the last 12 min") +
      tile("Users here today", num(n(u => isToday(lastSeen(u)))), num(n(u => (today(u).total || 0) >= 60)) + " studied at least a minute") +
      tile("Focus time today", K.H.num(K.fmt(sum(u => today(u).total || 0))), plural(sum(u => (today(u).s || []).length), "session") + " saved") +
      tile("All users", num(users.length), num(n(u => K.level(u) === "al")) + " A/L · " + num(n(u => K.level(u) === "ol")) + " O/L · " + num(n(u => ms(u.createdAt) > wk)) + " new this week") +
      tile("New today", num(n(u => isToday(ms(u.createdAt)))), "Accounts created today") +
      tile("Verified", num(n(u => K.isVer(u))), num(n(u => u.mod === true)) + " moderators") +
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
    const F = { all: () => true, today: u => isToday(lastSeen(u)), new: u => ms(u.createdAt) > wk, al: u => K.level(u) === "al", ol: u => K.level(u) === "ol", ver: u => K.isVer(u), mod: u => u.mod === true, ban: u => !!u.banned }[filter];
    const L = users.filter(u => F(u) && (!s || (u.name || "").toLowerCase().includes(s) || (!mod && (u.email || "").toLowerCase().includes(s)))).sort((a, b) => (filter === "new" ? ms(b.createdAt) - ms(a.createdAt) : lastSeen(b) - lastSeen(a)) || (a.name || "").localeCompare(b.name || ""));
    K.$("#ownUN").textContent = L.length + " of " + users.length;
    K.$("#ownMore").hidden = L.length <= max;
    const old = K.$("#ownWhy"), typed = old ? old.value : "", had = !!old && document.activeElement === old;     // a live update must not eat what is being typed
    K.$("#ownU").innerHTML = L.length ? L.slice(0, max).map(row).join("") : '<li class="empty">No users match.</li>';
    const w = K.$("#ownWhy"); if (w) { w.value = typed; if (had) w.focus(); }
    if (ed) paintEdit();
  }
  const byWho = u => u.bannedBy && !K.isOwner({ id: u.bannedBy }) ? ((users.find(x => x.id === u.bannedBy) || {}).name || "A moderator") : "The owner";
  /** Accounts a moderator can't touch: the owner, other moderators, themselves, and anyone the owner banned. */
  const locked = u => K.isOwner(u) ? "This is the owner of Lumen." : u.id === K.user.uid ? "This is you." : u.mod === true ? "Only the owner can change a moderator." : u.banned && (!u.bannedBy || K.isOwner({ id: u.bannedBy })) ? "The owner banned this account, so only the owner can unban it." : "";
  function row(u) {
    const on = open === u.id, dd = (a, b) => "<div><dt>" + a + "</dt><dd>" + b + "</dd></div>";
    let h = '<li class="own-u' + (on ? " open" : "") + '" data-uid="' + K.esc(u.id) + '"><button type="button" class="own-uh" aria-expanded="' + on + '"><span class="avatar">' + K.av(u) + '</span><span class="own-w"><b><span>' + K.esc(u.name || "Unnamed") + "</span>" + K.badge(u) + (K.level(u) === "ol" ? '<span class="lv-tag">O/L</span>' : "") + (u.banned ? '<span class="own-tag ban">Banned</span>' : "") + "</b><small>" + (mod ? (u.banned ? "Banned " + since(u.bannedAt) : K.level(u) === "ol" ? "O/L student" : "A/L student") : K.esc(u.email || "No email")) + '</small></span><span class="own-t">' + K.fmt(today(u).total || 0) + "<small>" + (lastSeen(u) ? since(lastSeen(u)) : "not seen") + "</small></span>" + CH + "</button>";
    if (!on) return h + "</li>";
    const joined = ms(u.createdAt);
    h += '<div class="own-d">' + '<p class="bio">' + K.esc(K.bioOf(u)) + "</p>" + "<dl>" + dd("Joined", joined ? new Date(joined).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Unknown") + dd("Last seen", since(lastSeen(u)) + (u.lastOn ? ", " + (u.lastOn === "app" ? "app" : "web") : "")) +
      dd("Total focus", K.fmt(u.totalSec || 0)) + dd("Points", Number(K.points(u)).toFixed(1)) + dd("Streak", plural(K.streak(u).cur, "day")) + dd("Sessions", num(u.sessionCount)) + dd("Exam", K.level(u) === "ol" ? "O/L" : "A/L") + dd("Subjects", K.esc((u.subjects || []).map(s => s.name).join(", ") || "None")) + (u.banned ? dd("Ban reason", K.esc(u.banReason || "None given")) + dd("Banned by", K.esc(byWho(u))) : "") + "</dl>";
    if (ed && ed.id === u.id) return h + editForm(u) + "</div></li>";
    h += '<div class="own-act">' + (mod && locked(u) ? "<p>" + locked(u) + "</p>" : K.isOwner(u) ? '<span class="own-tag">Owner</span>' : (mod ? "" : '<button type="button" class="btn ghost" data-a="ver">' + (u.verified ? "Remove badge" : "Verify") + '</button><button type="button" class="btn ghost" data-a="edit">Edit time and streak</button><button type="button" class="btn ghost" data-a="lvl">Move to ' + (K.level(u) === "ol" ? "A/L" : "O/L") + '</button><button type="button" class="btn ghost" data-a="mod">' + (u.mod === true ? "Remove as moderator" : "Make moderator") + "</button>") +
      (u.banned ? '<button type="button" class="btn" data-a="unban">Unban</button>'
        : arm === u.id ? '<p>They can\'t study, post quizzes, or show in Pulse and the rankings until you unban them. Their progress is kept.</p><input class="field" id="ownWhy" maxlength="140" placeholder="Reason (they will see this)" aria-label="Reason for the ban"><button type="button" class="btn dng" data-a="ban">Ban ' + K.esc((u.name || "user").split(" ")[0]) + '</button><button type="button" class="btn ghost" data-a="no">Cancel</button>'
          : '<button type="button" class="btn dng" data-a="arm">Ban</button>')) + "</div></div>";
    return h + "</li>";
  }
  async function onUser(e) {
    const li = e.target.closest(".own-u"); if (!li) return;
    const id = li.dataset.uid, u = users.find(x => x.id === id), b = e.target.closest("[data-a]"); if (!u) return;
    if (e.target.closest(".own-uh")) { open = open === id ? "" : id; arm = ""; ed = null; return drawUsers(); }
    if (!b || K.isOwner(u) || (mod && (locked(u) || !/^(arm|no|ban|unban)$/.test(b.dataset.a)))) return;
    const a = b.dataset.a, name = u.name || "User", ref = K.db.collection("users").doc(id), k = K;
    if (a === "arm") { arm = id; drawUsers(); K.$("#ownWhy").focus(); return; }
    if (a === "no") { arm = ""; return drawUsers(); }
    if (a === "edit") { arm = ""; ed = { id, day: K.dstr(), days: {}, total: null, streak: null }; return drawUsers(); }
    if (a === "edno") { ed = null; return drawUsers(); }
    if (a === "edok") return saveEdit(u, b);
    if (a === "mod" && !u.mod && !await window.LumenPick.ask("Make " + name + " a moderator?", { note: "They can remove quizzes and ban or unban students. They can't change you, other moderators, anyone's study time, or send messages to everyone. You can remove them at any time.", yes: "Make moderator" })) return;
    b.disabled = true;
    try {
      if (a === "mod") { const v = u.mod !== true, p = { mod: v, adminNote: v ? about(tell(u, ["You now have the moderator badge next to your name.", "You can remove quizzes and ban students. Open Admin to start."]), "mod") : tell(u, ["You are no longer a moderator."]) }; await ref.update(p); Object.assign(u, p); k.H.toast(name + (v ? " is now a moderator" : " is no longer a moderator")); }
      if (a === "ver") { const v = !u.verified, p = { verified: v, adminNote: v ? about(tell(u, ["You now have the blue tick next to your name.", "You can send homework to your friends."]), "ver") : tell(u, ["Your verified badge was removed."]) }; await ref.update(p); Object.assign(u, p); k.H.toast(name + (v ? " is now verified" : " is no longer verified")); }
      if (a === "lvl") { const l = K.level(u) === "ol" ? "al" : "ol", T = l === "ol" ? "O/L" : "A/L", p = { level: l, adminNote: tell(u, ["You are now in the " + T + " group. You can change this in Settings."]) }; await ref.update(p); Object.assign(u, p); k.H.toast(name + " is now in " + T); }
      if (a === "ban") {
        const p = { banned: true, banReason: K.$("#ownWhy").value.trim().slice(0, 140), bannedAt: Date.now(), bannedBy: k.user.uid }; if (!mod) p.studying = false;
        await ref.update(p); Object.assign(u, p); arm = "";
        k.db.collection("presence").doc(id).delete().catch(() => {});          // leaves the Pulse room straight away
        k.H.toast(name + " is banned");
      }
      if (a === "unban") { const p = { banned: false, banReason: "", bannedBy: "" }; if (!mod) p.adminNote = tell(u, ["You are no longer banned. Welcome back."]); await ref.update(p); Object.assign(u, p); k.H.toast(name + " can use Lumen again"); }
    } catch (err) { k.H.toast(k.errMsg("Could not change " + name, err)); }
    drawAll();
  }

  /* ---------- change someone's study time or streak ----------
     The owner types the new numbers; points, day totals and the all-time total follow from them. "ed" holds what was typed:
     days = { "2026-12-25": { physics: seconds } }, total = seconds or null, streak = days or null (null: not touched). */
  const two = n => Math.round(n * 100) / 100;
  const dayName = d => "on " + new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const cap = s => s.replace(/(^|\s)\S/g, c => c.toUpperCase());
  const subName = (u, k) => { const s = (u.subjects || []).find(x => K.key(x.name) === k); return s ? s.name : cap(k); };
  const same = (a, b) => Math.floor(a / 60) === Math.floor(b / 60);                     // the form works in whole minutes
  /** What the user is told on their next visit. Changes they have not seen yet stay in the list. */
  function tell(u, lines) {
    const n = u.adminNote, old = n && Array.isArray(n.items) && (n.at || 0) > (u.adminSeen || 0) ? n.items : [];
    return { at: Date.now(), items: old.concat(lines).slice(-12) };
  }
  /** Names the popup, so it gets its own colour, badge and title. */
  const about = (n, kind) => Object.assign(n, { about: kind });
  /** Works out every number that changes, from the profile as it is now. */
  function plan(u, e) {
    const P = {}, lines = [], D = Object.assign({}, K.daysOf(u));
    let total = u.totalSec || 0, points = u.totalPoints || 0, count = u.sessionCount || 0, bad = "";
    Object.keys(e.days).sort().forEach(d => {
      const day = Object.assign({}, D[d]), by = Object.assign({}, day.by), was = day.total || 0; let s = (day.s || []).slice(), diff = 0;
      Object.keys(e.days[d]).forEach(k => {
        const v = e.days[d][k], old = by[k] || 0; if (same(v, old)) return;
        diff += v - old; if (v) by[k] = v; else delete by[k];
        lines.push(subName(u, k) + " " + dayName(d) + ": " + K.fmt(old) + " → " + K.fmt(v));
        let sum = s.reduce((a, x) => a + (x && x.k === k ? x.d || 0 : 0), 0);              // saved sessions never add up to more than the time
        for (let i = s.length - 1; i >= 0 && sum > v; i--) { const x = s[i]; if (!x || x.k !== k) continue; const cut = Math.min(x.d || 0, sum - v); sum -= cut; if (cut >= (x.d || 0)) { s.splice(i, 1); count--; } else s[i] = Object.assign({}, x, { d: x.d - cut }); }
      });
      if (!diff && s.length === (day.s || []).length) return;
      const now = Math.max(0, was + diff), dp = K.pts(0, now) - K.pts(0, was);
      if (now > 86400) bad = "A day can't have more than 24 hours.";
      D[d] = P["days." + d] = Object.assign({}, day, { by, s, total: now, pts: two(Math.max(0, (day.pts || 0) + dp)) });
      total += diff; if (d >= K.dstr(new Date(K.resetAt() || 0))) points += dp;     // time from before the last points reset no longer earns points
    });
    if (e.total !== null && !same(e.total, total)) {                                       // no day is known for this time, so points keep the person's own average
      points = total > 0 ? points * e.total / total : points + e.total / 600; total = e.total;
    }
    total = Math.max(0, total); points = two(Math.max(0, points)); count = Math.max(0, count);
    if (total !== (u.totalSec || 0)) { P.totalSec = total; if (e.total !== null) lines.push("Total study time: " + K.fmt(u.totalSec || 0) + " → " + K.fmt(total)); }
    if (points !== two(u.totalPoints || 0)) { P.totalPoints = points; lines.push("Points: " + (u.totalPoints || 0).toFixed(1) + " → " + points.toFixed(1)); }
    if (count !== (u.sessionCount || 0)) P.sessionCount = count;
    const cur = K.streak(u).cur;
    if (e.streak !== null && e.streak !== cur) {
      P.streakSet = { n: e.streak, d: ((D[K.dstr()] || {}).total || 0) >= 60 ? K.dstr() : K.ago(1) };       // studying today still adds a day, unless today is already counted
      lines.push("Streak: " + plural(cur, "day") + " → " + plural(e.streak, "day"));
    }
    return { P, lines, bad, total };
  }
  const hm = (id, sec, label) => { const m = Math.floor(sec / 60); return '<span class="own-hm" data-hm="' + K.esc(id) + '"><input class="field" type="number" min="0" inputmode="numeric" value="' + Math.floor(m / 60) + '" aria-label="' + K.esc(label) + ' hours">h<input class="field" type="number" min="0" max="59" inputmode="numeric" value="' + m % 60 + '" aria-label="' + K.esc(label) + ' minutes">m</span>'; };
  function editForm(u) {
    const e = ed, by = ((K.daysOf(u)[e.day] || {}).by) || {}, typed = e.days[e.day] || {}, keys = [...new Set((u.subjects || []).map(s => K.key(s.name)).concat(Object.keys(by)))];
    return '<div class="own-ed" id="ownEd"><h3>Study time by day</h3><div class="own-er"><span>Day</span><input class="field" type="date" id="ownDay" value="' + e.day + '" min="' + K.ago(399) + '" max="' + K.dstr() + '" aria-label="Day to change"></div>' +
      (keys.map(k => '<div class="own-er"><span>' + K.esc(subName(u, k)) + "</span>" + hm("k:" + k, k in typed ? typed[k] : by[k] || 0, subName(u, k)) + "</div>").join("") || '<p class="hint">This user has no subjects yet.</p>') +
      '<h3>All time</h3><div class="own-er"><span>Total study time</span>' + hm("total", e.total !== null ? e.total : plan(u, e).total, "Total") + "</div>" +
      '<div class="own-er"><span>Streak</span><span class="own-hm"><input class="field" type="number" min="0" max="3650" inputmode="numeric" id="ownStr" value="' + (e.streak !== null ? e.streak : K.streak(u).cur) + '" aria-label="Streak in days">days</span></div>' +
      '<p class="own-sum" id="ownSum" aria-live="polite"></p><p class="hint">Points update by themselves. ' + K.esc((u.name || "The user").split(" ")[0]) + ' sees these changes the next time they open Lumen.</p>' +
      '<div class="own-act"><button type="button" class="btn" data-a="edok" id="ownOk">Save changes</button><button type="button" class="btn ghost" data-a="edno">Cancel</button></div></div>';
  }
  function paintEdit() {
    const box = K.$("#ownEd"), u = users && users.find(x => x.id === ed.id); if (!box || !u) return;
    const r = plan(u, ed), out = K.$("#ownSum");
    out.classList.toggle("bad", !!r.bad); out.innerHTML = r.bad ? K.esc(r.bad) : r.lines.length ? r.lines.map(K.esc).join("<br>") : "Nothing changed yet.";
    K.$("#ownOk").disabled = !!r.bad || !r.lines.length;
    if (ed.total === null) { const i = K.$$('[data-hm="total"] input', box), m = Math.floor(r.total / 60); i[0].value = Math.floor(m / 60); i[1].value = m % 60; }
  }
  function onEdit(e) {
    if (!ed || !e.target.closest("#ownEd")) return;
    const el = e.target, int = (x, top) => Math.min(top, Math.max(0, Math.floor(+x.value || 0)));
    if (el.id === "ownDay") { if (e.type === "change" && el.value && el.value <= K.dstr() && el.value >= K.ago(399)) { ed.day = el.value; drawUsers(); } return; }
    if (e.type !== "input") return;
    if (el.id === "ownStr") ed.streak = el.value === "" ? null : int(el, 3650);
    const w = el.closest("[data-hm]");
    if (w) {
      const i = K.$$("input", w), k = w.dataset.hm, sec = int(i[0], k === "total" ? 50000 : 24) * 3600 + int(i[1], 59) * 60;
      if (k === "total") ed.total = sec; else (ed.days[ed.day] = ed.days[ed.day] || {})[k.slice(2)] = sec;
    }
    paintEdit();
  }
  async function saveEdit(u, b) {
    const e = ed, k = K, name = u.name || "User", ref = K.db.collection("users").doc(u.id); b.disabled = true;
    let lower = false;
    try {
      // Read and write in one step, so a session the user saves at the same moment is not lost
      await k.db.runTransaction(async tx => {
        const s = await tx.get(ref), now = s.data(); if (!s.exists) throw new Error("this account no longer exists");
        const r = plan(Object.assign({}, now, { id: u.id }), e); if (r.bad) throw new Error(r.bad); if (!r.lines.length) return;
        lower = (r.P.totalSec !== undefined && r.P.totalSec < (now.totalSec || 0)) || (r.P.totalPoints !== undefined && r.P.totalPoints < (now.totalPoints || 0)) || r.P.sessionCount !== undefined;
        tx.update(ref, Object.assign(r.P, { editedAt: Date.now(), adminNote: tell(now, r.lines) }));
      });
      if (ed === e) ed = null; k.H.toast("Saved. " + name + " will be told about it");
    } catch (err) {
      k.H.toast(lower && err && err.code === "permission-denied" ? "Lowering someone's time or points needs the new database rules. Publish firestore.rules in the Firebase console first." : k.errMsg("Could not change " + name, err), 8000);
      b.disabled = false; return;
    }
    if (K) drawAll();
  }

  /* ---------- reports: students ask for lost time or a streak (lumen-send.js) ----------
     Approving uses the same sums as the edit form, so points, totals and streaks follow by themselves. */
  const asked = r => r.kind === "streak" ? "Streak should be " + plural(r.streak || 0, "day") : K.fmt(r.sec || 0) + " of " + (r.subject || r.k) + " " + dayName(r.day);
  const ANS = { approved: "Approved", changed: "Approved with a change", declined: "Declined" };
  /** The numbers in the form, or the ones that were asked for. */
  function wanted(r) {
    const v = { sec: r.sec || 0, day: r.day, streak: r.streak || 0 }, li = rp && rp.id === r.id && rp.mode === "change" && K.$("#ownRF"); if (!li) return v;
    const n = (s, top) => { const e = K.$(s, li); return e ? Math.min(top, Math.max(0, Math.floor(+e.value || 0))) : 0; };
    if (r.kind === "streak") v.streak = n("#rfN", 3650); else { v.sec = n("#rfH", 24) * 3600 + n("#rfM", 59) * 60; v.day = K.$("#rfD", li).value || r.day; } return v;
  }
  function repPlan(r, u, v) {
    const e = { days: {}, total: null, streak: null };
    if (r.kind === "streak") e.streak = v.streak; else { const by = ((K.daysOf(u)[v.day] || {}).by) || {}; e.days[v.day] = { [r.k]: (by[r.k] || 0) + v.sec }; }
    return plan(u, e);
  }
  function drawReports() {
    if (!K || !K.$("#ownP")) return; const box = K.$("#ownP");
    if (repErr) { box.innerHTML = '<li class="empty">' + K.esc(repErr) + "</li>"; return; } if (!reps) { box.innerHTML = '<li class="empty">Loading…</li>'; return; }
    const wait = reps.filter(r => r.state === "open").sort((a, b) => a.ts - b.ts); K.$("#ownPN").textContent = wait.length ? wait.length + (wait.length < OPEN_MAX ? "" : "+") + " waiting" : "";
    const b = (a, t, c) => '<button type="button" class="btn small ' + (c || "ghost") + '" data-p="' + a + '">' + t + "</button>";
    box.innerHTML = wait.slice(0, repMax).map(r => {
      const u = users && users.find(x => x.id === r.uid), name = (u && u.name) || r.name || "Student", m = rp && rp.id === r.id ? rp.mode : "", s = u ? K.streak(u).cur : 0, d = u ? K.daysOf(u)[r.day] || {} : {};
      const now = !users ? "" : !u ? "This account no longer exists." : r.kind === "streak" ? "Lumen shows " + plural(s, "day") + " now, best " + plural(K.streak(u).best, "day") + "." : "Saved that day: " + K.fmt((d.by || {})[r.k] || 0) + " of " + (r.subject || r.k) + ", " + K.fmt(d.total || 0) + " in total.";
      const form = m === "change" ? '<div class="own-ed" id="ownRF" style="margin-top:12px">' + (r.kind === "streak" ? '<div class="own-er"><span>Streak</span><span class="own-hm"><input class="field" type="number" min="0" max="3650" inputmode="numeric" id="rfN" value="' + (r.streak || 0) + '" aria-label="Streak in days">days</span></div>' : '<div class="own-er"><span>Day</span><input class="field" type="date" id="rfD" value="' + K.esc(r.day) + '" min="' + K.ago(399) + '" max="' + K.dstr() + '" aria-label="Day"></div><div class="own-er"><span>Time to add</span><span class="own-hm"><input class="field" type="number" min="0" max="24" inputmode="numeric" id="rfH" value="' + Math.floor((r.sec || 0) / 3600) + '" aria-label="Hours">h<input class="field" type="number" min="0" max="59" inputmode="numeric" id="rfM" value="' + Math.floor((r.sec || 0) % 3600 / 60) + '" aria-label="Minutes">m</span></div>') + "</div>" : m === "decline" ? '<div class="own-act" style="margin-top:12px"><input class="field" id="rfW" maxlength="160" placeholder="Reason (the student sees this)" aria-label="Reason"></div>' : "";
      return '<li class="own-u" data-id="' + K.esc(r.id) + '" style="padding:14px 0"><div class="own-uh" style="cursor:default;padding:0"><span class="avatar">' + K.av(u || { name }) + '</span><div class="own-w"><b><span>' + K.esc(name) + "</span></b><small>" + since(r.ts) + '</small></div></div><p style="margin:10px 0 4px;font-weight:650">' + K.esc(asked(r)) + '</p><p style="margin:0 0 6px;overflow-wrap:anywhere">' + K.esc(r.note) + '</p><p style="margin:0;color:var(--muted);font-size:.86rem">' + K.esc(now) + "</p>" + form + '<p class="own-sum" id="' + (m === "change" ? "rfS" : "") + '" ' + (m === "change" ? "" : "hidden") + ' style="margin-top:12px"></p><div class="own-act" style="margin-top:12px">' + (!u ? b("gone", "Remove") : m === "decline" ? b("no", "Decline report", "dng") + b("back", "Back") : m === "change" ? b("ok", "Approve with these", "") + b("back", "Back") : b("ok", "Approve", "") + b("change", "Change") + b("decline", "Decline")) + "</div></li>";
    }).join("") + (wait.length > repMax ? '<li><button type="button" class="btn ghost" data-more style="flex:1">Show more (' + (wait.length - repMax) + (wait.length < OPEN_MAX ? "" : "+") + " left)</button></li>" : "") || '<li class="empty">No reports are waiting. Students can send one from their Progress page.</li>';
    paintReport();
  }
  function paintReport() {
    const s = K && K.$("#rfS"), r = rp && reps && reps.find(x => x.id === rp.id), u = r && users && users.find(x => x.id === r.uid); if (!s || !u) return;
    const p = repPlan(r, u, wanted(r)); s.classList.toggle("bad", !!p.bad); s.innerHTML = p.bad ? K.esc(p.bad) : p.lines.length ? p.lines.map(K.esc).join("<br>") : "Nothing would change."; const b = K.$('#ownP [data-id="' + r.id + '"] [data-p="ok"]'); if (b) b.disabled = !!p.bad || !p.lines.length;
  }
  async function onReport(e) {
    if (e.target.closest("[data-more]")) { repMax += 10; rp = null; drawReports(); return; }
    const b = e.target.closest("[data-p]"); if (!b) return; const k = K, id = b.closest("[data-id]").dataset.id, r = reps.find(x => x.id === id), a = b.dataset.p, rep = k.db.collection("reports").doc(id); if (!r) return;
    if (a === "change" || a === "decline") { rp = { id, mode: a }; drawReports(); const f = k.$("#ownP .own-u input.field:not([type=date])"); if (f) f.focus(); return; } if (a === "back") { rp = null; return drawReports(); }
    const v = wanted(r), why = a === "no" ? k.$("#rfW").value.trim() : ""; if (a === "no" && !why) return k.H.toast("Write a short reason, so the student understands."); const name = r.name || "The student"; b.disabled = true;
    try {
      if (a === "gone") { await rep.delete(); return; }
      await k.db.runTransaction(async tx => {
        const ref = k.db.collection("users").doc(r.uid), rs = await tx.get(rep), us = await tx.get(ref), now = us.data(); if (!us.exists) throw new Error("this account no longer exists"); if (!rs.exists || rs.data().state !== "open") throw new Error("this report is already answered");
        const say = lines => { const t = tell(now, lines); if (t.items.length === lines.length || (now.adminNote || {}).about === "report") t.about = "report"; return t; };
        if (a === "no") { tx.update(ref, { adminNote: say(["Your report was declined: " + asked(r) + ".", "Reason: " + why]) }); tx.update(rep, { state: "declined", answer: why, doneAt: Date.now() }); return; }
        const p = repPlan(r, Object.assign({}, now, { id: r.uid }), v); if (p.bad) throw new Error(p.bad); if (!p.lines.length) throw new Error("nothing would change; choose Change or Decline"); const same = r.kind === "streak" ? v.streak === r.streak : v.sec === r.sec && v.day === r.day;
        tx.update(ref, Object.assign(p.P, { editedAt: Math.max(Date.now(), (now.editedAt || 0) + 1), adminNote: say([same ? "Your report was approved." : "Your report was approved with a change."].concat(p.lines)) })); tx.update(rep, { state: same ? "approved" : "changed", answer: r.kind === "streak" ? "Streak set to " + plural(v.streak, "day") : k.fmt(v.sec) + " added " + dayName(v.day), doneAt: Date.now() });
      });
      rp = null; k.H.toast((a === "no" ? "Declined. " : "Approved. ") + name + " will be told about it");
    } catch (err) { k.H.toast(k.errMsg("Could not answer this report", err), 8000); if (b.isConnected) b.disabled = false; return; }
    if (K) { drawReports(); if (ansOn) loadAnswered(); }
  }

  /* ---------- answered reports: folded away, loaded only when asked for, deleted after 7 days ---------- */
  const DAY = 864e5, KEEP = 7 * DAY, OPEN_MAX = 100;
  function drawAnswered() {
    const box = K && K.$("#ownPA"); if (!box) return;
    box.innerHTML = '<button type="button" class="own-fold" data-n="fold" aria-expanded="' + ansOn + '"><span>Answered in the last 7 days</span>' + CH + "</button>" + (!ansOn ? "" : !ans ? '<p class="own-foldp">Loading…</p>' : ans === "bad" ? '<p class="own-foldp">Answered reports could not load. Close this and open it again.</p>' : !ans.length ? '<p class="own-foldp">Nothing here. Answered reports delete themselves after 7 days.</p>' :
      '<ul class="own-list own-scroll">' + ans.map(r => '<li><div class="own-w"><b><span>' + K.esc(r.name || "Student") + "</span></b><small>" + K.esc(asked(r)) + '</small></div><span class="own-t">' + (ANS[r.state] || "") + "<small>" + since(r.doneAt) + '</small></span></li>').join("") + '</ul><div class="own-foldp own-foldr"><span>' + (ans.length < 50 ? "" : "The latest 50. ") + 'They delete themselves after 7 days.</span><button type="button" class="btn ghost small" data-n="clear"' + (ansBusy ? " disabled" : "") + ">Clear now</button></div>");
  }
  async function loadAnswered() {
    const k = K; try { const s = await k.db.collection("reports").where("doneAt", ">", Date.now() - KEEP).orderBy("doneAt", "desc").limit(50).get(); ans = s.docs.map(d => Object.assign({}, d.data(), { id: d.id })); } catch (e) { ans = "bad"; }
    if (K === k) drawAnswered();
  }
  async function onAnswered(e) {
    const b = e.target.closest("[data-n]"), k = K; if (!b) return;
    if (b.dataset.n === "fold") { ansOn = !ansOn; ans = null; drawAnswered(); k.$("#ownPA .own-fold").focus({ preventScroll: true }); if (ansOn) loadAnswered(); return; }
    if (!await window.LumenPick.ask("Clear all answered reports?", { note: "They are deleted for good. Study time and streaks you already fixed stay as they are, and waiting reports are not touched.", yes: "Clear them" })) return;
    ansBusy = true; if (K === k) drawAnswered();
    try { await wipe(k, () => k.db.collection("reports").where("doneAt", ">", 0)); k.H.toast("Answered reports cleared"); } catch (err) { k.H.toast(k.errMsg("Could not clear them", err)); }
    ansBusy = false; if (K === k) loadAnswered();
  }

  /* ---------- clean-up: old records go by themselves, so the lists and the database stay small ----------
     It runs a few seconds after the owner opens this page, at most every 6 hours, and works in groups of 200. */
  async function wipe(k, find, also) {   // find() is a query for the records to delete
    for (let i = 0; i < 25; i++) {
      const s = await find().limit(200).get({ source: "server" }); if (!s.docs.length) return;
      const w = k.db.batch(); s.docs.forEach(d => { w.delete(d.ref); if (also) also(w, d); }); await w.commit();
      if (s.docs.length < 200) return;
    }
  }
  async function tidy(k) {
    const KEY = "lumen-own-tidy", now = Date.now(); try { if (now - (+localStorage.getItem(KEY) || 0) < 6 * 36e5) return; } catch (e) { /* no storage */ }
    try {
      await wipe(k, () => k.db.collection("reports").where("doneAt", "<", now - KEEP));                          // answered more than 7 days ago
      // quiz decisions: a quiz shows for 7 days, so after 9 days nobody needs them. Pictures of a quiz that never went live go too
      await wipe(k, () => k.db.collection("quizDesk").where("ts", "<", now - 9 * DAY), (w, d) => { if (d.data().state !== "live") w.delete(k.db.collection("quizImages").doc(d.id)); });
      // "Your account was updated" notes the student has already read. Unread ones stay until they are seen
      let last = null;
      for (let i = 0; i < 25; i++) {
        let f = k.db.collection("users").where("adminNote.at", ">", 0).orderBy("adminNote.at").limit(200); if (last) f = f.startAfter(last);
        const s = await f.get({ source: "server" }), read = s.docs.filter(d => { const u = d.data(); return (u.adminNote || {}).at <= (u.adminSeen || 0); });
        if (read.length) { const w = k.db.batch(); read.forEach(d => w.update(k.db.collection("users").doc(d.id), { adminNote: k.FV.delete() })); await w.commit(); }
        if (s.docs.length < 200) break; last = s.docs[s.docs.length - 1];
      }
      try { localStorage.setItem(KEY, String(now)); } catch (e) { /* no storage */ }
    } catch (e) { console.warn("clean-up:", e && e.message); }                                                    // tries again the next time the page opens
  }

  /* ---------- points reset: pick a moment, confirm three times ----------
     app.js does the work (H.reset); this is only the card. Study time, days and streaks are never part of it. */
  let rsKey = "", rsEdit = false;
  const when = at => new Date(at).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + " at " + new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const night = at => { const d = new Date(at); if (d.getHours() || d.getMinutes()) return ""; const b = new Date(at - 36e5), f = x => x.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }); return "Midnight, when " + f(b) + " ends and " + f(d) + " begins."; };
  const left = at => { const s = Math.floor((at - Date.now()) / 1000); if (s <= 0) return "any second now"; const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return "in " + (d ? plural(d, "day") + " " + h + " h" : h ? h + " h " + m + " min" : m ? m + " min " + s % 60 + " s" : s + " s"); };
  const picked = () => { const d = K.$("#ownRD"), t = K.$("#ownRT"); return d && d.value && t.value ? new Date(d.value + "T" + t.value + ":00").getTime() : 0; };
  const ends = () => { const n = new Date(), last = new Date(n.getFullYear(), n.getMonth() + 1, 0), next = new Date(n.getFullYear(), n.getMonth() + 1, 1); return [last, next].filter(d => d > n); };
  const btn = (a, text, cls, more) => '<button type="button" class="btn ' + (cls || "ghost") + '" data-r="' + a + '"' + (more || "") + ">" + text + "</button>";
  function drawReset() {
    if (mod || !K || !K.$("#ownR")) return;
    const r = K.H.reset.get(), due = !!r.at && Date.now() >= r.at, busy = !!(r.sweep || due), k = JSON.stringify([r.at, r.last, due, r.sweep, r.err, rsEdit]);
    if (k === rsKey) return; rsKey = k;                                            // what is being typed is never redrawn
    const day = d => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    const form = '<div class="own-er"><span>Date</span><input class="field" type="date" id="ownRD" min="' + K.dstr() + '" aria-label="Date of the points reset"></div>' +
      '<div class="own-er"><span>Time</span><input class="field" type="time" id="ownRT" value="00:00" aria-label="Time of the points reset"></div>' +
      '<div class="own-act">' + ends().map(d => btn("set", day(d) + ", 12:00 AM", "ghost", ' data-at="' + d.getTime() + '"')).join("") + "</div>" +
      '<p class="own-sum" id="ownRS" aria-live="polite"></p>' +
      '<div class="own-act">' + btn("plan", "Schedule reset", "dng", ' id="ownRP" disabled') + (rsEdit ? btn("keep", "Keep the old date") : btn("now", "Reset now instead")) + "</div>";
    const body = busy
      ? '<p class="own-sum" role="status"><b>Saving the new points</b><br>' + (r.sweep && r.sweep.of ? r.sweep.n + " of " + r.sweep.of + " people done. " : "") + "Keep Lumen open for a moment.</p>" + (r.err ? '<p class="own-sum bad">' + K.esc(r.err.replace(/\.$/, "")) + ". It tries again by itself.</p>" : "")
      : r.at && !rsEdit
        ? '<p class="own-sum"><b>' + when(r.at) + "</b><br>" + night(r.at) + " Everyone's points go back to 0 <span id=\"ownRC\" data-at=\"" + r.at + '">' + left(r.at) + "</span>.</p>" +
          '<p class="hint">It happens on time by itself. The next time you open Lumen after that, your account saves the new points for everyone, so open it soon after.</p><div class="own-act">' + btn("edit", "Change the date") + btn("cancel", "Cancel this reset") + "</div>"
        : "<p class=\"hint\">Puts everyone's points back to 0, yours too. Only points: study time, streaks, sessions and quiz answers stay as they are. You confirm it three times.</p>" + form;
    K.$("#ownR").innerHTML = '<div class="own-h"><h2>Points reset</h2><span>' + (r.last ? "Last: " + new Date(r.last).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Never used") + '</span></div><div class="own-ed own-rs">' + body + "</div>";
    paintReset();
  }
  function paintReset() {
    const s = K && K.$("#ownRS"); if (!s) return;
    const at = picked(), ok = at > Date.now() + 5000;
    s.classList.toggle("bad", !!at && !ok); K.$("#ownRP").disabled = !ok;
    s.innerHTML = !at ? "Choose a date and time." : !ok ? "That moment has already passed." : "<b>" + when(at) + "</b><br>" + (night(at) ? night(at) + " " : "") + "That is " + left(at) + ".";
  }
  async function askThree(at) {
    const now = !at, sum = users ? users.reduce((a, u) => a + K.points(u), 0) : 0, who = users ? plural(users.length, "person", "people") : "Everyone", ask = window.LumenPick.ask;
    if (!await ask("1 of 3 · Reset everyone's points?", { note: (now ? "This happens right now." : when(at) + ". " + night(at)) + " It is for all A/L and O/L students, and for you.", yes: "Continue" })) return false;
    if (!await ask("2 of 3 · Are you sure?", { note: who + (users ? " would lose " + num(Math.round(sum)) + " points in total" : " would lose their points") + ". Study time, streaks and sessions stay." + (now ? " This can't be stopped once it starts." : " You can cancel it until then."), yes: "Yes, continue" })) return false;
    return ask("3 of 3 · Last check", { note: "Type RESET to " + (now ? "reset everyone's points now." : "set the reset for " + when(at) + "."), type: "RESET", yes: now ? "Reset now" : "Schedule" });
  }
  async function onReset(e) {
    const b = e.target.closest("[data-r]"); if (!b) return;
    const a = b.dataset.r, k = K, fill = at => { const d = new Date(at), p = n => String(n).padStart(2, "0"); k.$("#ownRD").value = k.dstr(d); k.$("#ownRT").value = p(d.getHours()) + ":" + p(d.getMinutes()); paintReset(); };
    if (a === "set") return fill(+b.dataset.at);
    if (a === "edit") { rsEdit = true; drawReset(); return fill(k.H.reset.get().at); }
    if (a === "keep") { rsEdit = false; return drawReset(); }
    try {
      if (a === "cancel") {
        if (!await window.LumenPick.ask("Cancel the points reset?", { note: "Everyone keeps their points.", yes: "Cancel the reset", no: "Keep it" })) return;
        b.disabled = true; await k.H.reset.set(0); k.H.toast("The points reset is cancelled");
      }
      if (a === "plan" || a === "now") {
        const at = a === "now" ? 0 : picked(); if (a === "plan" && !(at > Date.now())) return paintReset();
        if (!await askThree(at)) return;
        if (at && at <= Date.now()) return k.H.toast("That moment has passed. Choose a new one.");
        b.disabled = true; await k.H.reset.set(at || Date.now()); rsEdit = false;
        k.H.toast(at ? "Points will reset on " + when(at) : "Resetting everyone's points");
      }
    } catch (err) { k.H.toast(k.errMsg("Could not change the points reset", err), 8000); if (b.isConnected) b.disabled = false; }
    if (K) drawReset();
  }

  /* ---------- name cards of the top three (rank-cards.js): the owner chooses, everyone sees it ---------- */
  function drawCards() {
    const box = K && K.$("#ownC"); if (!box || !window.LumenCards) return;
    const now = K.H.cards.get(), N = ["1", "2", "3"];
    const mini = t => N.map((n, r) => { const c = LumenCards.card(t, r); return '<span class="' + c.cls + ' own-mini" style="' + c.style + '">' + c.html + "<b>" + n + "</b></span>"; }).join("");
    box.innerHTML = '<div class="own-h"><h2>Ranking cards</h2><span>Places 1, 2 and 3</span></div><p style="margin:0 0 14px;color:var(--muted)">Choose the look of the top three. Everyone sees the change the next time they open Rankings.</p><div class="own-cs" role="group" aria-label="Ranking card theme">' +
      LumenCards.themes.concat([{ id: "none", name: "No cards" }]).map(t => '<button type="button" data-t="' + t.id + '" aria-pressed="' + (t.id === now) + '">' + (t.id === "none" ? '<span class="own-none">Plain rows</span>' : mini(t.id)) + "<em>" + t.name + (t.id === now ? " · in use" : "") + "</em></button>").join("") + "</div>";
  }
  async function onCards(e) {
    const b = e.target.closest("[data-t]"); if (!b || b.getAttribute("aria-pressed") === "true") return; const k = K; K.$$("#ownC button").forEach(x => { x.disabled = true; });
    try { await k.H.cards.set(b.dataset.t); k.H.toast("Ranking cards changed"); } catch (err) { k.H.toast(k.errMsg("Could not change the cards", err)); }
    if (K) drawCards();
  }

  function drawActivity() {
    if (mod) return;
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
    K.$("#ownZ").innerHTML = quizzes.length ? quizzes.map(z => '<li><div class="own-w"><b><span title="' + K.esc(z.q) + '">' + K.esc(z.q) + "</span></b><small>" + K.esc(z.name || "Someone") + " · " + K.esc(z.subject) + " · " + (z.n ? Math.round((z.c || 0) / z.n * 100) + "% right of " + num(z.n) : "no answers yet") + '</small></div>' + '<button type="button" class="btn ghost small" data-mz="' + K.esc(z.id) + '">Moderate</button>' + "</li>").join("") : '<li class="empty">No quizzes in the last 7 days.</li>';
  }
  function drawAll() { if (!K || K.box.hidden) return; drawTiles(); drawNow(); if (!ed) drawUsers(); if (!rp) drawReports(); drawActivity(); drawReset(); }   // a live update must not redraw a form that is being filled in

  /* ---------- live data ---------- */
  function show(k) {
    hide(); K = k; css(); build(); drawTiles(); drawNow(); if (!mod) drawVisits(); drawUsers(); drawReports(); drawQuizzes(); rsKey = ""; rsEdit = false; drawReset(); drawCards(); K.H.onSweep = () => { if (K) drawReset(); };
    const list = s => s.docs.map(d => Object.assign({}, d.data(), { id: d.id })), db = K.db, D = days14(), got = {};
    subs.push(db.collection("users").limit(500).onSnapshot(s => { users = list(s); usersErr = ""; drawAll(); if (mod) drawQuizzes(); }, e => { usersErr = K.errMsg("Users could not load", e); drawTiles(); drawUsers(); }));
    if (!mod) {
    subs.push(db.collection("presence").where("status", "==", "focusing").limit(200).onSnapshot(s => { pres = list(s); drawTiles(); drawNow(); }, () => {}));
    D.forEach(d => subs.push(db.collection("visits").doc(d).onSnapshot(s => {
      got[d] = s.data() || {}; if (Object.keys(got).length < D.length) return;         // wait for all 14 days, then keep up live
      visits = got; visitErr = ""; drawVisits(); drawTiles();
    }, () => { if (!visitErr) { visitErr = "rules"; drawVisits(); } })));
    }
    subs.push(db.collection("quizzes").where("day", ">=", K.ago(6)).orderBy("day", "desc").limit(120).onSnapshot(s => { quizzes = list(s).filter(z => typeof z.q === "string").sort((a, b) => (b.ts || 0) - (a.ts || 0)); drawQuizzes(); drawActivity(); }, () => {}));
    if (!mod) subs.push(db.collection("reports").where("state", "==", "open").limit(OPEN_MAX).onSnapshot(s => { reps = list(s); repErr = ""; if (rp && !reps.some(r => r.id === rp.id && r.state === "open")) rp = null; if (!rp) drawReports(); }, e => { repErr = e && e.code === "permission-denied" ? "Reports need the new database rules. Publish them in the Firebase console first." : K ? K.errMsg("Reports could not load", e) : ""; drawReports(); }));
    if (!mod) tidyT = setTimeout(() => { if (K === k) tidy(k); }, 4000);
    let n = 0;
    tick = setInterval(() => {
      if (document.hidden || !K || K.box.hidden) return;
      K.$$("#ownNow [data-start]").forEach(e => { e.textContent = clock((Date.now() - +e.dataset.start) / 1000); });
      const c = K.$("#ownRC"); if (c) c.textContent = left(+c.dataset.at);
      if (++n % 30 === 0) { drawTiles(); drawNow(); }
    }, 1000);
  }
  function hide() {
    subs.forEach(f => { try { f(); } catch (e) { /* already closed */ } }); subs = []; clearInterval(tick); clearTimeout(tidyT);
    if (K) { K.box.innerHTML = ""; K = null; }
    users = null; pres = []; visits = null; visitErr = usersErr = ""; quizzes = []; arm = ""; ed = null; reps = null; repErr = ""; rp = null; ans = null; ansOn = false; repMax = 5;
  }
  window.LumenAdmin = { show, hide };
})();
