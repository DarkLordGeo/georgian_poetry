import type { Metadata } from "next";
import { AuthorDirectory } from "@/components/AuthorDirectory";
import { getAuthors } from "@/lib/archive";
import { lifespan } from "@/lib/text";

export const metadata: Metadata = {
  title: "ავტორები",
  description: "ქართველი პოეტებისა და მწერლების ანბანური საძიებელი, ცხოვრების წლებითა და ნაწარმოებებით.",
  alternates: { canonical: "/authors" },
};

export default function AuthorsPage() {
  const authors = getAuthors().map((a) => ({
    slug: a.slug, name: a.name, dates: lifespan(a), period: a.period, works: a.workCount,
  }));
  return (
    <div className="wrap page">
      <header className="page-head"><h1>ავტორები</h1></header>
      <AuthorDirectory authors={authors} />
    </div>
  );
}
