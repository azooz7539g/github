// Build the feed page from content.mjs: node page.mjs <site dir>
import {readFileSync, writeFileSync} from 'fs'; import {chapters} from './content.mjs'; import {ltr} from './kit.mjs';
const data = chapters.map(({id, name, bg, hue, reels}) => ({id, name, bg, hue, reels: reels.map(r => ({id: r.id, title: r.title, comments: r.comments.map(([u, q, a]) => [u, ltr(q), ltr(a)])}))}));
writeFileSync(process.argv[2] + '/index.html', readFileSync('feed.html', 'utf8').replace('/*DATA*/', () => JSON.stringify(data).replace(/</g, '\\u003c')));
console.log(data.length, 'chapters', data.flatMap(c => c.reels).length, 'reels');
