import {ch1, ch2} from './content1.mjs'; import {ch3} from './content2.mjs'; import {ch4, ch5} from './content3.mjs';
import {x710} from './exam1.mjs'; import {x620} from './exam2.mjs'; import {x630} from './exam3.mjs'; import {x610} from './exam4.mjs';
// Tabs, in order. To add a chapter or an exam: write it like the others and append it here with its two colours.
const look = {x710: ['#300f2a', '#ff93d1'], x620: ['#0a2a2d', '#6fe3dc'], x630: ['#29240d', '#e9dd6c'], x610: ['#1b1f30', '#ffa674'],
  risk: ['#2c0f14', '#ff917c'], principles: ['#0c2433', '#7fd6ff'], indemnity: ['#0f2a21', '#7be3b4'], distributions: ['#21163c', '#cbb6ff'], pooling: ['#2d1f08', '#ffcd70']};
export const chapters = [x710, x620, x630, x610, ...[ch1, ch2, ch3, ch4, ch5].map(c => ({...c, name: 'شرح ' + c.name}))].map(c => ({...c, bg: look[c.id][0], hue: look[c.id][1]}));
