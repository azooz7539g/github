import {writeFileSync, mkdirSync} from 'fs'; import {chapters} from './content.mjs';
mkdirSync('build', {recursive: true});
writeFileSync('build/script.json', JSON.stringify(chapters.flatMap(c => c.reels.map(r => ({id: r.id, title: r.title, say: r.steps.map(s => s[0])})))));
