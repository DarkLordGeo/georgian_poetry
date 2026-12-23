import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { JsonLd, breadcrumbs } from "@/components/JsonLd";
import { WorkActions } from "@/components/WorkActions";
import { getAuthor, getCatalog, getCatalogEntry, getNote, getOpenAuthors, getWork, getWorks } from "@/lib/archive";
import { site } from "@/lib/site";
import type { Author, CatalogEntry } from "@/lib/types";
import { GENRES, PERIODS, excerpt, isVerse, lifespan, paragraphs, stanzas, workHref } from "@/lib/text";

type Props = { params: Promise<{ author: string; work: string }> };

// Published works are built ahead; title-only pages are rendered on first visit and then cached.
export const revalidate = 86400;
export const generateStaticParams = () =>
  getOpenAuthors().flatMap((a) => getWorks(a.slug).map((w) => ({ author: a.slug, work: w.slug })));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { author, work } = await params;
  const a = getAuthor(author);
  const w = getWork(author, work);
  const entry = !w && a ? getCatalogEntry(author, work) : undefined;
  if (a && entry) {
    return {
      title: `${entry.title}, ${a.name}`,
      description: `${a.name}, „${entry.title}“ (${GENRES[entry.genre].one}). ტექსტი ჯერ არ არის გამოქვეყნებული.`,
      robots: { index: false, follow: true },
    };
  }
  if (!a || !w) return {};
  const canonical = workHref(author, work);
  const description = excerpt(w.text);
  const note = getNote(author, w);
  const title = `${w.title}${note ? ` („${note}“)` : ""}, ${a.name}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { type: "article", title, description, url: canonical, images: ["/og.png"] },
  };
}

export default async function WorkPage({ params }: Props) {
  const { author, work } = await params;
  const a = getAuthor(author);
  const w = getWork(author, work);
  if (!a) notFound();
  if (!w) {
    const entry = getCatalogEntry(author, work);
    if (!entry) notFound();
    return <TitleOnly a={a} entry={entry} />;
  }
  const verse = isVerse(w.genre, w.text);
  const siblings = getWorks(author).filter((x) => x.genre === w.genre);
  const i = siblings.indexOf(w);
  const prev = siblings[i - 1];
  const next = siblings[i + 1];
  // A fixed step through the author's list gives each page its own neighbours, the same on every build.
  const step = Math.max(1, Math.floor(siblings.length / 6));
  const more = Array.from({ length: 5 }, (_, k) => siblings[(i + (k + 1) * step + 1) % siblings.length]!)
    .filter((x, k, all) => x !== w && x !== prev && x !== next && all.indexOf(x) === k);
  const creativeWork = {
    "@type": "CreativeWork", name: w.title, inLanguage: "ka", genre: GENRES[w.genre].one,
    author: { "@type": "Person", "@id": `${site.url}/authors/${a.slug}#person`, name: a.name, url: `${site.url}/authors/${a.slug}` },
    url: site.url + workHref(author, work), isBasedOn: w.sourceUrl,
  };

  return (
    <article className="wrap page work">
      <JsonLd data={[creativeWork, breadcrumbs(["ავტორები", "/authors"], [a.name, `/authors/${a.slug}`], [w.title, workHref(author, work)])]} />
      <div className="spread">
        <div className="margin-col work-by">
          <p className="lead-author"><Link href={`/authors/${a.slug}`}>{a.name}</Link></p>
          <p className="muted">{lifespan(a)}</p>
        </div>
        <div className="main-col">
          <h1 className={w.title.length > 40 ? "work-title long" : "work-title"}>{w.title}</h1>
          <div className={verse ? "verse" : "prose"} data-text="">
            {verse
              ? stanzas(w.text).map((s, k) => (
                  <p key={k}>
                    {s.map((l, n) => <span key={n} data-line={k > 0 && n === 0 ? "gap" : ""} className="line">{l}</span>)}
                  </p>
                ))
              : paragraphs(w.text).map((run, k) => (
                  <p key={k}>
                    {run.map((l, n) => <Fragment key={n}>{n > 0 && " "}<span data-line={l.gap ? "gap" : ""}>{l.text}</span></Fragment>)}
                  </p>
                ))}
          </div>
          <WorkActions title={w.title} author={a.name} copyLabel={w.genre === "poem" ? "ლექსის კოპირება" : "ტექსტის კოპირება"} />
          <dl className="colophon">
            <div><dt>ჟანრი</dt><dd><Link href={`/works?genre=${w.genre}`}>{GENRES[w.genre].one}</Link></dd></div>
            {a.period && <div><dt>ეპოქა</dt><dd><Link href={`/works?period=${a.period}`}>{PERIODS[a.period].name}</Link></dd></div>}
            {a.status === "licensed" && <div><dt>უფლება</dt><dd>ქვეყნდება უფლების მფლობელის ნებართვით</dd></div>}
            <div><dt>წყარო</dt><dd><a href={w.sourceUrl} rel="noopener">{site.source.name}</a></dd></div>
          </dl>
          {(prev || next) && (
            <nav className="prev-next" aria-label="წინა და შემდეგი">
              {prev ? <Link href={workHref(author, prev.slug)} rel="prev"><span>წინა</span>{prev.title}</Link> : <i />}
              {next ? <Link href={workHref(author, next.slug)} rel="next"><span>შემდეგი</span>{next.title}</Link> : <i />}
            </nav>
          )}
          {more.length > 0 && (
            <section className="related">
              <h2>{a.name}: სხვა ტექსტები</h2>
              <ul className="titles">
                {more.map((x) => <li key={x.slug}><Link href={workHref(author, x.slug)}>{x.title}</Link></li>)}
              </ul>
            </section>
          )}
        </div>
      </div>
    </article>
  );
}

function TitleOnly({ a, entry }: { a: Author; entry: CatalogEntry }) {
  const list = getCatalog(a.slug).filter((c) => c.genre === entry.genre);
  const i = list.indexOf(entry);
  const prev = list[i - 1];
  const next = list[i + 1];
  return (
    <article className="wrap page work">
      <div className="spread">
        <div className="margin-col work-by">
          <p className="lead-author"><Link href={`/authors/${a.slug}`}>{a.name}</Link></p>
          <p className="muted">{lifespan(a)}</p>
        </div>
        <div className="main-col">
          <h1 className={entry.title.length > 40 ? "work-title long" : "work-title"}>{entry.title}</h1>
          <p className="notice">
            ამ ნაწარმოების ტექსტი აქ ჯერ არ ქვეყნდება: საჭიროა ავტორის ან უფლებამონაცვლის ნებართვა.
          </p>
          <dl className="colophon">
            <div><dt>ჟანრი</dt><dd>{GENRES[entry.genre].one}</dd></div>
            <div><dt>ავტორი</dt><dd><Link href={`/authors/${a.slug}`}>{a.name}</Link></dd></div>
          </dl>
          {(prev || next) && (
            <nav className="prev-next" aria-label="წინა და შემდეგი">
              {prev ? <Link href={workHref(a.slug, prev.slug)} rel="prev" prefetch={false}><span>წინა</span>{prev.title}</Link> : <i />}
              {next ? <Link href={workHref(a.slug, next.slug)} rel="next" prefetch={false}><span>შემდეგი</span>{next.title}</Link> : <i />}
            </nav>
          )}
        </div>
      </div>
    </article>
  );
}
