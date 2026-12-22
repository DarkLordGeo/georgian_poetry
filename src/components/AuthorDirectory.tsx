"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ALPHABET, PERIODS, PERIOD_ORDER, fold } from "@/lib/text";
import type { Period } from "@/lib/types";

export interface DirectoryAuthor {
  slug: string;
  name: string;
  dates: string;
  period: Period | null;
  works: number;
}

export function AuthorDirectory({ authors }: { authors: DirectoryAuthor[] }) {
  const [query, setQuery] = useState("");
  const [period, setPeriod] = useState<Period | "">("");
  const [openOnly, setOpenOnly] = useState(false);

  const groups = useMemo(() => {
    const q = fold(query);
    const map = new Map<string, DirectoryAuthor[]>();
    for (const a of authors) {
      if (q && !fold(a.name).includes(q) && !a.slug.replace(/-/g, " ").includes(q)) continue;
      if (period && a.period !== period) continue;
      if (openOnly && !a.works) continue;
      const letter = a.name[0]!;
      map.set(letter, [...(map.get(letter) ?? []), a]);
    }
    return map;
  }, [authors, query, period, openOnly]);
  const shown = [...groups.values()].reduce((n, g) => n + g.length, 0);
  const periods = PERIOD_ORDER.filter((p) => authors.some((a) => a.period === p));

  function reset() {
    setQuery("");
    setPeriod("");
    setOpenOnly(false);
  }

  return (
    <>
      <form className="filters" role="search" onSubmit={(e) => e.preventDefault()}>
        <label className="field grow">
          <span>სახელით</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
        </label>
        <label className="field">
          <span>ეპოქით</span>
          <select value={period} onChange={(e) => setPeriod(e.target.value as Period | "")}>
            <option value="">ყველა</option>
            {periods.map((p) => <option key={p} value={p}>{PERIODS[p].name}</option>)}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} />
          <span>მხოლოდ სრული ტექსტებით</span>
        </label>
      </form>
      <nav className="letters" aria-label="ანბანი">
        {ALPHABET.map((l) =>
          groups.has(l) ? <a key={l} href={`#${l}`}>{l}</a> : <span key={l} aria-hidden="true">{l}</span>,
        )}
      </nav>
      <p className="count" role="status">{shown} ავტორი</p>
      {shown === 0 && (
        <div className="empty">
          <p>ასეთი ავტორი ვერ მოიძებნა. შეამოწმეთ სახელი ან მოხსენით ფილტრები.</p>
          <button type="button" className="btn" onClick={reset}>ფილტრების მოხსნა</button>
        </div>
      )}
      {[...groups].map(([letter, list]) => (
        <section key={letter} id={letter} className="letter-group" aria-label={letter}>
          <h2 className="big-letter">{letter}</h2>
          <ul className="rows">
            {list.map((a) => (
              <li key={a.slug}>
                <Link href={`/authors/${a.slug}`} className="row">
                  <span className="row-title">{a.name}</span>
                  <span className="row-meta">{a.dates}</span>
                  <span className="row-end">{a.works ? `${a.works} ტექსტი` : "მხოლოდ სათაურები"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
