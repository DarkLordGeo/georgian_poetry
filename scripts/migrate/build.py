"""Builds everything under content/ from the raw snapshot, the rights data and the review files in this folder."""
import json, re, csv, hashlib, unicodedata, datetime, os, glob
from common import *
from extract import extract
J = lambda p, d=None: json.load(open(p, encoding='utf-8')) if os.path.exists(p) else d
ENT = J(SRC + '/entities.json'); WIKI = J(SRC + '/kawiki.json'); EXTR = J(SRC + '/extracts.json', {})
PERIODS = J(HERE + '/periods.json'); EXCL = J(HERE + '/exclusions.json'); PREFER = J(HERE + '/duplicates.json', {}); IDENT = J(HERE + '/identity.json', {})
CUTOFF = datetime.date.today().year - 71
RULE = f'Georgian copyright law, art. 31-34: life + 70 years from 1 January after death; public domain = died in or before {CUTOFF}, confirmed by Wikidata.'
GENRE = {'poems':'poem','prose':'prose','childish':'children','publication':'publicism','letter':'letter','essay':'essay','play':'play','comic':'humor','creation':'other','translation':'other'}

def years(e, p):
    c = [k for k in e.get('claims', {}).get(p, []) if k['rank'] != 'deprecated' and 'datavalue' in k['mainsnak'] and k['mainsnak']['datavalue']['value']['precision'] >= 9]
    c = [k for k in c if k['rank'] == 'preferred'] or c
    return sorted({int(k['mainsnak']['datavalue']['value']['time'][1:5]) for k in c})

def entity(s):
    """(wikidata id, ka.wikipedia title) after the manual identity review."""
    if 'entity' in IDENT.get(s, {}): return IDENT[s].get('entity'), IDENT[s].get('article')
    p = WIKI['pages'][WIKI['names'][s]] or {}
    return (p.get('pageprops') or {}).get('wikibase_item'), None if p.get('missing') else p.get('title')

def cut(paras, n=1200):
    out = ''
    for p in paras:
        if len(out) + len(p) + 2 <= n: out += ('\n\n' if out else '') + p; continue
        if not out:
            for x in re.split(r'(?<=[.!?…])\s+', p):
                if len(out) + len(x) + 1 > n: break
                out += (' ' if out else '') + x
        break
    return out or None

def bio(a, s, title):
    b = (a.get('bio') or '').replace('\r\n', '\n')
    art = EXTR.get(title or '', {})
    credit = re.search(r'წყარო\s*:?[^\n]*(wikipedia|ვიკიპედია)', b, re.I)
    if credit and art.get('url'):
        paras = [re.sub(r'\s+', ' ', p).strip() for p in re.split(r'\n\s*\n|\n(?=წყარო)', b)]
        paras = [p for p in paras if p and not p.startswith('წყარო')]
        return cut(paras), {'name': 'ვიკიპედია', 'url': art['url'], 'license': 'CC BY-SA 4.0'}
    paras = [p.strip() for p in art.get('extract', '').split('\n') if p.strip()][:3]
    paras = [re.sub(r'\s*\(\s*\)', '', p) for p in paras]
    t = cut(paras)
    return (t, {'name': 'ვიკიპედია', 'url': art['url'], 'license': 'CC BY-SA 4.0'}) if t and len(t) > 40 else (None, None)

def make_slug(u, used):
    s = re.sub(r'\.htm$', '', u.rsplit('/', 1)[-1])
    d = re.sub(r'^\d+\.', '', s)
    if d == s: d = re.sub(r'^(?:\d[0-9a-z]?|[a-z]|(?:xx|xr)[a-z]{2}|z[ocx][a-z]{3})-', '', s)
    d = re.sub(r'[^a-z0-9]+', '-', d.lower()).strip('-') or 'work'
    b, n = d, 2
    while d in used: d = f'{b}-{n}'; n += 1
    used.add(d); return d

norm = lambda t: re.sub(r'\s+', ' ', unicodedata.normalize('NFC', t).replace('\xad', '').replace('\u200b', '')).strip()

def main():
    for f in glob.glob(CONTENT + '/works/*.json') + glob.glob(CONTENT + '/catalog/*.json'): os.remove(f)
    allauth = J(SRC + '/authors.json'); num = lambda x: int(re.sub(r'\D', '', str(x)) or 0)
    authors, inv, items = [], [], []; T = dict.fromkeys(('migrated','excluded','duplicates','inaccessible','bibliographicOnly'), 0)
    unused = set(EXCL)
    for a in index():
        s = a['url'][7:]; slug = s.lower(); q, title = entity(s); e = ENT.get(q or '', {})
        B, D = years(e, 'P569'), years(e, 'P570'); note = IDENT.get(s, {}).get('note')
        birth, death = (B[0] if B else None), (D[-1] if D else None)
        pd = bool(death and death <= CUTOFF)
        src = f'https://www.wikidata.org/wiki/{q}' if q and (B or D) else None
        reason = (f'Died {death}, confirmed by {src}' if pd else f'Died {death} ({src}); protected until {death + 71}-01-01' if death else 'No confirmed death date; treated as protected')
        if note: reason += '. ' + note
        birth, death = IDENT.get(s, {}).get('birthYear', birth), IDENT.get(s, {}).get('deathYear', death)
        if IDENT.get(s, {}).get('approximateDates'): birth = death = None
        c = dict.fromkeys(('migrated','excluded','duplicates','inaccessible'), 0); listed = 0
        works, cat, used, seen, dups = [], [], set(), {}, []
        # of several copies with one text keep the first, or the one named in duplicates.json
        best = {norm(extract(page(u))[1]): u for sec in a['sections'].values() for u, _ in sec['items'] if u in PREFER} if pd else {}
        for g, sec in a['sections'].items():
            for u, t in sec['items']:
                listed += 1; url = full(u); t = re.sub(r'\s+', ' ', t).strip()
                if not pd: cat.append({'title': t, 'genre': GENRE[g], 'sourceUrl': url}); continue
                def skip(o, r): c[o] += 1; items.append({'author': slug, 'title': t, 'sourceUrl': url, 'outcome': {'duplicates':'duplicate'}.get(o, o), 'reason': r})
                if u in EXCL: unused.discard(u); skip('excluded', EXCL[u]); continue
                h = page(u); T1, x, n = extract(h) if h else (None, '', '')
                if len(re.findall('[ა-ჰ]', x)) < 5: skip('inaccessible', 'Page not available on the source' if not h else 'No text on the source page'); continue
                k = norm(x)
                if k in seen or best.get(k, u) != u: skip('duplicates', ''); dups.append((items[-1], k)); continue
                w = make_slug(u, used); seen[k] = w; c['migrated'] += 1
                works.append({'slug': w, 'title': T1 or t, 'genre': GENRE[g], 'text': x, 'sourceUrl': url, 'sha256': hashlib.sha256(x.encode()).hexdigest()})
        for i, k in dups: i['reason'] = f'Same text as "{seen[k]}"'
        if pd: dump(f'{CONTENT}/works/{slug}.json', works)
        else: dump(f'{CONTENT}/catalog/{slug}.json', cat); T['bibliographicOnly'] += listed
        for k in c: T[k] += c[k]
        assert not pd or sum(c.values()) == listed
        bt, bs = bio(a, s, title)
        authors.append({'slug': slug, 'name': a['name'], 'roles': a['roles'], 'birthYear': birth, 'deathYear': death, 'status': 'public-domain' if pd else 'restricted',
            'period': PERIODS[s]['period'] if pd else None, 'bio': bt, 'bioSource': bs, 'sourceUrl': full(a['url']), 'dateSource': src, 'workCount': c['migrated'], 'catalogCount': listed})
        inv.append({'slug': slug, 'status': authors[-1]['status'], 'reason': reason, 'listed': listed, **c})
    assert not unused, unused
    acc = sorted((u, num(v['count'])) for u, v in allauth.items() if not u.startswith('/poets/')); aw = sum(n for _, n in acc)
    T['excluded'] += aw
    total = aw + sum(x['listed'] for x in inv)
    assert total == sum(T.values())
    with open(CONTENT + '/inventory-user-accounts.csv', 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f); w.writerow(['sourceUrl', 'listedWorks']); w.writerows((full(u), n) for u, n in acc)
    authors.sort(key=lambda x: x['name']); inv.sort(key=lambda x: x['slug'])
    dump(CONTENT + '/authors.json', authors)
    snap = datetime.datetime.fromtimestamp(os.path.getmtime(SRC + '/index.json'), datetime.timezone.utc).isoformat(timespec='seconds')
    dump(CONTENT + '/inventory.json', {'generatedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'), 'sourceSnapshotAt': snap, 'rule': RULE,
        'totals': {'sourceAuthors': len(allauth), 'sourceWorks': total, **T}, 'authors': inv, 'items': items,
        'userAccounts': {'count': len(acc), 'works': aw, 'reason': 'Living contributors; the sharing notice on their pages is not a clear republication licence. Counted in totals.excluded.',
            'noticeSample': {'sampled': 38, 'shareWithCredit': 36, 'contactAuthor': 2, 'text': 'შეგიძლიათ გააზიაროთ მასალა, თუ მიუთითებთ ავტორს.'}}})
    print(len(allauth), total, T); print([(x['slug'], x['migrated']) for x in inv if x['status'] == 'public-domain'])

if __name__ == '__main__': main()
