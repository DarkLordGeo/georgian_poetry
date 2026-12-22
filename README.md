# ქართული პოეზია

An open archive of Georgian classics: full texts by authors whose copyright has expired, and titles with source links for everyone else. Content comes from [poetry.ge](https://poetry.ge).

Next.js (App Router) and TypeScript, plain CSS with design tokens, no database and no paid services.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

| Path | What it is |
|---|---|
| `content/authors.json` | Authors, dates, rights status, biography and its source |
| `content/works/` | Full texts, one file per public-domain author |
| `content/catalog/` | Titles and source links for authors still in copyright |
| `content/inventory.json` | What was migrated, excluded or duplicated, and why |
| `scripts/migrate/` | Scripts that produced and verified the content |
| `src/lib/archive.ts` | All content access and search |
| `src/lib/site.ts` | Site name, description and URL |
| `src/lib/featured.ts` | Poems that rotate on the home page |
| `src/app/globals.css` | Design tokens, themes and layout |

Set `NEXT_PUBLIC_SITE_URL` when you attach a custom domain, so canonical links and the sitemap use it. On Vercel the production domain is picked up automatically.

## Rights

Georgian law protects a work for the author's life plus 70 years. A text is published only when the author's death year is confirmed and that term has passed. Biographies are from Georgian Wikipedia, CC BY-SA 4.0. Fonts are Noto Serif Georgian and FiraGO, SIL OFL 1.1.
