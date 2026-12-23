"""Downloads every work of the authors whose permission is recorded, then imports them.

usage: python3 fetch_licensed.py permissions.csv [--write]

Reads each author's sections on poetry.ge (library authors and user accounts alike), follows every
page of each list, extracts the text with extract.py and hands the result to scripts/import/import_export.py,
which applies the same rules as for a database export. Without --write it only reports."""
import csv, json, os, re, subprocess, sys, concurrent.futures as cf
from common import HERE, page
from extract import extract

SKIP = {'photos', 'video', 'audio', 'comments', 'friends', 'favorites'}
SHARE = 'შეგიძლიათ გააზიაროთ მასალა'


def granted(path):
    with open(path, encoding='utf-8-sig', newline='') as f:
        return [r for r in csv.DictReader(f) if r.get('basis') and r.get('granted_by') and r.get('date')]


def content(html):
    return html[html.find('class="content"'):]


def works_of(author_path):
    """[(section, work_path)] in list order, across every page of every section."""
    home = content(page(author_path))
    sections = [s for s in dict.fromkeys(re.findall(r"href=['\"]%s/([a-z]+)['\"]" % re.escape(author_path), home)) if s not in SKIP]
    out = []
    for s in sections:
        seen, n = set(), 1
        while True:
            html = content(page(f'{author_path}/{s}' + (f'?c_page={n}' if n > 1 else '')))
            links = [u for u in dict.fromkeys(re.findall(r"href=['\"](%s/%s/[^'\"?#]+)['\"]" % (re.escape(author_path), s), html)) if u not in seen]
            if not links: break
            out += [(s, u) for u in links]; seen.update(links)
            if f'c_page={n + 1}' not in html: break
            n += 1
    return out


def row(author_path, name, section, work_path):
    html = page(work_path)
    title, text, _ = extract(html) if html else ('', '', '')
    notice = re.search(r'icon-copy[^>]*></i>\s*<i>(.*?)</i>', html or '', re.S)
    return {'author_path': author_path, 'author_name': name, 'work_path': work_path, 'title': title, 'genre': section,
            'text': text, 'published': 1 if html else 0,
            'sharing': 'share' if notice and SHARE in notice[1] else ('contact' if notice else '')}


def main():
    perms, write = sys.argv[1], '--write' in sys.argv
    rows = []
    for g in granted(perms):
        path = g['author_path'].rstrip('/')
        name = g.get('name') or path.rsplit('/', 1)[1]
        works = works_of(path)
        with cf.ThreadPoolExecutor(4) as ex:
            got = list(ex.map(lambda w: row(path, name, *w), works))
        rows += got
        print(path, len(works), 'works,', sum(1 for r in got if not r['text']), 'without text', flush=True)
    out = os.path.join(HERE, 'export-licensed.jsonl')
    with open(out, 'w', encoding='utf-8') as f:
        for r in rows: f.write(json.dumps(r, ensure_ascii=False) + '\n')
    importer = os.path.join(HERE, '..', 'import', 'import_export.py')
    subprocess.run([sys.executable, importer, out, perms] + (['--write'] if write else []), check=True)


if __name__ == '__main__':
    main()
