import { getAuthor, getCatalog, getInventory, getWorks } from "./archive";
import { workHref } from "./text";

/** "31.bednieri-eri.htm" and "7-achrdili" are both addressed by the part before the first dot or dash. */
const idOf = (segment: string) => segment.split(/[.-]/)[0]!;
const key = (path: string) => {
  const [section, work] = path.split("/").slice(-2);
  return `${section}/${idOf(work ?? "")}`;
};

const maps = new Map<string, Map<string, string>>();
function worksByOldAddress(author: string): Map<string, string> {
  let map = maps.get(author);
  if (!map) {
    map = new Map(getWorks(author).map((w) => [key(w.sourceUrl), w.slug]));
    // A duplicate was dropped in favour of an identical text, so its old address leads to the kept one.
    for (const i of getInventory()?.items ?? []) {
      const kept = i.author === author && i.outcome === "duplicate" ? /"([^"]+)"/.exec(i.reason)?.[1] : undefined;
      if (kept) map.set(key(i.sourceUrl), kept);
    }
    maps.set(author, map);
  }
  return map;
}

/** Sends an address from the old poetry.ge to its new page. */
export function legacyRedirect(path: string[] | undefined): Response {
  const go = (to: string, status: 308 | 307) => new Response(null, { status, headers: { Location: to } });
  if (!path?.length) return go("/authors", 308);
  const author = getAuthor(path[0]!.toLowerCase());
  if (!author) return go("/not-found", 307);
  const page = `/authors/${author.slug}`;
  if (path.length < 3) return go(page, 308);
  const slug = worksByOldAddress(author.slug).get(key(path.join("/")));
  // Temporary when the text is not here yet: it may be added once permission is recorded.
  if (slug) return go(workHref(author.slug, slug), 308);
  const old = key(path.join("/"));
  const entry = getCatalog(author.slug).find((c) => key(c.sourceUrl) === old);
  // Temporary: the address will hold the text once permission is recorded.
  return go(entry ? workHref(author.slug, entry.slug) : page, 307);
}
