// Draw each reel's frames in Chromium and encode silent 1080x1920 MP4s.
// usage: node render.mjs <out dir> [--stills] [part n_parts] [only-id]
import {createRequire} from 'module'; import {readFileSync, writeFileSync, mkdirSync, rmSync} from 'fs';
import {execFileSync} from 'child_process'; import {resolve} from 'path'; import {pathToFileURL} from 'url';
import {chapters} from './content.mjs'; import {timeline} from './timeline.mjs';
const {chromium} = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), out = resolve(args[0]), stills = args.includes('--stills');
const nums = args.filter(a => /^\d+$/.test(a)).map(Number), only = args.slice(1).find(a => /^[a-z]+\d*-\d+$/.test(a));
const [part, n] = nums.length ? nums : [0, 1], FPS = 30, N = 9, OUT = 4;
mkdirSync(out, {recursive: true}); mkdirSync('build/f', {recursive: true});
const nm = pathToFileURL(resolve('node_modules')).href, css = readFileSync('reel.css', 'utf8').replaceAll('NM/', nm + '/');
const br = await chromium.launch(), pg = await br.newPage({viewport: {width: 1080, height: 1920}});
const report = [];
for (const [i, {c, r}] of chapters.flatMap(c => c.reels.map(r => ({c, r}))).entries()) {
  if (only ? r.id !== only : i % n !== part) continue;
  const {scenes, captions, total} = timeline(c, r);
  const f = resolve(`build/f/${r.id}.html`);
  writeFileSync(f, `<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><link rel="stylesheet" href="${nm}/katex/dist/katex.min.css"><style>${css}</style><body style="--bg:${c.bg};--hue:${c.hue}"><header><small>${c.name}</small><h1>${r.title}</h1></header>${scenes.map(s => `<section data-rev="${s.rev ?? ''}">${s.items.map(h => `<div class="i">${h}</div>`).join('')}</section>`).join('')}${captions.map(x => `<div class="cap" data-s="${x.s}" data-i="${x.i}"><span>${x.text}</span></div>`).join('')}</body></html>`);
  await pg.goto(pathToFileURL(f).href); await pg.evaluate(() => document.fonts.ready);
  const fit = await pg.evaluate(() => { const o = [], S = [...document.querySelectorAll('section')], C = [...document.querySelectorAll('.cap')], top = document.querySelector('header').getBoundingClientRect().bottom + 44, max = (C.length ? 1380 : 1590) - top;
    C.forEach(e => { if (e.firstChild.offsetHeight > 200) o.push('caption tall ' + e.textContent); });
    S.forEach((s, k) => { s.style.top = top + 'px'; s.style.height = max + 'px';
      s.querySelectorAll('.fit').forEach(e => { const w = e.parentElement.clientWidth - 72, z = Math.min(1, w / e.offsetWidth); if (z < 1) { e.style.fontSize = z * 100 + '%'; if (z < .75) o.push(`formula ${k} ${z.toFixed(2)}`); } });
      const h = [...s.children].reduce((a, e) => a + e.offsetHeight, 0) + 34 * (s.children.length - 1);
      const tall = () => ([...s.children].reduce((a, e) => a + e.offsetHeight, 0) + 34 * (s.children.length - 1));
      if (h > max) { let z = 1; do { z -= .01; s.style.zoom = z; s.style.top = top / z + 'px'; s.style.insetInline = 64 / z + 'px'; } while (tall() * z > max && z > .6); s.style.height = max / z + 'px'; if (z < .85) o.push(`scene ${k} zoom ${z.toFixed(2)}`); }
      s.querySelectorAll('*').forEach(e => { if (!e.closest('.katex') && !e.closest('svg') && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') o.push(`overflow ${k} ${e.className}`); }); });
    window.show = (scene, idx, p, out) => { S.forEach((s, k) => { s.style.visibility = k === scene ? 'visible' : 'hidden'; s.style.opacity = 1 - (out || 0);
        s.classList.toggle('rev', s.dataset.rev !== '' && idx >= +s.dataset.rev);
        [...s.children].forEach((e, j) => { const q = j < idx ? 1 : j === idx ? p : 0, z = 1 - (1 - q) ** 3; e.style.opacity = z; e.style.transform = q < 1 ? `translateY(${(1 - z) * 46}px)` : ''; e.style.setProperty('--t', z); }); });
      let on = null; C.forEach(e => { if (+e.dataset.s === scene && +e.dataset.i <= idx) on = e; }); C.forEach(e => { e.style.visibility = e === on ? 'visible' : 'hidden'; e.style.opacity = on && +on.dataset.i === idx ? p : 1; }); };
    return o; });
  report.push(`${r.id} ${total.toFixed(1)}s ${fit.join('; ')}`);
  if (stills) { for (let k = 0; k < scenes.length; k++) { await pg.evaluate(k => show(k, 99, 1), k); await pg.screenshot({path: `${out}/${r.id}-${k}.jpg`, type: 'jpeg', quality: 80}); } continue; }
  const ev = scenes.flatMap((s, scene) => s.at.map((at, idx) => ({at, scene, idx})));
  const dir = `build/f/${r.id}`; rmSync(dir, {recursive: true, force: true}); mkdirSync(dir, {recursive: true});
  const list = []; let q = 0, frame = 0;
  const shot = async (a, frames) => { await pg.evaluate(a => show(...a), a); const p = `${String(q++).padStart(4, '0')}.jpg`; await pg.screenshot({path: `${dir}/${p}`, type: 'jpeg', quality: 95}); list.push([p, frames]); frame += frames; };
  await shot([0, -1, 0], Math.round(ev[0].at * FPS));
  for (let e = 0; e < ev.length; e++) { const a = ev[e], b = ev[e + 1], end = Math.round((b ? b.at : total) * FPS), leave = b && b.scene !== a.scene ? OUT : 0, room = Math.min(N, end - frame - leave - 1);
    for (let k = 1; k <= room; k++) await shot([a.scene, a.idx, k / room], k === room ? Math.max(1, end - frame - leave) : 1);
    for (let k = 1; k <= leave; k++) await shot([a.scene, a.idx, 1, k / leave], 1);
  }
  // cover: first scene before any answer is shown
  const cover = r.qs && !r.ctx ? (r.qs[0].tf ? 0 : 1) : scenes[0].rev ? 1 : 99;
  await pg.evaluate(a => show(...a), [0, cover, 1]); await pg.screenshot({path: `${out}/${r.id}.jpg`, type: 'jpeg', quality: 72});
  writeFileSync(`${dir}/list.txt`, list.map(([p, k]) => `file '${p}'\nduration ${(k / FPS).toFixed(5)}`).join('\n') + `\nfile '${list.at(-1)[0]}'\n`);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-i', `${dir}/list.txt`, '-vf', 'fps=30,scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,tpad=stop_mode=clone:stop_duration=60', '-t', String(frame / FPS), '-r', String(FPS), '-an', '-c:v', 'libx264', '-threads', '2', '-preset', 'fast', '-crf', '23', '-tune', 'animation', '-g', '300', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', `${out}/${r.id}.mp4`], {stdio: 'inherit'});
  const du = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=duration', '-of', 'csv=p=0', `${out}/${r.id}.mp4`]).toString();
  if (Math.abs(du - total) > .2 || du < 30 || du > 60) throw new Error(`${r.id}: video ${du}s, planned ${total}s`);
  rmSync(dir, {recursive: true, force: true});
}
await br.close(); console.log(report.join('\n'));
