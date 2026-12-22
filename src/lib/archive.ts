import "server-only";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { compareKa, fold, workHref } from "./text";
import type { Author, CatalogEntry, Genre, Inventory, Work, WorkRef } from "./types";

const ROOT = path.join(process.cwd(), "content");

function read<T>(file: string, fallback: T): T {
  const full = path.join(ROOT, file);
  return existsSync(full) ? (JSON.parse(readFileSync(full, "utf8")) as T) : fallback;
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
      ? read<Work[]>(`works/${author}.json`, []) // source order: chapters stay in sequence
      : [];
    workCache.set(author, works);
  }
  return works;
}
export const getWork = (author: string, slug: string) =>
  getWorks(author).find((w) => w.slug === slug);

export function getCatalog(author: string): CatalogEntry[] {
  return getAuthor(author) ? read<CatalogEntry[]>(`catalog/${author}.json`, []) : [];
}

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
        }),
      ),
    )
    .sort((a, b) => compareKa(a.title, b.title)),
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
    .flatMap((a) => getCatalog(a.slug).map((c) => ({ ...c, authorName: a.name, folded: fold(c.title) }))),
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
  external: { title: string; authorName: string; sourceUrl: string; genre: Genre }[];
  counts: { titles: number; texts: number; external: number };
}

function matchingLine(raw: string, words: string[]): string {
  let best = "";
  let score = 0;
  for (const line of raw.split("\n")) {
    const f = fold(line);
    const s = words.reduce((n, w) => n + (f.includes(w) ? 1 : 0), 0);
    if (s > score) {
      best = line.trim();
      score = s;
      if (s === words.length) break;
    }
  }
  if (best.length <= 180) return best;
  const at = Math.max(0, best.toLowerCase().indexOf(words[0]!) - 70);
  const from = at === 0 ? 0 : best.indexOf(" ", at) + 1;
  return (from ? "…" : "") + best.slice(from, best.lastIndexOf(" ", from + 170)) + "…";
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
    .filter((a) => all(fold(a.name)) || all(a.slug.replace(/-/g, " ")))
    .sort((a, b) => b.workCount - a.workCount);

  const titles: Doc[] = [];
  const texts: Doc[] = [];
  for (const d of docs()) {
    if (all(d.title) || all(d.slug) || all(`${d.title} ${fold(d.ref.authorName)}`) && words.some((w) => d.title.includes(w))) titles.push(d);
    else if (all(d.text)) texts.push(d);
  }
  titles.sort((a, b) => rank(a.title) - rank(b.title));
  // Whole phrases first, then verse before long prose, where any word is likely to turn up.
  const weight = (d: Doc) => (d.text.includes(q) ? 0 : 2) + (d.ref.genre === "poem" ? 0 : 1);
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
    external: external.slice(0, limit).map(({ title, authorName, sourceUrl, genre }) => ({ title, authorName, sourceUrl, genre })),
    counts: { titles: titles.length, texts: texts.length, external: external.length },
  };
}
