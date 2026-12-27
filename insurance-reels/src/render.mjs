// Draw each reel's frames in Chromium and encode 1080x1920 MP4s.
// usage: node render.mjs <out dir> [--stills] [part n_parts] [only-id]
import {createRequire} from 'module'; import {readFileSync, writeFileSync, mkdirSync, rmSync, existsSync} from 'fs';
import {execFileSync} from 'child_process'; import {resolve} from 'path'; import {pathToFileURL} from 'url';
import {chapters} from './content.mjs';
const {chromium} = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), out = resolve(args[0]), stills = args.includes('--stills');
const nums = args.filter(a => /^\d+$/.test(a)).map(Number), only = args.slice(1).find(a => /^[a-z]+-\d$/.test(a));
const [part, n] = nums.length ? nums : [0, 1], FPS = 30, N = 12, OUT = 5, GAP = .28, LEAD = .4, TAIL = 1.0;
mkdirSync(out, {recursive: true}); mkdirSync('build/f', {recursive: true});
const nm = pathToFileURL(resolve('node_modules')).href, css = readFileSync('reel.css', 'utf8').replaceAll('NM/', nm + '/');
const br = await chromium.launch(), pg = await br.newPage({viewport: {width: 1080, height: 1920}});
const report = [];
for (const [i, {c, r}] of chapters.flatMap(c => c.reels.map(r => ({c, r}))).entries()) {
  if (only ? r.id !== only : i % n !== part) continue;
  // timeline
  let t = LEAD, scene = 0; const ev = [], scenes = [[]], wavs = [];
  r.steps.forEach((s, k) => {
    const d = JSON.parse(readFileSync(`build/wav/${r.id}-${k}.json`)).dur; let items = s.slice(1);
    if (items[0]?.cut) { items = items.slice(1); if (k) { scene++; scenes.push([]); } }
    items.forEach((it, j) => { const at = k === 0 && j === 0 ? .15 : t + d * .92 * j / items.length - .1;
      ev.push({at, scene, idx: scenes[scene].length}); scenes[scene].push(it.html); });
    wavs.push([`build/wav/${r.id}-${k}.wav`, t]); t += d + GAP;
  });
  const total = t - GAP + TAIL;
  const f = resolve(`build/f/${r.id}.html`);
  writeFileSync(f, `<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><link rel="stylesheet" href="${nm}/katex/dist/katex.min.css"><style>${css}</style><body style="--bg:${c.bg};--hue:${c.hue}"><header><small>${c.name}</small><h1>${r.title}</h1></header>${scenes.map(s => `<section>${s.map(h => `<div class="i">${h}</div>`).join('')}</section>`).join('')}</body></html>`);
  await pg.goto(pathToFileURL(f).href); await pg.evaluate(() => document.fonts.ready);
  const fit = await pg.evaluate(() => { const o = []; const S = [...document.querySelectorAll('section')], top = document.querySelector('header').getBoundingClientRect().bottom + 50, max = 1590 - top;
    S.forEach((s, k) => { s.style.top = top + 'px'; s.style.height = max + 'px';
      s.querySelectorAll('.fit').forEach(e => { const w = e.parentElement.clientWidth - 72, z = Math.min(1, w / e.offsetWidth); if (z < 1) { e.style.fontSize = z * 100 + '%'; o.push(`formula ${k} ${z.toFixed(2)}`); } });
      const h = [...s.children].reduce((a, e) => a + e.offsetHeight, 0) + 34 * (s.children.length - 1);
      if (h > max) { s.style.zoom = max / h; s.style.height = h + 'px'; s.style.top = top / (max / h) + 'px'; o.push(`scene ${k} zoom ${(max / h).toFixed(2)}`); }
      s.querySelectorAll('*').forEach(e => { if (!e.closest('.katex') && !e.closest('svg') && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') o.push(`overflow ${k} ${e.className}`); }); });
    window.show = (scene, idx, p, out) => S.forEach((s, k) => { s.style.visibility = k === scene ? 'visible' : 'hidden'; s.style.opacity = 1 - (out || 0);
      [...s.children].forEach((e, j) => { const q = j < idx ? 1 : j === idx ? p : 0, z = 1 - (1 - q) ** 3; e.style.opacity = z; e.style.transform = q < 1 ? `translateY(${(1 - z) * 46}px)` : ''; e.style.setProperty('--t', z); }); });
    return o; });
  report.push(`${r.id} ${total.toFixed(1)}s ${fit.join('; ')}`);
  if (stills) { for (let k = 0; k < scenes.length; k++) { await pg.evaluate(k => show(k, 99, 1), k); await pg.screenshot({path: `${out}/${r.id}-${k}.jpg`, type: 'jpeg', quality: 80}); } continue; }
  const dir = `build/f/${r.id}`; rmSync(dir, {recursive: true, force: true}); mkdirSync(dir, {recursive: true});
  const list = []; let q = 0, frame = 0;
  const shot = async (a, frames) => { await pg.evaluate(a => show(...a), a); const p = `${String(q++).padStart(4, '0')}.jpg`; await pg.screenshot({path: `${dir}/${p}`, type: 'jpeg', quality: 95}); list.push([p, frames]); frame += frames; };
  await shot([0, -1, 0], Math.round(ev[0].at * FPS));
  for (let e = 0; e < ev.length; e++) { const a = ev[e], b = ev[e + 1], end = Math.round((b ? b.at : total) * FPS), leave = b && b.scene !== a.scene ? OUT : 0;
    const room = Math.min(N, end - frame - leave - 1);
    for (let k = 1; k <= room; k++) await shot([a.scene, a.idx, k / room], k === room ? Math.max(1, end - frame - leave) : 1);
    for (let k = 1; k <= leave; k++) await shot([a.scene, a.idx, 1, k / leave], 1);
    if (e === 0 || a.scene === 0) { await pg.evaluate(a => show(...a), [0, a.idx, 1]); await pg.screenshot({path: `${out}/${r.id}.jpg`, type: 'jpeg', quality: 72}); } }
  writeFileSync(`${dir}/list.txt`, list.map(([p, k]) => `file '${p}'\nduration ${(k / FPS).toFixed(5)}`).join('\n') + `\nfile '${list.at(-1)[0]}'\n`);
  const inp = wavs.flatMap(w => ['-i', w[0]]), fl = wavs.map((w, k) => `[${k + 1}:a]adelay=${Math.round(w[1] * 1000)}:all=1[a${k}]`).join(';') + ';' + wavs.map((_, k) => `[a${k}]`).join('') + `amix=${wavs.length}:normalize=0,highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100,apad[o]`;
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-i', `${dir}/list.txt`, ...inp, '-filter_complex', fl, '-map', '0:v', '-map', '[o]', '-t', String(frame / FPS), '-r', String(FPS), '-c:v', 'libx264', '-threads', '2', '-preset', 'fast', '-crf', '22', '-tune', 'animation', '-g', '60', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'fps=30,scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,tpad=stop_mode=clone:stop_duration=60', '-c:a', 'aac', '-b:a', '80k', '-ac', '1', '-movflags', '+faststart', `${out}/${r.id}.mp4`], {stdio: 'inherit'});
  const du = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=duration', '-of', 'csv=p=0', `${out}/${r.id}.mp4`]).toString().trim().split('\n').map(Number);
  if (Math.abs(du[0] - du[1]) > .1 || du[0] < 30 || du[0] > 60) throw new Error(`${r.id}: video ${du[0]}s, audio ${du[1]}s`);
  rmSync(dir, {recursive: true, force: true});
}
await br.close(); console.log(report.join('\n'));
