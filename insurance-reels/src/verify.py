"""Recompute every numeric exam answer and match it to the options printed in the PDFs.
usage: python verify.py <dir with 1.txt..6.txt extracted text> [numbers.json out]"""
import sys, json, re
from math import exp, sqrt, factorial
D = sys.argv[1]
T = {k: open(f'{D}/{n}.txt', encoding='utf8').read().replace(',', '')
     for k, n in {'144710': 1, '144620': 3, '144630': 4, '144610': 6}.items()}
pois = lambda k, l: exp(-l) * l**k / factorial(k)
cdf = lambda k, l: sum(pois(i, l) for i in range(k + 1))
S = lambda x, t: exp(-t * x)
E = lambda L, p: L * p
SD = lambda L, p: L * sqrt(p * (1 - p))
# (exam, question, computed, value printed in the exam's correct option, tolerance)
R = [
 ('144710', 9, 2*(1-.85)*100, 30, 1e-9), ('144710', 12, (12500-3650)/1475, 6, 1e-9),
 ('144710', 13, 1500*9000/5000, 2700, 0), ('144710', 22, 1/4, .25, 0),
 ('144710', 25, E(60000,.07), 4200, 1e-6), ('144710', 26, SD(60000,.07), 15308.82, .01),
 ('144710', 27, .93**2, .8649, 1e-9), ('144710', 28, E(60000,.07), 4200, 1e-6),
 ('144710', 29, SD(60000,.07)/sqrt(2), 10824.971, .01),
 ('144710', 31, 150000/200000*90000, 67500, 0), ('144710', 32, 67500*50/150, 22500, 1e-6),
 ('144710', 33, 67500*100/150, 45000, 1e-6), ('144710', 34, 90000, 90000, 0),
 ('144710', 35, 90000*50/150, 30000, 1e-6), ('144710', 36, 90000*100/150, 60000, 1e-6),
 ('144620', 11, .05*20000, 1000, 1e-9), ('144620', 12, 2*(1-.7)*100, 60, 1e-9),
 ('144620', 16, (73000-5000)/2720, 25, 0), ('144620', 18, 5000, 5000, 0),
 ('144620', 19, 5000*2/12, 833.33, .01), ('144620', 20, 5000*4/12, 1666.666, .01),
 ('144620', 21, 5000*6/12, 2500, 1e-9), ('144620', 22, 600/1000*200000, 120000, 1e-6),
 ('144620', 23, 100*(1-120/200), 40, 1e-9), ('144620', 24, cdf(1,2), .4060, 1e-4),
 ('144620', 25, 1-cdf(1,2), .594, 1e-4), ('144620', 27, E(50000,.15), 7500, 1e-6),
 ('144620', 28, SD(50000,.15), 17853.571, .01), ('144620', 29, .85**2, .7225, 1e-9),
 ('144620', 31, SD(50000,.15)/sqrt(2), 12624.381, .01), ('144620', 32, 1-S(4200,.0003), .7163, 1e-4),
 ('144620', 33, S(2500,.0003)-S(5000,.0003), .2492, 1e-4), ('144620', 34, 1/.0003, 3333.33, .01),
 ('144620', 35, 1/.0003**2, 11111111.11, .01),
 ('144630', 16, 1/.0001**2, 100000000, 1e-3), ('144630', 17, 1-S(500,.0001), .04877, 1e-5),
 ('144630', 18, S(1000,.0001), .90483, 1e-5), ('144630', 19, S(500,.0001)-S(1000,.0001), .04639, 1e-5),
 ('144630', 20, pois(3,1.2), .0867, 1e-4), ('144630', 21, cdf(2,1.2), .879, 1e-3),
 ('144630', 22, 1-cdf(2,1.2), .121, 1e-3), ('144630', 23, sqrt(1.44), 1.2, 1e-9),
 ('144630', 24, E(140000,.1), 14000, 1e-6), ('144630', 25, SD(140000,.1), 42000, 1e-6),
 ('144630', 27, SD(140000,.1)/sqrt(2), 29698.4848, .01), ('144630', 29, 100000, 100000, 0),
 ('144630', 30, 100000*60/310, 19354.83, .01), ('144630', 33, 310/340*100000*250/310, 73529.41, .01),
 ('144610', 12, .02*1500, 30, 1e-9), ('144610', 17, cdf(3,5), .265, 1e-4),
 ('144610', 18, 1-cdf(3,5), .735, 1e-4), ('144610', 19, 5, 5, 0),
 ('144610', 20, E(175000,.4), 70000, 1e-6), ('144610', 21, SD(175000,.4), 85732.14099, .01),
 ('144610', 24, SD(175000,.4)/sqrt(2), 60621.7782, .01), ('144610', 25, 1/.0025, 400, 1e-9),
 ('144610', 26, 1/.0025**2, 160000, 1e-6), ('144610', 27, S(750,.0025), .15335, 1e-5),
 ('144610', 28, S(500,.0025)-S(1000,.0025), .2044, 1e-4), ('144610', 30, 500/625*450000, 360000, 1e-6),
 ('144610', 31, 360000*225/500, 162000, 1e-6), ('144610', 32, 360000*275/500, 198000, 1e-6),
 ('144610', 33, 100*(1-.8), 20, 1e-9), ('144610', 34, 450000, 450000, 0),
]
bad = 0
for ex, q, c, opt, tol in R:
    printed = any(abs(float(m) - opt) < 1e-9 for m in re.findall(r'\d+\.?\d*', T[ex]))
    ok = abs(c - opt) <= tol + 1e-12 and printed
    bad += not ok
    if not ok or '-v' in sys.argv: print('OK ' if ok else 'BAD', ex, q, c, opt, 'printed' if printed else 'NOT PRINTED')
print(f'{len(R)} answers checked, {bad} mismatches')
if len(sys.argv) > 2 and sys.argv[2].endswith('.json'):  # the option marked correct in the reels must be the computed answer
    num = lambda s: [float(x) for x in re.findall(r'\d+\.?\d*', s.replace(',', ''))]
    QS = {(q['exam'], q['n']): q for q in json.load(open(sys.argv[2], encoding='utf8'))}; hit = 0
    for ex, q, c, opt, tol in R:
        r = QS[ex, q]
        if r.get('tf'): ok = r['ok'] is True
        else: ok = any(abs(x - opt) < 1e-6 for x in num(re.sub('<sup>.*?</sup>', '', r['opts'][r['ok']])))
        hit += ok; bad += not ok
        if not ok: print('REEL ANSWER DIFFERS', ex, q, opt, r.get('opts'), r['ok'])
    miss = [(k, o) for k, r in QS.items() for o in r.get('opts', []) for x in num(re.sub('<[^>]+>', '', o)) if not any(abs(x - y) < 1e-9 for y in num(T[k[0]]))]
    print(f'{hit} marked answers match the computed ones; option numbers missing from the paper: {miss}')
print('144630 q32 =', 310/340*100000, '-> none of the above (options 60000 / 100000)')
print('144610 q22 =', .4*.4, '-> no printed option equals it (c is 0.016)')
print('144710 q3: P(X=3)=%.4f P(X=2)=%.4f P(X<=2)=%.4f P(X<=3)=%.4f'%(pois(3,3),pois(2,3),cdf(2,3),cdf(3,3)))
print('144710 q23 %.4f q24 %.4f; 144630 premium %g; r=%s'%(1-S(3,.25),S(10,.25),1500*10000/5000,[round(2*min(p,1-p),2) for p in(.23,.46,.5,.75,.93)]))
sys.exit(bad)
