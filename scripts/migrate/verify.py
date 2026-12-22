"""Static checks on content/, then a live comparison of random works. usage: verify.py [sample size]"""
import sys, re, glob, json, random, hashlib, time, concurrent.futures as cf
from bs4 import BeautifulSoup
from common import CONTENT, page
W = [(f.split('/')[-1][:-5], w) for f in sorted(glob.glob(CONTENT + '/works/*.json')) for w in json.load(open(f, encoding='utf-8'))]
A = {a['slug']: a for a in json.load(open(CONTENT + '/authors.json', encoding='utf-8'))}
bad = []; keys = set()
for s, w in W:
    t = w['text']; k = (s, w['slug'])
    if k in keys or not re.fullmatch(r'[a-z0-9-]+', w['slug']): bad.append((k, 'slug'))
    keys.add(k)
    if A[s]['status'] != 'public-domain': bad.append((k, 'status'))
    if hashlib.sha256(t.encode()).hexdigest() != w['sha256']: bad.append((k, 'sha256'))
    if re.search(r'</?[A-Za-z][A-Za-z0-9]*[^<>\n]*>|&(#\d+|#x[0-9a-f]+|[a-z]{2,8});', t + w['title']): bad.append((k, 'html'))
    if '\ufffd' in t or 'áƒ' in t or 'Ã' in t or '\r' in t: bad.append((k, 'mojibake'))
    if not re.search('[ა-ჰ]', t): bad.append((k, 'not Georgian'))
print(len(W), 'works checked, problems:', bad)
def live(x):
    s, w = x; h = page(w['sourceUrl'], cache=False)
    pre = BeautifulSoup(h, 'html.parser').select_one('div.bg-play pre')
    got = re.sub(r'\A(?:[^\S\n]*\n)+|\s+\Z', '', '\n'.join(l.rstrip() for l in pre.get_text().replace('\r\n', '\n').split('\n'))) if pre else None
    return s, w['slug'], got == w['text'].rstrip(), got
sample = random.sample(W, int(sys.argv[1]) if len(sys.argv) > 1 else 60)
with cf.ThreadPoolExecutor(4) as ex: R = list(ex.map(live, sample))
print('live sample', len(R), 'exact:', sum(r[2] for r in R), 'different:', [r[:2] for r in R if not r[2]])
