"""Work page -> (title, text, note). The text is kept exactly as published: only markup is removed."""
import re, html
INLINE = 'em|strong|b|i|u|s|a|span|font|small|sup|sub|center|strike|del|ins|cite|code|img|abbr'
BLOCK = 'p|div|h[1-6]|ul|ol|li|blockquote|hr|table|tbody|tr|td|pre'
RE_INLINE = re.compile(r'</?(?:%s)(?:\s[^<>]*)?/?>' % INLINE, re.I)
RE_BLOCK = re.compile(r'</?(?:%s)(?:\s[^<>]*)?/?>' % BLOCK, re.I)
RE_BROKEN = re.compile(r'<h([1-6])(?=[\u10d0-\u10ff])')   # source typo: "<h5TEXT</h5>"

def _block(m):
    # a block tag breaks the line for the reader; add the break only if the text has none there
    before = m.string[:m.start()].rsplit('\n', 1)[-1]
    after = m.string[m.end():].split('\n', 1)[0]
    bare = lambda x: RE_BLOCK.sub('', x).strip()
    return '\n' if bare(before) and bare(after) else ''

def clean(s):
    s = s.replace('\r\n', '\n').replace('\r', '\n')
    s = re.sub(r'<!--.*?-->', '', s, flags=re.S)
    s = re.sub(r'<br\s*/?>\n?', '\n', s, flags=re.I)
    s = RE_BROKEN.sub(r'<h\1>', s)
    s = RE_BLOCK.sub(_block, RE_INLINE.sub('', s))
    s = html.unescape(s)
    lines = [l.rstrip() for l in s.split('\n')]
    while lines and not lines[0]: lines.pop(0)
    while lines and not lines[-1]: lines.pop()
    return '\n'.join(lines)

def extract(page):
    block = re.search(r'<div class="p-2 bg-play">(.*?)<div id="tags-container"', page, re.S)
    if not block: return None, '', ''
    b = block[1]
    title = re.search(r'<h1[^>]*>(.*?)</h1>', b, re.S)
    body = re.search(r'<pre>(.*)</pre>', b, re.S)
    note = re.search(r"<p class='source'>(.*?)</p>", b, re.S)
    one = lambda m: re.sub(r'\s+', ' ', clean(m[1])).strip() if m else ''
    return one(title), clean(body[1]) if body else '', one(note)
