import type { Metadata } from "next";
import Link from "next/link";
import { SearchForm } from "@/components/SearchForm";
import { search, type TextHit } from "@/lib/archive";
import { fold, lifespan, num } from "@/lib/text";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export const metadata: Metadata = {
  title: "ძიება",
  description: "მოძებნეთ ქართული ლექსი სათაურით, ავტორით ან სტრიქონით.",
  robots: { index: false, follow: true },
};

function Marked({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return text;
  const parts = text.split(new RegExp(`((?<!\\p{L})(?:${words.join("|")}))`, "giu")); // words hold only letters and digits
  return parts.map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p));
}

function Hits({ hits, words }: { hits: TextHit[]; words: string[] }) {
  return (
    <ul className="hits">
      {hits.map((h) => (
        <li key={h.href}>
          <Link href={h.href} prefetch={false}>
            <span className="hit-title"><Marked text={h.ref.title} words={words} /></span>
            <span className="hit-author">{h.ref.authorName}</span>
            <span className="hit-line"><Marked text={h.line} words={words} /></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function SearchPage({ searchParams }: Props) {
  const s = await searchParams;
  const q = one(s.q).trim().slice(0, 100);
  const limit = Math.min(200, Math.max(20, Number.parseInt(one(s.n), 10) || 20));
  const r = search(q, limit);
  const words = fold(q).split(" ").filter(Boolean).sort((a, b) => b.length - a.length);
  const none = r && !r.authors.length && !r.counts.titles && !r.counts.texts && !r.counts.external;
  const more = r && Math.max(r.counts.titles, r.counts.texts, r.counts.external) > limit && limit < 200;

  return (
    <div className="wrap page search">
      <header className="page-head"><h1>ძიება</h1></header>
      <SearchForm initial={q}>
        {!r && (
          <div className="empty">
            <p>{q ? "ჩაწერეთ სულ ცოტა ორი ასო." : "გახსოვთ მხოლოდ ერთი სტრიქონი? ჩაწერეთ, რაც გახსოვთ."}</p>
            <ul className="suggest">
              {["მერანი", "მთაწმინდა", "ვაჟა-ფშაველა", "სულიკო"].map((x) => (
                <li key={x}><Link className="btn" href={`/search?q=${encodeURIComponent(x)}`}>{x}</Link></li>
              ))}
            </ul>
          </div>
        )}
        {none && (
          <div className="empty">
            <p>„{q}“ ვერ მოიძებნა. სცადეთ ნაკლები სიტყვა ან სიტყვის ფუძე, მაგალითად „მთა“ და არა „მთებისა“.</p>
            <Link href="/authors" className="btn">ავტორების სია</Link>
          </div>
        )}
        {r && r.authors.length > 0 && (
          <section>
            <h2>ავტორები</h2>
            <ul className="rows">
              {r.authors.map((a) => (
                <li key={a.slug}>
                  <Link href={`/authors/${a.slug}`} className="row">
                    <span className="row-title"><Marked text={a.name} words={words} /></span>
                    <span className="row-meta">{lifespan(a)}</span>
                    <span className="row-end">{a.workCount ? `${a.workCount} ტექსტი` : "მხოლოდ სათაურები"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {r && r.titles.length > 0 && (
          <section><h2>სათაურში <span className="tally">{num(r.counts.titles)}</span></h2><Hits hits={r.titles} words={words} /></section>
        )}
        {r && r.texts.length > 0 && (
          <section><h2>ტექსტში <span className="tally">{num(r.counts.texts)}</span></h2><Hits hits={r.texts} words={words} /></section>
        )}
        {r && r.external.length > 0 && (
          <section>
            <h2>სათაურები, ტექსტის გარეშე <span className="tally">{num(r.counts.external)}</span></h2>
            <ul className="rows">
              {r.external.map((x) => (
                <li key={x.href}>
                  <Link href={x.href} className="row" prefetch={false}>
                    <span className="row-title"><Marked text={x.title} words={words} /></span>
                    <span className="row-end">{x.authorName}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {more && <p><Link className="btn" scroll={false} href={`/search?q=${encodeURIComponent(q)}&n=${limit + 60}`}>მეტი შედეგი</Link></p>}
      </SearchForm>
    </div>
  );
}
