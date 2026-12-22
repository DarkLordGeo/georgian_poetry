import type { MetadataRoute } from "next";
import { getAllRefs, getAuthors } from "@/lib/archive";
import { site } from "@/lib/site";
import { GENRE_ORDER, PERIOD_ORDER, workHref } from "@/lib/text";

export default function sitemap(): MetadataRoute.Sitemap {
  const refs = getAllRefs();
  return [
    ...["/", "/authors", "/works", "/about"].map((p) => ({ url: site.url + p })),
    ...GENRE_ORDER.filter((g) => refs.some((r) => r.genre === g)).map((g) => ({ url: `${site.url}/works?genre=${g}` })),
    ...PERIOD_ORDER.filter((p) => refs.some((r) => r.period === p)).map((p) => ({ url: `${site.url}/works?period=${p}` })),
    ...getAuthors().map((a) => ({ url: `${site.url}/authors/${a.slug}` })),
    ...refs.map((r) => ({ url: site.url + workHref(r.author, r.slug) })),
  ];
}
