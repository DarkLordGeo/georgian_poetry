export type Genre =
  | "poem" | "prose" | "children" | "publicism" | "letter" | "essay" | "play" | "humor" | "other";
export type Period = "classical" | "romanticism" | "realism" | "modernism" | "soviet";

export interface Author {
  slug: string;
  name: string;
  roles: string[];
  birthYear: number | null;
  deathYear: number | null;
  status: "public-domain" | "licensed" | "restricted";
  period: Period | null;
  bio: string | null;
  bioSource: { name: string; url: string; license: string } | null;
  sourceUrl: string;
  dateSource: string | null;
  workCount: number;
  catalogCount: number;
}

export interface Work {
  slug: string;
  title: string;
  genre: Genre;
  text: string;
  sourceUrl: string;
  sha256: string;
}

export interface CatalogEntry {
  slug: string;
  title: string;
  genre: Genre;
  sourceUrl: string;
}

/** A work without its text, for lists. */
export interface WorkRef {
  slug: string;
  title: string;
  genre: Genre;
  author: string;
  authorName: string;
  period: Period | null;
  /** Opening line, set only when the author has several works with this title. */
  note?: string;
}

export interface Inventory {
  generatedAt: string;
  totals: {
    sourceAuthors: number;
    sourceWorks: number;
    migrated: number;
    excluded: number;
    duplicates: number;
    inaccessible: number;
    bibliographicOnly: number;
  };
  items: { author: string; sourceUrl: string; outcome: string; reason: string }[];
  userAccounts: { count: number; works: number };
}
