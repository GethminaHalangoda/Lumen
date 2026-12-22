// Lumen feedback: opens the Typeform feedback form.
// Any link with data-feedback="<page>" becomes a feedback button. On the website it opens as a
// pop-up over the page; in the Android app (and if Typeform's script can't load) the plain link
// opens the form in the browser instead. Typeform's script is only fetched when someone clicks.
(function () {
  "use strict";
  var FORM_ID = "HC1YkPHu";
  var FORM_URL = "https://form.typeform.com/to/" + FORM_ID;
  var SDK_JS = "https://embed.typeform.com/next/embed.js";
  var SDK_CSS = "https://embed.typeform.com/next/css/popup.css";

  // The Android app defines window.MorrowApp before any page script runs.
  var isApp = !!window.MorrowApp;
  var me = document.currentScript;
  var version = (me && /[?&]v=([\w.-]+)/.exec(me.src) || [])[1] || (window.LUMEN_VERSION || "");

  function hidden(page) {
    return { platform: isApp ? "android" : "web", page: page || "site", app_version: version || "unknown" };
  }

  // Typeform reads hidden fields from the URL hash, e.g. #platform=web&page=home
  function urlFor(page) {
    var h = hidden(page);
    return FORM_URL + "#" + Object.keys(h).map(function (k) { return k + "=" + encodeURIComponent(h[k]); }).join("&");
  }

  var loading = null;
  function loadSdk() {
    if (window.tf && window.tf.createPopup) return Promise.resolve(window.tf);
    if (loading) return loading;
    loading = new Promise(function (resolve, reject) {
      var css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = SDK_CSS;
      document.head.appendChild(css);
      var s = document.createElement("script");
      s.src = SDK_JS;
      s.async = true;
      s.onload = function () { window.tf && window.tf.createPopup ? resolve(window.tf) : reject(new Error("no tf")); };
      s.onerror = reject;
      document.head.appendChild(s);
      setTimeout(function () { reject(new Error("timeout")); }, 8000);
    });
    loading.catch(function () { loading = null; });
    return loading;
  }

  var popups = {};
  function open(page) {
    if (isApp) { window.open(urlFor(page), "_blank"); return; }
    loadSdk().then(function (tf) {
      var p = popups[page] || (popups[page] = tf.createPopup(FORM_ID, {
        hidden: hidden(page),
        size: 80,
        hideHeaders: true,
        hideFooter: true,
        autoClose: 2500,
      }));
      p.open();
    }).catch(function () {
      window.open(urlFor(page), "_blank", "noopener");
    });
  }

  function wire(root) {
    (root || document).querySelectorAll("[data-feedback]").forEach(function (el) {
      if (el.__lumenFeedback) return;
      el.__lumenFeedback = true;
      var page = el.getAttribute("data-feedback") || "site";
      if (el.tagName === "A") { el.href = urlFor(page); el.target = "_blank"; el.rel = "noopener"; }
      el.addEventListener("click", function (e) {
        if (isApp) return; // let the app open the link in the browser
        e.preventDefault();
        open(page);
      });
    });
  }

  window.LumenFeedback = { open: open, url: urlFor, wire: wire };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { wire(); });
  else wire();
})();
