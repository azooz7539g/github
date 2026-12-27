import {ch1, ch2} from './content1.mjs'; import {ch3} from './content2.mjs'; import {ch4, ch5} from './content3.mjs';
// To add a chapter: write it like the others, then append it here. It becomes a new tab.
const look = {risk: ['#2c0f14', '#ff917c'], principles: ['#0c2433', '#7fd6ff'], indemnity: ['#0f2a21', '#7be3b4'], distributions: ['#21163c', '#cbb6ff'], pooling: ['#2d1f08', '#ffcd70']};
export const chapters = [ch1, ch2, ch3, ch4, ch5].map(c => ({...c, bg: look[c.id][0], hue: look[c.id][1]}));
