const url = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/$/, "");
/** The site takes the Poetry.ge name once it is served from that domain. */
const onOwnDomain = /^https:\/\/(www\.)?poetry\.ge$/.test(url);

/** One place to rename the site or point it at a new domain. */
export const site = {
  name: onOwnDomain ? "Poetry.ge" : "ქართული პოეზია",
  tagline: "ქართული კლასიკის ღია არქივი",
  description:
    "ქართული კლასიკური პოეზია და პროზა: ავტორები, ლექსები და სრული ტექსტები, მოწესრიგებული ანბანით, ეპოქითა და ჟანრით.",
  /**
   * Where untransferred texts can still be read. When poetry.ge itself points here, keep the old site on
   * another host (such as old.poetry.ge) and set LEGACY_SITE_URL to it, or those links lead back to this site.
   */
  source: { name: "poetry.ge", url: (process.env.LEGACY_SITE_URL ?? "https://poetry.ge").replace(/\/$/, "") },
  url,
};
