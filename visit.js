/* Lumen: counts visits per day for the owner's Admin page. It only adds 1 to a daily number in the database.
   No name, account, address or device id is sent. A new visit counts after 30 minutes away. */
(function () {
  "use strict";
  var app = !!window.MorrowNative, host = location.hostname;
  if (!app && !/(^|\.)lumenhq\.online$/.test(host)) return;          // local copies and tests do not count
  if (navigator.webdriver || typeof firebaseConfig === "undefined" || !firebaseConfig.projectId || !window.fetch) return;
  var K = "lumen-visit", GAP = 30 * 60000;
  function get() { try { return JSON.parse(localStorage.getItem(K) || "{}") || {}; } catch (e) { return null; } }
  function put(o) { try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) { /* ignore */ } }
  function day() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function ping() {
    var s = get(); if (!s) return;                                   // storage blocked: skip, or every page would count
    var now = Date.now(), d = day(), first = s.day !== d;
    if (!first && now - (s.last || 0) < GAP) { s.last = now; put(s); return; }
    put({ day: d, last: now });
    var from = app ? "app" : /\/app(\.html)?$/.test(location.pathname) ? "web" : "home";
    var inc = function (f) { return { fieldPath: f, increment: { integerValue: "1" } }; }, t = [inc("n"), inc(from)];
    if (first) t.push(inc("u"));
    var root = "projects/" + firebaseConfig.projectId + "/databases/(default)/documents";
    fetch("https://firestore.googleapis.com/v1/" + root + ":commit?key=" + firebaseConfig.apiKey, {
      method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ writes: [{ update: { name: root + "/visits/" + d, fields: {} }, updateMask: { fieldPaths: [] }, updateTransforms: t }] })
    }).catch(function () { /* offline: this visit is not counted */ });
  }
  ping();
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) return ping();
    var s = get(); if (s && s.day) { s.last = Date.now(); put(s); }
  });
})();
