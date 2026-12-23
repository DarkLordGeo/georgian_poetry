import "server-only";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { site } from "./site";
import { compareKa, excerpt, fold, orderChapters, workHref } from "./text";
import type { Author, CatalogEntry, Genre, Inventory, Work, WorkRef } from "./types";

const ROOT = path.join(process.cwd(), "content");

function read<T>(file: string, fallback: T): T {
  const full = path.join(ROOT, file);
  if (!existsSync(full)) return fallback;
  const json = readFileSync(full, "utf8").replaceAll('": "https://poetry.ge/', `": "${site.source.url}/`);
  return JSON.parse(json) as T;
}

function once<T>(load: () => T): () => T {
  let value: T | undefined;
  return () => (value ??= load());
}

export const getAuthors = once(() =>
  read<Author[]>("authors.json", []).sort((a, b) => compareKa(a.name, b.name)),
);
export const getInventory = once(() => read<Inventory | null>("inventory.json", null));

const authorIndex = once(() => new Map(getAuthors().map((a) => [a.slug, a])));
export const getAuthor = (slug: string) => authorIndex().get(slug);
/** Authors whose texts are in the archive. */
export const getOpenAuthors = once(() => getAuthors().filter((a) => a.workCount > 0));

const workCache = new Map<string, Work[]>();
export function getWorks(author: string): Work[] {
  let works = workCache.get(author);
  if (!works) {
    works = getAuthor(author)?.workCount
      ? orderChapters(read<Work[]>(`works/${author}.json`, []))
      : [];
    workCache.set(author, works);
  }
  return works;
}
export const getWork = (author: string, slug: string) =>
  getWorks(author).find((w) => w.slug === slug);

const repeated = new Map<string, Set<string>>();
/** The opening line of a work that shares its title with another by the same author. */
export function getNote(author: string, work: Work): string | undefined {
  let titles = repeated.get(author);
  if (!titles) {
    const seen = new Set<string>();
    titles = new Set();
    for (const w of getWorks(author)) (seen.has(fold(w.title)) ? titles : seen).add(fold(w.title));
    repeated.set(author, titles);
  }
  if (!titles.has(fold(work.title))) return undefined;
  const line = work.text.split("\n").find((l) => l.trim() && fold(l) !== fold(work.title));
  return line && excerpt(line, 60);
}

/** "4481.ai-ia.htm" becomes "ai-ia"; repeats get -2, -3 in source order, so addresses stay stable. */
function catalogSlugs(entries: Omit<CatalogEntry, "slug">[]): CatalogEntry[] {
  const taken = new Set<string>();
  return entries.map((e) => {
    const last = decodeURIComponent(e.sourceUrl.split("/").pop() ?? "");
    const base =
      last.replace(/\.htm$/, "").replace(/^[0-9a-z]*\d[0-9a-z]*[.-]/, "").replace(/^[a-z][.-]/, "")
        .toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "") || "work";
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    taken.add(slug);
    return { ...e, slug };
  });
}

const catalogCache = new Map<string, CatalogEntry[]>();
export function getCatalog(author: string): CatalogEntry[] {
  let list = catalogCache.get(author);
  if (!list) {
    list = getAuthor(author) ? catalogSlugs(read<Omit<CatalogEntry, "slug">[]>(`catalog/${author}.json`, [])) : [];
    catalogCache.set(author, list);
  }
  return list;
}
export const getCatalogEntry = (author: string, slug: string) => getCatalog(author).find((c) => c.slug === slug);

// Parts of one book ("ვეფხისტყაოსანი: …", "… (თავი მეორე)") sort under its name and keep their own order.
const bookName = (title: string) => fold(title.split(/[:(]/)[0]!) || fold(title);

export const getAllRefs = once(() =>
  getOpenAuthors()
    .flatMap((a) =>
      getWorks(a.slug).map(
        (w): WorkRef => ({
          slug: w.slug,
          title: w.title,
          genre: w.genre,
          author: a.slug,
          authorName: a.name,
          period: a.period,
          note: getNote(a.slug, w),
        }),
      ),
    )
    .map((ref) => ({ ref, key: bookName(ref.title) }))
    .sort((a, b) => compareKa(a.key, b.key) || compareKa(a.ref.author, b.ref.author))
    .map(({ ref }) => ref),
);

/* Search */

interface Doc {
  ref: WorkRef;
  title: string;
  slug: string;
  text: string;
  raw: string;
}
const docs = once<Doc[]>(() =>
  getAllRefs().map((ref) => {
    const w = getWork(ref.author, ref.slug)!;
    return { ref, title: fold(w.title), slug: w.slug.replace(/-/g, " "), text: fold(w.text), raw: w.text };
  }),
);
const catalogDocs = once(() =>
  getAuthors()
    .filter((a) => a.status === "restricted")
    .flatMap((a) => getCatalog(a.slug).map((c) => ({ ...c, author: a.slug, authorName: a.name, folded: fold(c.title) }))),
);

export interface TextHit {
  ref: WorkRef;
  href: string;
  /** The verse or passage that matched, or the opening line for a title match. */
  line: string;
}
export interface SearchResults {
  authors: Author[];
  titles: TextHit[];
  texts: TextHit[];
  external: { title: string; authorName: string; href: string; genre: Genre }[];
  counts: { titles: number; texts: number; external: number };
}

/** Matches at the start of a word: "ცისა" finds "ცისასა" but not "კაცისა". */
const starts = (folded: string, word: string) => folded.startsWith(word) || folded.includes(` ${word}`);

function matchingLine(raw: string, words: string[]): string {
  let best = "";
  let score = 0;
  for (const line of raw.split("\n")) {
    const f = fold(line);
    const s = words.reduce((n, w) => n + (starts(f, w) ? 1 : 0), 0);
    if (s > score) {
      best = line.trim();
      score = s;
      if (s === words.length) break;
    }
  }
  if (best.length <= 180) return best;
  const found = words.map((w) => new RegExp(`(?<!\\p{L})${w}`, "iu").exec(best)?.index ?? Infinity);
  const first = Math.min(...found);
  const at = Number.isFinite(first) ? Math.max(0, first - 70) : 0;
  const from = at === 0 ? 0 : best.indexOf(" ", at) + 1;
  const to = from + 170 >= best.length ? best.length : best.lastIndexOf(" ", from + 170);
  return (from ? "…" : "") + best.slice(from, to) + (to < best.length ? "…" : "");
}
const firstLine = (raw: string) => {
  const l = raw.split("\n").find((x) => x.trim())?.trim() ?? "";
  return l.length > 140 ? l.slice(0, l.lastIndexOf(" ", 140)) + "…" : l;
};

export function search(query: string, limit: number): SearchResults | null {
  const q = fold(query).slice(0, 100);
  if (q.replace(/ /g, "").length < 2) return null;
  const words = q.split(" ");
  const all = (s: string) => words.every((w) => s.includes(w));
  const rank = (s: string) => (s === q ? 0 : s.startsWith(q) ? 1 : s.includes(q) ? 2 : 3);

  const authors = getAuthors()
    .filter((a) => all(fold(a.name)) || (words.every((w) => w.length > 1) && all(a.slug.replace(/-/g, " "))))
    .sort((a, b) => b.workCount - a.workCount);

  // Latin letters are read as a transliteration and compared with the page address.
  const latin = words.every((w) => w.length > 1);
  const titles: Doc[] = [];
  const texts: Doc[] = [];
  for (const d of docs()) {
    const withAuthor = `${d.title} ${fold(d.ref.authorName)}`;
    if (all(d.title) || (latin && all(d.slug)) || (all(withAuthor) && words.some((w) => starts(d.title, w)))) titles.push(d);
    else if (words.every((w) => starts(d.text, w))) texts.push(d);
  }
  titles.sort((a, b) => rank(a.title) - rank(b.title));
  // Whole phrases first, then verse before long prose, where any word is likely to turn up.
  const weight = (d: Doc) => (starts(d.text, q) ? 0 : 2) + (d.ref.genre === "poem" ? 0 : 1);
  texts.sort((a, b) => weight(a) - weight(b));
  const external = catalogDocs().filter((c) => all(c.folded));

  const hit = (line: (d: Doc) => string) => (d: Doc): TextHit => ({
    ref: d.ref,
    href: workHref(d.ref.author, d.ref.slug),
    line: line(d),
  });
  return {
    authors: authors.slice(0, limit),
    titles: titles.slice(0, limit).map(hit((d) => firstLine(d.raw))),
    texts: texts.slice(0, limit).map(hit((d) => matchingLine(d.raw, words))),
    external: external.slice(0, limit).map(({ title, authorName, author, slug, genre }) => ({ title, authorName, genre, href: workHref(author, slug) })),
    counts: { titles: titles.length, texts: texts.length, external: external.length },
  };
}
