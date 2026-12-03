// Collect every line the game speaks, with who speaks it → tools/vo-lines.json (input for tools/vo-make.py).
import { LEVELS } from '../js/levels.js';
import { HOOK, SAY, testQ, TEST_NAMES } from '../js/lines.js';
import fs from 'fs';
const out = new Map(); const add = (who, text) => { if (text) out.set(who + '|' + text, [who, text]); };
add('narrator', HOOK.valley.text); HOOK.lines.forEach(([w, t]) => add(w, t));
for (const k of ['right', 'wrong', 'tapPart', 'tapPlus', 'tapSwitch', 'tapTurn', 'tapRemove', 'tapTest', 'tapCard']) add('grandpa', SAY[k]);
for (const k of ['glows', 'dim', 'dark', 'testRight', 'testSurprise']) add('narrator', SAY[k]);
add('pema', SAY.lit); add('narrator', SAY.finale[0]); add('pema', SAY.finale[1]); add('grandpa', SAY.finale[2]);
for (const t of Object.keys(TEST_NAMES)) add('pema', testQ(t));
for (const L of LEVELS) {
  (L.beat ? L.beat.lines : []).forEach(([w, t]) => add(w, t));
  const G = { wait: async () => {}, until: async () => {}, say: async (w, t) => add(w, t), goal: t => add('grandpa', t), tray() {}, count: () => 0, has: () => true, lit: () => true, bright: () => 1, toggles: () => 0, tested: () => 7,
    swapBulb() {}, focus: async () => {}, unfocus: async () => {}, cheer() {}, showResults() {}, mark() {},
    predict: async (q, o, c) => { add('pema', q); return c; }, observe: async (_, t) => add('grandpa', t), ask: async (q, o, c, whys) => { add('pema', q); whys.forEach(w => add('grandpa', w)); }, button: async () => {} };
  await L.run(G);
  L.understand.lines.forEach(t => add('grandpa', t)); add('pema', L.understand.quiz.q); L.understand.quiz.why.forEach(t => add('grandpa', t));
}
const list = [...out.values()]; fs.writeFileSync('tools/vo-lines.json', JSON.stringify(list, null, 1));
console.log(list.length, 'lines,', list.reduce((a, [, t]) => a + t.length, 0), 'chars');
