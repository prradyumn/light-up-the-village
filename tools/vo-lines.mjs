// Collect every line the simulation speaks → tools/vo-lines.json (input for tools/vo-make.py).
// One narrator voice per language: 'narrator' reads the English text, 'hindi' reads its js/hi.js translation.
import { collect } from './i18n-strings.mjs';
import { HI } from '../js/hi.js';
import fs from 'fs';
const { spoken } = await collect();
const list = [...spoken.map(s => ['narrator', s]), ...spoken.filter(s => HI[s]).map(s => ['hindi', HI[s]])];
fs.writeFileSync('tools/vo-lines.json', JSON.stringify(list, null, 1));
console.log(list.length, 'lines,', list.reduce((a, [, t]) => a + t.length, 0), 'chars');
