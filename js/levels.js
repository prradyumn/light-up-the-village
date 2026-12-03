// The chambers ("houses") of Light Up the Village. Each one is a board layout plus a short script.
// Every script follows Predict → Do → Observe → Explain, in everyday words; the science names
// (closed circuit, conductor, battery…) only appear on the "understand" card after the child has seen it.
// Board coordinates: x left→right (-4.7..4.7), z back→front (-2.8..2.8).

const loop = { P: [0.95, 1.85], N: [-0.95, 1.85], B1: [-0.75, -1.55], B2: [0.75, -1.55] };

export const LEVELS = [
  {
    id: 1, house: 0, title: 'Grandpa’s torch', quest: 'Make the bulb glow', grade: 'Class 6',
    skill: 'SC06B03_L01_S02', science: 'A closed circuit',
    beat: { place: 'Grandpa’s room · Losar eve', prop: ['cell', 'bulb', 'wire'], label: 'Grandpa’s old torch, taken apart', lines: [
      ['grandpa', 'My old torch, taken apart: a cell, a bulb, and wires to join them.', 'prop'],
      ['pema', 'The cell has a + end and a – end. How do we make the bulb glow?'],
      ['grandpa', 'Let’s find out. Light this one, and our house is lit.'] ] },
    posts: loop,
    parts: [
      { id: 'cell', type: 'cell', a: 'N', b: 'P' },
      { id: 'bulb', type: 'bulb', a: 'B2', b: 'B1' },
      { id: 'w1', slot: true, accepts: ['wire'], a: 'P', b: 'B2', bow: [2.3, 0.1], color: 0xc8352b },
      { id: 'w2', slot: true, accepts: ['wire'], a: 'B1', b: 'N', bow: [-2.3, 0.1], color: 0x26262b },
    ],
    async run(G) {
      G.tray([{ type: 'wire' }]);
      await G.predict('If just one wire joins the cell to the bulb, will the bulb glow?', ['Yes, it will glow', 'No, it will stay dark'], 1);
      G.goal('Place one wire: tap it, then tap a + spot on the board');
      await G.until(() => G.count('wire') >= 1); await G.wait(1200);
      await G.observe(!G.lit('bulb'), 'It stays dark. Current needs a path that goes from the cell, through the bulb, and all the way back to the cell.');
      G.tray([{ type: 'wire' }]);
      await G.predict('Now add a second wire from the bulb back to the – end. Will it glow?', ['Yes, it will glow', 'No, it will stay dark'], 0);
      G.goal('Place the second wire');
      await G.until(() => G.count('wire') >= 2); await G.wait(900);
      G.cheer();
      await G.observe(G.lit('bulb'), 'It glows! Now there is a complete path: from the + end, through the bulb, back to the – end. The little dots show the current moving around it.');
      await G.say('grandpa', 'Now try my spare bulb. It looks just the same…');
      await G.predict('Same wires, same cell, but Grandpa’s spare bulb. Will it glow?', ['Yes, it will glow', 'No, it will stay dark'], 1);
      G.goal('Watch the spare bulb'); G.swapBulb('bulb', true); await G.wait(1500);
      await G.focus('bulb', 'Broken filament');
      await G.observe(!G.lit('bulb'), 'Dark! Look inside: the thin wire in the middle, the filament, is broken. The path through the bulb has a gap, so no current flows.');
      await G.unfocus();
      G.goal('Put the good bulb back'); await G.button('Put the good bulb back'); G.swapBulb('bulb', false); await G.wait(1200);
    },
    understand: {
      lines: ['Current flows only around a complete loop: from the + end of the cell, through the bulb, back to the – end.', 'This complete loop is called a closed circuit. A gap anywhere makes it an open circuit, and the bulb stays dark.', 'A fused bulb has a broken filament. That is a gap too.'],
      quiz: { q: 'Your torch has a new cell, but it won’t light. What should you check first?', options: ['That the switch, wires and bulb make a complete loop', 'That the cell is big enough', 'That the bulb is shiny'], correct: 0,
        why: ['Yes. A gap anywhere (a loose wire, a broken filament, an open switch) stops the current.', 'A bigger cell can’t push current across a gap. Look for a break in the loop.', 'Shiny or not, a broken filament leaves a gap. Look for a break in the loop.'] },
    },
  },
  {
    id: 2, house: 1, title: 'The gate lamp', quest: 'Turn the gate lamp on and off', grade: 'Class 6',
    skill: 'SC06B03_L01_S02', science: 'A switch opens and closes a circuit',
    beat: { place: 'The garden gate', prop: ['switch'], label: 'A knife switch from the box', lines: [
      ['pema', 'Mrs Lhamu’s gate lamp has to go on and off without pulling out wires!'],
      ['grandpa', 'That is what a switch is for. Here, an old one from my box.', 'prop'] ] },
    posts: { N: [-3.75, -1.3], P: [-1.85, -1.3], B1: [1.3, -1.55], B2: [2.8, -1.55], S1: [-0.85, 1.7], S2: [0.85, 1.7] },
    parts: [
      { id: 'cell', type: 'cell', a: 'N', b: 'P' },
      { id: 'bulb', type: 'bulb', a: 'B1', b: 'B2' },
      { id: 'w1', type: 'wire', a: 'P', b: 'B1', bow: [0, -0.35], color: 0xc8352b },
      { id: 'w2', type: 'wire', a: 'B2', b: 'S2', bow: [1.9, 0.2], color: 0x26262b },
      { id: 'w3', type: 'wire', a: 'S1', b: 'N', bow: [-1.6, 0.6], color: 0x26262b },
      { id: 'sw', slot: true, accepts: ['switch'], a: 'S1', b: 'S2' },
    ],
    async run(G) {
      G.tray([{ type: 'switch' }]);
      G.goal('Fit the switch into the gap'); await G.until(() => G.has('sw')); await G.wait(800);
      await G.predict('The switch is in, but its lever is up. Will the bulb glow?', ['Yes, it will glow', 'No, it will stay dark'], 1);
      await G.observe(!G.lit('bulb'), 'Still dark. With the lever up there is a gap inside the switch, so the path is broken.');
      G.goal('Tap the switch to press the lever down'); await G.until(() => G.lit('bulb')); await G.wait(700); G.cheer();
      await G.ask('The lamp is ON. Is the path through the switch complete or broken?', ['Complete: no gaps', 'Broken: there is a gap'], 0,
        ['Right. ON means the lever closes the gap, so current can flow all the way round.', 'Not this time. When it is ON, the lever closes the gap, so the path is complete.']);
      G.goal('Turn it OFF, then ON again'); const t0 = G.toggles(); await G.until(() => G.toggles() >= t0 + 2 && G.lit('bulb'));
      await G.say('grandpa', 'Good. Always switch OFF before you touch a bulb holder.');
    },
    understand: {
      lines: ['A switch makes a gap or closes it.', 'Switch ON: the circuit is closed, so current flows and the bulb glows. Switch OFF: the circuit is open.', 'Every lamp, fan and torch at home has a switch doing exactly this.'],
      quiz: { q: 'Grandpa says: switch OFF before changing a bulb. Why?', options: ['OFF opens the circuit, so no current flows to the holder', 'OFF makes the bulb cool down faster', 'OFF stores the electricity inside the switch'], correct: 0,
        why: ['Yes. With the circuit open, no current flows through the holder, so it is safer.', 'Cooling is nice, but the real reason is that OFF opens the circuit.', 'A switch can’t store electricity. It only opens or closes the path.'] },
    },
  },
  {
    id: 3, house: 2, title: 'Mend the broken line', quest: 'Find what lets current pass', grade: 'Class 6',
    skill: 'SC06B03_L01_S02', science: 'Conductors and insulators',
    beat: { place: 'The line to the school', prop: ['key', 'coin', 'comb'], label: 'Things from Pema’s pockets', lines: [
      ['pema', 'The line to the school is broken, and your box has no more wire!'],
      ['grandpa', 'Then we test what we have. If the bulb glows, current can pass through it.', 'prop'] ] },
    posts: { N: [-3.75, -1.3], P: [-1.85, -1.3], B1: [1.3, -1.55], B2: [2.8, -1.55], G1: [-0.8, 1.75], G2: [0.8, 1.75] },
    parts: [
      { id: 'cell', type: 'cell', a: 'N', b: 'P' },
      { id: 'bulb', type: 'bulb', a: 'B1', b: 'B2' },
      { id: 'w1', type: 'wire', a: 'P', b: 'B1', bow: [0, -0.35], color: 0xc8352b },
      { id: 'w2', type: 'wire', a: 'B2', b: 'G2', bow: [1.9, 0.2], color: 0x26262b },
      { id: 'w3', type: 'wire', a: 'G1', b: 'N', bow: [-1.6, 0.6], color: 0x26262b },
      { id: 'gap', slot: true, accepts: ['key', 'coin', 'foil', 'pencil', 'bamboo', 'rubber', 'comb'], a: 'G1', b: 'G2', tester: true },
    ],
    crocs: [{ at: [-0.82, 1.75], dir: 1 }, { at: [0.82, 1.75], dir: -1 }],
    async run(G) {
      G.tray(['key', 'coin', 'foil', 'pencil', 'bamboo', 'rubber', 'comb'].map(type => ({ type, test: true })));
      G.goal('Test all seven things across the gap'); G.showResults(true);
      await G.until(() => G.tested() >= 7);
      await G.wait(600);
      await G.say('pema', 'The metal things all worked. And the pencil lead too, a little!');
      G.goal('Mend the line: leave something in the gap that lets current pass');
      await G.until(() => G.lit('bulb')); await G.wait(600); G.cheer();
    },
    understand: {
      lines: ['Things that let current pass are conductors: metals like iron, copper and aluminium, and the graphite in a pencil.', 'Things that stop current are insulators: rubber, plastic, dry wood and bamboo.', 'Wires are copper inside (to carry current) and plastic outside (to keep us safe). Our body and tap water also conduct, so never test the wall socket.'],
      quiz: { q: 'Why are electric wires covered with plastic?', options: ['Plastic is an insulator, so it stops current reaching our hands', 'Plastic makes the current flow faster', 'Plastic makes the wire conduct better'], correct: 0,
        why: ['Yes. The copper inside carries the current; the plastic insulator keeps it from flowing into us.', 'Plastic doesn’t carry current at all. It is there to stop it reaching us.', 'Plastic is an insulator. The copper inside does the conducting.'] },
    },
  },
  {
    id: 4, house: 3, title: 'Brighter for the market', quest: 'Make the bulb brighter', grade: 'Class 6 · 7',
    skill: 'SC07B03_L04_S01', science: 'Joining cells: a battery',
    beat: { place: 'The night market', prop: ['cell', 'cell'], label: 'Two cells', lines: [
      ['pema', 'The night market needs more light. One cell makes the bulb too dim!'],
      ['grandpa', 'Then we add a second cell. But watch which way it faces.', 'prop'] ] },
    posts: { P: [2.15, 1.85], M: [0.0, 1.85], N: [-2.15, 1.85], B1: [-0.75, -1.55], B2: [0.75, -1.55] },
    parts: [
      { id: 'c1', type: 'cell', a: 'M', b: 'P' },
      { id: 'bulb', type: 'bulb', a: 'B2', b: 'B1' },
      { id: 'w1', type: 'wire', a: 'P', b: 'B2', bow: [1.5, 0.1], color: 0xc8352b },
      { id: 'w2', type: 'wire', a: 'B1', b: 'N', bow: [-1.5, 0.1], color: 0x26262b },
      { id: 'c2', slot: true, accepts: ['cell', 'wire'], a: 'N', b: 'M', bow: [0, 0.8] },
    ],
    meter: true, removable: ['c2'],
    async run(G) {
      await G.say('grandpa', 'First, light it with one cell. Fill the empty space with a wire.');
      G.tray([{ type: 'wire' }]);
      G.goal('Fill the empty space with a wire'); await G.until(() => G.lit('bulb')); await G.wait(900); G.mark('1 cell');
      await G.predict('What happens if a second cell takes the wire’s place?', ['The bulb gets brighter', 'It stays the same', 'It gets dimmer'], 0);
      G.tray([{ type: 'cell', flip: true }]);
      G.goal('Take out the wire (tap it), then put the cell in'); await G.until(() => G.has('c2', 'cell')); await G.wait(1200);
      await G.observe(!G.lit('bulb'), 'Dark! Look at the middle: two – ends are touching. The cells push against each other, so no current flows.', true);
      G.goal('Tap the new cell to turn it around'); await G.until(() => G.lit('bulb') && G.bright('bulb') > 0.8); await G.wait(900); G.mark('2 cells'); G.cheer();
      await G.observe(true, 'Much brighter! Now + joins –, so both cells push the same way. More push, more current, more light.');
    },
    understand: {
      lines: ['Two or more cells joined + to – make a battery.', 'They push current the same way, so more current flows and the bulb glows brighter.', 'Joined + to +, they push against each other and the bulb stays dark. That is why torches show which way the cells go.'],
      quiz: { q: 'A torch takes two cells. Pema puts one in upside down. What happens?', options: ['The bulb stays dark or very dim', 'The bulb is twice as bright', 'Nothing changes'], correct: 0,
        why: ['Yes. One cell pushes against the other, so (almost) no current flows.', 'Only when they are joined + to – do they add up.', 'It does change: the cells now push against each other.'] },
    },
  },
];
