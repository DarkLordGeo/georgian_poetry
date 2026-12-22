import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "გვერდი ვერ მოიძებნა", description: "ასეთი გვერდი არქივში არ არის." };

export default function NotFound() {
  return (
    <div className="wrap page">
      <header className="page-head"><h1>გვერდი ვერ მოიძებნა</h1></header>
      <div className="empty">
        <p>შესაძლოა, ბმული შეიცვალა. ტექსტს სათაურით ან ერთი სტრიქონითაც იპოვით.</p>
        <Link href="/search" className="btn btn-solid">ძიება</Link>
      </div>
    </div>
  );
}
