"""Evaluate every equation shown on screen or in comments, and list numbers that are neither in the exams nor inside a checked equation."""
import json, re, sys
from math import exp, sqrt, factorial
D = sys.argv[1]; src = set()
for i in range(1, 7): src |= {float(x) for x in re.findall(r'\d+\.?\d*', re.sub(r'(?<=\d),(?=\d)', '', open(f'{D}/{i}.txt', encoding='utf8').read()))}
def norm(s):
    s = s.replace('{,}', '').replace('&amp;', '&').replace('&lt;', '<').replace('&gt;', '>'); s = re.sub(r'(?<=\d),(?=\d{3})', '', s)
    s = re.sub(r'\\[td]?frac(\d)(\d)', r'((\1)/(\2))', s)
    for _ in range(3): s = re.sub(r'\\[td]?frac\{([^{}]*(?:\{[^{}]*\})?[^{}]*)\}\{([^{}]*(?:\{[^{}]*\})?[^{}]*)\}', r'((\1)/(\2))', s)
    s = re.sub(r'\\sqrt\{([^}]*)\}', r'*sqrt(\1)', s); s = re.sub(r'\\sqrt(\d)', r'sqrt(\1)', s); s = re.sub(r'(^|[(=+\-/*])\*sqrt', r'\1sqrt', s)
    s = re.sub(r'e\^\{([^}]*)\}', r'exp(\1)', s); s = re.sub(r'(?<=[\d)])(?=exp|\()', '*', s); s = re.sub(r'exp\*\(', 'exp(', s); s = re.sub(r'sqrt\*\(', 'sqrt(', s)
    s = re.sub(r'(\d)!', r'factorial(\1)', s); s = re.sub(r'\^\{?(\d+)\}?', r'**\1', s); s = s.replace('²', '**2')
    return s.replace('\\times', '*').replace('×', '*').replace('−', '-').replace('\\le', '<=').replace('\\,', '').replace('\\ ', ' ').replace('\\qquad', ' ; ')
ok = bad = 0; seen = set()
def val(e):
    e = e.strip(' .،:؛()؟') if e.count('(') == e.count(')') and not re.search(r'[)(]', e) else e.strip(' .،:؛؟')
    if not e or not re.fullmatch(r'[\d.+\-*/() ]|(?:[\d.+\-*/() ]|exp|sqrt|factorial)+', e) or not re.search(r'\d', e): return None
    try: return float(eval(e))
    except Exception: return None
for x in json.load(open('build/shown.json', encoding='utf8')):
    for t in x['screen'] + x['comments']:
        s = norm(t)
        s2 = re.sub(r'\bيساوي\b', '=', s)
        for seg in re.split(r'[;|؛،؟]|(?<=\d)\. |[\u0600-\u06ff]+|\n', s2):
            parts = [val(p) for p in re.split(r'=|≈', seg)]
            for a, b in zip(parts, parts[1:]):
                if a is None or b is None: continue
                r = abs(a - b) <= max(6e-4 if abs(b) < 2 else .006, abs(b) * 1e-7)
                ok += r; bad += not r
                if not r: print('BAD', x['id'], seg.strip(), a, b)
                seen |= {float(n) for n in re.findall(r'\d+\.?\d*', seg)}
unk = {}
for x in json.load(open('build/shown.json', encoding='utf8')):
    for t in x['screen'] + x['comments']:
        for n in re.findall(r'\d+\.?\d*', re.sub(r'(?<=\d),(?=\d{3})', '', t.replace('{,}', ''))):
            if float(n) not in src and float(n) not in seen: unk.setdefault(n, set()).add(x['id'])
print(ok, 'equations hold,', bad, 'fail'); print('not in exams or a checked equation:', {k: sorted(v) for k, v in unk.items()})
