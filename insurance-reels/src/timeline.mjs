// Turn a reel into silent scenes: [{items: [html], at: [seconds]}], captions [{at, text}] and a total, paced for reading.
import {P, F, T, Q, A, ltr} from './kit.mjs'; import {caps} from './caps.mjs';
const bare = s => s.replace(/[\u064b-\u0652]/g, '').replace(/اِ/g, 'ا');
const words = s => (s || '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const L = ['أ', 'ب', 'ج', 'د'], E = ['a', 'b', 'c', 'd'];
const label = (c, q) => `${c.id.replace('x', '144')} · س${q.n}${q.b ? ` (أ) · س${q.b} (ب)` : ''}`;
const plain = s => s.replace(/<[^>]+>/g, '');
const opts = q => { const two = q.opts.every(o => plain(o).length <= 24) && q.opts.length !== 3;
  return `<div class="os ${two ? 'two' : ''} ${q.en ? 'en' : ''}" ${q.en ? 'dir="ltr"' : ''}>${q.opts.map((o, i) => `<div class="o ${i === q.ok ? 'ok' : ''}"><i>${q.en ? E[i] : L[i]}</i><span>${q.en ? o : ltr(o)}</span></div>`).join('')}</div>`; };
const why = q => `<div class="why"><small>${q.flag ? 'ليش؟ (راجع كتابك للتأكد)' : 'ليش؟'}</small><div>${ltr(q.why)}</div></div>`;
export function timeline(c, r) {
  const scenes = [], captions = []; let raw = [];
  const add = (items, holds) => { scenes.push({items: items.map(x => x.html ?? x)}); raw.push(holds); };
  if (r.steps) { r.steps.forEach((s, k) => { let it = s.slice(1); const cut = it[0]?.cut; if (cut) it = it.slice(1); if (cut || !k) { scenes.push({items: []}); raw.push([]); }
      const text = caps[`${r.id}-${k}`] || bare(s[0]), d = Math.max(3, words(text) * .33 + 1.6 + it.length * .5); captions.push({s: scenes.length - 1, i: scenes.at(-1).items.length, text: ltr(text)});
      it.forEach(x => { scenes.at(-1).items.push(x.html); raw.at(-1).push(d / it.length); }); }); }
  if (r.ctx) add([Q(r.ctx[0], r.ctx[1])], [words(r.ctx[0]) * .3 + 1.5]);
  for (const q of r.qs || []) {
    const card = Q(q.text, label(c, q)), ask = words(q.text) * .3 + 1.8, tell = words(q.why) * .34 + 2 + (q.f ? 1.5 : 0);
    if (q.tf) { const a = A(q.ok ? 'صح' : 'خطأ'); add([card, a, why(q), ...(q.f ? [F(q.f)] : [])], q.f ? [ask, .5, tell * .6, tell * .4] : [ask, .5, tell]); }
    else { const w = why(q) + (q.bl ? `<div class="bl">في نموذج ب الجواب نفسه، بس حرفه (${q.bl})</div>` : '');
      add([card, opts(q), w, ...(q.f ? [F(q.f)] : [])], q.f ? [.3, ask + words(q.opts.join(' ')) * .22, tell * .6, tell * .4] : [.3, ask + words(q.opts.join(' ')) * .22, tell]); scenes.at(-1).rev = 2; } }
  if (r.essay) { const [t, src, els, note] = r.essay; add([Q(t, src), P('اكتب عنصرين. هذي ثلاثة جاهزة تختار منها:')], [4, 4]);
    els.forEach(([n, en, ar]) => add([`<div class="q" ><div class="qt" dir="ltr"><b>${n}</b><br>${en}</div></div>`, P(ar)], [6.5, 3.5])); add([P(note)], [5]); }
  if (r.table) { const [t, src, rows, notes] = r.table; add([Q(t, src), T([['الاحتمال', 'الحساب', 'الدرجة']])], [4, 1]);
    rows.forEach((x, i) => { scenes.at(-1).items.push(T([x]).html); raw.at(-1).push(5.5); captions.push({s: 0, i: 2 + i, text: ltr(notes[i])}); }); }
  if (r.steps3) { const [t, src, st, ans] = r.steps3; add([Q(t, src)], [13]); add([...st.flatMap(([p, f]) => [P(p), F(f)]), A(ans)], [3.2, 4, 3.2, 4, 3, 3.5, 4]); }
  const sum = raw.flat().reduce((a, b) => a + b, 0), k = Math.min(Math.max(1, 31 / sum), 58.5 / sum) || 1;
  let t = .2; scenes.forEach((s, i) => { s.at = raw[i].map(d => { const x = t; t += d * k; return x; }); });
  captions.forEach(x => x.at = scenes[x.s].at[x.i]);
  return {scenes, captions, total: t, pace: k};
}
