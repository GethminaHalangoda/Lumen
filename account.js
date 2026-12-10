// Account screen: shows the student's plan and opens the Paddle customer portal.
// The browser only sends its Firebase ID token; the server works out the Paddle customer from that.
(function () {
  "use strict";
  const base = window.PADDLE_CONFIG && window.PADDLE_CONFIG.billingApiUrl;
  const PORTAL_ENDPOINT = base ? base.replace(/\/$/, "") + "/portal" : null;
  const PLAN_NAMES = { free: "Free", starter: "Starter", pro: "Pro", advanced: "Advanced", pass: "2-Year Pass" };
  const $ = (id) => document.getElementById(id);

  if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
  const auth = firebase.auth();
  const db = firebase.firestore();

  auth.onAuthStateChanged(async (user) => {
    if (!user) {
      $("who").textContent = "You're not signed in.";
      $("signin").hidden = false;
      $("card").hidden = true;
      return;
    }
    $("who").textContent = `Signed in as ${user.email || "your Lumen account"}.`;
    $("card").hidden = false;
    $("signin").hidden = true;
    try {
      const snap = await db.collection("entitlements").doc(user.uid).get();
      const ent = snap.exists ? snap.data() : { plan: "free" };
      $("plan").textContent = PLAN_NAMES[ent.plan] || "Free";
      if (ent.plan === "pass" && ent.validUntil) {
        $("detail").textContent = `Everything unlocked until ${new Date(ent.validUntil).toLocaleDateString()}.`;
      } else if (ent.plan === "free") {
        $("detail").textContent = "Upgrade any time for more practicals and quiz posts.";
      } else {
        $("detail").textContent = "Update your card, switch plans, cancel or download invoices in the billing portal.";
      }
    } catch (e) {
      console.warn("[account] couldn't read plan", e);
      $("plan").textContent = "—";
    }
  });

  $("manage").addEventListener("click", async () => {
    const user = auth.currentUser;
    if (!user) return;
    if (!PORTAL_ENDPOINT) {
      $("msg").textContent = "Paid plans open soon. Everything in Free works today.";
      return;
    }
    const btn = $("manage");
    btn.disabled = true;
    $("msg").textContent = "Opening the billing portal…";
    try {
      const token = await user.getIdToken();
      const res = await fetch(PORTAL_ENDPOINT, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.url) {
        location.href = body.url;
        return;
      }
      $("msg").textContent = body.error === "no_purchases"
        ? "There are no purchases on this account yet. Pick a plan to get started."
        : "We couldn't open the billing portal. Please try again in a minute.";
    } catch (e) {
      $("msg").textContent = "We couldn't reach the billing portal. Check your connection and try again.";
    }
    btn.disabled = false;
  });
})();
