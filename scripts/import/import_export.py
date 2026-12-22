"""Imports works from a Poetry.ge export, but only for authors listed in the permissions file."""
import csv, hashlib, html, json, os, re, sys
from collections import Counter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'content')
GENRES = {'poems': 'poem', 'prose': 'prose', 'play': 'play', 'childish': 'children', 'letter': 'letter', 'essay': 'essay',
          'publication': 'publicism', 'comic': 'humor', 'creation': 'other', 'translation': 'translation',
          'პოეზია': 'poem', 'პროზა': 'prose', 'დრამატურგია': 'play', 'საბავშვო': 'children', 'პირადი წერილები': 'letter',
          'ესსე': 'essay', 'პუბლიცისტიკა': 'publicism', 'იუმორისტული': 'humor', 'სხვა': 'other', 'თარგმანი': 'translation'}
BASES = {'terms', 'written', 'heir', 'contract', 'own'}


def rows(path):
    with open(path, encoding='utf-8-sig', newline='') as f:
        if path.endswith('.jsonl'): return [json.loads(l) for l in f if l.strip()]
        if path.endswith('.json'): return json.load(f)
        csv.field_size_limit(10**9)
        return list(csv.DictReader(f))


def load(name, default):
    p = os.path.join(ROOT, name)
    return json.load(open(p, encoding='utf-8')) if os.path.exists(p) else default


def save(name, data):
    with open(os.path.join(ROOT, name), 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)


def clean(text):
    """Line endings and markup only; the words are never touched."""
    text = text.replace('\r\n', '\n').replace('\r', '\n')
    if re.search(r'<(br|p|div|span|strong|em|b|i)\b[^>]*>', text, re.I):
        text = re.sub(r'<br\s*/?>\n?', '\n', text, flags=re.I)
        text = re.sub(r'</p>\s*', '\n\n', text, flags=re.I)
        text = html.unescape(re.sub(r'</?(p|div|span|strong|em|b|i|a|u)\b[^>]*>', '', text, flags=re.I))
    return re.sub(r'\A(?:[ \t]*\n)+|\s+\Z', '', '\n'.join(l.rstrip() for l in text.split('\n')))


def main():
    export, permissions = rows(sys.argv[1]), rows(sys.argv[2])
    write = '--write' in sys.argv
    allowed = {}
    for p in permissions:
        if not p.get('basis'): continue  # not granted yet
        if p.get('basis') not in BASES or not p.get('granted_by') or not p.get('date'):
            sys.exit(f"permissions: {p.get('author_path')} needs a basis ({', '.join(sorted(BASES))}), granted_by and date")
        allowed[p['author_path'].rstrip('/').lower()] = p
    authors = {a['slug']: a for a in load('authors.json', [])}
    out, report, works, added = Counter(), [], {}, Counter()

    for r in export:
        path = r['author_path'].rstrip('/')
        slug = path.rsplit('/', 1)[1].lower()
        grant = allowed.get(path.lower())
        genre = GENRES.get((r.get('genre') or '').strip())
        text = clean(r.get('text') or '')
        reason = None
        if not grant: reason = 'no permission recorded'
        elif str(r.get('published', '1')).strip() in ('0', 'false'): reason = 'not published on the source'
        elif r.get('sharing') == 'contact' and not grant.get('covers_contact_only'): reason = 'author asks to be contacted first'
        elif genre == 'translation': reason = "translation: needs the original author's permission too"
        elif not genre: reason = f"unknown genre {r.get('genre')!r}"
        elif not text: reason = 'no text'
        elif slug in authors and authors[slug]['sourceUrl'] != 'https://poetry.ge' + path: reason = 'address clashes with another author'
        if not reason:
            if slug not in works: works[slug] = load(f'works/{slug}.json', [])
            sha = hashlib.sha256(text.encode()).hexdigest()
            if any(w['sha256'] == sha for w in works[slug]): reason = 'duplicate'
        if reason:
            out[reason] += 1
            report.append([r.get('work_path'), reason])
            continue
        base = re.sub(r'^[0-9a-z]+[.-]', '', r['work_path'].rsplit('/', 1)[1]).removesuffix('.htm').lower()
        base = re.sub(r'[^a-z0-9-]+', '-', base).strip('-') or 'work'
        taken, name, n = {w['slug'] for w in works[slug]}, base, 2
        while name in taken: name, n = f'{base}-{n}', n + 1
        works[slug].append({'slug': name, 'title': r['title'].strip(), 'genre': genre, 'text': text,
                            'sourceUrl': 'https://poetry.ge' + r['work_path'], 'sha256': sha})
        added[slug] += 1
        out['imported'] += 1
        authors.setdefault(slug, {'slug': slug, 'name': r['author_name'].strip(), 'roles': [], 'birthYear': None, 'deathYear': None,
                                  'status': 'licensed', 'period': None, 'bio': None, 'bioSource': None,
                                  'sourceUrl': 'https://poetry.ge' + path, 'dateSource': None, 'workCount': 0, 'catalogCount': 0})

    print(json.dumps(out, ensure_ascii=False, indent=1))
    if not write:
        print('Dry run. Add --write to save.')
        return
    inv = load('inventory.json', {})
    for slug, n in added.items():
        a = authors[slug]
        if a['status'] != 'public-domain': a['status'] = 'licensed'
        a['workCount'] = len(works[slug])
        inv['totals']['migrated'] += n
        inv['totals']['bibliographicOnly' if a['sourceUrl'].startswith('https://poetry.ge/poets/') else 'excluded'] -= n
        if '/poets/' not in a['sourceUrl']: inv['userAccounts']['works'] -= n
        save(f'works/{slug}.json', works[slug])
    save('authors.json', sorted(authors.values(), key=lambda a: a['name']))
    save('inventory.json', inv)
    with open('import-report.csv', 'w', encoding='utf-8', newline='') as f:
        csv.writer(f).writerows([['work_path', 'reason'], *report])


if __name__ == '__main__':
    main()
