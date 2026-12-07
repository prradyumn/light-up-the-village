// Every English string the simulation can show or say → used to check the Hindi table (js/hi.js) is complete.
// `node tools/i18n-strings.mjs` prints the missing ones; exports collect() for tools/vo-lines.mjs.
import { LEVELS } from '../js/levels.js';
import { SAY, TEST_NAMES, testQ } from '../js/lines.js';
import { HI } from '../js/hi.js';
import fs from 'fs';

export async function collect() {
  const spoken = new Set(), shown = new Set(); const say = s => s && spoken.add(s), show = s => s && shown.add(s);
  Object.values(SAY).forEach(say);
  for (const k of Object.keys(TEST_NAMES)) say(testQ(k));
  for (const L of LEVELS) {
    [L.hook, L.aim].forEach(say); [L.title, L.learn, L.science].forEach(show);
    const G = { wait: async () => {}, until: async () => {}, info: async s => say(s), goal: (s, how) => { say(s); show(how); }, tray() {}, count: () => 0, has: () => true, lit: () => true, bright: () => 1, toggles: () => 0, tested: () => 7,
      swapBulb() {}, relayout() {}, showDots() {}, focus: async (id, l) => show(l), unfocus: async () => {}, cheer() {}, showResults() {}, mark: l => show(l),
      predict: async (q, o, c, r) => { say(q); o.forEach(show); if (r) { r.options.forEach(show); say(r.options[r.correct]); } return c; },
      observe: async (_, s) => say(s), ask: async (q, o, c, whys) => { say(q); o.forEach(show); whys.forEach(say); }, button: async l => show(l) };
    await L.run(G);
    const U = L.understand; U.lines.forEach(say); say(U.quiz.q); U.quiz.options.forEach(show); U.quiz.why.forEach(say); (U.terms || []).forEach(x => show(x.term));
  }
  // Part names (board.js) and the UI strings in main.js / index.html.
  const board = fs.readFileSync('js/board.js', 'utf8'); for (const m of board.matchAll(/name: '([^']+)'/g)) show(m[1]);
  const main = fs.readFileSync('js/main.js', 'utf8');
  for (const m of main.matchAll(/\bt\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g)) for (const q of m[1].matchAll(/'([^']+)'/g)) show(q[1]);
  for (const m of main.matchAll(/\bstep\('\w+', '([^']+)'/g)) show(m[1]);
  const kick = main.match(/const STEP_KICK = \{([^}]+)\}/)[1]; for (const q of kick.matchAll(/: '([^']+)'/g)) show(q[1]);
  for (const m of main.matchAll(/ok: '([^']+)'|nextLabel = last \? '([^']+)' : '([^']+)'|options: \['([^']+)', '([^']+)'\]/g)) m.slice(1).forEach(show);
  for (const m of main.matchAll(/handle\([^)]*?, '([A-Z][^']+)'\)/g)) show(m[1]);
  for (const m of main.matchAll(/ \? '([A-Z][^']+)' : '([A-Z][^']+)'/g)) { show(m[1]); show(m[2]); }
  const html = fs.readFileSync('index.html', 'utf8');
  for (const m of html.matchAll(/<(\w+)[^>]*\bdata-t\b[^>]*>([^<]+)</g)) show(m[2]);
  for (const m of html.matchAll(/aria-label="([^"]+)"[^>]*data-ta/g)) show(m[1]);
  for (const s of spoken) shown.delete(s);
  return { spoken: [...spoken], shown: [...shown].filter(s => /[A-Za-z]/.test(s) && s !== 'English') };
}
if (process.argv[1] && process.argv[1].endsWith('i18n-strings.mjs')) {
  const { spoken, shown } = await collect(); const miss = [...spoken, ...shown].filter(s => HI[s] == null);
  if (process.argv[2] === '--all') console.log(JSON.stringify({ spoken, shown }, null, 1));
  else { console.log(`${spoken.length} spoken + ${shown.length} shown strings; missing in Hindi: ${miss.length}`); miss.forEach(s => console.log('  ' + JSON.stringify(s))); }
}
