// Building blocks for a reel scene. Each returns {html}; CUT starts a new scene.
import katex from 'katex';
const AR = /[\u0600-\u06ff]/;
const M = /[≈0-9A-Za-zλθ(√][0-9A-Za-zλθ().,%×+−\-=\/≤≥√²³¹⁰⁴⁵⁶⁷⁸⁹⁻ᶿˣ!:… ]*[0-9A-Za-zλθ)%²³¹⁰⁴⁵⁶⁷⁸⁹⁻ᶿˣ!…]/g;
// keep Latin/maths runs left-to-right inside Arabic text
export const ltr = s => s.split(/(<[^>]+>|&\w+;)/).map((x, i) => i % 2 ? x : x.replace(M, m => /[≈×+−=\/≤≥:(^]/.test(m) || /[A-Za-z]/.test(m) ? `<bdi dir="ltr"${m.length < 26 ? ' class="nw"' : ''}>${m}</bdi>` : m)).join('');
const cell = s => AR.test(s) ? ltr(s) : `<bdi dir="ltr">${s}</bdi>`;
export const CUT = {cut: true};
export const P = s => ({html: `<div class="p">${ltr(s)}</div>`});
export const F = s => ({html: `<div class="f" dir="ltr"><span class="fit">${katex.renderToString(s, {displayMode: false, throwOnError: true}).replace('class="katex"', 'class="katex"')}</span></div>`});
export const FA = s => ({html: `<div class="f fa"><span class="fit">${s}</span></div>`});
export const fr = (a, b) => `<span class="fr"><i>${a}</i><i>${b}</i></span>`;
export const Q = (s, src) => { const ar = (s.match(/[\u0600-\u06ff]/g) || []).length > s.length / 4;
  return {html: `<div class="q"><div class="src">${ltr(src)}</div><div class="qt" dir="${ar ? 'rtl' : 'ltr'}">${ar ? ltr(s) : s.replace(/ (=|<|×) /g, '&nbsp;$1&nbsp;')}</div></div>`}; };
export const A = s => { const bad = s.startsWith('خطأ');
  return {html: `<div class="a"><svg viewBox="0 0 24 24">${bad ? '<path d="M5 5l14 14M19 5L5 19"/>' : '<path d="M4 13l5 5L20 6"/>'}</svg><span>${ltr(s)}</span></div>`}; };
export const C = (xs, head) => ({html: `${head ? `<div class="p">${head}</div>` : ''}<div class="c n${xs.length}">${xs.map(x => `<div>${ltr(x)}</div>`).join('')}</div>`});
export const T = (rows, kind = '') => ({html: `<div class="t ${kind}">${rows.map(r => { const hot = r[2] === 'hot' && kind; const c = hot ? r.slice(0, 2) : r;
  return `<div class="r ${hot ? 'hot' : ''} ${!kind && /^(الاحتمال|نوع|النتيجة|الوثيقة|)$/.test(r[0].split(' ')[0]) ? 'h' : ''}">${c.map(x => `<span>${cell(x)}</span>`).join('')}</div>`; }).join('')}</div>`});
const svg = (w, h, b) => `<svg class="v" viewBox="0 0 ${w} ${h}">${b}</svg>`;
const tx = (x, y, s, o = '') => `<text x="${x}" y="${y}" text-anchor="middle" ${o}>${s}</text>`;
const tri = full => svg(920, 470, `${full ? '<path d="M110 390L460 80L810 390Z" class="soft"/>' : ''}<path d="M110 40V390H850" class="ax"/>
 ${full ? '<path d="M110 390L460 80L810 390" class="ln"/><circle cx="460" cy="80" r="16" class="dot"/><circle cx="110" cy="390" r="13" class="dot"/><circle cx="810" cy="390" r="13" class="dot"/><path d="M460 96V390" class="dash"/>' : tx(460, 250, '?', 'class="big"')}
 ${tx(110, 445, '0')}${tx(460, 445, '0.5')}${tx(810, 445, '1')}${tx(70, 95, '1')}${full ? tx(640, 60, 'درجة الخطورة') : tx(460, 40, 'درجة الخطورة')}`);
const bldg = (x, dead) => `<g transform="translate(${x} 0)"><path d="M0 290V90L110 30L220 90V290Z" class="${dead ? 'soft' : 'fill'}"/>${[0, 1, 2].map(i => [0, 1].map(j => `<rect x="${35 + i * 55}" y="${115 + j * 60}" width="36" height="36" class="hole"/>`).join('')).join('')}<rect x="88" y="236" width="44" height="54" class="hole"/></g>`;
const VS = {
  dice: () => svg(920, 380, `<g transform="rotate(-10 300 200)"><rect x="180" y="80" width="230" height="230" rx="40" class="fill"/>${[[240,140],[350,140],[295,195],[240,250],[350,250]].map(c => `<circle cx="${c[0]}" cy="${c[1]}" r="20" class="hole"/>`).join('')}</g><g transform="rotate(14 640 200)"><rect x="530" y="80" width="230" height="230" rx="40" class="paper"/><text x="645" y="262" text-anchor="middle" class="big dark">?</text></g>`),
  tri1: () => tri(true),
  ship: () => svg(920, 330, `<path d="M300 190H640L590 265H350Z" class="fill"/><path d="M400 190V130H520V190M450 130V80H490V130" class="fill"/><path d="M0 262q58-40 115 0t115 0t115 0t115 0t115 0t115 0t115 0t115 0V330H0Z" class="soft"/>${tx(760, 130, '?', 'class="big"')}`),
  bars: k => { const w = [600, 400, 780][k], n = ['كافي', 'دون الكفاية', 'فوق الكفاية'][k];
    return `<div class="bars"><b>${n}</b><div class="bv"><i style="width:${600 / 8.2}%"></i><span>القيمة</span></div><div class="bi"><i style="width:${w / 8.2}%"></i><span>المبلغ</span></div></div>`; },
  split: k => `<div class="split"><i style="flex:${k}">الشركة ${k}%</i><i style="flex:${100 - k}">هو ${100 - k}%</i></div>`,
  shares: () => `<div class="split s3"><i style="flex:1">1</i><i style="flex:2">2</i><i style="flex:3">3</i></div>`,
  dots: () => svg(920, 200, [0,1,2,3].map(i => `<rect x="${60 + i * 210}" y="20" width="170" height="160" rx="24" class="soft"/>${tx(145 + i * 210, 125, i, 'class="mid"')}`).join('')),
  expo: () => { let d = 'M90 40', a = ''; for (let i = 1; i <= 60; i++) d += `L${90 + i * 12.5} ${(270 - 230 * Math.exp(-i / 14)).toFixed(1)}`; return svg(920, 320, `<path d="${d}L840 270H90Z" class="soft"/><path d="M90 20V270H870" class="ax"/><path d="${d}" class="ln"/>${tx(780, 312, 'الوقت')}`); },
  two: () => svg(920, 320, bldg(160, 0) + bldg(540, 0) + `<path d="M400 190H520" class="ln"/><circle cx="460" cy="190" r="34" class="paper"/><text x="460" y="205" text-anchor="middle" class="dark">½</text>`),
  drop: () => `<div class="bars"><div class="bv"><i style="width:88%"></i><span>قبل</span></div><div class="bi"><i style="width:62.2%"></i><span>بعد</span></div></div>`,
  line: () => svg(920, 430, `<path d="M130 30V360H870" class="ax"/><path d="M130 300L830 70" class="ln"/><circle cx="130" cy="300" r="15" class="dot"/>${tx(245, 345, '3650')}${tx(850, 410, 'X')}${tx(85, 60, 'Y')}<path d="M130 300H200" class="dash"/>${tx(610, 235, '+1475 لكل حادث')}`),
};
export const V = (n, ...a) => ({html: `<div class="vis">${VS[n](...a)}</div>`});
