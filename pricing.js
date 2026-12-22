// Lumen pricing page: localized prices with Paddle.PricePreview, overlay checkout with Paddle.Checkout.open.
// Prices shown are exactly Paddle's formattedTotals strings: no price math or re-formatting here.
(function () {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const grid = $("#tiers");
  const note = $("#price-note");

  function fatal(msg) {
    const box = $("#fatal");
    box.textContent = msg;
    box.hidden = false;
    throw new Error("[pricing] " + msg);
  }

  // ---- Config: fail loudly, never default the environment ----
  // No paddle-config.js (the published site before checkout goes live): show the list prices from
  // pricing-tiers.js and "Coming soon" buttons instead of a checkout.
  const cfg = window.PADDLE_CONFIG;
  const soon = !cfg;
  const live = !!cfg && cfg.environment === "production";
  // Live and sandbox have different price IDs: use the set that matches PADDLE_ENV.
  const pick = (o) => (live ? o.livePriceId : o.priceId);
  const tiers = (window.LUMEN_TIERS || []).map((t) => ({ ...t, priceId: pick(t) }));
  if (!tiers.length) fatal("No tiers defined in pricing-tiers.js.");
  if (tiers.some((t) => !t.priceId || !t.priceId.month || !t.priceId.year)) fatal(`A tier is missing its ${live ? "livePriceId" : "priceId"} in pricing-tiers.js.`);
  if (!soon) {
  if (cfg.environment !== "sandbox" && cfg.environment !== "production") fatal("PADDLE_ENV must be 'sandbox' or 'production'.");
  if (!cfg.clientToken) fatal("PADDLE_CLIENT_TOKEN is missing.");
  if (!window.Paddle) fatal("Paddle.js didn't load. Check your connection and try again.");
  if (cfg.environment === "sandbox") window.Paddle.Environment.set("sandbox");
  window.Paddle.Initialize({
    token: cfg.clientToken,
    eventCallback(ev) {
      if (ev && ev.name === "checkout.error") console.error("[pricing] checkout error", ev);
    },
  });
  }

  // ---- Country ----
  // This site is static, so there are no request headers to read a country from.
  // With no country passed, Paddle.PricePreview detects the visitor's location from their IP.
  // ?country=GB is a testing aid only, accepted when it's a real two-letter code.
  const qc = (new URLSearchParams(location.search).get("country") || "").toUpperCase();
  const country = /^[A-Z]{2}$/.test(qc) ? qc : null;

  // ---- Signed-in customer (for email prefill) ----
  let customer = null;
  try {
    if (window.firebase && typeof firebaseConfig !== "undefined") {
      if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
      firebase.auth().onAuthStateChanged((u) => {
        customer = u && u.email ? { email: u.email, uid: u.uid } : null;
        if (u && live) linkRetain(u.uid);
      });
    }
  } catch (e) {
    console.warn("[pricing] sign-in check skipped", e);
  }

  // ---- Paddle Retain: tell Paddle.js who this is, using their live Paddle customer ID (ctm_...) ----
  // The billing worker saves each Paddle customer in Firestore with the student's uid and the Paddle environment.
  async function linkRetain(uid) {
    try {
      if (!firebase.firestore) return;
      const snap = await firebase.firestore().collection("customers").where("uid", "==", uid).get();
      const doc = snap.docs.map((d) => d.data()).filter((c) => c.paddleEnv === "production" && /^ctm_/.test(c.customerId || ""))
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
      if (doc) window.Paddle.Update({ pwCustomer: { id: doc.customerId } });
    } catch (e) {
      console.warn("[pricing] Retain link skipped", e);
    }
  }

  // ---- State ----
  let cycle = "month";
  const preview = {}; // priceId -> Paddle line item

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function trialText(price) {
    const t = price && price.trialPeriod;
    if (!t) return "";
    return `${t.frequency}-${t.interval} free trial`; // e.g. "7-day free trial"
  }

  const free = window.LUMEN_FREE;
  const pass = window.LUMEN_PASS && { ...window.LUMEN_PASS, priceId: pick(window.LUMEN_PASS) };
  const passBox = $("#pass");

  function freeCard() {
    if (!free) return "";
    return `
      <article class="tier">
        <h2>${esc(free.name)}</h2>
        <p class="desc">${esc(free.description)}</p>
        <div class="price"><b>Free</b></div>
        <p class="trial">&nbsp;</p>
        <a class="btn g" href="${esc(free.cta.href)}">${esc(free.cta.label)}</a>
        <ul>${free.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
      </article>`;
  }

  function renderPass() {
    if (!pass || !passBox) return;
    const li = preview[pass.priceId];
    passBox.innerHTML = `
      <div>
        <span class="tag2">One-time</span>
        <h2>${esc(pass.name)}</h2>
        <p class="desc">${esc(pass.description)}</p>
      </div>
      <div class="pass-buy">
        <div class="price"><b>${li ? esc(li.formattedTotals.total) : '<span class="sk"></span>'}</b><span>once</span></div>
        <button class="btn w sub" data-price="${esc(pass.priceId)}" data-kind="pass" ${li && !soon ? "" : "disabled"}>${soon ? "Coming soon" : "Buy the pass"}</button>
      </div>`;
  }

  function render() {
    renderPass();
    grid.innerHTML = freeCard() + tiers.map((t) => {
      const id = t.priceId[cycle];
      const li = preview[id];
      const total = li ? esc(li.formattedTotals.total) : '<span class="sk"></span>';
      const trial = li ? trialText(li.price) : "";
      return `
      <article class="tier${t.featured ? " hot" : ""}">
        ${t.featured ? '<span class="tag">Most popular</span>' : ""}
        <h2>${esc(t.name)}</h2>
        <p class="desc">${esc(t.description)}</p>
        <div class="price"><b>${total}</b><span>/${cycle === "month" ? "month" : "year"}</span></div>
        <p class="trial">${trial ? esc(trial) : "&nbsp;"}</p>
        <button class="btn ${t.featured ? "w" : "g"} sub" data-price="${esc(id)}" ${li && !soon ? "" : "disabled"}>${soon ? "Coming soon" : "Subscribe"}</button>
        <ul>${t.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
      </article>`;
    }).join("");
  }

  async function loadPrices() {
    if (soon) {
      const list = window.LUMEN_LIST_PRICES || {};
      for (const id in list) preview[id] = { formattedTotals: { total: list[id] }, price: { trialPeriod: { frequency: 7, interval: "day" } } };
      if (pass && preview[pass.priceId]) preview[pass.priceId].price = {};
      note.textContent = "Prices in US dollars. Paid plans open soon; everything in Free works today.";
      render();
      return;
    }
    render();
    const ids = tiers.flatMap((t) => [t.priceId.month, t.priceId.year]);
    if (pass) ids.push(pass.priceId);
    const items = ids.map((priceId) => ({ priceId, quantity: 1 }));
    const req = { items };
    if (country) req.address = { countryCode: country };
    try {
      const res = await window.Paddle.PricePreview(req);
      for (const li of res.data.details.lineItems) preview[li.price.id] = li;
      note.textContent = `Prices in ${res.data.currencyCode}` + (res.data.address && res.data.address.countryCode ? ` for ${res.data.address.countryCode}` : "") + ".";
      render();
    } catch (e) {
      console.error("[pricing] price preview failed", e);
      note.textContent = "We couldn't load prices right now. Please refresh to try again.";
    }
  }

  // ---- Billing toggle ----
  document.querySelectorAll("[data-cycle]").forEach((b) =>
    b.addEventListener("click", () => {
      cycle = b.dataset.cycle;
      document.querySelectorAll("[data-cycle]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      render();
    })
  );

  // ---- Subscribe ----
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("button.sub");
    if (!btn || btn.disabled) return;
    const success = new URL("welcome.html", location.href);
    if (btn.dataset.kind === "pass") success.searchParams.set("plan", "pass");
    const opts = {
      items: [{ priceId: btn.dataset.price, quantity: 1 }],
      settings: {
        displayMode: "overlay",
        variant: "one-page",
        theme: "dark",
        successUrl: success.href,
      },
    };
    if (customer) {
      opts.customer = { email: customer.email };
      opts.customData = { firebase_uid: customer.uid };
    }
    window.Paddle.Checkout.open(opts);
  });

  loadPrices();
})();
