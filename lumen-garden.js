/* Lumen: the friends tree. Up to eight friends share one tree; it grows with the time they really study.
   One document per tree, trees/{who planted}_{day}: { owner, members, asked, since: {uid: day}, base: {uid: totalSec when joining}, past, ts }.
   Its size is never saved: it is worked out from everyone's own study time (users/{uid}.totalSec - base), plus "past" from people who left.
   The 3D garden is its own page (garden/garden.html) and loads only when somebody opens it. */
(function () {
  "use strict";
  var H = window.Lumen, ver = (function () { try { return new URL(document.currentScript.src).searchParams.get("v") || ""; } catch (e) { return ""; } })(), MAX = 8, STAGES = [[1.5, "Sprout"], [5, "Young tree"], [12, "Strong tree"], [22, "Great tree"], [34, "Old tree"], [99, "Ancient tree"]];
  var CAST = [["pip", "Pip"], ["tofu", "Tofu and Bean"], ["mango", "Mango"], ["bolt", "Bolt"], ["nori", "Nori"], ["juno", "Juno"], ["grum", "Grumble"], ["waffles", "Waffles and Crumb"], ["zizi", "Zizi"], ["koko", "Koko"], ["suri", "Suri"], ["tuk", "Tuk"]], IDS = CAST.map(function (c) { return c[0]; });
  var COLORS = ["#ff5a2b", "#3f8fe0", "#3fae6b", "#e2b32f", "#9a63d8", "#e06a9d", "#2fb3ad", "#b9c2cf"];
  var g = { uid: "", mine: null, asked: [], subs: [], users: new Map(), watch: new Map(), ready: false, err: "", inviting: false, picking: false, busy: false }, cb = null, over = null, frame = null, $ = function (s, r) { return (r || document).querySelector(s); }, D = function () { return H.gardenData(); };
  var face = function (id, s) { return '<img class="gt-face" src="garden/cast/' + id + ".webp" + (ver ? "?v=" + ver : "") + '" alt="" width="' + s + '" height="' + s + '" loading="lazy">'; };

  /* ---------- who and how much ---------- */
  function person(id) { var d = D(); if (d.user && id === d.user.uid) return d.people(id); return g.users.get(id) || d.people(id) || { id: id, name: d.nameOf(id) || "Student" }; }
  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  /** Everybody's character: the one they chose, or a random one that nobody else here has. */
  function chars(ids) { var out = {}, took = new Set(); ids.forEach(function (id) { var p = person(id).pal; if (IDS.indexOf(p) >= 0) { out[id] = p; took.add(p); } }); ids.forEach(function (id) { if (out[id]) return; var k = hash(id) % IDS.length; while (took.has(IDS[k]) && took.size < IDS.length) k = (k + 1) % IDS.length; out[id] = IDS[k]; took.add(IDS[k]); }); return out; }
  function hours(t) { return Math.max(0, t.members.reduce(function (a, id) { var s = person(id).totalSec; return a + (typeof s === "number" ? Math.max(0, s - (t.base[id] || 0)) : 0); }, t.past || 0) / 3600); }
  function height(h) { return h <= 0 ? 0 : 52 * (1 - Math.exp(-Math.pow(h / 1100, .72))); }                              // the same curve as garden/tree.js
  function stage(m) { return m <= 0 ? "Seed" : STAGES.find(function (s) { return m < s[0]; })[1]; }
  function metres(m) { return m <= 0 ? "waiting for its first study session" : m < 1 ? Math.max(1, Math.round(m * 100)) + " cm tall" : m.toFixed(m < 10 ? 1 : 0) + " m tall"; }
  function today(id) { var d = D(), x = d.daysOf(person(id))[d.dstr()]; return (x && x.total) || 0; }

  /* ---------- live from the database ---------- */
  function start() {
    var d = D(); if (g.subs.length && g.uid) return changed(); if (!d.user || !d.db) return; var uid = g.uid = d.user.uid, col = d.db.collection("trees"), here = function () { var u = D().user; return u && u.uid === uid && g.uid === uid; };
    var fail = function (e) { if (!here()) return; drop(); g.ready = true; g.err = d.errMsg("The friends tree could not load", e); render(); };
    g.subs.push(col.where("members", "array-contains", uid).limit(5).onSnapshot(function (s) { if (!here()) return; var l = s.docs.map(function (x) { return Object.assign({}, x.data(), { id: x.id }); }).sort(function (a, b) { return a.ts - b.ts; }); g.mine = l[0] || null; g.ready = true; g.err = ""; if (!g.mine) { g.inviting = false; if (over) close(); } look(); changed(); }, fail));
    g.subs.push(col.where("asked", "array-contains", uid).limit(20).onSnapshot(function (s) { if (!here()) return; g.asked = s.docs.map(function (x) { return Object.assign({}, x.data(), { id: x.id }); }); d.renderBadge(); look(); render(); }, fail));
  }
  function drop() { g.subs.forEach(function (f) { f(); }); g.subs = []; }
  function stop() { drop(); g.watch.forEach(function (f) { f(); }); g.watch.clear(); g.users.clear(); Object.assign(g, { uid: "", mine: null, asked: [], ready: false, err: "", inviting: false, picking: false, busy: false }); if (over) close(); render(); }
  var onTab = function () { var p = $("#panel-friends"); return !!p && !p.hidden; };
  /** Follow the members' study time, but only while someone is looking at the tree. */
  function look() {
    var want = new Set(); if (g.uid && (onTab() || over)) { if (g.mine) g.mine.members.forEach(function (id) { if (id !== g.uid) want.add(id); }); if (!over) g.asked.forEach(function (t) { t.members.forEach(function (id) { want.add(id); }); }); }
    g.watch.forEach(function (f, id) { if (!want.has(id)) { f(); g.watch.delete(id); } });
    want.forEach(function (id) { if (!g.watch.has(id)) g.watch.set(id, D().db.collection("users").doc(id).onSnapshot(function (s) { if (s.exists) g.users.set(id, Object.assign({}, s.data(), { id: id })); changed(); }, function () { /* the names we already have stay */ })); });
  }
  function changed() { render(); if (cb) cb(); }

  /* ---------- what people can do ---------- */
  /** Reads the newest copy of the tree and writes one change, so two people tapping together can't overwrite each other. */
  function act(id, make) { var d = D(), r = d.db.collection("trees").doc(id); return d.db.runTransaction(function (tx) { return Promise.all([tx.get(r), tx.get(d.ref)]).then(function (s) { if (!s[0].exists) { var e = new Error("gone"); e.gone = 1; throw e; } var u = make(s[0].data(), (s[1].data() || {}).totalSec || 0); if (!u) return; if (u.del) tx.delete(r); else tx.update(r, u); }); }); }
  function without(o, id) { var c = Object.assign({}, o); delete c[id]; return c; }
  function plus(o, id, v) { var c = Object.assign({}, o); c[id] = v; return c; }
  var luck = function () { return IDS[Math.random() * IDS.length | 0]; };
  function givePal() { var d = D(); if (d.me && IDS.indexOf(d.me.pal) < 0) d.ref.update({ pal: luck() }).catch(function () { /* the garden shows a random one anyway */ }); }
  function plant() { var d = D(), uid = d.user.uid, day = d.dstr(), r = d.db.collection("trees").doc(uid + "_" + day), o = { owner: uid, members: [uid], asked: [], since: {}, base: {}, past: 0, ts: Date.now() }; o.since[uid] = day; return d.db.runTransaction(function (tx) { return Promise.all([tx.get(d.ref), d.db.collection("trees").where("members", "array-contains", uid).limit(1).get()]).then(function (s) { if (s[1].docs && s[1].docs.length) return; o.base[uid] = (s[0].data() || {}).totalSec || 0; tx.set(r, o); }); }).then(givePal); }
  function join(id) { var d = D(), uid = d.user.uid; return act(id, function (t, sec) { if (t.asked.indexOf(uid) < 0) return null; return { members: t.members.concat([uid]), asked: t.asked.filter(function (x) { return x !== uid; }), since: plus(t.since, uid, d.dstr()), base: plus(t.base, uid, sec) }; }).then(givePal); }
  function unask(id, who) { return act(id, function (t) { return t.asked.indexOf(who) < 0 ? null : { asked: t.asked.filter(function (x) { return x !== who; }) }; }); }
  function invite(id, who) { return act(id, function (t) { if (t.members.indexOf(who) >= 0 || t.asked.indexOf(who) >= 0) return null; if (t.members.length + t.asked.length >= MAX) { var e = new Error("full"); e.full = 1; throw e; } return { asked: t.asked.concat([who]) }; }); }
  /** Someone leaves (or is removed). What they studied for this tree stays in it. */
  function leave(id, who) { var d = D(), me = who === d.user.uid; return (me ? Promise.resolve(null) : d.db.collection("users").doc(who).get()).then(function (s) { var sec = s && s.exists ? s.data().totalSec || 0 : 0; return act(id, function (t, mine) { if (t.members.indexOf(who) < 0) return null; var l = t.members.filter(function (x) { return x !== who; }); if (!l.length) return { del: 1 }; return { members: l, since: without(t.since, who), base: without(t.base, who), past: (t.past || 0) + Math.max(0, (me ? mine : sec) - (t.base[who] || 0)), owner: t.owner === who ? l[0] : t.owner }; }); }); }
  function leaveAll() { var d = D(); if (!d.user) return Promise.resolve(); var uid = d.user.uid, col = d.db.collection("trees"), list = function (k) { return col.where(k, "array-contains", uid).get().then(function (s) { return s.docs.map(function (x) { return x.id; }); }); }; return Promise.all([list("members"), list("asked")]).then(function (l) { return Promise.all(l[0].map(function (i) { return leave(i, uid); }).concat(l[1].map(function (i) { return unask(i, uid); }))); }); }

  /* ---------- the card on the Friends tab ---------- */
  var btn = function (a, t, ghost, id, off) { return '<button type="button" class="btn small' + (ghost ? " ghost" : "") + '" data-gt="' + a + '"' + (id ? ' data-id="' + id + '"' : "") + (off || g.busy ? " disabled" : "") + ">" + t + "</button>"; };
  function render() {
    var box = $("#frTree"); if (!box) return; var d = D(), esc = d.esc; character(); if (!d.user || !g.uid) { box.innerHTML = ""; return; } if (!onTab()) return;
    var row = function (id, sub, acts, face1) { var u = person(id); return '<li class="fr-row"><span class="avatar">' + d.av(u) + '</span><div class="fr-w"><b><span>' + esc(id === g.uid ? "You" : u.name || "Student") + "</span>" + d.badge(u) + "</b><small>" + esc(sub) + "</small></div>" + (face1 || "") + (acts ? '<div class="fr-a">' + acts + "</div>" : "") + "</li>"; };
    var h = "", t = g.mine;
    if (g.err) h = '<div class="card fr-card"><h2>Friends tree</h2><p class="empty">' + esc(g.err) + "</p></div>";
    else if (!g.ready) h = '<div class="card fr-card"><h2>Friends tree</h2><p class="empty">Loading your tree...</p></div>';
    else {
      h = g.asked.map(function (a) { var who = person(a.owner), n = a.members.length; return '<div class="card fr-card gt"><h2>' + esc(who.name || "A friend") + ' invited you to a tree</h2><p class="gt-p">' + stage(height(hours(a))) + ", " + metres(height(hours(a))) + ", with " + n + (n > 1 ? " friends" : " friend") + (t ? ". You can only be in one tree, so leave yours first to join this one." : ". It grows from what you study after you join.") + '</p><div class="gt-f">' + btn("join", "Join the tree", 0, a.id, !!t) + btn("no", "Decline", 1, a.id) + "</div></div>"; }).join("");
      if (!t) h += '<div class="card fr-card gt"><h2>Friends tree</h2><p class="gt-p">Plant a Jadescale seed and invite friends. The more you all study, the bigger it grows. If someone misses a day, their leaves turn yellow until they study again.</p><div class="gt-f">' + btn("plant", "Plant a seed") + "</div></div>";
      else {
        var m = height(hours(t)), ch = chars(t.members), own = t.owner === g.uid, room = MAX - t.members.length - t.asked.length;
        h += '<div class="card fr-card gt"><div class="gt-h"><div><h2>' + stage(m) + '</h2><p class="gt-p">' + metres(m).replace(/^./, function (c) { return c.toUpperCase(); }) + '</p></div><button type="button" class="btn" data-gt="open">Open the tree</button></div><ul class="fr-list">' +
          t.members.map(function (id) { var s = today(id); return row(id, s ? d.fmt(s) + " today" : "Not yet today", own && id !== g.uid ? btn("kick", "Remove", 1, id) : "", face(ch[id], 44)); }).join("") + t.asked.map(function (id) { return row(id, "Invited, no answer yet", btn("cancel", "Cancel", 1, id)); }).join("") + "</ul>";
        if (g.inviting) { var l = d.friends().filter(function (id) { return t.members.indexOf(id) < 0 && t.asked.indexOf(id) < 0; }).map(person).filter(function (u) { return u.banned !== true; }).sort(function (a, b) { return (a.name || "").localeCompare(b.name || ""); }); h += '<h3 class="gt-t">Invite a friend</h3>' + (room < 1 ? '<p class="empty">The tree is full. ' + MAX + " friends can share it.</p>" : l.length ? '<ul class="fr-list">' + l.map(function (u) { return row(u.id, "Friend", btn("ask", "Invite", 0, u.id)); }).join("") + "</ul>" : '<p class="empty">' + (d.friends().length ? "All your friends are here already." : "Add friends below first, then invite them here.") + "</p>"); }
        h += '<div class="gt-f">' + btn("invite", g.inviting ? "Done" : "Invite friends", 0) + btn("leave", "Leave the tree", 1) + "</div></div>";
      }
    }
    if (box.__h !== h) { box.innerHTML = h; box.__h = h; }
  }
  function click(e) {
    var b = e.target.closest("[data-gt]"); if (!b || b.disabled) return; var a = b.dataset.gt, id = b.dataset.id, t = g.mine, d = D(), nm = function (x) { return person(x).name || "Student"; };
    if (a === "open") return open(); if (a === "invite") { g.inviting = !g.inviting; if (g.inviting) d.loadPeople().then(render); return render(); }
    var go = function (p, done, what) { g.busy = true; render(); p.then(function () { if (done) H.toast(done); }, function (err) { H.toast(err && err.gone ? "That tree is gone." : err && err.full ? "The tree is full." : a === "plant" && err && err.code === "permission-denied" && (JSON.parse(localStorage.getItem("lumen-tree-left") || '""') === d.dstr()) ? "You left a tree today. Plant a new one tomorrow." : d.errMsg(what, err)); }).then(function () { g.busy = false; render(); }); };
    if (a === "plant") return go(plant(), "Planted. Now invite your friends.", "Could not plant the seed"); if (a === "join") return go(join(id), "You joined the tree", "Could not join the tree"); if (a === "no") return go(unask(id, g.uid), "Invitation declined", "Could not decline"); if (!t) return;
    if (a === "ask") return go(invite(t.id, id), nm(id) + " is invited", "Could not send the invitation"); if (a === "cancel") return go(unask(t.id, id), "Invitation cancelled", "Could not cancel");
    if (a === "kick") return LumenPick.ask("Remove " + nm(id) + " from the tree?", { note: "What they studied stays in the tree.", yes: "Remove" }).then(function (y) { if (y) go(leave(t.id, id), nm(id) + " was removed", "Could not remove them"); });
    if (a === "leave") { var last = t.members.length === 1; return LumenPick.ask(last ? "Leave and lose the tree?" : "Leave the tree?", { note: last ? "You are the only one here, so the tree is deleted. This can't be undone." : "What you studied stays in the tree, but you stop helping it grow.", yes: "Leave" }).then(function (y) { if (y) { try { localStorage.setItem("lumen-tree-left", JSON.stringify(d.dstr())); } catch (x) { /* only a nicer message */ } go(leave(t.id, g.uid), last ? "Your tree is gone" : "You left the tree", "Could not leave the tree"); } }); }
  }

  /* ---------- your character, in Settings ---------- */
  function setPal(id) { var d = D(); if (!d.user || !d.me || IDS.indexOf(id) < 0) return Promise.resolve(); return d.ref.update({ pal: id }).then(function () { changed(); }, function (e) { H.toast(d.errMsg("Could not change your character", e)); }); }
  function character() {
    var card = $("#profileCard"), box = $("#gtChar"); if (!card) return; if (!box) { box = document.createElement("div"); box.id = "gtChar"; box.className = "pref col"; var bio = $("#pBio"), at = bio && bio.closest(".pref"); if (!at) return; at.after(box); box.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; if (b.dataset.c) { g.picking = false; setPal(b.dataset.c); } else g.picking = !g.picking; character(); }); }
    var d = D(); box.hidden = !d.user || !d.me; if (box.hidden) return; var id = IDS.indexOf(d.me.pal) >= 0 ? d.me.pal : chars(g.mine ? g.mine.members : [d.user.uid])[d.user.uid], nm = CAST[IDS.indexOf(id)][1];
    var h = '<div class="gt-c">' + face(id, 56) + "<div><h2>Your character</h2><p>" + nm + ", in the friends tree</p></div>" + '<button type="button" class="btn ghost small" aria-expanded="' + g.picking + '">' + (g.picking ? "Close" : "Change") + "</button></div>" + (g.picking ? '<div class="gt-g">' + CAST.map(function (c) { return '<button type="button" data-c="' + c[0] + '" aria-pressed="' + (c[0] === id) + '">' + face(c[0], 72) + "<span>" + c[1] + "</span></button>"; }).join("") + "</div>" : "");
    if (box.__h !== h) { box.innerHTML = h; box.__h = h; }
  }

  /* ---------- the garden itself, over the whole screen ---------- */
  var SEEN = function () { return "lumen-tree-seen-" + (g.mine ? g.mine.id : ""); };
  var host = {
    list: function () { var t = g.mine; if (!t) return []; var ch = chars(t.members); return t.members.map(function (id, i) { return { id: id, name: id === g.uid ? "You" : (person(id).name || "Student").split(/\s+/)[0].slice(0, 14), me: id === g.uid, color: COLORS[i % 8], ch: IDS.indexOf(ch[id]), sec: today(id), time: D().fmt(today(id)) }; }); },
    hours: function () { return g.mine ? hours(g.mine) : 0; },
    days: function () { var t = g.mine; if (!t) return 0; var d = Object.keys(t.since).map(function (k) { return t.since[k]; }).sort()[0], a = String(d || D().dstr()).split("-"); return Math.max(1, Math.round((new Date().setHours(12, 0, 0, 0) - new Date(+a[0], a[1] - 1, +a[2], 12)) / 864e5) + 1); },
    seen: function () { try { return +localStorage.getItem(SEEN()) || 0; } catch (e) { return 0; } }, setSeen: function (h) { try { localStorage.setItem(SEEN(), String(h)); } catch (e) { /* only the growing animation */ } },
    setChar: function (i) { return setPal(IDS[i]); }, practicals: function () { return D().level !== "ol"; }, on: function (f) { cb = f; }, close: function () { close(); },
    inset: function (k) { return getComputedStyle(document.documentElement).getPropertyValue("--" + k).trim(); }
  };
  function open() {
    if (over || !g.mine) return; over = document.createElement("div"); over.className = "gt-over"; over.setAttribute("role", "dialog"); over.setAttribute("aria-label", "Friends tree"); frame = document.createElement("iframe"); frame.title = "Friends tree"; frame.src = "garden/garden.html" + (ver ? "?v=" + ver : ""); over.appendChild(frame); document.body.appendChild(over); document.documentElement.classList.add("gt-open"); requestAnimationFrame(function () { requestAnimationFrame(function () { if (over) over.classList.add("on"); }); });
    if (H.onFull) H.onFull(true); if (!window.MorrowNative) { try { history.pushState({ garden: 1 }, ""); } catch (e) { /* the button still closes it */ } } look();
  }
  function close(fromHistory) {
    if (!over) return; var o = over; over = frame = cb = null; if (window.PX && PX.isOpen && PX.isOpen()) PX.back(); document.documentElement.classList.remove("gt-open"); o.classList.remove("on"); setTimeout(function () { o.remove(); }, 260); if (H.onFull) H.onFull(false);
    if (fromHistory !== true && !window.MorrowNative && history.state && history.state.garden) { try { history.back(); } catch (e) { /* ignore */ } } look(); render();
  }
  addEventListener("popstate", function () { if (over && !(history.state && (history.state.garden || history.state.px))) close(true); });
  /** The phone's back button: first a list or the smart board inside the garden, then the garden. */
  function back() { if (!over) return false; try { var w = frame.contentWindow.GW; if (w && w.back && w.back()) return true; } catch (e) { /* still loading */ } close(); return true; }

  var css = document.createElement("style"); css.textContent = ".gt-over{position:fixed;inset:0;z-index:78;background:#0c0b10;opacity:0;transition:opacity .25s}.gt-over.on{opacity:1}.gt-over iframe{display:block;width:100%;height:100%;border:0}html.gt-open,html.gt-open body{overflow:hidden}.gt .gt-p{margin:0;color:var(--muted);line-height:1.5}.gt h2{margin-bottom:4px}.gt-h{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:10px}.gt-h .btn{flex:none}.gt-f{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.gt-t{margin:16px 0 4px;font-size:1rem}.gt-face{flex:none;border-radius:50%;object-fit:cover;background:var(--line)}.gt-c{display:flex;align-items:center;gap:14px;width:100%}.gt-c>div{flex:1;min-width:0}.gt-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;width:100%;margin-top:12px}.gt-g button{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 6px;border:2px solid transparent;border-radius:18px;background:var(--line);color:inherit;font:inherit;font-size:.82rem;line-height:1.25;cursor:pointer}.gt-g [aria-pressed=true]{border-color:var(--accent,#ff5a2b)}@media(max-width:420px){.gt .fr-row .gt-face{width:36px;height:36px}}"; document.head.appendChild(css);
  var tree = $("#frTree"); if (tree) tree.addEventListener("click", click);
  window.LumenGarden = { start: start, stop: stop, render: render, tab: function () { look(); render(); }, asks: function () { return g.asked.length; }, leaveAll: leaveAll, open: open, close: close, back: back, isOpen: function () { return !!over; }, host: host, _g: g };
  if (H.signedIn()) { start(); render(); }
})();
