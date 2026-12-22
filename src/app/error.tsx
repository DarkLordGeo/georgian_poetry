"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap page">
      <header className="page-head"><h1>გვერდი ვერ ჩაიტვირთა</h1></header>
      <div className="empty">
        <p>სცადეთ თავიდან. თუ არ გამოვიდა, დაბრუნდით ცოტა ხანში.</p>
        <button type="button" className="btn btn-solid" onClick={reset}>თავიდან ცდა</button>
      </div>
    </div>
  );
}
