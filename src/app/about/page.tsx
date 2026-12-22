import type { Metadata } from "next";
import { getInventory } from "@/lib/archive";
import { site } from "@/lib/site";
import { num } from "@/lib/text";

export const metadata: Metadata = {
  title: "არქივის შესახებ",
  description: "რა ქვეყნდება არქივში, რატომ და საიდან: უფლებები, წყაროები და გადმოტანილი ტექსტების აღრიცხვა.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  const inv = getInventory();
  const t = inv?.totals;
  return (
    <div className="wrap page">
      <header className="page-head"><h1>არქივის შესახებ</h1></header>
      <div className="spread">
        <div className="margin-col" />
        <div className="main-col bio">
          <p>
            აქ თავმოყრილია ქართველი კლასიკოსების ლექსები, პოემები, მოთხრობები და წერილები. ტექსტები გადმოტანილია
            საიტიდან <a href={site.source.url}>{site.source.name}</a>, ორიგინალის მართლწერით. ყოველ გვერდზე მითითებულია პირველწყარო.
          </p>
          <h2>რატომ არ არის აქ ყველა ავტორი</h2>
          <p>
            საქართველოს კანონით საავტორო უფლება მოქმედებს ავტორის სიცოცხლეში და გარდაცვალებიდან 70 წლის განმავლობაში.
            სრული ტექსტი ქვეყნდება მხოლოდ მაშინ, როცა ეს ვადა გასულია და გარდაცვალების წელი დადასტურებულია. დანარჩენი
            ავტორების გვერდებზე არის მხოლოდ სათაურები და პირველწყაროს ბმულები. კანონი: <a href="https://matsne.gov.ge/ka/document/view/16198" rel="noopener">საავტორო და მომიჯნავე უფლებების შესახებ</a>.
          </p>
          {t && inv && (
            <>
              <h2>აღრიცხვა</h2>
              <table className="ledger">
                <tbody>
                  <tr><th scope="row">წყაროზე აღრიცხული ნაწარმოები</th><td>{num(t.sourceWorks)}</td></tr>
                  <tr><th scope="row">სრულად გადმოტანილი</th><td>{num(t.migrated)}</td></tr>
                  <tr><th scope="row">მხოლოდ სათაური და ბმული</th><td>{num(t.bibliographicOnly)}</td></tr>
                  <tr><th scope="row">მომხმარებლების ნაწერები, არ გადმოგვიტანია</th><td>{num(inv.userAccounts.works)}</td></tr>
                  <tr><th scope="row">სხვისი ტექსტი კლასიკოსის გვერდზე, არ გადმოგვიტანია</th><td>{num(t.excluded - inv.userAccounts.works)}</td></tr>
                  <tr><th scope="row">გამეორებული ტექსტი</th><td>{num(t.duplicates)}</td></tr>
                  <tr><th scope="row">ტექსტი წყაროზე მიუწვდომელია</th><td>{num(t.inaccessible)}</td></tr>
                </tbody>
              </table>
            </>
          )}
          <h2>ბიოგრაფიები</h2>
          <p>ბიოგრაფიული ცნობები აღებულია ქართული ვიკიპედიიდან და ვრცელდება CC BY-SA 4.0 ლიცენზიით. ბმული ყოველ ცნობას ახლავს.</p>
        </div>
      </div>
    </div>
  );
}
