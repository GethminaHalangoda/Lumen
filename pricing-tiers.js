// Edit your plans here. Price IDs come from Paddle (see paddle/catalog-ids.json).
//
// interface Tier {
//   name: 'Starter' | 'Pro' | 'Advanced'
//   description: string
//   features: string[]
//   priceId: { month: string; year: string }
//   featured?: boolean
// }

/** Free plan: no Paddle price, the button just opens the app. */
window.LUMEN_FREE = {
  name: "Free",
  description: "The full Lumen study toolkit, free forever.",
  features: [
    "Focus timer, tasks and streaks",
    "Your 3D streak tree",
    "Schedules and insights",
    "Rankings and leaderboards",
    "Daily quizzes",
  ],
  cta: { label: "Start free", href: "app.html" },
};

/** @type {Array<{name:'Starter'|'Pro'|'Advanced', description:string, features:string[], priceId:{month:string, year:string}, featured?:boolean}>} */
window.LUMEN_TIERS = [
  {
    name: "Starter",
    description: "More practicals and a Premium badge.",
    features: [
      "Everything in Free",
      "8 practicals per subject each month",
      "Premium badge",
      "Post 3 quizzes a day",
    ],
    priceId: { month: "pri_01m97ektkmg9smdesrqdbzf93f", year: "pri_01m97ekv1v09gw3e6c2b8sh07g" },
  },
  {
    name: "Pro",
    description: "Double the practicals for steady A/L prep.",
    features: [
      "Everything in Starter",
      "16 practicals per subject each month",
      "Post 5 quizzes a day",
    ],
    priceId: { month: "pri_01m97ekvz3ph33mas1jdb1ngk1", year: "pri_01m97ekw990ar4q14zbctx12a8" },
    featured: true,
  },
  {
    name: "Advanced",
    description: "Every practical, no monthly limits.",
    features: [
      "Everything in Pro",
      "All practicals",
      "Post 15 quizzes a day",
    ],
    priceId: { month: "pri_01m97ekx6xjt2anx3zgfx23sb6", year: "pri_01m97ekyehkze6kayg8ks1nq2s" },
  },
];

/** One-time pass: not a subscription. */
window.LUMEN_PASS = {
  name: "2-Year Pass",
  description: "Pay once and unlock everything in Advanced for 2 years. No subscription, nothing renews.",
  priceId: "pri_01m98cxbc9baatkvp4fvkj9ha8",
};

/** List prices in USD, shown while checkout isn't live yet (see paddle/catalog-ids.json). */
window.LUMEN_LIST_PRICES = {
  "pri_01m97ektkmg9smdesrqdbzf93f": "US$1.00", "pri_01m97ekv1v09gw3e6c2b8sh07g": "US$10.00",
  "pri_01m97ekvz3ph33mas1jdb1ngk1": "US$2.00", "pri_01m97ekw990ar4q14zbctx12a8": "US$15.00",
  "pri_01m97ekx6xjt2anx3zgfx23sb6": "US$5.00", "pri_01m97ekyehkze6kayg8ks1nq2s": "US$30.00",
  "pri_01m98cxbc9baatkvp4fvkj9ha8": "US$30.00",
};
