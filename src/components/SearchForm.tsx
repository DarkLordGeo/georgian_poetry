"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";

/** A plain GET form that also searches as you type. Results are rendered on the server. */
export function SearchForm({ initial, children }: { initial: string; children: ReactNode }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [pending, start] = useTransition();
  const last = useRef(initial);
  const input = useRef<HTMLInputElement>(null);

  function go(q: string) {
    const next = q.trim();
    if (next === last.current) return;
    last.current = next;
    start(() => router.replace(next ? `/search?q=${encodeURIComponent(next)}` : "/search", { scroll: false }));
  }
  // Follow back/forward and suggestion links, but never overwrite what is being typed.
  useEffect(() => {
    if (initial !== last.current) {
      last.current = initial;
      setValue(initial);
    }
  }, [initial]);
  useEffect(() => {
    const t = setTimeout(() => go(value), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <>
      <form
        action="/search"
        role="search"
        className="search-form"
        onSubmit={(e) => {
          e.preventDefault();
          go(value);
          input.current?.blur();
        }}
      >
        <label htmlFor="q">სათაური, ავტორი ან სტრიქონი</label>
        <div className="search-line">
          <input
            ref={input} id="q" name="q" type="search" value={value} maxLength={100}
            onChange={(e) => setValue(e.target.value)} autoComplete="off" enterKeyHint="search"
          />
          <button type="submit" className="btn btn-solid">ძიება</button>
        </div>
      </form>
      <div className="results" aria-busy={pending}>
        <p className="searching" role="status">{pending ? "იძებნება…" : ""}</p>
        {children}
      </div>
    </>
  );
}
