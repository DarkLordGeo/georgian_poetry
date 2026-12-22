# Content migration from poetry.ge

Input: a snapshot folder (`POETRY_SRC`, default `/home/claude/src`) holding `authors.json` (all source accounts),
`index.json` (library authors and their work lists) and the page cache. Needs Python 3, curl and beautifulsoup4 (verify only).

1. `python3 fetch_works.py <author> ...` - download work pages of public-domain authors (4 at a time, cached)
2. `python3 fetch_rights.py` - dates and introductions from Wikidata and ka.wikipedia
3. `python3 build.py` - write everything in `content/`; stops if the totals do not reconcile
4. `python3 verify.py 60` - static checks and a comparison with 60 random live pages

Reviewed by hand: `exclusions.json` (works by other people, unclear rights), `identity.json` (author matches and date
corrections), `duplicates.json` (which copy to keep), `periods.json` (literary period and its basis).
`extract.py` turns a page into text and changes nothing but the markup.
