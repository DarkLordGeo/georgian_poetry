import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { getAllRefs, getAuthor, getAuthors, getOpenAuthors, getWork } from "@/lib/archive";
import { FEATURED } from "@/lib/featured";
import { site } from "@/lib/site";
import { ALPHABET, GENRES, GENRE_ORDER, PERIODS, PERIOD_ORDER, lifespan, num, stanzas, workHref } from "@/lib/text";

export const revalidate = 3600;
export const metadata: Metadata = { alternates: { canonical: "/" } };

function featured() {
  return FEATURED.flatMap(([author, slug]) => {
    const work = getWork(author, slug);
    const by = getAuthor(author);
    return work && by ? [{ work, by, href: workHref(author, slug) }] : [];
  });
}

export default function Home() {
  const picks = featured();
  const day = Math.floor((Date.now() + 4 * 3600_000) / 86_400_000); // the day in Tbilisi
  const at = picks.length ? day % picks.length : 0;
  const lead = picks[at];
  const rest = picks.length ? Array.from({ length: Math.min(6, picks.length - 1) }, (_, i) => picks[(at + i + 1) % picks.length]!) : [];
  const opening = lead ? stanzas(lead.work.text)[0]!.slice(0, 8) : [];
  const authors = getOpenAuthors();
  const refs = getAllRefs();
  const letters = new Set(getAuthors().map((a) => a.name[0]));

  return (
    <>
      <JsonLd
        data={{
          "@type": "WebSite", name: site.name, description: site.description, url: site.url, inLanguage: "ka",
          potentialAction: {
            "@type": "SearchAction",
            target: { "@type": "EntryPoint", urlTemplate: `${site.url}/search?q={search_term_string}` },
            "query-input": "required name=search_term_string",
          },
        }}
      />
      <h1 className="sr-only">{site.name}: {site.tagline}</h1>
      {lead && (
        <section className="lead" aria-label="დღის ლექსი">
          <div className="wrap spread">
            <div className="margin-col">
              <p className="lead-author"><Link href={`/authors/${lead.by.slug}`}>{lead.by.name}</Link></p>
              <p className="muted">{lifespan(lead.by)}</p>
            </div>
            <div className="main-col">
              <h2 className="lead-title"><Link href={lead.href}>{lead.work.title}</Link></h2>
              <p className="lead-verse">
                {opening.map((l, i) => <span key={i} className="line">{l}</span>)}
              </p>
              <p><Link href={lead.href} className="btn btn-solid">წაიკითხეთ სრულად</Link></p>
            </div>
          </div>
        </section>
      )}

      <section className="band">
        <div className="wrap">
          <h2>ავტორები ანბანით</h2>
          <nav className="alphabet" aria-label="ავტორები ანბანით">
            {ALPHABET.map((l) =>
              letters.has(l) ? <Link key={l} href={`/authors#${l}`}>{l}</Link> : <span key={l} aria-hidden="true">{l}</span>,
            )}
          </nav>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <h2>ეპოქები</h2>
          <div className="periods">
            {PERIOD_ORDER.map((p) => {
              const list = authors.filter((a) => a.period === p).sort((a, b) => (a.birthYear ?? 0) - (b.birthYear ?? 0));
              if (!list.length) return null;
              return (
                <div key={p} className="spread period">
                  <div className="margin-col">
                    <h3><Link href={`/works?period=${p}`}>{PERIODS[p].name}</Link></h3>
                    <p className="muted">{PERIODS[p].span}</p>
                  </div>
                  <ul className="main-col names">
                    {list.map((a) => (
                      <li key={a.slug}><Link href={`/authors/${a.slug}`}>{a.name}</Link> <span className="muted">{lifespan(a)}</span></li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <h2>რჩეული ლექსები</h2>
          <ul className="picks">
            {rest.map(({ work, by, href }) => (
              <li key={href}>
                <h3><Link href={href}>{work.title}</Link></h3>
                <p className="pick-verse">
                  {stanzas(work.text).flat().slice(0, 4).map((l, i) => <span key={i} className="line">{l}</span>)}
                </p>
                <p><Link href={`/authors/${by.slug}`} className="quiet">{by.name}</Link></p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <h2>ჟანრები</h2>
          <ul className="rows">
            {GENRE_ORDER.map((g) => {
              const n = refs.filter((r) => r.genre === g).length;
              return n ? (
                <li key={g}>
                  <Link href={`/works?genre=${g}`} className="row">
                    <span className="row-title">{GENRES[g].many}</span>
                    <span className="row-end">{num(n)} ტექსტი</span>
                  </Link>
                </li>
              ) : null;
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
