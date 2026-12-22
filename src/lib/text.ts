import type { Genre, Period } from "./types";

export const ALPHABET = [..."აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ"];

export const GENRES: Record<Genre, { one: string; many: string }> = {
  poem: { one: "ლექსი", many: "პოეზია" },
  prose: { one: "პროზა", many: "პროზა" },
  play: { one: "პიესა", many: "დრამატურგია" },
  children: { one: "საბავშვო", many: "საბავშვო" },
  letter: { one: "წერილი", many: "პირადი წერილები" },
  essay: { one: "ესე", many: "ესეები" },
  publicism: { one: "პუბლიცისტიკა", many: "პუბლიცისტიკა" },
  humor: { one: "იუმორი", many: "იუმორისტული" },
  other: { one: "სხვა", many: "სხვა" },
};
export const GENRE_ORDER = Object.keys(GENRES) as Genre[];

export const PERIODS: Record<Period, { name: string; span: string }> = {
  classical: { name: "ძველი მწერლობა", span: "XII–XVIII საუკუნეები" },
  romanticism: { name: "რომანტიზმი", span: "XIX საუკუნის პირველი ნახევარი" },
  realism: { name: "რეალიზმი", span: "XIX საუკუნის მეორე ნახევარი" },
  modernism: { name: "მოდერნიზმი", span: "XX საუკუნის დასაწყისი" },
  soviet: { name: "საბჭოთა ხანა", span: "1920-იანი წლებიდან" },
};
export const PERIOD_ORDER = Object.keys(PERIODS) as Period[];

/** Lowercased, punctuation-free form used for matching; never shown. */
export function fold(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u00ad\u200b]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const ONES = ["", "პირველ", "მეორე", "მესამე", "მეოთხე", "მეხუთე", "მეექვსე", "მეშვიდე", "მერვე", "მეცხრე", "მეათე",
  "მეთერთმეტე", "მეთორმეტე", "მეცამეტე", "მეთოთხმეტე", "მეთხუთმეტე", "მეთექვსმეტე", "მეჩვიდმეტე", "მეთვრამეტე", "მეცხრამეტე", "მეოცე"];
// Spellings the source uses for two of the ordinals.
const VARIANTS: Record<string, number> = { "მეთხუტმეტე": 15, "მეთევქსმეტე": 16 };

/** "(თავი მეშვიდე)" is 7. Titles without a chapter number give null. */
function chapter(title: string): number | null {
  const word = /\(\s*თავი\s+([ა-ჰ]+)\s*\)/.exec(title)?.[1];
  if (!word) return null;
  if (word === "პირველი") return 1;
  if (word === "ოცდამეერთე") return 21;
  if (word.startsWith("ოცდა")) return 20 + ONES.indexOf(word.slice(4));
  const n = VARIANTS[word] ?? ONES.indexOf(word);
  return n > 0 ? n : null;
}

/** The source lists chapters alphabetically ("sixth" before "second"); this restores their order. */
export function orderChapters<T extends { title: string; genre: Genre }>(works: T[]): T[] {
  const stem = (w: T) => w.genre + w.title.replace(/[^ა-ჰ]/g, "").slice(0, 3);
  const numbered = new Set(works.filter((w) => chapter(w.title)).map(stem));
  const out: T[] = [];
  for (let i = 0; i < works.length; ) {
    const s = stem(works[i]!);
    let end = i + 1;
    if (numbered.has(s)) while (end < works.length && stem(works[end]!) === s) end++;
    const run = works.slice(i, end);
    out.push(...(run.length > 1 ? run.sort((a, b) => (chapter(a.title) ?? 0) - (chapter(b.title) ?? 0)) : run));
    i = end;
  }
  return out;
}

/** First Georgian letter of a title, skipping quotes, dots and digits. */
export function initial(s: string): string {
  for (const ch of s) if (ALPHABET.includes(ch)) return ch;
  return "";
}

export const compareKa = new Intl.Collator("ka", { numeric: true }).compare;

export function lifespan(a: { birthYear: number | null; deathYear: number | null }): string {
  if (a.birthYear && a.deathYear) return `${a.birthYear}–${a.deathYear}`;
  if (a.deathYear) return `გარდ. ${a.deathYear}`;
  if (a.birthYear) return `დაბ. ${a.birthYear}`;
  return "";
}

export function num(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
}

/** Genres whose line breaks are part of the work. */
export function isVerse(genre: Genre, text: string): boolean {
  if (genre === "poem") return true;
  if (genre !== "children" && genre !== "other" && genre !== "humor") return false;
  const lines = text.split("\n").filter((l) => l.trim());
  const mean = lines.reduce((n, l) => n + l.length, 0) / Math.max(lines.length, 1);
  return mean < 60;
}

/** Splits on blank lines. The lines themselves are left untouched. */
export function stanzas(text: string): string[][] {
  const out: string[][] = [];
  let cur: string[] = [];
  for (const line of text.split("\n")) {
    if (line.trim() === "") {
      if (cur.length) out.push(cur);
      cur = [];
    } else cur.push(line);
  }
  if (cur.length) out.push(cur);
  return out;
}

const ENDS_SENTENCE = /[.!?…:;»“”"')*\]]$|[-–—]$/;

export interface Line {
  text: string;
  /** A blank line came before it in the source. Copying uses this to restore the original breaks. */
  gap: boolean;
}

/**
 * Groups prose lines into paragraphs. Normally each line is one, but some source texts were
 * hard-wrapped mid-sentence; there, a full-width line without closing punctuation runs on into
 * the next, even across a blank line. Only the layout changes, never the text.
 */
export function paragraphs(text: string): Line[][] {
  const lines = stanzas(text).flatMap((s, k) => s.map((l, n): Line => ({ text: l, gap: k > 0 && n === 0 })));
  const isOpen = (l: Line) => !ENDS_SENTENCE.test(l.text.trim());
  const lengths = lines.filter(isOpen).map((l) => l.text.trim().length).sort((a, b) => a - b);
  const typical = lengths[Math.floor(lengths.length / 2)] ?? 0;
  const wrapped = lengths.length / lines.length > 0.3 && typical >= 45;
  const out: Line[][] = [];
  let run: Line[] = [];
  for (const line of lines) {
    run.push(line);
    if (wrapped && isOpen(line) && line.text.trim().length >= typical * 0.6) continue;
    out.push(run);
    run = [];
  }
  if (run.length) out.push(run);
  return out;
}

/** Opening words for descriptions, cut at a word boundary. */
export function excerpt(text: string, max = 155): string {
  const flat = text.replace(/[\u00ad\u200b]/g, "").replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  return flat.slice(0, flat.lastIndexOf(" ", max)).replace(/[\s,;:–—-]+$/, "") + "…";
}

export const workHref = (author: string, slug: string) => `/authors/${author}/${slug}`;
