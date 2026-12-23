import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd, breadcrumbs } from "@/components/JsonLd";
import { TitleList, type TitleGroup } from "@/components/TitleList";
import { getAuthor, getAuthors, getCatalog, getNote, getOpenAuthors, getWorks } from "@/lib/archive";
import { site } from "@/lib/site";
import { GENRES, GENRE_ORDER, PERIODS, excerpt, lifespan, workHref } from "@/lib/text";

type Props = { params: Promise<{ author: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => getAuthors().map((a) => ({ author: a.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = getAuthor((await params).author);
  if (!a) return {};
  const years = lifespan(a);
  const description = a.bio ? excerpt(a.bio) : `${a.name}${years ? ` (${years})` : ""}: ნაწარმოებების სია.`;
  const canonical = `/authors/${a.slug}`;
  return {
    title: years ? `${a.name} (${years})` : a.name,
    description,
    alternates: { canonical },
    openGraph: { type: "profile", title: a.name, description, url: canonical, images: ["/og.png"] },
  };
}

export default async function AuthorPage({ params }: Props) {
  const a = getAuthor((await params).author);
  if (!a) notFound();
  const open = a.workCount > 0;
  const items = open
    ? getWorks(a.slug).map((w) => ({ genre: w.genre, title: w.title, href: workHref(a.slug, w.slug), note: getNote(a.slug, w) }))
    : getCatalog(a.slug).map((c) => ({ genre: c.genre, title: c.title, href: workHref(a.slug, c.slug), note: undefined }));
  const groups: TitleGroup[] = GENRE_ORDER.map((g) => ({
    id: g, name: GENRES[g].many, items: items.filter((i) => i.genre === g),
  })).filter((g) => g.items.length);
  const related = a.period
    ? getOpenAuthors()
        .filter((b) => b.period === a.period && b.slug !== a.slug)
        .sort((x, y) => Math.abs((x.birthYear ?? 0) - (a.birthYear ?? 0)) - Math.abs((y.birthYear ?? 0) - (a.birthYear ?? 0)))
        .slice(0, 6)
    : [];
  const person = {
    "@type": "Person", "@id": `${site.url}/authors/${a.slug}#person`, name: a.name, url: `${site.url}/authors/${a.slug}`,
    ...(a.roles.length && { jobTitle: a.roles }), ...(a.bioSource && { sameAs: a.bioSource.url }),
    ...(a.birthYear && { birthDate: String(a.birthYear) }), ...(a.deathYear && { deathDate: String(a.deathYear) }),
  };

  return (
    <div className="wrap page">
      <JsonLd data={[person, breadcrumbs(["ავტორები", "/authors"], [a.name, `/authors/${a.slug}`])]} />
      <header className="page-head">
        <h1>{a.name}</h1>
        {lifespan(a) && <p className="dates">{lifespan(a)}</p>}
      </header>
      <div className="spread">
        <aside className="margin-col facts">
          <dl>
            {a.roles.length > 0 && <div><dt>საქმიანობა</dt><dd>{a.roles.join(", ")}</dd></div>}
            {a.period && <div><dt>ეპოქა</dt><dd><Link href={`/works?period=${a.period}`}>{PERIODS[a.period].name}</Link></dd></div>}
            <div><dt>წყარო</dt><dd><a href={a.sourceUrl} rel="noopener">{site.source.name}</a></dd></div>
          </dl>
        </aside>
        <div className="main-col">
          {a.bio && (
            <div className="bio">
              {a.bio.split("\n\n").map((p, i) => <p key={i}>{p}</p>)}
              {a.bioSource && (
                <p className="muted small">
                  ბიოგრაფია: <a href={a.bioSource.url} rel="noopener">{a.bioSource.name}</a>, {a.bioSource.license}
                </p>
              )}
            </div>
          )}
          <h2 className="works-head">ნაწარმოებები</h2>
          {!open && items.length > 0 && (
            <p className="notice">
              ამ ავტორის ტექსტები აქ არ ქვეყნდება: საავტორო უფლება მოქმედებს ან მისი ვადის გასვლა ვერ დადასტურდა.
              სათაურების სია სრულია, ტექსტები დაემატება ნებართვის მიღების შემდეგ.
            </p>
          )}
          <TitleList groups={groups} />
          {related.length > 0 && (
            <section className="related">
              <h2>ამავე ეპოქის ავტორები</h2>
              <ul className="names">
                {related.map((b) => (
                  <li key={b.slug}><Link href={`/authors/${b.slug}`}>{b.name}</Link> <span className="muted">{lifespan(b)}</span></li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
