// Edit your plans here. Price IDs come from Paddle (see paddle/catalog-ids.json).
//
// interface Tier {
//   name: 'Starter' | 'Pro' | 'Advanced'
//   description: string
//   features: string[]
//   priceId: { month: string; year: string }       // sandbox price IDs
//   livePriceId: { month: string; year: string }   // live price IDs (used when PADDLE_ENV=production)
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
    livePriceId: { month: "pri_01mae3aqvt715zt39z7rv01y32", year: "pri_01mae3aqyh0p79aqgwzc62x21x" },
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
    livePriceId: { month: "pri_01mae3ar5xf0k1krce58dh46dz", year: "pri_01mae3ar8ev756y5fxwske6jm4" },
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
    livePriceId: { month: "pri_01mae3arfnj7zxz0rtcwd1vbfx", year: "pri_01mae3arj23ff91edf9rk4x9aj" },
  },
];

/** One-time pass: not a subscription. */
window.LUMEN_PASS = {
  name: "2-Year Pass",
  description: "Pay once and unlock everything in Advanced for 2 years. No subscription, nothing renews.",
  priceId: "pri_01madz9khbptb293c8ekw4te28",
  livePriceId: "pri_01mae3art4dvftfmw85m5p8s8d",
};

/** List prices in USD, shown while checkout isn't live yet (see paddle/catalog-ids.json). */
window.LUMEN_LIST_PRICES = {
  "pri_01madz54vh7svq7m5dkebtfh7a": "US$1.00", "pri_01madz54x40xan6xse8xmvd8bs": "US$10.00",
  "pri_01madz551hgx41njv7qj247qrj": "US$2.00", "pri_01madz552vfqzat7yqw2x8j4h1": "US$15.00",
  "pri_01madz5570kgyy5gsj57hwhkfr": "US$5.00", "pri_01madz5585kexzehtbp6bnk1q0": "US$30.00",
  "pri_01madz9khbptb293c8ekw4te28": "US$25.00",
};
