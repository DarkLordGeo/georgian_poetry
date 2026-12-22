"""Dates and introductions from ka.wikipedia and Wikidata for every library author.
Writes kawiki.json, entities.json and extracts.json to the snapshot folder. Obeys Retry-After, so it can take minutes."""
import os,hashlib,subprocess,json,time,urllib.parse as U,re
from common import SRC, index
CACHE_W=SRC+'/wikicache'
UA='georgian-poetry-migration/1.0 (non-commercial public-domain check) curl/8'
def g(host,**p):
    p.update(format='json',formatversion='2',maxlag='5') ; u=f'https://{host}/w/api.php?'+U.urlencode(p)
    os.makedirs(CACHE_W,exist_ok=True); f=CACHE_W+'/'+hashlib.md5(u.encode()).hexdigest()
    if os.path.exists(f): return json.load(open(f))
    for i in range(60):
        r=subprocess.run(['curl','-s','-D','-','-m','60','-A',UA,'--compressed',u],capture_output=True).stdout.decode()
        body=r.replace('\r','').split('\n\n',2)[-1]
        try:
            j=json.loads(body)
            if j.get('error',{}).get('code')!='maxlag': open(f,'w').write(json.dumps(j)); time.sleep(1.5); return j
        except Exception: pass
        m=re.search(r'retry-after: (\d+)',r); time.sleep(int(m[1])+2 if m else 15); print('wait',m and m[1],flush=True)
    raise SystemExit('gave up '+u)

def save(n, o): json.dump(o, open(f'{SRC}/{n}.json', 'w'), ensure_ascii=False, indent=1)
if __name__ == '__main__':
    A = index(); pages, E, X = {}, {}, {}
    alias = {'besarion-gabashvili': 'ბესიკი', 'vakhtang-VI': 'ვახტანგ VI'}   # article title differs from the source name
    names = {a['url'][7:]: alias.get(a['url'][7:], a['name']) for a in A}
    T = sorted(set(names.values()) | {a['name'] for a in A})
    for i in range(0, len(T), 50):
        q = g('ka.wikipedia.org', action='query', redirects=1, prop='pageprops', titles='|'.join(T[i:i+50]))['query']
        red = {x['from']: x['to'] for x in q.get('normalized', []) + q.get('redirects', [])}; P = {p['title']: p for p in q['pages']}
        for t in T[i:i+50]:
            x = t
            while x in red: x = red[x]
            pages[t] = P.get(x)
    save('kawiki', {'names': names, 'pages': pages})
    live = [p for p in pages.values() if p and not p.get('missing') and 'disambiguation' not in p.get('pageprops', {})]
    ids = sorted({p['pageprops']['wikibase_item'] for p in live if 'wikibase_item' in p.get('pageprops', {})})
    for i in range(0, len(ids), 50):
        E.update(g('www.wikidata.org', action='wbgetentities', props='claims|labels|descriptions|sitelinks', languages='ka|en', sitefilter='kawiki|enwiki|ruwiki', ids='|'.join(ids[i:i+50]))['entities'])
    save('entities', E); t = sorted({p['title'] for p in live})
    for i in range(0, len(t), 20):
        for p in g('ka.wikipedia.org', action='query', prop='extracts|info', exintro=1, explaintext=1, exlimit=20, inprop='url', titles='|'.join(t[i:i+20]))['query']['pages']:
            X[p['title']] = {'extract': p.get('extract', ''), 'url': p.get('fullurl'), 'rev': p.get('lastrevid')}
    save('extracts', X)
