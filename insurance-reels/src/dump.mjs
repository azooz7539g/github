// Write what the reels show, for the checks: build/questions.json and build/shown.json
import {writeFileSync, mkdirSync} from 'fs'; import {chapters} from './content.mjs'; import {timeline} from './timeline.mjs';
mkdirSync('build', {recursive: true});
const text = h => { const a = [...h.matchAll(/<annotation[^>]*>([^]*?)<\/annotation>/g)].map(m => m[1]); return a.length ? a.join(' ') : h.replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<sup>/g, '^').replace(/&nbsp;/g, ' ').replace(/<[^>]+>/g, ' '); };
writeFileSync('build/questions.json', JSON.stringify(chapters.flatMap(c => c.reels.flatMap(r => (r.qs || []).map(q => ({exam: c.id.replace('x', '144'), ...q}))))));
writeFileSync('build/shown.json', JSON.stringify(chapters.flatMap(c => c.reels.map(r => { const t = timeline(c, r); return {id: r.id, screen: [...t.scenes.flatMap(s => s.items.flatMap(h => h.split(/(?=<div class="o )/))).map(text), ...t.captions.map(x => text(x.text))], comments: r.comments.map(c => c.join(' | ').replace(/<[^>]+>/g, ''))}; }))));
