import os, json, time, hashlib, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.environ.get('POETRY_SRC', '/home/claude/src')          # raw snapshot + page cache
CONTENT = os.path.normpath(os.path.join(HERE, '..', '..', 'content'))
BASE = 'https://poetry.ge'
CACHE = SRC + '/cache/'
os.makedirs(CACHE, exist_ok=True)

def index(): return json.load(open(SRC + '/index.json', encoding='utf-8'))

def full(u): return u if u.startswith('http') else BASE + u

def page(u, cache=True):
    """Page HTML; '' when the source answers 404/410 or keeps failing."""
    u = full(u); f = CACHE + hashlib.md5(u.encode()).hexdigest()
    if cache and os.path.exists(f): return open(f, encoding='utf-8', newline='').read()
    for i in range(5):
        r = subprocess.run(['curl', '-s', '-L', '-m', '60', '-w', '\n%{http_code}', u], capture_output=True)
        b, _, c = r.stdout.decode('utf-8', 'replace').rpartition('\n')
        if c == '200' and '</html>' in b[-200:]:
            if cache: open(f, 'w', encoding='utf-8', newline='').write(b)
            return b
        if c in ('404', '410'): return ''
        time.sleep(3 * (i + 1))
    print('FAIL', u, c, flush=True); return ''

def dump(path, obj):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=1); f.write('\n')
