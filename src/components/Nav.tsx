"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/authors", label: "ავტორები" },
  { href: "/works", label: "ნაწარმოებები" },
  { href: "/search", label: "ძიება" },
  { href: "/about", label: "არქივი" },
];

export function Nav() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="მთავარი">
      {LINKS.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={path === l.href ? "page" : path.startsWith(l.href + "/") ? "true" : undefined}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
