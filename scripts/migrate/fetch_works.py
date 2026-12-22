"""Download (and cache) every library work page of the given author slugs, 4 at a time.
usage: fetch_works.py slug [slug ...]"""
import sys, concurrent.futures as cf
from common import index, page
G = {a['url'][7:]: a for a in index()}
for s in sys.argv[1:]:
    urls = [i[0] for sec in G[s]['sections'].values() for i in sec['items']]
    with cf.ThreadPoolExecutor(4) as ex: r = list(ex.map(page, urls))
    print(s, len(r), 'missing:', [u for u, x in zip(urls, r) if not x], flush=True)
