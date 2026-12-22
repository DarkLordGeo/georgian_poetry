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
    .replace(/\u00ad/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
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

/** Opening words for descriptions, cut at a word boundary. */
export function excerpt(text: string, max = 155): string {
  const flat = text.replace(/\u00ad/g, "").replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  return flat.slice(0, flat.lastIndexOf(" ", max)).replace(/[\s,;:–—-]+$/, "") + "…";
}

export const workHref = (author: string, slug: string) => `/authors/${author}/${slug}`;
