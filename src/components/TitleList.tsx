"use client";
import Link from "next/link";
import { useState } from "react";
import { fold } from "@/lib/text";

export interface TitleItem {
  title: string;
  href: string;
  note?: string;
}
export interface TitleGroup {
  id: string;
  name: string;
  items: TitleItem[];
}

/** An author's works by genre, with a title filter once the list is long enough to need one. */
export function TitleList({ groups, external = false }: { groups: TitleGroup[]; external?: boolean }) {
  const [query, setQuery] = useState("");
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const q = fold(query);
  const visible = groups
    .map((g) => ({ ...g, items: q ? g.items.filter((i) => fold(i.title).includes(q)) : g.items }))
    .filter((g) => g.items.length);

  return (
    <>
      {total > 24 && (
        <div className="filters">
          <label className="field grow">
            <span>სათაურით</span>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
          </label>
        </div>
      )}
      {visible.length === 0 && <p className="empty" role="status">ასეთი სათაური ამ სიაში არ არის.</p>}
      {visible.map((g) => (
        <section key={g.id} className="genre-group">
          <h3>{g.name} <span className="tally">{g.items.length}</span></h3>
          <ul className="titles">
            {g.items.map((i) => (
              <li key={i.href}>
                {external ? (
                  <a href={i.href} rel="noopener">{i.title}</a>
                ) : (
                  <Link href={i.href} prefetch={false}>{i.title}{i.note && <span className="note">{i.note}</span>}</Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
