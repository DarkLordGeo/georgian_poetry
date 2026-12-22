/** One place to rename the site or point it at a new domain. */
export const site = {
  name: "ქართული პოეზია",
  tagline: "ქართული კლასიკის ღია არქივი",
  description:
    "ქართული კლასიკური პოეზია და პროზა: ავტორები, ლექსები და სრული ტექსტები, მოწესრიგებული ანბანით, ეპოქითა და ჟანრით.",
  source: { name: "poetry.ge", url: "https://poetry.ge" },
  url: (
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000")
  ).replace(/\/$/, ""),
};
