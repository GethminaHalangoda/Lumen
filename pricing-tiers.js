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
      "15 practicals per subject each month",
      "Premium badge",
      "Post 3 quizzes a day",
    ],
    priceId: { month: "pri_01madz54vh7svq7m5dkebtfh7a", year: "pri_01madz54x40xan6xse8xmvd8bs" },
  },
  {
    name: "Pro",
    description: "Double the practicals for steady A/L prep.",
    features: [
      "Everything in Starter",
      "30 practicals per subject each month",
      "Post 5 quizzes a day",
    ],
    priceId: { month: "pri_01madz551hgx41njv7qj247qrj", year: "pri_01madz552vfqzat7yqw2x8j4h1" },
    featured: true,
  },
  {
    name: "Advanced",
    description: "Every practical, no monthly limits.",
    features: [
      "Everything in Pro",
      "All 88 practicals",
      "Post 15 quizzes a day",
    ],
    priceId: { month: "pri_01madz5570kgyy5gsj57hwhkfr", year: "pri_01madz5585kexzehtbp6bnk1q0" },
  },
];

/** One-time pass: not a subscription. */
window.LUMEN_PASS = {
  name: "2-Year Pass",
  description: "Pay once and unlock everything in Advanced for 2 years. No subscription, nothing renews.",
  priceId: "pri_01madz9khbptb293c8ekw4te28",
};

/** List prices in USD, shown while checkout isn't live yet (see paddle/catalog-ids.json). */
window.LUMEN_LIST_PRICES = {
  "pri_01madz54vh7svq7m5dkebtfh7a": "US$1.00", "pri_01madz54x40xan6xse8xmvd8bs": "US$10.00",
  "pri_01madz551hgx41njv7qj247qrj": "US$2.00", "pri_01madz552vfqzat7yqw2x8j4h1": "US$15.00",
  "pri_01madz5570kgyy5gsj57hwhkfr": "US$5.00", "pri_01madz5585kexzehtbp6bnk1q0": "US$30.00",
  "pri_01madz9khbptb293c8ekw4te28": "US$25.00",
};
