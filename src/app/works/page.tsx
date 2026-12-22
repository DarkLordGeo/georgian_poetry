import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllRefs } from "@/lib/archive";
import { ALPHABET, GENRES, GENRE_ORDER, PERIODS, PERIOD_ORDER, initial, num, workHref } from "@/lib/text";
import type { Genre, Period } from "@/lib/types";

type Search = Record<string, string | string[] | undefined>;
type Props = { searchParams: Promise<Search> };
const PER_PAGE = 60;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
function parse(s: Search) {
  const genre = one(s.genre);
  const period = one(s.period);
  const letter = one(s.letter);
  return {
    genre: (Object.hasOwn(GENRES, genre) ? genre : "") as Genre | "",
    period: (Object.hasOwn(PERIODS, period) ? period : "") as Period | "",
    letter: ALPHABET.includes(letter) ? letter : "",
    page: Math.max(1, Number.parseInt(one(s.page), 10) || 1),
  };
}
type Filter = ReturnType<typeof parse>;
function href(f: Filter, change: Partial<Filter>) {
  const n = { ...f, page: 1, ...change };
  const p = new URLSearchParams();
  if (n.genre) p.set("genre", n.genre);
  if (n.period) p.set("period", n.period);
  if (n.letter) p.set("letter", n.letter);
  if (n.page > 1) p.set("page", String(n.page));
  return `/works${p.size ? `?${p}` : ""}`;
}
const inScope = (f: Filter) =>
  getAllRefs().filter((r) => (!f.genre || r.genre === f.genre) && (!f.period || r.period === f.period));
const heading = (f: Filter) =>
  [f.genre && GENRES[f.genre].many, f.period && PERIODS[f.period].name].filter(Boolean).join(", ") || "ნაწარმოებები";

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const f = parse(await searchParams);
  const total = inScope(f).length;
  return {
    title: f.page > 1 ? `${heading(f)}, გვერდი ${f.page}` : heading(f),
    description: `${heading(f)}: ქართული კლასიკის ${num(total)} სრული ტექსტი ანბანური რიგით.${f.page > 1 ? ` გვერდი ${f.page}.` : ""}`,
    alternates: { canonical: href(f, { page: f.page }) },
    // Letter views repeat the main lists, so only the lists themselves are indexed.
    ...((f.letter || !total) && { robots: { index: false, follow: true } }),
  };
}

export default async function WorksPage({ searchParams }: Props) {
  const f = parse(await searchParams);
  const all = getAllRefs();
  const scope = inScope(f);
  const letters = new Set(scope.map((r) => initial(r.title)));
  const list = f.letter ? scope.filter((r) => initial(r.title) === f.letter) : scope;
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const page = f.page;
  if (page > pages) notFound();
  const genres = GENRE_ORDER.filter((g) => all.some((r) => r.genre === g));
  const periods = PERIOD_ORDER.filter((p) => all.some((r) => r.period === p));

  return (
    <div className="wrap page">
      <header className="page-head"><h1>{heading(f)}</h1></header>
      <div className="spread">
        <div className="margin-col side-filters">
          <nav aria-label="ჟანრი">
            <h2>ჟანრი</h2>
            <ul className="options">
              <li><Link href={href(f, { genre: "" })} aria-current={!f.genre || undefined}>ყველა</Link></li>
              {genres.map((g) => <li key={g}><Link href={href(f, { genre: g })} aria-current={f.genre === g || undefined}>{GENRES[g].many}</Link></li>)}
            </ul>
          </nav>
          <nav aria-label="ეპოქა">
            <h2>ეპოქა</h2>
            <ul className="options">
              <li><Link href={href(f, { period: "" })} aria-current={!f.period || undefined}>ყველა</Link></li>
              {periods.map((p) => <li key={p}><Link href={href(f, { period: p })} aria-current={f.period === p || undefined}>{PERIODS[p].name}</Link></li>)}
            </ul>
          </nav>
        </div>
        <div className="main-col">
          <nav className="letters" aria-label="სათაურის პირველი ასო">
            {ALPHABET.map((l) =>
              letters.has(l) ? (
                <Link key={l} href={href(f, { letter: f.letter === l ? "" : l })} aria-current={f.letter === l || undefined} prefetch={false}>{l}</Link>
              ) : <span key={l} aria-hidden="true">{l}</span>,
            )}
          </nav>
          <p className="count">{num(list.length)} ტექსტი</p>
          {list.length === 0 ? (
            <div className="empty">
              <p>ამ პირობებით ტექსტი არ მოიძებნა.</p>
              <Link href="/works" className="btn">ფილტრების მოხსნა</Link>
            </div>
          ) : (
            <ul className="rows">
              {list.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((r) => (
                <li key={`${r.author}/${r.slug}`}>
                  <Link href={workHref(r.author, r.slug)} className="row" prefetch={false}>
                    <span className="row-title">{r.title}{r.note && <span className="note">{r.note}</span>}</span>
                    <span className="row-end">{r.authorName}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {pages > 1 && (
            <nav className="pager" aria-label="გვერდები">
              {page > 1 ? <Link className="btn" href={href(f, { page: page - 1 })} rel="prev">წინა</Link> : <i />}
              <span>{page} / {pages}</span>
              {page < pages ? <Link className="btn" href={href(f, { page: page + 1 })} rel="next">შემდეგი</Link> : <i />}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
