import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Nav } from "@/components/Nav";
import { ThemeToggle } from "@/components/ThemeToggle";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
  openGraph: { type: "website", locale: "ka_GE", siteName: site.name, images: ["/og.png"] },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large" },
};
export const viewport: Viewport = { themeColor: "#17181a", viewportFit: "cover" };

// Runs before first paint: a saved choice wins, then the system setting; without JS the page is dark.
const themeScript = `(function(){var t;try{t=localStorage.getItem("theme")}catch(e){}
if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";
document.documentElement.dataset.theme=t;
if(t==="light"){var m=document.querySelector('meta[name="theme-color"]');if(m)m.content="#f1f3f4"}})()`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ka" data-theme="dark" suppressHydrationWarning>
      <head>
        <link rel="preload" href="/fonts/noto-serif-georgian-core.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/firago-georgian-400.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <a className="skip" href="#main">ტექსტზე გადასვლა</a>
        <header className="masthead">
          <div className="wrap masthead-in">
            <Link href="/" className="wordmark">{site.name}</Link>
            <Nav />
            <ThemeToggle />
          </div>
        </header>
        <main id="main" tabIndex={-1}>{children}</main>
        <footer className="footer">
          <div className="wrap footer-in">
            <p>
              ტექსტების წყარო: <a href={site.source.url}>{site.source.name}</a>. სრულად ქვეყნდება მხოლოდ
              ნაწარმოებები, რომელთა საავტორო უფლების ვადა გასულია.
            </p>
            <p><Link href="/about">უფლებები და წყაროები</Link></p>
            <p><Link href="/random" prefetch={false}>შემთხვევითი ლექსი</Link></p>
          </div>
        </footer>
      </body>
    </html>
  );
}
